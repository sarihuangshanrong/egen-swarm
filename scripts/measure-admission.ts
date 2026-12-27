import { findingDeadlineMs } from "./finding-metrics.ts";
import { admissionPlan, admissionResults, type AdmissionRow } from "./admission-metrics.ts";
import { admissionTrial } from "./admission-trial.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
const started = new Date().toISOString();
const trials: AdmissionRow[] = [];
let scores: ReturnType<typeof admissionResults> | undefined;
try {
  for (const plan of admissionPlan) {
    const row = await admissionTrial(plan);
    trials.push(row);
    if (row.interrupted) break;
  }
  scores = admissionResults(trials);
} finally {
  writeTrials("admission", { started, experiment: "review-admission", model: null, node: process.version,
    scope: "Two isolated macOS clients, synthetic owner scopes, logical expiry, real wall time and archive processes. One simulated unit per launch.",
    deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
