import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { limitMs, type twoOwners } from "./two-owners.ts";

const routes = ["local", "cli"] as const;
const scenarios = ["control", "pass", "revoked"] as const;
export const runtimePlan = scenarios.flatMap(scenario => [false, true].flatMap(reverse =>
  (reverse ? routes.toReversed() : routes).map(route => ({ scenario, reverse, route }))));
export const sessionPlan = runtimePlan.map(({route, ...item}) =>
  ({ ...item, route: route === "local" ? "fresh" as const : "resumed" as const }));
export type RuntimeRow = (typeof runtimePlan[number] | typeof sessionPlan[number]) & {
  historyChecks?: number;
  wallMs: number;
  openclaw: number;
  hermes: number;
  requests: number;
  waits: number;
  outcome: Awaited<ReturnType<typeof twoOwners>> | null;
};
export function runtimeResults(trials: RuntimeRow[], sessions = false) {
  const expected = sessions ? sessionPlan : runtimePlan;
  assert.ok(trials.length > 0 && trials.length <= expected.length);
  const rows = trials.map(({ wallMs, openclaw, hermes, requests, waits, historyChecks, outcome, ...plan }, index) => {
    assert.deepEqual(plan, expected[index]);
    if (sessions) assert.ok(Number.isSafeInteger(historyChecks) && historyChecks! >= 0);
    else assert.equal(historyChecks, undefined);
    for (const count of [wallMs, openclaw, hermes, requests, waits]) assert.ok(Number.isSafeInteger(count) && count >= 0);
    const { route, reverse, scenario } = plan;
    const revoked = scenario === "revoked", pass = scenario === "pass", cli = route !== "local";
    const miraDrafts = reverse === pass;
    const turns = cli ? revoked ? 3 : 4 : 0;
    const checks = revoked ? 0 : 2;
    const connection = { established: 1, replays: 1, refused: 0 };
    const success = !!outcome && outcome.wallMs > 0 && outcome.wallMs <= wallMs && wallMs <= limitMs
      && (!sessions || historyChecks === (route === "resumed" ? turns - 2 : 0))
      && waits === Number(pass) && requests === turns && openclaw === (cli ? miraDrafts ? 1 : turns - 1 : 0)
      && hermes === turns - openclaw && isDeepStrictEqual(outcome, {
        condition: revoked ? "revoked" : "control", reverse, wallMs: outcome.wallMs,
        draftHolder: miraDrafts ? "Mira" : "Jules", verified: !revoked, blocked: revoked,
        approvals: checks, retries: 0, dispatches: checks, replayRefusals: revoked ? 1 : 2,
        privateDecisions: revoked ? 1 : 2, peerRuns: pass ? checks : 0, executions: checks, runs: checks,
        calls: 0, deniedReads: 4, checked: revoked ? 3 : 4,
        connections: [connection, { ...connection, refused: Number(revoked) }],
      });
    return { route, success, verified: success && !revoked, blocked: success && revoked, failed: !outcome,
      wallMs, openclaw, hermes, requests, historyChecks: historyChecks ?? 0, runs: outcome?.runs ?? 0 };
  });
  const summary = Object.fromEntries((sessions ? ["fresh", "resumed"] : [...routes]).map(route => {
    const group = rows.filter(r => r.route === route);
    const sum = (field: Exclude<keyof typeof group[number], "route">) => group.reduce((n, r) => n + Number(r[field]), 0);
    const verified = sum("verified"), wallMs = sum("wallMs");
    return [route, { attempts: group.length, verified, blocked: sum("blocked"), failed: sum("failed"),
      invalid: group.length - sum("success"), openclaw: sum("openclaw"), hermes: sum("hermes"),
      requests: sum("requests"), ...(sessions && { historyChecks: sum("historyChecks") }), wallMs, msPerVerified: verified ? wallMs / verified : null,
      readsPerVerified: verified && !sum("failed") ? sum("runs") / verified : null }];
  }));
  return { complete: rows.length === expected.length && rows.every(row => row.success), summary };
}
