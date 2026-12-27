import assert from "node:assert/strict";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { observationPlan, observationResults, type ObservationRow } from "./review-observation-metrics.ts";
import { observationTrial } from "./review-observation-trial.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
const started = new Date().toISOString();
const trials: ObservationRow[] = [];
let scores: ReturnType<typeof observationResults> | undefined;
let cliVersion: string | undefined;
try {
  for (const plan of observationPlan) {
    const result = await observationTrial(plan);
    trials.push(result.row);
    if (result.row.interrupted) break;
    if (plan.route.startsWith("cli")) {
      cliVersion ??= result.cliVersion;
      assert.ok(cliVersion && result.cliVersion === cliVersion);
    }
  }
  scores = observationResults(trials);
} finally {
  writeTrials("review-observer", { started, experiment: "review-observer", model: null, node: process.version, cliVersion,
    scope: "Signed synthetic admissions. Local rule or sandboxed OpenClaw extension. One simulated unit per archive launch.",
    deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
