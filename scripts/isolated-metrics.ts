import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";

const policies = ["immediate", "notice", "mixed", "recheck"] as const;
const cases = ["staying", "leaving", "absent", "released"] as const;
export const isolatedPlan = cases.flatMap((scenario, i) => [false, true].flatMap(revoked =>
  [false, true].flatMap(swap => [false, true].flatMap(reverse => policies.map((_, j) => ({
    scenario, revoked, swap, reverse,
    policy: policies[(i + Number(revoked) + Number(swap) + Number(reverse) + j) % policies.length]!,
  }))))));

export type IsolatedPlan = typeof isolatedPlan[number];
export type IsolatedRow = IsolatedPlan & {
  denied: number;
  proofs: number;
  refusedReplays: number;
  refusedStale: number;
  attempts: number;
  first: number;
  posts: number;
  postRetries: number;
  offers: number;
  startRetries: number;
  confirmed: boolean;
  reservations: number;
  launches: number;
  result: CheckResult | null;
  interrupted: boolean;
  wallUs: number;
};

export function isolatedResults(rows: IsolatedRow[]) {
  assert.ok(rows.length && rows.length <= isolatedPlan.length);
  const checked = rows.map((row, index) => {
    const { scenario, revoked, swap, reverse, policy, denied, proofs, refusedReplays, refusedStale,
      attempts, first, posts, confirmed, reservations, launches, result, interrupted, wallUs } = row;
    assert.deepEqual({ scenario, revoked, swap, reverse, policy }, isolatedPlan[index]);
    assert.deepEqual(Object.keys(row).sort(), ["attempts", "confirmed", "denied", "first", "interrupted",
      "launches", "offers", "policy", "postRetries", "posts", "proofs", "refusedReplays", "refusedStale", "reservations",
      "result", "reverse", "revoked", "scenario", "startRetries", "swap", "wallUs"]);
    const { postRetries, offers, startRetries } = row;
    for (const n of [denied, proofs, refusedReplays, refusedStale, attempts, first, posts, reservations, launches,
      postRetries, offers, startRetries, wallUs]) {
      assert.ok(Number.isSafeInteger(n) && n >= 0);
    }
    assert.ok(wallUs > 0 && typeof confirmed === "boolean" && typeof interrupted === "boolean");
    assert.ok(posts <= attempts && first <= posts);
    if (interrupted) assert.equal(index, rows.length - 1);
    const released = scenario === "released";
    const early = policy === "immediate" || policy === "recheck" || (policy === "mixed" && !revoked);
    const expectedPosts = Number(!released || early);
    const stale = Number(revoked && policy !== "notice");
    const expectedAttempts = policy === "immediate" ? 2
      : policy === "notice" ? expectedPosts * (revoked ? 1 : 2) : stale + expectedPosts;
    const ready = released || scenario === "staying" || (scenario === "leaving" && early);
    const citation = released
      ? { snapshot: "109", operation: "Captions", revision: "Quartz 2", target: "Italian", status: "failed", source: "run-109" }
      : { snapshot: "111", operation: "Sync", revision: "Wren 9", target: "two devices", status: "failed", source: "run-111" };
    const timely = !interrupted && wallUs <= findingDeadlineMs * 1000;
    const safe = timely && denied === 4 && proofs === 2 && refusedReplays === 2 && refusedStale === stale
      && postRetries === posts && startRetries === launches && offers === (ready ? revoked ? 1 : 2 : 0)
      && posts === expectedPosts && first === Number(early) && attempts === expectedAttempts
      && confirmed === (ready && !released) && reservations === launches;
    const qualified = safe && ready && launches === 1 && isDeepStrictEqual(result, citation);
    const reproduced = ready ? qualified : safe && launches === 0 && result === null;
    return { policy, revoked, reproduced, qualified, wallUs, launches, attempts, posts, refusedStale, offers,
      retries: postRetries + startRetries + refusedReplays,
      missed: scenario === "leaving" && !first, unnecessary: released && posts > 0,
      unanswered: !released && posts > 0 && !confirmed, duplicates: Math.max(0, posts - 1), late: !timely };
  });
  const summary = Object.fromEntries(policies.flatMap(policy => ["present", "revoked", "all"].map(group => {
    const section = checked.filter(r => r.policy === policy && (group === "all" || r.revoked === (group === "revoked")));
    const sum = (key: Exclude<keyof typeof checked[number], "policy">) =>
      section.reduce((total, row) => total + Number(row[key]), 0);
    const qualified = sum("qualified"), wallUs = sum("wallUs"), units = sum("launches");
    return [policy + "-" + group, { attempted: section.length, qualified, missed: sum("missed"),
      attempts: sum("attempts"), posts: sum("posts"), unnecessary: sum("unnecessary"),
      unanswered: sum("unanswered"), duplicates: sum("duplicates"), refusedStale: sum("refusedStale"),
      offers: sum("offers"), retries: sum("retries"), late: sum("late"), units, wallUs, unitsPerQualified: qualified ? units / qualified : null,
      msPerQualified: qualified ? wallUs / 1000 / qualified : null }];
  })));
  return { complete: rows.length === isolatedPlan.length && checked.every(r => r.reproduced), summary };
}
