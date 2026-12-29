import assert from "node:assert/strict";
import { evidencePolicy } from "../src/inner-world.ts";
import { routes } from "../src/magpie-routes.ts";
import { decisionFindings, type deliverDecision } from "./decision-findings.ts";
import { packet } from "./finding-trial.ts";
import { type FindingPlan } from "./finding-metrics.ts";
import { attentionDeadlineMs, attentionSummary, completeAttention, directPrices, verifyAttentionRows, type AttentionRow } from "./mixed.ts";

// Only the two bundled synthetic exercises enter the reader. Derive the
// records from the same packets the model saw, without replaying a lookup.
export function attentionReview(read: (path: string) => Buffer) {
  const runs = ["", "-retest"].map(suffix => {
    const data = JSON.parse(read("docs/evidence/2026-12-29-mixed-pi-zcode" + suffix + ".json").toString());
    assert.deepEqual([data.experiment, data.inference, data.model, data.evidencePolicy, data.maxOutputTokens, data.reasoningEffort],
      ["mixed-pi", "live", routes.zcode.model, suffix ? evidencePolicy : undefined, 1024, "none"]);
    const rows: AttentionRow[] = data.trials;
    const outcomes: ReturnType<typeof deliverDecision>[] = data.findings.outcomes;
    verifyAttentionRows(rows, "pi");
    assert.equal(data.deadlineMs, attentionDeadlineMs);
    assert.ok(data.complete === true && completeAttention(rows, "pi"));
    assert.deepEqual(data.prices, directPrices(rows));
    const checked = decisionFindings(rows, outcomes, "pi");
    assert.deepEqual(data.findings, checked);
    assert.deepEqual(data.summary, attentionSummary(rows));
    const summary = checked.summary.magpie!;
    assert.ok(summary.attempted === 8 && !summary.late && !summary.errors && summary.usdPerVerified !== null);
    const answers = rows.flatMap((row, i) => {
      if (row.mode !== "magpie") return [];
      const { result, launches } = outcomes[i]!;
      const { caseId, actual, wallMs } = row;
      return [{ caseId, actual, wallMs, reads: launches, source: result?.source, status: result?.status }];
    });
    assert.equal(answers.filter(a => a.source).length, summary.verified);
    assert.deepEqual(answers.filter(a => !a.source).map(a => a.caseId), suffix ? ["C2"] : ["B1", "B2", "D1"]);
    const rules = checked.summary.rules!;
    assert.equal(rules.verified, answers.length);
    const controls = rows.flatMap((row, i) => {
      if (row.mode !== "rules") return [];
      const { result, launches } = outcomes[i]!;
      return [{ caseId: row.caseId, reads: launches, source: result!.source, status: result!.status }];
    });
    return { answers, controls, verified: summary.verified, reads: summary.reads, usd: summary.estimatedModelUsd,
      msPerVerified: summary.msPerVerified!, usdPerVerified: summary.usdPerVerified,
      rules: { verified: rules.verified, reads: rules.reads, msPerVerified: rules.msPerVerified!,
        usdPerVerified: rules.usdPerVerified! } };
  });
  const questions = runs[0]!.answers.map((answer, i) => {
    const { required, records } = packet(answer.caseId as FindingPlan["caseId"]).parsed;
    const attempts = runs.map(run => run.answers[i]!);
    const control = runs[0]!.controls[i]!;
    assert.deepEqual(control, runs[1]!.controls[i]);
    assert.equal(control.caseId, answer.caseId);
    return { required, records, attempts, control };
  });
  return { questions, totals: runs.map(({ answers, controls, ...totals }) => totals) };
}
