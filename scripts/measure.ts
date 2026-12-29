import { priceSource, typesafe, validRate, type JevRate } from "./jev-pricing.ts";
import { jevConfig } from "../src/jev-config.ts";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { compareHistory, runHistory } from "./history-comparison.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { decisionFindings, deliverDecision } from "./decision-findings.ts";
import { simulate, type SimulationReport } from "../src/simulation.ts";
import { evidencePolicy, jevClassifier, type Receipt } from "../src/inner-world.ts";
import { routes } from "../src/magpie-routes.ts";
import { defaultCompletionLimit, inspectRoute, MagpieError, magpieEngine } from "../src/magpie.ts";
import { compareRelease, modelPriceMatches, reconcilePrices, summarize, usage } from "./metrics.ts";
import { attentionDeadlineMs, attentionPrices, attentionSummary, completeAttention, directPrices, mixed } from "./mixed.ts";
import { outcome, verifiedRelease, releaseDeadlineMs } from "./release-attention.ts";
import { ownerExperiments, owners } from "./two-owners.ts";
import { transfer } from "./transfer.ts";
import { reviewTransfer, transferDeadline } from "./transfer-metrics.ts";

const option = process.argv[2];
const ownerMode = option?.startsWith("--") ? ownerExperiments.get(option.slice(2)) : undefined;
const localOwners = ownerMode !== undefined;
const flags = process.argv.slice(3);
const offline = option === "--mixed-rules" || localOwners;
// Maximum attempts including Pi escalation. A plan grants no permission to spend.
const limits = new Map([
  ["--baseline", { pi: 24, jev: 0 }], ["--growth", { pi: 24, jev: 0 }],
  ["--paired", { pi: 48, jev: 24 }], ["--history", { pi: 48, jev: 24 }],
  ["--mixed-pi", { pi: 8, jev: 0 }], ["--mixed", { pi: 16, jev: 8 }],
]);
const maximumRequests = limits.get(option ?? "");
if (!option || (offline && flags.length) || (!offline && !maximumRequests)
  || new Set(flags.map(flag => flag.split("=")[0])).size !== flags.length) {
  console.error("Choose one offline or live experiment. Append --plan for discovery only and --zcode for ZCode.");
  process.exit(1);
}
const requestLimits: { jev?: number; pi?: number } = {};
const zcodeTransfer = option === "--growth" && flags.includes("--zcode");
const calibrated = ["--baseline", "--paired", "--mixed", "--mixed-pi"].includes(option)
  && flags.includes("--zcode") && flags.includes("--max-output=1024") && flags.includes("--effort=none");
for (const flag of flags) {
  if ((zcodeTransfer || calibrated) && ["--max-output=1024", "--effort=low", "--effort=none"].includes(flag)) continue;
  if (flag === "--jev-pricing=typesafe" && maximumRequests?.jev) continue;
  if (flag === "--plan" || flag === "--zcode") continue;
  const match = /^--max-(jev|pi)=(0|[1-9][0-9]*)$/.exec(flag);
  if (!match || !Number.isSafeInteger(Number(match[2]))) {
    console.error("Choose --plan, --zcode, --jev-pricing=typesafe, --max-jev=N or --max-pi=N. ZCode release and mixed trials accept --max-output=1024 and --effort=none together. Growth also allows low effort.");
    process.exit(1);
  }
  requestLimits[match[1] === "jev" ? "jev" : "pi"] = Number(match[2]);
}
const shortfall: typeof requestLimits = {};
for (const backend of ["jev", "pi"] as const) {
  const available = requestLimits[backend];
  if (maximumRequests && available !== undefined && available < maximumRequests[backend]) {
    shortfall[backend] = maximumRequests[backend] - available;
  }
}
const fits = !Object.keys(shortfall).length;
const maxOutputTokens = flags.includes("--max-output=1024") ? 1024 : defaultCompletionLimit;
const reasoningEffort = flags.includes("--effort=low") ? "low" : flags.includes("--effort=none") ? "none" : undefined;
const budget = { ...(Object.keys(requestLimits).length && { requestLimits, shortfall }),
  ...((option === "--growth" || calibrated) && { maxOutputTokens, reasoningEffort }) };
if (!fits && !flags.includes("--plan")) {
  console.error(JSON.stringify({ experiment: option.slice(2), maximumRequests, ...budget,
    inference: "none", error: "Insufficient request allowance for the full comparison" }));
  process.exit(1);
}
const provider = flags.includes("--zcode") ? "zcode" : "zhipu";
const engine = () => magpieEngine(undefined, undefined, provider, maxOutputTokens, reasoningEffort);
const usesJev = Boolean(maximumRequests?.jev);
const { key: jevKey, rate } = usesJev ? jevConfig() : { key: undefined, rate: undefined };
const byInput = flags.includes("--jev-pricing=typesafe");
if (byInput && rate) throw new Error("Choose TypeSafe input pricing or JEV_USD_PER_REQUEST, never both");
const jevUsd: JevRate | undefined = byInput ? typesafe : rate ? Number(rate) : undefined;
const tariff = byInput ? { jevPricing: typesafe, jevPriceSource: priceSource } : { jevUsdPerRequest: jevUsd ?? null };
if (flags.includes("--plan")) {
  const route = await inspectRoute(provider).catch((error: unknown) => {
    if (!(error instanceof MagpieError)) throw error;
    console.error(error.message);
    return undefined;
  });
  const priced = validRate(jevUsd);
  const listed = route ? Boolean(route.id) : null;
  console.log(JSON.stringify({ experiment: option.slice(2), provider, model: routes[provider].model,
    listed, maximumRequests, ...budget, jev: usesJev ? { keyConfigured: Boolean(jevKey), positiveRateConfigured: priced, ...(byInput && tariff) } : null,
    inference: "none", upstreamAccess: "untested", pricing: "unverified" }));
  process.exit(fits && listed && (!usesJev || (jevKey && priced)) ? 0 : 1);
}
if (usesJev && !jevKey) {
  console.error("No TYPESAFE_API_KEY. No paired trial or savings claim can be made.");
  process.exit(1);
}
if (jevUsd !== undefined && !validRate(jevUsd)) throw new Error("Invalid Jev request rate");

if (option === "--history" && !jevUsd) throw new Error("History comparison requires JEV_USD_PER_REQUEST or --jev-pricing=typesafe");

if (provider === "zcode" && usesJev && !jevUsd) throw new Error("ZCode comparison requires JEV_USD_PER_REQUEST or --jev-pricing=typesafe");

function reconcile(attempts: Receipt[]) {
  return reconcilePrices(attempts, provider, timeout => {
    const binary = process.env.MAGPIE_CLI ?? (process.platform === "darwin"
      ? "/Applications/magpie.app/Contents/MacOS/magpie" : "magpie");
    const filter = provider === "zcode" ? ["--provider", provider] : ["--model", routes[provider].served];
    return execFileSync(binary, ["usage", "--csv", ...filter, "--last", "30m"],
      { encoding: "utf8", timeout, killSignal: "SIGKILL", maxBuffer: 4 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"],
        env: { PATH: process.env.PATH, HOME: process.env.HOME, SYSTEMROOT: process.env.SYSTEMROOT } });
  });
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
          result = await simulate({ scenario, mode, provider, maxOutputTokens, reasoningEffort, jevKey, receipts, order, attention });
        } catch (error) {
          if (!(error instanceof MagpieError)) throw error;
          console.error(error.message);
          // Keep earlier trials and actual attempts if the gateway disappears mid-matrix.
          rows.push({ caseId, mode, verified: false, wallMs: Math.ceil(performance.now() - start),
            executions: 0, receipts, attention, interrupted: true });
          break matrix;
        }
        const wallMs = Math.ceil(performance.now() - start);
        const interrupted = !!result.incompleteCalls || (mode === "jev" && !result.jevCalls)
          || (mode === "magpie" && !result.piCalls);
        const verified = !interrupted && verifiedRelease(outcome(result), scenario === "reminders", wallMs);
        rows.push({ caseId, mode, verified, wallMs, executions: result.executions, receipts, attention,
          ...(interrupted && { interrupted: true }) });
        if (interrupted) break matrix;
      }
    }
  }
  const { prices, meter } = await reconcile(rows.flatMap(r => r.receipts));
  const trials = rows.map(({ receipts, ...row }) => ({ ...row, ...usage(receipts, prices, jevUsd) }));
  const group = (mode: string) => trials.filter(r => r.mode === mode);
  return {
    meter, deadlineMs, ...tariff, rules: summarize(group("rules")),
    magpie: summarize(group("magpie")), hybrid: group("jev").length ? summarize(group("jev")) : null,
    comparison: compareRelease(group("rules"), group("magpie"), group("jev"), jevUsd), trials,
  };
}

async function growth() {
  const rows = await transfer(await engine());
  const { prices, meter } = await reconcile(rows.flatMap(r => r.receipts));
  const trials = rows.map(({ receipts, ...row }) => ({ ...row, ...usage(receipts, prices) }));
  const interrupted = trials.some(row => row.incomplete || !row.piCalls);
  return { meter, deadlineMs: transferDeadline, interrupted,
    ...reviewTransfer(trials, interrupted ? "interrupted" : "full"), trials };
}

async function attention() {
  const kind = offline ? "controls" : option === "--mixed-pi" ? "pi" : "paired";
  const rows = await mixed(offline ? undefined : {
    pi: await engine(), ...(kind === "paired" && { jev: jevClassifier(jevKey!) }),
  });
  const { prices, meter } = await reconcile(rows.flatMap(r => r.receipts));
  const trials = rows.map(({ receipts, ...row }) => ({ ...row, ...usage(receipts, prices, jevUsd) }));
  return {
    ...(!offline && { meter }), deadlineMs: attentionDeadlineMs, ...tariff,
    complete: completeAttention(trials, kind),
    prices: offline ? undefined : kind === "pi" ? directPrices(trials) : attentionPrices(trials, jevUsd),
    findings: decisionFindings(trials, trials.map(row => deliverDecision(row)), kind, jevUsd),
    summary: attentionSummary(trials), trials,
  };
}

async function history() {
  const rows = await runHistory(await engine(), jevClassifier(jevKey!));
  const { prices, meter } = await reconcile(rows.flatMap(r => r.receipts));
  const trials = rows.map(({ receipts, ...row }) => ({ ...row, ...usage(receipts, prices, jevUsd) }));
  return { meter, deadlineMs: attentionDeadlineMs, lookupDeadlineMs: findingDeadlineMs, ...tariff,
    ...compareHistory(trials, jevUsd), trials };
}

const result = localOwners ? await owners(ownerMode)
  : option === "--history" ? await history()
  : option === "--growth" ? await growth()
  : offline || option === "--mixed" || option === "--mixed-pi" ? await attention() : await delivery();
const simulated = process.env.EGEN_SIMULATED_INFERENCE === "1";
const report = { started, ...budget,
  ...(["--baseline", "--paired", "--mixed", "--mixed-pi"].includes(option) && { evidencePolicy }), experiment: option.slice(2), inference: offline ? "none" : simulated ? "simulated" : "live",
  model: offline ? null : routes[provider].model,
  scope: localOwners ? "Synthetic release trials on macOS. Local clients, simulated runs and no model calls."
    : offline ? "Synthetic attention controls and local archive readings. No inference."
    : simulated ? "Simulated inference and usage estimates. No live comparison."
    : "Synthetic tasks with live inference. Model estimates only. No invoice, labor or infrastructure costs.", ...result };
mkdirSync(".local", { recursive: true });
const path = ".local/" + report.experiment + "-" + started.replaceAll(":", "-") + ".json";
writeFileSync(path, JSON.stringify(report, null, 2) + "\n", { flag: "wx" });
const { trials, ...summary } = report;
console.log(summary, path);
if (!offline && trials.some(row => "piCalls" in row && !modelPriceMatches(row, jevUsd))) {
  console.error("Missing or inconsistent estimates. The report retains the attempted decisions.");
  process.exitCode = 1;
}
if (("complete" in report && !report.complete)
  || trials.some(r => ("incomplete" in r && r.incomplete) || ("interrupted" in r && r.interrupted))
  || ("comparison" in report && (option === "--paired" || option === "--history") && report.comparison.reasons.length)) process.exitCode = 1;
