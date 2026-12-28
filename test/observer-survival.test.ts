import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { survivalResults, type SurvivalRow } from "../scripts/survival-metrics.ts";

const report = JSON.parse(readFileSync("docs/evidence/2026-12-28-observer-survival.json", "utf8"));
const rows: SurvivalRow[] = report.trials;
test("ES-03, ES-07: observer failure, startup failure and clean exit preserve the same peer decisions", () => {
  const { complete, summary } = survivalResults(rows);
  assert.equal(complete, true);
  assert.deepEqual(summary, report.summary);
  assert.equal(rows.length, 72);
  for (const item of Object.values(summary)) {
    assert.equal(item.verified, 16);
    assert.equal(item.durable, 24);
    assert.equal(item.queries, 32);
    assert.equal(item.launches, 40);
    assert.equal(item.missed, 0);
  }
  assert.equal(summary.kill!.killed, 24);
  assert.equal(summary.missing!.failedStarts, 24);
  assert.equal(summary.missing!.starts, 0);
  assert.equal(survivalResults(rows.slice(0, -1)).complete, false);
  assert.throws(() => survivalResults(rows.toReversed()));
});

test("ES-09, ES-19: distinguish an unverified interruption from losing a durable answer or charge", () => {
  function change(update: (row: SurvivalRow) => void) {
    const copy = structuredClone(rows);
    update(copy.find(r => r.observer.fault === "kill" && r.scenario === "revoked-first")!);
    const scores = survivalResults(copy);
    assert.equal(scores.complete, false);
    return scores.summary.kill!;
  }
  assert.equal(change(r => r.observer.exit = "failed").verified, 16);
  for (const edit of [
    (r: SurvivalRow) => r.observer.reservations[0] = false,
    (r: SurvivalRow) => r.observer.reservations[2] = false,
    (r: SurvivalRow) => r.observer.reopened = false,
    (r: SurvivalRow) => r.questions[0]!.authorIndex = 0,
    (r: SurvivalRow) => r.questions[0]!.result!.source = "unrelated",
    (r: SurvivalRow) => r.questions[0]!.launches++,
  ]) {
    const scores = change(edit);
    assert.equal(scores.verified, 15);
    assert.equal(scores.missed, 1);
    assert.ok(scores.launches >= 40);
  }
  assert.throws(() => change(r => Object.assign(r.observer, { privateNote: "never share" })));
});
