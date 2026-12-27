import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { CheckHistory, currentEvidence, historyExcerpt, reviewSource } from "../src/check-history.ts";
import { reviewHistory } from "../src/history-review.ts";
import { InnerWorld, type Receipt } from "../src/inner-world.ts";
import { AgentMemory } from "../src/memory.ts";
import { recallsWithdrawal, rememberWithdrawal } from "../src/withdrawal-memory.ts";
import { withdrawalResults, type WithdrawalRow } from "../scripts/withdrawal-metrics.ts";
import { withdrawalTrial } from "../scripts/withdrawal-trial.ts";
import { offlineEngine } from "../src/simulation.ts";

const required = { operation: "Captions", revision: "Quartz 2", target: "Italian", snapshot: "109" };
const prior = { ...required, source: "run-109", status: "failed" as const };
const alternative = { ...required, source: "draft", status: "passed" as const };
const identity = { agent: "Mira", owner: "Ada", membership: "first", space: "checks" };

function setup() {
  const grants = new Map(["Mira", "Ren"].map(name => [name,
    { version: name + "-private", mayCite: () => true, mayInspect: true, mayWithdraw: true }]));
  const history = new CheckHistory(required, name => grants.get(name));
  return { grants, reader: history.bind("Mira"), author: history.bind("Ren") };
}

test("ES-17: a retained withdrawal survives reopening, stays private and cannot return after forgetting", t => {
  const dir = mkdtempSync(join(tmpdir(), "egen-memory-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "notes.db");
  const { author, reader } = setup();
  assert.ok(author.report(prior));
  assert.ok(author.withdraw(prior.source));
  const view = reader.read()!;
  const first = new AgentMemory(file, identity);
  const id = rememberWithdrawal(first, view)!;
  assert.ok(id);
  first.close();
  const book = new AgentMemory(file, identity);
  t.after(() => book.close());
  assert.ok(recallsWithdrawal(book, reader, prior.source));
  assert.equal(recallsWithdrawal(book, reader, "different"), false);
  for (const change of [{ owner: "Bo" }, { membership: "second" }, { space: "other" }, { agent: "Ren" }]) {
    const other = new AgentMemory(file, { ...identity, ...change });
    try { assert.equal(recallsWithdrawal(other, reader, prior.source), false); }
    finally { other.close(); }
  }
  assert.ok(book.forget(id));
  assert.equal(rememberWithdrawal(book, view), undefined);
  assert.equal(recallsWithdrawal(book, reader, prior.source), false);
  assert.deepEqual(reader.read(), view);
  assert.ok(reader.evidence(prior.source)?.retired);
  assert.doesNotMatch(historyExcerpt(view), /private|withdrawal-|Mira|Ren|history/);
});

test("ES-09: an equal-length log, a new report and a grant change invalidate the private wait", t => {
  const book = new AgentMemory(":memory:", identity);
  t.after(() => book.close());
  const { reader, author, grants } = setup();
  assert.ok(author.report(prior) && author.withdraw(prior.source));
  assert.ok(rememberWithdrawal(book, reader.read()!));
  const rebuilt = setup();
  assert.ok(rebuilt.author.report(alternative) && rebuilt.author.report(prior, alternative.source));
  assert.equal(rebuilt.reader.head()?.sequence, reader.head()?.sequence);
  assert.equal(recallsWithdrawal(book, rebuilt.reader, prior.source), false);
  const old = reader.head()!;
  const changed = structuredClone(old);
  changed.required.snapshot = "112";
  assert.equal(recallsWithdrawal(book, reader, prior.source, changed), false);
  assert.equal(recallsWithdrawal(book, reader, prior.source, old), true);
  assert.equal(reviewSource(rebuilt.reader, old, prior.source, () => prior), undefined);
  assert.ok(author.report(alternative));
  assert.equal(recallsWithdrawal(book, reader, prior.source), false);
  assert.equal(reviewSource(reader, old, prior.source, () => prior), undefined);
  assert.equal(reviewSource(reader, reader.head()!, prior.source, () => prior)?.kind, "cite");
  grants.delete("Mira");
  assert.equal(reader.head(), undefined);
  assert.equal(reader.evidence(prior.source), undefined);
  assert.equal(recallsWithdrawal(book, reader, prior.source), false);
});

test("ES-04, ES-14: current facts agree with the log without hiding another owner's dissent", () => {
  const { author, reader } = setup();
  const compare = () => {
    const { records, retired } = currentEvidence(reader.read()!);
    for (const source of [prior.source, alternative.source, "replacement"]) {
      const state = reader.evidence(source)!;
      assert.deepEqual(state, author.evidence(source));
      assert.deepEqual(state.records, records);
      assert.equal(state.retired, retired.has(source));
      assert.doesNotMatch(JSON.stringify(state), /private|Mira|Ren/);
      state.records.length = 0;
      assert.deepEqual(reader.evidence(source)!.records, records);
    }
  };
  compare();
  assert.ok(author.report(prior));
  assert.ok(reader.report(alternative));
  compare();
  assert.equal(reviewSource(reader, reader.head()!, prior.source, () => prior)?.kind, "disputed");
  assert.ok(reader.report({ ...prior, source: "replacement" }, alternative.source));
  compare();
  assert.ok(author.withdraw(prior.source));
  compare();
  const book = new AgentMemory(":memory:", identity);
  try { assert.equal(rememberWithdrawal(book, reader.read()!), undefined); }
  finally { book.close(); }
});

test("ES-07, ES-19: skipping an empty response cannot revive stale work or duplicate a launch", () => {
  for (const change of ["stable", "before", "after", "during", "revoke", "forged", "denied"]) {
    const { reader, author, grants } = setup();
    const request = reader.head()!;
    const edit = () => assert.ok(author.report(prior) && author.withdraw(prior.source));
    if (change === "before") edit();
    if (change === "forged") request.required.target = "French";
    if (change === "denied") grants.get("Mira")!.mayInspect = false;
    let calls = 0;
    const review = reviewSource({ ...reader, evidence: () => assert.fail("Unexpected public read") },
      request, prior.source, () => {
        calls++;
        if (change === "during") edit();
        return prior;
      });
    if (change === "after") edit();
    if (change === "revoke") grants.delete("Mira");
    if (review?.kind === "inspect") {
      assert.deepEqual(review.run(), change === "stable" ? prior : undefined);
      assert.equal(review.run(), undefined);
    }
    assert.equal(calls, Number(change === "stable" || change === "during"));
  }
});

test("ES-03: a different log with the same public excerpt cannot inherit a pending escalation", async t => {
  const first = setup(), second = setup();
  for (const { author } of [first, second]) assert.ok(author.report(prior) && author.withdraw(prior.source));
  assert.equal(historyExcerpt(first.reader.read()!), historyExcerpt(second.reader.read()!));
  const memory = new AgentMemory(":memory:", identity);
  t.after(() => memory.close());
  let current = first.reader;
  const inner = new InnerWorld(memory, { pi: { ...offlineEngine(), location: "remote" }, jev: async () => {
    current = second.reader;
    return "uncertain";
  } });
  const receipts: Receipt[] = [];
  assert.equal(await reviewHistory(() => current.read(), () => true, inner,
    { valid: () => true, reserve: () => true, blocked() {} }, receipts), "uncertain");
  assert.deepEqual(receipts.map(r => r.backend), ["jev"]);
});

test("ES-09, ES-17: acquisition, rechecks and stale refusals stay visible in both comparisons", () => {
  const read = (name: string): WithdrawalRow[] =>
    JSON.parse(readFileSync("docs/evidence/2026-12-27-withdrawal-" + name + ".json", "utf8")).trials;
  const rows = read("transfer"), followup = read("header");
  const { complete, summary } = withdrawalResults(rows);
  assert.ok(complete);
  for (const policy of ["fresh", "retained", "forgotten", "direct", "replay"]) {
    const all = summary[policy + "-all"]!, unseen = summary[policy + "-new"]!;
    assert.deepEqual([all.verified, all.acquisition, all.launches, all.evidenceReads + all.rechecks], [20, 28, 40, 28]);
    assert.deepEqual([unseen.verified, unseen.launches, unseen.recalled], [12, 24, 0]);
  }
  assert.equal(summary["blind-all"]!.staleRefusals, 16);
  assert.equal(summary["blind-all"]!.missedDisputes, 4);
  const second = withdrawalResults(followup, true);
  assert.ok(second.complete);
  assert.equal(second.summary["header-all"]!.evidenceReads, 16);
  assert.equal(second.summary["header-new"]!.evidenceReads, 0);
  assert.equal(withdrawalResults(rows.slice(0, -1)).complete, false);
  assert.throws(() => withdrawalResults(rows.slice(1)));
  for (const edit of [{ acquisition: 0 }, { wallUs: 5000001 }, { launches: 0 }, { result: prior },
    { recalled: true }, { evidenceReads: 0 }, { disposition: "decline" }]) {
    const copy = structuredClone(rows);
    Object.assign(copy.find(r => r.policy === "retained" && r.scenario === "snapshot")!, edit);
    assert.equal(withdrawalResults(copy).complete, false);
  }
  const i = rows.findIndex(r => r.policy === "retained" && r.scenario === "same");
  rows[i]!.rechecks = 0;
  assert.equal(withdrawalResults(rows).complete, false);
});

test("ES-17: a real second-session inspection accepts a reused source on a new snapshot", () => {
  const row = withdrawalTrial({ policy: "retained", scenario: "snapshot", initial: "109", reverse: true });
  assert.deepEqual(row.result, { ...prior, snapshot: "112", status: "passed" });
  assert.equal(row.acquisition + row.launches, 2);
});
