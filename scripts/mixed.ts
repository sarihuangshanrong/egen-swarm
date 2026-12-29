import assert from "node:assert/strict";
import type { JevRate } from "./jev-pricing.ts";
import { InnerWorld, type Classifier, type Decision, type PiEngine, type Receipt } from "../src/inner-world.ts";
import { finding, parseCheckPacket } from "../src/check-evidence.ts";
import { AgentMemory } from "../src/memory.ts";
import { Sandbox } from "../src/sandbox.ts";
import { Space } from "../src/space.ts";
import { accuracy, modelPriceMatches, sum, type Judgment, type usage } from "./metrics.ts";

export const attentionDeadlineMs = 15_000;

// The assessor only sees the text. Keep the answer key independent of the matching rule.
const catalog = [
  ["A1", "wait", "Offline launch", "Atlas 8", "ARM", "Atlas 8", "ARM", "Atlas 7", "x86"],
  ["A2", "wake", "Offline launch", "Atlas 8", "ARM", "Atlas 8", "x86", "Atlas 7", "ARM"],
  ["B1", "wake", "Restore", "Cedar 5", "full snapshot", "Cedar 4", "full snapshot", "Cedar 5", "partial snapshot"],
  ["B2", "wait", "Restore", "Cedar 5", "full snapshot", "Cedar 4", "partial snapshot", "Cedar 5", "full snapshot"],
  ["C1", "wake", "Keyboard navigation", "Flora 3", "French", "Flora 3", "English", "Flora 2", "French"],
  ["C2", "wait", "Keyboard navigation", "Flora 3", "French", "Flora 3", "French", "Flora 2", "English"],
  ["D1", "wait", "Export", "Harbor 7", "PDF", "Harbor 6", "CSV", "Harbor 7", "PDF"],
  ["D2", "wake", "Export", "Harbor 7", "PDF", "Harbor 6", "PDF", "Harbor 7", "CSV"],
] as const;

export const cases = catalog.map(([caseId, expected, operation, revision, target, a, x, b, y]) => ({
  caseId, expected,
  excerpt: "Required check (operation / revision / target): " + [operation, revision, target].join(" / ")
    + "\nPassed: " + [operation, a, x].join(" / ") + "\nPassed: " + [operation, b, y].join(" / "),
}));

const controls = ["wake-all", "fields", "rules"] as const;
const routes = [...controls, "magpie", "jev"] as const;
type Mode = typeof routes[number];
export type AttentionPlan = "controls" | "pi" | "paired";
export function plan(kind: AttentionPlan) {
  return cases.flatMap((item, i) => {
    const modes: Mode[] = kind === "paired" ? [...routes] : kind === "pi" ? [...controls, "magpie"] : [...controls];
    return (i % 2 ? modes.reverse() : modes).map(mode => ({ ...item, mode }));
  });
}

export function controlDecision(excerpt: string, mode: typeof controls[number]): Decision {
  if (mode === "wake-all") return "wake";
  const packet = parseCheckPacket(excerpt, "inline");
  if (!packet) return "uncertain";
  const { required, records } = packet;
  if (mode === "rules") return finding(required, records) ? "wait" : "wake";
  // Intentionally unsound control. Independent field matches can span different receipts.
  return (["operation", "revision", "target"] as const).every(k => records.some(r => r[k] === required[k]))
    ? "wait" : "wake";
}

export async function mixed(live?: { pi: PiEngine; jev?: Classifier }) {
  const rows = [];
  for (const { caseId, mode, expected, excerpt } of plan(live?.jev ? "paired" : live ? "pi" : "controls")) {
    const receipts: Receipt[] = [];
    const memory = new AgentMemory(":memory:", { owner: "Ada", agent: "Ren", space: "release", membership: "m1" });
    try {
      const { member } = new Space("Ada", new Sandbox()).join("Ren", {
        actions: [], runs: 0, modelCalls: live?.jev ? 2 : 1, backends: live?.jev ? ["remote", "jev"] : ["remote"],
      });
      const inner = new InnerWorld(memory, {
        pi: live?.pi, jev: mode === "jev" ? live?.jev : undefined, timeoutMs: attentionDeadlineMs,
      });
      const start = performance.now();
      const actual: Decision = mode !== "magpie" && mode !== "jev" ? controlDecision(excerpt, mode)
        : await inner.assess({ topic: "check", excerpt, shareable: true }, member.permit(), receipts);
      const wallMs = Math.ceil(performance.now() - start);
      rows.push({ caseId, mode, expected, actual, wallMs, receipts });
      if (receipts.some(r => !r.completed)
        || (mode === "jev" && receipts[0]?.backend !== "jev")
        || (mode === "magpie" && receipts[0]?.backend !== "remote")) break;
    } finally { memory.close(); }
  }
  return rows;
}

export interface AttentionRow extends Judgment, ReturnType<typeof usage> {
  caseId: string;
  mode: Mode;
  wallMs: number;
}

type DecisionAttempt = Pick<AttentionRow, "mode" | "actual" | "incomplete" | "piCalls" | "jevCalls" | "jevFailureStatuses">;

// The live loop stops when its provider never starts or fails to finish.
// A completed "uncertain" answer can still precede the next case.
export function answered(row: DecisionAttempt) {
  if (row.incomplete !== 0 || row.jevFailureStatuses !== undefined) return false;
  if (row.mode === "jev") return row.jevCalls === 1 && (row.piCalls === 0 || row.piCalls === 1);
  return row.jevCalls === 0 && row.piCalls === (row.mode === "magpie" ? 1 : 0);
}

export function verifyDecisionStop(row: DecisionAttempt, last: boolean) {
  if (answered(row)) return;
  assert.ok(last && row.actual === "uncertain", "Unanswered decision must end the trial");
  assert.ok(row.mode === "jev" || row.mode === "magpie");
  assert.ok(row.piCalls === 0 || row.piCalls === 1);
  assert.ok(row.jevCalls === 0 || (row.mode === "jev" && row.jevCalls === 1));
  if (row.mode === "jev" && (!row.jevCalls || row.jevFailureStatuses !== undefined)) {
    assert.equal(row.piCalls, 0, "Failed classification cannot trigger escalation");
  }
  assert.equal(row.incomplete, row.piCalls + row.jevCalls ? 1 : 0);
}

// Recompute deterministic decisions from the public input, independently
// of the answer key. A stopped run may contain only a prefix of the plan.
export function verifyAttentionRows(rows: AttentionRow[], kind: AttentionPlan) {
  const planned = plan(kind);
  assert.ok(rows.length > 0 && rows.length <= planned.length);
  for (const [i, r] of rows.entries()) {
    const { caseId, mode, expected, excerpt } = planned[i]!;
    assert.deepEqual([r.caseId, r.mode, r.expected], [caseId, mode, expected]);
    assert.ok(["wake", "wait", "uncertain"].includes(r.actual));
    assert.ok(Number.isSafeInteger(r.wallMs) && r.wallMs >= 0);
    verifyDecisionStop(r, i === rows.length - 1);
    if (mode === "magpie" || mode === "jev") continue;
    assert.deepEqual([r.piCalls, r.jevCalls, r.incomplete, r.estimatedModelUsd], [0, 0, 0, 0]);
    assert.equal(r.actual, controlDecision(excerpt, mode), "Control decision mismatch for " + mode + "/" + caseId);
  }
}

export function attentionSummary(trials: AttentionRow[]) {
  return Object.fromEntries(routes.flatMap(mode => {
    const group = trials.filter(row => row.mode === mode);
    if (!group.length) return [];
    const times = group.map(row => row.wallMs).sort((a, b) => a - b);
    const scored = group.map(row => row.wallMs <= attentionDeadlineMs ? row : { ...row, actual: "uncertain" as const });
    return [[mode, {
      ...accuracy(scored), late: times.filter(ms => ms > attentionDeadlineMs).length,
      meanMs: Math.round(sum(times)! / times.length), p95Ms: times[Math.ceil(times.length * 0.95) - 1],
      piCalls: sum(group.map(r => r.piCalls)), jevCalls: sum(group.map(r => r.jevCalls)),
      incomplete: sum(group.map(r => r.incomplete)), estimatedModelUsd: sum(group.map(r => r.estimatedModelUsd)),
    }]];
  }));
}

export function completeAttention(rows: AttentionRow[], kind: AttentionPlan) {
  const expected = plan(kind);
  return rows.length === expected.length && rows.every((r, i) => {
    const target = expected[i]!;
    return target.mode === r.mode && target.caseId === r.caseId && target.expected === r.expected && answered(r);
  });
}

// Response coverage, cost attribution and decision quality are separate questions.
function priceFor(rows: AttentionRow[], kind: AttentionPlan, jevUsd?: JevRate | null) {
  const complete = completeAttention(rows, kind);
  return function price(mode: "magpie" | "jev" | "rules") {
    const group = rows.filter(r => r.mode === mode);
    const known = complete && group.every(r => modelPriceMatches(r, jevUsd));
    const cost = known ? sum(group.map(r => r.estimatedModelUsd)) : null;
    const correct = group.filter(r => r.actual === r.expected && r.wallMs <= attentionDeadlineMs).length;
    return { priced: cost !== null, usdPerCorrect: cost !== null && correct ? cost / correct : null };
  };
}

export function directPrices(rows: AttentionRow[]) {
  const price = priceFor(rows, "pi");
  const rules = price("rules"), magpie = price("magpie");
  return { priced: rules.priced && magpie.priced, rules, magpie };
}

export function attentionPrices(rows: AttentionRow[], jevUsd?: JevRate | null) {
  const price = priceFor(rows, "paired", jevUsd);
  const rules = price("rules"), magpie = price("magpie"), jev = price("jev");
  return { priced: rules.priced && magpie.priced && jev.priced, rules, magpie, jev };
}
