import assert from "node:assert/strict";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { deadlinePlan, deadlineResults, publicationMs, reviewTiming, type DeadlineRow } from "./review-deadline-metrics.ts";
import { observationTrial } from "./review-observation-trial.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
const receiver = process.argv.includes("--blocking") ? "blocking" : "async";
const started = new Date().toISOString();
const trials: DeadlineRow[] = [];
let scores: ReturnType<typeof deadlineResults> | undefined;
let cliVersion: string | undefined;
try {
  for (const { schedule, ...plan } of deadlinePlan) {
    const timing = reviewTiming(schedule);
    const result = await observationTrial(plan, timing, receiver);
    trials.push({ ...result.row, timing });
    if (result.row.interrupted) break;
    if (result.row.processes) {
      cliVersion ??= result.cliVersion;
      assert.ok(cliVersion && result.cliVersion === cliVersion);
    }
  }
  scores = deadlineResults(trials);
} finally {
  writeTrials("review-deadline", { started, experiment: "review-deadline", model: null, node: process.version, cliVersion,
    scope: "Synthetic owner-approved reviews. All times from enrollment start. One simulated unit per archive launch.",
    receiver, publicationMs, deferMs: 25, deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
