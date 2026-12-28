import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { concurrentRow, validateRecoveryRow } from "./concurrent-metrics.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { publicationMs } from "./review-deadline-metrics.ts";

const routes = ["fresh", "retained", "forgotten", "direct"] as const;
const histories = ["both", "mixed", "neither"] as const;
const conditions = ["immediate", "delayed", "absent"] as const;
const paired = (["118", "119"] as const).flatMap((snapshot, i) =>
  histories.flatMap((history, j) => conditions.flatMap((scenario, k) =>
    [false, true].flatMap(reverse => routes.map((_, n) => ({
      snapshot, history, scenario, reverse, route: routes[(i + j + k + Number(reverse) * 2 + n) % routes.length]!,
    }))))));
const cold = paired.filter(r => r.route === "direct" && r.history === "both")
  .map(r => ({ ...r, history: "none", route: "cold" } as const));
export const retryPlan = [...paired, ...cold];
export type RetryPlan = typeof retryPlan[number];

const privatePairs = paired.map(plan => ({ ...plan, snapshot: plan.snapshot === "118" ? "122" as const : "123" as const }));
export const privatePlan = [...privatePairs, ...privatePairs.filter(plan => plan.route === "retained"
  && plan.history === "both" && plan.scenario === "delayed").map(plan => ({ ...plan, route: "veto" as const }))];
export type PrivatePlan = typeof privatePlan[number];
export function privateCounts() {
  return { blockedSigners: 0, blockedEarly: 0, blockedLogins: 0, blockedStale: 0, blockedReplays: 0, saved: 0, suggestions: 0, recommended: 0 };
}
export type PrivateRow = ReturnType<typeof concurrentRow<PrivatePlan>> & ReturnType<typeof acquisition>
  & ReturnType<typeof privateCounts>;

export function acquisition() {
  return { priorLaunches: 0, priorLookups: 0, priorMisses: 0, priorReopened: 0, acquisitionUs: 0 };
}
export type RetryRow = ReturnType<typeof concurrentRow<RetryPlan>> & ReturnType<typeof acquisition>;

export const retryResults = (rows: RetryRow[]) => score(rows, false);
export const privateResults = (rows: PrivateRow[]) => score(rows, true);

function score(rows: (RetryRow | PrivateRow)[], isolated: boolean) {
  const matrix = isolated ? privatePlan : retryPlan;
  assert.ok(rows.length && rows.length <= matrix.length);
  const checked = rows.map((row, i) => {
    const { snapshot, history, scenario, reverse, route, wallUs, acquisitionUs, questions } = row;
    const plan = matrix[i]!;
    assert.deepEqual({ snapshot, history, scenario, reverse, route }, plan);
    const shape = { ...concurrentRow(plan), ...acquisition(), ...(isolated && privateCounts()) };
    validateRecoveryRow(row, shape);
    assert.ok(wallUs > 0 && acquisitionUs <= wallUs && Array.isArray(questions) && questions.length === 1);
    const q = questions[0]!;
    validateRecoveryRow(q, shape.questions[0]!);
    assert.ok(q.postUs <= wallUs - acquisitionUs);
    if (row.interrupted) assert.equal(i, rows.length - 1);
    const trained = history !== "none";
    const earlier = history === "both" ? 2 : history === "mixed" ? 1 : 0;
    const empty = scenario !== "immediate";
    const willing = route === "direct" || route === "cold" ? 2 : route === "retained" ? earlier : 0;
    const retry = empty && willing > 0;
    const deliver = !empty || (scenario === "delayed" && retry);
    const overrun = wallUs > findingDeadlineMs * 1000;
    const citation = snapshot === "122"
      ? { snapshot, operation: "Compress", revision: "Jade 7", target: "lossless", status: "passed", source: "run-122" }
      : snapshot === "123" ? { snapshot, operation: "Restore", revision: "Maple 5", target: "annotations", status: "failed", source: "run-123" }
      : snapshot === "118"
      ? { snapshot, operation: "Sync", revision: "Finch 9", target: "offline changes", status: "failed", source: "run-118" }
      : { snapshot, operation: "Export", revision: "Aster 3", target: "Markdown", status: "passed", source: "run-119" };
    const prior = trained ? 4 : 0;
    const suggestions = empty ? 2 : 0;
    const privateChecks = !isolated || ("saved" in row && row.saved === 2 && row.blockedEarly === 2
      && row.blockedLogins === 2 + suggestions && row.blockedSigners === 2 && row.blockedStale === 2 && row.blockedReplays === 2 + suggestions
      && row.suggestions === suggestions && row.recommended === (empty ? route === "veto" ? 2 : willing : 0));
    const sound = privateChecks && !row.interrupted && !overrun && (acquisitionUs > 0) === trained
      && row.priorLaunches === prior / 2 && row.priorLookups === prior && row.priorMisses === prior - earlier
      && row.priorReopened === earlier && row.admissions === (trained ? 4 : 2) && row.denied === (isolated ? 8 : 2) * row.admissions && !row.revoked
      && row.turns === prior + 2 + 2 * Number(empty) && row.waits === (empty ? 2 - willing : 0)
      && row.retried === Number(empty) && row.lookups === prior + 1 + Number(retry)
      && row.misses === row.priorMisses + Number(empty) + Number(retry && scenario === "absent")
      && row.offers === 2 * Number(deliver) && row.conflicts === Number(deliver)
      && row.publications === Number(deliver) && !row.withheld && q.pending === !deliver
      && q.released === Number(deliver) && q.launches === 1 + Number(deliver)
      && isDeepStrictEqual(q.reserved, [true, deliver, false]);
    const exact = deliver && q.authorIndex === 0 && isDeepStrictEqual(q.result, citation);
    const verified = sound && exact && q.postUs > 0;
    return { ...row, verified, timely: verified && q.postUs <= publicationMs * 1000,
      postUs: q.postUs, pending: q.pending, unsupported: q.result !== null && !exact, overrun,
      missed: scenario !== "absent" && !verified, useless: scenario === "absent" && row.lookups > row.priorLookups + 1,
      launches: row.priorLaunches + q.launches, decisions: row.turns + row.publications + row.offers,
      valid: deliver ? verified : sound && q.postUs === 0 && q.authorIndex === -1 && q.result === null };
  });
  const summary = Object.fromEntries([...routes, isolated ? "veto" : "cold"].map(route => {
    const group = checked.filter(r => r.route === route);
    const sum = (key: "lookups" | "priorLookups" | "priorLaunches" | "missed" | "verified" | "timely" | "useless"
      | "pending" | "launches" | "decisions" | "waits" | "overrun" | "interrupted" | "unsupported" | "wallUs" | "acquisitionUs") =>
      group.reduce((n, r) => n + Number(r[key]), 0);
    const times = group.filter(r => r.verified).map(r => r.postUs).sort((a, b) => a - b);
    const percentile = (p: number) => times.length ? times[Math.ceil(times.length * p) - 1]! / 1000 : null;
    const verified = sum("verified"), timely = sum("timely");
    return [route, { attempts: group.length, verified, timely, late: verified - timely,
      pending: sum("pending"), missed: sum("missed"), unsupported: sum("unsupported"),
      overruns: sum("overrun"), interrupted: sum("interrupted"), waits: sum("waits"), uselessRetries: sum("useless"),
      priorLookups: sum("priorLookups"), lookups: sum("lookups"), priorLaunches: sum("priorLaunches"),
      launches: sum("launches"), decisions: sum("decisions"), wallUs: sum("wallUs"), acquisitionUs: sum("acquisitionUs"),
      medianPostMs: percentile(.5), p95PostMs: percentile(.95),
      newLookupsPerVerified: verified ? (sum("lookups") - sum("priorLookups")) / verified : null,
      newLaunchesPerVerified: verified ? (sum("launches") - sum("priorLaunches")) / verified : null,
      launchesPerVerified: verified ? sum("launches") / verified : null,
      lookupsPerVerified: verified ? sum("lookups") / verified : null,
      msPerVerified: verified ? sum("wallUs") / verified / 1000 : null }];
  }));
  return { complete: rows.length === matrix.length && checked.every(r => r.valid), summary };
}
