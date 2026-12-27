import { exitPlan, exitResults, type ExitRow } from "./exit-metrics.ts";
import { exitTrial } from "./exit-trial.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { publicationMs } from "./review-deadline-metrics.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
const started = new Date().toISOString();
const trials: ExitRow[] = [];
let scores: ReturnType<typeof exitResults> | undefined;
try {
  for (const plan of exitPlan) {
    const row = await exitTrial(plan);
    trials.push(row);
    if (row.interrupted) break;
  }
  scores = exitResults(trials);
} finally {
  writeTrials("review-exit", { started, experiment: "review-exit", model: null, node: process.version,
    scope: "Synthetic archive and two owner sessions. Local status lookup. One simulated unit per archive launch.",
    publicationMs, deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
