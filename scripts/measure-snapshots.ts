import { findingDeadlineMs } from "./finding-metrics.ts";
import { snapshotPlan, snapshotResults, snapshotTrial } from "./snapshot-transfer.ts";
import { writeTrials } from "./write-trials.ts";

const started = new Date().toISOString();
const trials = snapshotPlan.map(snapshotTrial);
const report = { started, experiment: "snapshot-transfer", deadlineMs: findingDeadlineMs, model: null, node: process.version,
  scope: "Synthetic snapshot changes across two SQLite sessions. No inference. One unit per local archive launch." };
let results: ReturnType<typeof snapshotResults> | undefined;
try {
  results = snapshotResults(trials);
} finally {
  writeTrials("snapshots", { ...report, ...(results ?? { complete: false, summary: {} }) }, trials);
}
