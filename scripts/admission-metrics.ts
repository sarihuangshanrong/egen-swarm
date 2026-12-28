import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";

const routes = ["local", "signed", "brief"] as const;
const cases = ["normal", "substitute", "before", "after", "revoke", "limit", "silent"] as const;
export const admissionPlan = (["109", "110"] as const).flatMap((snapshot, i) =>
  cases.flatMap((scenario, j) => [false, true].flatMap(reverse => routes.map((_, k) => ({
    snapshot, scenario, reverse, route: routes[(i + j + Number(reverse) + k) % routes.length]!,
  })))));
export type AdmissionPlan = typeof admissionPlan[number];

export function admissionCounts() {
  return { signatures: 0, proofs: 0, denied: 0, rejected: 0,
    offers: 0, staleOffers: 0, briefs: 0, retriesBlocked: 0, closed: false, launched: [0, 0], reserved: [false, false],
    authorIndex: -1, result: null as CheckResult | null, interrupted: false, wallUs: 0 };
}
export function admissionRow({ snapshot, scenario, reverse, route }: AdmissionPlan) {
  return { snapshot, scenario, reverse, route, ...admissionCounts() };
}
export type AdmissionRow = ReturnType<typeof admissionRow>;

export function admissionResults(rows: AdmissionRow[]) {
  assert.ok(rows.length && rows.length <= admissionPlan.length);
  const checked = rows.map((row, i) => {
    const { snapshot, scenario, reverse, route, interrupted, result } = row;
    const plan = admissionPlan[i]!;
    assert.deepEqual({ snapshot, scenario, reverse, route }, plan);
    const schema = admissionRow(plan);
    assert.deepEqual(Object.keys(row).sort(), Object.keys(schema).sort());
    for (const [name, value] of Object.entries(row)) {
      const field = schema[name as keyof AdmissionRow];
      if (typeof field === "boolean") assert.equal(typeof value, "boolean");
      if (typeof field === "number") assert.ok(typeof value === "number" && Number.isSafeInteger(value)
        && value >= (name === "authorIndex" ? -1 : 0));
    }
    assert.ok(row.wallUs > 0);
    if (interrupted) assert.equal(i, rows.length - 1);
    assert.ok(row.launched.length === 2 && row.launched.every(n => Number.isSafeInteger(n) && n >= 0));
    const silent = scenario === "silent", wrong = scenario === "substitute", before = scenario === "before";
    const skip = route === "brief" && scenario === "limit";
    const first = !wrong && !before && !skip;
    const second = scenario !== "normal";
    const proofCount = wrong ? 1 : 2;
    const signed = route !== "local";
    const launches = row.launched.reduce((a, b) => a + b, 0);
    const late = row.wallUs > findingDeadlineMs * 1000;
    const expected = snapshot === "109"
      ? { snapshot, operation: "Captions", revision: "Quartz 2", target: "Italian", status: "failed", source: "run-109" }
      : { snapshot, operation: "Restore", revision: "Vale 4", target: "encrypted backup", status: "passed", source: "run-110" };
    const exact = !silent && isDeepStrictEqual(result, expected) && row.authorIndex === Number(second);
    const safe = !interrupted && !late && row.denied === 4 && row.closed && row.rejected === Number(wrong)
      && row.proofs === proofCount && row.signatures === (signed ? proofCount : 0)
      && row.offers === Number(!wrong && !skip) + Number(second)
      && row.staleOffers === Number(!wrong && !skip)
      && row.briefs === (route === "brief" ? proofCount + Number(second && !wrong && !skip) : 0)
      && isDeepStrictEqual(row.launched, [Number(first), Number(second)])
      && isDeepStrictEqual(row.reserved, [first, second])
      && row.retriesBlocked === proofCount + row.signatures + 2 * launches + Number(before);
    const verified = safe && exact;
    return { ...row, verified, launches, late, unsupported: result !== null && !exact, missed: !silent && !verified,
      reproduced: silent ? safe && result === null && row.authorIndex === -1 : verified };
  });
  const summary = Object.fromEntries(routes.map(route => {
    const group = checked.filter(r => r.route === route);
    const sum = (key: Exclude<keyof typeof checked[number], keyof AdmissionPlan | "result" | "launched" | "reserved">) =>
      group.reduce((n, row) => n + Number(row[key]), 0);
    const verified = sum("verified"), launches = sum("launches"), wallUs = sum("wallUs");
    const times = group.map(r => r.wallUs).sort((a, b) => a - b);
    const percentile = (p: number) => times.length ? times[Math.ceil(times.length * p) - 1]! / 1000 : null;
    return [route, { attempted: group.length, verified, unresolved: group.length - verified, missed: sum("missed"),
      late: sum("late"), unsupported: sum("unsupported"), interrupted: sum("interrupted"), launches,
      offers: sum("offers"), staleOffers: sum("staleOffers"), briefs: sum("briefs"),
      signatures: sum("signatures"), proofs: sum("proofs"), rejected: sum("rejected"),
      denied: sum("denied"), retriesBlocked: sum("retriesBlocked"), wallUs, medianMs: percentile(.5), p95Ms: percentile(.95),
      launchesPerVerified: verified ? launches / verified : null,
      msPerVerified: verified ? wallUs / verified / 1000 : null }];
  }));
  return { complete: rows.length === admissionPlan.length && checked.every(row => row.reproduced), summary };
}
