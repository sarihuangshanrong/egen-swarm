import assert from "node:assert/strict";
import type { Delivery } from "./metrics.ts";
import type { GapCounts } from "../src/peer.ts";
import type { SimulationReport } from "../src/simulation.ts";

export const releaseDeadlineMs = 30_000;

export function outcome(report: SimulationReport) {
  const { events, executions, accepted } = report;
  const last = events.at(-1);
  return {
    executions, accepted,
    reviewed: last?.type === "draft.accepted" && last.actor === "Ada" && last.sources?.length === 2
      && last.sources[0] === "run/42" && last.sources[1] === "run/43",
    dispatches: events.filter(e => e.type === "sandbox.dispatched").length,
    challenges: events.filter(e => e.type === "draft.challenged").length,
    reminders: events.filter(e => e.automatic).length,
  };
}

export function verifiedRelease(result: ReturnType<typeof outcome>, reminders: boolean, wallMs: number) {
  return result.accepted === 2 && result.executions === 2 && result.reviewed === true && wallMs <= releaseDeadlineMs
    && result.dispatches === 2 && result.challenges === 1 && result.reminders === Number(reminders);
}

export const releaseProtocol = "release-outcomes-v1";

export function releasePlan(paired: boolean) {
  const modes = paired ? ["rules", "magpie", "jev"] as const : ["rules", "magpie"] as const;
  return (["single", "open", "reminders"] as const).flatMap(scenario =>
    [false, true].flatMap(reverse => (reverse ? [...modes].reverse() : modes).map(mode =>
      ({ scenario, reverse, mode, caseId: scenario + (reverse ? "-reverse" : "-forward") }))));
}

type ReleaseRow = Delivery & {
  mode: string;
  interrupted?: true;
  outcome?: ReturnType<typeof outcome> | null;
};

// Check the original order before grouping by route. A stopped experiment
// can explain a failure even when it cannot support a price comparison.
export function reviewRelease(rows: ReleaseRow[], paired: boolean, protocol: unknown) {
  const plan = releasePlan(paired);
  const legacy = protocol === undefined;
  if (!legacy) assert.equal(protocol, releaseProtocol);
  assert.ok(rows.length && rows.length <= plan.length, "Unexpected release attempt count");
  let checked = 0;
  for (const [i, row] of rows.entries()) {
    const { caseId, mode, scenario } = plan[i]!;
    assert.deepEqual([row.caseId, row.mode], [caseId, mode], "Unexpected release order at attempt " + (i + 1));
    const stop = row.incomplete > 0 || (mode === "jev" && !row.jevCalls) || (mode === "magpie" && !row.piCalls);
    if (row.interrupted !== undefined || stop) {
      assert.equal(row.interrupted, true);
      assert.equal(i, rows.length - 1);
      assert.equal(row.verified, false);
    }
    if (mode !== "jev") assert.equal(row.jevCalls, 0);
    if (mode === "rules") assert.equal(row.piCalls, 0);
    if (mode === "magpie" && row.verified && (!legacy || row.attention)) assert.equal(row.piCalls, row.attention?.assessed);
    const result = row.outcome;
    if (legacy) {
      if (row.verified) assert.ok(row.executions === 2 && row.wallMs <= releaseDeadlineMs);
      assert.equal(result, undefined);
      continue;
    }
    for (const n of [row.wallMs, row.executions, row.piCalls, row.jevCalls, row.incomplete])
      assert.ok(Number.isSafeInteger(n) && n >= 0);
    assert.ok(row.attention);
    const { assessed, missed, uncertain } = row.attention;
    for (const n of [assessed, missed, uncertain]) assert.ok(Number.isSafeInteger(n) && n >= 0);
    assert.ok(uncertain <= missed && missed <= assessed && (!row.verified || missed < assessed));
    if (result === null) {
      // A gateway error can leave receipts but no completed simulation.
      assert.ok(mode !== "rules" && row.interrupted && !row.executions);
      continue;
    }
    assert.ok(result, "Missing release outcome");
    assert.equal(!!row.interrupted, stop);
    assert.deepEqual(Object.keys(result).sort(), ["accepted", "challenges", "dispatches", "executions", "reminders", "reviewed"]);
    assert.equal(result.executions, row.executions);
    assert.ok(result.accepted === null || result.accepted === 1 || result.accepted === 2);
    assert.equal(typeof result.reviewed, "boolean");
    for (const n of [result.dispatches, result.challenges, result.reminders])
      assert.ok(Number.isSafeInteger(n) && n >= 0);
    assert.equal(row.verified, !stop && verifiedRelease(result, scenario === "reminders", row.wallMs),
      "Release verdict disagrees with outcome for " + caseId + " " + mode);
    checked++;
  }
  assert.ok(rows.length === plan.length || rows.at(-1)?.interrupted, "Unexplained release prefix");
  return { legacy, checked, complete: checked === plan.length && !rows.at(-1)?.interrupted };
}

const routes = ["rules", "wake", "first", "all"] as const;
export function coveragePlan() {
  return (["single", "open", "reminders"] as const).flatMap((scenario, i) =>
    [false, true].flatMap(reverse => routes.map((_, j) =>
      ({ scenario, reverse, route: routes[(2 * i + Number(reverse) + j) % routes.length]! }))));
}

export type CoverageRow = ReturnType<typeof coveragePlan>[number] & ReturnType<typeof outcome> & {
  attention: GapCounts;
  scriptedCalls: number;
  incomplete: number;
  wallUs: number;
};

export function coverageResults(trials: CoverageRow[]) {
  const plan = coveragePlan();
  assert.equal(trials.length, plan.length);
  const checked = trials.map((r, index) => {
    const { route, scenario, reverse, attention, scriptedCalls } = r;
    assert.deepEqual({ route, scenario, reverse }, plan[index]);
    const { assessed, missed, uncertain } = attention;
    for (const n of [r.wallUs, r.executions, r.dispatches, r.challenges, r.reminders, r.incomplete,
      assessed, missed, uncertain, scriptedCalls]) assert.ok(Number.isSafeInteger(n) && n >= 0);
    assert.ok(uncertain <= missed && missed <= assessed);
    const verified = verifiedRelease(r, scenario === "reminders", r.wallUs / 1000);
    const silent = route === "all";
    const matched = r.wallUs > 0 && r.wallUs <= releaseDeadlineMs * 1000 && !r.incomplete && !uncertain
      && assessed === (silent || scenario === "open" ? 4 : 2)
      && missed === (silent ? 4 : Number(route === "first"))
      && scriptedCalls === (route === "rules" ? 0 : assessed)
      && (silent ? r.accepted === null && !r.reviewed && !r.dispatches && !r.executions && !r.challenges && !r.reminders
        : verified);
    return { ...r, verified, matched };
  });
  const summary = Object.fromEntries(routes.map(route => {
    const group = checked.filter(r => r.route === route);
    const total = (f: (r: typeof checked[number]) => number) => group.reduce((n, r) => n + f(r), 0);
    const verified = total(r => Number(r.verified)), wallUs = total(r => r.wallUs);
    const calls = total(r => r.scriptedCalls);
    return [route, {
      attempted: group.length, verified, failed: group.length - verified,
      assessed: total(r => r.attention.assessed), missed: total(r => r.attention.missed),
      uncertain: total(r => r.attention.uncertain), dispatches: total(r => r.dispatches),
      calls, callsPerVerified: verified ? calls / verified : null,
      wallUs, msPerVerified: verified ? wallUs / (1000 * verified) : null,
    }];
  }));
  return { complete: checked.every(r => r.matched), summary };
}
