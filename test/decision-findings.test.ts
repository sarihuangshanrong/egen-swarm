import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { decisionFindings, deliverDecision } from "../scripts/decision-findings.ts";
import { attentionDeadlineMs, plan, type AttentionRow } from "../scripts/mixed.ts";

const recorded = () => JSON.parse(readFileSync("docs/evidence/2026-12-27-decision-findings.json", "utf8")) as {
  trials: AttentionRow[]; findings: ReturnType<typeof decisionFindings>;
};

test("ES-09: equal accuracy can hide missing findings or unnecessary launches", () => {
  const { trials, findings } = recorded();
  const { summary, outcomes } = findings;
  assert.deepEqual(decisionFindings(trials, outcomes, "controls"), findings);
  assert.deepEqual(["wake-all", "fields", "rules"].map(name => {
    const group = summary[name]!;
    return [group.verified, group.missed, group.unnecessary, group.reads];
  }), [[8, 0, 4, 8], [4, 4, 0, 0], [8, 0, 0, 4]]);
  assert.throws(() => decisionFindings(trials, outcomes.slice(1), "controls"));
  const index = trials.findIndex(r => r.caseId === "A2" && r.mode === "rules");
  const row = outcomes[index]!;
  row.result!.snapshot = "000";
  assert.equal(decisionFindings(trials, outcomes, "controls").summary.rules!.verified, 7);
  outcomes[index] = deliverDecision(trials[index]!, () => { throw new Error("Archive unavailable"); });
  const lost = decisionFindings(trials, outcomes, "controls").summary.rules!;
  assert.deepEqual([lost.verified, lost.errors, lost.readsPerVerified], [7, 1, 4 / 7]);
  outcomes[index]!.launches = 2;
  assert.throws(() => decisionFindings(trials, outcomes, "controls"));
});

test("ES-09: failed, late and escalated attempts stay in the price per cited answer", () => {
  const { findings } = recorded();
  // Synthetic prices and decisions test only the scorer. Reuse the local
  // citations to separate accounting errors from another archive execution.
  const rows: AttentionRow[] = plan("paired").map(({ caseId, mode, expected }) => {
    const pi = mode === "magpie" || mode === "jev", jev = mode === "jev";
    return { caseId, mode, expected, actual: expected, wallMs: 1, incomplete: 0,
      jevCalls: Number(jev), piCalls: Number(pi), piTokens: null, jevTokens: null,
      estimatedModelUsd: jev ? 0.005 : pi ? 0.003 : 0, piEstimatesUsd: pi ? [0.003] : [] };
  });
  const outcomes = rows.map(({ caseId, mode }) => ({
    ...findings.outcomes.find(o => o.mode === "rules" && o.caseId === caseId)!, mode,
  }));
  const hybrid = rows.findIndex(r => r.mode === "jev" && r.caseId === "A2");
  const late = rows.findIndex(r => r.mode === "jev" && r.caseId === "C1");
  outcomes[hybrid] = deliverDecision(rows[hybrid]!, () => { throw new Error("No receipt"); });
  rows[late]!.wallMs = attentionDeadlineMs + 1;
  outcomes[late] = deliverDecision(rows[late]!, () => { throw new Error("Unexpected call"); });
  assert.equal(outcomes[late]!.launches, 0);
  const scores = decisionFindings(rows, outcomes, "paired", 0.002).summary;
  assert.equal(scores.magpie!.usdPerVerified, 0.003);
  assert.equal(scores.jev!.usdPerVerified, 0.04 / 6);
  assert.equal(scores.jev!.reads, 3);
  assert.equal(scores.jev!.missed, 1);
  assert.equal(scores.jev!.errors, 1);
  assert.equal(decisionFindings(rows, outcomes, "paired").summary.jev!.usdPerVerified, null);
  rows[hybrid]!.piEstimatesUsd = [];
  assert.equal(decisionFindings(rows, outcomes, "paired", 0.002).summary.jev!.usdPerVerified, null);
  assert.equal(decisionFindings(rows.slice(0, -1), outcomes.slice(0, -1), "paired", 0.002).summary.magpie!.usdPerVerified, null);
});

test("ES-03, ES-09: lower spend on a different set of answers cannot establish savings", () => {
  const { findings } = recorded();
  // Fictional amounts deliberately make the classifier cheaper. The
  // citations and missed answers come from the existing offline controls.
  const rows: AttentionRow[] = plan("paired").map(({ caseId, mode, expected }) => {
    const pi = mode === "magpie", jev = mode === "jev";
    const actual = (pi && caseId === "A2") || (jev && caseId === "B1") ? "wait" : expected;
    return { caseId, mode, expected, actual, wallMs: 1, incomplete: 0,
      jevCalls: Number(jev), piCalls: Number(pi), piTokens: null, jevTokens: null,
      estimatedModelUsd: jev ? 0.001 : pi ? 0.003 : 0, piEstimatesUsd: pi ? [0.003] : [] };
  });
  function score(input = rows, rate = 0.001) {
    const deliveries = input.map(({ caseId, mode, actual, expected }) => {
      const control = actual === expected ? "rules" : actual === "wake" ? "wake-all" : "fields";
      return { ...findings.outcomes.find(o => o.mode === control && o.caseId === caseId)!, mode };
    });
    const result = decisionFindings(input, deliveries, "paired", rate);
    assert.ok("comparison" in result);
    return result;
  }
  const shifted = score();
  assert.equal(shifted.summary.magpie!.verified, 7);
  assert.equal(shifted.summary.jev!.verified, 7);
  assert.equal(shifted.comparison.estimatedModelSavingsPct, null);
  assert.ok(shifted.comparison.reasons.includes("Lost verified delivery"));
  assert.ok(shifted.comparison.reasons.includes("Additional missed wake"));
  for (const row of rows) row.actual = row.expected;
  assert.ok(Math.abs(score().comparison.estimatedModelSavingsPct! - 200 / 3) < 1e-9);
  assert.equal(score(rows.slice(0, -1)).comparison.estimatedModelSavingsPct, null);
  const extra = rows.find(r => r.mode === "jev" && r.caseId === "A1")!;
  extra.actual = "wake";
  assert.equal(score().summary.jev!.verified, 8);
  assert.deepEqual(score().comparison.reasons, ["Additional unnecessary read"]);
  extra.actual = "wait";
  for (const row of rows.filter(r => r.mode === "jev")) row.estimatedModelUsd = 0.004;
  assert.ok(score(rows, 0.004).comparison.estimatedModelSavingsPct! < 0);
  extra.piCalls = 1;
  assert.equal(score(rows, 0.004).comparison.estimatedModelSavingsPct, null);
});
