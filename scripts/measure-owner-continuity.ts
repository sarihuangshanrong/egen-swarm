import { publicationMs } from "./review-deadline-metrics.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { ownerPlan, ownerResults, type OwnerRow } from "./owner-continuity-metrics.ts";
import { ownerTrial } from "./owner-continuity-trial.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
const started = new Date().toISOString();
const trials: OwnerRow[] = [];
let scores: ReturnType<typeof ownerResults> | undefined;
try {
  for (const plan of ownerPlan) {
    const row = await ownerTrial(plan);
    trials.push(row);
    if (row.interrupted) break;
  }
  scores = ownerResults(trials);
} finally {
  writeTrials("owner-continuity", { started, experiment: "owner-continuity", model: null, node: process.version,
    scope: "Two rounds of isolated macOS clients, synthetic owner scopes, logical expiry, real wall time and archive processes. One simulated unit per launch.",
    publicationMs, deadlineMs: findingDeadlineMs, complete: scores?.complete ?? false, summary: scores?.summary ?? {} }, trials);
}
