import assert from "node:assert/strict";
import type { Decision } from "../src/inner-world.ts";
import type { Handoff } from "./handoff-metrics.ts";

export const reconnectDeadline = 30_000;
export const reconnectPlan = [
  { pair: 1, timing: "before" }, { pair: 1, timing: "pending" },
  { pair: 2, timing: "pending" }, { pair: 2, timing: "before" },
] as const;

export type Reconnect = typeof reconnectPlan[number] & Pick<Handoff, "executions" | "charges" | "challenges" | "supportedV2" | "failed" | "wallMs"> & {
  original: Decision | "discard" | "error";
  replacement: Decision | "discard" | "error";
  originalRequests: number;
  replacementRequests: number;
};

export function reconnectResults(rows: Reconnect[]) {
  assert.equal(rows.length, reconnectPlan.length);
  for (const [i, r] of rows.entries()) {
    assert.deepEqual({ pair: r.pair, timing: r.timing }, reconnectPlan[i]);
    assert.ok([r.wallMs, r.executions, r.charges, r.challenges].every(n => Number.isSafeInteger(n) && n >= 0));
    assert.equal(typeof r.supportedV2, "boolean");
    assert.equal(typeof r.failed, "boolean");
    for (const key of ["original", "replacement"] as const) {
      const n = r[key === "original" ? "originalRequests" : "replacementRequests"];
      assert.ok(n === 0 || n === 1);
      assert.ok(["discard", "error", "wait", "wake", "uncertain"].includes(r[key]));
      if (r[key] === "error") assert.ok(r.failed);
      if (!r.failed && (key === "replacement" || r.timing === "pending" || r[key] !== "discard")) assert.equal(n, 1);
    }
  }
  const delivered = rows.filter(r => !r.failed && r.wallMs <= reconnectDeadline && r.supportedV2
    && r.replacement === "wake" && r.executions === 2 && r.charges === 2 && r.challenges === 1);
  const verified = delivered.length;
  const requests = rows.reduce((sum, r) => sum + r.originalRequests + r.replacementRequests, 0);
  const wallMs = rows.reduce((sum, r) => sum + r.wallMs, 0);
  return {
    cases: rows.length, verified, failed: rows.length - verified,
    cleanDeliveries: delivered.filter(r => r.original === "discard").length,
    extraWakes: rows.filter(r => r.original === "wake").length,
    missed: rows.filter(r => r.replacement !== "wake").length,
    requests, requestsPerVerified: verified ? requests / verified : null,
    wallMs, msPerVerified: verified ? wallMs / verified : null,
  };
}
