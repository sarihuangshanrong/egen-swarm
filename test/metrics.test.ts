import assert from "node:assert/strict";
import test from "node:test";
import { charges, compare, compareRelease, replacementLimits, summarize, usage, type Delivery } from "../scripts/metrics.ts";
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
