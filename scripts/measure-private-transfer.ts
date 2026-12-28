import { privatePlan, privateResults, type PrivateRow } from "./retry-transfer-metrics.ts";
import { concurrentTrial } from "./concurrent-trial.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { publicationMs } from "./review-deadline-metrics.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
const started = new Date().toISOString();
const trials: PrivateRow[] = [];
let scores: ReturnType<typeof privateResults> | undefined;
try {
  for (const plan of privatePlan) {
    const row = await concurrentTrial(plan);
    trials.push(row);
    if (row.interrupted) break;
  }
  scores = privateResults(trials);
} finally {
  writeTrials("private-transfer", { started, experiment: "private-transfer", model: null, node: process.version,
    scope: "Two synthetic sessions with owner-local memory and separate withdrawal controls. Includes all acquisition queries and launches. One simulated unit per archive launch.",
    publicationMs, deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
