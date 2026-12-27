import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { concurrentResults, concurrentTradeoff, type ConcurrentRow } from "../scripts/concurrent-metrics.ts";

const data = JSON.parse(readFileSync("docs/evidence/2026-12-27-review-concurrent.json", "utf8"));
const rows: ConcurrentRow[] = data.trials;
const change = (scenario: ConcurrentRow["scenario"], edit: (row: ConcurrentRow) => void) => {
  const copy = structuredClone(rows);
  edit(copy.find(r => r.scenario === scenario && r.route === "reconsider")!);
  return copy;
};

test("ES-08, ES-09: compare only matched questions, decisions, launch costs and deadlines", () => {
  assert.deepEqual(concurrentResults(rows), { complete: true, summary: data.summary });
  assert.deepEqual(concurrentTradeoff(rows), { added: 8, saved: 24, extraDecisionsPerAvoidedLookup: 1 / 3 });
  assert.equal(concurrentTradeoff(rows.slice(0, -1)), null);
  const late = change("together", r => { r.questions[0]!.postUs = r.wallUs = 751000; });
  assert.equal(concurrentResults(late).summary.reconsider!.late, 1);
  assert.equal(concurrentTradeoff(late), null);
  assert.throws(() => concurrentResults(rows.toReversed()));
  assert.throws(() => concurrentResults(change("solo", r => Object.assign(r.questions[0]!, { member: "extra" }))));
});

test("ES-04, ES-06, ES-07: no credit for a missing turn, second settlement or incorrect citation", () => {
  for (const copy of [
    change("transient", r => r.lookups--), change("solo", r => r.retried--),
    change("withdraw", r => r.waits--), change("unknown", r => r.misses--),
    change("withhold", r => r.publications--), change("revoked", r => r.revoked = false),
    change("together", r => r.questions[0]!.released++), change("late", r => r.turns--),
    change("split", r => r.questions[1]!.reserved[1] = true),
    change("split", r => r.questions[1]!.authorIndex = 0),
    change("split", r => r.questions[1]!.result!.source = "run-116a"),
    change("decline", r => r.questions[0]!.launches++),
    change("together", r => r.wallUs = 5000001),
  ]) assert.equal(concurrentTradeoff(copy), null);
});
