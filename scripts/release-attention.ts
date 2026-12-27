import assert from "node:assert/strict";
import type { GapCounts } from "../src/peer.ts";
import type { SimulationReport } from "../src/simulation.ts";

export const releaseDeadlineMs = 30_000;

export function outcome(report: SimulationReport) {
  const { events, executions, accepted } = report;
  const last = events.at(-1);
  return {
    executions, accepted,
    reviewed: last?.type === "draft.accepted" && last.actor === "Ada" && last.sources?.join(",") === "run/42,run/43",
    dispatches: events.filter(e => e.type === "sandbox.dispatched").length,
    challenges: events.filter(e => e.type === "draft.challenged").length,
    reminders: events.filter(e => e.automatic).length,
  };
}

export function verifiedRelease(result: ReturnType<typeof outcome>, reminders: boolean, wallMs: number) {
  return result.accepted === 2 && result.executions === 2 && result.reviewed === true && wallMs <= releaseDeadlineMs
    && result.dispatches === 2 && result.challenges === 1 && result.reminders === Number(reminders);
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
