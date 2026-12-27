import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { publicationMs } from "./review-deadline-metrics.ts";

const routes = ["independent", "shared", "separate-retry", "reconsider"] as const;
const cases = ["together", "decline", "revoked", "late", "transient", "unknown", "withhold", "split", "solo", "withdraw"] as const;
export const concurrentPlan = (["116", "117"] as const).flatMap((snapshot, i) =>
  cases.flatMap((scenario, j) => [false, true].flatMap(reverse => routes.map((_, k) => ({
    snapshot, scenario, reverse, route: routes[(i + j + Number(reverse) + k) % routes.length]!,
  })))));
export type ConcurrentPlan = typeof concurrentPlan[number];

export function question() {
  return { postUs: 0, result: null as CheckResult | null, authorIndex: -1, pending: false,
    reserved: [false, false, false], released: 0, launches: 0 };
}
export function concurrentRow<T extends { scenario: string }>(plan: T) {
  return { ...plan, questions: Array.from({ length: plan.scenario === "split" ? 2 : 1 }, question),
    admissions: 0, denied: 0, turns: 0, waits: 0, lookups: 0, misses: 0, retried: 0, revoked: false,
    offers: 0, conflicts: 0, publications: 0, withheld: 0, wallUs: 0, interrupted: false };
}
export type ConcurrentRow = ReturnType<typeof concurrentRow<ConcurrentPlan>>;

export function validateRecoveryRow(row: Record<string, unknown>, shape: Record<string, unknown>) {
  assert.deepEqual(Object.keys(row).sort(), Object.keys(shape).sort());
  for (const [key, sample] of Object.entries(shape)) {
    const value = row[key];
    if (typeof sample === "number") assert.ok(typeof value === "number" && Number.isSafeInteger(value) && value >= (key === "authorIndex" ? -1 : 0));
    if (typeof sample === "boolean") assert.equal(typeof value, "boolean");
  }
}

export function concurrentResults(rows: ConcurrentRow[]) {
  assert.ok(rows.length && rows.length <= concurrentPlan.length);
  const checked = rows.map((row, i) => {
    const { snapshot, scenario, reverse, route, wallUs, questions } = row;
    const plan = concurrentPlan[i]!;
    assert.deepEqual({ snapshot, scenario, reverse, route }, plan);
    const shape = concurrentRow(plan);
    validateRecoveryRow(row, shape);
    assert.ok(wallUs > 0 && Array.isArray(questions) && questions.length === shape.questions.length);
    if (row.interrupted) assert.equal(i, rows.length - 1);
    const solo = scenario === "solo", withdraw = scenario === "withdraw";
    const late = scenario === "late", declined = scenario === "decline" || solo, revoked = scenario === "revoked";
    const split = scenario === "split", transient = scenario === "transient", unknown = scenario === "unknown" || withdraw;
    const shared = route === "shared" || route === "reconsider";
    const retry = (route === "reconsider" || route === "separate-retry") && (solo || unknown || (transient && shared));
    const open = !unknown && !(transient && route === "shared") && (!solo || retry);
    const publish = open && scenario !== "withhold";
    const initial = declined ? 1 : split || late || !shared ? 2 : 1;
    const count = initial + (retry && !withdraw ? initial : 0);
    const misses = unknown ? count : Number(transient || late || solo);
    const overrun = wallUs > findingDeadlineMs * 1000;
    const sound = !row.interrupted && !overrun && row.admissions === 2 && row.denied === 4
      && row.turns === (retry ? solo ? 3 : 4 : 2) && row.waits === Number(declined) + (withdraw && retry ? 2 : 0)
      && row.lookups === count && row.misses === misses && row.retried === Number(retry)
      && row.revoked === revoked && row.offers === (open ? revoked || late ? 1 : 2 : 0)
      && row.conflicts === Number(open && !split && !declined && !revoked && !late)
      && row.publications === (open ? questions.length : 0) && row.withheld === Number(scenario === "withhold");
    const citation = snapshot === "116"
      ? { snapshot, operation: "Transcode", revision: "Lark 8", target: "Opus", status: "failed", source: "run-116" }
      : { snapshot, operation: "Restore", revision: "Pine 2", target: "incremental", status: "passed", source: "run-117" };
    const goals = questions.map((q, index) => {
      validateRecoveryRow(q, shape.questions[index]!);
      assert.ok(q.postUs <= wallUs);
      const holder = declined || revoked || late ? 1 : index;
      const accounted = sound && q.pending === !open && q.released === Number(open)
        && q.launches === 1 + Number(open) && isDeepStrictEqual(q.reserved, [true, open && holder === 0, open && holder === 1]);
      const exact = publish && q.authorIndex === holder && isDeepStrictEqual(q.result, citation);
      const verified = accounted && exact && q.postUs > 0;
      return { ...q, verified, timely: verified && q.postUs <= publicationMs * 1000,
        unsupported: q.result !== null && !exact, valid: publish ? verified
          : accounted && q.postUs === 0 && q.authorIndex === -1 && q.result === null };
    });
    return { ...row, goals, overrun };
  });
  const summary = Object.fromEntries(routes.map(route => {
    const group = checked.filter(r => r.route === route);
    const goals = group.flatMap(r => r.goals);
    const sum = (key: "lookups" | "misses" | "retried" | "turns" | "offers" | "publications" | "conflicts"
      | "withheld" | "wallUs" | "interrupted" | "overrun") => group.reduce((n, r) => n + Number(r[key]), 0);
    const times = goals.filter(g => g.verified).map(g => g.postUs).sort((a, b) => a - b);
    const percentile = (p: number) => times.length ? times[Math.ceil(times.length * p) - 1]! / 1000 : null;
    const launches = goals.reduce((n, g) => n + g.launches, 0);
    const verified = times.length, timely = goals.filter(g => g.timely).length;
    return [route, { attempts: group.length, questions: goals.length, verified, timely, late: verified - timely,
      pending: goals.filter(g => g.pending).length, unsupported: goals.filter(g => g.unsupported).length,
      interrupted: sum("interrupted"), overruns: sum("overrun"), withheld: sum("withheld"), conflicts: sum("conflicts"),
      lookups: sum("lookups"), misses: sum("misses"), retries: sum("retried"), launches,
      decisions: sum("turns") + sum("offers") + sum("publications"), wallUs: sum("wallUs"),
      medianPostMs: percentile(.5), p95PostMs: percentile(.95),
      launchesPerVerified: verified ? launches / verified : null,
      lookupsPerVerified: verified ? sum("lookups") / verified : null,
      msPerVerified: verified ? sum("wallUs") / verified / 1000 : null }];
  }));
  return { complete: rows.length === concurrentPlan.length && checked.every(r => r.goals.every(g => g.valid)), summary };
}

// Compare the same retry opportunity only when each question has the
// same verified and timely outcome. No fee or model price is assumed.
export function concurrentTradeoff(rows: ConcurrentRow[]) {
  const report = concurrentResults(rows);
  if (!report.complete) return null;
  const independent = report.summary["separate-retry"]!, shared = report.summary.reconsider!;
  const outcomes = (route: ConcurrentPlan["route"]) => rows.filter(r => r.route === route)
    .flatMap(r => r.questions.map(q => [q.result, q.postUs > 0 && q.postUs <= publicationMs * 1000]));
  if (!isDeepStrictEqual(outcomes("separate-retry"), outcomes("reconsider"))
    || !shared.verified || independent.launches !== shared.launches || independent.lookups <= shared.lookups) return null;
  const saved = independent.lookups - shared.lookups;
  const added = shared.decisions - independent.decisions;
  return { saved, added, extraDecisionsPerAvoidedLookup: added / saved };
}
