import { interestPlan, interestResults, type InterestRow } from "./interest-metrics.ts";
import { exitTrial } from "./exit-trial.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { publicationMs } from "./review-deadline-metrics.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
const started = new Date().toISOString();
const trials: InterestRow[] = [];
let scores: ReturnType<typeof interestResults> | undefined;
try {
  for (const plan of interestPlan) {
    const row = await exitTrial(plan);
    trials.push(row);
    if (row.interrupted) break;
  }
  scores = interestResults(trials);
} finally {
  writeTrials("review-interest", { started, experiment: "review-interest", model: null, node: process.version,
    scope: "Synthetic archive and independent owner sessions. Local status lookup. One simulated unit per archive launch.",
    publicationMs, deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
