import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import test, { type TestContext } from "node:test";
import type { CheckResult } from "../src/check-evidence.ts";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { reviewAdapter } from "../src/local-adapter.ts";
import { receiverResults, type ReceiverRow } from "../scripts/receiver-metrics.ts";

const required = { snapshot: "109", operation: "Captions", revision: "Quartz 2", target: "Italian" };
const result = { ...required, source: "run-109", status: "failed" as const };

function fixture(t: TestContext) {
  let allowed = true, now = 1, launches = 0;
  const journal = new InspectionJournal(":memory:", "archive", { required, records: [] }, name =>
    name === "Mira" && !allowed ? undefined : { payer: name, version: "1", review: "share" }, () => now);
  t.after(() => journal.close());
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const peer = journal.bind("Ren");
  let resolve!: (value: CheckResult | undefined) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<CheckResult | undefined>((done, fail) => { resolve = done; reject = fail; });
  const work = { promise, resolve, reject };
  const adapter = reviewAdapter(journal.bind("Mira", 100), publicKey, 50, {
    read(target) {
      launches++;
      assert.deepEqual(target, required);
      assert.ok(journal.reserved("Mira"));
      assert.equal(peer.read()?.commitment?.state, "pending");
      return work.promise;
    },
  });
  function connect(ticket: string) {
    const value = Buffer.from("Egen Swarm local review v1/" + ticket);
    return adapter.connect(ticket, sign(null, value, privateKey).toString("hex"))!;
  }
  const session = connect(adapter.ticket);
  const held = session.request({ type: "offer", generation: 0 });
  assert.equal(held.type, "offered");
  const command = { type: "start", id: held.id };
  const read = session.request(command);
  assert.equal(read.type, "reading");
  assert.equal(session.request(command).type, "refused");
  assert.equal(launches, 1);
  assert.equal(read.take().type, "refused");
  assert.equal(peer.reviewOffer(50, 1), undefined);
  return { journal, peer, read, work, session, reconnect: () => connect(session.ticket),
    revoke() { allowed = false; }, expire() { now = 100; } };
}

test("ES-04, ES-06: pending work blocks a duplicate while peers read, then only the holder can share", async t => {
  const { read, work, peer, session, journal } = fixture(t);
  assert.deepEqual(peer.read()?.records, []);
  const privateReceipt = { ...result, notebook: "private" };
  work.resolve(privateReceipt);
  await read.ready;
  assert.doesNotMatch(JSON.stringify(read), /private|run-109|token/);
  const receipt = read.take();
  assert.equal(receipt.type, "review");
  assert.deepEqual(receipt.result, result);
  assert.equal(read.take().type, "refused");
  assert.deepEqual(peer.read()?.records, []);
  const post = { type: "share", token: receipt.token };
  assert.equal(session.request(post).type, "posted");
  assert.equal(session.request(post).type, "refused");
  assert.deepEqual(peer.read()?.records, [result]);
  assert.equal(peer.read()?.author, "Mira");
  assert.ok(!journal.reserved("Ren"));
});

test("ES-07, ES-19: loss of authority or connection before delivery discards a confirmed private result", async t => {
  for (const change of ["revoke", "expire", "reconnect", "close"] as const) {
    for (const after of [true, false]) {
      const f = fixture(t);
      const changeSession = change === "close" ? f.session.close : f[change];
      if (!after) changeSession();
      assert.equal(f.peer.read()?.commitment?.state, "pending");
      f.work.resolve(result);
      await f.read.ready;
      if (after) changeSession();
      assert.equal(f.read.take().type, "refused");
      assert.deepEqual(f.peer.read()?.records, []);
      assert.ok(f.journal.reserved("Mira"));
      assert.ok(!f.journal.reserved("Ren"));
      assert.ok(f.peer.reviewOffer(50, 1));
    }
  }
});

test("ES-07, ES-09: lost, rejected or unrelated receipts keep the original reservation across revocation", async t => {
  for (const kind of ["lost", "rejected", "wrong", "invalid"]) {
    const { read, work, journal, revoke, peer } = fixture(t);
    revoke();
    if (kind === "rejected") {
      work.reject(new Error("No exit evidence"));
      await assert.rejects(read.ready, /No exit evidence/);
    } else {
      work.resolve(kind === "lost" ? undefined : kind === "wrong" ? { ...result, snapshot: "112" } : { ...result, source: "" });
      await read.ready;
    }
    assert.equal(read.take().type, "refused");
    assert.equal(journal.discardExitedReview(1), false);
    assert.equal(peer.read()?.commitment?.state, "pending");
    assert.ok(journal.reserved("Mira"));
    assert.equal(peer.reviewOffer(50, 1), undefined);
  }
});

test("ES-09: a mismatched blocking receipt cannot reopen the original check either", t => {
  const journal = new InspectionJournal(":memory:", "archive", { required, records: [] },
    payer => ({ payer, version: "1", review: "share" }));
  t.after(() => journal.close());
  const a = journal.bind("Mira"), b = journal.bind("Ren");
  const id = a.reviewOffer(5000, 0)!;
  assert.equal(a.inspectPrivately(id, () => ({ ...result, snapshot: "112" })), undefined);
  assert.equal(b.reviewOffer(5000, 1), undefined);
  assert.equal(b.read()?.commitment?.state, "pending");
});

test("ES-09: grade both questions, including all missing receipts, withheld charges and blocked offers", () => {
  const report = JSON.parse(readFileSync("docs/evidence/2026-12-27-receiver.json", "utf8"));
  const rows: ReceiverRow[] = report.trials;
  const { complete, summary } = receiverResults(rows);
  assert.ok(complete);
  assert.deepEqual(summary, report.summary);
  assert.deepEqual(Object.values(summary).map(r => [r.timely, r.eventual, r.launches, r.pending, r.withheld]),
    [[8, 32, 44, 4, 4], [24, 32, 44, 4, 4]]);
  assert.equal(receiverResults(rows.slice(0, -1)).complete, false);
  const edits: ((row: ReceiverRow) => void)[] = [
    r => { r.first.pending = false; }, r => { r.first.launched[0] = 0; },
    r => { r.first.reserved.reverse(); }, r => { r.second.authorIndex = 1; },
    r => { r.serviceUs = r.startUs; }, r => { r.second.postUs = r.serviceUs; },
    r => { r.second.result!.source = "unrelated"; }, r => { r.blockedOffer = false; },
    r => { r.wallUs = 5_000_001; }, r => { r.first.retriesBlocked--; },
  ];
  for (const edit of edits) {
    const copy = structuredClone(rows);
    edit(copy.find(r => r.route === "async" && r.scenario === "missing")!);
    assert.equal(receiverResults(copy).complete, false);
  }
});
