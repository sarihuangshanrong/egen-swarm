import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { publicationMs } from "./review-deadline-metrics.ts";

const routes = ["wait", "lookup"] as const;
const cases = ["normal", "match", "decline", "withhold", "unknown", "snapshot", "payer", "operation"] as const;
export const exitPlan = (["109", "110"] as const).flatMap((snapshot, i) =>
  cases.flatMap((scenario, j) => [false, true].flatMap(reverse => routes.map((_, k) => ({
    snapshot, scenario, reverse, route: routes[(i + j + Number(reverse) + k) % 2]!,
  })))));
export type ExitPlan = typeof exitPlan[number];
export function exitRow<T extends { snapshot: string; scenario: string; reverse: boolean; route: string }>(plan: T) {
  return { ...plan, killed: false, denied: 0, admissions: 0, probes: 0,
    lookups: 0, accepted: false, duplicatesBlocked: 0, retriesBlocked: 0, launched: [0, 0], reserved: [false, false],
    pending: false, declined: false, withheld: false, authorIndex: -1, result: null as CheckResult | null,
    postUs: 0, wallUs: 0, interrupted: false };
}
export type ExitRow = ReturnType<typeof exitRow<ExitPlan>>;

export function validateExitRow<T extends ReturnType<typeof exitRow>>(row: T, shape: T, members: number, last: boolean) {
  const { wallUs, postUs } = row;
  assert.deepEqual(Object.keys(row).sort(), Object.keys(shape).sort());
  for (const [key, value] of Object.entries(row)) {
    const field = shape[key as keyof T];
    if (typeof field === "boolean") assert.equal(typeof value, "boolean");
    if (typeof field === "number") assert.ok(typeof value === "number" && Number.isSafeInteger(value)
      && value >= (key === "authorIndex" ? -1 : 0));
  }
  if (row.interrupted) assert.ok(last);
  assert.ok(wallUs > 0 && postUs <= wallUs && row.launched.length === members
    && row.launched.every(n => Number.isSafeInteger(n) && n >= 0));
}

export function summarizeExits(group: (ReturnType<typeof exitRow> & {
  verified: boolean; timely: boolean; unsupported: boolean; overrun: boolean; launches: number;
})[]) {
  const sum = (key: "verified" | "timely" | "pending" | "declined" | "withheld" | "unsupported" | "overrun"
    | "interrupted" | "launches" | "wallUs" | "accepted" | "lookups") => group.reduce((n, r) => n + Number(r[key]), 0);
  const verified = sum("verified"), timely = sum("timely"), launches = sum("launches"), wallUs = sum("wallUs");
  const times = group.filter(r => r.verified).map(r => r.postUs).sort((a, b) => a - b);
  const percentile = (p: number) => times.length ? times[Math.ceil(times.length * p) - 1]! / 1000 : null;
  return { attempted: group.length, timely, verified, late: verified - timely,
    pending: sum("pending"), declined: sum("declined"), withheld: sum("withheld"), unsupported: sum("unsupported"),
    overruns: sum("overrun"), interrupted: sum("interrupted"), lookups: sum("lookups"), accepted: sum("accepted"),
    launches, wallUs, medianPostMs: percentile(.5), p95PostMs: percentile(.95),
    launchesPerVerified: verified ? launches / verified : null, msPerVerified: verified ? wallUs / verified / 1000 : null };
}

export function exitResults(rows: ExitRow[]) {
  assert.ok(rows.length > 0 && rows.length <= exitPlan.length);
  const checked = rows.map((row, i) => {
    const { snapshot, scenario, reverse, route, result, postUs, wallUs } = row;
    const plan = exitPlan[i]!;
    assert.deepEqual({ snapshot, scenario, reverse, route }, plan);
    const shape = exitRow(plan);
    validateExitRow(row, shape, 2, i === rows.length - 1);
    const crash = scenario !== "normal", lookup = crash && route === "lookup";
    const recovered = lookup && ["match", "decline", "withhold"].includes(scenario);
    const replacement = recovered && scenario !== "decline";
    const expected = !crash || (recovered && scenario === "match");
    const citation = snapshot === "109"
      ? { snapshot, operation: "Captions", revision: "Quartz 2", target: "Italian", status: "failed", source: "run-109" }
      : { snapshot, operation: "Restore", revision: "Vale 4", target: "encrypted backup", status: "passed", source: "run-110" };
    const overrun = wallUs > findingDeadlineMs * 1000;
    const sound = !overrun && !row.interrupted && row.killed === crash && row.denied === (crash ? 4 : 2)
      && row.admissions === (crash ? 2 : 1) && row.probes === Number(crash)
      && row.lookups === Number(lookup) && row.accepted === recovered && row.pending === (crash && !recovered)
      && row.duplicatesBlocked === 1 + Number(replacement)
      && row.retriesBlocked === 1 + Number(crash) + Number(replacement) + Number(!crash || replacement)
      && row.declined === (recovered && scenario === "decline") && row.withheld === (recovered && scenario === "withhold")
      && isDeepStrictEqual(row.launched, [1, Number(replacement)]) && isDeepStrictEqual(row.reserved, [true, replacement]);
    const exact = expected && isDeepStrictEqual(result, citation) && row.authorIndex === Number(crash);
    const verified = sound && exact && postUs > 0;
    return { ...row, verified, timely: verified && postUs <= publicationMs * 1000,
      unsupported: result !== null && !exact, overrun, launches: row.launched[0]! + row.launched[1]!,
      valid: expected ? verified : sound && result === null && postUs === 0 && row.authorIndex === -1 };
  });
  const summary = Object.fromEntries(routes.map(route => {
    const group = checked.filter(r => r.route === route);
    return [route, summarizeExits(group)];
  }));
  return { complete: rows.length === exitPlan.length && checked.every(r => r.valid), summary };
}

// Sensitivity only. A status request is not assumed free or billed like
// an archive launch. Without both complete arms there is no comparison.
export function lookupThreshold(report: ReturnType<typeof exitResults>) {
  const { wait, lookup } = report.summary;
  if (!report.complete || !wait?.verified || !lookup?.verified || !lookup.lookups
      || wait.lookups || wait.attempted !== lookup.attempted) return null;
  return (wait.launches * lookup.verified / wait.verified - lookup.launches) / lookup.lookups;
}
