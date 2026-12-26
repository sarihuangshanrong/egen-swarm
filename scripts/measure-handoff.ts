import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { handoffTrial } from "./handoff.ts";
import { handoffDeadline, handoffPlan, handoffResults, type Handoff } from "./handoff-metrics.ts";
import { openClawProfile } from "./openclaw-profile.ts";
import { openObserver } from "./openclaw-process.ts";

const started = new Date().toISOString();
const trials: Handoff[] = [];
let cliVersion: string | undefined;
for (const plan of handoffPlan) {
  const profile = openClawProfile();
  try {
    cliVersion ??= profile.cliVersion;
    assert.equal(cliVersion, profile.cliVersion);
    trials.push(await handoffTrial(plan, port => openObserver(port, profile)));
  } finally { profile.remove(); }
}
const summary = handoffResults(trials);
const report = { started, experiment: "handoff", cliVersion, deadlineMs: handoffDeadline,
  scope: "One synthetic release family. Local rule and sandboxed OpenClaw adapter. No model calls.",
  model: null, summary, trials };
mkdirSync(".local", { recursive: true });
const path = ".local/handoff-" + started.replaceAll(":", "-") + ".json";
writeFileSync(path, JSON.stringify(report, null, 2) + "\n", { flag: "wx" });
console.table(summary);
console.log(path);
if (trials.some(r => r.failed) || Object.entries(summary).some(([route, result]) =>
  result.verified !== (route === "unchecked" ? 0 : 2))) process.exitCode = 1;
