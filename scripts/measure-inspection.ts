import { findingDeadlineMs } from "./finding-metrics.ts";
import { inspectionPlan, inspectionResults, type InspectionRow } from "./inspection-metrics.ts";
import { inspectionTrial } from "./inspection-trial.ts";
import { writeTrials } from "./write-trials.ts";

const started = new Date().toISOString();
const trials: InspectionRow[] = [];
for (const plan of inspectionPlan()) {
  const row = await inspectionTrial(plan);
  trials.push(row);
  if (row.interrupted) break;
}
const report = { started, experiment: "inspection-recovery", deadlineMs: findingDeadlineMs,
  model: null, node: process.version, scope: "Synthetic grants. Local receiver survives host exit. One simulated unit per launch." };
let results: ReturnType<typeof inspectionResults> | undefined;
try {
  results = inspectionResults(trials);
} finally {
  writeTrials("inspection", { ...report, ...(results ?? { complete: false, summary: {} }) }, trials);
}
