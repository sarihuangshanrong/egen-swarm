import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test, { type TestContext } from "node:test";
import { reviewTransfer, type Observation } from "../scripts/transfer-metrics.ts";

function runExperiment(t: TestContext, experiment: string, fault: string) {
  const cwd = mkdtempSync(join(tmpdir(), "egen-measure-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const run = spawnSync(process.execPath, ["--import", resolve(import.meta.dirname, "fixtures/measurement-provider.ts"),
    resolve(import.meta.dirname, "../scripts/measure.ts"), "--" + experiment, "--zcode"], {
    cwd, encoding: "utf8", timeout: 30_000, env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT,
      EGEN_IGNORE_DOTENV: "1", EGEN_TEST_FAULT: fault, JEV_API_KEY: "fixture-only", JEV_USD_PER_REQUEST: "0.001",
      MAGPIE_BASE_URL: "http://127.0.0.1:1/v1", MAGPIE_CLI: join(cwd, "no-meter"), NODE_NO_WARNINGS: "1" },
  });
  assert.equal(run.status, 1, run.stderr);
  const files = readdirSync(join(cwd, ".local"));
  assert.equal(files.length, 1);
  const raw = readFileSync(join(cwd, ".local", files[0]!), "utf8");
  assert.doesNotMatch(raw + run.stdout + run.stderr, /fixture-only|provider-detail|sensitive-id|observation:/);
  const report = JSON.parse(raw);
  const calls: string[] = JSON.parse(readFileSync(join(cwd, "calls.json"), "utf8"));
  return { report, calls };
}

const cases = [
  ["paired", "rejected", 3, "pi pi jev jev"],
  ["paired", "race", 3, "pi pi jev jev"],
  ["paired", "late", 3, "pi pi jev jev pi"],
  ["paired", "malformed", 3, "pi pi jev jev"],
  ["paired", "truncated", 2, "pi pi"],
  ["paired", "escalation", 3, "pi pi jev jev pi pi"],
  ["mixed", "rejected", 5, "pi jev"],
  ["history", "rejected", 3, "pi jev"],
] as const;

for (const [experiment, fault, length, expected] of cases) {
  test("ES-03: " + experiment + " stops after " + fault + " without discarding prior requests", t => {
    const { report, calls } = runExperiment(t, experiment, fault);
    const last = report.trials.at(-1);
    t.diagnostic(JSON.stringify({ experiment, fault, attempts: report.trials.length, calls: calls.join(" "),
      verified: report.hybrid?.verified ?? report.findings?.summary.jev.verified ?? report.summary?.jev?.verified,
      last: { mode: last.mode, attention: last.attention, actual: last.actual,
        ms: last.wallMs ?? last.assessmentMs, incomplete: last.incomplete } }));
    assert.deepEqual(calls, expected.split(" "));
    assert.equal(report.trials.length, length);
    for (const kind of ["pi", "jev"]) {
      assert.equal(report.trials.reduce((n: number, r: Record<string, number>) => n + r[kind + "Calls"]!, 0),
        calls.filter(call => call === kind).length);
    }
    assert.ok(last.incomplete > 0);
    if (fault === "rejected" || fault === "race" || fault === "late") {
      assert.deepEqual(last.jevFailureStatuses, Array(last.incomplete).fill(451));
    }
    if (fault === "malformed") assert.deepEqual(last.jevFailureStatuses, [200, 200]);
    assert.equal(last.estimatedModelUsd, null);
    assert.equal((report.comparison ?? report.findings.comparison).estimatedModelSavingsPct, null);
    if (experiment === "paired") {
      assert.equal(last.verified, false);
      assert.equal(last.executions, 0);
      assert.equal(last.interrupted, true);
      assert.equal(last.attention.missed, fault === "late" ? 1 : 2);
    } else {
      assert.equal(report.complete, false);
      assert.equal(last.actual, "uncertain");
    }
  });
}

test("ES-13: interrupted transfer preserves only the attempted prefix", t => {
  const observed = [1, 5, 24].map(stop => {
    const { report, calls } = runExperiment(t, "growth", "truncate-at-" + stop);
    const failed = report.trials[stop - 1];
    t.diagnostic(JSON.stringify({ stop, calls: calls.length, rows: report.trials.length, ms: failed.wallMs,
      missed: report.summary[failed.condition].missed, incomplete: failed.incomplete }));
    return { stop, report, calls };
  });
  for (const { stop, report, calls } of observed) {
    assert.deepEqual(calls, Array(stop).fill("pi"));
    assert.equal(report.trials.length, stop);
    assert.equal(report.trials.at(-1).incomplete, 1);
    assert.equal(report.trials.at(-1).estimatedModelUsd, null);
    assert.equal(report.interrupted, true);
    assert.equal(report.complete, false);
    const rows: Observation[] = report.trials;
    const review = reviewTransfer(rows, "interrupted");
    assert.deepEqual(report.summary, review.summary);
    assert.equal(review.complete, false);
    if (stop < 24) assert.throws(() => reviewTransfer(rows), /Incomplete/);
    if (stop > 1) {
      assert.throws(() => reviewTransfer(rows.slice(0, -1), "interrupted"));
      assert.throws(() => reviewTransfer(rows.slice(1), "interrupted"));
      assert.throws(() => reviewTransfer(rows.toReversed(), "interrupted"));
    }
    const billed = rows.map(r => ({ ...r, piEstimatesUsd: [0.002], estimatedModelUsd: 0.002 }));
    const priced = reviewTransfer(billed, "interrupted");
    assert.equal(priced.complete, false);
    assert.equal(Object.values(priced.summary).reduce((n, r) => n + r.estimatedModelUsd!, 0), 0.002 * stop);
  }
});
