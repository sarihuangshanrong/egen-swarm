import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { inspectionResults, type InspectionRow } from "../scripts/inspection-metrics.ts";
import { inspectionTrial } from "../scripts/inspection-trial.ts";

test("ES-06, ES-07: forced exit while the first reader waits does not start a second reader", async () => {
  const row = await inspectionTrial({ caseId: "A2", reverse: true, point: "running", route: "restart" });
  assert.ok(row.killed && row.waiting && row.blocked && !row.interrupted);
  assert.equal(row.observed, "pending");
  assert.deepEqual(row.launches, [0, 1]);
  assert.deepEqual(row.reserved, [false, true]);
  assert.equal(row.result?.source, "run-102");
  assert.equal(row.additions, 1);
});

test("ES-09: count all wall time and charges, distinguish blocked work from delivered evidence", () => {
  const rows: InspectionRow[] = JSON.parse(readFileSync("docs/evidence/2026-12-27-inspection-recovery.json", "utf8")).trials;
  const { summary, complete } = inspectionResults(rows);
  assert.ok(complete);
  const all = summary["restart-all"]!;
  assert.equal(all.verified, 32);
  assert.equal(all.units, 40);
  assert.equal(all.reservations, 48);
  assert.equal(all.msPerVerified, rows.reduce((n, r) => n + (r.route === "restart" ? r.wallUs : 0), 0) / 32000);
  assert.equal(summary["restart-unknown"]!.unitsPerVerified, null);
  assert.equal(inspectionResults(rows.slice(0, -1)).complete, false);
  for (const change of [{ killed: false }, { result: null }, { wallUs: 5000001 }, { reserved: [true, true] },
    { observed: "pending" }, { launches: [2, 0] }, { blocked: false }, { result: { ...rows[1]!.result, status: "passed" } }]) {
    const copy = structuredClone(rows);
    Object.assign(copy[1]!, change);
    assert.equal(inspectionResults(copy).complete, false);
  }
});
