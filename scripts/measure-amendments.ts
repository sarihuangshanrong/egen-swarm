import { amendmentPlan, amendmentResults, amendmentTrial, type AmendmentRow } from "./amendments.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { writeTrials } from "./write-trials.ts";

const started = new Date().toISOString();
const trials: AmendmentRow[] = [];
for (const plan of amendmentPlan) {
  const row = amendmentTrial(plan);
  trials.push(row);
  if (row.interrupted) break;
}
let scores: ReturnType<typeof amendmentResults> | undefined;
try {
  scores = amendmentResults(trials);
} finally {
  writeTrials("amendments", { started, experiment: "amendments", model: null, node: process.version,
    scope: "Synthetic public replies. One unit per local archive launch. No inference.",
    deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
