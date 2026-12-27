import assert from "node:assert/strict";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { enrollReviewers } from "./admission-trial.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { offsetMs, receiverRow, type ReceiverPlan } from "./receiver-metrics.ts";
import type { privatePipe } from "./restricted-client.ts";

export async function receiverTrial(plan: ReceiverPlan) {
  const { snapshot, scenario, route, reverse } = plan;
  const start = performance.now(), deadline = Date.now() + findingDeadlineMs;
  const elapsed = () => Math.ceil((performance.now() - start) * 1000);
  const signal = AbortSignal.timeout(findingDeadlineMs);
  const root = realpathSync(mkdtempSync(join(tmpdir(), "egen-receiver-")));
  const row = receiverRow(plan);
  const pipes: ReturnType<typeof privatePipe>[] = [];
  const journals: InspectionJournal[] = [];
  const revoked = scenario === "revoked" || scenario === "missing";
  const due = () => row.startUs + offsetMs * 1000;

  async function admit(primary: boolean) {
    const names = primary !== reverse ? ["Mira", "Ren"] : ["Ren", "Mira"];
    const stats = primary ? row.first : row.second;
    const target = primary === (snapshot === "109")
      ? { snapshot: "109", operation: "Captions", revision: "Quartz 2", target: "Italian" }
      : { snapshot: "110", operation: "Restore", revision: "Vale 4", target: "encrypted backup" };
    // Independent grant clock. A blocked event loop cannot extend permission.
    const journal = new InspectionJournal(":memory:", "archive", { required: target, records: [] }, name =>
      primary && revoked && name === names[0] && row.startUs && elapsed() >= due()
        ? undefined : { payer: "account-" + name, version: "1", review: "share" });
    journals.push(journal);
    const read = journal.bind("Requester").read;
    const policies = primary && scenario === "withheld" ? ["withhold", "decline"] : ["public", "public"];
    const [reader, peer] = await enrollReviewers({
      root: mkdtempSync(join(root, "review-")), names, policies, target, start, signal, journal, pipes,
      row: stats, ceiling: () => "share", route: "brief", deadline, receiver: route,
      slowFirst: primary && scenario !== "ordinary", loseFirst: primary && scenario === "missing",
    });
    assert.ok(reader && peer);

    async function act(member: NonNullable<typeof reader>, original: boolean) {
      const { session, pipe } = member;
      const offer = session.request(await member.propose());
      assert.equal(offer.type, "offered");
      const command = await pipe.ask(offer);
      if (original) row.startUs = elapsed();
      const work = session.request(command);
      assert.equal(session.request(command).type, "refused");
      stats.retriesBlocked++;
      if (work.type === "reading") await work.ready;
      const receipt = work.type === "reading" ? work.take() : work;
      if (original) row.returnUs = elapsed();
      if (work.type === "reading") assert.equal(work.take().type, "refused");
      if (original && revoked) {
        assert.equal(receipt.type, "refused");
        assert.equal(session.request({ type: "brief" }).type, "refused");
        return;
      }
      assert.equal(receipt.type, "review");
      const decision = await pipe.ask(receipt);
      const result = session.request(decision);
      if (result.type === "posted") stats.postUs = elapsed();
      stats.withheld = result.type === "withheld";
      assert.equal(result.type, original && scenario === "withheld" ? "withheld" : "posted");
      assert.equal(session.request(decision).type, "refused");
      stats.retriesBlocked++;
    }
    function record() {
      const view = read()!;
      assert.ok(view.records.length <= 1 && view.commitment?.state !== "offered");
      stats.result = view.records[0] ?? null;
      stats.authorIndex = view.author ? names.indexOf(view.author) : -1;
      stats.pending = view.commitment?.state === "pending";
      stats.reserved = names.map(name => journal.reserved("account-" + name));
    }
    return { reader, peer, act, record, read, journal };
  }

  try {
    const [first, second] = await Promise.all([admit(true), admit(false)]);
    const primary = async () => {
      await first.act(first.reader, true);
      if (scenario === "revoked") {
        assert.equal(first.read()?.commitment, null);
        await first.act(first.peer, false);
      }
      if (scenario === "missing") {
        assert.equal(first.journal.discardExitedReview(1), false);
        assert.equal(first.peer.session.request({ type: "offer", generation: 1 }).type, "refused");
      }
      if (scenario === "withheld") assert.deepEqual(await first.peer.propose(), { type: "wait" });
    };
    const other = async () => {
      while (!row.startUs || elapsed() < due()) {
        await setTimeout(row.startUs ? Math.max(1, Math.ceil((due() - elapsed()) / 1000)) : 1, undefined, { signal });
      }
      row.serviceUs = elapsed();
      const view = first.read()!;
      if (view.commitment?.state === "pending") {
        assert.equal(first.peer.session.request({ type: "offer", generation: view.generation }).type, "refused");
        assert.deepEqual(view.records, []);
        assert.doesNotMatch(JSON.stringify(view), /token|account-|private|exited/);
        row.blockedOffer = true;
      }
      await second.act(second.reader, false);
    };
    const outcomes = await Promise.allSettled([primary(), other()]);
    for (const result of outcomes) if (result.status === "rejected") throw result.reason;
    first.record();
    second.record();
    await Promise.all(pipes.map(pipe => pipe.close()));
  } catch (error) {
    row.interrupted = true;
    console.error("Interrupted receiver pair", plan, error instanceof Error
      ? error.stack?.split("\n").filter(l => l.includes(" at ")).slice(0, 3) : "unknown");
    await Promise.allSettled(pipes.map(pipe => pipe.stop()));
  } finally {
    for (const journal of journals) journal.close();
    rmSync(root, { recursive: true, force: true });
    row.wallUs = elapsed();
  }
  return row;
}
