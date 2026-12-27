import { findingDeadlineMs } from "./finding-metrics.ts";
import { reviewPlan, reviewResults, type ReviewRow } from "./review-metrics.ts";
import { reviewTrial } from "./review-trial.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
const started = new Date().toISOString();
const trials: ReviewRow[] = [];
let scores: ReturnType<typeof reviewResults> | undefined;
try {
  for (const plan of reviewPlan) {
    const row = await reviewTrial(plan);
    trials.push(row);
    if (row.interrupted) break;
  }
  scores = reviewResults(trials);
} finally {
  writeTrials("review", { started, experiment: "review-recovery", model: null, node: process.version,
    scope: "Two isolated macOS clients, synthetic grants, local host and archive. One simulated unit per launch.",
    deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
