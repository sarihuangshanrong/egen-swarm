import { mkdirSync, writeFileSync } from "node:fs";
import { zcodeCompletion, zcodeModel } from "../src/magpie.ts";
import { syntheticTurn } from "./local-runtime.ts";
import { deskUsage } from "./desk-usage.ts";
import { clientsAvailable } from "./desk-mlx.ts";
import { checkBrowser } from "./desk-browser.ts";
import { runtimes } from "./owner-choices.ts";
import { authorRelease, writingDeadline, writingSummary, type WritingTrial } from "./writing.ts";

const [mode, direction, ...extra] = process.argv.slice(2);
if (!["--control", "--live"].includes(mode ?? "") || (direction !== undefined && direction !== "--reverse") || extra.length) {
  throw new Error("Choose --control or --live, optionally followed by --reverse");
}
if (!clientsAvailable()) throw new Error("Both clients are required");
const live = mode === "--live";
const started = new Date().toISOString();
const usage = deskUsage();
const answers = [
  "draft|v1|run/41|断网也能启动。|Launch the app offline.",
  "challenge|v1|run/42|新用户首次离线启动失败，建议写明前提。|A new installation failed offline. State the prerequisite.",
  "revise|v2|run/42,run/43|先联网设置，再离线使用。|Set up online first, then use the app offline.",
  "support|v2|run/42,run/43|说明已经包含首次联网的条件。|The revision now mentions the initial connection.",
];
let simulated = 0;
const run = await authorRelease(direction ? "Jules" : "Mira", checkBrowser, (member, question, signal) =>
  syntheticTurn(runtimes[member], question, signal, async (prompt, active) => {
    if (!live) return answers[simulated++]!;
    return zcodeCompletion(prompt, active, undefined, undefined, usage, "none");
  }));
if (live) await usage.refresh();
const { attempts, matched, usd } = usage.state();
const trial: WritingTrial = { ...run, ...(live ? { attempts, matched, usd }
  : { attempts: simulated, matched: simulated, usd: simulated ? simulated * 0.001 : null }) };
const trials = [trial];
const packet = { started, ...(live ? { reasoning: "none" } : {}), format: "bounded-lines-v2", experiment: "writing", inference: live ? "live" : "simulated",
  model: live ? zcodeModel : "scripted", deadlineMs: writingDeadline, trials, summary: writingSummary(trials) };
const path = ".local/writing-" + started.replaceAll(":", "-") + ".json";
mkdirSync(".local", { recursive: true });
writeFileSync(path, JSON.stringify(packet, null, 2) + "\n", { flag: "wx", mode: 0o600 });
console.log(path, trial.status, packet.summary);
if (!["contested", "peer-supported"].includes(trial.status) || trial.usd === null) process.exitCode = 1;
