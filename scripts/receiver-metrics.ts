import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { publicationMs } from "./review-deadline-metrics.ts";

export const offsetMs = 25;
export const slowMs = 800;
const routes = ["blocking", "async"] as const;
const cases = ["ordinary", "slow", "revoked", "missing", "withheld"] as const;
export const receiverPlan = (["109", "110"] as const).flatMap((snapshot, i) =>
  cases.flatMap((scenario, j) => [false, true].flatMap(reverse => routes.map((_, k) => ({
    snapshot, scenario, reverse, route: routes[(i + j + Number(reverse) + k) % 2]!,
  })))));
export type ReceiverPlan = typeof receiverPlan[number];

function review() {
  return { proofs: 0, signatures: 0, denied: 0, retriesBlocked: 0, rejected: 0, briefs: 0,
    launched: [0, 0], reserved: [false, false], authorIndex: -1, pending: false,
    withheld: false, result: null as CheckResult | null, postUs: 0 };
}
export function receiverRow(plan: ReceiverPlan) {
  return { ...plan, first: review(), second: review(), startUs: 0, returnUs: 0, serviceUs: 0,
    blockedOffer: false, interrupted: false, wallUs: 0 };
}
export type ReceiverRow = ReturnType<typeof receiverRow>;

function grade(r: ReceiverRow["first"], snapshot: string, scenario: ReceiverPlan["scenario"], wallUs: number) {
  assert.deepEqual(Object.keys(r).sort(), Object.keys(review()).sort());
  assert.ok(Array.isArray(r.launched) && r.launched.length === 2 && r.launched.every(n => Number.isSafeInteger(n) && n >= 0));
  assert.ok(Number.isSafeInteger(r.postUs) && r.postUs >= 0 && r.postUs <= wallUs);
  const recovered = scenario === "revoked", missing = scenario === "missing", withheld = scenario === "withheld";
  const citation = snapshot === "109"
    ? { snapshot, operation: "Captions", revision: "Quartz 2", target: "Italian", status: "failed", source: "run-109" }
    : { snapshot, operation: "Restore", revision: "Vale 4", target: "encrypted backup", status: "passed", source: "run-110" };
  const exact = !missing && !withheld && r.authorIndex === Number(recovered) && isDeepStrictEqual(r.result, citation);
  const sound = r.proofs === 2 && r.signatures === 2 && r.denied === 4 && r.rejected === 0
    && r.briefs === 1 + Number(recovered || withheld) && r.retriesBlocked === 5 + Number(recovered) + Number(!missing)
    && isDeepStrictEqual(r.reserved, [true, recovered]) && isDeepStrictEqual(r.launched, [1, Number(recovered)])
    && r.pending === missing && r.withheld === withheld;
  return { launches: r.launched[0]! + r.launched[1]!, verified: sound && exact && r.postUs > 0,
    unsupported: r.result !== null && !exact,
    valid: sound && (missing || withheld ? r.result === null && r.authorIndex === -1 && !r.postUs : exact && r.postUs > 0) };
}

export function receiverResults(rows: ReceiverRow[]) {
  assert.ok(rows.length && rows.length <= receiverPlan.length);
  const checked = rows.map((row, i) => {
    const { scenario, route, snapshot, reverse, first, second, startUs, returnUs, serviceUs, wallUs } = row;
    const plan = receiverPlan[i]!;
    assert.deepEqual({ scenario, route, snapshot, reverse }, plan);
    assert.deepEqual(Object.keys(row).sort(), Object.keys(receiverRow(plan)).sort());
    assert.equal(typeof row.interrupted, "boolean");
    if (row.interrupted) assert.equal(i, rows.length - 1);
    for (const us of [startUs, returnUs, serviceUs, wallUs]) assert.ok(Number.isSafeInteger(us) && us >= 0 && us <= wallUs);
    const a = grade(first, snapshot, scenario, wallUs);
    const b = grade(second, snapshot === "109" ? "110" : "109", "ordinary", wallUs);
    const overrun = wallUs > findingDeadlineMs * 1000;
    const delay = serviceUs - startUs;
    const slow = scenario !== "ordinary";
    const timing = startUs > 0 && returnUs > startUs && delay >= offsetMs * 1000
      && (!slow || returnUs - startUs >= slowMs * 1000)
      && (!first.postUs || first.postUs >= returnUs) && second.postUs > serviceUs
      && (route !== "blocking" || returnUs <= serviceUs);
    const valid = !row.interrupted && !overrun && timing && a.valid && b.valid
      && typeof row.blockedOffer === "boolean" && (serviceUs >= returnUs || row.blockedOffer);
    const peer = valid && second.postUs <= publicationMs * 1000;
    const timely = Number(peer) + Number(valid && a.verified && first.postUs <= publicationMs * 1000);
    return { route, wallUs, delay, valid, overrun, timely, timelyPeer: peer, slowPeer: slow && peer,
      eventual: valid ? 1 + Number(a.verified) : 0, pending: first.pending, withheld: first.withheld,
      interrupted: row.interrupted, unsupported: Number(a.unsupported) + Number(b.unsupported),
      earlyPeer: valid && second.postUs < returnUs, blockedOffer: row.blockedOffer,
      launches: a.launches + b.launches };
  });
  const summary = Object.fromEntries(routes.map(route => {
    const group = checked.filter(t => t.route === route);
    const sum = (key: Exclude<keyof typeof checked[number], "route">) => group.reduce((n, t) => n + Number(t[key]), 0);
    const times = group.map(t => t.delay).sort((a, b) => a - b);
    const quantile = (p: number) => times.length ? times[Math.ceil(times.length * p) - 1]! / 1000 : null;
    const timely = sum("timely"), eventual = sum("eventual"), launches = sum("launches"), wallUs = sum("wallUs");
    return [route, { pairs: group.length, attempted: group.length * 2, timely, eventual, late: eventual - timely,
      timelyPeer: sum("timelyPeer"), slowPeer: sum("slowPeer"), peerBeforeReturn: sum("earlyPeer"),
      pending: sum("pending"), withheld: sum("withheld"), blockedOffers: sum("blockedOffer"),
      unsupported: sum("unsupported"), interrupted: sum("interrupted"), overruns: sum("overrun"),
      launches, wallUs, medianServiceMs: quantile(.5), p95ServiceMs: quantile(.95),
      launchesPerTimely: timely ? launches / timely : null, msPerTimely: timely ? wallUs / timely / 1000 : null }];
  }));
  return { complete: rows.length === receiverPlan.length && checked.every(t => t.valid), summary };
}
