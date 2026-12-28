import assert from "node:assert/strict";
import { concurrentTrial } from "./concurrent-trial.ts";
import { survivalPlan, survivalResults, type Survival, type SurvivalRow } from "./survival-metrics.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { publicationMs } from "./review-deadline-metrics.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
const started = new Date().toISOString();
const trials: SurvivalRow[] = [];
let cliVersion: string | undefined;
let report: ReturnType<typeof survivalResults> | undefined;
try {
  for (const { plan, fault } of survivalPlan) {
    const observer: Survival = { fault, exit: "none", reopened: false, reservations: [] };
    const row = await concurrentTrial(plan, version => {
      cliVersion ??= version;
      assert.equal(cliVersion, version);
    }, observer);
    trials.push({ ...row, observer });
  }
  report = survivalResults(trials);
} finally {
  writeTrials("observer-survival", { started, experiment: "observer-survival", model: null, node: process.version, cliVersion,
    scope: "Synthetic signed clients, local SQLite reopen, sandboxed OpenClaw. One simulated unit per archive launch.",
    publicationMs, deadlineMs: findingDeadlineMs, ...(report ?? { complete: false, summary: {} }) }, trials);
}
