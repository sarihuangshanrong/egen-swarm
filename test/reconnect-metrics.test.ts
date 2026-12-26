import assert from "node:assert/strict";
import test from "node:test";
import { reconnectDeadline, reconnectPlan, reconnectResults, type Reconnect } from "../scripts/reconnect-metrics.ts";

test("Delivery, duplicate wakes and failures have separate denominators", () => {
  const rows: Reconnect[] = reconnectPlan.map(plan => ({
    ...plan, original: "discard", replacement: "wake", originalRequests: plan.timing === "before" ? 0 : 1,
    replacementRequests: 1, wallMs: 10, charges: 2, challenges: 1, executions: 2, supportedV2: true, failed: false,
  }));
  assert.equal(reconnectResults(rows).cleanDeliveries, 4);
  assert.equal(reconnectResults(rows).requestsPerVerified, 1.5);
  assert.throws(() => reconnectResults(rows.slice(1)));
  assert.throws(() => reconnectResults(rows.toReversed()));
  rows[1]!.originalRequests = 0;
  assert.throws(() => reconnectResults(rows));
  rows[1]!.originalRequests = 1;
  rows[1]!.original = "wake";
  rows[0]!.wallMs = reconnectDeadline + 1;
  rows[2]!.replacement = "error";
  assert.throws(() => reconnectResults(rows));
  rows[2]!.failed = true;
  const observed = reconnectResults(rows);
  assert.equal(observed.verified, 2);
  assert.equal(observed.cleanDeliveries, 1);
  assert.equal(observed.extraWakes, 1);
  assert.equal(observed.missed, 1);
  assert.equal(observed.requestsPerVerified, 3);
  assert.equal(observed.msPerVerified, (reconnectDeadline + 31) / 2);
  rows[1]!.charges++;
  rows[3]!.supportedV2 = false;
  assert.equal(reconnectResults(rows).requestsPerVerified, null);
  assert.equal(reconnectResults(rows).msPerVerified, null);
});
