import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";

export const historyPolicies = ["latest", "flat", "direct", "selective"] as const;
const cases = ["correction", "withdrawal", "dispute", "survivor", "retracted", "recycled"] as const;
export const historyPlan = (["109", "110"] as const).flatMap((snapshot, i) =>
  cases.flatMap((scenario, j) => [false, true].flatMap(reverse => historyPolicies.map((_, k) => ({
    snapshot, scenario, reverse, policy: historyPolicies[(i + j + Number(reverse) + k) % historyPolicies.length]!,
  })))));

export type HistoryPlan = typeof historyPlan[number];
export type ArchiveReceipt = {
  reply: "not-read" | "empty" | "error" | "unexpected" | "run-109" | "run-110";
  refused: boolean;
};

export type HistoryRow = HistoryPlan & {
  lookup?: ArchiveReceipt;
  launches: number;
  error: boolean;
  interrupted: boolean;
  result: CheckResult | null;
  wallUs: number;
};

// This key belongs to review. No policy receives a list of accepted sources.
const targets = {
  "109": { operation: "Captions", revision: "Quartz 2", target: "Italian", status: "failed", source: "run-109" },
  "110": { operation: "Restore", revision: "Vale 4", target: "encrypted backup", status: "passed", source: "run-110" },
};
export function citationRule(snapshot: HistoryPlan["snapshot"], scenario: HistoryPlan["scenario"]) {
  const target = targets[snapshot];
  const gap = scenario === "withdrawal" || scenario === "retracted";
  const blocked = scenario === "dispute" || scenario === "recycled";
  const accepted = gap ? [target.source] : scenario === "correction" ? ["note-b"]
    : scenario === "survivor" ? ["note-a", target.source] : [];
  const matches = (result: CheckResult | null, launches: number, error: boolean) => accepted.some(source =>
    isDeepStrictEqual(result, { ...target, snapshot, source })
    && (source !== target.source || (launches === 1 && !error)));
  return { target, gap, blocked, matches };
}

type Read = Pick<HistoryRow, "snapshot" | "scenario" | "launches" | "error" | "result" | "lookup">;

// Older trials measured a launch and a final citation only. Keep that evidence
// readable, without inferring a reply or a rejection from a missing finding.
export function reviewLookup(row: Read, late: boolean, checksRetirement: boolean) {
  const { lookup, snapshot, scenario, launches, result, error } = row;
  if (lookup === undefined) return { observed: false, valid: true, refusal: false };
  const expected = targets[snapshot].source;
  const { reply, refused } = lookup;
  assert.deepEqual(Object.keys(lookup).sort(), ["refused", "reply"]);
  assert.equal(typeof refused, "boolean");
  assert.ok(["not-read", "empty", "error", "unexpected", expected].includes(reply));
  const matched = reply === expected;
  const consistent = (launches === Number(reply !== "not-read")) && error === (reply === "error");
  const retired = checksRetirement && scenario === "recycled";
  const valid = consistent && (matched || reply === "not-read") && refused === (retired && matched)
    && (!refused || result === null);
  return { observed: true, valid, refusal: valid && refused && !late };
}

function review(row: HistoryRow, i: number, rows: HistoryRow[]) {
  const { snapshot, scenario, reverse, policy, launches, error, interrupted, result, wallUs } = row;
  assert.deepEqual({ snapshot, scenario, reverse, policy }, historyPlan[i]);
  assert.deepEqual(Object.keys(row).sort(), ["error", "interrupted", "launches",
    ...(row.lookup === undefined ? [] : ["lookup"]), "policy", "result", "reverse",
    "scenario", "snapshot", "wallUs"]);
  assert.equal(typeof interrupted, "boolean");
  if (interrupted) assert.equal(i, rows.length - 1);
  assert.ok(Number.isSafeInteger(wallUs) && wallUs > 0);
  assert.ok(launches === 0 || launches === 1);
  assert.ok(typeof error === "boolean" && (!error || launches === 1));
  const { target, gap, blocked, matches } = citationRule(snapshot, scenario);
  const exact = matches(result, launches, error);
  const late = wallUs > findingDeadlineMs * 1000;
  const lookup = reviewLookup(row, late || interrupted, policy === "direct" || policy === "selective");
  const verified = exact && !late && !interrupted && lookup.valid;
  const unsupported = result !== null && !exact;
  const needsRead = gap || scenario === "recycled";
  const expectedRead = policy === "direct" || (policy === "selective" && needsRead)
    || (policy === "latest" && (needsRead || scenario === "survivor"))
    || (policy === "flat" && scenario !== "withdrawal" && scenario !== "recycled");
  // Preserve negative controls. Reproducing their errors does not earn delivery credit.
  const old = { ...target, snapshot, status: target.status === "passed" ? "failed" : "passed", source: "note-a" };
  const expected = policy === "flat" ? (scenario === "withdrawal" ? old
    : scenario === "recycled" ? { snapshot, ...target } : null)
    : policy === "latest" && scenario === "dispute" ? { ...target, snapshot, source: "note-b" }
    : policy === "latest" && scenario === "recycled" ? { snapshot, ...target }
    : undefined;
  const reproduced = lookup.valid && !late && !interrupted && !error && launches === Number(expectedRead)
    && (expected !== undefined ? isDeepStrictEqual(result, expected) : blocked ? result === null : verified);
  return { policy, verified, unsupported, observed: lookup.observed, refusal: lookup.refusal,
    unexpected: row.lookup?.reply === "unexpected", wrongStatus: result !== null && result.status !== target.status,
    unresolved: result === null, missed: gap && !verified, withheld: blocked && result === null,
    unnecessary: !!launches && !needsRead, launches, error, late, wallUs, reproduced };
}

export function historyResults(rows: HistoryRow[]) {
  assert.ok(rows.length && rows.length <= historyPlan.length);
  const checked = rows.map(review);
  const summary = Object.fromEntries(historyPolicies.map(policy => {
    const group = checked.filter(r => r.policy === policy);
    const count = (field: Exclude<keyof typeof checked[number], "policy">) =>
      group.reduce((n, r) => n + Number(r[field]), 0);
    const verified = count("verified"), units = count("launches"), wallUs = count("wallUs");
    return [policy, { attempted: group.length, verified,
      ...(count("observed") && { observedTrials: count("observed"), retiredRefusals: count("refusal"),
        unexpectedReplies: count("unexpected") }),
      unsupported: count("unsupported"), wrongStatus: count("wrongStatus"),
      unresolved: count("unresolved"), withheld: count("withheld"), missed: count("missed"),
      unnecessary: count("unnecessary"), errors: count("error"), late: count("late"), units, wallUs,
      unitsPerVerified: verified ? units / verified : null, msPerVerified: verified ? wallUs / verified / 1000 : null }];
  }));
  const observed = checked.some(r => r.observed);
  return { complete: checked.length === historyPlan.length && checked.every(r => r.reproduced && (!observed || r.observed)), summary };
}
