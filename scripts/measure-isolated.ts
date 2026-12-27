import { findingDeadlineMs } from "./finding-metrics.ts";
import { isolatedPlan, isolatedResults, type IsolatedRow } from "./isolated-metrics.ts";
import { isolatedTrial } from "./isolated-trial.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The two local sandboxes require macOS");
const started = new Date().toISOString();
const trials: IsolatedRow[] = [];
let scores: ReturnType<typeof isolatedResults> | undefined;
try {
  for (const plan of isolatedPlan) {
    const row = await isolatedTrial(plan);
    trials.push(row);
    if (row.interrupted) break;
  }
  scores = isolatedResults(trials);
} finally {
  writeTrials("isolated", { started, experiment: "isolated-questions", model: null, node: process.version,
    scope: "Two macOS clients, seeded histories, synthetic grants. One unit per local archive launch. No inference.",
    deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
