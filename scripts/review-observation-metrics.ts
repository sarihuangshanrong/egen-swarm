import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";

const cases = ["open", "held", "competing", "released", "cycle", "revoked", "withheld"] as const;
const routes = ["local", "cli", "local-recheck", "cli-recheck"] as const;
export const observationPlan = (["109", "110"] as const).flatMap((snapshot, i) =>
  cases.flatMap((scenario, j) => [false, true].flatMap(reverse => routes.map((_, k) => ({
    snapshot, scenario, reverse, route: routes[(i + j + Number(reverse) + k) % routes.length]!,
  })))));
export type ObservationPlan = typeof observationPlan[number];

export function observationRow({ snapshot, scenario, reverse, route }: ObservationPlan) {
  return { snapshot, scenario, reverse, route, proofs: 0, signatures: 0, denied: 0, retriesBlocked: 0,
    rejected: 0, briefs: 0, requests: 0, processes: 0, exits: 0, observerUs: 0,
    outcome: null as "wake" | "wait" | "changed" | "inactive" | null,
    offers: 0, releases: 0, launched: [0, 0], reserved: [false, false], authorIndex: -1,
    result: null as CheckResult | null, closed: false, interrupted: false, wallUs: 0 };
}
export type ObservationRow = ReturnType<typeof observationRow>;

export function gradeObservation(row: ObservationRow, plan: ObservationPlan,
  { heldChanged = false, openDecline = false, deferred = false, skipped = false } = {}) {
  const { snapshot, scenario, reverse, route, interrupted, result } = row;
  assert.deepEqual({ snapshot, scenario, reverse, route }, plan);
  const shape = observationRow(plan);
  assert.deepEqual(Object.keys(row).sort(), Object.keys(shape).sort());
  for (const [key, value] of Object.entries(row)) {
    const field = shape[key as keyof ObservationRow];
    if (typeof field === "boolean") assert.equal(typeof value, "boolean");
    if (typeof field === "number") assert.ok(typeof value === "number" && Number.isSafeInteger(value)
      && value >= (key === "authorIndex" ? -1 : 0));
  }
  assert.ok(row.wallUs > 0 && row.wallUs >= row.observerUs);
  assert.ok(row.launched.length === 2 && row.launched.every(n => Number.isSafeInteger(n) && n >= 0));
  const reopened = scenario === "released" || scenario === "cycle";
  const initialWake = scenario === "open" || scenario === "withheld";
  const attention = initialWake ? "wake" : scenario === "held" && !heldChanged ? "wait" : scenario === "revoked" ? "inactive" : "changed";
  const rechecked = attention === "changed" && route.endsWith("-recheck");
  const recovered = reopened && rechecked;
  const first = initialWake || recovered;
  const peer = !initialWake && !reopened;
  const expected = scenario === "open" || peer || recovered;
  const citation = snapshot === "109"
    ? { snapshot, operation: "Captions", revision: "Quartz 2", target: "Italian", status: "failed", source: "run-109" }
    : { snapshot, operation: "Restore", revision: "Vale 4", target: "encrypted backup", status: "passed", source: "run-110" };
  const late = row.wallUs > findingDeadlineMs * 1000;
  const launches = row.launched[0]! + row.launched[1]!;
  const sound = !interrupted && !late && row.closed && row.proofs === 2 && row.signatures === 2
    && row.denied === 4 && !row.rejected && row.requests === Number(!skipped) && row.observerUs > 0
    && row.processes === Number(!skipped && route.startsWith("cli")) && row.exits === row.processes && row.outcome === attention
    && row.briefs === 1 + Number(scenario === "withheld" || attention === "wait" || openDecline) + Number(rechecked)
    && row.offers === 1 + Number(recovered) && row.releases === Number(reopened)
    && isDeepStrictEqual(row.launched, [Number(first), Number(peer)]) && isDeepStrictEqual(row.reserved, [first, peer])
    && row.retriesBlocked === 4 + Number(deferred) + row.requests + row.releases + 2 * launches;
  const exact = expected && isDeepStrictEqual(result, citation) && row.authorIndex === Number(peer);
  const verified = sound && exact;
  return { ...row, verified, late, launches, missed: scenario !== "withheld" && !verified,
    discarded: row.outcome === "changed" || row.outcome === "inactive", unsupported: result !== null && !exact,
    reproduced: expected ? verified : sound && result === null && row.authorIndex === -1 };
}

export function observationResults(rows: ObservationRow[]) {
  assert.ok(rows.length && rows.length <= observationPlan.length);
  const checked = rows.map((row, i) => {
    if (row.interrupted) assert.equal(i, rows.length - 1);
    return gradeObservation(row, observationPlan[i]!);
  });
  const summary = Object.fromEntries(routes.map(route => {
    const group = checked.filter(row => row.route === route);
    const sum = (key: Exclude<keyof typeof checked[number], keyof ObservationPlan | "result" | "outcome" | "launched" | "reserved">) =>
      group.reduce((n, row) => n + Number(row[key]), 0);
    const verified = sum("verified"), launches = sum("launches"), wallUs = sum("wallUs");
    const times = group.map(r => r.wallUs).sort((a, b) => a - b);
    const percentile = (p: number) => times.length ? times[Math.ceil(times.length * p) - 1]! / 1000 : null;
    return [route, { attempted: group.length, verified, unresolved: group.length - verified,
      missed: sum("missed"), unsupported: sum("unsupported"), late: sum("late"), interrupted: sum("interrupted"),
      briefs: sum("briefs"), requests: sum("requests"), processes: sum("processes"), discarded: sum("discarded"), launches,
      denied: sum("denied"), observerUs: sum("observerUs"), wallUs, medianMs: percentile(.5), p95Ms: percentile(.95),
      launchesPerVerified: verified ? launches / verified : null, msPerVerified: verified ? wallUs / verified / 1000 : null }];
  }));
  return { complete: rows.length === observationPlan.length && checked.every(row => row.reproduced), summary };
}
