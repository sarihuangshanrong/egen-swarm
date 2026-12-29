import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { attentionDeadlineMs, attentionSummary, cases, completeAttention, mixed, verifyAttentionRows, type AttentionRow } from "../scripts/mixed.ts";
import { decisionFindings, deliverDecision } from "../scripts/decision-findings.ts";
import { usage, type Judgment } from "../scripts/metrics.ts";
import { offlineEngine } from "../src/simulation.ts";

function summarizeAttempts(rows: Awaited<ReturnType<typeof mixed>>): AttentionRow[] {
  return rows.map(({ receipts, ...r }) => ({ ...r, ...usage(receipts, new Map()) }));
}

test("Swapping targets changes scope without changing the vocabulary or receipt count", async () => {
  assert.equal(cases.length, 8);
  for (let i = 0; i < cases.length; i += 2) {
    const words = (index: number) => cases[index]!.excerpt.split(/\s+/).sort();
    assert.deepEqual(words(i), words(i + 1));
    assert.notEqual(cases[i]!.expected, cases[i + 1]!.expected);
  }
  const rows = summarizeAttempts(await mixed());
  assert.ok(completeAttention(rows, "controls"));
  assert.ok(!completeAttention(rows, "paired"));
  assert.ok(!completeAttention([...rows.slice(1), rows[0]!], "controls"));
  assert.ok(!completeAttention(rows.slice(1), "controls"));
  assert.ok(!completeAttention(rows.map(r => ({ ...r, expected: "wait" })), "controls"));
  const summary = attentionSummary(rows);
  assert.ok(summary["wake-all"] && summary.fields && summary.rules);
  assert.equal(summary["wake-all"].unnecessary, 4);
  assert.equal(summary.fields.missed, 4);
  assert.equal(summary.rules.correct, 8);
  assert.ok(rows.every(r => r.estimatedModelUsd === 0 && !r.piCalls && !r.jevCalls));
});

test("Late and uncertain answers stay in the denominator and unmatched prices remain unknown", () => {
  const sample = (actual: Judgment["actual"], wallMs: number): AttentionRow => ({
    mode: "magpie", caseId: "A2", expected: "wake", actual, wallMs, ...usage([{ backend: "remote" }], new Map()),
  });
  const summary = attentionSummary([sample("wake", attentionDeadlineMs), sample("wake", attentionDeadlineMs + 1),
    sample("uncertain", 1)]).magpie;
  assert.ok(summary);
  assert.deepEqual([summary.cases, summary.correct, summary.missed, summary.uncertain, summary.late], [3, 1, 2, 2, 1]);
  assert.equal(summary.estimatedModelUsd, null);
  assert.equal(summary.incomplete, 3);
});

test("Only the public excerpt reaches either provider and an escalation costs both attempts", async () => {
  const engine = offlineEngine();
  const piInputs: string[] = [];
  const classifierInputs: string[] = [];
  const rows = summarizeAttempts(await mixed({
    pi: { ...engine, location: "remote", streamFn: (...args) => {
      piInputs.push(JSON.stringify(args[1]));
      return engine.streamFn(...args);
    } },
    jev: async (text, _signal, receipt) => {
      receipt!.completed = true;
      classifierInputs.push(text);
      return classifierInputs.length % 2 ? "uncertain" : "wait";
    },
  }));
  assert.ok(completeAttention(rows, "paired"));
  assert.deepEqual(classifierInputs, cases.map(c => c.excerpt));
  assert.equal(piInputs.length, 12);
  assert.doesNotMatch(piInputs.join(""), /caseId|expected|A1|D2/);
  const summary = attentionSummary(rows);
  assert.ok(summary.jev);
  assert.equal(summary.jev.jevCalls, 8);
  assert.equal(summary.jev.piCalls, 4);
  assert.equal(summary.jev.estimatedModelUsd, null);
});

test("An unavailable classifier ends the live matrix and preserves failed attempts", async () => {
  const rows = summarizeAttempts(await mixed({
    pi: { ...offlineEngine(), location: "remote" },
    jev: async () => { throw new Error("unavailable"); },
  }));
  assert.equal(rows.length, 5);
  assert.equal(rows.at(-1)!.incomplete, 1);
  assert.equal(rows.at(-1)!.estimatedModelUsd, null);
  assert.ok(!completeAttention(rows, "paired"));
});

test("An incomplete mixed decision cannot wake a lookup, earn a citation or precede another trial", async () => {
  const rows = summarizeAttempts(await mixed({
    pi: { ...offlineEngine(), location: "remote" },
    jev: async () => { throw new Error("unavailable"); },
  }));
  const last = rows.at(-1)!;
  const prior = rows.slice(0, -1);
  const outcomes = rows.map(row => deliverDecision(row));
  verifyAttentionRows(rows, "paired");
  const stopped = decisionFindings(rows, outcomes, "paired");
  assert.equal(stopped.summary.jev!.verified, 0);
  assert.equal(stopped.summary.jev!.usdPerVerified, null);
  assert.equal(outcomes.at(-1)!.launches, 0);
  assert.equal(outcomes.at(-1)!.result, null);
  let reads = 0;
  const lookup = () => { reads++; throw new Error("Unexpected read"); };
  for (const actual of ["wake", "wait"] as const) {
    const changed = { ...last, actual };
    const bad = [...prior, changed];
    const outcome = deliverDecision(changed, lookup);
    assert.equal(outcome.result, null);
    assert.equal(reads, 0);
    assert.throws(() => verifyAttentionRows(bad, "paired"), /Unanswered decision/);
    assert.throws(() => decisionFindings(bad, outcomes, "paired"), /Unanswered decision/);
  }
  const appended = { ...last, caseId: "A2", expected: "wake" as const, actual: "wake" as const,
    incomplete: 0, jevFailureStatuses: undefined };
  assert.throws(() => verifyAttentionRows([...rows, appended], "paired"), /Unanswered decision/);
  assert.throws(() => decisionFindings([...rows, appended], [...outcomes, { ...outcomes.at(-1)!, caseId: "A2" }], "paired"),
    /Unanswered decision/);
  assert.throws(() => verifyAttentionRows([...prior, { ...last, piCalls: 1 }], "paired"), /cannot trigger escalation/);
  const completed = { ...last, incomplete: 0, jevFailureStatuses: undefined };
  verifyAttentionRows([...prior, completed, appended], "paired");
  verifyAttentionRows([...prior, { ...completed, piCalls: 1, incomplete: 1 }], "paired");
  assert.ok(!completeAttention(prior, "paired"));
  assert.ok(!completeAttention([...prior, completed, appended], "paired"));
});

test("An explicit live run checks Jev credentials before contacting Magpie", () => {
  const run = spawnSync(process.execPath, ["scripts/measure.ts", "--mixed"], {
    env: { EGEN_IGNORE_DOTENV: "1", MAGPIE_BASE_URL: "invalid" }, encoding: "utf8",
  });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /No TYPESAFE_API_KEY/);
});

test("A complete matrix can omit escalation costs. Incorrect and late decisions still cost money", async () => {
  const { plan, attentionPrices } = await import("../scripts/mixed.ts");
  const rows: AttentionRow[] = plan("paired").map(({ caseId, mode, expected }) => ({
    caseId, mode, expected, actual: expected, wallMs: 1, incomplete: 0,
    jevCalls: Number(mode === "jev"), piCalls: Number(mode === "magpie" || mode === "jev"),
    piEstimatesUsd: mode === "rules" ? [] : [0.006],
    piTokens: null, jevTokens: null, estimatedModelUsd: mode === "jev" ? 0.003 : mode === "magpie" ? 0.006 : 0,
  }));
  assert.ok(completeAttention(rows, "paired"));
  const omitted = attentionPrices(rows, 0.003);
  assert.equal(omitted.priced, false);
  assert.equal(omitted.jev.usdPerCorrect, null);
  assert.equal(omitted.magpie.usdPerCorrect, 0.006);
  const escalated = rows.filter(r => r.mode === "jev");
  for (const row of escalated) row.estimatedModelUsd = 0.009;
  escalated[0]!.wallMs = attentionDeadlineMs + 1;
  escalated[1]!.actual = "uncertain";
  const priced = attentionPrices(rows, 0.003);
  assert.equal(priced.priced, true);
  assert.equal(priced.jev.usdPerCorrect, 0.072 / 6);
  assert.equal(priced.rules.usdPerCorrect, 0);
  assert.equal(attentionPrices(rows.slice(1), 0.003).priced, false);
  assert.equal(attentionPrices(rows, null).jev.usdPerCorrect, null);
  for (const row of escalated) row.actual = "uncertain";
  assert.equal(attentionPrices(rows, 0.003).jev.usdPerCorrect, null);
  rows.find(r => r.mode === "magpie")!.estimatedModelUsd = 0;
  assert.equal(attentionPrices(rows, 0.003).priced, false);
});
