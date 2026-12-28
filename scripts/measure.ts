import { jevConfig } from "../src/jev-config.ts";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { compareHistory, runHistory } from "./history-comparison.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { decisionFindings, deliverDecision } from "./decision-findings.ts";
import { simulate, type SimulationReport } from "../src/simulation.ts";
import { jevClassifier, type Receipt } from "../src/inner-world.ts";
import { MagpieError, magpieEngine } from "../src/magpie.ts";
import { charges, compareRelease, summarize, usage } from "./metrics.ts";
import { attentionDeadlineMs, attentionPrices, attentionSummary, completeAttention, mixed } from "./mixed.ts";
import { outcome, verifiedRelease, releaseDeadlineMs } from "./release-attention.ts";
import { ownerExperiments, owners } from "./two-owners.ts";
import { transfer } from "./transfer.ts";
import { reviewTransfer, transferDeadline } from "./transfer-metrics.ts";

const option = process.argv[2];
const ownerMode = option?.startsWith("--") ? ownerExperiments.get(option.slice(2)) : undefined;
const localOwners = ownerMode !== undefined;
if (!option || process.argv.length !== 3
  || (!localOwners && !["--baseline", "--paired", "--growth", "--mixed-rules", "--mixed", "--history"].includes(option))) {
  console.error("Choose --mixed-rules, --owners, --approvals, --proof, --membership or --parallel offline or --baseline, --paired, --mixed, --history or --growth with live models.");
  process.exit(1);
}
const usesJev = option === "--history" || option === "--paired" || option === "--mixed";
const { key: jevKey, rate } = usesJev ? jevConfig() : { key: undefined, rate: undefined };
if (usesJev && !jevKey) {
  console.error("No TYPESAFE_API_KEY. No paired trial or savings claim can be made.");
  process.exit(1);
}
const jevUsd = usesJev && rate?.trim() ? Number(rate) : undefined;
if (jevUsd !== undefined && (!Number.isFinite(jevUsd) || jevUsd <= 0)) throw new Error("Invalid Jev request rate");

if (option === "--history" && !jevUsd) throw new Error("History comparison requires JEV_USD_PER_REQUEST");

function reconcile(attempts: Receipt[]) {
  try {
    const binary = process.env.MAGPIE_CLI ?? (process.platform === "darwin"
      ? "/Applications/magpie.app/Contents/MacOS/magpie" : "magpie");
    const csv = execFileSync(binary, ["usage", "--csv", "--model", "glm-5.3-flash", "--last", "30m"],
      { encoding: "utf8", timeout: 10000, stdio: ["ignore", "pipe", "ignore"],
        env: { PATH: process.env.PATH, HOME: process.env.HOME, SYSTEMROOT: process.env.SYSTEMROOT } });
    return charges(csv, attempts);
  } catch {
    console.error("No matched Magpie usage data. Model cost is unknown.");
    return new Map<Receipt, number>();
  }
}

const started = new Date().toISOString();
const deadlineMs = releaseDeadlineMs;
async function delivery() {
  const rows = [];
  matrix: for (const scenario of ["single", "open", "reminders"] as const) {
    for (const reverse of [false, true]) {
      const routes = option === "--paired" ? (["magpie", "jev"] as const) : (["magpie"] as const);
      const modes = ["rules", ...routes] as const;
      for (const mode of reverse ? [...modes].reverse() : modes) {
        const caseId = scenario + (reverse ? "-reverse" : "-forward");
        const receipts: Receipt[] = [];
        const attention = { assessed: 0, missed: 0, uncertain: 0 };
        const order = reverse ? ["Sol", "Ren", "Jules", "Mira", "Kai"] : undefined;
        const start = performance.now();
        let result: SimulationReport;
        try {
          result = await simulate({ scenario, mode, jevKey, receipts, order, attention });
        } catch (error) {
          if (!(error instanceof MagpieError)) throw error;
          console.error(error.message);
          // Keep earlier trials and actual attempts if the gateway disappears mid-matrix.
          rows.push({ caseId, mode, verified: false, wallMs: Math.ceil(performance.now() - start),
            executions: 0, receipts, attention, interrupted: true });
          break matrix;
        }
        const wallMs = Math.ceil(performance.now() - start);
        const verified = verifiedRelease(outcome(result), scenario === "reminders", wallMs);
        rows.push({ caseId, mode, verified, wallMs, executions: result.executions, receipts, attention });
        if (mode === "jev" && !receipts.some(r => r.backend === "jev" && r.completed)) break matrix;
      }
    }
  }
  const prices = reconcile(rows.flatMap(r => r.receipts));
  const trials = rows.map(({ receipts, ...row }) => ({ ...row, ...usage(receipts, prices, jevUsd) }));
  const group = (mode: string) => trials.filter(r => r.mode === mode);
  return {
    deadlineMs, jevUsdPerRequest: jevUsd ?? null, rules: summarize(group("rules")),
    magpie: summarize(group("magpie")), hybrid: group("jev").length ? summarize(group("jev")) : null,
    comparison: compareRelease(group("rules"), group("magpie"), group("jev"), jevUsd), trials,
  };
}

async function growth() {
  const rows = await transfer();
  const prices = reconcile(rows.flatMap(r => r.receipts));
  const trials = rows.map(({ receipts, ...row }) => ({ ...row, ...usage(receipts, prices) }));
  return { deadlineMs: transferDeadline, ...reviewTransfer(trials), trials };
}

const offline = option === "--mixed-rules" || localOwners;
async function attention() {
  const rows = await mixed(offline ? undefined : {
    jev: jevClassifier(jevKey!), pi: await magpieEngine(),
  });
  const prices = offline ? new Map<Receipt, number>() : reconcile(rows.flatMap(r => r.receipts));
  const trials = rows.map(({ receipts, ...row }) => ({ ...row, ...usage(receipts, prices, jevUsd) }));
  return {
    deadlineMs: attentionDeadlineMs, jevUsdPerRequest: jevUsd ?? null,
    complete: completeAttention(trials, !offline),
    prices: offline ? undefined : attentionPrices(trials, jevUsd),
    findings: decisionFindings(trials, trials.map(row => deliverDecision(row)), !offline, jevUsd),
    summary: attentionSummary(trials), trials,
  };
}

async function history() {
  const rows = await runHistory(await magpieEngine(), jevClassifier(jevKey!));
  const prices = reconcile(rows.flatMap(r => r.receipts));
  const trials = rows.map(({ receipts, ...row }) => ({ ...row, ...usage(receipts, prices, jevUsd) }));
  return { deadlineMs: attentionDeadlineMs, lookupDeadlineMs: findingDeadlineMs, jevUsdPerRequest: jevUsd,
    ...compareHistory(trials, jevUsd), trials };
}

const result = localOwners ? await owners(ownerMode)
  : option === "--history" ? await history()
  : option === "--growth" ? await growth()
  : offline || option === "--mixed" ? await attention() : await delivery();
const report = { started, experiment: option.slice(2), inference: offline ? "none" : "live",
  model: offline ? null : "zhipu/glm-5.3-flash",
  scope: localOwners ? "Synthetic release trials on macOS. Local clients, simulated runs and no model calls."
    : offline ? "Synthetic attention controls and local archive readings. No inference."
    : "Synthetic tasks with live inference. Model estimates only. No invoice, labor or infrastructure costs.", ...result };
mkdirSync(".local", { recursive: true });
const path = ".local/" + report.experiment + "-" + started.replaceAll(":", "-") + ".json";
writeFileSync(path, JSON.stringify(report, null, 2) + "\n", { flag: "wx" });
const { trials, ...summary } = report;
console.log(summary, path);
if (("complete" in report && !report.complete)
  || trials.some(r => ("incomplete" in r && r.incomplete) || ("interrupted" in r && r.interrupted))
  || ("comparison" in report && (option === "--paired" || option === "--history") && report.comparison.reasons.length)) process.exitCode = 1;
