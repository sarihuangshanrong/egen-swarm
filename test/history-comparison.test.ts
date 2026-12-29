import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { readFileSync } from "node:fs";
import { historyReview } from "../scripts/history-review.ts";
import { comparisonPlan, compareHistory, runHistory, type PricedHistory } from "../scripts/history-comparison.ts";
import { usage } from "../scripts/metrics.ts";
import type { CheckTarget } from "../src/check-evidence.ts";
import { offlineEngine } from "../src/simulation.ts";

const lookup = (target: CheckTarget) => ({ ...target, source: "run-" + target.snapshot,
  status: target.snapshot === "109" ? "failed" as const : "passed" as const });

test("ES-03: history accounting includes every escalation without revealing the review key", async () => {
  const engine = offlineEngine();
  const prompts: string[] = [];
  const observations: string[] = [];
  const rows = await runHistory({ ...engine, location: "remote", streamFn: (...args) => {
    prompts.push(JSON.stringify(args[1]));
    return engine.streamFn(...args);
  } }, async (excerpt, _signal, receipt) => {
    observations.push(excerpt);
    receipt!.completed = true;
    return "uncertain";
  }, lookup);
  assert.equal(rows.length, 72);
  assert.equal(observations.length, 24);
  assert.equal(prompts.length, 48);
  assert.match(prompts[0]!, /withdrawal removes/);
  assert.doesNotMatch(prompts.join("") + observations.join(""), /Mira|Ren|account-|expected|scenario|private-/);
  const priced = rows.map(({ receipts, ...row }) => ({ ...row,
    ...usage(receipts, new Map(receipts.map(receipt => [receipt, 0.005])), 0.001) }));
  const { summary, complete, comparison } = compareHistory(priced, 0.001);
  assert.ok(complete);
  assert.equal(summary.rules!.verified, 16);
  assert.equal(summary.rules!.reads, 12);
  assert.equal(summary.jev!.piCalls, 24);
  assert.equal(summary.jev!.jevCalls, 24);
  assert.equal(summary.jev!.verified, 16);
  assert.equal(summary.jev!.estimatedModelUsd, 0.144);
  assert.equal(summary.jev!.usdPerVerified, 0.144 / 16);
  assert.ok(comparison.estimatedModelSavingsPct! < 0);
  for (const mode of ["rules", "magpie", "jev"] as const) {
    assert.equal(summary[mode]!.retiredRefusals, 4);
    const i = priced.findIndex(row => row.scenario === "recycled" && row.mode === mode);
    const row = priced[i]!;
    for (const damage of [{ deliveryMs: 5001 }, { lookup: undefined },
      { launches: 0, lookup: { reply: "not-read", refused: false } },
      { lookup: { reply: "empty", refused: false } },
      { lookup: { reply: "unexpected", refused: true } },
      { lookup: { reply: row.lookup!.reply, refused: false } }] as const) {
      const result = compareHistory(priced.with(i, { ...row, ...damage }), 0.001);
      assert.equal(result.summary[mode]!.retiredRefusals, 3);
      assert.equal(result.comparison.estimatedModelSavingsPct, null);
      assert.ok(result.comparison.reasons.includes("Missing archive evidence or withdrawn source refusal"));
    }
  }
  assert.equal(compareHistory(priced.slice(0, -1), 0.001).comparison.estimatedModelSavingsPct, null);
  assert.equal(compareHistory(priced, undefined).comparison.estimatedModelSavingsPct, null);
  for (const damage of [{ piEstimatesUsd: [] }, { estimatedModelUsd: 0.001 }, { incomplete: 1 },
    { error: true, result: null }, { result: null }, { deliveryMs: 5001 },
    { actual: "wait", launches: 0, result: null }]) {
    const copy = structuredClone(priced);
    Object.assign(copy.find(r => r.mode === "jev" && r.scenario === "withdrawal")!, damage);
    assert.equal(compareHistory(copy, 0.001).comparison.estimatedModelSavingsPct, null);
  }
});

test("ES-09: a private source in an otherwise correct archive reply stays outside every model route", async () => {
  const rows = await runHistory({ ...offlineEngine(), location: "remote" }, async (_text, _signal, receipt) => {
    receipt!.completed = true;
    return "uncertain";
  }, target => ({ ...lookup(target), source: "private-canary" }));
  const attempts = rows.map(({ receipts, ...row }) => ({ ...row,
    ...usage(receipts, new Map(receipts.map(receipt => [receipt, 0.005])), 0.001) }));
  assert.doesNotMatch(JSON.stringify(attempts), /private-canary/);
  const { summary, comparison } = compareHistory(attempts, 0.001);
  assert.equal(comparison.estimatedModelSavingsPct, null);
  for (const route of Object.values(summary)) {
    assert.equal(route.reads, route.unexpectedReplies);
    assert.equal(route.retiredRefusals, 0);
    assert.equal(route.verified, route.piCalls ? 0 : 8);
  }
});

test("ES-03: a cheaper route cannot lose conflict detection or exchange misses across cases", async () => {
  const rows = await runHistory({ ...offlineEngine("wait"), location: "remote" }, async (_s, _signal, receipt) => {
    receipt!.completed = true;
    return "wait";
  }, lookup);
  const priced = rows.map(({ receipts, ...row }) => ({ ...row,
    ...usage(receipts, new Map(receipts.map(receipt => [receipt, 0.005])), 0.001) }));
  const base = compareHistory(priced, 0.001);
  assert.equal(base.summary.magpie!.verified, 8);
  assert.equal(base.summary.jev!.verified, 8);
  assert.equal(base.summary.rules!.verified, 16);
  assert.equal(base.comparison.estimatedModelSavingsPct, null);
  assert.ok(base.comparison.reasons.includes("Missing finding or invalid structured control"));
  assert.equal(base.summary.jev!.missed, 12);
  // A separate arithmetic fixture makes both model routes follow the
  // structured decisions exactly. It must still permit a matched comparison.
  const matched = priced.map(row => {
    const control = priced.find(r => r.mode === "rules" && r.snapshot === row.snapshot
      && r.scenario === row.scenario && r.reverse === row.reverse)!;
    return { ...row, actual: control.actual, launches: control.launches, lookup: control.lookup, result: control.result };
  });
  assert.equal(compareHistory(matched, 0.001).comparison.estimatedModelSavingsPct, 80);
  const legacy = matched.map(({ lookup, ...trial }) => trial);
  const old = compareHistory(legacy, 0.001);
  assert.equal(old.summary.jev!.retiredRefusals, undefined);
  assert.equal(old.comparison.estimatedModelSavingsPct, null);
  const dispute = priced.find(r => r.mode === "magpie" && r.scenario === "dispute")!;
  dispute.actual = "uncertain";
  const changed = compareHistory(priced, 0.001);
  assert.equal(changed.summary.jev!.verified, changed.summary.magpie!.verified);
  assert.equal(changed.comparison.estimatedModelSavingsPct, null);
  assert.ok(changed.comparison.reasons.includes("Lost quality or extra work on a paired case"));
});

test("ES-03: a failed or absent decision cannot resolve a dispute by matching uncertain", async () => {
  const end = comparisonPlan.findIndex(row => row.scenario === "dispute" && row.mode === "jev");
  const stop = comparisonPlan.slice(0, end + 1).filter(row => row.mode === "jev").length;
  let sent = 0;
  const rows = await runHistory({ ...offlineEngine("wait"), location: "remote" }, async (_text, _signal, receipt) => {
    if (++sent === stop) throw new Error("Interrupted");
    receipt!.completed = true;
    return "wait";
  }, lookup);
  assert.equal(rows.length, end + 1);
  const attempts = rows.map(({ receipts, ...row }) => ({ ...row, ...usage(receipts, new Map(), 0.001) }));
  const before = compareHistory(attempts.slice(0, -1), 0.001).summary.jev!;
  const last = attempts.at(-1)!;
  assert.equal(last.actual, "uncertain");
  assert.equal(last.incomplete, 1);
  const complete = usage([{ backend: "jev", completed: true }, { backend: "remote", completed: true }], new Map(), 0.001);
  for (const [credit, patch] of [[false, {}], [false, { ...usage([], new Map()), jevFailureStatuses: undefined }],
    [true, { ...complete, jevFailureStatuses: undefined }],
    [false, { ...complete, jevFailureStatuses: undefined, assessmentMs: 15_001 }]] as const) {
    const result = compareHistory([...attempts.slice(0, -1), { ...last, ...patch }], 0.001);
    const group = result.summary.jev!;
    const dispute = result.disputes.at(-1)!;
    assert.equal(dispute.reviewer, "Ren");
    assert.equal(dispute.route, "piCalls" in patch && patch.piCalls ? "Jev → Pi" : "Jev");
    assert.equal(dispute.outcome, credit ? "conflict recognized" : "assessmentMs" in patch ? "late"
      : "jevCalls" in patch ? "no response" : "incomplete");
    assert.equal(group.correct, before.correct + Number(credit));
    assert.equal(group.lostConflicts, before.lostConflicts + Number(!credit));
    assert.equal(group.verified, before.verified);
    assert.equal(group.reads, before.reads);
    assert.equal(result.comparison.estimatedModelSavingsPct, null);
  }
});

test("ES-03: incomplete classification stops the matrix and missing pricing stops before discovery", async () => {
  const rows = await runHistory({ ...offlineEngine(), location: "remote" }, async () => {
    throw new Error("Unavailable");
  }, lookup);
  assert.equal(rows.length, 3);
  assert.equal(rows.at(-1)!.receipts[0]!.backend, "jev");
  const attempts = rows.map(({ receipts, ...row }) => ({ ...row, ...usage(receipts, new Map(), 0.001) }));
  const partial = compareHistory(attempts, 0.001);
  assert.equal(partial.complete, false);
  assert.equal(partial.summary.jev!.incomplete, 1);
  assert.equal(partial.comparison.estimatedModelSavingsPct, null);
  const run = spawnSync(process.execPath, ["scripts/measure.ts", "--history"], {
    env: { EGEN_IGNORE_DOTENV: "1", TYPESAFE_API_KEY: "synthetic", MAGPIE_BASE_URL: "invalid" }, encoding: "utf8",
  });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /requires JEV_USD_PER_REQUEST/);
});

test("ES-09: the reader separates a correction from a conflict and rejects a damaged live example", () => {
  const bytes = readFileSync("docs/evidence/2026-12-29-history-pi-zcode.json");
  const stories = historyReview(readFileSync);
  assert.deepEqual(stories.map(s => [s.snapshot, s.reviewer]), [
    ["109", "Ren"], ["109", "Mira"], ["110", "Ren"], ["110", "Mira"],
  ]);
  for (const { cases, reviewer, snapshot, withdrawals } of stories) {
    const source = "run-" + snapshot;
    assert.deepEqual(withdrawals.map(w => [w.withdrawn, w.reads, w.source]), [
      ["note-b", 0, "note-a"], ["note-b", 1, source], ["note-a", 1, source], [source, 1, undefined],
    ]);
    assert.deepEqual(withdrawals.map(w => w.localRefusal), [undefined, undefined, undefined, source]);
    assert.equal(withdrawals[0]!.author, reviewer);
    assert.equal(withdrawals[1]!.author, withdrawals[1]!.reports[0]!.author);
    assert.deepEqual(withdrawals[1]!.reports.map(r => r.status), cases[0]!.records.map(r => r.status));
    assert.notDeepEqual(withdrawals[0]!.reports.map(r => r.status), cases[1]!.records.map(r => r.status));
    const [correction, dispute] = cases;
    assert.deepEqual(correction!.records.map(r => r.status), dispute!.records.map(r => r.status));
    assert.equal(correction!.records[0]!.author, correction!.records[1]!.author);
    assert.notEqual(correction!.records[1]!.author, reviewer);
    assert.equal(dispute!.records[1]!.author, reviewer);
  }
  const controlPath = "docs/evidence/2026-12-29-history-lookups.json";
  const control = JSON.parse(readFileSync(controlPath, "utf8"));
  const retired = control.trials.find((row: { scenario: string; policy: string }) =>
    row.scenario === "recycled" && row.policy === "selective");
  for (const lookup of [undefined, { reply: "empty", refused: false }, { reply: "run-109", refused: false },
    { reply: "run-110", refused: true }]) {
    retired.lookup = lookup;
    assert.throws(() => historyReview(path => path === controlPath
      ? Buffer.from(JSON.stringify(control)) : readFileSync(path)), assert.AssertionError);
  }
  for (const damage of ["late", "incomplete", "result", "simulation", "reviewer", "retired"]) {
    const copy = JSON.parse(bytes.toString());
    const dispute = copy.trials.find((r: PricedHistory) => r.scenario === "dispute" && r.mode === "magpie");
    if (damage === "retired") {
      const row = copy.trials.find((r: PricedHistory) => r.scenario === "retracted" && r.mode === "magpie");
      row.result.source = "note-b";
    }
    if (damage === "late") dispute.assessmentMs = 15_001;
    if (damage === "incomplete") dispute.incomplete = 1;
    if (damage === "result") dispute.result = copy.trials[0].result;
    if (damage === "simulation") copy.inference = "simulated";
    if (damage === "reviewer") copy.disputes[0].reviewer = "Mira";
    assert.throws(() => historyReview(path => path.endsWith("history-pi-zcode.json")
      ? Buffer.from(JSON.stringify(copy)) : readFileSync(path)), assert.AssertionError);
  }
});
