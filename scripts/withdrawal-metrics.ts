import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";

const withdrawalPolicies = ["fresh", "retained", "forgotten", "direct", "replay", "blind"] as const;
const cases = ["same", "correction", "rebuilt", "dispute", "snapshot", "target", "other"] as const;
const headerPolicies = ["direct", "header"] as const;
export function withdrawalPlan(header: boolean) {
  const policies = header ? headerPolicies : withdrawalPolicies;
  return (["109", "110"] as const).flatMap((initial, i) =>
    cases.flatMap((scenario, j) => [false, true].flatMap(reverse => policies.map((_, k) => ({
      initial, scenario, reverse, policy: policies[(i + j + Number(reverse) + k) % policies.length]!,
    })))));
}

export type WithdrawalPlan = ReturnType<typeof withdrawalPlan>[number];
export function blankWithdrawal(plan: WithdrawalPlan) {
  const { initial, scenario, reverse, policy } = plan;
  return { initial, scenario, reverse, policy, acquisition: 0, acquisitionBytes: 0, headerBytes: 0,
    rechecks: 0, recheckBytes: 0, evidenceReads: 0, evidenceBytes: 0, launches: 0, recalled: false,
    disposition: "absent" as "absent" | "decline" | "retired" | "disputed" | "cite" | "inspect",
    result: null as CheckResult | null, interrupted: false, wallUs: 0 };
}
export type WithdrawalRow = ReturnType<typeof blankWithdrawal>;

// Frozen review key. Neither member nor archive receives these expected results.
const key = {
  "109": {
    original: ["109", "Captions", "Quartz 2", "Italian", "failed", "run-109"],
    snapshot: ["112", "Captions", "Quartz 2", "Italian", "passed", "run-109"],
    target: ["109", "Captions", "Quartz 2", "French", "passed", "run-109"],
    other: ["111", "Sync", "Wren 9", "two devices", "failed", "run-111"],
  },
  "110": {
    original: ["110", "Restore", "Vale 4", "encrypted backup", "passed", "run-110"],
    snapshot: ["113", "Restore", "Vale 4", "encrypted backup", "failed", "run-110"],
    target: ["110", "Restore", "Vale 4", "plain backup", "failed", "run-110"],
    other: ["108", "Export", "Harbor 7", "PDF", "passed", "run-108"],
  },
} as const;

export function withdrawalResults(rows: WithdrawalRow[], header = false) {
  const plan = withdrawalPlan(header);
  assert.ok(rows.length && rows.length <= plan.length);
  const checked = rows.map((row, i) => {
    const { initial, scenario, reverse, policy, result, disposition, interrupted } = row;
    assert.deepEqual({ initial, scenario, reverse, policy }, plan[i]);
    const shape = blankWithdrawal(plan[i]!);
    assert.deepEqual(Object.keys(row).sort(), Object.keys(shape).sort());
    for (const [name, value] of Object.entries(row)) {
      const field = shape[name as keyof WithdrawalRow];
      if (typeof field === "number") assert.ok(typeof value === "number" && Number.isSafeInteger(value) && value >= 0);
      if (typeof field === "boolean") assert.equal(typeof value, "boolean");
    }
    assert.ok(row.wallUs > 0);
    if (interrupted) assert.equal(i, rows.length - 1);
    const newCheck = scenario === "snapshot" || scenario === "target" || scenario === "other";
    const blocked = scenario === "same" || scenario === "dispute";
    const recalled = (policy === "blind" && scenario !== "other") || (policy === "retained" && scenario === "same");
    const read = !recalled && !(policy === "header" && newCheck);
    const recheck = recalled && policy === "retained";
    const expected = recalled ? "decline" : scenario === "same" ? "retired" : scenario === "dispute" ? "disputed"
      : newCheck ? "inspect" : "cite";
    const [snapshot, operation, revision, target, status, source] = key[initial][newCheck ? scenario : "original"];
    const exact = !blocked && isDeepStrictEqual(result, { snapshot, operation, revision, target, status,
      source: scenario === "correction" ? "recheck-b" : source });
    const late = row.wallUs > findingDeadlineMs * 1000;
    const sound = !interrupted && !late && disposition === expected && row.recalled === recalled
      && row.acquisition === 1 && row.acquisitionBytes > 0 && row.headerBytes > 0
      && row.rechecks === Number(recheck) && (row.recheckBytes > 0) === recheck
      && row.evidenceReads === Number(read) && (row.evidenceBytes > 0) === read
      && row.launches === Number(expected === "inspect");
    const verified = sound && exact;
    return { ...row, newCheck, late, verified, unsupported: result !== null && !exact,
      missedCorrection: scenario === "correction" && !verified, staleRefusal: disposition === "decline" && !blocked,
      missedDispute: scenario === "dispute" && disposition !== "disputed",
      reproduced: sound && (blocked || recalled ? result === null : verified) };
  });
  const summary = Object.fromEntries((header ? headerPolicies : withdrawalPolicies).flatMap(policy => ["all", "new"].map(scope => {
    const group = checked.filter(r => r.policy === policy && (scope === "all" || r.newCheck));
    const sum = (key: Exclude<keyof typeof checked[number], keyof WithdrawalPlan | "result" | "disposition">) =>
      group.reduce((n, r) => n + Number(r[key]), 0);
    const verified = sum("verified"), launches = sum("acquisition") + sum("launches"), wallUs = sum("wallUs");
    const bytes = sum("acquisitionBytes") + sum("headerBytes") + sum("recheckBytes") + sum("evidenceBytes");
    return [policy + "-" + scope, { attempted: group.length, verified, unresolved: group.length - verified,
      unsupported: sum("unsupported"), late: sum("late"), staleRefusals: sum("staleRefusal"),
      missedCorrections: sum("missedCorrection"), missedDisputes: sum("missedDispute"), recalled: sum("recalled"),
      acquisition: sum("acquisition"), evidenceReads: sum("evidenceReads"), rechecks: sum("rechecks"),
      launches, bytes, wallUs, launchesPerVerified: verified ? launches / verified : null,
      bytesPerVerified: verified ? bytes / verified : null, msPerVerified: verified ? wallUs / verified / 1000 : null }];
  })));
  return { complete: checked.length === plan.length && checked.every(r => r.reproduced), summary };
}
