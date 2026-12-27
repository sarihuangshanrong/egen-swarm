import { findingDeadlineMs } from "./finding-metrics.ts";
import { historyPlan, historyResults, type HistoryRow } from "./history-metrics.ts";
import { historyTrial } from "./history-trial.ts";
import { writeTrials } from "./write-trials.ts";

const started = new Date().toISOString();
const trials: HistoryRow[] = [];
for (const plan of historyPlan) {
  const row = await historyTrial(plan);
  trials.push(row);
  if (row.interrupted) break;
}
const report = { started, experiment: "citation-history", deadlineMs: findingDeadlineMs,
  model: null, node: process.version, scope: "Synthetic grants. Local citation histories and immutable archive. One simulated unit per launch." };
let results: ReturnType<typeof historyResults> | undefined;
try {
  results = historyResults(trials);
} finally {
  writeTrials("history", { ...report, ...(results ?? { complete: false, summary: {} }) }, trials);
}
