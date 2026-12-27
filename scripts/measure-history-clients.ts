import { findingDeadlineMs } from "./finding-metrics.ts";
import { clientPlan, clientResults, type ClientRow } from "./history-client-metrics.ts";
import { historyClientTrial } from "./history-client-trial.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
const started = new Date().toISOString();
const trials: ClientRow[] = [];
let scores: ReturnType<typeof clientResults> | undefined;
try {
  for (const plan of clientPlan) {
    const row = await historyClientTrial(plan);
    trials.push(row);
    if (row.interrupted) break;
  }
  scores = clientResults(trials);
} finally {
  writeTrials("history-clients", { started, experiment: "history-clients", model: null, node: process.version,
    scope: "Two macOS clients, synthetic grants and history. One simulated unit per archive launch. No inference.",
    deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
