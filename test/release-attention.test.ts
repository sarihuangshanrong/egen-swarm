import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { simulate } from "../src/simulation.ts";
import { coverageResults, outcome, reviewRelease, verifiedRelease, type CoverageRow } from "../scripts/release-attention.ts";

test("ES-03, ES-04: successful delivery can hide a miss without disclosing the assessment", async () => {
  for (const scriptedWait of [undefined, "first", "all"] as const) {
    const attention = { assessed: 0, missed: 0, uncertain: 0 };
    const result = await simulate({ scenario: "single", mode: "pi", scriptedWait, attention });
    const silent = scriptedWait === "all";
    assert.equal(verifiedRelease(outcome(result), false, 1), !silent);
    assert.equal(result.piCalls, silent ? 4 : 2);
    assert.deepEqual(attention, { assessed: result.piCalls, missed: silent ? 4 : Number(!!scriptedWait), uncertain: 0 });
    assert.doesNotMatch(JSON.stringify(result), /"attention"|"assessed"|"missed"|"scriptedWait"/);
  }
  await assert.rejects(simulate({ scenario: "single", mode: "jev", scriptedWait: "all" }), /offline Pi/);
});

test("The scorer rejects lost assessment counts, late releases and missing stops", () => {
  const rows: CoverageRow[] = JSON.parse(readFileSync("docs/evidence/2026-12-27-release-coverage.json", "utf8")).trials;
  const { complete, summary } = coverageResults(rows);
  assert.ok(complete);
  assert.equal(summary.first?.missed, 6);
  assert.equal(summary.first?.verified, 6);
  assert.equal(summary.all?.callsPerVerified, null);
  assert.throws(() => coverageResults(rows.slice(1)));
  for (const patch of [{ attention: { assessed: 2, missed: 0, uncertain: 0 } }, { wallUs: 30_000_001 },
    { scriptedCalls: 1 }, { reviewed: false }, { dispatches: 3 }]) {
    const copy = structuredClone(rows);
    Object.assign(copy.find(r => r.route === "first")!, patch);
    assert.ok(!coverageResults(copy).complete);
  }
});

test("ES-09: late deliveries and interrupted requests retain their distinct outcomes", () => {
  const { trials, releaseProtocol } = JSON.parse(readFileSync("docs/evidence/2026-12-29-release-outcomes-zcode.json", "utf8"));
  const review = () => reviewRelease(trials, false, releaseProtocol);
  const pi = trials[1];
  pi.wallMs = 30_000;
  assert.equal(review().complete, true);
  pi.wallMs++;
  assert.throws(review, /verdict/);
  pi.verified = false;
  assert.deepEqual(review(), { legacy: false, checked: 12, complete: true });
  trials.length = 2;
  assert.throws(review, /prefix/);
  Object.assign(pi, { outcome: null, interrupted: true, executions: 0, incomplete: 1 });
  assert.deepEqual(review(), { legacy: false, checked: 1, complete: false });
  pi.verified = true;
  assert.throws(review, assert.AssertionError);
});
