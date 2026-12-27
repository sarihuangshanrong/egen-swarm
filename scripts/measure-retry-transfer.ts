import { retryPlan, retryResults, type RetryRow } from "./retry-transfer-metrics.ts";
import { concurrentTrial } from "./concurrent-trial.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { publicationMs } from "./review-deadline-metrics.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
const started = new Date().toISOString();
const trials: RetryRow[] = [];
let scores: ReturnType<typeof retryResults> | undefined;
try {
  for (const plan of retryPlan) {
    const row = await concurrentTrial(plan);
    trials.push(row);
    if (row.interrupted) break;
  }
  scores = retryResults(trials);
} finally {
  writeTrials("retry-transfer", { started, experiment: "retry-transfer", model: null, node: process.version,
    scope: "Two synthetic sessions plus a separate cold control. Includes all acquisition queries and launches. One simulated unit per archive launch.",
    publicationMs, deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
