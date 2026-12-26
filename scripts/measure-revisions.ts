import { mkdirSync, writeFileSync } from "node:fs";
import { revisionTrial } from "./revision.ts";
import { reproducedRevisions, revisionDeadline, revisionPlan, revisionResults } from "./revision-metrics.ts";

const started = new Date().toISOString();
const trials = revisionPlan.map(revisionTrial);
const report = { started, experiment: "lane-revisions", node: process.version, deadlineMs: revisionDeadline,
  scope: "Synthetic local CLI and SQLite notebooks. No model calls. Includes both sessions.", model: null, trials };
mkdirSync(".local", { recursive: true });
const file = ".local/revisions-" + started.replaceAll(":", "-") + ".json";
let summary: ReturnType<typeof revisionResults> | undefined;
try {
  summary = revisionResults(trials);
  console.table(summary);
  if (!reproducedRevisions(trials, summary)) process.exitCode = 1;
} finally {
  writeFileSync(file, JSON.stringify({ ...report, summary }, null, 2) + "\n", { flag: "wx" });
  console.log(file);
}
