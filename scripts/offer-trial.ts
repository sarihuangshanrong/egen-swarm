import assert from "node:assert/strict";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { finding, type CheckResult } from "../src/check-evidence.ts";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { queryArchive } from "./finding-trial.ts";
import { inspectionPair } from "./isolated-trial.ts";
import { reviewMs, type OfferPlan, type OfferRow } from "./offer-metrics.ts";
import type { privatePipe } from "./restricted-client.ts";

export async function offerTrial(plan: OfferPlan): Promise<OfferRow> {
  const start = performance.now();
  const { snapshot, reverse, point, policy } = plan;
  const started = point === "delayed" || point === "missing";
  const row: OfferRow = { ...plan, denied: 0, proofs: 0, refusedReplays: 0, refusedCommands: 0,
    released: false, reopenedUs: null, launches: 0, reservations: 0, originalReserved: false,
    pending: false, result: null, interrupted: false, wallUs: 0 };
  const root = realpathSync(mkdtempSync(join(tmpdir(), "egen-offer-")));
  const signal = AbortSignal.timeout(findingDeadlineMs);
  const names = reverse ? ["Ren", "Mira"] : ["Mira", "Ren"];
  const active = new Set([...names, "Requester"]);
  const required = snapshot === "109" ? { snapshot, operation: "Captions", revision: "Quartz 2", target: "Italian" }
    : { snapshot, operation: "Sync", revision: "Wren 9", target: "two devices" };
  const journal = new InspectionJournal(":memory:", "checks", { required, records: [] }, name =>
    active.has(name) ? { payer: "account-" + name, version: "1", ask: names.includes(name),
      answerScope: name === "Requester" } : undefined);
  const pipes: ReturnType<typeof privatePipe>[] = [];
  try {
    const requester = journal.bind("Requester");
    assert.ok(journal.linkReply(1, 0, "open"));
    const clients = await inspectionPair(root, names, policy, names[0]!, journal, requester, reviewMs, signal, pipes, row);
    const first = clients[0]!, peer = clients[1]!;
    const original = first.session;
    const question = await first.pipe.ask({ type: "observe", public: { thread: "checks/" + snapshot,
      view: first.read(), members: [...active], turn: 9, notice: { thread: "hours", event: "e1", until: 11 } } });
    assert.deepEqual(question, { type: "ask", revision: 1 });
    assert.equal(original.request(question).type, "posted");
    assert.ok(requester.answerScope(1, "confirmed"));
    const drafts = await Promise.all(clients.map(c => c.pipe.ask({ type: "opening", view: c.read() })));
    for (const draft of drafts) assert.deepEqual(draft, { type: "volunteer", revision: 1 });
    const offeredAt = performance.now();
    const offer = original.request(drafts[0]);
    assert.equal(offer.type, "offered");
    const view = first.read();
    const until = view.commitment!.reviewAt;
    if (point !== "lost") assert.deepEqual(await first.pipe.ask({ type: "accepted", id: offer.id, view }),
      { type: "received" });

    function refused(session: typeof original, message: unknown) {
      assert.equal(session.request(message).type, "refused");
      row.refusedCommands++;
    }
    async function launch(client: typeof first, accepted: { type: "offered"; id: string }) {
      const cmd = await client.pipe.ask(accepted);
      assert.deepEqual(cmd, { type: "start", id: accepted.id });
      const permission = client.session.request(cmd);
      assert.equal(permission.type, "launch");
      refused(client.session, cmd);
      const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
      assert.ok(!row.launches && remaining > 0);
      row.launches++;
      return queryArchive(permission.target, remaining);
    }
    const heldReceipt = started ? await launch(first, offer) : undefined;
    original.close();
    if (point === "revoked") active.delete(first.name);
    const resumed = await first.connect(original.ticket);
    assert.equal(!!resumed, point !== "revoked");
    if (resumed) {
      const live = resumed.request({ type: "read" });
      assert.equal(live.type, "view");
      const decision = await first.pipe.ask({ type: "resumed", view: live.view });
      if (point === "retained" && policy === "return") {
        assert.deepEqual(decision, { type: "release", id: offer.id });
        assert.equal(resumed.request(decision).type, "released");
        row.released = true;
      } else assert.deepEqual(decision, { type: "wait" });
    }
    const stale = [{ type: "start", id: offer.id }, { type: "release", id: offer.id }];
    for (const cmd of stale) refused(original, cmd);
    if (started && resumed) for (const cmd of stale) refused(resumed, cmd);
    if (!row.released && point !== "revoked") {
      assert.equal(peer.read().commitment?.state, started ? "pending" : "offered");
      while (Date.now() < until) await wait(until - Date.now(), undefined, { signal });
    }
    const latest = peer.read();
    refused(peer.session, drafts[1]);
    let receipt: CheckResult | undefined = heldReceipt;
    let id = offer.id;
    if (started) {
      assert.equal(latest.commitment?.state, "pending");
      assert.deepEqual(await peer.pipe.ask({ type: "opening", view: latest }), { type: "wait" });
      assert.ok(journal.reserved("account-" + first.name));
    } else {
      assert.ok(latest.reopened && !latest.commitment);
      row.reopenedUs = Math.ceil((performance.now() - offeredAt) * 1000);
      const draft = await peer.pipe.ask({ type: "opening", view: latest });
      assert.deepEqual(draft, { type: "volunteer", revision: 1, generation: 1 });
      const fresh = peer.session.request(draft);
      assert.equal(fresh.type, "offered");
      id = fresh.id;
      assert.notEqual(id, offer.id);
      for (const cmd of stale) {
        refused(original, cmd);
        if (resumed) refused(resumed, cmd);
      }
      assert.equal(peer.read().commitment?.holder, peer.name);
      receipt = await launch(peer, fresh);
    }
    if (point !== "missing") {
      assert.ok(journal.settle(id, receipt));
      assert.equal(journal.settle(id, receipt), false);
    }
    const final = peer.read();
    row.pending = final.commitment?.state === "pending";
    row.result = finding(final.required, final.records) ?? null;
    assert.equal(requester.questions()?.length, 1);
    assert.doesNotMatch(JSON.stringify(final), /account-|ticket|proof|handle|afterReply/);
    assert.ok(!JSON.stringify(final).includes(id));
    await Promise.all(pipes.map(p => p.close()));
  } catch {
    row.interrupted = true;
    await Promise.allSettled(pipes.map(p => p.stop()));
  } finally {
    row.originalReserved = journal.reserved("account-" + names[0]);
    row.reservations = names.filter(name => journal.reserved("account-" + name)).length;
    journal.close();
    rmSync(root, { recursive: true, force: true });
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return row;
}
