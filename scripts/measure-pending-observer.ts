import assert from "node:assert/strict";
import { pendingPlan, pendingResults, type PendingRow } from "./pending-observer-metrics.ts";
import { concurrentTrial } from "./concurrent-trial.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { publicationMs } from "./review-deadline-metrics.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
let cliVersion: string | undefined;
const started = new Date().toISOString();
const trials: PendingRow[] = [];
let scores: ReturnType<typeof pendingResults> | undefined;
try {
  for (const plan of pendingPlan) {
    const row = await concurrentTrial(plan, version => {
      cliVersion ??= version;
      assert.equal(cliVersion, version);
    });
    trials.push(row);
    if (row.interrupted) break;
  }
  scores = pendingResults(trials);
} finally {
  writeTrials("pending-observer", { started, experiment: "pending-observer", model: null, node: process.version, cliVersion,
    scope: "Two isolated synthetic members with a local rule or sandboxed OpenClaw extension. Includes the lost initial read. One simulated unit per archive launch.",
    publicationMs, deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
