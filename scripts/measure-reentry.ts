import { findingDeadlineMs } from "./finding-metrics.ts";
import { reentryPlan, reentryResults, reentryReviewMs, type ReentryRow } from "./reentry-metrics.ts";
import { reentryTrial } from "./reentry-trial.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
const started = new Date().toISOString();
const trials: ReentryRow[] = [];
let scores: ReturnType<typeof reentryResults> | undefined;
try {
  for (const plan of reentryPlan) {
    const row = await reentryTrial(plan);
    trials.push(row);
    if (row.interrupted) break;
  }
  scores = reentryResults(trials);
} finally {
  writeTrials("reentry", { started, experiment: "client-reentry", reentryReviewMs, model: null, node: process.version,
    scope: "macOS sandbox, killed volunteer, fresh process and separate synthetic owner. One unit per local archive launch. No inference.",
    deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
