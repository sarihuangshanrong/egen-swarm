import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";

const policies = ["direct", "header", "refresh"] as const;
const cases = ["empty", "current", "dispute", "retired", "grant", "before", "after", "silent"] as const;
export const clientPlan = (["109", "110"] as const).flatMap((snapshot, i) =>
  cases.flatMap((scenario, j) => [false, true].flatMap(reverse => policies.map((_, k) => ({
    snapshot, scenario, reverse, policy: policies[(i + j + Number(reverse) + k) % policies.length]!,
  })))));

export type ClientPlan = typeof clientPlan[number];
export function blankClientRow(plan: ClientPlan) {
  const { snapshot, scenario, reverse, policy } = plan;
  return { snapshot, scenario, reverse, policy, proofs: 0, denied: 0, messages: 0, bytes: 0, queries: 0, refreshes: 0, replays: 0,
    requests: 0, launches: 0, shares: 0, posted: 0, refused: 0, covered: 0, active: 0, events: 0, retired: false,
    result: null as CheckResult | null, interrupted: false, wallUs: 0 };
}
export type ClientRow = ReturnType<typeof blankClientRow>;

export function clientResults(rows: ClientRow[]) {
  assert.ok(rows.length && rows.length <= clientPlan.length);
  const checked = rows.map((row, index) => {
    const { snapshot, scenario, reverse, policy, interrupted, result } = row;
    assert.deepEqual({ snapshot, scenario, reverse, policy }, clientPlan[index]);
    const blank = blankClientRow(clientPlan[index]!);
    assert.deepEqual(Object.keys(row).sort(), Object.keys(blank).sort());
    for (const [key, value] of Object.entries(row)) {
      const field = blank[key as keyof ClientRow];
      if (typeof field === "number") assert.ok(typeof value === "number" && Number.isSafeInteger(value) && value >= 0);
      if (typeof field === "boolean") assert.equal(typeof value, "boolean");
    }
    if (interrupted) assert.equal(index, rows.length - 1);
    assert.ok(row.wallUs > 0);
    const current = scenario === "current", retired = scenario === "retired", dispute = scenario === "dispute";
    const edited = scenario === "before" || scenario === "after";
    const recover = policy === "refresh" && edited;
    const posted = Number(scenario === "grant" || scenario === "empty" || recover);
    const requests = posted || edited ? 2 + Number(recover) : 0;
    const launches = posted + Number(scenario === "after");
    const refreshes = policy === "refresh" && requests ? (scenario === "before" ? 2 : 1) : 0;
    const extra = scenario === "grant" ? 0 : refreshes;
    const queries = extra + (scenario !== "silent" && (current || retired || dispute || policy === "direct") ? 2 : 0);
    const covered = current ? 2 : Number(refreshes && (scenario === "empty" || scenario === "before"));
    const expected = snapshot === "109"
      ? { snapshot, operation: "Captions", revision: "Quartz 2", target: "Italian", status: "failed", source: "run-109" }
      : { snapshot, operation: "Restore", revision: "Vale 4", target: "encrypted backup", status: "passed", source: "run-110" };
    const eligible = current || !!posted;
    const exact = eligible && isDeepStrictEqual(result, expected);
    const late = row.wallUs > findingDeadlineMs * 1000;
    const sound = !late && !interrupted && row.proofs === 2 && row.denied === 4 && row.bytes > 0
      && row.queries === queries && row.requests === requests && row.launches === launches && row.shares === launches
      && row.refused === requests - posted && row.posted === posted && row.covered === covered && row.refreshes === refreshes
      && row.messages === 4 + 2 * (queries + requests + launches + refreshes) && row.replays === 2 + requests + launches
      && row.events === (edited || retired || dispute ? 2 + posted : Number(eligible))
      && row.retired === retired && row.active === (dispute ? 2 : Number(eligible));
    const verified = sound && exact;
    return { ...row, verified, late, missed: !retired && !dispute && !verified, unsupported: result !== null && !exact,
      reproduced: sound && (eligible ? verified : result === null) };
  });
  const summary = Object.fromEntries(policies.map(policy => {
    const group = checked.filter(row => row.policy === policy);
    const sum = (key: Exclude<keyof typeof checked[number], keyof ClientPlan | "result">) =>
      group.reduce((n, row) => n + Number(row[key]), 0);
    const verified = sum("verified"), launches = sum("launches"), wallUs = sum("wallUs");
    const messages = sum("messages"), bytes = sum("bytes");
    const times = group.map(row => row.wallUs).sort((a, b) => a - b);
    const percentile = (p: number) => times.length ? times[Math.ceil(times.length * p) - 1]! / 1000 : null;
    return [policy, { attempted: group.length, verified, unresolved: group.length - verified,
      missed: sum("missed"), unsupported: sum("unsupported"), late: sum("late"), interrupted: sum("interrupted"),
      queries: sum("queries"), refreshes: sum("refreshes"), messages, bytes, launches, posted: sum("posted"), refused: sum("refused"),
      denied: sum("denied"), replays: sum("replays"), wallUs, medianMs: percentile(.5), p95Ms: percentile(.95),
      launchesPerVerified: verified ? launches / verified : null, messagesPerVerified: verified ? messages / verified : null,
      msPerVerified: verified ? wallUs / verified / 1000 : null }];
  }));
  return { complete: rows.length === clientPlan.length && checked.every(row => row.reproduced), summary };
}
