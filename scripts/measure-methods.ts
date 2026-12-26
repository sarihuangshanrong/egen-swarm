import { mkdirSync, writeFileSync } from "node:fs";
import { methodDeadline, methodPlan, methodResults, reproducedMethods } from "./method-metrics.ts";
import { methodTrial } from "./method-trial.ts";

if (process.argv.length > 3 || (process.argv[2] && process.argv[2] !== "--quoted")) throw new Error("Expected --quoted");
const quotedHeader = process.argv[2] === "--quoted";
const started = new Date().toISOString();
const trials = methodPlan.map(plan => methodTrial(plan, quotedHeader));
const report = { started, experiment: "method-transfer", deadlineMs: methodDeadline, quotedHeader, model: null, node: process.version,
  scope: "Synthetic release exports parsed locally. Two SQLite sessions per finding. No inference." };
mkdirSync(".local", { recursive: true });
const path = ".local/methods-" + started.replaceAll(":", "-") + ".json";
let summary: ReturnType<typeof methodResults> | undefined;
try {
  summary = methodResults(trials);
  console.table(summary);
  if (!reproducedMethods(trials, summary)) process.exitCode = 1;
} finally {
  const prefix = JSON.stringify({ ...report, summary }, null, 2).slice(0, -2);
  writeFileSync(path, prefix + ',\n  "trials": [\n    ' + trials.map(t => JSON.stringify(t)).join(",\n    ")
    + "\n  ]\n}\n", { flag: "wx" });
  console.log(path);
}
