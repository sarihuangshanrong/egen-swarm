import { findingDeadlineMs } from "./finding-metrics.ts";
import { withdrawalPlan, withdrawalResults, type WithdrawalRow } from "./withdrawal-metrics.ts";
import { withdrawalTrial } from "./withdrawal-trial.ts";
import { writeTrials } from "./write-trials.ts";

const header = process.argv[2] === "--header";
if (process.argv.length > (header ? 3 : 2)) throw new Error("Expected no options or --header");
const started = new Date().toISOString();
const trials: WithdrawalRow[] = [];
for (const plan of withdrawalPlan(header)) {
  const row = await withdrawalTrial(plan);
  trials.push(row);
  if (row.interrupted) break;
}
const report = { started, experiment: header ? "withdrawal-header" : "withdrawal-transfer", deadlineMs: findingDeadlineMs,
  model: null, node: process.version, scope: "Synthetic grants. Two SQLite sessions, public histories and immutable archive. One simulated unit per launch." };
let results: ReturnType<typeof withdrawalResults> | undefined;
try {
  results = withdrawalResults(trials, header);
} finally {
  writeTrials(header ? "headers" : "withdrawals", { ...report, ...(results ?? { complete: false, summary: {} }) }, trials);
}
