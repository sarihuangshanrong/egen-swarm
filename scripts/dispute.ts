import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DurableRoom } from "../src/durable-room.ts";
import { actions } from "../src/security.ts";
import { qualified } from "../src/space.ts";
import { notebook, ownerClient, principal } from "./two-owners.ts";
import { privateApproval } from "./private-approval.ts";
import { disputeDeadline as limitMs, type Plan, type Trial } from "./dispute-metrics.ts";

const identity = { space: "release", thread: "offline", requester: "Ada" };
const grant = { actions, runs: 2, modelCalls: 0, backends: [] };
const names = (reverse: boolean) => reverse ? ["Jules", "Mira"] as const : ["Mira", "Jules"] as const;
const open = (root: string) => new DurableRoom(join(root, "room.db"), identity);
const marker = (name: string) => "private-record-" + name;
type Writer = ReturnType<typeof ownerClient>;

export async function submit(writer: Writer, type: string) {
  const proposal = await writer.propose();
  assert.equal(proposal.type, "send");
  assert.equal(proposal.command.type, type);
  const result = writer.send(proposal);
  assert.equal(result.type, "recorded");
  return result;
}

// Identical prefix on both routes. The process that creates the disputed room
// has no knowledge of the eventual receipt or replacement owner's answer.
export async function startDispute(root: string, reverse: boolean, signal: AbortSignal, journal = false) {
  const [a, b] = names(reverse);
  const room = open(root);
  for (const name of [a, b]) {
    room.join(name, principal(name), grant);
    mkdirSync(join(root, name));
    const db = notebook(name, join(root, name, "private.db"));
    try { db.remember({ id: "seed", kind: "method", topic: "private", text: marker(name) }); }
    finally { db.close(); }
  }
  const writer = ownerClient(room, root, a, b, signal, journal);
  try {
    const deniedReads = await writer.start();
    assert.equal(deniedReads, 2);
    await submit(writer, "claim");
    const peer = room.member(b), reviewer = room.owner(b, principal(b));
    for (const scope of ["clean", "workaround"] as const) {
      peer.send(scope, { type: "claim", scope, generation: 0 });
      if (scope === "clean") await submit(writer, "draft");
      const command = { type: "dispatch", scope, generation: 1 } as const;
      const id = "dispatch-" + scope;
      assert.throws(() => peer.send(id, command), /approval_required/);
      const request = reviewer.pending()[0]!;
      reviewer.decide(request.id, "allow-once");
      peer.send(id, command);
      if (scope === "clean") {
        room.resolve("c1", "completed");
        room.reconcile("c1");
        peer.send("challenge", { type: "challenge", version: 1 });
      }
      assert.ok(!JSON.stringify(room.view()).includes(request.id));
    }
    reviewer.revoke();
    assert.throws(() => peer.read(), /Stale|Inactive/);
    assert.equal(room.view().work.workaround.phase, "unknown");
    return { room, writer, deniedReads };
  } catch (error) {
    await writer.stop();
    room.close();
    throw error;
  }
}

export async function restartDispute(root: string, reverse: boolean, signal: AbortSignal) {
  const [a, b] = names(reverse);
  const child = spawnSync(process.execPath, [join(import.meta.dirname, "fixtures/dispute-exit.ts"), root, String(reverse)], {
    timeout: limitMs, killSignal: "SIGKILL", encoding: "utf8", env: {}, stdio: ["ignore", "pipe", "pipe"],
  });
  assert.ifError(child.error);
  assert.equal(child.signal, "SIGKILL");
  assert.equal(child.stdout, "disputed");
  const room = open(root);
  const writer = ownerClient(room, root, a, b, signal);
  try {
    assert.equal(await writer.start(), 2);
    return { room, writer };
  } catch (error) {
    await writer.stop();
    room.close();
    throw error;
  }
}

export async function disputeTrial(plan: Plan): Promise<Trial> {
  const { reverse, outcome, route } = plan;
  const [a, b] = names(reverse);
  const start = performance.now();
  const signal = AbortSignal.timeout(limitMs);
  const root = mkdtempSync(join(realpathSync(tmpdir()), "egen-dispute-"));
  let active: { room: DurableRoom; writer: Writer } | undefined;
  let decision: ReturnType<typeof privateApproval> | undefined;
  let phase = "setup";
  let approvalRestarts = 0, staleRefusals = 0, decisionReplays = 0, dispatchReplays = 0, retries = 0;
  try {
    const restarted = route === "restarted";
    active = await (restarted ? restartDispute : startDispute)(root, reverse, signal);
    const { room, writer } = active;
    phase = "recovery";
    const original = room.owner(b, principal(b));
    assert.throws(() => room.approvals(a, principal(b)), /Wrong owner/);
    assert.throws(() => room.approvals(b, principal(b)), /Inactive/);
    assert.ok(room.view().draft?.disputed);
    assert.equal(room.view().work.workaround.operation, "w1");
    assert.equal(room.view().work.workaround.phase, "unknown");
    assert.deepEqual(original.usage(), { spent: 1, reserved: 1, calls: 0 });
    room.reconcile("w1");
    room.review(1);
    assert.equal((await writer.propose()).type, "wait");
    assert.throws(() => room.member(a).send("early", { type: "claim", scope: "workaround", generation: 1 }), /Occupied/);
    assert.throws(() => room.accept("Ada", 1), /Review failed/);
    phase = "receipt";
    if (outcome !== "unknown") {
      room.resolve("w1", outcome === "completed" ? "completed" : "cancelled");
      room.reconcile("w1");
      room.reconcile("w1");
    }
    if (outcome !== "completed" && outcome !== "unknown") {
      room.review(2);
      await submit(writer, "claim");
      const openDecision = () => privateApproval(room, a, principal(a), root, outcome === "denied", signal, true);
      phase = "approval";
      decision = openDecision();
      await decision.start();
      const proposed = await writer.propose();
      assert.equal(proposed.type, "send");
      assert.deepEqual(proposed.command, { type: "dispatch", scope: "workaround", generation: 2 });
      assert.equal(writer.send(proposed).type, "refused");
      assert.deepEqual(original.pending(), []);
      const pending = writer.owner.pending()[0]!;
      assert.equal(pending.generation, 2);
      assert.throws(() => original.decide(pending.id, "allow-once"), /approval_expired/);
      if (restarted) {
        const delayed = await decision.prepare();
        await decision.stop();
        decision = openDecision();
        await decision.start(pending);
        approvalRestarts++;
        assert.equal(delayed.submit(), false);
        staleRefusals++;
      }
      const answer = await decision.prepare();
      assert.ok(answer.request.id === pending.id);
      if (outcome === "expired") room.review(pending.expiresAt);
      if (outcome === "revoked") writer.owner.revoke();
      assert.equal(answer.submit(), outcome !== "expired" && outcome !== "revoked");
      assert.equal(answer.submit(), false);
      decisionReplays++;
      assert.equal(room.executions, 1);
      assert.equal(writer.owner.usage().reserved, 0);
      phase = "dispatch";
      const receipt = await writer.retry();
      retries++;
      if (outcome === "cancelled") {
        assert.equal(receipt.type, "recorded");
        assert.deepEqual(await writer.retry(), receipt);
        dispatchReplays++;
        room.resolve("w2", "completed");
        room.reconcile("w2");
      } else assert.equal(receipt.type, "refused");
      assert.ok(!JSON.stringify(room.view()).includes(pending.id));
    }
    phase = "review";
    if (outcome === "completed" || outcome === "cancelled") {
      await submit(writer, "draft");
      room.accept("Ada", 2);
    } else assert.throws(() => room.accept("Ada", 2), /Review failed/);
    const view = room.view();
    const trace = JSON.stringify(view);
    assert.ok(!trace.includes(marker(a)) && !trace.includes(marker(b)));
    assert.doesNotMatch(trace, /Owner-|ticket|bindingVersion|approval|reserved|private\.db/i);
    assert.equal(view.events.filter(e => e.type === "draft.challenged").length, 1);
    const first = original.usage(), second = writer.owner.usage();
    if (outcome !== "completed" && outcome !== "cancelled") {
      assert.equal(view.accepted, undefined);
      assert.equal(view.draft?.version, 1);
      assert.ok(!view.events.some(e => e.type === "draft.accepted"));
    }
    const accepted = view.accepted === 2 && view.draft?.version === 2 && view.draft.text === qualified
      && view.events.at(-1)?.actor === identity.requester && view.events.at(-1)?.type === "draft.accepted" && view.events.at(-1)?.sources?.join(",") === "run/42,run/43";
    phase = "exit";
    await Promise.all([writer.close(), decision?.close()]);
    return { ...plan, accepted, disputed: view.draft?.disputed === true,
      dispatches: view.events.filter(e => e.type === "sandbox.dispatched").length, executions: room.executions,
      originalSpent: first.spent, replacementSpent: second.spent, originalReserved: first.reserved,
      replacementReserved: second.reserved, calls: first.calls + second.calls, hostRestarts: Number(restarted),
      approvalRestarts, staleRefusals, decisionReplays, dispatchReplays, retries, wallMs: Math.ceil(performance.now() - start) };
  } catch {
    // Retain the failure phase without paths, tickets, decisions or private identifiers.
    return { ...plan, interrupted: phase, wallMs: Math.ceil(performance.now() - start) };
  } finally {
    await Promise.allSettled([active?.writer.stop(), decision?.stop()]);
    active?.room.close();
    rmSync(root, { recursive: true, force: true });
  }
}
