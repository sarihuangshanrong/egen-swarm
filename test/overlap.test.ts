import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { overlapResults, type OverlapRow } from "../scripts/overlap-metrics.ts";
import { overlapTrial } from "../scripts/overlap-trial.ts";
import { findingDeadlineMs } from "../scripts/finding-metrics.ts";

function measured(paired: boolean): OverlapRow[] {
  const name = paired ? "interruptions" : "overlap";
  return JSON.parse(readFileSync("docs/evidence/2026-12-27-archive-" + name + ".json", "utf8")).trials;
}

test("ES-06, ES-07: two live readers, visible commitment and failed reads have different costs", async () => {
  for (const reverse of [false, true]) {
    const plan = { caseId: "A2", reverse } as const;
    const [overlap, commit, late, timeout, silent] = await Promise.all([
      overlapTrial({ ...plan, route: "overlap" }),
      overlapTrial({ ...plan, route: "commit" }),
      overlapTrial({ ...plan, route: "departure" }, true),
      overlapTrial({ ...plan, route: "parallel-timeout" }, true),
      overlapTrial({ ...plan, route: "silent" }),
    ]);
    for (const r of [overlap, commit, late, timeout]) {
      assert.equal(r.interrupted, false);
      assert.deepEqual(r.reads, [1, Number(r !== commit)]);
      assert.equal(r.result?.source, "run-102");
      assert.equal(r.result?.status, "failed");
      assert.equal(r.additions, 1);
      assert.equal(r.simultaneous, r === overlap || r === timeout);
    }
    assert.equal(late.discarded, 1);
    assert.equal(timeout.timeouts, 1);
    assert.equal(silent.open, true);
    assert.deepEqual(silent.reads, [0, 0]);
    assert.equal(silent.offers, 0);
  }
});

test("Archive evidence counts every launch and requires the claimed overlap, citation and time", () => {
  const rows = measured(false);
  const report = overlapResults(rows, false);
  assert.equal(report.complete, true);
  assert.equal(report.summary.commit!.unitsPerVerified, 1);
  assert.equal(report.summary.overlap!.unitsPerVerified, 2);
  assert.equal(report.summary.silent!.unitsPerVerified, null);
  assert.equal(overlapResults(rows.slice(0, -1), false).complete, false);
  assert.throws(() => overlapResults([rows[1]!, ...rows.slice(1)], false));
  for (const change of [{ ready: 1 }, { simultaneous: false }, { result: null }, { offers: 1 }]) {
    const altered = structuredClone(rows);
    Object.assign(altered.find(r => r.route === "overlap")!, change);
    assert.equal(overlapResults(altered, false).complete, false);
  }
  const delayed = structuredClone(rows);
  delayed.find(r => r.route === "commit")!.wallUs = findingDeadlineMs * 1000 + 1;
  const late = overlapResults(delayed, false);
  assert.equal(late.complete, false);
  assert.equal(late.summary.commit!.unitsPerVerified, 8 / 7);
  rows.find(r => r.route === "departure")!.result!.snapshot = "101";
  assert.equal(overlapResults(rows, false).complete, false);
  const paired = measured(true);
  assert.equal(overlapResults(paired, true).complete, true);
  const first = paired[0]!;
  first.findingUs = first.wallUs + 1;
  assert.throws(() => overlapResults(paired, true));
});
