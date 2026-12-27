import { findingDeadlineMs } from "./finding-metrics.ts";
import { threadPlan, threadResults, type ThreadRow } from "./thread-metrics.ts";
import { threadTrial } from "./thread-transfer.ts";
import { writeTrials } from "./write-trials.ts";

const isolate = process.argv[2] === "--isolate";
if (process.argv.length !== (isolate ? 3 : 2)) throw new Error("Expected --isolate");
const started = new Date().toISOString();
const trials: ThreadRow[] = [];
for (const plan of threadPlan(isolate)) {
  const row = threadTrial(plan);
  trials.push(row);
  if (row.interrupted) break;
}
const report = { started, experiment: isolate ? "thread-controls" : "thread-transfer", deadlineMs: findingDeadlineMs, model: null,
  node: process.version, scope: "Two synthetic threads, one local unit per archive launch. No inference." };
let results: ReturnType<typeof threadResults> | undefined;
try {
  results = threadResults(trials, isolate);
} finally {
  writeTrials("threads", { ...report, ...(results ?? { complete: false, summary: {} }) }, trials);
}
