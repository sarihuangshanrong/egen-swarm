import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { clarificationResults, type ClarificationRow } from "../scripts/clarification-metrics.ts";
import { findingDeadlineMs } from "../scripts/finding-metrics.ts";
import { packet, queryArchive } from "../scripts/finding-trial.ts";
import { openInspectionHost } from "../scripts/inspection-trial.ts";
import { clarificationAttention, InspectionJournal } from "../src/inspection-journal.ts";

const initial = packet("B1").parsed;
const grant = (name: string) => ({ payer: "private-" + name, version: "v1", ask: name !== "Reader",
  answerScope: name === "Requester" });

test("ES-04, ES-14: competing hosts publish one question and a restart cannot repeat it", async t => {
  const dir = mkdtempSync(join(tmpdir(), "clarification-"));
  const file = join(dir, "checks.sqlite");
  const open = () => new InspectionJournal(file, "archive", initial, grant);
  t.after(() => rmSync(dir, { recursive: true }));
  const before = open();
  assert.ok(before.linkReply(7, 0, "open"));
  before.close();
  const hosts = [0, 1].map(() => openInspectionHost(file, initial, findingDeadlineMs));
  try {
    const views = await Promise.all(hosts.map((h, index) => h.ask({ op: "view", index })));
    assert.deepEqual(views[0], views[1]);
    const results = await Promise.all(hosts.map((h, index) => h.ask({ op: "ask", index, revision: 7 })));
    assert.deepEqual(results.sort(), [false, true]);
  } finally {
    await Promise.all(hosts.map(h => h.close(true)));
  }
  const after = open();
  try {
    const reader = after.bind("Reader"), other = after.bind("Mira");
    assert.equal(other.ask(7), false);
    assert.equal(reader.questions()?.length, 1);
    assert.deepEqual(other.questions(), reader.questions());
    assert.doesNotMatch(JSON.stringify(reader.read()), /private-|payer|version|handle|v1/);
    assert.ok(after.bind("Requester").answerScope(7, "confirmed"));
    assert.equal(clarificationAttention(other.read(), 7), "wake");
    assert.ok(!after.reserved(grant("Mira").payer));
  } finally { after.close(); }
});

test("ES-07, ES-19: consent, changed scope, stale edits and a holder's release are separate", t => {
  let version = "old";
  const host = new InspectionJournal(":memory:", "archive", initial, name => ({ ...grant(name), version }));
  t.after(() => host.close());
  const stale = host.bind("Mira");
  assert.ok(host.linkReply(1, 0, "open"));
  version = "new";
  assert.equal(stale.ask(1), false);
  assert.equal(stale.questions(), undefined);
  assert.equal(host.bind("Reader").ask(1), false);
  const peer = host.bind("Ren"), requester = host.bind("Requester");
  assert.equal(requester.answerScope(1, "confirmed"), false);
  assert.ok(peer.ask(1));
  assert.equal(peer.answerScope(1, "confirmed"), false);
  assert.ok(host.linkReply(2, 0, "open"));
  assert.equal(host.linkReply(1, 0, "open"), false);
  assert.equal(requester.answerScope(1, "confirmed"), false);
  assert.ok(peer.ask(2));
  assert.ok(requester.answerScope(2, "changed"));
  assert.equal(requester.answerScope(2, "confirmed"), false);
  assert.equal(peer.volunteer(5000, 2), undefined);
  assert.equal(clarificationAttention(peer.read(), 2), "uncertain");
  assert.equal(peer.questions()?.length, 2);
  const original = requester.volunteer(5000)!;
  assert.equal(host.linkReply(3, 0, "open"), false);
  assert.ok(host.linkReply(3, 1, "offered"));
  assert.ok(peer.ask(3));
  assert.equal(requester.answerScope(3, "confirmed"), false);
  assert.equal(peer.release(original), false);
  assert.equal(peer.volunteer(5000, 3), undefined);
  assert.ok(requester.release(original));
  assert.equal(clarificationAttention(peer.read(), 3), "wake");
  assert.ok(peer.volunteer(5000, 3));
  assert.equal(clarificationAttention(peer.read(), 3), "wait");
});

test("ES-06, ES-09: a revised question invalidates a draft and an unstarted conditional offer", t => {
  for (const conditional of [false, true]) {
    let reservations = 0, launches = 0, replacements = 0;
    for (const timing of ["draft", "offer"]) for (const name of ["Ren", "Mira"]) {
      const start = performance.now();
      const host = new InspectionJournal(":memory:", "archive", initial, grant);
      try {
        const first = host.bind(name), other = host.bind(name === "Ren" ? "Mira" : "Ren");
        const requester = host.bind("Requester");
        assert.ok(host.linkReply(1, 0, "open") && first.ask(1) && requester.answerScope(1, "confirmed"));
        assert.equal(clarificationAttention(first.read(), 1), "wake");
        if (timing === "draft") assert.ok(host.linkReply(2, 0, "open"));
        const id = first.volunteer(findingDeadlineMs, conditional ? 1 : undefined);
        if (timing === "offer") assert.ok(host.linkReply(2, 1, "offered"));
        const target = id && first.start(id);
        if (host.reserved(grant(name).payer)) reservations++;
        if (target) {
          launches++;
          assert.ok(host.settle(id!, queryArchive(target, findingDeadlineMs)));
        }
        if (conditional) {
          if (timing === "draft") assert.equal(id, undefined);
          else assert.ok(first.release(id!));
          assert.ok(host.linkReply(3, other.read()!.generation, "open"));
          assert.ok(other.ask(3) && requester.answerScope(3, "confirmed"));
          const fresh = other.volunteer(findingDeadlineMs, 3)!;
          const check = other.start(fresh)!;
          assert.ok(check && host.settle(fresh, queryArchive(check, findingDeadlineMs)));
          assert.equal(other.read()?.records.at(-1)?.source, "run-103");
          replacements++;
        }
        assert.ok(performance.now() - start < findingDeadlineMs);
      } finally { host.close(); }
    }
    t.diagnostic(JSON.stringify({ conditional, reservations, launches, replacements }));
    assert.deepEqual([reservations, launches, replacements], conditional ? [0, 0, 4] : [4, 4, 0]);
  }
});

test("ES-09: reconstruct each response schedule and charge failed or repeated work", () => {
  const rows: ClarificationRow[] = JSON.parse(readFileSync("docs/evidence/2026-12-27-clarifications.json", "utf8")).trials;
  const { complete, summary } = clarificationResults(rows);
  assert.ok(complete);
  assert.deepEqual(["silent", "immediate", "delayed"].map(p => {
    const s = summary[p + "-all"]!;
    return [s.qualified, s.posts, s.unanswered, s.answers, s.duplicates];
  }), [[18, 0, 0, 0, 0], [36, 48, 10, 16, 0], [28, 30, 20, 8, 0]]);
  assert.equal(clarificationResults(rows.slice(0, -1)).complete, false);
  assert.throws(() => clarificationResults(rows.slice(1)));
  for (const edit of [{ scope: "changed" }, { result: null }, { posts: 2 }, { launches: 2 },
    { wallUs: 5000001 }, { result: { ...rows[0]!.result, snapshot: "101" } }]) {
    const copy = structuredClone(rows);
    Object.assign(copy[1]!, edit);
    const scored = clarificationResults(copy);
    const s = scored.summary["immediate-all"]!;
    assert.equal(scored.complete, false);
    assert.equal(s.qualified, 35);
    assert.equal(s.unitsPerQualified, ("launches" in edit ? 37 : 36) / 35);
  }
  Object.assign(rows[0]!, { interrupted: true });
  assert.equal(clarificationResults(rows.slice(0, 1)).summary["silent-all"]!.unitsPerQualified, null);
  assert.throws(() => clarificationResults(rows));
});
