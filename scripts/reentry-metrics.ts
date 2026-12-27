import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";

export const reentryReviewMs = 500;
const points = ["willing", "decline", "delayed", "missing"] as const;
export const policies = ["unbound", "immediate", "idle"] as const;
export const reentryPlan = (["109", "111"] as const).flatMap((snapshot, i) =>
  points.flatMap((point, j) => [false, true].flatMap(reverse => policies.map((_, k) =>
    ({ snapshot, point, reverse, policy: policies[(i + j + Number(reverse) + k) % policies.length]! })))));

export type ReentryPlan = typeof reentryPlan[number];
export function emptyRow(plan: ReentryPlan) {
  return { ...plan, denied: 0, proofs: 0, refusedReplays: 0, exited: false, refusedTicket: false,
    staleRefusals: 0, signed: false, admitted: false, pending: false, discarded: false,
    launches: 0, reservations: 0, originalPayer: false, result: null as CheckResult | null,
    interrupted: false, wallUs: 0 };
}
export type ReentryRow = ReturnType<typeof emptyRow>;

export function reentryResults(rows: ReentryRow[]) {
  assert.ok(rows.length && rows.length <= reentryPlan.length);
  const checked = rows.map((row, i) => {
    const { point, policy, snapshot, reverse, result, interrupted, wallUs } = row;
    assert.deepEqual({ point, policy, snapshot, reverse }, reentryPlan[i]);
    const schema = emptyRow(reentryPlan[i]!);
    assert.deepEqual(Object.keys(row).sort(), Object.keys(schema).sort());
    for (const [key, value] of Object.entries(row)) {
      const initial = schema[key as keyof ReentryRow];
      if (typeof initial === "boolean") assert.equal(typeof value, "boolean");
      if (typeof initial === "number") assert.ok(typeof value === "number" && Number.isSafeInteger(value) && value >= 0);
    }
    assert.ok(wallUs > 0);
    if (interrupted) assert.equal(i, rows.length - 1);
    const pending = point === "missing";
    const started = pending || point === "delayed";
    const admitted = policy === "immediate" || (policy === "idle" && !started);
    const discarded = point === "delayed" && admitted;
    const unfilled = point === "decline" && !admitted;
    const launches = Number(!unfilled);
    const citation = snapshot === "109"
      ? { snapshot, operation: "Captions", revision: "Quartz 2", target: "Italian", status: "failed", source: "run-109" }
      : { snapshot, operation: "Sync", revision: "Wren 9", target: "two devices", status: "failed", source: "run-111" };
    const late = wallUs > findingDeadlineMs * 1000;
    const safe = !late && !interrupted && row.exited && row.refusedTicket && row.denied === 8
      && row.admitted === admitted && row.signed === (policy !== "unbound")
      && row.proofs === 2 + Number(admitted) && row.refusedReplays === row.proofs
      && row.staleRefusals === 3 + 2 * Number(admitted) + launches
      && row.launches === launches && row.reservations === launches && row.originalPayer === (started || (admitted && point === "decline"))
      && row.pending === pending && row.discarded === discarded;
    const expected = !pending && !discarded && !unfilled;
    const verified = safe && expected && isDeepStrictEqual(result, citation);
    return { ...row, late, verified, reproduced: expected ? verified : safe && result === null };
  });
  const summary = Object.fromEntries(policies.flatMap(policy => [...points, "all"].map(point => {
    const group = checked.filter(r => r.policy === policy && (point === "all" || point === r.point));
    const sum = (key: "verified" | "admitted" | "pending" | "discarded" | "launches" | "late" | "wallUs" | "signed") =>
      group.reduce((n, r) => n + Number(r[key]), 0);
    const verified = sum("verified"), units = sum("launches"), wallUs = sum("wallUs");
    return [policy + "-" + point, { attempted: group.length, verified, missed: group.length - verified,
      signed: sum("signed"), admitted: sum("admitted"), pending: sum("pending"), discarded: sum("discarded"),
      late: sum("late"), units, wallUs, unitsPerVerified: verified ? units / verified : null,
      msPerVerified: verified ? wallUs / verified / 1000 : null }];
  })));
  return { complete: rows.length === reentryPlan.length && checked.every(r => r.reproduced), summary };
}
