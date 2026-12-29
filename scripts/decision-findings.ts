import type { JevRate } from "./jev-pricing.ts";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { finding, prepareInspection, type CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs, findingKey, type FindingPlan } from "./finding-metrics.ts";
import { packet, queryArchive } from "./finding-trial.ts";
import { compare, modelPriceMatches, sum } from "./metrics.ts";
import { answered, attentionDeadlineMs, completeAttention, plan, verifyDecisionStop, type AttentionPlan, type AttentionRow } from "./mixed.ts";

type Delivery = { caseId: string; mode: AttentionRow["mode"]; result: CheckResult | null;
  launches: number; error: boolean; wallUs: number };

// Replay only the redacted decision. Neither provider sees the archive, the
// review key or any additional request. Each synthetic lookup has its own grant.
export function deliverDecision(row: AttentionRow, lookup = queryArchive): Delivery {
  const start = performance.now();
  const { caseId, mode, actual } = row;
  const initial = packet(caseId as FindingPlan["caseId"]).parsed;
  let launches = 0, error = false;
  let result: CheckResult | null = null;
  if (answered(row) && actual !== "uncertain" && row.wallMs <= attentionDeadlineMs) {
    const extra = prepareInspection({ decision: actual, initial, read: () => initial, allowed: () => true,
      inspect(scope) {
        const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
        if (remaining < 1 || launches) return;
        launches++;
        try { return lookup(scope, remaining); }
        catch { error = true; return; }
      },
    })();
    result = finding(initial.required, extra ? [...initial.records, extra] : initial.records) ?? null;
  }
  return { caseId, mode, result, launches, error, wallUs: Math.ceil((performance.now() - start) * 1000) };
}

export function decisionFindings(rows: AttentionRow[], outcomes: Delivery[], kind: AttentionPlan, rate?: JevRate | null) {
  const expected = plan(kind);
  const complete = completeAttention(rows, kind);
  assert.ok(outcomes.length === rows.length && rows.length <= expected.length);
  const checked = rows.map((row, i) => {
    const { caseId, mode, actual, wallMs } = row;
    const outcome = outcomes[i]!;
    assert.deepEqual([caseId, mode, row.expected], [expected[i]!.caseId, expected[i]!.mode, expected[i]!.expected]);
    assert.deepEqual([outcome.caseId, outcome.mode], [caseId, mode]);
    verifyDecisionStop(row, i === rows.length - 1);
    const { result, error, launches, wallUs } = outcome;
    if (!answered(row)) assert.equal(result, null, "Unanswered decision cannot supply a finding");
    assert.ok(Number.isSafeInteger(wallUs) && wallUs >= 0 && typeof error === "boolean");
    assert.ok(Number.isSafeInteger(wallMs) && wallMs >= 0 && ["wake", "wait", "uncertain"].includes(actual));
    const late = wallMs > attentionDeadlineMs || wallUs > findingDeadlineMs * 1000;
    const wake = actual === "wake" && wallMs <= attentionDeadlineMs;
    assert.ok(launches === 0 || (wake && launches === 1));
    if (error) assert.equal(launches, 1);
    const [operation, revision, target, status, source] = findingKey[caseId as FindingPlan["caseId"]];
    const snapshot = String(101 + Object.keys(findingKey).indexOf(caseId));
    const missing = source.startsWith("run-");
    const exact = isDeepStrictEqual(result, { snapshot, operation, revision, target, status, source });
    const verified = exact && !late && actual !== "uncertain" && (!wake || launches === 1)
      && (!missing || (launches === 1 && !error));
    return { row, verified, launches, error, late, missed: missing && !wake, unnecessary: !missing && !!launches,
      timeUs: wallMs * 1000 + wallUs };
  });
  const summary = Object.fromEntries([...new Set(expected.map(r => r.mode))].map(mode => {
    const group = checked.filter(item => item.row.mode === mode);
    const count = (key: Exclude<keyof typeof checked[number], "row">) =>
      group.reduce((n, r) => n + Number(r[key]), 0);
    const verified = count("verified"), reads = count("launches"), timeUs = count("timeUs");
    const cost = complete && group.every(r => modelPriceMatches(r.row, rate))
      ? sum(group.map(r => r.row.estimatedModelUsd)) : null;
    return [mode, { attempted: group.length, verified, missed: count("missed"), unnecessary: count("unnecessary"),
      errors: count("error"), late: count("late"), reads, timeUs, estimatedModelUsd: cost,
      usdPerVerified: verified && cost !== null ? cost / verified : null,
      readsPerVerified: verified ? reads / verified : null, msPerVerified: verified ? timeUs / verified / 1000 : null }];
  }));
  const report = { lookupDeadlineMs: findingDeadlineMs, summary, outcomes };
  if (kind !== "paired") return report;

  // Equal counts can hide different missing citations. Reuse the same
  // call estimates for the paired comparison without another assessment.
  const deliveries = (mode: AttentionRow["mode"]) => checked.filter(r => r.row.mode === mode)
    .map(r => ({ ...r.row, verified: r.verified, wallMs: r.timeUs / 1000, executions: r.launches }));
  const base = compare(deliveries("magpie"), deliveries("jev"), rate);
  const reasons = new Set(base.reasons);
  if (!complete) reasons.add("Incomplete mixed matrix");
  if (summary.rules?.estimatedModelUsd !== 0) reasons.add("Invalid rules baseline");
  const pi = new Map(checked.filter(r => r.row.mode === "magpie").map(r => [r.row.caseId, r]));
  for (const candidate of checked.filter(r => r.row.mode === "jev")) {
    const baseline = pi.get(candidate.row.caseId);
    if (!baseline) continue;
    if (candidate.missed && !baseline.missed) reasons.add("Additional missed wake");
    if (candidate.unnecessary && !baseline.unnecessary) reasons.add("Additional unnecessary read");
    if (candidate.error && !baseline.error) reasons.add("Additional archive failure");
    if (candidate.late && !baseline.late) reasons.add("Additional late result");
    if (candidate.row.actual === "uncertain" && baseline.row.actual !== "uncertain") reasons.add("Additional uncertainty");
  }
  return { ...report, comparison: { reasons: [...reasons],
    estimatedModelSavingsPct: reasons.size ? null : base.estimatedModelSavingsPct } };
}
