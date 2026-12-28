import { scriptedTurn } from "./local-runtime.ts";
import { runtimePlan, runtimeResults, type RuntimeRow } from "./runtime-metrics.ts";
import { limitMs, twoOwners } from "./two-owners.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
const started = new Date().toISOString();
const trials: RuntimeRow[] = [];
for (const item of runtimePlan) {
  const start = performance.now();
  const row: RuntimeRow = { ...item, outcome: null, wallMs: 0, openclaw: 0, hermes: 0, requests: 0, waits: 0 };
  const first = item.reverse ? "Jules" : "Mira";
  try {
    row.outcome = await twoOwners(item.scenario === "revoked" ? "revoked" : "control", item.reverse, "membership",
      async (name, question, signal) => {
        const wait = item.scenario === "pass" && name === first && question.scope === "draft";
        const choice = wait ? "wait" : "offer";
        row.waits += Number(wait);
        if (item.route === "local") return { choice, turn: question.turn };
        const runtime = name === "Mira" ? "openclaw" : "hermes";
        row[runtime]++;
        return scriptedTurn(runtime, question, choice, signal, () => row.requests++);
      });
  } catch {
    // CLI failures can carry environment, session details or raw output.
    console.error("Runtime attempt failed", item);
  }
  row.wallMs = Math.ceil(performance.now() - start);
  trials.push(row);
}
writeTrials("runtimes", { started, experiment: "runtimes", model: null, node: process.version,
  scope: "Signed synthetic local clients, scripted completions, one simulated unit per sandbox execution.",
  deadlineMs: limitMs, ...runtimeResults(trials) }, trials);
