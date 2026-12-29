import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test, { type TestContext } from "node:test";
import { evidence } from "../scripts/evidence.ts";
import { reviewTransfer, type Observation } from "../scripts/transfer-metrics.ts";

function runExperiment(t: TestContext, experiment: string, fault: string, flags: string[] = [], status = 1, timing?: string) {
  const cwd = mkdtempSync(join(tmpdir(), "egen-measure-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const meter = join(cwd, timing ? "meter.ts" : "no-meter");
  if (timing) {
    writeFileSync(meter, readFileSync(resolve(import.meta.dirname, "fixtures/measurement-meter.ts")), { mode: 0o700 });
    writeFileSync(join(cwd, "timing"), timing);
  }
  const started = performance.now();
  const run = spawnSync(process.execPath, ["--import", resolve(import.meta.dirname, "fixtures/measurement-provider.ts"),
    resolve(import.meta.dirname, "../scripts/measure.ts"), "--" + experiment, "--zcode", ...flags], {
    cwd, encoding: "utf8", timeout: 30_000, env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT,
      EGEN_IGNORE_DOTENV: "1", EGEN_TEST_FAULT: fault, JEV_API_KEY: "fixture-only", JEV_USD_PER_REQUEST: "0.001",
      ...(flags.includes("--jev-pricing=typesafe") && { JEV_USD_PER_REQUEST: "" }),
      MAGPIE_BASE_URL: "http://127.0.0.1:1/v1", MAGPIE_CLI: meter, NODE_NO_WARNINGS: "1" },
  });
  assert.equal(run.status, status, run.stderr);
  const files = readdirSync(join(cwd, ".local"));
  assert.equal(files.length, 1);
  const raw = readFileSync(join(cwd, ".local", files[0]!), "utf8");
  assert.doesNotMatch(raw + run.stdout + run.stderr, /fixture-only|provider-detail|sensitive-id|observation:/);
  const report = JSON.parse(raw);
  const calls: string[] = JSON.parse(readFileSync(join(cwd, "calls.json"), "utf8"));
  if (timing) {
    const reads = Number(readFileSync(join(cwd, "reads"), "utf8"));
    const matched = report.trials.flatMap((r: { piEstimatesUsd?: number[] }) => r.piEstimatesUsd ?? []).filter(Boolean).length;
    t.diagnostic(JSON.stringify({ timing, status: run.status, reads, matched, sends: calls.length,
      elapsed: Math.ceil(performance.now() - started), meter: report.meter, inference: report.inference,
      pi: report.findings?.summary.magpie ?? report.magpie ?? report.summary?.magpie,
      hybrid: report.findings?.summary.jev ?? report.hybrid ?? report.summary?.jev }));
    assert.equal(report.meter.reads, reads);
    assert.equal(report.meter.matched, matched);
  }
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
    if (fault === "rejected") {
      const dir = mkdtempSync(join(tmpdir(), "egen-rejected-"));
      t.after(() => rmSync(dir, { recursive: true, force: true }));
      const replay = (patch: Record<string, unknown>) => {
        const rows = [...report.trials.slice(0, -1), { ...last, ...patch }];
        writeFileSync(join(dir, "report.json"), JSON.stringify({ ...report, trials: rows }));
        evidence(dir, "");
      };
      assert.doesNotThrow(() => replay({}));
      assert.doesNotThrow(() => replay({ jevFailureStatuses: Array(last.incomplete).fill(null) }));
      for (const code of [99, 600, 451.5, "451", { status: 451 }]) {
        assert.throws(() => replay({ jevFailureStatuses: Array(last.incomplete).fill(code) }), /Invalid Jev failure status/);
      }
      for (const value of [undefined, [], null, Array(last.jevCalls + 1).fill(451)]) {
        assert.throws(() => replay({ jevFailureStatuses: value }), assert.AssertionError);
      }
      assert.throws(() => replay({ estimatedModelUsd: undefined }), assert.AssertionError);
      assert.throws(() => replay({ estimatedModelUsd: 0.001 }), /no confirmed estimate/);
      assert.throws(() => replay({ incomplete: 0 }), /Incomplete calls/);
      if (experiment !== "paired") assert.throws(() => replay({ actual: "wait" }), /Unanswered decision/);
    }
    if (experiment === "paired") {
      assert.equal(last.verified, false);
      assert.equal(last.executions, 0);
      assert.equal(last.interrupted, true);
      assert.equal(last.attention.missed, fault === "late" ? 1 : 2);
      const dir = mkdtempSync(join(tmpdir(), "egen-stopped-"));
      t.after(() => rmSync(dir, { recursive: true, force: true }));
      writeFileSync(join(dir, "paired.json"), JSON.stringify(report));
      assert.doesNotThrow(() => evidence(dir, ""));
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

test("Transfer output limits are explicit and never retry a billed truncation", t => {
  const flags = ["--max-pi=24", "--max-jev=0"];
  const large = [...flags, "--max-output=1024"];
  const runs = [
    runExperiment(t, "growth", "needs-129", flags, 1, "immediate"),
    runExperiment(t, "growth", "needs-129", large, 0, "immediate"),
    runExperiment(t, "growth", "short-fifth", large, 1, "immediate"),
    runExperiment(t, "growth", "low", [...large, "--effort=low"], 0, "immediate"),
    runExperiment(t, "growth", "none", [...large, "--effort=none"], 0, "immediate"),
  ];
  for (const [i, { report, calls }] of runs.entries()) {
    const count = [1, 24, 5, 24, 24][i]!;
    assert.equal(report.reasoningEffort, i === 3 ? "low" : i === 4 ? "none" : undefined);
    const limit = i === 0 ? 128 : 1024;
    assert.equal(report.maxOutputTokens, limit);
    assert.equal(report.inference, "simulated");
    assert.deepEqual(calls, Array(count).fill("pi"));
    assert.equal(report.trials.length, count);
    assert.equal(report.meter.matched, count);
    assert.equal(report.complete, count === 24);
    const last = report.trials.at(-1);
    assert.equal(last.piTokens, 94 + (count === 24 ? 129 : limit));
    assert.equal(last.outputLimitReached, count === 24 ? undefined : true);
    assert.equal(last.estimatedModelUsd, 0.002);
    const dir = mkdtempSync(join(tmpdir(), "egen-transfer-limit-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    writeFileSync(join(dir, "growth.json"), JSON.stringify(report));
    assert.throws(() => evidence(dir, "| 7 · Continuity | Verified |"), /Missing complete transfer/);
  }
});

test("The whole experiment must fit each supplied request allowance before either backend starts", t => {
  const cwd = mkdtempSync(join(tmpdir(), "egen-allowance-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const run = (experiment: string, flags: string[], expected: number) => {
    const result = spawnSync(process.execPath, ["--import", resolve(import.meta.dirname, "fixtures/measurement-provider.ts"),
      resolve(import.meta.dirname, "../scripts/measure.ts"), "--" + experiment, "--zcode", ...flags], {
      cwd, encoding: "utf8", timeout: 10_000, env: { EGEN_IGNORE_DOTENV: "1", JEV_API_KEY: "fixture-only",
        JEV_USD_PER_REQUEST: "0.001", NODE_NO_WARNINGS: "1", MAGPIE_CLI: join(cwd, "no-meter"),
        MAGPIE_BASE_URL: flags.includes("--plan") ? "http://127.0.0.1:1/v1" : "invalid" },
    });
    assert.equal(result.status, expected, result.stderr);
    assert.doesNotMatch(result.stdout + result.stderr, /fixture-only|No matched Magpie usage/);
    assert.deepEqual(readdirSync(cwd), ["calls.json"]);
    assert.deepEqual(JSON.parse(readFileSync(join(cwd, "calls.json"), "utf8")), []);
    return result.stdout || result.stderr;
  };
  const short = JSON.parse(run("mixed", ["--max-jev=7", "--plan"], 1));
  assert.deepEqual(short.shortfall, { jev: 1 });
  assert.deepEqual(short.maximumRequests, { pi: 16, jev: 8 });
  assert.deepEqual(short.requestLimits, { jev: 7 });
  assert.deepEqual(JSON.parse(run("mixed", ["--max-jev=8", "--max-pi=16", "--plan"], 0)).shortfall, {});
  assert.deepEqual(JSON.parse(run("growth", ["--plan", "--max-jev=0", "--max-pi=24"], 0)).shortfall, {});
  assert.equal(JSON.parse(run("growth", ["--plan", "--max-output=1024"], 0)).maxOutputTokens, 1024);
  assert.equal(JSON.parse(run("growth", ["--max-pi=23", "--max-output=1024"], 1)).shortfall.pi, 1);
  for (const mode of ["mixed-pi", "baseline", "paired", "mixed", "history", "history-pi"]) {
    const out = JSON.parse(run(mode, ["--plan", "--max-output=1024", "--effort=none"], 0));
    assert.equal(out.reasoningEffort, "none");
    assert.equal(out.maxOutputTokens, 1024);
    if (mode === "mixed-pi" || mode === "baseline" || mode === "history-pi") assert.equal(out.jev, null);
    assert.match(run(mode, ["--effort=none"], 1), /Choose/);
  }
  assert.match(run("paired", ["--max-output=1024"], 1), /Choose/);
  assert.match(run("paired", ["--effort=low"], 1), /Choose/);
  assert.match(run("growth", ["--max-output=4096"], 1), /Choose/);
  for (const experiment of ["mixed", "mixed-pi", "paired", "history", "history-pi", "baseline", "growth"]) {
    const out = JSON.parse(run(experiment, ["--max-jev=7", "--max-pi=0"], 1));
    assert.equal(out.inference, "none");
    assert.equal(out.shortfall.pi, out.maximumRequests.pi);
    assert.equal(out.shortfall.jev ?? 0, Math.max(out.maximumRequests.jev - 7, 0));
  }
  assert.deepEqual(JSON.parse(run("mixed", ["--max-jev=7"], 1)).shortfall, { jev: 1 });
  assert.match(run("mixed", ["--plan", "--jev-pricing=typesafe"], 1), /never both/);
  for (const invalid of [["--max-jev=7", "--max-jev=8"], ["--max-jev=-1"], ["--max-pi=1.2"],
    ["--max-pi=9007199254740992"], ["--max-jev="]]) {
    assert.match(run("paired", invalid, 1), /Choose/);
  }
});

test("Every advertised maximum covers all simultaneous waits and escalations", t => {
  for (const [mode, pi, jev, status] of [
    ["baseline", 24, 0, 1], ["mixed-pi", 8, 0, 1], ["paired", 48, 24, 1], ["mixed", 16, 8, 1],
    ["history", 48, 24, 1], ["history-pi", 24, 0, 1], ["growth", 24, 0, 1],
  ] as const) {
    const { report, calls } = runExperiment(t, mode, "maximum", ["--max-pi=" + pi, "--max-jev=" + jev], status);
    const attempts = (kind: string) => calls.filter(backend => backend === kind).length;
    const counts = { jev: attempts("jev"), pi: attempts("pi") };
    t.diagnostic(JSON.stringify({ mode, ...counts, trials: report.trials.length }));
    assert.deepEqual(counts, { jev, pi });
    assert.deepEqual(report.requestLimits, counts);
    assert.deepEqual(report.shortfall, {});
    assert.equal(calls.length, pi + jev);
    for (const kind of ["pi", "jev"] as const) {
      assert.equal(report.trials.reduce((n: number, r: Record<string, number>) => n + r[kind + "Calls"]!, 0), counts[kind]);
    }
    if (jev) assert.equal((report.comparison ?? report.findings.comparison).estimatedModelSavingsPct, null);
  }
});

for (const [timing, reads, matched] of [
  ["immediate", 1, 16], ["late", 2, 16], ["missing", 3, 15], ["duplicate", 1, 14], ["changed", 2, 15],
] as const) {
  test("Meter after inference / " + timing, t => {
    const priced = matched === 16;
    const { report, calls } = runExperiment(t, "mixed", "meter", ["--max-jev=8", "--max-pi=16"], priced ? 0 : 1, timing);
    assert.equal(calls.filter(call => call === "jev").length, 8);
    assert.equal(calls.filter(call => call === "pi").length, 16);
    assert.equal(report.complete, true);
    assert.equal(report.prices.priced, priced);
    assert.equal(report.meter.reads, reads);
    assert.equal(report.meter.attempts, 16);
    assert.equal(report.meter.matched, matched);
    assert.ok(report.meter.elapsedMs >= 0 && report.meter.elapsedMs < 10_000);
    if (!priced) assert.equal(report.findings.comparison.estimatedModelSavingsPct, null);
    else {
      assert.equal(report.findings.summary.magpie.usdPerVerified, 0.002);
      assert.equal(report.findings.summary.jev.usdPerVerified, 0.003);
    }
  });
}

const direct = ["--max-output=1024", "--effort=none"];
test("ES-03: direct controls honor ZCode settings without a Jev request or a savings claim", t => {
  const dir = mkdtempSync(join(tmpdir(), "egen-direct-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const mode of ["baseline", "mixed-pi", "history-pi"]) {
    const { report, calls } = runExperiment(t, mode, "none", [...direct, "--max-jev=0"], 0, "immediate");
    assert.deepEqual(calls, Array(mode === "baseline" ? 16 : mode === "history-pi" ? 24 : 8).fill("pi"));
    assert.equal(report.meter.matched, calls.length);
    assert.equal(report.jevUsdPerRequest, null);
    if (mode === "history-pi") {
      assert.equal(report.complete, true);
      assert.equal(report.comparison, undefined);
      assert.equal(report.summary.jev, undefined);
      assert.equal(report.summary.rules.verified, 16);
      assert.equal(report.summary.magpie.lostConflicts, 4);
      assert.equal(report.disputes.length, 8);
      const path = join(dir, mode + ".json");
      for (const change of ["reviewer", "control", "comparison", "experiment"]) {
        const copy = structuredClone(report);
        if (change === "reviewer") copy.disputes[0].reviewer = "other";
        if (change === "control") copy.trials[0].actual = "wake";
        if (change === "comparison") copy.comparison = { estimatedModelSavingsPct: 50 };
        if (change === "experiment") copy.experiment = "history";
        writeFileSync(path, JSON.stringify(copy));
        assert.throws(() => evidence(dir, ""), assert.AssertionError);
      }
    } else if (mode === "baseline") {
      assert.equal(report.magpie.verified, 6);
      assert.equal(report.comparison.estimatedModelSavingsPct, null);
    } else {
      assert.equal(report.complete, true);
      assert.equal(report.prices.magpie.usdPerCorrect, 0.004);
      assert.equal(report.findings.summary.magpie.verified, 8);
      assert.equal(report.findings.summary.magpie.unnecessary, 4);
      assert.equal(report.findings.comparison, undefined);
      assert.equal(report.prices.jev, undefined);
    }
    const file = join(dir, mode + ".json");
    writeFileSync(file, JSON.stringify(report));
    assert.doesNotThrow(() => evidence(dir, ""));
    report.trials[0].jevCalls = 1;
    writeFileSync(file, JSON.stringify(report));
    assert.throws(() => evidence(dir, ""), assert.AssertionError);
    rmSync(file);
  }
});

test("ES-09: a truncated history judgment keeps the assessor and stops on the first conflict", t => {
  const { report, calls } = runExperiment(t, "history-pi", "direct-fifth", direct, 1, "immediate");
  assert.deepEqual(calls, Array(5).fill("pi"));
  assert.equal(report.complete, false);
  assert.equal(report.summary.magpie.estimatedModelUsd, null);
  assert.equal(report.summary.magpie.lostConflicts, 1);
  assert.equal(report.trials.at(-1).result, null);
  assert.deepEqual(report.disputes, [{ snapshot: "109", reviewer: "Ren", route: "Pi",
    assessmentMs: report.trials.at(-1).assessmentMs, outcome: "incomplete" }]);
});

test("ES-09: a truncated direct decision retains its prefix and cannot price a full matrix", t => {
  const { report, calls } = runExperiment(t, "mixed-pi", "direct-fifth", direct, 1, "immediate");
  assert.deepEqual(calls, Array(5).fill("pi"));
  assert.equal(report.trials.at(-1).incomplete, 1);
  assert.equal(report.complete, false);
  assert.equal(report.prices.priced, false);
  assert.equal(report.findings.summary.magpie.usdPerVerified, null);
});

test("Simulated provider and meter cannot qualify as live evidence", t => {
  const dir = mkdtempSync(join(tmpdir(), "egen-meter-review-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const paired = runExperiment(t, "paired", "meter", [], 0, "immediate").report;
  const mixed = runExperiment(t, "mixed", "meter", [], 0, "immediate").report;
  assert.equal(paired.hybrid.verified, 6);
  assert.equal(mixed.prices.priced, true);
  writeFileSync(join(dir, "paired.json"), JSON.stringify(paired));
  const path = join(dir, "mixed.json");
  writeFileSync(path, JSON.stringify(mixed));
  assert.doesNotThrow(() => evidence(dir, ""));
  assert.throws(() => evidence(dir, "| 6 · Live collaboration · M1 | Verified |"), /Missing priced, matched/);
  for (const report of [paired, mixed]) assert.equal(report.inference, "simulated");
  const first = mixed.trials.find((r: { jevCalls: number }) => r.jevCalls);
  for (const patch of [{ jevFailureStatuses: [451], estimatedModelUsd: null },
    { estimatedModelUsd: first.estimatedModelUsd + 0.001 }]) {
    const trials = mixed.trials.map((row: unknown) => row === first ? { ...first, ...patch } : row);
    writeFileSync(path, JSON.stringify({ ...mixed, trials }));
    assert.throws(() => evidence(dir, ""), /Incomplete calls|Invalid flat-rate estimate/);
  }
  for (const invalid of [{ matched: 0 }, { attempts: 17 }, { reads: 0 }, { reads: 4 }, { elapsedMs: -1 }]) {
    writeFileSync(path, JSON.stringify({ ...mixed, meter: { ...mixed.meter, ...invalid } }));
    assert.throws(() => evidence(dir, ""), assert.AssertionError);
  }
});

test("Recalculate TypeSafe input estimates across the release, mixed and history trials", t => {
  const dir = mkdtempSync(join(tmpdir(), "egen-token-review-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const experiment of ["paired", "mixed", "history"]) {
    const { report, calls } = runExperiment(t, experiment, "meter", ["--jev-pricing=typesafe"], 0, "immediate");
    assert.equal(report.jevUsdPerRequest, undefined);
    assert.equal(report.jevPricing, "typesafe-global-2026-12-28");
    const path = join(dir, experiment + ".json");
    writeFileSync(path, JSON.stringify(report));
    assert.doesNotThrow(() => evidence(dir, ""));
    const rows = report.trials.filter((r: { jevCalls: number }) => r.jevCalls);
    const first = rows[0];
    assert.equal(first.jevInputs[0].model, "jev-1.14.0");
    assert.equal(first.jevTokens, first.jevCalls * 1125);
    assert.equal(first.estimatedModelUsd, Number((first.jevCalls * 0.000042 + first.piCalls * 0.002).toPrecision(12)));
    assert.equal(rows.flatMap((r: { jevInputs: unknown[] }) => r.jevInputs).length, calls.filter(c => c === "jev").length);
    writeFileSync(path, JSON.stringify({ ...report, jevPriceSource: "unverified" }));
    assert.throws(() => evidence(dir, ""), assert.AssertionError);
    first.jevInputs[0].tokens++;
    writeFileSync(path, JSON.stringify(report));
    assert.throws(() => evidence(dir, ""), /Invalid token estimate/);
    rmSync(path);
  }
});

test("ES-09: paired verdicts require the recorded challenge, final review and original attempt order", t => {
  const dir = mkdtempSync(join(tmpdir(), "egen-outcomes-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { report, calls } = runExperiment(t, "paired", "meter", [], 0, "immediate");
  const rows = report.trials;
  assert.equal(report.releaseProtocol, "release-outcomes-v1");
  assert.equal(rows.length, 18);
  assert.equal(calls.length, 48);
  assert.deepEqual(rows[1].outcome, { executions: 2, accepted: 2, reviewed: true, dispatches: 2, challenges: 1, reminders: 0 });
  assert.equal(rows[12].outcome.reminders, 1);
  const check = (copy: typeof report) => {
    writeFileSync(join(dir, "report.json"), JSON.stringify(copy));
    evidence(dir, "");
  };
  check(report);
  const mutations = [
    { challenges: 0 }, { reviewed: false }, { dispatches: 1 }, { executions: 1 },
    { accepted: 1 }, { reminders: 1 }, { reviewed: "true" }, { extra: "unexpected" },
  ];
  for (const patch of mutations) {
    const copy = structuredClone(report);
    Object.assign(copy.trials[1].outcome, patch);
    assert.throws(() => check(copy), assert.AssertionError);
  }
  assert.throws(() => check({ ...report, trials: rows.toReversed() }), /release order/);
  assert.throws(() => check({ ...report, trials: [...rows, { ...rows[0], mode: "unexpected" }] }), /attempt count/);
  assert.throws(() => check({ ...report, trials: rows.slice(0, -1) }), /prefix/);
  assert.throws(() => check({ ...report, releaseProtocol: "unknown" }), assert.AssertionError);
  for (const patch of [{ interrupted: true }, { outcome: undefined }, { outcome: null }, { wallMs: 30001 }]) {
    const copy = structuredClone(report);
    Object.assign(copy.trials[1], patch);
    assert.throws(() => check(copy), assert.AssertionError);
  }
  t.diagnostic(JSON.stringify({ attempts: rows.length, calls: calls.length,
    verified: rows.filter((r: { verified: boolean }) => r.verified).length,
    ms: rows.reduce((n: number, r: { wallMs: number }) => n + r.wallMs, 0) }));
});
