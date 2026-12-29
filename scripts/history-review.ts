import assert from "node:assert/strict";
import { routes } from "../src/magpie-routes.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { directHistory, type PricedHistory } from "./history-comparison.ts";
import { historyFixture } from "./history-trial.ts";
import { attentionDeadlineMs } from "./mixed.ts";

// Rebuild the two public histories. Never copy a provider payload, a history
// identifier or an unreviewed field into the reader.
export function historyReview(read: (path: string) => Buffer) {
  const data = JSON.parse(read("docs/evidence/2026-12-29-history-pi-zcode.json").toString());
  assert.deepEqual([data.experiment, data.inference, data.model, data.maxOutputTokens, data.reasoningEffort,
    data.deadlineMs, data.lookupDeadlineMs, data.complete, data.comparison],
    ["history-pi", "live", routes.zcode.model, 1024, "none", attentionDeadlineMs, findingDeadlineMs, true, undefined]);
  const rows: PricedHistory[] = data.trials;
  const checked = directHistory(rows);
  assert.ok(checked.complete);
  assert.deepEqual(data.disputes, checked.disputes);
  assert.deepEqual(data.summary, checked.summary);
  for (const route of Object.values(checked.summary)) {
    assert.deepEqual([route.correct, route.verified, route.reads, route.late, route.errors, route.unsupported],
      [24, 16, 12, 0, 0, 0]);
  }
  return checked.disputes.filter(d => d.route === "Pi").map(({ snapshot, reviewer }) => {
    const reverse = reviewer === "Mira";
    const cases = (["correction", "dispute"] as const).map(scenario => {
      const { events } = historyFixture({ snapshot, scenario, reverse }).read()!;
      const [a, b] = events;
      assert.ok(a?.kind === "report" && b && b.kind !== "withdraw");
      const attempts = rows.filter(r => r.snapshot === snapshot && r.scenario === scenario && r.reverse === reverse);
      const rules = attempts.find(row => row.mode === "rules")!;
      const pi = attempts.find(row => row.mode === "magpie")!;
      for (const attempt of [rules, pi]) {
        assert.equal(attempt.launches, 0);
        assert.deepEqual(attempt.result, b.kind === "correct" ? b.result : null);
      }
      return { correction: b.kind === "correct", piMs: pi.assessmentMs, rulesMs: rules.assessmentMs,
        records: [a, b].map(({ author, result }) => ({ author, source: result.source, status: result.status })) };
    });
    return { snapshot, reviewer, cases };
  });
}
