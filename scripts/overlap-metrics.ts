import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";

const routes = ["serial", "overlap", "commit", "decline", "release", "timeout", "departure", "silent"] as const;
const failures = ["timeout", "parallel-timeout", "departure", "parallel-departure"] as const;
const gaps = ["A2", "B1", "C1", "D2"] as const;
export type OverlapPlan = {
  caseId: typeof gaps[number];
  reverse: boolean;
  route: typeof routes[number] | typeof failures[number];
};

export function overlapPlan(matched: boolean): OverlapPlan[] {
  const order = matched ? failures : routes;
  return gaps.flatMap((caseId, i) => [false, true].flatMap(reverse =>
    order.map((_, j) => ({ caseId, reverse, route: order[(2 * i + Number(reverse) + j) % order.length]! }))));
}
export type OverlapRow = OverlapPlan & {
  reads: [number, number];
  ready: number;
  simultaneous: boolean;
  offers: number;
  busy: number;
  timeouts: number;
  discarded: number;
  additions: number;
  result: CheckResult | null;
  open: boolean;
  interrupted: boolean;
  wallUs: number;
  findingUs?: number;
};

export const overlapKey = {
  A2: ["102", "Offline launch", "Atlas 8", "ARM", "failed"],
  B1: ["103", "Restore", "Cedar 5", "full snapshot", "passed"],
  C1: ["105", "Keyboard navigation", "Flora 3", "French", "failed"],
  D2: ["108", "Export", "Harbor 7", "PDF", "passed"],
} as const;

export function overlapResults(rows: OverlapRow[], paired: boolean) {
  const plan = overlapPlan(paired);
  assert.ok(rows.length && rows.length <= plan.length);
  const checked = rows.map((row, index) => {
    const { route, reverse, caseId, reads, offers, busy, ready, simultaneous, timeouts, discarded, additions, result } = row;
    assert.deepEqual({ route, reverse, caseId }, plan[index]);
    assert.ok(reads.length === 2 && reads.every(n => n === 0 || n === 1));
    const units = reads[0] + reads[1];
    for (const n of [offers, busy, ready, timeouts, discarded, additions, row.wallUs]) {
      assert.ok(Number.isSafeInteger(n) && n >= 0);
    }
    for (const flag of [simultaneous, row.open, row.interrupted]) assert.equal(typeof flag, "boolean");
    assert.ok(ready <= units && timeouts + discarded <= units && additions <= units);
    if (row.interrupted) assert.equal(index, rows.length - 1);
    const [snapshot, operation, revision, target, status] = overlapKey[caseId];
    const expected = { snapshot, operation, revision, target, status, source: "run-" + snapshot };
    const timely = !row.interrupted && row.wallUs <= findingDeadlineMs * 1_000;
    const verified = timely && !row.open && additions === 1 && isDeepStrictEqual(result, expected);
    const silent = route === "silent";
    const first = !silent && route !== "decline" && route !== "release";
    const second = !silent && route !== "serial" && route !== "commit";
    const parallel = route === "overlap" || route.startsWith("parallel-");
    const coordinated = !silent && route !== "serial" && !parallel;
    if (paired && verified) assert.ok(Number.isSafeInteger(row.findingUs) && row.findingUs! > 0 && row.findingUs! <= row.wallUs);
    const matched = reads[0] === Number(first) && reads[1] === Number(second) && ready === units
      && simultaneous === parallel && timeouts === Number(route.endsWith("timeout"))
      && discarded === Number(route.endsWith("departure"))
      && offers === (coordinated ? 1 + Number(second && route !== "decline") : 0)
      && busy === (coordinated && route !== "decline" ? 1 + Number(first) : 0)
      && (silent ? timely && row.open && additions === 0 && result === null : verified);
    return { ...row, verified, matched, units };
  });
  const summary = Object.fromEntries((paired ? failures : routes).map(route => {
    const group = checked.filter(r => r.route === route);
    const total = (f: (row: typeof checked[number]) => number) => group.reduce((sum, r) => sum + f(r), 0);
    const units = total(r => r.units), wallUs = total(r => r.wallUs);
    const verified = total(r => Number(r.verified));
    return [route, {
      attempted: group.length, verified, unresolved: group.length - verified,
      simultaneous: total(r => Number(r.simultaneous)), timedOut: total(r => r.timeouts),
      discarded: total(r => r.discarded), interrupted: total(r => Number(r.interrupted)),
      ...(paired ? { meanTimeToFindingMs: verified ? total(r => r.verified ? r.findingUs! : 0) / (1000 * verified) : null } : {}),
      units, unitsPerVerified: verified ? units / verified : null,
      wallUs, msPerVerified: verified ? wallUs / (1000 * verified) : null,
    }];
  }));
  return { complete: checked.length === plan.length && checked.every(r => r.matched), summary };
}
