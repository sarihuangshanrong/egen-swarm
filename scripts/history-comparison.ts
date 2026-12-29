import type { JevRate } from "./jev-pricing.ts";
import assert from "node:assert/strict";
import { finding, type CheckResult } from "../src/check-evidence.ts";
import { currentEvidence, historyExcerpt } from "../src/check-history.ts";
import { historyAttention, reviewHistory } from "../src/history-review.ts";
import { InnerWorld, type Classifier, type Decision, type PiEngine, type Receipt } from "../src/inner-world.ts";
import { AgentMemory } from "../src/memory.ts";
import { Sandbox } from "../src/sandbox.ts";
import { Space } from "../src/space.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { queryArchive } from "./finding-trial.ts";
import { citationRule, historyPlan, reviewLookup, type ArchiveReceipt } from "./history-metrics.ts";
import { historyFixture, observeArchive, type ArchiveQuery } from "./history-trial.ts";
import { modelPriceMatches, sum, type usage } from "./metrics.ts";
import { answered, attentionDeadlineMs } from "./mixed.ts";

const routes = ["rules", "magpie", "jev"] as const;
export const comparisonPlan = historyPlan.filter(r => r.policy === "selective").flatMap(
  ({ snapshot, scenario, reverse }, i) => routes.map((_, k) => ({
    snapshot, scenario, reverse, mode: routes[(i + k) % routes.length]!,
  })));

type Attempt = typeof comparisonPlan[number] & {
  lookup?: ArchiveReceipt;
  actual: Decision;
  assessmentMs: number;
  deliveryMs: number;
  launches: number;
  error: boolean;
  result: CheckResult | null;
};
export type PricedHistory = Attempt & ReturnType<typeof usage>;

const directPlan = comparisonPlan.filter(row => row.mode !== "jev");

export function runHistory(pi: PiEngine, jev: Classifier, query: ArchiveQuery = queryArchive) {
  return collect(comparisonPlan, pi, jev, query);
}

export function runDirectHistory(pi: PiEngine, query: ArchiveQuery = queryArchive) {
  return collect(directPlan, pi, undefined, query);
}

async function collect(planRows: typeof comparisonPlan, pi: PiEngine, jev: Classifier | undefined,
  query: ArchiveQuery) {
  const rows: (Attempt & { receipts: Receipt[] })[] = [];
  for (const plan of planRows) {
    const { mode, reverse } = plan;
    const peer = historyFixture(plan);
    const excerpt = historyExcerpt(peer.read()!);
    const agent = reverse ? "Mira" : "Ren", owner = reverse ? "Ada" : "Bo";
    const memory = new AgentMemory(":memory:", { agent, owner, space: "checks", membership: "m1" });
    const { member } = new Space(owner, new Sandbox()).join(agent,
      { actions: [], modelCalls: 2, runs: 0, backends: mode === "jev" ? ["remote", "jev"] : ["remote"] });
    const receipts: Receipt[] = [];
    try {
      const inner = new InnerWorld(memory, { pi, jev: mode === "jev" ? jev : undefined, timeoutMs: attentionDeadlineMs });
      const start = performance.now();
      const actual = mode === "rules" ? historyAttention(peer.read()!)
        : await reviewHistory(peer.read, text => text === excerpt, inner, member.permit(), receipts);
      const assessed = performance.now();
      const assessmentMs = Math.ceil(assessed - start);
      const archive = observeArchive(plan, query, () => Math.floor(findingDeadlineMs - (performance.now() - assessed)));
      let result: CheckResult | null = null;
      const view = peer.read();
      if (assessmentMs <= attentionDeadlineMs && view && historyExcerpt(view) === excerpt) {
        if (actual === "wait") result = finding(view.required, currentEvidence(view).records) ?? null;
        if (actual === "wake") {
          const lookup = peer.prepareLookup(archive.inspect, true, undefined, archive.onRetired);
          result = lookup?.() ?? null;
        }
      }
      const deliveryMs = Math.ceil(performance.now() - assessed);
      const { lookup } = archive;
      rows.push({ ...plan, receipts, actual, assessmentMs, deliveryMs, lookup,
        error: lookup.reply === "error", launches: Number(lookup.reply !== "not-read"), result });
      if (receipts.some(r => !r.completed) || (mode === "magpie" && receipts[0]?.backend !== "remote")
        || (mode === "jev" && receipts[0]?.backend !== "jev")) break;
    } finally { memory.close(); }
  }
  return rows;
}

function scoreHistory(rows: PricedHistory[], plan: typeof comparisonPlan, rate?: JevRate | null) {
  assert.ok(rows.length > 0 && rows.length <= plan.length);
  const checked = rows.map((r, i) => {
    const { snapshot, scenario, reverse, mode, actual, assessmentMs, deliveryMs, launches, error, result } = r;
    assert.deepEqual({ snapshot, scenario, reverse, mode }, plan[i]);
    if (mode === "rules") {
      assert.equal(actual, historyAttention(historyFixture(r).read()!), "History control mismatch");
    }
    assert.ok(["wake", "wait", "uncertain"].includes(actual));
    for (const n of [assessmentMs, deliveryMs, launches, r.piCalls, r.jevCalls, r.incomplete]) {
      assert.ok(Number.isSafeInteger(n) && n >= 0);
    }
    assert.ok(typeof error === "boolean" && (!error || launches === 1));
    const decisionLate = assessmentMs > attentionDeadlineMs;
    const late = decisionLate || deliveryMs > findingDeadlineMs;
    const covered = answered(r);
    const woke = covered && !decisionLate && actual === "wake";
    assert.ok(launches === 0 || (!decisionLate && actual === "wake" && launches === 1));
    const { gap, matches } = citationRule(snapshot, scenario);
    const need = gap || scenario === "recycled";
    const expected = need ? "wake" : scenario === "dispute" ? "uncertain" : "wait";
    const missed = need && !woke, falseWake = !need && woke;
    const wrongConflict = scenario === "dispute" && (!covered || decisionLate || actual !== "uncertain");
    const lookup = reviewLookup(r, late || !covered, true);
    const supported = lookup.valid && covered && actual !== "uncertain" && (!woke || launches === 1) && matches(result, launches, error);
    return { r, covered, observed: lookup.observed, refusal: lookup.refusal, unexpected: r.lookup?.reply === "unexpected",
      missingRead: !lookup.observed || !lookup.valid || (woke && !launches) || (scenario === "recycled" && !lookup.refusal),
      priced: modelPriceMatches(r, rate), verified: !late && supported,
      unsupported: result !== null && !supported, correct: covered && !decisionLate && actual === expected,
      missed, falseWake, wrongConflict, late, error };
  });
  const complete = rows.length === plan.length && checked.every(r => r.covered);
  const groups = (mode: typeof routes[number]) => checked.filter(item => item.r.mode === mode);
  const disputes = checked.filter(({ r }) => r.scenario === "dispute").map(({ r, covered, wrongConflict }) => ({
    snapshot: r.snapshot, reviewer: r.reverse ? "Mira" : "Ren",
    route: r.mode === "rules" ? "rules" : r.mode === "magpie" ? "Pi" : r.piCalls ? "Jev → Pi" : "Jev",
    assessmentMs: r.assessmentMs,
    outcome: !covered ? r.incomplete ? "incomplete" : "no response"
      : r.assessmentMs > attentionDeadlineMs ? "late" : wrongConflict ? r.actual : "conflict recognized",
  }));
  const modes = new Set(plan.map(r => r.mode));
  const summary = Object.fromEntries([...modes].map(mode => {
    const group = groups(mode);
    const count = (field: Exclude<keyof typeof checked[number], "r">) =>
      group.reduce((n, item) => n + Number(item[field]), 0);
    const total = (field: "launches" | "piCalls" | "jevCalls" | "incomplete" | "assessmentMs" | "deliveryMs") =>
      group.reduce((n, item) => n + item.r[field], 0);
    const verified = count("verified");
    const cost = complete && group.every(item => item.priced) ? sum(group.map(item => item.r.estimatedModelUsd)) : null;
    const elapsed = total("assessmentMs") + total("deliveryMs");
    return [mode, { attempted: group.length, verified,
      ...(count("observed") && { observedTrials: count("observed"), retiredRefusals: count("refusal"),
        unexpectedReplies: count("unexpected") }),
      correct: count("correct"), missed: count("missed"),
      falseWakes: count("falseWake"), lostConflicts: count("wrongConflict"), unsupported: count("unsupported"),
      late: count("late"), errors: count("error"), reads: total("launches"), incomplete: total("incomplete"),
      piCalls: total("piCalls"), jevCalls: total("jevCalls"), estimatedModelUsd: cost,
      usdPerVerified: verified && cost !== null ? cost / verified : null, msPerVerified: verified ? elapsed / verified : null }];
  }));
  return { complete, summary, disputes, checked, groups };
}

export function directHistory(rows: PricedHistory[]) {
  const { complete, summary, disputes } = scoreHistory(rows, directPlan);
  return { complete, summary, disputes };
}

export function compareHistory(rows: PricedHistory[], rate?: JevRate | null) {
  const { complete, summary, disputes, checked, groups } = scoreHistory(rows, comparisonPlan, rate);
  const reasons: string[] = [];
  if (!complete) reasons.push("Incomplete history comparison");
  if (checked.some(item => !item.priced)) reasons.push("Missing or inconsistent estimates");
  if (checked.some(item => item.unsupported || item.error)) reasons.push("Unsupported result or failed lookup");
  if (checked.some(item => item.missingRead)) reasons.push("Missing archive evidence or withdrawn source refusal");
  const rules = groups("rules"), pi = groups("magpie"), hybrid = groups("jev");
  // Two equally blind model routes can appear to save money while both
  // abandon findings that the structured control delivers without inference.
  if (complete && rules.some((control, i) => {
    const { scenario } = control.r;
    const solvable = scenario !== "dispute" && scenario !== "recycled";
    return !control.correct || control.late || (solvable && (!control.verified || !hybrid[i]!.verified));
  })) reasons.push("Missing finding or invalid structured control");
  // The ordered plan has exactly one row per route and case.
  if (complete && pi.some((a, i) => {
    const b = hybrid[i]!;
    return (a.verified && !b.verified) || (a.correct && !b.correct) || (b.missed && !a.missed)
      || (b.falseWake && !a.falseWake) || (b.wrongConflict && !a.wrongConflict) || b.r.launches > a.r.launches
      || (b.late && !a.late);
  })) reasons.push("Lost quality or extra work on a paired case");
  const baseline = summary.magpie!.usdPerVerified, candidate = summary.jev!.usdPerVerified;
  if (!baseline || candidate === null) reasons.push("Unknown unit cost or no verified finding");
  const estimatedModelSavingsPct = reasons.length || !baseline || candidate === null ? null : 100 * (baseline - candidate) / baseline;
  return { complete, summary, disputes, comparison: { reasons, estimatedModelSavingsPct } };
}
