import { findingDeadlineMs } from "./finding-metrics.ts";
import { overlapPlan, overlapResults, type OverlapRow } from "./overlap-metrics.ts";
import { overlapTrial, timeoutMs } from "./overlap-trial.ts";
import { writeTrials } from "./write-trials.ts";

const paired = process.argv[2] === "--interruptions";
if (process.argv.length !== (paired ? 3 : 2)) throw new Error("Expected --interruptions");
const started = new Date().toISOString();
const trials: OverlapRow[] = [];
for (const plan of overlapPlan(paired)) {
  const row = await overlapTrial(plan, paired);
  trials.push(row);
  if (row.interrupted) break;
}
const report = { started, experiment: paired ? "archive-interruptions" : "archive-overlap", deadlineMs: findingDeadlineMs, timeoutMs,
  model: null, node: process.version, scope: "Synthetic evidence and grants. Local archive processes. No inference." };
let results: ReturnType<typeof overlapResults> | undefined;
try {
  results = overlapResults(trials, paired);
} finally {
  writeTrials("overlap", { ...report, ...(results ?? { complete: false, summary: {} }) }, trials);
}
