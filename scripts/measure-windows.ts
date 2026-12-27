import { feedbackPlan, windowPlan, windowResults, type WindowRow } from "./window-metrics.ts";
import { windowBatch } from "./window-trial.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { writeTrials } from "./write-trials.ts";

const feedback = process.argv[2] === "--feedback";
if (process.argv.length !== (feedback ? 3 : 2)) throw new Error("Expected --feedback");
const started = new Date().toISOString();
const trials: WindowRow[] = [];
let scores: ReturnType<typeof windowResults> | undefined;
try {
  for (const batch of feedback ? feedbackPlan : windowPlan) {
    trials.push(...windowBatch(batch));
    if (trials.at(-1)?.interrupted) break;
  }
  scores = windowResults(trials, feedback);
} finally {
  writeTrials("windows", { started, experiment: feedback ? "window-feedback" : "response-windows",
    model: null, node: process.version,
    scope: "Synthetic team notices, two local notebooks and one unit per archive launch. No inference.",
    deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
