import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { observerResults, type Sequence } from "../scripts/observer-metrics.ts";

const evidence = JSON.parse(readFileSync("docs/evidence/2026-12-26-openclaw-reuse.json", "utf8"));
const trials: Sequence[] = evidence.trials;

test("All sequence time counts, including startup, shutdown and unusable turns", () => {
  const summary = observerResults(trials);
  assert.deepEqual(summary, evidence.summary);
  assert.equal(summary.complete, true);
  assert.equal(summary.reuse.usable, 8);
  const slower = structuredClone(trials);
  slower[1]!.elapsedMs += 800;
  assert.equal(observerResults(slower).reuse.msPerUsable, summary.reuse.msPerUsable! + 100);
});

test("No unit latency for an unmatched or interrupted route or unauthorized result", () => {
  assert.equal(observerResults(trials.slice(0, -1)).fresh.msPerUsable, null);
  assert.throws(() => observerResults(trials.slice(1)));
  for (const edit of [{ closedOnRevoke: false }, { processes: 2 }, { interrupted: true }]) {
    const rows = structuredClone(trials);
    Object.assign(rows[3]!, edit);
    assert.equal(observerResults(rows).fresh.msPerUsable, null);
  }
  const rows = structuredClone(trials);
  rows[1]!.turns[1]!.actual = "wake";
  const changed = observerResults(rows);
  assert.equal(changed.reuse.falseWakes, 1);
  assert.equal(changed.reuse.msPerUsable, null);
});
