import { writeTrials } from "./write-trials.ts";
import { receiptDeadline, receiptPlan, receiptResults, type ReceiptTrial } from "./receipt-metrics.ts";
import { receiptTrial } from "./receipt-trial.ts";

if (process.platform !== "darwin") throw new Error("Requires the macOS client harness");
const started = new Date().toISOString();
const trials: ReceiptTrial[] = [];
for (const plan of receiptPlan) {
  const trial = await receiptTrial(plan);
  trials.push(trial);
  if ("interrupted" in trial) break;
}
const { complete, summary } = receiptResults(trials);
const report = { started, experiment: "receipt-recovery", deadlineMs: receiptDeadline, model: null, node: process.version,
  scope: "One macOS host. Synthetic clients, approvals and receipts. No inference.", complete, summary };
writeTrials("receipt", report, trials);
