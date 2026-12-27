import { findingDeadlineMs, findingPlan, findingResults } from "./finding-metrics.ts";
import { findingTrial } from "./finding-trial.ts";
import { writeTrials } from "./write-trials.ts";

const started = new Date().toISOString();
const trials = findingPlan.map(findingTrial);
const report = { started, experiment: "mixed-findings", deadlineMs: findingDeadlineMs, model: null, node: process.version,
  scope: "Synthetic checks and owners. One unit per local archive process. No inference or monetary charges." };
let results: ReturnType<typeof findingResults> | undefined;
try {
  results = findingResults(trials);
} finally {
  writeTrials("findings", { ...report, ...(results ?? { complete: false, summary: {} }) }, trials);
}
