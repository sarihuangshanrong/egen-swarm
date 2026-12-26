import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DurableRoom } from "../src/durable-room.ts";
import { localAdapter } from "../src/local-adapter.ts";
import { AgentMemory } from "../src/memory.ts";
import { actions } from "../src/security.ts";
import type { Command } from "../src/space.ts";
import { restrictedClient } from "./restricted-client.ts";

export const conditions = ["control", "reconnect", "expired", "revoked"] as const;
export const limitMs = 30_000;
type Condition = typeof conditions[number];
type Proposal = { type: "send"; id: string; command: Command } | { type: "wait" };

function principal(name: string) {
  return name === "Mira" ? "Owner-A" : "Owner-B";
}

function notebook(name: string, file: string) {
  return new AgentMemory(file, { owner: principal(name), agent: name, space: "release", membership: "m1" });
}

function client(room: DurableRoom, root: string, name: string, other: string, signal: AbortSignal) {
  const folder = join(root, name);
  const args = [name, principal(name), join(folder, "private.db"), join(root, other, "private.db")];
  const child = restrictedClient(folder, join(root, other), args);
  function stopChild() {
    if (child.exitCode === null && !child.signalCode) child.kill("SIGKILL");
  }
  signal.addEventListener("abort", stopChild, { once: true });
  const exited = once(child, "exit").finally(() => signal.removeEventListener("abort", stopChild));
  const receive = async (): Promise<unknown> => {
    const [message] = await Promise.race([once(child, "message", { signal }), exited.then(([status, reason]) => {
      throw new Error("Member exited before replying " + (reason ?? status));
    })]);
    return message;
  };
  const ready = receive();
  function ask(message: object) {
    const response = receive();
    child.send(message);
    return response;
  }
  const adapter = localAdapter(room.member(name));
  let channel: NonNullable<ReturnType<typeof adapter.connect>>;
  async function connect(initial: boolean) {
    const ticket = await ask(initial ? { type: "connect", ticket: adapter.ticket } : { type: "connect" });
    const next = adapter.connect(ticket);
    if (!next) return false;
    assert.ok(!adapter.connect(ticket));
    channel = next;
    const read = await ask({ type: "bound", ticket: next.ticket });
    assert.equal(next.request(read).type, "view");
    return true;
  }
  return {
    owner: room.owner(name, principal(name)),
    async start() {
      const status = await ready;
      assert.deepEqual(status, { type: "ready", deniedReads: 2 });
      assert.ok(await connect(true));
      return status.deniedReads;
    },
    async propose() {
      const facts = channel.request({ type: "read" });
      assert.equal(facts.type, "view");
      return await ask(facts) as Proposal;
    },
    send: (p: Proposal) => channel.request(p),
    async retry() { return channel.request(await ask({ type: "retry" })); },
    async reconnect() {
      const old = channel;
      const success = await connect(false);
      assert.equal(old.request({ type: "read" }).type, "refused");
      return success;
    },
    async close() {
      if (child.connected) child.send({ type: "close" });
      assert.deepEqual(await exited, [0, null]);
    },
    async stop() {
      stopChild();
      await exited;
    },
  };
}

// Both peers decide independently before the host delivers proposals in the selected order.
export async function twoOwners(condition: Condition, reverse: boolean) {
  const start = performance.now();
  const signal = AbortSignal.timeout(limitMs);
  const root = mkdtempSync(join(realpathSync(tmpdir()), "egen-owners-"));
  const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
  const clients: ReturnType<typeof client>[] = [];
  const markers = [randomUUID(), randomUUID()];
  const names = reverse ? ["Jules", "Mira"] : ["Mira", "Jules"];
  try {
    for (const [index, name] of names.entries()) {
      room.join(name, principal(name), { actions, runs: 2, modelCalls: 0, backends: [] });
      mkdirSync(join(root, name));
      const db = notebook(name, join(root, name, "private.db"));
      try { db.remember({ id: "seed", kind: "method", topic: "private", text: markers[index]! }); }
      finally { db.close(); }
    }
    for (const [i, name] of names.entries()) clients.push(client(room, root, name, names[1 - i]!, signal));
    const deniedReads = (await Promise.all(clients.map(c => c.start()))).reduce((a, b) => a + b, 0);
    let approvals = 0;
    let retries = 0;
    let blocked = false;
    rounds: for (let turn = 0; turn < 14; turn++) {
      const proposals = await Promise.all(clients.map(c => c.propose()));
      for (const [i, proposal] of proposals.entries()) {
        if (proposal.type === "wait") continue;
        const actor = clients[i]!;
        const response = actor.send(proposal);
        if (proposal.command.type !== "dispatch") continue;
        if (response.type === "refused") {
          const [request] = actor.owner.pending();
          assert.ok(request);
          assert.throws(() => clients[1 - i]!.owner.decide(request.id, "allow-once"), /approval_expired/);
          if (condition === "expired" || condition === "revoked") {
            if (condition === "expired") room.review(request.expiresAt);
            else actor.owner.revoke();
            assert.throws(() => actor.owner.decide(request.id, "allow-once"), /approval_expired/);
            if (condition === "revoked") assert.ok(!await actor.reconnect());
            assert.equal((await actor.retry()).type, "refused");
            blocked = true;
            break rounds;
          }
          actor.owner.decide(request.id, "allow-once");
          approvals++;
        } else if (condition === "reconnect" && !retries) {
          assert.ok(await actor.reconnect());
          assert.deepEqual(await actor.retry(), response);
          retries++;
        }
      }
      const { work, draft } = room.view();
      for (const item of [work.clean, work.workaround]) {
        if (!item.operation || item.phase !== "in-flight") continue;
        room.resolve(item.operation, "completed");
        room.reconcile(item.operation);
      }
      if (draft?.version === 2) {
        room.accept("Ada", 2);
        break;
      }
    }
    await Promise.all(clients.map(c => c.close()));
    const view = room.view();
    assert.equal(view.draft?.version, blocked ? 1 : 2);
    const trace = JSON.stringify(view);
    assert.ok(markers.every(marker => !trace.includes(marker)));
    assert.doesNotMatch(trace, /Owner-|ticket|bindingVersion|approval|reserved|private\.db/i);
    const usage = clients.map(c => c.owner.usage());
    const runs = usage.reduce((n, u) => n + u.spent, 0);
    const calls = usage.reduce((n, u) => n + u.calls, 0);
    const dispatches = view.events.filter(e => e.type === "sandbox.dispatched");
    for (const [index, name] of names.entries()) {
      assert.equal(usage[index]!.spent, dispatches.filter(event => event.actor === name).length);
      assert.equal(usage[index]!.reserved, 0);
      const db = notebook(name, join(root, name, "private.db"));
      try {
        assert.ok(db.recall("private")[0]?.text === markers[index]);
        assert.equal(db.recall("offline").length, room.executions);
      } finally { db.close(); }
    }
    const last = view.events.at(-1)!;
    const wallMs = Math.ceil(performance.now() - start);
    const verified = wallMs <= limitMs && view.accepted === 2 && last.actor === "Ada"
      && last.type === "draft.accepted" && last.sources?.join(",") === "run/42,run/43"
      && view.events.filter(e => e.type === "draft.challenged").length === 1
      && room.executions === 2 && runs === 2 && approvals === 2 && dispatches.length === 2;
    return { condition, reverse, wallMs, verified, blocked, approvals, retries, dispatches: dispatches.length,
      executions: room.executions, runs, calls, deniedReads };
  } finally {
    await Promise.allSettled(clients.map(c => c.stop()));
    room.close();
    rmSync(root, { recursive: true, force: true });
  }
}

type Trial = Awaited<ReturnType<typeof twoOwners>> | { condition: Condition; reverse: boolean; interrupted: true; wallMs: number };

export function ownerResults(trials: Trial[]) {
  const expected = conditions.flatMap(condition => [false, true].map(reverse => ({ condition, reverse })));
  let verified = 0;
  let stopped = 0;
  let deniedReads = 0;
  let passed = 0;
  assert.ok(trials.length > 0 && trials.length <= expected.length);
  for (const [index, row] of trials.entries()) {
    const { condition, reverse, wallMs } = row;
    assert.deepEqual({ condition, reverse }, expected[index]);
    assert.ok(Number.isSafeInteger(wallMs) && wallMs >= 0);
    if ("interrupted" in row) {
      assert.ok(row.interrupted && index === trials.length - 1);
      break;
    }
    const negative = condition === "expired" || condition === "revoked";
    const runs = negative ? 0 : 2;
    deniedReads += row.deniedReads;
    if (row.verified) verified++;
    if (negative && row.blocked && !row.dispatches) stopped++;
    if (row.blocked === negative && row.verified === !negative && row.deniedReads === 4 && row.calls === 0
      && row.retries === (condition === "reconnect" ? 1 : 0) && wallMs <= limitMs
      && [row.approvals, row.dispatches, row.executions, row.runs].every(n => n === runs)) passed++;
  }
  return { complete: passed === expected.length, verified, stopped, deniedReads };
}

export async function owners() {
  if (process.platform !== "darwin") throw new Error("The two-owner experiment requires macOS");
  const trials: Trial[] = [];
  matrix: for (const condition of conditions) {
    for (const reverse of [false, true]) {
      const start = performance.now();
      try {
        trials.push(await twoOwners(condition, reverse));
      } catch {
        // Never record raw child messages, paths or ticket material. Stop the entire experiment.
        trials.push({ condition, reverse, interrupted: true, wallMs: Math.ceil(performance.now() - start) });
        break matrix;
      }
    }
  }
  return { deadlineMs: limitMs, ...ownerResults(trials), trials };
}
