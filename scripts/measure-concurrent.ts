import { concurrentPlan, concurrentResults, type ConcurrentRow } from "./concurrent-metrics.ts";
import { concurrentTrial } from "./concurrent-trial.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { publicationMs } from "./review-deadline-metrics.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
const started = new Date().toISOString();
const trials: ConcurrentRow[] = [];
let scores: ReturnType<typeof concurrentResults> | undefined;
try {
  for (const plan of concurrentPlan) {
    const row = await concurrentTrial(plan);
    trials.push(row);
    if (row.interrupted) break;
  }
  scores = concurrentResults(trials);
} finally {
  writeTrials("review-concurrent", { started, experiment: "review-concurrent", model: null, node: process.version,
    scope: "Synthetic archive and independent owner sessions. Local status lookup. One simulated unit per archive launch.",
    publicationMs, deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
