import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CheckHistory, currentEvidence, historyExcerpt } from "../src/check-history.ts";
import { historyAttention, reviewHistory } from "../src/history-review.ts";
import { InnerWorld, type Receipt } from "../src/inner-world.ts";
import { AgentMemory } from "../src/memory.ts";
import { offlineEngine } from "../src/simulation.ts";
import { historyPlan, historyResults, type HistoryRow } from "../scripts/history-metrics.ts";
import { historyFixture, historyTrial } from "../scripts/history-trial.ts";

const required = { operation: "Captions", revision: "Quartz 2", target: "Italian", snapshot: "109" };
const a = { ...required, status: "passed" as const, source: "note-a" };
const b = { ...required, status: "failed" as const, source: "note-b" };
const archived = { ...b, source: "run-109" };

function setup() {
  const grants = new Map(["Mira", "Ren"].map(name => [name, {
    version: "private-" + name, mayInspect: true, mayWithdraw: true,
    mayCite: (r: typeof required & { source: string }) => r.source !== "denied",
  }]));
  const history = new CheckHistory(required, name => grants.get(name));
  return { grants, history, member: history.bind("Mira"), peer: history.bind("Ren") };
}

test("ES-04, ES-09, ES-19: only the same grant can correct or withdraw its own current citation", () => {
  const { member, peer, history, grants } = setup();
  const input = { ...a, privateText: "private marker" };
  assert.ok(member.report(input));
  input.source = "changed";
  assert.equal(peer.withdraw(a.source), false);
  assert.equal(peer.report(b, a.source), false);
  assert.equal(member.report({ ...b, snapshot: "110" }, a.source), false);
  assert.equal(member.report({ ...b, source: "denied" }, a.source), false);
  assert.equal(member.report({ ...b, source: a.source }, a.source), false);
  assert.deepEqual(currentEvidence(peer.read()!).records, [a]);
  assert.ok(member.report(b, a.source));
  assert.equal(member.withdraw(a.source), false);
  assert.ok(member.withdraw(b.source));
  assert.equal(member.report(a), false);
  const view = peer.read()!;
  assert.deepEqual(currentEvidence(view), { records: [], retired: new Set(["note-a", "note-b"]) });
  assert.equal(view.events.length, 3);
  assert.doesNotMatch(JSON.stringify(view), /private|changed/);
  view.events.length = 0;
  assert.equal(peer.read()!.events.length, 3);
  assert.ok(member.report(archived));
  grants.get("Mira")!.version = "rejoined";
  assert.equal(member.read(), undefined);
  assert.equal(history.bind("Mira").withdraw(archived.source), false);
  assert.deepEqual(currentEvidence(peer.read()!).records, [archived]);
});

test("ES-07: a stale or revoked lookup cannot publish, repeat, or import a withdrawn run", () => {
  for (const action of ["before", "during", "revoke", "retired", "wrong"]) {
    const { member, peer, grants } = setup();
    if (action === "retired") {
      assert.ok(member.report(archived));
      assert.ok(member.withdraw(archived.source));
    }
    let calls = 0, refusals = 0;
    const lookup = peer.prepareLookup(() => {
      calls++;
      if (action === "during") assert.ok(member.report(a));
      if (action === "revoke") grants.delete("Ren");
      return action === "wrong" ? { ...archived, target: "French" } : archived;
    }, false, undefined, () => { refusals++; })!;
    if (action === "before") assert.ok(member.report(a));
    assert.equal(lookup(), undefined);
    assert.equal(lookup(), undefined);
    assert.equal(calls, Number(action !== "before"));
    assert.equal(refusals, Number(action === "retired"));
  }
});

test("ES-09: another read cannot outvote a conflict and the active survivor can still be cited", () => {
  const { member, peer } = setup();
  assert.ok(member.report(a));
  assert.ok(peer.report(b));
  assert.equal(historyAttention(member.read()!), "uncertain");
  assert.equal(peer.prepareLookup(() => archived), undefined);
  assert.equal(peer.prepareLookup(() => archived, true)!(), undefined);
  assert.ok(member.withdraw(a.source));
  assert.deepEqual(currentEvidence(peer.read()!).records, [b]);
  assert.equal(historyAttention(member.read()!), "wait");
});

test("ES-03: the public histories for both owner orders hide the answer key and account data", () => {
  for (const scenario of ["correction", "withdrawal", "dispute", "survivor", "retracted", "recycled"] as const) {
    const excerpts = [false, true].map(reverse =>
      historyExcerpt(historyFixture({ snapshot: "110", scenario, reverse }).read()!));
    assert.equal(excerpts[0], excerpts[1]);
    assert.ok(excerpts[0]!.length <= 600);
    assert.doesNotMatch(excerpts[0]!, /Mira|Ren|account|correctAnswer|expected|scenario|policy|reverse|private/);
  }
});

test("ES-03, ES-19: an amendment or lost consent while Jev runs prevents obsolete Pi escalation", async t => {
  const memory = new AgentMemory(":memory:", { agent: "Ren", owner: "Bo", space: "checks", membership: "m1" });
  t.after(() => memory.close());
  for (const change of ["stable", "deny", "consent", "edit", "revoke"]) {
    const { peer, member, grants } = setup();
    let approved = change !== "deny";
    const receipts: Receipt[] = [];
    const inner = new InnerWorld(memory, { pi: { ...offlineEngine(), location: "remote" },
      jev: async (excerpt, _signal, receipt, question) => {
        assert.equal(question, "history");
        assert.equal(excerpt, historyExcerpt(peer.read()!));
        if (change === "consent") approved = false;
        if (change === "edit") member.report(a);
        if (change === "revoke") grants.delete("Ren");
        receipt!.completed = true;
        return "uncertain";
      } });
    const decision = await reviewHistory(peer.read, () => approved, inner,
      { valid: () => true, reserve: () => true, blocked() {} }, receipts);
    assert.equal(decision, change === "stable" ? "wake" : "uncertain");
    assert.deepEqual(receipts.map(r => r.backend), change === "stable" ? ["jev", "remote"] : change === "deny" ? [] : ["jev"]);
  }
});

test("ES-09: unsupported status matches, stale citations and dropped reads fail the independent review", () => {
  const rows: HistoryRow[] = JSON.parse(readFileSync("docs/evidence/2026-12-27-citation-history.json", "utf8")).trials;
  const { complete, summary } = historyResults(rows);
  assert.ok(complete);
  assert.equal(summary.latest!.wrongStatus, 0);
  assert.equal(summary.latest!.unsupported, 8);
  assert.equal(summary.flat!.unitsPerVerified, null);
  assert.equal(summary.direct!.unitsPerVerified, 1.5);
  assert.equal(summary.selective!.unitsPerVerified, 0.75);
  assert.equal(historyResults(rows.slice(0, -1)).complete, false);
  assert.throws(() => historyResults(rows.slice(1)));
  for (const edit of [{ result: a }, { result: { ...archived, source: "note-a" } }, { launches: 0 }, { wallUs: 5000001 }]) {
    const copy = structuredClone(rows);
    Object.assign(copy.find(r => r.scenario === "withdrawal" && r.policy === "selective")!, edit);
    const scores = historyResults(copy);
    assert.equal(scores.complete, false);
    assert.equal(scores.summary.selective!.verified, 15);
  }
  const i = rows.findIndex(r => r.scenario === "withdrawal" && r.policy === "selective");
  rows[i] = historyTrial(rows[i]!, () => { throw new Error("Unavailable"); });
  const scored = historyResults(rows);
  assert.equal(scored.complete, false);
  assert.equal(scored.summary.selective!.errors, 1);
  assert.equal(scored.summary.selective!.unitsPerVerified, 12 / 15);
});

test("ES-09: no reply, a stale task and an actual refusal all leave the same empty citation", () => {
  const rows: HistoryRow[] = JSON.parse(readFileSync("docs/evidence/2026-12-29-history-lookups.json", "utf8")).trials;
  const baseline = historyResults(rows);
  assert.ok(baseline.complete);
  assert.deepEqual(Object.values(baseline.summary).map(group => group.retiredRefusals), [0, 0, 4, 4]);
  for (const [i, row] of rows.entries()) {
    if (row.scenario !== "recycled" || row.policy !== "selective") continue;
    const source = "run-" + row.snapshot;
    assert.deepEqual(row.lookup, { reply: source, refused: true });
    const empty = historyTrial(row, () => undefined);
    const wrong = historyTrial(row, target => ({ ...target, source, status: "passed", target: "private marker" }));
    const failed = historyTrial(row, () => { throw new Error("private marker"); });
    assert.deepEqual([empty.lookup!.reply, wrong.lookup!.reply, failed.lookup!.reply], ["empty", "unexpected", "error"]);
    assert.doesNotMatch(JSON.stringify([empty, wrong, failed]), /private marker/);
    const { lookup, ...unobserved } = row;
    for (const change of [empty, wrong, failed, unobserved, { ...row, wallUs: 5_000_001 },
      { ...row, lookup: { reply: lookup!.reply, refused: false } }]) {
      assert.equal(change.launches, 1);
      assert.equal(change.result, null);
      const result = historyResults(rows.with(i, change));
      assert.equal(result.complete, false);
      assert.equal(result.summary.selective!.retiredRefusals, 3);
      assert.equal(result.summary.selective!.verified, 16);
    }
    for (const damage of [{ reply: row.reverse ? "other" : "private marker" }, { arbitrary: true }]) {
      const changed = { ...row, lookup: { ...row.lookup!, ...damage } } as HistoryRow;
      assert.throws(() => historyResults(rows.with(i, changed)), assert.AssertionError);
    }
  }
});

test("ES-09: all four policies preserve the cost of an unexpected source without copying it", () => {
  const rows = historyPlan.map(plan => historyTrial(plan, target => ({
    ...target, source: "private-canary", status: target.snapshot === "109" ? "failed" : "passed",
  })));
  assert.doesNotMatch(JSON.stringify(rows), /private-canary/);
  const { complete, summary } = historyResults(rows);
  assert.equal(complete, false);
  assert.equal(rows.filter(row => row.launches).length, 68);
  for (const policy of Object.values(summary)) {
    assert.equal(policy.unexpectedReplies, policy.units);
    assert.equal(policy.retiredRefusals, 0);
  }
});
