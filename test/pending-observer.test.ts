import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { independentReview } from "../src/review-observer.ts";
import { pendingPlan, pendingResults, type PendingRow } from "../scripts/pending-observer-metrics.ts";

function report() {
  return JSON.parse(readFileSync("docs/evidence/2026-12-28-pending-observer.json", "utf8"));
}

test("ES-03, ES-04: a veto hides recoverable checks and a peer still volunteers independently", () => {
  const { trials, summary } = report();
  const rows: PendingRow[] = trials;
  assert.deepEqual(pendingResults(rows), { complete: true, summary });
  assert.equal(rows.length, 120);
  for (const base of rows.filter(r => r.route === "member")) {
    const group = rows.filter(r => r.snapshot === base.snapshot && r.scenario === base.scenario && r.reverse === base.reverse);
    assert.equal(group.length, 5);
    for (const row of group) {
      const missed = row.route === "cli-gate" && ["ready", "delayed"].includes(base.scenario);
      assert.deepEqual(row.questions[0]!.result, missed ? null : base.questions[0]!.result);
      if (["backup", "revoked-first"].includes(base.scenario)) assert.equal(row.questions[0]!.authorIndex, 1);
      if (base.scenario === "withdraw-retry") assert.equal(row.lookups, row.route === "cli-gate" ? 0 : 1);
    }
  }
  assert.equal(summary["cli-gate"].missed, 8);
  assert.equal(summary["cli-advice"].verified, 16);
  assert.equal(summary["cli-parallel"].discarded, 16);
  assert.equal(summary.member.processes, 0);
  assert.equal(pendingResults(rows.slice(0, -1)).complete, false);
  assert.throws(() => pendingResults(rows.toReversed()));
});

test("ES-07, ES-09, ES-19: losing a check removes credit while paid and repeated work stays visible", () => {
  const edit = (change: (r: PendingRow) => void) => {
    const rows: PendingRow[] = report().trials;
    change(rows.find(r => r.route === "cli-advice" && r.scenario === "delayed")!);
    return pendingResults(rows);
  };
  for (const change of [
    (r: PendingRow) => r.blocked--,
    (r: PendingRow) => r.denied--,
    (r: PendingRow) => r.processes--,
    (r: PendingRow) => r.requests--,
    (r: PendingRow) => r.retried--,
    (r: PendingRow) => r.lookups++,
    (r: PendingRow) => r.questions[0]!.launches++,
    (r: PendingRow) => r.questions[0]!.reserved[0] = false,
    (r: PendingRow) => r.questions[0]!.result!.source = "run-123",
    (r: PendingRow) => r.wallUs = 5_000_001,
  ]) {
    const { complete, summary } = edit(change);
    assert.equal(complete, false);
    assert.equal(summary["cli-advice"]!.verified, 15);
    assert.ok(summary["cli-advice"]!.launches >= 40);
  }
  assert.throws(() => edit(r => Object.assign(r, { privateNote: "unexpected" })));
});

test("An interruption after receiving a reply preserves the initial read, query and observer costs", () => {
  const rows: PendingRow[] = report().trials;
  const index = pendingPlan.findIndex(r => r.route === "cli-parallel" && r.scenario === "absent");
  const partial = rows.slice(0, index + 1);
  const row = partial.at(-1)!;
  const previous = pendingResults(partial.slice(0, -1)).summary["cli-parallel"]!;
  Object.assign(row, { interrupted: true, settledUs: 0, disposition: "none", blocked: 0 });
  const { complete, summary } = pendingResults(partial);
  assert.equal(complete, false);
  const after = summary["cli-parallel"]!;
  assert.equal(after.interrupted, 1);
  assert.equal(after.verified, previous.verified);
  assert.equal(after.launches, previous.launches + 1);
  assert.equal(after.lookups, previous.lookups + 2);
  assert.equal(after.processes, previous.processes + 1);
  assert.equal(after.wallUs, previous.wallUs + row.wallUs);
});

test("ES-04, ES-07: a failed observer does not close a peer's pipe while its decision is pending", async () => {
  let finish!: (handled: boolean) => void;
  const peer = new Promise<boolean>(resolve => { finish = resolve; });
  let finished = false;
  const observer = Promise.reject(new Error("Interrupted observer"));
  const outcome = independentReview(peer, observer).finally(() => { finished = true; });
  await new Promise<void>(resolve => setImmediate(resolve));
  assert.equal(finished, false);
  finish(true);
  const result = await outcome;
  assert.equal(result.member, true);
  assert.equal(result.observer.status, "rejected");
  assert.match(result.observer.reason.message, /Interrupted observer/);
  await assert.rejects(independentReview(Promise.reject(new Error("Peer failed")), observer), /Peer failed/);
  assert.equal(finished, true);
});
