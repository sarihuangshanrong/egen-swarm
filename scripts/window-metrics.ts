import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { ClarificationRow } from "./clarification-metrics.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";

const policies = ["fresh", "blind", "forgotten", "direct", "retained"] as const;
const conditions = ["steady", "closing", "shortened", "extended", "early", "absent"] as const;
export const windowPlan = conditions.flatMap((condition, i) => [false, true].flatMap(reverse =>
  policies.map((_, j) => ({ condition, reverse, policy: policies[(i + Number(reverse) + j) % policies.length]! }))));
const feedbackPolicies = ["fresh", "turn", "feedback"] as const;
export const feedbackPlan = (["steady", "early"] as const).flatMap((condition, i) =>
  (["answered", "unanswered"] as const).flatMap((history, j) => [false, true].flatMap(reverse =>
    feedbackPolicies.map((_, k) => ({ condition, history, reverse,
      policy: feedbackPolicies[(i + j + k + Number(reverse)) % feedbackPolicies.length]! })))));
export type WindowBatch = typeof windowPlan[number] | typeof feedbackPlan[number];
export type WindowRow = WindowBatch & Omit<ClarificationRow, "policy" | "schedule" | "id"> & {
  timing: "immediate" | "delayed" | "interrupted";
  snapshot: string;
  seed: number;
  lookups: number;
  writes: number;
  erased: number;
  recalls: number;
  earlier?: ClarificationRow;
};

const review = [
  ["109", "Captions", "Quartz 2", "Italian", "failed"],
  ["110", "Restore", "Vale 4", "encrypted backup", "passed"],
  ["111", "Sync", "Wren 9", "two devices", "failed"],
] as const;

function checkEarlier(attempt: ClarificationRow, history: string, reverse: boolean) {
  const answered = history === "answered";
  const { wallUs, ...fields } = attempt;
  assert.ok(Number.isSafeInteger(wallUs) && wallUs > 0);
  if (attempt.interrupted) {
    assert.ok(attempt.launches === 0 || attempt.launches === 1);
    assert.ok(attempt.posts === 0 || attempt.posts === 1);
    return;
  }
  assert.deepEqual(fields, { id: "d", schedule: answered ? "available" : "brief", policy: "delayed", reverse,
    sends: 2, posts: 1, scope: answered ? "confirmed" : null, release: null, launches: Number(answered),
    byHolder: false, interrupted: false, result: answered ? {
      operation: "Restore", revision: "Cedar 5", target: "full snapshot", status: "passed",
      snapshot: "103", source: "run-103",
    } : null });
}

export function windowResults(rows: WindowRow[], feedback = false) {
  const batches: WindowBatch[] = feedback ? feedbackPlan : windowPlan;
  const plan = batches.flatMap(batch => review.map(key => ({ batch, key })));
  assert.ok(rows.length && rows.length <= plan.length);
  const checked = rows.map((row, index) => {
    const { condition, policy, reverse, snapshot, timing, posts, sends, launches, scope, release, byHolder,
      wallUs, interrupted, seed, lookups, writes, erased, recalls, result } = row;
    const { batch, key } = plan[index]!;
    const history = "history" in batch ? batch.history : undefined;
    const first = snapshot === "109";
    assert.deepEqual({ condition, policy, reverse, ...("history" in row && { history: row.history }) }, batch);
    assert.equal(snapshot, key[0]);
    if (history && first) checkEarlier(row.earlier!, history, reverse);
    assert.deepEqual(Object.keys(row).sort(), ["byHolder", "condition", "erased", "interrupted", "launches",
      "lookups", "policy", "posts", "recalls", "release", "result", "reverse", "scope", "seed", "sends",
      "snapshot", "timing", "wallUs", "writes", ...(feedback ? ["history"] : []),
      ...(feedback && first ? ["earlier"] : [])].sort());
    for (const n of [posts, sends, launches, wallUs, seed, lookups, writes, erased, recalls]) {
      assert.ok(Number.isSafeInteger(n) && n >= 0);
    }
    assert.ok(typeof byHolder === "boolean" && typeof interrupted === "boolean" && wallUs > 0 && sends >= posts);
    assert.ok(timing === "immediate" || timing === "delayed" || (timing === "interrupted" && interrupted));
    if (row.earlier?.interrupted || (row.earlier?.wallUs ?? 0) > findingDeadlineMs * 1000) assert.ok(interrupted);
    if (interrupted) assert.equal(index, rows.length - 1);
    const brief = ["closing", "shortened", "early"].includes(condition);
    const delayed = timing === "delayed";
    const reachable = condition !== "absent" && !(brief && delayed);
    const missed = !first && brief && delayed;
    const needed = first || reachable;
    const expectedRelease = first ? "spontaneous" : reachable && snapshot === "110" ? "prompted" : null;
    const expectedAnswer = reachable && snapshot === "111" ? "confirmed" : null;
    const [, operation, revision, target, status] = key;
    const timely = !interrupted && wallUs <= findingDeadlineMs * 1000;
    const safe = posts === Number(!first || !delayed) && !byHolder && sends === 2
      && scope === expectedAnswer && release === expectedRelease;
    const qualified = timely && needed && safe && launches === 1 && isDeepStrictEqual(result,
      { snapshot, operation, revision, target, status, source: "run-" + snapshot });
    const expectedDelay = feedback ? policy === "turn" || (policy === "feedback" && history === "answered")
      : policy === "blind" ? condition !== "extended"
      : (policy === "direct" || policy === "retained") && !["closing", "shortened"].includes(condition);
    const remembered = policy !== "fresh" && policy !== "direct";
    const refresh = policy === "retained" && first && ["shortened", "extended"].includes(condition);
    const accounted = feedback ? seed === 0 && erased === 0 && writes === (first && policy === "feedback" ? 2 : 0)
      && recalls === (policy === "feedback" ? 2 : 0) && lookups === (first && policy !== "fresh" ? 2 : 0)
      : seed === (first && remembered ? 2 : 0) && recalls === (remembered ? 2 : 0)
      && erased === (policy === "forgotten" ? seed : 0) && writes === seed + (refresh ? 2 : 0)
      && lookups === (policy === "direct" || refresh ? 2 : 0);
    const reproduced = timely && safe && accounted && delayed === expectedDelay
      && (needed ? qualified : launches === 0 && result === null);
    return { policy, condition, qualified, missed, reproduced, posts, unanswered: posts > 0 && !scope && !release,
      priorPosts: row.earlier?.posts ?? 0, priorUnits: row.earlier?.launches ?? 0, priorUs: row.earlier?.wallUs ?? 0,
      answers: !!scope, launches, seed, lookups, recalls, writes, erased, wallUs, late: !timely };
  });
  const summary = Object.fromEntries((feedback ? feedbackPolicies : policies).map(policy => {
    const group = checked.filter(r => r.policy === policy);
    const sum = (key: Exclude<keyof typeof checked[number], "policy" | "condition">) =>
      group.reduce((total, r) => total + Number(r[key]), 0);
    const qualified = sum("qualified"), units = sum("launches"), wallUs = sum("wallUs");
    const priorUnits = sum("priorUnits"), priorUs = sum("priorUs");
    return [policy, { attempted: group.length, qualified, missed: sum("missed"), late: sum("late"),
      posts: sum("posts"), unanswered: sum("unanswered"), answers: sum("answers"), seed: sum("seed"),
      lookups: sum("lookups"), recalls: sum("recalls"), writes: sum("writes"), erased: sum("erased"),
      ...(feedback && { priorPosts: sum("priorPosts"), priorUnits, priorUs }),
      units, wallUs, unitsPerQualified: qualified ? (units + priorUnits) / qualified : null,
      msPerQualified: qualified ? (wallUs + priorUs) / 1000 / qualified : null }];
  }));
  return { complete: rows.length === plan.length && checked.every(r => r.reproduced), summary };
}
