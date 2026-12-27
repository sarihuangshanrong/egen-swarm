import { clarificationPlan, clarificationResults, type ClarificationRow } from "./clarification-metrics.ts";
import { clarificationTrial } from "./clarification-trial.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { writeTrials } from "./write-trials.ts";

const started = new Date().toISOString();
const trials: ClarificationRow[] = [];
for (const plan of clarificationPlan) {
  const row = clarificationTrial(plan);
  trials.push(row);
  if (row.interrupted) break;
}
let scores: ReturnType<typeof clarificationResults> | undefined;
try {
  scores = clarificationResults(trials);
} finally {
  writeTrials("clarifications", { started, experiment: "clarifications", model: null, node: process.version,
    scope: "Synthetic questions and replies. One unit per local archive launch. No inference.",
    deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
