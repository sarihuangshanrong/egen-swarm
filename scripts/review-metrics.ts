import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";

const routes = ["independent", "split", "atomic", "resume"] as const;
const cases = ["normal", "withhold", "silent", "revoke", "before", "after"] as const;
export const reviewPlan = (["109", "110"] as const).flatMap((snapshot, i) =>
  cases.flatMap((scenario, j) => [false, true].flatMap(reverse => routes.map((_, k) => ({
    snapshot, scenario, reverse, route: routes[(i + j + Number(reverse) + k) % routes.length]!,
  })))));
export type ReviewPlan = typeof reviewPlan[number];

export function blankReview(plan: ReviewPlan) {
  const { snapshot, scenario, reverse, route } = plan;
  return { snapshot, scenario, reverse, route, proofs: 0, denied: 0, offers: 0, choices: 0, withheld: 0,
    retriesBlocked: 0, launched: [0, 0], reserved: [false, false], killed: false, pending: false,
    reported: false, authorIndex: -1, result: null as CheckResult | null, interrupted: false, wallUs: 0 };
}
export type ReviewRow = ReturnType<typeof blankReview>;

export function reviewResults(rows: ReviewRow[]) {
  assert.ok(rows.length && rows.length <= reviewPlan.length);
  const checked = rows.map((row, index) => {
    const { scenario, snapshot, reverse, route, result, interrupted } = row;
    const plan = reviewPlan[index]!;
    assert.deepEqual({ scenario, snapshot, reverse, route }, plan);
    const blank = blankReview(plan);
    assert.deepEqual(Object.keys(row).sort(), Object.keys(blank).sort());
    for (const [key, value] of Object.entries(row)) {
      const field = blank[key as keyof ReviewRow];
      if (typeof field === "number") assert.ok(typeof value === "number" && Number.isSafeInteger(value)
        && value >= (key === "authorIndex" ? -1 : 0));
      if (typeof field === "boolean") assert.equal(typeof value, "boolean");
    }
    assert.ok(row.wallUs > 0);
    if (interrupted) assert.equal(index, rows.length - 1);
    assert.ok(row.launched.length === 2 && row.launched.every(n => Number.isSafeInteger(n) && n >= 0));
    const independent = route === "independent", before = scenario === "before", after = scenario === "after";
    const recovered = before && route === "resume";
    const silent = scenario === "silent", second = recovered || scenario === "withhold" || scenario === "revoke";
    const crash = before || after, another = independent || second || silent;
    const expected = recovered || (!before && !silent && (!after || route === "atomic" || route === "resume"));
    const pending = !independent && !recovered && (before || (after && route === "split"));
    const citation = snapshot === "109"
      ? { snapshot, operation: "Captions", revision: "Quartz 2", target: "Italian", status: "failed", source: "run-109" }
      : { snapshot, operation: "Restore", revision: "Vale 4", target: "encrypted backup", status: "passed", source: "run-110" };
    const late = row.wallUs > findingDeadlineMs * 1000;
    const launches = row.launched.reduce((a, b) => a + b, 0);
    const choices = recovered ? 1 : before ? 0 : after ? 1 : 1 + Number(another);
    const withheld = silent ? 2 : Number(scenario === "withhold");
    const sound = !interrupted && !late && row.proofs === (recovered ? 4 : 2) && row.denied === 4
      && row.choices === choices && row.withheld === withheld && row.killed === crash
      && row.offers === (independent ? 0 : 2 + Number(another))
      && row.retriesBlocked === 1 + Number(another) + (after ? 0 : choices - (independent ? withheld : 0))
      && isDeepStrictEqual(row.launched, [1, Number(another)])
      && isDeepStrictEqual(row.reserved, [!independent, !independent && another])
      && row.pending === pending && row.reported === (recovered || (!silent && !before));
    const exact = expected && isDeepStrictEqual(result, citation) && row.authorIndex === Number(second);
    const verified = sound && exact;
    return { ...row, verified, late, launches, missed: !silent && !verified,
      lost: row.reported && !verified, unsupported: result !== null && !exact,
      reproduced: sound && (expected ? verified : result === null && row.authorIndex === -1) };
  });
  const summary = Object.fromEntries(routes.map(route => {
    const group = checked.filter(row => row.route === route);
    const sum = (key: Exclude<keyof typeof checked[number], keyof ReviewPlan | "result" | "launched" | "reserved">) =>
      group.reduce((n, row) => n + Number(row[key]), 0);
    const verified = sum("verified"), launches = sum("launches"), wallUs = sum("wallUs");
    const times = group.map(row => row.wallUs).sort((a, b) => a - b);
    const percentile = (p: number) => times.length ? times[Math.ceil(times.length * p) - 1]! / 1000 : null;
    return [route, { attempted: group.length, verified, unresolved: group.length - verified, missed: sum("missed"),
      late: sum("late"), unsupported: sum("unsupported"), interrupted: sum("interrupted"), launches,
      offers: sum("offers"), withheld: sum("withheld"), killed: sum("killed"), pending: sum("pending"),
      lost: sum("lost"), denied: sum("denied"), retriesBlocked: sum("retriesBlocked"),
      wallUs, medianMs: percentile(.5), p95Ms: percentile(.95),
      launchesPerVerified: verified ? launches / verified : null,
      msPerVerified: verified ? wallUs / verified / 1000 : null }];
  }));
  return { complete: rows.length === reviewPlan.length && checked.every(row => row.reproduced), summary };
}
