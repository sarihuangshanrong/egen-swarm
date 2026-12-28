import { classifierCost, typesafe, validRate, type JevRate } from "./jev-pricing.ts";
import { matchesRoute, type MagpieProvider } from "../src/magpie-routes.ts";
import { setTimeout as delay } from "node:timers/promises";
import { parse } from "csv-parse/sync";
import type { Decision, Receipt } from "../src/inner-world.ts";
import type { GapCounts } from "../src/peer.ts";

// A missing meter reading is never evidence of free inference.
export function sum(values: (number | undefined | null)[]) {
  let total = 0;
  for (const value of values) {
    if (value == null || !Number.isFinite(value) || value < 0) return null;
    total += value;
  }
  return Number(total.toPrecision(12));
}

function chargeSnapshot(csv: string, attempts: Receipt[], provider: MagpieProvider) {
  let conflict = false;
  const result = new Map<Receipt, number>();
  const ids = new Map<string, Receipt | null>();
  for (const receipt of attempts) {
    if (receipt.backend !== "remote") continue;
    if (!receipt.responseId) { conflict = true; continue; }
    const id = receipt.responseId;
    if (ids.has(id)) { conflict = true; ids.set(id, null); }
    else ids.set(id, receipt);
  }
  let invalidHeader = false;
  const rows: Record<string, string>[] = parse(csv, { bom: true, skip_empty_lines: true,
    columns(header: string[]) {
      const fields = ["response_id", "provider", "requested_model", "served_model", "status", "swapped", "cost_usd"];
      if (fields.some(key => header.filter(name => name === key).length !== 1)) invalidHeader = true;
      return header;
    },
  });
  if (invalidHeader) return { prices: result, conflict: true };
  const seen = new Set<string>();
  for (const row of rows) {
    const id = row.response_id;
    const receipt = id && ids.get(id);
    if (!receipt) continue;
    if (seen.has(id)) {
      conflict = true;
      result.delete(receipt);
      continue;
    }
    seen.add(id);
    const usd = Number(row.cost_usd);
    if (matchesRoute(row, provider) && usd > 0 && Number.isFinite(usd)) result.set(receipt, usd);
    else conflict = true;
  }
  return { prices: result, conflict };
}

export function charges(csv: string, attempts: Receipt[], provider: MagpieProvider = "zhipu") {
  return chargeSnapshot(csv, attempts, provider).prices;
}

// A usage export can lag a completed response. Never combine disjoint
// exports or ask a model to repeat a decision for a missing price.
export async function reconcilePrices(attempts: Receipt[], provider: MagpieProvider,
  read: (timeoutMs: number) => string, now = () => performance.now(), pause: (ms: number) => Promise<void> = delay) {
  const remote = attempts.filter(r => r.backend === "remote");
  const started = now(), deadline = started + 10_000;
  let reads = 0, prices = new Map<Receipt, number>();
  const known = new Map<Receipt, number>();
  if (remote.some(r => r.responseId)) {
    for (const wait of [0, 250, 750]) {
      if (now() + wait >= deadline) break;
      if (wait) await pause(wait);
      const remaining = Math.floor(deadline - now());
      if (remaining <= 0) break;
      reads++;
      let snapshot;
      try {
        snapshot = chargeSnapshot(read(remaining), remote, provider);
      } catch { break; }
      if (now() >= deadline) break;
      prices = snapshot.prices;
      for (const [request, price] of prices) {
        if (known.has(request) && known.get(request) !== price) {
          prices.delete(request);
          snapshot.conflict = true;
        } else known.set(request, price);
      }
      if (snapshot.conflict || prices.size === remote.length) break;
    }
  }
  return { prices, meter: { attempts: remote.length, matched: prices.size, reads, elapsedMs: Math.ceil(now() - started) } };
}

export function usage(attempts: Receipt[], prices: Map<Receipt, number>, jevUsd?: JevRate) {
  const pi = attempts.filter(r => r.backend === "remote");
  const jev = attempts.filter(r => r.backend === "jev");
  const piEstimatesUsd = pi.map(r => prices.get(r) ?? null);
  const jevInputs = jev.length && jevUsd === typesafe ? jev.map(r => r.jevInput ?? null) : undefined;
  const cost = jev.every(r => r.completed) ? classifierCost(jev.length, jevUsd, jevInputs) : null;
  const incomplete = attempts.filter(r => !r.completed).length;
  const jevFailureStatuses = jev.filter(r => !r.completed).map(({ httpStatus }) =>
    httpStatus && Number.isInteger(httpStatus) && httpStatus >= 100 && httpStatus <= 599 ? httpStatus : null);
  return {
    ...(jevInputs && { jevInputs }),
    ...(jevFailureStatuses.length && { jevFailureStatuses }),
    ...(pi.length && { piEstimatesUsd }),
    piCalls: pi.length, jevCalls: jev.length, incomplete,
    piTokens: sum(pi.map(r => r.tokens)), jevTokens: sum(jev.map(r => r.tokens)),
    // A truncated stream can still be billed. A failed classifier has no confirmed tariff.
    estimatedModelUsd: pi.length + jev.length !== attempts.length ? null
      : sum([...piEstimatesUsd, cost]),
  };
}

export interface Delivery extends ReturnType<typeof usage> {
  caseId: string;
  verified: boolean;
  wallMs: number;
  executions: number;
  // Absent on the first baseline. A successful release cannot reconstruct it.
  attention?: GapCounts;
}

export function summarize(rows: Delivery[]) {
  const verified = rows.filter(r => r.verified).length;
  const total = rows.length ? sum(rows.map(r => r.estimatedModelUsd)) : null;
  const times = rows.map(r => r.wallMs).sort((a, b) => a - b);
  return {
    attempted: rows.length, verified, failed: rows.length - verified,
    piCalls: sum(rows.map(r => r.piCalls)), jevCalls: sum(rows.map(r => r.jevCalls)),
    piTokens: sum(rows.map(r => r.piTokens)), jevTokens: sum(rows.map(r => r.jevTokens)),
    incomplete: sum(rows.map(r => r.incomplete)), estimatedModelUsd: total,
    usdPerVerified: total !== null && verified ? total / verified : null,
    ...(rows.some(r => r.attention) ? {
      msPerVerified: verified ? times.reduce((a, b) => a + b, 0) / verified : null,
      attention: {
        assessed: sum(rows.map(r => r.attention?.assessed)),
        missed: sum(rows.map(r => r.attention?.missed)),
        uncertain: sum(rows.map(r => r.attention?.uncertain)),
      },
    } : {}),
    meanMs: rows.length ? Math.round(times.reduce((a, b) => a + b, 0) / rows.length) : null,
    p95Ms: times[Math.ceil(times.length * 0.95) - 1] ?? null,
  };
}

export function compare(pi: Delivery[], hybrid: Delivery[], jevUsd?: JevRate | null) {
  if (!hybrid.length) return { estimatedModelSavingsPct: null, reasons: ["Jev was not measured"] };
  const baseline = summarize(pi);
  const candidate = summarize(hybrid);
  const matched = new Map(hybrid.map(r => [r.caseId, r]));
  const reasons: string[] = [];
  if (!pi.length || pi.length !== hybrid.length || matched.size !== pi.length
    || new Set(pi.map(r => r.caseId)).size !== pi.length || pi.some(r => !matched.has(r.caseId))) {
    reasons.push("Missing or unmatched cases");
  }
  if (pi.some(r => r.piCalls < 1 || r.jevCalls) || hybrid.some(r => !r.jevCalls)) reasons.push("Route not exercised");
  if ([...pi, ...hybrid].some(r => r.estimatedModelUsd === 0)) reasons.push("Unpriced live request");
  if (!validRate(jevUsd)) {
    reasons.push("Missing positive Jev tariff");
  } else if ([...pi, ...hybrid].some(r => !modelPriceMatches(r, jevUsd))) {
    reasons.push("Missing or inconsistent per-call estimates");
  }
  if (pi.some(r => r.verified && !matched.get(r.caseId)?.verified)) reasons.push("Lost verified delivery");
  if ([...pi, ...hybrid].some(r => r.incomplete || r.executions > 2)) reasons.push("Incomplete calls or duplicate work");
  const a = baseline.usdPerVerified;
  const b = candidate.usdPerVerified;
  if (!a || b === null) reasons.push("Incomplete costs, zero baseline or no verified delivery");
  return {
    estimatedModelSavingsPct: reasons.length || !a || b === null ? null : 100 * (a - b) / a,
    reasons,
  };
}

const releaseCases = ["single", "open", "reminders"].flatMap(s => [s + "-forward", s + "-reverse"]);
const complete = (rows: Delivery[]) => rows.length === releaseCases.length
  && releaseCases.every(id => rows.some(row => row.caseId === id));

// Hypothetical one-for-one replacement of every Pi call, with no fallback.
// These are limits on a candidate flat rate, never measured Jev costs.
export function replacementLimits(pi: Delivery[]) {
  if (!complete(pi) || pi.some(r => !r.verified || r.executions !== 2 || r.wallMs > 30_000
    || r.incomplete || r.jevCalls || !Number.isSafeInteger(r.piCalls) || r.piCalls < 1
    || !r.estimatedModelUsd || r.estimatedModelUsd < 0)) return null;
  const { estimatedModelUsd, piCalls } = summarize(pi);
  if (!estimatedModelUsd || !piCalls) return null;
  const limits = pi.map(r => r.estimatedModelUsd! / r.piCalls);
  return { pooled: estimatedModelUsd / piCalls, lowest: Math.min(...limits), highest: Math.max(...limits) };
}

// Matching prefixes after an interruption are not a complete release experiment.
export function releaseGaps(rules: Delivery[], pi: Delivery[], hybrid: Delivery[]) {
  const reasons: string[] = [];
  if (![rules, pi, hybrid].every(complete)) reasons.push("Incomplete release matrix");
  if (rules.some(r => r.piCalls || r.jevCalls || r.incomplete || r.estimatedModelUsd !== 0)) {
    reasons.push("Invalid rules control");
  }
  if ([...rules, ...pi, ...hybrid].some(r => typeof r.verified !== "boolean"
    || !Number.isSafeInteger(r.wallMs) || r.wallMs < 0 || (r.verified && (r.wallMs > 30_000 || r.executions !== 2)))) {
    reasons.push("Invalid verified delivery");
  }
  // One final decision per open gap. The live fixture disables retries and
  // allows at most one Pi escalation for each first-pass Jev call.
  const valid = (r: Delivery, calls: number | "rules") => {
    if (!r.attention || typeof r.caseId !== "string") return false;
    const { assessed, missed, uncertain } = r.attention;
    return [assessed, missed, uncertain].every(n => Number.isSafeInteger(n) && n >= 0)
      && (assessed === 4 || (assessed === 2 && !r.caseId.startsWith("open-")))
      && uncertain <= missed && missed <= assessed && (!r.verified || missed < assessed)
      && (calls === "rules" ? missed === 0 && assessed === (r.caseId.startsWith("open-") ? 4 : 2) : calls === assessed);
  };
  if (rules.some(r => !valid(r, "rules")) || pi.some(r => !Number.isSafeInteger(r.piCalls) || !valid(r, r.piCalls))
    || hybrid.some(r => !valid(r, r.jevCalls) || r.piCalls > r.jevCalls)
    || pi.some(r => r.attention?.assessed !== hybrid.find(h => h.caseId === r.caseId)?.attention?.assessed)) {
    reasons.push("Missing or mismatched attention coverage");
  }
  return reasons;
}

// Check one redacted estimate per Pi request, including each escalation.
// A positive difference over the Jev tariff can still hide missing charges.
export function modelPriceMatches(row: Pick<Delivery, "piCalls" | "piEstimatesUsd" | "jevCalls" | "jevInputs" | "estimatedModelUsd">,
  jevUsd?: JevRate | null) {
  const { piCalls, jevCalls, estimatedModelUsd, piEstimatesUsd = [] } = row;
  if (!Number.isSafeInteger(jevCalls) || jevCalls < 0 || !Number.isSafeInteger(piCalls)
    || !Array.isArray(piEstimatesUsd) || piEstimatesUsd.length !== piCalls
    || piEstimatesUsd.some(n => n === null || !Number.isFinite(n) || n <= 0)
    || estimatedModelUsd === null || !Number.isFinite(estimatedModelUsd)) return false;
  return estimatedModelUsd === sum([...piEstimatesUsd, classifierCost(jevCalls, jevUsd, row.jevInputs)]);
}

export function compareRelease(rules: Delivery[], pi: Delivery[], hybrid: Delivery[], jevUsd?: JevRate | null) {
  const comparison = compare(pi, hybrid, jevUsd);
  if (!hybrid.length) return comparison;
  const reasons = [...comparison.reasons, ...releaseGaps(rules, pi, hybrid)];
  if (pi.some(r => {
    const candidate = hybrid.find(h => h.caseId === r.caseId);
    return r.attention && candidate?.attention && candidate.attention.missed > r.attention.missed;
  })) reasons.push("Additional missed wakes");
  if (rules.some(r => !modelPriceMatches(r))) reasons.push("Invalid rules estimate");
  return { reasons, estimatedModelSavingsPct: reasons.length ? null : comparison.estimatedModelSavingsPct };
}

export interface Judgment {
  expected: "wake" | "wait";
  actual: Decision;
}

export function accuracy(rows: Judgment[]) {
  return {
    cases: rows.length, correct: rows.filter(r => r.actual === r.expected).length,
    missed: rows.filter(r => r.expected === "wake" && r.actual !== "wake").length,
    unnecessary: rows.filter(r => r.expected === "wait" && r.actual === "wake").length,
    uncertain: rows.filter(r => r.actual === "uncertain").length,
  };
}
