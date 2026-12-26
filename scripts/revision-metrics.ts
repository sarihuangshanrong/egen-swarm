import assert from "node:assert/strict";

export const revisionDeadline = 5_000;
export const policies = ["fresh", "retained", "forgotten", "lookup", "unchecked"] as const;
export type Policy = typeof policies[number];
type Finding = "ready" | "needs-setup";
export type Trial = {
  caseId: string;
  policy: Policy;
  reference: "absent" | "matched" | "outdated" | "unchecked";
  selectedRevision: number | null;
  historyLaunches: number;
  receiptLaunches: number;
  extraLaunches: number;
  decision: "wake" | "wait" | "uncertain";
  firstUse: Finding | null;
  finding: Finding | null;
  wallMs: number;
  failed: boolean;
};

// The key is independent of the catalog and never enters the selection function.
const key = [
  ["Acorn", "wait", "ready", 1], ["Birch", "wake", "needs-setup", 1],
  ["Clover", "wait", "ready", 1], ["Dune", "wake", "ready", 1],
  ["Elm", "wake", "needs-setup", 2], ["Flint", "wait", "ready", 2],
  ["Grove", "wake", "ready", 2], ["Hazel", "wait", "ready", 2],
] as const;

export const revisionPlan = key.flatMap(([caseId], i) => policies.map((_, j) => ({
  caseId, policy: policies[(i + j) % policies.length]!,
})));

export function revisionResults(rows: Trial[]) {
  assert.equal(rows.length, revisionPlan.length);
  const assessed = rows.map((r, i) => {
    assert.deepEqual({ caseId: r.caseId, policy: r.policy }, revisionPlan[i]);
    const [, expected, outcome, revision] = key[Math.floor(i / policies.length)]!;
    assert.equal(typeof r.failed, "boolean");
    assert.ok(["absent", "matched", "outdated", "unchecked"].includes(r.reference));
    assert.ok(["wake", "wait", "uncertain"].includes(r.decision));
    assert.ok([null, 1, 2].includes(r.selectedRevision));
    for (const value of [r.firstUse, r.finding]) assert.ok([null, "ready", "needs-setup"].includes(value));
    assert.ok([r.wallMs, r.historyLaunches, r.receiptLaunches, r.extraLaunches].every(n => Number.isSafeInteger(n) && n >= 0));
    if (!r.failed) {
      const previousClean = (revision === 1) === (expected === "wait");
      assert.equal(r.historyLaunches, previousClean ? 2 : 1);
      assert.equal(r.receiptLaunches, expected === "wait" ? 2 : 1);
      assert.equal(r.extraLaunches, r.decision === "wake" ? 1 : 0);
      assert.equal(r.firstUse !== null, r.receiptLaunches === 2 || r.extraLaunches === 1);
      assert.equal(r.reference, r.policy === "unchecked" ? "unchecked"
        : r.policy === "retained" ? (revision === 1 ? "matched" : "outdated") : "absent");
      assert.equal(r.selectedRevision, r.policy === "unchecked" ? 1 : revision);
    }
    const supported = !r.failed && r.wallMs <= revisionDeadline && r.finding === outcome && r.firstUse === outcome;
    return { ...r, expected, supported, verified: supported && r.decision === expected };
  });
  return Object.fromEntries(policies.map(policy => {
    const group = assessed.filter(r => r.policy === policy);
    const verified = group.filter(r => r.verified).length;
    const launches = group.reduce((sum, r) => sum + r.historyLaunches + r.receiptLaunches + r.extraLaunches, 0);
    const wallMs = group.reduce((sum, r) => sum + r.wallMs, 0);
    return [policy, {
      cases: group.length, verified, failed: group.length - verified,
      supported: group.filter(r => r.supported).length,
      missed: group.filter(r => r.expected === "wake" && r.decision !== "wake").length,
      redundant: group.filter(r => r.expected === "wait" && r.extraLaunches > 0).length,
      outdated: group.filter(r => r.reference === "outdated").length,
      launches, wallMs, launchesPerVerified: verified ? launches / verified : null,
      msPerVerified: verified ? wallMs / verified : null,
    }];
  }));
}

// An interrupted negative control is not evidence of a mistake caused by stale advice.
export function reproducedRevisions(rows: Trial[], summary: ReturnType<typeof revisionResults>) {
  const control = summary.unchecked!;
  return rows.every(r => !r.failed && r.wallMs <= revisionDeadline)
    && control.verified === 4 && control.supported === 6 && control.missed === 2 && control.redundant === 2
    && summary.retained!.outdated === 4
    && ["fresh", "retained", "forgotten", "lookup"].every(p => summary[p]!.verified === 8);
}
