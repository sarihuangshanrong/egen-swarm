import { contextDeadlineMs, contextPlan, contextResults, contextTrial } from "./context-selection.ts";
import { writeTrials } from "./write-trials.ts";

const started = new Date().toISOString();
const trials = [];
for (const plan of contextPlan) trials.push(await contextTrial(plan));
writeTrials("context", { started, experiment: "context-selection", model: null, deadlineMs: contextDeadlineMs,
  scope: "Synthetic local Pi input with scripted responses. Character counts exclude system instructions.",
  node: process.version, ...contextResults(trials) }, trials);
