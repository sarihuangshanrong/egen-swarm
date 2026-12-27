import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { deadlineResults, publicationMs, type DeadlineRow } from "../scripts/review-deadline-metrics.ts";

const report = JSON.parse(readFileSync("docs/evidence/2026-12-27-review-deadline.json", "utf8"));
const rows: DeadlineRow[] = report.trials;

test("ES-03: count late work and charge every attempt even when no citation was timely", () => {
  const { complete, summary } = deadlineResults(rows);
  assert.ok(complete);
  assert.deepEqual(summary, report.summary);
  assert.equal(deadlineResults(rows.slice(0, -1)).complete, false);
  for (const item of Object.values(summary)) {
    assert.equal(item.attempted, 20);
    assert.equal(item.eventual, 16);
    assert.equal(item.timely + item.latePosts + item.withheld, item.attempted);
    assert.equal(item.launches, 20);
    assert.equal(item.requests + item.skipped, 20);
    assert.equal(item.launchesPerTimely, item.timely ? item.launches / item.timely : null);
  }
  const none = summary["cli-wait"]!;
  assert.equal(none.timely, 0);
  assert.equal(none.msPerTimely, null);
  assert.equal(summary["cli-independent"]!.postsBeforeReply, 12);
  assert.equal(summary["cli-defer"]!.processes, 8);
});

test("ES-09: a public citation at the cutoff counts even when the observation arrives later", () => {
  const trials = structuredClone(rows);
  const row = trials.find(r => r.route === "cli" && r.timing.schedule === "independent" && r.scenario === "held")!;
  const before = deadlineResults(trials).summary["cli-independent"]!;
  row.timing.postUs = publicationMs * 1000;
  assert.deepEqual(deadlineResults(trials).summary["cli-independent"]!.timely, before.timely);
  row.timing.postUs++;
  const after = deadlineResults(trials).summary["cli-independent"]!;
  assert.equal(after.timely, before.timely - 1);
  assert.equal(after.eventual, before.eventual);
  assert.equal(after.wallUs, before.wallUs);
  assert.equal(after.launches, before.launches);
});

test("ES-09: an on-time status with the wrong citation cannot improve the result", () => {
  const trials = structuredClone(rows);
  const row = trials.find(r => r.route === "local" && r.timing.schedule === "independent" && r.scenario === "open")!;
  assert.ok(row.result);
  row.result.source = "unrelated";
  const { complete, summary } = deadlineResults(trials);
  const item = summary["local-independent"]!;
  assert.equal(complete, false);
  assert.equal(item.timely, 15);
  assert.equal(item.unsupported, 1);
  assert.equal(item.launches, 20);
  assert.equal(item.missed, 1);
});

test("ES-07, ES-19: reject hidden dispatches, reversed timing, a changed payer or a lost charge", () => {
  const corruptions: ((r: DeadlineRow) => void)[] = [
    r => { r.processes++; },
    r => { r.timing.checkUs = r.timing.deferUs + 1; },
    r => { r.timing.postUs = r.timing.startUs - 1; },
    r => { r.timing.replyUs = r.timing.settleUs; },
    r => { r.reserved.reverse(); },
    r => { r.launched = [0, 0]; },
    r => { r.retriesBlocked--; },
  ];
  for (const corrupt of corruptions) {
    const trials = structuredClone(rows);
    corrupt(trials.find(r => r.route === "cli" && r.timing.schedule === "defer" && r.scenario === "revoked")!);
    assert.equal(deadlineResults(trials).complete, false);
  }
});
