import assert from "node:assert/strict";
import test from "node:test";
import { InspectionThread } from "../src/inspection-thread.ts";
import type { CheckResult } from "../src/check-evidence.ts";
import { packet } from "../scripts/finding-trial.ts";

const initial = packet("A2").parsed;
const failure: CheckResult = { ...initial.required, source: "run-102", status: "failed" };
const active = () => true;
const peer = { name: "Mira", active, allowed: active, inspect: async () => failure };

test("ES-06: the public offer expires before launch and its old handle cannot displace a volunteer", async () => {
  let time = 10;
  const thread = new InspectionThread(initial, 3, () => time);
  const first = thread.bind(peer);
  const second = thread.bind({ ...peer, name: "Ren" });
  const stale = first.volunteer()!;
  const view = second.read()!;
  assert.deepEqual(view.commitment, { holder: "Mira", reviewAt: 13, state: "offered" });
  view.records.push(failure);
  assert.equal(second.volunteer(), undefined);
  time = 13;
  assert.equal(second.read()!.commitment, null);
  const fresh = second.volunteer()!;
  assert.equal(stale.release(), false);
  assert.equal(await stale.start(), false);
  assert.equal(await fresh.start(), true);
  assert.equal(await fresh.start(), false);
  assert.equal(first.volunteer(), undefined);
  assert.deepEqual(thread.view().records, [...initial.records, failure]);
});

for (const change of ["leave", "revoke", "deny", "review"] as const) {
  test("ES-07, ES-19: one live reader until a terminal result after " + change, async () => {
    let member = true, permitted = true, time = 0, reads = 0;
    const thread = new InspectionThread(initial, 1, () => time);
    let finish!: () => void;
    const first = thread.bind({ name: "Ren", active: () => member, allowed: () => permitted, inspect: () => {
      reads++;
      return new Promise(resolve => { finish = () => resolve({ ...failure, privateNote: "secret" } as CheckResult); });
    } });
    const second = thread.bind(peer);
    const offer = first.volunteer()!;
    const pending = offer.start();
    if (change === "leave") first.leave();
    if (change === "revoke") member = false;
    if (change === "deny") permitted = false;
    time = 2;
    assert.equal(second.read()!.commitment?.state, "reading");
    assert.equal(second.volunteer(), undefined);
    assert.equal(offer.release(), false);
    assert.equal(await offer.start(), false);
    assert.equal(reads, 1);
    finish();
    assert.equal(await pending, change === "review");
    assert.equal(second.read()!.commitment, null);
    if (change !== "review") {
      assert.deepEqual(thread.view().records, initial.records);
      assert.equal(first.volunteer(), undefined);
      assert.equal(await second.volunteer()!.start(), true);
    }
    assert.deepEqual(thread.view().records, [...initial.records, failure]);
  });
}

test("ES-09: missing, failed, stale and mismatched lookups leave the gap open", async () => {
  const thread = new InspectionThread(initial, 5_000);
  const second = thread.bind(peer);
  for (const result of [undefined, { ...failure, snapshot: "101" }, { ...failure, target: "x86" },
    { ...failure, source: "public-1" }]) {
    const actor = thread.bind({ ...peer, name: "Ren", inspect: async () => result });
    assert.equal(await actor.volunteer()!.start(), false);
    assert.deepEqual(thread.view().records, initial.records);
  }
  const actor = thread.bind({ ...peer, name: "Kai", inspect: async () => { throw new Error("Read failed"); } });
  await assert.rejects(actor.volunteer()!.start(), /Read failed/);
  assert.equal(await second.volunteer()!.start(), true);
  assert.equal(new InspectionThread(packet("A1").parsed, 100).bind(peer).volunteer(), undefined);
});

test("ES-06, ES-07: the offer cannot survive loss of authority before execution", async () => {
  let allowed = true, calls = 0;
  const thread = new InspectionThread(initial, 1000);
  const first = thread.bind({ name: "Ren", active, allowed: () => allowed, inspect: async () => {
    calls++;
    return failure;
  } });
  const offer = first.volunteer()!;
  allowed = false;
  assert.equal(await offer.start(), false);
  assert.equal(calls, 0);
  assert.equal(first.volunteer(), undefined);
  assert.equal(thread.view().commitment, null);
  assert.equal(await thread.bind(peer).volunteer()!.start(), true);
});

test("ES-04, ES-19: private fields attached to input records never reach a peer or reader", async () => {
  const annotated = {
    privateNote: "private-marker",
    required: { ...initial.required, judgment: "private-marker" },
    records: initial.records.map(r => ({ ...r, privateNote: "private-marker" })),
  };
  const thread = new InspectionThread(annotated, 5000);
  let received;
  const client = thread.bind({ ...peer, inspect: async scope => {
    received = scope;
    return { ...failure, privateNote: "private-marker" };
  } });
  const offer = client.volunteer()!;
  assert.doesNotMatch(JSON.stringify(thread.view()), /private-marker/);
  assert.equal(await offer.start(), true);
  assert.deepEqual(received, initial.required);
  assert.deepEqual(thread.view().records, [...initial.records, failure]);
});
