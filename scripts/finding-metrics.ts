import assert from "node:assert/strict";
import type { Decision } from "../src/inner-world.ts";
import type { CheckResult } from "../src/check-evidence.ts";

export const findingDeadlineMs = 5_000;
const policies = ["wake-all", "fields", "stale", "rules"] as const;

// Frozen review key. No answer or citation is sent to the member or the lookup process.
export const findingKey = {
  A1: ["Offline launch", "Atlas 8", "ARM", "passed", "public-1"],
  A2: ["Offline launch", "Atlas 8", "ARM", "failed", "run-102"],
  B1: ["Restore", "Cedar 5", "full snapshot", "passed", "run-103"],
  B2: ["Restore", "Cedar 5", "full snapshot", "passed", "public-2"],
  C1: ["Keyboard navigation", "Flora 3", "French", "failed", "run-105"],
  C2: ["Keyboard navigation", "Flora 3", "French", "passed", "public-1"],
  D1: ["Export", "Harbor 7", "PDF", "passed", "public-2"],
  D2: ["Export", "Harbor 7", "PDF", "passed", "run-108"],
} as const;
export type FindingPlan = { caseId: keyof typeof findingKey; policy: typeof policies[number]; reverse: boolean };
export type FindingRow = FindingPlan & {
  decisions: [Decision, Decision];
  reads: [number, number];
  additions: string[];
  result: Omit<CheckResult, "snapshot"> | null;
  errors: number;
  wallUs: number;
};

export const findingPlan: FindingPlan[] = (Object.keys(findingKey) as (keyof typeof findingKey)[]).flatMap((caseId, i) =>
  [false, true].flatMap(reverse => policies.map((_, j) => ({
    caseId, reverse, policy: policies[(i + j + Number(reverse)) % policies.length]!,
  }))));

export function findingResults(rows: FindingRow[]) {
  assert.ok(rows.length > 0 && rows.length <= findingPlan.length);
  const checked = rows.map((row, i) => {
    const { policy, reverse, caseId, decisions, reads, additions, result, errors, wallUs } = row;
    assert.deepEqual({ policy, reverse, caseId }, findingPlan[i]);
    const [operation, revision, target, status, source] = findingKey[caseId];
    const missing = source.startsWith("run-");
    const query = policy === "wake-all" || (missing && policy !== "fields");
    assert.ok(decisions.length === 2 && decisions.every(d => ["wake", "wait", "uncertain"].includes(d)));
    const matched = decisions.every(d => d === (query ? "wake" : "wait"));
    assert.ok(Number.isSafeInteger(wallUs) && wallUs >= 0);
    assert.equal(reads.length, 2);
    assert.ok(reads.every(r => r === 0 || r === 1));
    const launches = reads[0] + reads[1];
    assert.ok(Number.isSafeInteger(errors) && errors >= 0 && errors <= launches);
    const archive = "run-" + (101 + Object.keys(findingKey).indexOf(caseId));
    assert.deepEqual(additions, launches > errors ? [archive] : []);
    if (result !== null) assert.deepEqual(result, { operation, revision, target, status, source });
    assert.ok(!missing || !result || additions.includes(source));
    const verified = result !== null && wallUs <= findingDeadlineMs * 1_000;
    return { ...row, matched, missing, launches, verified };
  });
  const summary = Object.fromEntries(policies.map(policy => {
    const group = checked.filter(r => r.policy === policy);
    const total = (f: (r: typeof checked[number]) => number) => group.reduce((n, r) => n + f(r), 0);
    const verified = total(r => Number(r.verified));
    const units = total(r => r.launches);
    const wallUs = total(r => r.wallUs);
    return [policy, {
      attempted: group.length, verified, unresolved: group.length - verified,
      missed: total(r => Number(r.missing && !r.launches)), errors: total(r => r.errors),
      unnecessary: total(r => Number(!r.missing && r.launches > 0)),
      repeated: total(r => Math.max(0, r.launches - 1)), additions: total(r => r.additions.length),
      units, unitsPerVerified: verified ? units / verified : null, wallUs,
      msPerVerified: verified ? wallUs / (1_000 * verified) : null,
    }];
  }));
  const complete = rows.length === findingPlan.length && checked.every(r => {
    const inspect = r.policy === "wake-all" || (r.policy !== "fields" && r.missing);
    return r.matched && !r.errors && r.wallUs <= findingDeadlineMs * 1_000 && r.reads[0] === Number(inspect)
      && r.reads[1] === Number(inspect && r.policy === "stale")
      && r.verified === (!r.missing || inspect);
  });
  return { complete, summary };
}
