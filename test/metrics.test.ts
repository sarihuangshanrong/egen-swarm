import assert from "node:assert/strict";
import test from "node:test";
import { charges, compare, compareRelease, reconcilePrices, replacementLimits, summarize, usage, type Delivery } from "../scripts/metrics.ts";
import { transfer } from "../scripts/transfer.ts";
import { offlineEngine, simulate } from "../src/simulation.ts";
import type { Receipt } from "../src/inner-world.ts";

const trial: Delivery = { caseId: "one", verified: true, wallMs: 500, executions: 2, piCalls: 2,
  piEstimatesUsd: [0.005, 0.005], jevCalls: 0, incomplete: 0, piTokens: 200, jevTokens: 0, estimatedModelUsd: 0.01 };
const gated = { ...trial, piEstimatesUsd: [0.002], piCalls: 1, jevCalls: 2, estimatedModelUsd: 0.008 };

test("Cost includes failed delivery and fallback. Empty and unpriced groups have no unit price", () => {
  const failure = { ...trial, caseId: "two", verified: false, estimatedModelUsd: 0.005 };
  assert.equal(summarize([trial, failure]).usdPerVerified, 0.015);
  assert.equal(summarize([failure]).usdPerVerified, null);
  assert.equal(summarize([]).usdPerVerified, null);
  assert.equal(summarize([trial, { ...failure, estimatedModelUsd: null }]).usdPerVerified, null);
  const pi: Receipt = { backend: "remote", completed: true, tokens: 120 };
  const jev: Receipt = { backend: "jev", completed: true };
  const prices = new Map([[pi, 0.003]]);
  assert.equal(usage([pi, jev], prices).estimatedModelUsd, null);
  assert.equal(usage([pi, jev], prices, 0.002).estimatedModelUsd, 0.005);
  assert.equal(usage([pi, jev], prices, 0.002).jevTokens, null);
  const missing = usage([pi, jev, { ...pi }], prices, 0.002);
  assert.deepEqual(missing.piEstimatesUsd, [0.003, null]);
  assert.equal(missing.estimatedModelUsd, null);
});

test("No savings claims on missing cases, lost quality, duplicate work, route failure or unknown cost", () => {
  assert.equal(compare([trial], [gated]).estimatedModelSavingsPct, null);
  assert.equal(compare([trial], [gated], 0.003).estimatedModelSavingsPct, 20);
  assert.equal(compare([trial], [{ ...gated, estimatedModelUsd: 0 }], 0.003).estimatedModelSavingsPct, null);
  assert.ok(compare([trial], [{ ...gated, piEstimatesUsd: [0.006], estimatedModelUsd: 0.012 }], 0.003).estimatedModelSavingsPct! < 0);
  for (const candidate of [[], [{ ...gated, caseId: "other" }], [gated, gated], [{ ...gated, incomplete: 1 }],
    [{ ...gated, jevCalls: 0 }], [{ ...gated, executions: 3 }], [{ ...gated, estimatedModelUsd: null }]]) {
    assert.equal(compare([trial], candidate, 0.003).estimatedModelSavingsPct, null);
  }
  assert.equal(compare([trial, { ...trial, caseId: "two" }],
    [gated, { ...gated, caseId: "two", verified: false }], 0.003).estimatedModelSavingsPct, null);
});

test("A gateway estimate must match one exact response and route, including a billed truncation", () => {
  const header = "response_id,requested_model,provider,served_model,swapped,status,cost_usd,other\n";
  const row = 'x,zhipu/glm-5.3-flash,zhipu,glm-5.3-flash,false,200,0.001,"unrelated,private"\n';
  const request: Receipt = { backend: "remote", responseId: "x", completed: false };
  assert.equal(charges(header + row, [request]).get(request), 0.001);
  assert.equal(charges(header + row, [request, request]).size, 0);
  for (const bad of [row + row, row.replace("false", "true"), row.replace("x,", "y,"),
    row.replace("0.001", ""), row.replace("0.001", "0"), row.replace("200", "403")]) {
    assert.equal(charges(header + bad, [request]).size, 0);
  }
});

test("A public lookup and recalled reference expose identical evidence without a private note", async () => {
  const engine = offlineEngine();
  const requests: string[] = [];
  const rows = await transfer({ ...engine, location: "remote", streamFn: (...args) => {
    requests.push(JSON.stringify(args[1]));
    return engine.streamFn(...args);
  } });
  assert.equal(rows.length, 24);
  assert.equal(requests.length, rows.length);
  assert.doesNotMatch(requests.join(""), /private marker|scope-LK7/);
  rows.forEach((r, i) => {
    const expected = ["retained", "lookup"].includes(r.condition);
    assert.equal(r.sourceFound, expected);
    assert.equal(requests[i]!.includes("Lane "), expected);
  });
});

test("Jev and Magpie are counted separately and private receipt IDs never enter a public trace", async t => {
  const key = process.env.TYPESAFE_API_KEY;
  const base = process.env.MAGPIE_BASE_URL;
  process.env.TYPESAFE_API_KEY = "offline-fixture";
  process.env.MAGPIE_BASE_URL = "http://127.0.0.1:12345/v1";
  t.after(() => {
    if (key === undefined) delete process.env.TYPESAFE_API_KEY;
    else process.env.TYPESAFE_API_KEY = key;
    if (base === undefined) delete process.env.MAGPIE_BASE_URL;
    else process.env.MAGPIE_BASE_URL = base;
  });
  t.mock.method(globalThis, "fetch", async (url: URL | string) => {
    if (String(url).endsWith("/models")) return Response.json({ data: [{ id: "zhipu/glm-5.3-flash" }] });
    if (!String(url).endsWith("/systemone")) throw new Error("Unexpected call");
    return Response.json({ id: "private-id", usage: { input_tokens: 12, output_tokens: 3 },
      answers: { attention: { type: "choice", choice: "wake", probabilities: { wake: 1, wait: 0, uncertain: 0 }, confidence: 1 } } });
  });
  const receipts: Receipt[] = [];
  const report = await simulate({ mode: "jev", scenario: "single", receipts });
  assert.equal(report.jevCalls, 2);
  assert.equal(report.piCalls, 0);
  assert.equal(report.accepted, 2);
  assert.equal(receipts[0]?.tokens, 15);
  assert.equal(receipts[0]?.responseId, "private-id");
  assert.doesNotMatch(JSON.stringify(report), /private-id|offline-fixture/);
});

test("Roadmap verification requires a measured comparison and complete transfer controls", async t => {
  const { evidence } = await import("../scripts/evidence.ts");
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const empty = mkdtempSync(join(tmpdir(), "egen-metrics-"));
  t.after(() => rmSync(empty, { recursive: true, force: true }));
  assert.throws(() => evidence(empty, "| 6 · Live collaboration · M1 | Verified |"), /matched Jev/);
  assert.throws(() => evidence(empty, "| 7 · Continuity · M2 | Verified |"), /transfer controls/);
  assert.doesNotThrow(() => evidence(empty, "| 6 · Live collaboration · M1 | Active |"));
});

test("Matching early results cannot price the full release matrix", () => {
  const ids = ["single", "open", "reminders"].flatMap(s => [s + "-forward", s + "-reverse"]);
  const counts = (id: string) => ({ assessed: id.startsWith("open-") ? 4 : 2, missed: 0, uncertain: 0 });
  const pi = ids.map(caseId => ({ ...trial, caseId, attention: counts(caseId),
    piEstimatesUsd: Array<number>(counts(caseId).assessed).fill(0.005),
    piCalls: counts(caseId).assessed, estimatedModelUsd: counts(caseId).assessed * 0.005 }));
  const hybrid = ids.map(caseId => ({ ...gated, caseId, attention: counts(caseId),
    piEstimatesUsd: [counts(caseId).assessed * 0.001],
    jevCalls: counts(caseId).assessed, estimatedModelUsd: counts(caseId).assessed * 0.004 }));
  const rules = pi.map(row => ({ ...row, piEstimatesUsd: [], piCalls: 0, piTokens: 0, estimatedModelUsd: 0 }));
  const tariff = 0.003;
  assert.ok(compareRelease(rules, pi, hybrid, tariff).estimatedModelSavingsPct! > 0);
  // All 16 decisions escalate, but only six Pi estimates survive. The old
  // aggregate check accepted a synthetic 25% saving on this exact matrix.
  const partial = hybrid.map(r => ({ ...r, piCalls: r.jevCalls, piEstimatesUsd: [0.002],
    estimatedModelUsd: r.jevCalls * tariff + 0.002 }));
  assert.equal(summarize(partial).estimatedModelUsd, 0.06);
  assert.equal(summarize(pi).estimatedModelUsd, 0.08);
  assert.equal(compare(pi, partial, tariff).estimatedModelSavingsPct, null);
  assert.equal(compareRelease(rules, pi, partial, tariff).estimatedModelSavingsPct, null);
  const restored = partial.map(r => ({ ...r, piEstimatesUsd: Array<number>(r.piCalls).fill(0.002),
    estimatedModelUsd: r.jevCalls * tariff + r.piCalls * 0.002 }));
  assert.equal(compareRelease(rules, pi, restored, tariff).estimatedModelSavingsPct, 0);
  assert.equal(compareRelease(rules, pi.map(r => ({ ...r, piEstimatesUsd: [] })), restored, tariff)
    .estimatedModelSavingsPct, null);
  for (const damage of [{ piEstimatesUsd: [0.001] }, { piEstimatesUsd: [null] },
    { piEstimatesUsd: [0] }, { piEstimatesUsd: [] }, { attention: undefined }, { attention: { assessed: 2, missed: 1, uncertain: 0 } },
    { attention: { assessed: 2, missed: 0, uncertain: 1 } }, { wallMs: -1 },
    { piCalls: 3 }, { attention: { assessed: 3, missed: 0, uncertain: 0 } }]) {
    const masked = [{ ...hybrid[0]!, ...damage }, ...hybrid.slice(1)];
    assert.equal(compareRelease(rules, pi, masked, tariff).estimatedModelSavingsPct, null);
  }
  const change = structuredClone(hybrid);
  change[0]!.attention.missed = 1;
  const baseline = structuredClone(pi);
  baseline[1]!.attention.missed = 1;
  assert.deepEqual(summarize(change).attention, summarize(baseline).attention);
  assert.deepEqual(compareRelease(rules, baseline, change, tariff).reasons, ["Additional missed wakes"]);
  const failed = { ...change[0]!, verified: false };
  assert.equal(summarize([failed, change[1]!]).msPerVerified, 1000);
  assert.equal(summarize([failed]).msPerVerified, null);
  assert.equal(compareRelease(rules.slice(0, 2), pi.slice(0, 2), hybrid.slice(0, 2), tariff).estimatedModelSavingsPct, null);
  assert.equal(compareRelease(rules, pi, hybrid.map(row => ({ ...row, wallMs: 30_001 })), tariff).estimatedModelSavingsPct, null);
  assert.equal(compareRelease(pi, pi, hybrid, tariff).estimatedModelSavingsPct, null);
  for (const bad of [undefined, null, 0, -1, Infinity, 0.004, 0.005]) {
    assert.equal(compareRelease(rules, pi, hybrid, bad).estimatedModelSavingsPct, null);
  }
  const noFallback = hybrid.map(row => ({ ...row, piEstimatesUsd: [], piCalls: 0, piTokens: 0 }));
  assert.equal(compareRelease(rules, pi, noFallback, tariff).estimatedModelSavingsPct, null);
  assert.ok(compareRelease(rules, pi, noFallback, 0.004).estimatedModelSavingsPct! > 0);
  assert.equal(replacementLimits(pi.slice(1)), null);
  assert.equal(replacementLimits(pi.map(row => ({ ...row, estimatedModelUsd: null }))), null);
  assert.equal(replacementLimits(pi.map(row => ({ ...row, verified: false }))), null);
  pi[0]!.piCalls = 4;
  assert.deepEqual(replacementLimits(pi), { pooled: 0.08 / 18, lowest: 0.0025, highest: 0.005 });
});

test("ZCode prices require a unique unswapped response on the exact selected route", () => {
  const header = "response_id,requested_model,provider,served_model,swapped,status,cost_usd\n";
  const row = "x,zcode/GLM-5.3-Flash,zcode,GLM-5.3-Flash,false,200,0.001\n";
  const request: Receipt = { backend: "remote", responseId: "x", completed: false };
  assert.equal(charges(header + row, [request]).size, 0);
  assert.equal(charges(header + row, [request], "zcode").get(request), 0.001);
  assert.equal(charges(header + row, [request, request], "zcode").size, 0);
  for (const bad of [row + row, row.replace("false", "true"), row.replace(",zcode,", ",zhipu,"),
    row.replace("zcode/", "zhipu/"), row.replace(",GLM-", ",glm-"), row.replace("0.001", "0"),
    row.replace("200", "403")]) {
    assert.equal(charges(header + bad, [request], "zcode").size, 0);
  }
});

test("The six release pairs keep ZCode on direct Pi and every uncertain Jev escalation", async t => {
  const { outcome, verifiedRelease, releaseProtocol } = await import("../scripts/release-attention.ts");
  const base = process.env.MAGPIE_BASE_URL;
  process.env.MAGPIE_BASE_URL = "http://127.0.0.1:12345/v1";
  t.after(() => {
    if (base === undefined) delete process.env.MAGPIE_BASE_URL;
    else process.env.MAGPIE_BASE_URL = base;
  });
  const model = "zcode/GLM-5.3-Flash";
  const requests: string[] = [];
  let jev = 0;
  const questions: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: URL | string, init?: RequestInit) => {
    if (String(url).endsWith("/models")) return Response.json({ data: [{ id: model }] });
    if (String(url).endsWith("/systemone")) {
      jev++;
      const { instructions, criteria } = JSON.parse(String(init?.body)).questions.attention;
      questions.push(JSON.stringify({ instructions, criteria }));
      return Response.json({ id: "fake-jev-" + jev, usage: { input_tokens: 12, output_tokens: 3 },
        answers: { attention: { type: "choice", choice: "uncertain",
          probabilities: { wake: 0, wait: 0, uncertain: 1 }, confidence: 1 } } });
    }
    assert.equal(String(url), "http://127.0.0.1:12345/v1/chat/completions");
    requests.push(String(init?.body));
    const choices = [{ index: 0, delta: { role: "assistant", content: "wake" }, finish_reason: "stop" }];
    return new Response("data: " + JSON.stringify({ id: "fake-pi-" + requests.length, model, choices })
      + "\n\ndata: [DONE]\n\n", { headers: { "content-type": "text/event-stream" } });
  });
  const rows = [];
  for (const scenario of ["single", "open", "reminders"] as const) for (const reverse of [false, true]) {
    const modes = ["rules", "magpie", "jev"] as const;
    for (const mode of reverse ? [...modes].reverse() : modes) {
      const receipts: Receipt[] = [];
      const attention = { assessed: 0, missed: 0, uncertain: 0 };
      const order = reverse ? ["Sol", "Ren", "Jules", "Mira", "Kai"] : undefined;
      const start = performance.now();
      const result = await simulate({ scenario, mode, provider: "zcode", order, receipts, attention, jevKey: "fixture" });
      const wallMs = Math.ceil(performance.now() - start);
      rows.push({ mode, caseId: scenario + (reverse ? "-reverse" : "-forward"), attention, receipts, wallMs,
        executions: result.executions, outcome: outcome(result), verified: verifiedRelease(outcome(result), scenario === "reminders", wallMs) });
    }
  }
  const csv = "response_id,requested_model,provider,served_model,swapped,status,cost_usd\n"
    + requests.map((_, i) => "fake-pi-" + (i + 1) + "," + model + ",zcode,GLM-5.3-Flash,false,200,0.002\n").join("");
  const prices = charges(csv, rows.flatMap(row => row.receipts), "zcode");
  const tariff = 0.001;
  const trials = rows.map(({ receipts, ...row }) => ({ ...row, ...usage(receipts, prices, tariff) }));
  const group = (mode: string) => trials.filter(row => row.mode === mode);
  t.diagnostic(JSON.stringify({ jev, pi: requests.length, matched: prices.size, verified: trials.filter(r => r.verified).length,
    missed: trials.reduce((sum, r) => sum + r.attention.missed, 0), wallMs: trials.map(r => r.wallMs) }));
  assert.equal(jev, 16);
  assert.equal(requests.length, 32);
  assert.equal(new Set(questions).size, 1);
  assert.match(questions[0]!, /Never combine conditions/);
  assert.doesNotMatch(questions[0]!, /Atlas|offline|run-/);
  assert.equal(prices.size, 32);
  for (const request of requests) {
    const body = JSON.parse(request);
    assert.equal(body.model, model);
    assert.ok(body.messages[0].content.includes(questions[0]));
    assert.equal(body.max_tokens, 128);
    assert.equal(body.stream, true);
    assert.equal(body.tools, undefined);
    assert.deepEqual(JSON.parse(body.messages[1].content[0].text).memories, []);
  }
  assert.ok(trials.every(r => r.verified && !r.attention.missed && !r.incomplete));
  const comparison = compareRelease(group("rules"), group("magpie"), group("jev"), tariff);
  assert.deepEqual(comparison.reasons, []);
  assert.ok(Math.abs(comparison.estimatedModelSavingsPct! + 50) < 1e-10);

  // Exercise the reviewer with temporary, synthetic reports only.
  const { evidence } = await import("../scripts/evidence.ts");
  const { attentionPrices, attentionSummary, controlDecision, plan } = await import("../scripts/mixed.ts");
  const { decisionFindings, deliverDecision } = await import("../scripts/decision-findings.ts");
  const { mkdtempSync, rmSync, writeFileSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = mkdtempSync(join(tmpdir(), "egen-provider-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const common = { started: "fixture", inference: "live", model, jevUsdPerRequest: tariff };
  const paired = { ...common, experiment: "paired", releaseProtocol,
    deadlineMs: 30_000, rules: summarize(group("rules")), magpie: summarize(group("magpie")),
    hybrid: summarize(group("jev")), comparison, trials };
  writeFileSync(join(dir, "paired.json"), JSON.stringify(paired));
  const decisions = plan("paired").map(({ caseId, mode, expected, excerpt }) => {
    const pi: Receipt = { backend: "remote", completed: true };
    const classifier: Receipt = { backend: "jev", completed: true };
    const calls = mode === "magpie" ? [pi] : mode === "jev" ? [classifier] : [];
    const actual = mode === "magpie" || mode === "jev" ? expected : controlDecision(excerpt, mode);
    return { caseId, mode, expected, actual, wallMs: 1, ...usage(calls, new Map([[pi, 0.002]]), tariff) };
  });
  const mixed = { ...common, experiment: "mixed", deadlineMs: 15_000, trials: decisions, complete: true,
    summary: attentionSummary(decisions), prices: attentionPrices(decisions, tariff),
    findings: decisionFindings(decisions, decisions.map(row => deliverDecision(row)), "paired", tariff) };
  const check = (route: string, inference: string, settings = {}) => {
    writeFileSync(join(dir, "mixed.json"), JSON.stringify({ ...mixed, model: route, inference, ...settings }));
    evidence(dir, "| 6 · Live collaboration · M1 | Verified |");
  };
  t.mock.method(console, "log", () => {});
  assert.throws(() => check(model, "fixture"), /Missing complete priced/);
  assert.throws(() => check("zhipu/glm-5.3-flash", "live"), /same Magpie route/);
  assert.throws(() => check(model, "live", { evidencePolicy: "whole-record-v1" }), /same Magpie route/);
  assert.throws(() => check(model, "live", { maxOutputTokens: 1024, reasoningEffort: "none" }), /same Magpie route/);
  assert.throws(() => check(model, "live"), /independent owner/);
  const { copyFileSync } = await import("node:fs");
  copyFileSync(join(import.meta.dirname, "../docs/evidence/2026-12-28-owner-field.json"), join(dir, "operators.json"));
  assert.throws(() => check(model, "live"), /independent owner/);
  writeFileSync(join(dir, "paired.json"), JSON.stringify({ ...paired, releaseProtocol: undefined,
    trials: trials.map(({ outcome, ...row }) => row) }));
  assert.doesNotThrow(() => evidence(dir, ""));
  assert.throws(() => check(model, "live"), /Missing priced, matched/);
});

test("Gateway rechecks keep one export and cannot extend the price deadline", async () => {
  const header = "response_id,requested_model,provider,served_model,swapped,status,cost_usd\n";
  const a = "a,zcode/GLM-5.3-Flash,zcode,GLM-5.3-Flash,false,200,0.002\n", b = "b" + a.slice(1);
  const first: Receipt = { backend: "remote", responseId: "a", completed: false };
  const second: Receipt = { backend: "remote", responseId: "b", completed: true };
  const attempts = [first, second];
  let now = 0;
  const clock = () => now;
  const sleep = async (ms: number) => { now += ms; };
  const rows = [a, b, a];
  const timeouts: number[] = [];
  const partial = await reconcilePrices(attempts, "zcode", timeout => {
    timeouts.push(timeout);
    return header + rows.shift();
  }, clock, sleep);
  assert.deepEqual(timeouts, [10_000, 9750, 9000]);
  assert.deepEqual(partial.meter, { attempts: 2, matched: 1, reads: 3, elapsedMs: 1000 });
  assert.deepEqual(usage(attempts, partial.prices).piEstimatesUsd, [0.002, null]);
  assert.equal(usage([first], partial.prices).incomplete, 1);
  assert.equal(usage(attempts, partial.prices).estimatedModelUsd, null);
  const late = await reconcilePrices(attempts, "zcode", () => {
    now += 10_000;
    return header + a + b;
  }, clock, sleep);
  assert.equal(late.meter.reads, 1);
  assert.equal(late.prices.size, 0);
  const race = await reconcilePrices(attempts, "zcode", () => header + a,
    clock, async () => { now += 10_001; });
  assert.equal(race.meter.reads, 1);
  assert.equal(race.meter.matched, 1);
  for (const invalid of [() => { throw new Error("No meter"); }, () => header + a.replace("false", "true"),
    () => header.replace("status", "cost_usd") + a, () => header + '"']) {
    const result = await reconcilePrices(attempts, "zcode", invalid, clock, sleep);
    assert.equal(result.meter.reads, 1);
    assert.equal(result.prices.size, 0);
  }
  for (const inputs of [[], [{ backend: "jev" }], [{ backend: "remote" }]] as Receipt[][]) {
    const none = await reconcilePrices(inputs, "zcode", () => header, clock, sleep);
    assert.equal(none.meter.reads, 0);
  }
});

test("Only resolved TypeSafe input units qualify for a version-specific estimate", async () => {
  const { typesafe } = await import("../scripts/jev-pricing.ts");
  const input = { model: "jev-1.16.0", tokens: 100, day: "2026-12-31" };
  const pi: Receipt = { backend: "remote", completed: true };
  const jev: Receipt = { backend: "jev", completed: true, tokens: 125, jevInput: input };
  const other: Receipt = { ...jev, tokens: 225, jevInput: { ...input, tokens: 200, model: "jev-1.14.0" } };
  const priced = usage([pi, jev, other], new Map([[pi, 0.002]]), typesafe);
  assert.equal(priced.estimatedModelUsd, 0.0020105);
  assert.equal(priced.jevTokens, 350);
  assert.equal(usage([{ ...jev, jevInput: { ...input, day: "2027-01-01" } }], new Map(), typesafe).estimatedModelUsd, 0.0000042);
  for (const bad of [{ tokens: 0 }, { tokens: 1.1 }, { day: "2026-12-32" }, { model: "jev-latest" },
    { model: "jev-9.99.0" }, { day: "2026-12-15" }]) {
    assert.equal(usage([{ ...jev, jevInput: { ...input, ...bad } }], new Map(), typesafe).estimatedModelUsd, null);
  }
  for (const bad of [{ ...jev, completed: false }, { ...jev, jevInput: undefined }]) {
    assert.equal(usage([jev, bad], new Map(), typesafe).estimatedModelUsd, null);
  }
});
