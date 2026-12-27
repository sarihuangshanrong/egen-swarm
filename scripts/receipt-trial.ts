import assert from "node:assert/strict";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { qualified } from "../src/space.ts";
import { startDispute, submit } from "./dispute.ts";
import { privateApproval } from "./private-approval.ts";
import { receiptDeadline, type ReceiptPlan, type ReceiptTrial } from "./receipt-metrics.ts";
import { ownerClient, principal } from "./two-owners.ts";

// Only the evaluator keeps the lost response. No replacement process receives the ID.
export async function receiptTrial(plan: ReceiptPlan): Promise<ReceiptTrial> {
  const start = performance.now();
  const signal = AbortSignal.timeout(receiptDeadline);
  const root = mkdtempSync(join(realpathSync(tmpdir()), "egen-ack-"));
  const { condition, reverse, route } = plan;
  const [a, b] = reverse ? ["Jules", "Mira"] as const : ["Mira", "Jules"] as const;
  const journal = route === "journal";
  let active: Awaited<ReturnType<typeof startDispute>> | undefined;
  let approval: ReturnType<typeof privateApproval> | undefined;
  let phase = "setup";
  try {
    active = await startDispute(root, reverse, signal, journal);
    const { room, writer } = active;
    const reviewer = room.owner(b, principal(b));
    let deniedReads = active.deniedReads, restarts = 0;
    room.resolve("w1", "cancelled");
    room.reconcile("w1");
    room.review(2);
    await submit(writer, "claim");
    phase = "approval";
    approval = privateApproval(room, a, principal(a), root, false, signal, true);
    await approval.start();
    const proposal = await writer.propose();
    assert.equal(proposal.type, "send");
    assert.deepEqual(proposal.command, { type: "dispatch", scope: "workaround", generation: 2 });
    assert.equal(writer.send(proposal).type, "refused");
    const answer = await approval.prepare();
    assert.ok(answer.submit());
    assert.ok(!answer.submit());
    assert.equal(writer.owner.usage().reserved, 0);
    phase = "dispatch";
    const original = condition === "unsent" ? undefined : await writer.retry();
    if (original) assert.equal(original.type, "recorded");
    if (route !== "connected") await writer.stop();
    const settle = () => {
      room.resolve("w2", "completed");
      room.reconcile("w2");
      room.reconcile("w2");
    };
    if (condition === "settled") settle();
    if (condition === "revised") writer.owner.revise({ actions: [], runs: 2, modelCalls: 0, backends: [] });
    phase = "recovery";
    if (route !== "connected") {
      active.writer = ownerClient(room, root, a, b, signal, journal);
      deniedReads += await active.writer.start();
      restarts++;
    }
    const current = active.writer;
    const before = room.view();
    const balance = writer.owner.usage();
    const found = await current.recover("workaround", 2);
    const recovered = found?.reply.type === "recorded";
    if (found) {
      assert.ok(found.id === proposal.id);
      if (recovered) {
        assert.deepEqual(found.reply, original);
        assert.equal(await current.recover("workaround", 2), undefined);
      } else assert.equal(found.reply.type, "refused");
    }
    assert.deepEqual(room.view(), before);
    assert.deepEqual(writer.owner.usage(), balance);
    const reservedAtLookup = balance.reserved + reviewer.usage().reserved;
    if (condition !== "settled") assert.throws(() => room.accept("Ada", 1), /Review failed/);
    phase = "settlement";
    if (condition === "pending" || condition === "revised") settle();
    phase = "review";
    if (condition === "unsent") {
      assert.equal(room.view().work.workaround.phase, "held");
    } else if (condition === "revised") {
      assert.throws(() => room.member(a).send("late", { type: "draft", text: qualified, sources: ["run/42", "run/43"] }),
        /denied/);
    } else {
      await submit(current, "draft");
      room.accept("Ada", 2);
    }
    const view = room.view();
    const last = view.events.at(-1);
    const accepted = view.accepted === 2 && view.draft?.text === qualified && last?.type === "draft.accepted"
      && last.actor === "Ada" && last.sources?.join(",") === "run/42,run/43";
    if (!accepted) {
      assert.equal(view.accepted, undefined);
      assert.equal(view.draft?.version, 1);
      assert.throws(() => room.accept("Ada", 2), /Review failed/);
    }
    const trace = JSON.stringify(view);
    assert.ok(!trace.includes(proposal.id) && !trace.includes(answer.request.id));
    assert.doesNotMatch(trace, /Owner-|ticket|private-record-|bindingVersion|approval|reserved|private\.db/i);
    assert.equal(view.events.filter(e => e.type === "draft.challenged").length, 1);
    const old = reviewer.usage(), next = current.owner.usage();
    assert.ok(room.executions <= 2 && old.spent <= 1 && next.spent <= 1);
    assert.ok(view.events.filter(e => e.type === "sandbox.dispatched").length <= 3);
    phase = "exit";
    await Promise.all([current.close(), approval.close()]);
    return { ...plan, accepted, disputed: view.draft?.disputed === true, recovered, lookups: Number(!!found),
      restarts, deniedReads, dispatches: view.events.filter(e => e.type === "sandbox.dispatched").length,
      executions: room.executions, reviewerSpent: old.spent, writerSpent: next.spent, reservedAtLookup,
      reservedAtEnd: old.reserved + next.reserved, calls: old.calls + next.calls, wallMs: Math.ceil(performance.now() - start) };
  } catch {
    return { ...plan, interrupted: phase, wallMs: Math.ceil(performance.now() - start) };
  } finally {
    await Promise.allSettled([active?.writer.stop(), approval?.stop()]);
    active?.room.close();
    rmSync(root, { recursive: true, force: true });
  }
}
