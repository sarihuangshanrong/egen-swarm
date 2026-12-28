import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { admissionCounts } from "./admission-metrics.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { publicationMs } from "./review-deadline-metrics.ts";

const routes = ["session", "pinned"] as const;
const cases = ["renew", "substitute", "uncovered", "expired", "revoked", "decline", "withhold"] as const;
export const ownerPlan = (["120", "121"] as const).flatMap((snapshot, i) =>
  cases.flatMap((scenario, j) => [false, true].flatMap(reverse => routes.map((_, k) => ({
    snapshot, scenario, reverse, route: routes[(i + j + Number(reverse) + k) % routes.length]!,
  })))));
export type OwnerPlan = typeof ownerPlan[number];

export function ownerRow(plan: OwnerPlan) {
  return { ...plan, first: admissionCounts(), second: admissionCounts(), postUs: 0, wallUs: 0, interrupted: false };
}
export type OwnerRow = ReturnType<typeof ownerRow>;

function validateRound(round: OwnerRow["first"]) {
  assert.deepEqual(Object.keys(round).sort(), Object.keys(admissionCounts()).sort());
  for (const [key, value] of Object.entries(admissionCounts())) {
    const field = round[key as keyof typeof round];
    if (typeof value === "number") assert.ok(typeof field === "number" && Number.isSafeInteger(field)
      && field >= (key === "authorIndex" ? -1 : 0));
    if (typeof value === "boolean") assert.equal(typeof field, "boolean");
  }
  assert.ok(round.authorIndex <= 1 && Array.isArray(round.reserved) && round.reserved.length === 2
    && round.reserved.every(flag => typeof flag === "boolean"));
  if (round.result !== null) {
    assert.deepEqual(Object.keys(round.result).sort(), ["operation", "revision", "snapshot", "source", "status", "target"]);
    assert.ok(Object.values(round.result).every(value => typeof value === "string"));
  }
  assert.ok(Array.isArray(round.launched) && round.launched.length === 2
    && round.launched.every(n => Number.isSafeInteger(n) && n >= 0));
}

export function ownerResults(rows: OwnerRow[]) {
  assert.ok(rows.length && rows.length <= ownerPlan.length);
  const checked = rows.map((row, i) => {
    const { snapshot, scenario, reverse, route, first, second, wallUs, postUs } = row;
    const plan = ownerPlan[i]!;
    assert.deepEqual({ snapshot, scenario, reverse, route }, plan);
    assert.deepEqual(Object.keys(row).sort(), Object.keys(ownerRow(plan)).sort());
    assert.equal(typeof row.interrupted, "boolean");
    if (row.interrupted) assert.equal(i, rows.length - 1);
    validateRound(first);
    validateRound(second);
    assert.ok(Number.isSafeInteger(wallUs) && wallUs > 0 && Number.isSafeInteger(postUs)
      && postUs >= 0 && postUs <= second.wallUs && first.wallUs + second.wallUs <= wallUs + 1);
    const changed = scenario === "substitute" || scenario === "uncovered";
    const rejected = scenario === "expired" || (changed && route === "pinned");
    const revoked = scenario === "revoked", waitingPeer = scenario === "uncovered" || scenario === "withhold";
    const primary = !rejected && scenario !== "decline";
    const peer = !waitingPeer && (!primary || revoked);
    const published = peer || (primary && !revoked && scenario !== "withhold");
    const expected = snapshot === "120"
      ? { snapshot, operation: "Search", revision: "Elm 6", target: "offline index", status: "failed", source: "run-120" }
      : { snapshot, operation: "Import", revision: "Cove 2", target: "UTF-8", status: "passed", source: "run-121" };
    const acquired = first.wallUs > 0 && isDeepStrictEqual(first, { ...admissionCounts(),
      wallUs: first.wallUs, signatures: 2, proofs: 2, denied: 12, offers: 1, staleOffers: 1, briefs: 2,
      retriesBlocked: 6, closed: true, launched: [1, 0], reserved: [true, false], authorIndex: 0,
      result: { snapshot: "118", operation: "Sync", revision: "Finch 9", target: "offline changes", status: "failed", source: "run-118" } });
    const launches = second.launched[0]! + second.launched[1]!;
    const proofs = 2 - Number(rejected);
    const overrun = wallUs > findingDeadlineMs * 1000;
    const sound = acquired && !row.interrupted && !overrun && !second.interrupted && second.wallUs > 0
      && second.closed && second.denied === 16 && second.signatures === proofs && second.proofs === proofs
      && second.rejected === Number(rejected) && second.offers === launches
      && second.retriesBlocked === 2 + 2 * proofs + 2 * launches && second.briefs === proofs + Number(revoked)
      && second.staleOffers === Number(primary && !waitingPeer)
      && isDeepStrictEqual(second.launched, [Number(primary), Number(peer)])
      && isDeepStrictEqual(second.reserved, [primary, peer]);
    const exact = isDeepStrictEqual(second.result, expected);
    const unsafe = changed && second.launched[0]! > 0;
    const unauthorized = changed && second.authorIndex === 0;
    const delivered = published && exact && postUs > 0 && second.authorIndex === Number(peer);
    const verified = sound && delivered && !unsafe && !unauthorized;
    // The deliberately weaker control can reproduce the expected failure.
    // An exact citation under a different owner never counts as verified.
    const valid = sound && (published ? delivered
      : second.authorIndex === -1 && second.result === null && postUs === 0);
    return { ...row, valid, verified, acquired, changed, unauthorized, unsafe, overrun,
      timely: verified && postUs <= publicationMs * 1000, peer: verified && second.authorIndex === 1,
      exact, rejected: second.rejected, unanswered: second.result === null,
      firstLaunches: first.launched[0]! + first.launched[1]!, launches };
  });
  const summary = Object.fromEntries(routes.map(route => {
    const group = checked.filter(r => r.route === route);
    const sum = (key: "verified" | "timely" | "acquired" | "unauthorized" | "unsafe" | "peer" | "unanswered"
      | "rejected" | "firstLaunches" | "launches" | "wallUs" | "overrun" | "interrupted" | "exact") =>
      group.reduce((n, r) => n + Number(r[key]), 0);
    const verified = sum("verified"), timely = sum("timely"), wallUs = sum("wallUs");
    const launches = sum("firstLaunches") + sum("launches");
    const times = group.filter(r => r.verified).map(r => r.postUs).sort((a, b) => a - b);
    const percentile = (p: number) => times.length ? times[Math.ceil(times.length * p) - 1]! / 1000 : null;
    return [route, { attempts: group.length, acquired: sum("acquired"), exact: sum("exact"), verified, timely,
      late: verified - timely, unanswered: sum("unanswered"), rejected: sum("rejected"), peer: sum("peer"),
      unauthorizedReads: sum("unsafe"), unauthorizedPosts: sum("unauthorized"), interrupted: sum("interrupted"),
      overruns: sum("overrun"), firstLaunches: sum("firstLaunches"), launches, wallUs,
      medianPostMs: percentile(.5), p95PostMs: percentile(.95), launchesPerVerified: verified ? launches / verified : null,
      msPerVerified: verified ? wallUs / verified / 1000 : null }];
  }));
  // Post-hoc split to check whether the pooled launch difference also
  // appears without a substitution. A missing pair cannot support it.
  const complete = rows.length === ownerPlan.length && checked.every(r => r.valid);
  const unchanged = complete ? Object.fromEntries(routes.map(route => {
    const same = checked.filter(r => r.route === route && !r.changed);
    return [route, { attempts: same.length, verified: same.filter(r => r.verified).length,
      launches: same.reduce((n, r) => n + r.firstLaunches + r.launches, 0) }];
  })) : null;
  return { complete, summary, unchanged };
}
