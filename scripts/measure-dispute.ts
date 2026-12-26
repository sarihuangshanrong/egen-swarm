import { mkdirSync, writeFileSync } from "node:fs";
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
mkdirSync(".local", { recursive: true });
const path = ".local/dispute-" + started.replaceAll(":", "-") + ".json";
const prefix = JSON.stringify(report, null, 2).slice(0, -2);
writeFileSync(path, prefix + ',\n  "trials": [\n    ' + trials.map(t => JSON.stringify(t)).join(",\n    ")
  + "\n  ]\n}\n", { flag: "wx" });
console.table(summary);
console.log(path);
if (!complete) process.exitCode = 1;
