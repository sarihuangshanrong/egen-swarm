import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { packet } from "../scripts/finding-trial.ts";
import { findingDeadlineMs } from "../scripts/finding-metrics.ts";
import { isolatedResults, type IsolatedRow } from "../scripts/isolated-metrics.ts";
import { isolatedTrial } from "../scripts/isolated-trial.ts";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { prepareQuestion, proposeInspection, type PublicTurn } from "../src/inspection-peer.ts";
import { inspectionAdapter } from "../src/local-adapter.ts";

const initial = packet("B1").parsed;
const pair = () => generateKeyPairSync("ed25519");

test("ES-04, ES-08: a delayed draft is confined to one public opening and stays voluntary", () => {
  const turn: PublicTurn = { thread: "a", members: ["Mira", "Ren"], turn: 9,
    notice: { thread: "hours", event: "e1", until: 11 },
    view: { ...initial, generation: 0, commitment: null, reply: { revision: 1, generation: 0, position: "open" } } };
  const options = { willing: true, useNotice: true, reconsider: true };
  assert.equal(prepareQuestion(turn, { ...options, willing: false }), undefined);
  const next = { ...turn, turn: 10 };
  const ask = prepareQuestion(turn, options)!;
  assert.equal(ask(turn), undefined);
  assert.equal(ask({ ...next, thread: "b" }), undefined);
  assert.equal(ask({ ...next, view: { ...turn.view, ...packet("A2").parsed } }), undefined);
  assert.equal(ask({ ...next, view: { ...turn.view, generation: 1 } }), undefined);
  assert.equal(ask({ ...next, view: { ...turn.view, reply: { ...turn.view.reply!, revision: 2 } } }), undefined);
  assert.equal(ask({ ...turn, notice: { thread: "other", event: "e2", until: 10 } }), undefined);
  assert.deepEqual(ask({ ...turn, members: ["Mira"] }), { type: "ask", revision: 1 });
  assert.equal(ask(next), undefined);
  assert.equal(proposeInspection(turn.view, true), undefined);
  const released = { ...turn.view, reply: { ...turn.view.reply!, position: "offered" as const } };
  assert.equal(proposeInspection(released, false), undefined);
  assert.deepEqual(proposeInspection(released, true), { type: "volunteer", revision: 1 });
});

test("ES-07, ES-19: inspection proofs are scoped and never grant another member's actions", t => {
  const active = new Set(["Mira", "Ren", "Ada"]);
  const host = new InspectionJournal(":memory:", "checks", initial, member =>
    active.has(member) ? { payer: member, version: "1", ask: true, answerScope: member === "Ada" } : undefined);
  t.after(() => host.close());
  assert.ok(host.linkReply(1, 0, "open"));
  const keys = pair(), other = pair();
  const adapter = inspectionAdapter(host.bind("Mira"), keys.publicKey, findingDeadlineMs);
  const proof = (ticket: string, signer = keys, purpose = "inspection") =>
    sign(null, Buffer.from("Egen Swarm local " + purpose + " v1/" + ticket), signer.privateKey).toString("hex");
  const ticket = adapter.ticket;
  assert.equal(adapter.connect(ticket, proof(ticket, other)), undefined);
  assert.equal(adapter.connect(ticket, proof(ticket, keys, "member")), undefined);
  const first = adapter.connect(ticket, proof(ticket))!;
  const session = adapter.connect(first.ticket, proof(first.ticket))!;
  const refused = { type: "refused" };
  const ask = { type: "ask", revision: 1 };
  assert.deepEqual(first.request(ask), refused);
  for (const input of [null, { ...ask, member: "Ren" }, { ...ask, grant: true }, { type: "volunteer" },
    { type: "settle", id: "1" }, { type: "answerScope", revision: 1 }, { ...ask, revision: "1" }]) {
    assert.deepEqual(session.request(input), refused);
  }
  assert.equal(session.request(ask).type, "posted");
  assert.equal(host.bind("Ren").questions()?.[0]?.askedBy, "Mira");
  assert.ok(host.bind("Ada").answerScope(1, "confirmed"));
  const offered = session.request({ type: "volunteer", revision: 1 });
  assert.equal(offered.type, "offered");
  const start = { type: "start", id: offered.id };
  assert.equal(host.bind("Ren").start(offered.id), undefined);
  assert.equal(session.request({ ...start, type: "release" }).type, "released");
  assert.deepEqual(session.request(start), refused);
  active.delete("Mira");
  assert.deepEqual(session.request({ type: "read" }), refused);
  assert.equal(adapter.connect(session.ticket, proof(session.ticket)), undefined);
  assert.equal(host.reserved("Mira"), false);
});

test("ES-09: isolation, retries, failed work and exact evidence remain part of qualification", () => {
  const rows: IsolatedRow[] = JSON.parse(readFileSync("docs/evidence/2026-12-27-isolated-questions.json", "utf8")).trials;
  const { complete, summary } = isolatedResults(rows);
  assert.ok(complete);
  assert.deepEqual(["immediate", "notice", "mixed", "recheck"].map(policy => {
    const s = summary[policy + "-all"]!;
    return [s.qualified, s.posts, s.missed, s.refusedStale];
  }), [[24, 32, 0, 16], [16, 24, 8, 0], [20, 28, 4, 16], [24, 32, 0, 16]]);
  assert.equal(isolatedResults(rows.slice(0, -1)).complete, false);
  assert.throws(() => isolatedResults(rows.slice(1)));
  for (const edit of [{ denied: 3 }, { refusedReplays: 1 }, { proofs: 1 }, { offers: 1 }, { startRetries: 0 },
    { postRetries: 0 }, { wallUs: 5000001 }, { launches: 2 }, { result: { ...rows[0]!.result, snapshot: "110" } }]) {
    const copy = structuredClone(rows);
    Object.assign(copy[0]!, edit);
    const rescored = isolatedResults(copy);
    assert.equal(rescored.complete, false);
    assert.equal(rescored.summary["immediate-all"]!.unitsPerQualified, ("launches" in edit ? 25 : 24) / 23);
  }
  rows[0]!.interrupted = true;
  assert.equal(isolatedResults(rows.slice(0, 1)).summary["immediate-all"]!.unitsPerQualified, null);
  assert.throws(() => isolatedResults(rows));
});

test("ES-08: two waiting clients reconsider an updated end turn without duplicate questions", {
  skip: process.platform !== "darwin" && "Requires macOS process confinement",
}, async t => {
  for (const edit of [false, true]) {
    let early = 0, launches = 0, missed = 0;
    for (const swap of [false, true]) for (const reverse of [false, true]) {
      const row = await isolatedTrial({ scenario: "leaving", policy: "notice", revoked: false, swap, reverse }, edit);
      assert.ok(!row.interrupted && row.wallUs <= findingDeadlineMs * 1000);
      assert.equal(row.denied, 4);
      assert.equal(row.posts, 1);
      assert.equal(row.reservations, row.launches);
      assert.equal(row.result?.source, edit ? "run-111" : undefined);
      early += row.first;
      launches += row.launches;
      missed += Number(!row.first);
    }
    t.diagnostic(JSON.stringify({ edit, early, launches, missed }));
    assert.deepEqual([early, launches, missed], edit ? [4, 4, 0] : [0, 0, 4]);
  }
});
