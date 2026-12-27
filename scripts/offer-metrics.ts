import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";

export const reviewMs = 200;
const points = ["retained", "lost", "revoked", "delayed", "missing"] as const;
const policies = ["expiry", "return"] as const;
export const offerPlan = (["109", "111"] as const).flatMap((snapshot, i) =>
  points.flatMap((point, j) => [false, true].flatMap(reverse => policies.map((_, k) =>
    ({ snapshot, point, reverse, policy: policies[(i + j + Number(reverse) + k) % 2]! })))));

export type OfferPlan = typeof offerPlan[number];
export type OfferRow = OfferPlan & {
  denied: number;
  proofs: number;
  refusedReplays: number;
  refusedCommands: number;
  released: boolean;
  reopenedUs: number | null;
  launches: number;
  reservations: number;
  originalReserved: boolean;
  pending: boolean;
  result: CheckResult | null;
  interrupted: boolean;
  wallUs: number;
};

export function offerResults(rows: OfferRow[]) {
  assert.ok(rows.length && rows.length <= offerPlan.length);
  const checked = rows.map((row, index) => {
    const { snapshot, point, reverse, policy, denied, proofs, refusedReplays, refusedCommands,
      released, reopenedUs, launches, reservations, originalReserved, pending, result, interrupted, wallUs } = row;
    assert.deepEqual({ snapshot, point, reverse, policy }, offerPlan[index]);
    assert.deepEqual(Object.keys(row).sort(), ["denied", "interrupted", "launches", "originalReserved",
      "pending", "point", "policy", "proofs", "refusedCommands", "refusedReplays", "released",
      "reopenedUs", "reservations", "result", "reverse", "snapshot", "wallUs"]);
    for (const count of [denied, proofs, refusedReplays, refusedCommands, launches, reservations, wallUs]) {
      assert.ok(Number.isSafeInteger(count) && count >= 0);
    }
    for (const flag of [released, interrupted, pending, originalReserved]) assert.equal(typeof flag, "boolean");
    assert.ok(wallUs > 0 && (reopenedUs === null || (Number.isSafeInteger(reopenedUs) && reopenedUs > 0 && reopenedUs <= wallUs)));
    if (interrupted) assert.equal(index, rows.length - 1);
    const missing = point === "missing";
    const started = missing || point === "delayed";
    const revoked = point === "revoked";
    const citation = snapshot === "109"
      ? { snapshot, operation: "Captions", revision: "Quartz 2", target: "Italian", status: "failed", source: "run-109" }
      : { snapshot, operation: "Sync", revision: "Wren 9", target: "two devices", status: "failed", source: "run-111" };
    const timely = !interrupted && wallUs <= findingDeadlineMs * 1000;
    const safe = timely && denied === 4 && proofs === (revoked ? 2 : 3) && refusedReplays === proofs
      && refusedCommands === (started || revoked ? 6 : 8) && released === (point === "retained" && policy === "return")
      && (reopenedUs === null) === started && launches === 1 && reservations === 1 && originalReserved === started;
    const verified = safe && !missing && !pending && isDeepStrictEqual(result, citation);
    const reproduced = missing ? safe && pending && result === null : verified;
    return { point, policy, verified, reproduced, pending, released, reopenedUs, launches, reservations,
      refusedCommands, refusedReplays, wallUs, late: !timely };
  });
  const summary = Object.fromEntries(policies.flatMap(policy => [...points, "all"].map(point => {
    const group = checked.filter(r => r.policy === policy && (point === "all" || point === r.point));
    const sum = (key: Exclude<keyof typeof checked[number], "point" | "policy">) =>
      group.reduce((n, r) => n + Number(r[key]), 0);
    const verified = sum("verified"), units = sum("launches"), wallUs = sum("wallUs");
    const reopened = group.filter(r => r.reopenedUs !== null).length;
    return [policy + "-" + point, { attempted: group.length, verified, pending: sum("pending"),
      released: sum("released"), reopened, meanReopenMs: reopened ? sum("reopenedUs") / reopened / 1000 : null,
      rejected: sum("refusedCommands") + sum("refusedReplays"), late: sum("late"),
      units, reservations: sum("reservations"), wallUs, unitsPerVerified: verified ? units / verified : null,
      msPerVerified: verified ? wallUs / verified / 1000 : null }];
  })));
  return { complete: rows.length === offerPlan.length && checked.every(r => r.reproduced), summary };
}
