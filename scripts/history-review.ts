import assert from "node:assert/strict";
import { currentEvidence } from "../src/check-history.ts";
import { routes } from "../src/magpie-routes.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { directHistory, type PricedHistory } from "./history-comparison.ts";
import { historyResults, type HistoryRow } from "./history-metrics.ts";
import { historyFixture } from "./history-trial.ts";
import { attentionDeadlineMs } from "./mixed.ts";

// Rebuild the two public histories. Never copy a provider payload, a history
// identifier or an unreviewed field into the reader.
export function historyReview(read: (path: string) => Buffer) {
  const data = JSON.parse(read("docs/evidence/2026-12-29-history-pi-zcode.json").toString());
  assert.deepEqual([data.experiment, data.inference, data.model, data.maxOutputTokens, data.reasoningEffort,
    data.deadlineMs, data.lookupDeadlineMs, data.complete, data.comparison],
    ["history-pi", "live", routes.zcode.model, 1024, "none", attentionDeadlineMs, findingDeadlineMs, true, undefined]);
  // This is a separate local observation. A launch in the older live
  // exercise does not identify the record returned by the archive.
  const local = JSON.parse(read("docs/evidence/2026-12-29-history-lookups.json").toString());
  assert.deepEqual([local.experiment, local.model, local.deadlineMs, local.complete],
    ["citation-history", null, findingDeadlineMs, true]);
  const controls: HistoryRow[] = local.trials;
  const reviewed = historyResults(controls);
  assert.ok(reviewed.complete && reviewed.summary.selective!.retiredRefusals === 4);
  assert.deepEqual(local.summary, reviewed.summary);
  const rows: PricedHistory[] = data.trials;
  assert.ok(rows.every(row => row.lookup === undefined));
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
    const pair = (scenario: PricedHistory["scenario"]) => {
      const attempts = rows.filter(r => r.snapshot === snapshot && r.scenario === scenario && r.reverse === reverse);
      const rules = attempts.find(row => row.mode === "rules")!;
      const pi = attempts.find(row => row.mode === "magpie")!;
      return { rules, pi, view: historyFixture({ snapshot, scenario, reverse }).read()! };
    };
    const cases = (["correction", "dispute"] as const).map(scenario => {
      const { rules, pi, view } = pair(scenario);
      const [a, b] = view.events;
      assert.ok(a?.kind === "report" && b && b.kind !== "withdraw");
      for (const attempt of [rules, pi]) {
        assert.equal(attempt.launches, 0);
        assert.deepEqual(attempt.result, b.kind === "correct" ? b.result : null);
      }
      return { correction: b.kind === "correct", piMs: pi.assessmentMs, rulesMs: rules.assessmentMs,
        records: [a, b].map(({ author, result }) => ({ author, source: result.source, status: result.status })) };
    });
    const withdrawals = (["survivor", "retracted", "withdrawal", "recycled"] as const).map(scenario => {
      const { rules, pi, view } = pair(scenario);
      const { records, retired } = currentEvidence(view);
      const last = view.events.at(-1);
      assert.ok(last?.kind === "withdraw");
      assert.equal(records.length, scenario === "survivor" ? 1 : 0);
      assert.equal(pi.launches, records.length ? 0 : 1);
      assert.equal(pi.launches, rules.launches);
      assert.deepEqual(pi.result, rules.result);
      const source = pi.result?.source;
      assert.equal(source, scenario === "survivor" ? "note-a" : scenario === "recycled" ? undefined : "run-" + snapshot);
      if (source) assert.ok(!retired.has(source));
      const reports = view.events.flatMap(event => event.kind === "withdraw" ? [] : [{
        author: event.author, source: event.result.source, status: event.result.status, corrected: event.kind === "correct",
      }]);
      const control = controls.find(row => row.policy === "selective" && row.snapshot === snapshot
        && row.scenario === scenario && row.reverse === reverse)!;
      assert.deepEqual([control.launches, control.result], [rules.launches, rules.result]);
      const refused = control.lookup!.refused ? control.lookup!.reply : undefined;
      assert.equal(refused, scenario === "recycled" ? last.previous : undefined);
      return { scenario, reports, author: last.author, withdrawn: last.previous, localRefusal: refused,
        source, status: pi.result?.status, reads: pi.launches, piMs: pi.assessmentMs, rulesMs: rules.assessmentMs };
    });
    return { snapshot, reviewer, cases, withdrawals };
  });
}
