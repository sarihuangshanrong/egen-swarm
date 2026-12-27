import { findingDeadlineMs } from "./finding-metrics.ts";
import { publicationMs } from "./review-deadline-metrics.ts";
import { offsetMs, receiverPlan, receiverResults, slowMs, type ReceiverRow } from "./receiver-metrics.ts";
import { receiverTrial } from "./receiver-trial.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
const started = new Date().toISOString();
const trials: ReceiverRow[] = [];
let scores: ReturnType<typeof receiverResults> | undefined;
try {
  for (const plan of receiverPlan) {
    const row = await receiverTrial(plan);
    trials.push(row);
    if (row.interrupted) break;
  }
  scores = receiverResults(trials);
} finally {
  writeTrials("receiver", { started, experiment: "receiver", model: null, node: process.version,
    scope: "Two independent synthetic reviews per pair. One simulated unit per archive launch.",
    publicationMs, offsetMs, slowMs, deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
