import { runBrowserCheck } from "./check-deadline.ts";
import type { BrowserCheck } from "./desk-browser.ts";
import type { ClaimQuestion } from "../src/claim-choice.ts";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DurableRoom } from "../src/durable-room.ts";
import { localAdapter } from "../src/local-adapter.ts";
import { AgentMemory } from "../src/memory.ts";
import { actions } from "../src/security.ts";
import type { Check } from "../src/sandbox.ts";
import type { Command } from "../src/space.ts";
import { privateApproval, provisionOwner, ownerPublicKey } from "./private-approval.ts";
import { privatePipe, restrictedClient } from "./restricted-client.ts";

export const conditions = ["control", "reconnect", "expired", "revoked"] as const;
export const limitMs = 30_000;
type Condition = typeof conditions[number] | "denied";
export type Route = "host" | "client" | "proof" | "membership" | "parallel";
type Pairing = boolean | "proof" | "membership" | "parallel";
export const ownerExperiments = new Map<string, Pairing>([
  ["owners", false], ["approvals", true], ["proof", "proof"],
  ["membership", "membership"], ["parallel", "parallel"],
]);
const signedMember = (route: Route | undefined) => route === "membership" || route === "parallel";
type Approval = ReturnType<typeof privateApproval>;
function routesFor(paired: Pairing): Route[] {
  if (paired === "membership" || paired === "parallel") return ["proof", paired];
  if (paired === "proof") return ["client", "proof"];
  return paired ? ["host", "client"] : ["host"];
}
type Proposal = { type: "send"; id: string; command: Command } | { type: "wait" };

export function principal(name: string) {
  return name === "Mira" ? "Owner-A" : "Owner-B";
}

export function notebook(name: string, file: string) {
  return new AgentMemory(file, { owner: principal(name), agent: name, space: "release", membership: "m1" });
}

export type RuntimeChoice = {
  (name: string, input: ClaimQuestion, signal: AbortSignal, connection: AbortSignal): Promise<unknown>;
  onRefused?(question: ClaimQuestion): void;
};

export function ownerClient(room: DurableRoom, root: string, name: string, other: string, signal: AbortSignal, journal = false, membership = false, choose?: RuntimeChoice, deadline: 20_000 | 60_000 = 20_000) {
  if (choose) assert.ok(membership);
  const folder = join(root, name);
  const scope = room.memberScope(name, principal(name));
  const member = room.member(name, scope.version);
  const args = [name, principal(name), join(folder, "private.db"), join(root, other, "private.db"),
    String(member.version), choose ? "runtime" : membership ? "membership" : journal ? "journal" : "memory", scope.space, scope.thread, String(deadline)];
  const child = restrictedClient(folder, join(root, other), args);
  const { ask, ready, close, stop } = privatePipe(child, signal);
  const plain = membership ? undefined : localAdapter(member);
  let admitted: Awaited<ReturnType<Approval["admit"]>> | undefined;
  let channel: NonNullable<ReturnType<ReturnType<typeof localAdapter>["connect"]>>;
  const connections = { established: 0, replays: 0, refused: 0 };
  async function connect(initial: boolean) {
    const adapter = admitted ?? plain;
    assert.ok(adapter);
    const reply = await ask(initial ? { type: "connect", ticket: adapter.ticket } : { type: "connect" });
    let next;
    if (admitted) {
      const { challenge, proof } = reply as { challenge: string; proof: string };
      next = admitted.connect(challenge, proof);
      if (!next) { connections.refused++; return false; }
      connections.established++;
      assert.ok(!admitted.connect(challenge, proof));
      connections.replays++;
    } else {
      assert.ok(plain);
      next = plain.connect(reply);
      if (!next) return false;
      assert.ok(!plain.connect(reply));
    }
    channel = next;
    const read = await ask({ type: "bound", ticket: next.ticket });
    assert.equal(next.request(read).type, "view");
    return true;
  }
  return {
    owner: room.owner(name, principal(name)),
    connections,
    async enrollment() {
      const { pin } = await ready as { pin: string };
      assert.ok(membership && typeof pin === "string" && /^[a-zA-Z0-9+/]{59}=$/.test(pin));
      return { pin, version: member.version };
    },
    async start(decision?: Pick<Approval, "admit">) {
      const status = await ready;
      if (decision) admitted = await decision.admit();
      const expected = membership ? { pin: (await this.enrollment()).pin } : {};
      assert.deepEqual(status, { type: "ready", deniedReads: 2, ...expected });
      assert.ok(await connect(true));
      return status.deniedReads;
    },
    async propose() {
      const session = channel;
      const facts = session.request({ type: "read" });
      if (facts.type !== "view") throw new Error("Inactive member connection");
      const reply = await ask(facts) as Proposal | ClaimQuestion;
      if (reply.type !== "egen.claim.v1") return reply;
      assert.ok(choose);
      const invalidated = admitted?.invalidated;
      assert.ok(invalidated);
      const changed = new AbortController();
      const turn = AbortSignal.any([signal, invalidated, changed.signal]);
      const current = () => {
        if (session !== channel || turn.aborted) return false;
        const latest = session.request({ type: "read" });
        return latest.type === "view" && latest.view.events.length === facts.view.events.length;
      };
      // Other hosts cannot signal this process directly. Poll only while a
      // choice is in flight. Each durable read and send still checks authority.
      const watch = setInterval(() => {
        if (!current()) changed.abort();
      }, 50);
      watch.unref();
      let answer: unknown;
      try {
        if (current()) answer = await choose(name, reply, turn, invalidated);
      } catch (error) {
        if (!turn.aborted) throw error;
      } finally { clearInterval(watch); }
      signal.throwIfAborted();
      if (!current()) {
        // Consume the outstanding candidate without exposing a late reply
        // to the worker or leaving it queued for a replacement.
        assert.deepEqual(await ask({ type: "discard" }), { type: "refused" });
        return { type: "wait" } as const;
      }
      if (!answer || typeof answer !== "object") throw new Error("Missing runtime reply");
      const result = await ask(answer) as Proposal | { type: "refused" };
      // The isolated client starts its own clock before the host receives
      // the question. It can refuse even a correctly formed fallback wait.
      if (result.type === "refused" && choose.onRefused) {
        choose.onRefused(reply);
        return { type: "wait" } as const;
      }
      if (result.type !== "send" && result.type !== "wait") throw new Error("Rejected runtime reply");
      return result;
    },
    send: (p: Proposal) => channel.request(p),
    async retry() { return channel.request(await ask({ type: "retry" })); },
    async recover(scope: Check, generation: number) {
      const request = await ask({ type: "recover", scope, generation }) as { type: string; id?: string };
      if (request.type === "wait") return;
      assert.equal(request.type, "receipt");
      assert.equal(typeof request.id, "string");
      const reply = channel.request({ type: "receipt", id: request.id, command: { type: "dispatch", scope, generation } });
      if (reply.type === "recorded") {
        assert.equal(reply.event.scope, scope);
        const confirmation = await ask({ type: "acknowledged", scope, generation, id: request.id, event: reply.event });
        assert.deepEqual(confirmation, { type: "cleared", event: reply.event.id });
      }
      return { id: request.id, reply };
    },
    async reconnect() {
      const old = channel;
      const success = await connect(false);
      assert.equal(old.request({ type: "read" }).type, "refused");
      return success;
    },
    close, stop,
  };
}

// Both peers decide independently before the host delivers proposals in the selected order.
export async function twoOwners(condition: Condition, reverse: boolean, route: Route = "host", choose?: RuntimeChoice,
  browser?: BrowserCheck) {
  const start = performance.now();
  const signal = AbortSignal.timeout(limitMs);
  const root = mkdtempSync(join(realpathSync(tmpdir()), "egen-owners-"));
  const signers: ReturnType<typeof provisionOwner>[] = [];
  let opened: DurableRoom | undefined;
  const clients: ReturnType<typeof ownerClient>[] = [];
  const decisions: ReturnType<typeof privateApproval>[] = [];
  const privateIds: string[] = [];
  const markers = [randomUUID(), randomUUID()];
  const names = reverse ? ["Jules", "Mira"] : ["Mira", "Jules"];
  try {
    const bootstrap = !!choose || route === "parallel";
    if (choose) for (const name of names) {
      signers.push(provisionOwner(name, principal(name), root, condition === "denied", signal));
    }
    const ownerKeys = choose ? new Map(await Promise.all(signers.map(async (pipe, i) =>
      [principal(names[i]!), await ownerPublicKey(pipe)] as const))) : undefined;
    const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada", ownerKeys });
    opened = room;
    for (const [index, name] of names.entries()) {
      room.join(name, principal(name), { actions, runs: 2, modelCalls: 0, backends: [] });
      mkdirSync(join(root, name));
      const db = notebook(name, join(root, name, "private.db"));
      try { db.remember({ id: "seed", kind: "method", topic: "private", text: markers[index]! }); }
      finally { db.close(); }
    }
    const membership = signedMember(route);
    const protectedApprovals = route === "proof" || membership;
    for (const [i, name] of names.entries()) {
      clients.push(ownerClient(room, root, name, names[1 - i]!, signal, false, membership, choose));
    }
    const enrollments = route === "membership" && !bootstrap ? await Promise.all(clients.map(c => c.enrollment())) : [];
    if (route !== "host") for (const [i, name] of names.entries()) {
      decisions.push(privateApproval(room, name, principal(name), root, condition === "denied",
        signal, false, protectedApprovals, bootstrap ? "bootstrap" : enrollments[i], signers[i]));
    }
    const prepared = Promise.all(decisions.map(async (d, i) =>
      d.start(undefined, bootstrap ? await clients[i]!.enrollment() : undefined)));
    if (membership) await prepared;
    const [reads] = await Promise.all([
      Promise.all(clients.map((c, i) => c.start(membership ? decisions[i] : undefined))), prepared,
    ]);
    const deniedReads = reads.reduce((a, b) => a + b, 0);
    let replayRefusals = 0;
    let approvals = 0;
    let retries = 0;
    let blocked = false;
    rounds: for (let turn = 0; turn < 14; turn++) {
      const turns = await Promise.allSettled(clients.map(c => c.propose()));
      const proposals = turns.map(result => {
        if (result.status === "rejected") throw result.reason;
        return result.value;
      });
      for (const [i, proposal] of proposals.entries()) {
        if (proposal.type === "wait") continue;
        const actor = clients[i]!;
        const response = actor.send(proposal);
        if (proposal.command.type !== "dispatch") continue;
        if (response.type === "refused") {
          const owner = actor.owner;
          const remote = await decisions[i]?.prepare();
          const request = remote?.request ?? owner.pending()[0];
          assert.ok(request);
          assert.equal(request.check, proposal.command.scope);
          privateIds.push(request.id);
          const other = clients[1 - i]!.owner;
          if (remote) decisions[1 - i]!.checkEmpty();
          else assert.deepEqual(other.pending(), []);
          assert.throws(() => other.decide(request.id, "allow-once"), /approval_expired/);
          const answer = condition === "denied" ? "deny" : "allow-once";
          if (condition === "expired") room.review(request.expiresAt);
          if (condition === "revoked") owner.revoke();
          const stale = condition === "expired" || condition === "revoked";
          const before = owner.usage();
          if (remote) {
            assert.equal(remote.submit(), !stale);
            assert.equal(remote.submit(), false);
          } else {
            const submit = () => owner.decide(request.id, answer);
            if (stale) assert.throws(submit, /approval_expired/);
            else submit();
            assert.throws(submit, /approval_expired/);
          }
          replayRefusals++;
          assert.deepEqual(owner.usage(), before);
          if (stale || answer === "deny") {
            if (condition === "revoked") assert.ok(!await actor.reconnect());
            assert.equal((await actor.retry()).type, "refused");
            blocked = true;
            break rounds;
          }
          approvals++;
        } else if (condition === "reconnect" && !retries) {
          assert.ok(await actor.reconnect());
          assert.deepEqual(await actor.retry(), response);
          retries++;
        }
      }
      const { work, draft } = room.view();
      for (const check of ["clean", "workaround"] as const) {
        const item = work[check];
        if (!item.operation || item.phase !== "in-flight") continue;
        if (browser) {
          const observed = await runBrowserCheck(browser, check, signal);
          signal.throwIfAborted();
          assert.equal(observed, check === "clean" ? "empty-offline" : "cached-offline");
        }
        room.resolve(item.operation, "completed");
        room.reconcile(item.operation);
      }
      if (draft?.version === 2) {
        room.accept("Ada", 2);
        break;
      }
    }
    await Promise.all([...clients, ...decisions].map(c => c.close()));
    const view = room.view();
    assert.equal(view.draft?.version, blocked ? 1 : 2);
    const trace = JSON.stringify(view);
    assert.ok([...markers, ...privateIds].every(value => !trace.includes(value)));
    assert.doesNotMatch(trace, /Owner-|ticket|bindingVersion|approval|enrollment|signature|[a-f0-9]{64}|reserved|private\.db/i);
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
    // A member can pass on the draft and still volunteer for checks.
    if (!choose) assert.equal(view.work.draft.holder, names[0]);
    else {
      assert.ok(names.includes(view.work.draft.holder!));
      assert.ok(dispatches.every(e => e.actor !== view.work.draft.holder));
    }
    const last = view.events.at(-1)!;
    const wallMs = Math.ceil(performance.now() - start);
    const verified = wallMs <= limitMs && view.accepted === 2 && last.actor === "Ada"
      && last.type === "draft.accepted" && last.sources?.join(",") === "run/42,run/43"
      && view.events.filter(e => e.type === "draft.challenged").length === 1
      && room.executions === 2 && runs === 2 && approvals === 2 && dispatches.length === 2;
    return { ...(choose && { draftHolder: view.work.draft.holder }), condition, reverse, wallMs, verified, blocked, approvals, retries, dispatches: dispatches.length,
      replayRefusals, privateDecisions: decisions.length ? privateIds.length : 0, peerRuns: usage[0]!.spent,
      executions: room.executions, runs, calls, deniedReads,
      ...(protectedApprovals ? { checked: decisions.reduce((n, d) => n + d.checked, 0) } : {}),
      ...(membership ? { connections: clients.map(c => c.connections) } : {}) };
  } finally {
    await Promise.allSettled([...clients, ...decisions].map(c => c.stop()));
    await Promise.allSettled(signers.map(c => c.stop()));
    opened?.close();
    rmSync(root, { recursive: true, force: true });
  }
}

type Extra = "replayRefusals" | "privateDecisions" | "peerRuns";
type Completed = Awaited<ReturnType<typeof twoOwners>>;
type Interrupted = { condition: Condition; reverse: boolean; interrupted: true; wallMs: number };
type Trial = (Omit<Completed, Extra> & Partial<Pick<Completed, Extra>> | Interrupted) & { route?: Route };

function plan(paired: Pairing) {
  const cases: Condition[] = paired ? [...conditions, "denied"] : [...conditions];
  return cases.flatMap(condition => [false, true].flatMap(reverse => {
    const routes = routesFor(paired);
    return (reverse ? routes.reverse() : routes).map(route => ({ condition, reverse, route }));
  }));
}

export function ownerResults(trials: Trial[], paired: Pairing = false) {
  const expected = plan(paired);
  let verified = 0;
  let stopped = 0;
  let deniedReads = 0;
  const accepted = new Set<Trial>();
  assert.ok(trials.length > 0 && trials.length <= expected.length);
  for (const [index, row] of trials.entries()) {
    const { condition, reverse, wallMs } = row;
    const route = paired ? row.route : row.route ?? "host";
    assert.deepEqual({ condition, reverse, route }, expected[index]);
    assert.ok(Number.isSafeInteger(wallMs) && wallMs >= 0);
    if ("interrupted" in row) {
      assert.ok(row.interrupted === true && index === trials.length - 1);
      break;
    }
    const negative = condition === "expired" || condition === "revoked" || condition === "denied";
    const runs = negative ? 0 : 2;
    const answers = negative ? 1 : 2;
    deniedReads += row.deniedReads;
    assert.ok(Number.isSafeInteger(row.runs) && row.runs >= 0);
    if (signedMember(route)) {
      const second = condition === "reconnect" ? 2 : 1;
      if (!row.connections || row.connections.length !== 2 || row.connections.some((c, i) =>
        c.established !== (i === 0 ? 1 : second) || c.replays !== c.established
        || c.refused !== Number(i === 1 && condition === "revoked"))) continue;
    } else if (row.connections !== undefined) continue;
    if (paired && (row.replayRefusals !== answers || row.peerRuns !== 0 ||
      row.privateDecisions !== (route === "host" ? 0 : answers)
      || (route === "proof" || signedMember(route) ? row.checked !== answers + 2 : row.checked !== undefined))) continue;
    if (row.blocked === negative && row.verified === !negative && row.deniedReads === 4 && row.calls === 0
      && row.retries === (condition === "reconnect" ? 1 : 0) && wallMs <= limitMs
      && [row.approvals, row.dispatches, row.executions, row.runs].every(n => n === runs)) {
      accepted.add(row);
      if (negative) stopped++;
      else verified++;
    }
  }
  const result = { complete: accepted.size === expected.length, verified, stopped, deniedReads };
  if (typeof paired !== "string") return result;
  const summary = Object.fromEntries(routesFor(paired).map(route => {
    const group = trials.filter(t => t.route === route);
    const wallMs = group.reduce((sum, t) => sum + t.wallMs, 0);
    // A failed check removes credit, never its elapsed time or recorded charges.
    const credited = group.filter(t => accepted.has(t));
    const verified = credited.filter(t => "verified" in t && t.verified).length;
    const interrupted = group.some(t => "interrupted" in t);
    const units = interrupted ? null : group.reduce((sum, t) => sum + ("runs" in t ? t.runs : 0), 0);
    const connections = group.flatMap(t => "connections" in t ? t.connections ?? [] : []);
    const total = (key: "established" | "refused" | "replays") => connections.reduce((n, c) => n + c[key], 0);
    return [route, { attempted: group.length, verified,
      ...(signedMember(route) ? { established: total("established"), refused: total("refused"), replays: total("replays") } : {}),
      stops: credited.length - verified,
      checked: group.reduce((sum, t) => sum + ("checked" in t ? t.checked ?? 0 : 0), 0),
      wallMs, msPerVerified: verified ? wallMs / verified : null, units,
      unitsPerVerified: verified && units !== null ? units / verified : null }];
  }));
  return { ...result, summary };
}

export async function owners(paired: Pairing = false) {
  if (process.platform !== "darwin") throw new Error("The two-owner experiment requires macOS");
  const trials: Trial[] = [];
  for (const { condition, reverse, route } of plan(paired)) {
    const start = performance.now();
    try {
      trials.push({ route, ...await twoOwners(condition, reverse, route) });
    } catch {
      // Never record raw child messages, paths or ticket material. Stop the entire experiment.
      trials.push({ condition, reverse, route, interrupted: true, wallMs: Math.ceil(performance.now() - start) });
      break;
    }
  }
  return { deadlineMs: limitMs, ...ownerResults(trials, paired), trials };
}
