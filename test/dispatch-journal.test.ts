import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { DispatchJournal } from "../src/dispatch-journal.ts";
import { DurableRoom } from "../src/durable-room.ts";
import { localAdapter } from "../src/local-adapter.ts";
import { AgentMemory } from "../src/memory.ts";
import { actions } from "../src/security.ts";

const identity = { owner: "Bo", agent: "Ren", membership: "m1", space: "release", thread: "offline", version: 1 };

test("ES-17, ES-19: a pending ID survives only within its private binding and stays out of note recall", t => {
  const root = mkdtempSync(join(tmpdir(), "egen-private-id-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, "private.db");
  const first = new DispatchJournal(file, identity);
  const id = first.prepare("clean", 1);
  first.close();
  for (const changed of [{ owner: "Amy" }, { agent: "Pat" }, { membership: "m2" },
    { space: "another" }, { thread: "next" }, { version: 2 }]) {
    const other = new DispatchJournal(file, { ...identity, ...changed });
    assert.equal(other.pending("clean", 1), undefined);
    assert.equal(other.clear("clean", 1, id), false);
    other.close();
  }
  const memory = new AgentMemory(file, identity);
  assert.deepEqual(memory.recall(identity.thread), []);
  memory.close();
  const reopened = new DispatchJournal(file, identity);
  const concurrent = new DispatchJournal(file, identity);
  t.after(() => { reopened.close(); concurrent.close(); });
  assert.equal(reopened.pending("clean", 1), id);
  assert.equal(concurrent.prepare("clean", 1), id);
  assert.equal(reopened.pending("clean", 2), undefined);
  assert.equal(reopened.pending("workaround", 1), undefined);
  assert.throws(() => reopened.prepare("clean", 0));
  assert.equal(concurrent.clear("clean", 1, id), true);
  const next = reopened.prepare("clean", 1);
  assert.notEqual(id, next);
  assert.equal(concurrent.clear("clean", 1, id), false);
  assert.equal(reopened.pending("clean", 1), next);
});

test("ES-06, ES-07, ES-19, ES-20: exact receipt lookup cannot spend an approval or cross bindings", t => {
  const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
  t.after(() => room.close());
  const grant = { actions, runs: 1, modelCalls: 0, backends: [] };
  room.join("Ren", "Bo", grant);
  room.join("Pat", "Amy", grant);
  function connect(name: string) {
    const port = localAdapter(room.member(name));
    return port.connect(port.ticket)!;
  }
  const actor = connect("Ren"), peer = connect("Pat");
  const owner = room.owner("Ren", "Bo");
  const claim = { type: "claim", scope: "clean", generation: 0 };
  const command = { type: "dispatch", scope: "clean", generation: 1 };
  const lookup = { type: "receipt", id: "operation", command };
  const send = { ...lookup, type: "send" };
  const refused = { type: "refused" };
  assert.equal(actor.request({ type: "send", id: "held", command: claim }).type, "recorded");
  assert.deepEqual(actor.request(lookup), refused);
  assert.deepEqual(owner.pending(), []);
  assert.deepEqual(actor.request(send), refused);
  owner.decide(owner.pending()[0]!.id, "allow-once");
  const before = room.view();
  assert.deepEqual(actor.request(lookup), refused);
  assert.deepEqual(room.view(), before);
  assert.equal(owner.usage().reserved, 0);
  const receipt = actor.request(send);
  assert.equal(receipt.type, "recorded");
  const live = connect("Ren");
  assert.deepEqual(live.request(lookup), receipt);
  for (const invalid of [{ id: "other" }, { actor: "Ren" }, { command: { ...command, generation: 2 } },
    { command: { ...command, scope: "workaround" } }, { command: claim, id: "held" }]) {
    assert.deepEqual(live.request({ ...lookup, ...invalid }), refused);
  }
  assert.deepEqual(actor.request(lookup), refused);
  assert.deepEqual(peer.request(lookup), refused);
  room.resolve("c1", "completed");
  room.reconcile("c1");
  assert.deepEqual(live.request(lookup), receipt);
  owner.revise(grant);
  assert.deepEqual(live.request(lookup), refused);
  assert.deepEqual(connect("Ren").request(lookup), refused);
  assert.deepEqual(owner.usage(), { reserved: 0, spent: 1, calls: 0 });
  assert.equal(room.executions, 1);
});

test("The recovery comparison separates delivery from correlation and rejects missing or mischarged cases", async () => {
  const { readFileSync } = await import("node:fs");
  const { receiptResults, receiptDeadline } = await import("../scripts/receipt-metrics.ts");
  const { trials } = JSON.parse(readFileSync("docs/evidence/2026-12-27-receipt-recovery.json", "utf8"));
  assert.equal(receiptResults(trials).complete, true);
  assert.equal(receiptResults(trials.slice(0, -1)).complete, false);
  assert.throws(() => receiptResults([trials[1], ...trials.slice(1)]));
  for (const change of [{ writerSpent: 0, reviewerSpent: 2 }, { executions: 3 }, { reservedAtLookup: 0 },
    { calls: 1 }, { deniedReads: 2 }, { wallMs: receiptDeadline + 1 }]) {
    const copy = structuredClone(trials);
    Object.assign(copy[1], change);
    const retest = receiptResults(copy);
    assert.equal(retest.complete, false);
    assert.equal(retest.summary.journal!.verified, 3);
    assert.equal(retest.summary.journal!.missed, 1);
  }
  const lost = structuredClone(trials);
  lost[1].recovered = false;
  const result = receiptResults(lost);
  assert.equal(result.complete, false);
  assert.equal(result.summary.journal!.verified, 4);
  assert.equal(result.summary.journal!.exact, 3);
  const failure = { ...trials[1], interrupted: "recovery" };
  const partial = receiptResults([trials[0], failure]);
  assert.equal(partial.complete, false);
  assert.equal(partial.summary.journal!.charges, null);
  assert.throws(() => receiptResults([trials[0], failure, ...trials.slice(2)]));
});
