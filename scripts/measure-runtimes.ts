import { scriptedSession, scriptedTurn } from "./local-runtime.ts";
import { sessionPlan, runtimePlan, runtimeResults, type RuntimeRow } from "./runtime-metrics.ts";
import { limitMs, twoOwners } from "./two-owners.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The isolated clients require macOS");
const started = new Date().toISOString();
const trials: RuntimeRow[] = [];
const sessions = process.argv.includes("--sessions");
const experiment = sessions ? "runtime-sessions" : "runtimes";
for (const item of sessions ? sessionPlan : runtimePlan) {
  const start = performance.now();
  const row: RuntimeRow = { ...item, outcome: null, wallMs: 0, openclaw: 0, hermes: 0, requests: 0, waits: 0 };
  const profiles = new Map<string, ReturnType<typeof scriptedSession>>();
  if (sessions) row.historyChecks = 0;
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
        if (item.route !== "resumed") return scriptedTurn(runtime, question, choice, signal, () => row.requests++);
        const previous = profiles.get(name);
        const profile = previous ?? scriptedSession(runtime);
        profiles.set(name, profile);
        const reply = await profile.turn(question, choice, signal, () => row.requests++);
        if (previous) row.historyChecks!++;
        return reply;
      });
  } catch {
    // CLI failures can carry environment, session details or raw output.
    console.error("Runtime attempt failed", item);
  } finally {
    for (const profile of profiles.values()) profile.close();
  }
  row.wallMs = Math.ceil(performance.now() - start);
  trials.push(row);
}
writeTrials(experiment, { started, experiment, model: null, node: process.version,
  scope: "Signed synthetic local clients, scripted completions, one simulated unit per sandbox execution.",
  deadlineMs: limitMs, ...runtimeResults(trials, sessions) }, trials);
