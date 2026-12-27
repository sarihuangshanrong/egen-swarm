import { writeTrials } from "./write-trials.ts";
import { disputeDeadline, disputePlan, disputeResults, type Trial } from "./dispute-metrics.ts";
import { disputeTrial } from "./dispute.ts";

if (process.platform !== "darwin") throw new Error("Requires the macOS client harness");
const started = new Date().toISOString();
const trials: Trial[] = [];
for (const plan of disputePlan) {
  const trial = await disputeTrial(plan);
  trials.push(trial);
  if ("interrupted" in trial) break;
}
const { complete, summary } = disputeResults(trials);
const report = { started, experiment: "dispute-recovery", deadlineMs: disputeDeadline, model: null, node: process.version,
  scope: "One macOS host. Synthetic clients, approvals and receipts. No inference.", complete, summary };
writeTrials("dispute", report, trials);
