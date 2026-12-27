import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { reviewAdmission } from "../src/local-adapter.ts";
import { exitReference, exitStatement, receiverPin } from "../src/review-exit.ts";
import { exitResults, lookupThreshold, type ExitRow } from "../scripts/exit-metrics.ts";

const required = { snapshot: "109", operation: "Captions", revision: "Quartz 2", target: "Italian" };
const packet = { required, records: [] };
const grant = (name: string) => ({ payer: "account-" + name, version: "1", review: "share" as const });
const receiver = generateKeyPairSync("ed25519"), other = generateKeyPairSync("ed25519");
const attest = (ref: string, key = receiver) => sign(null, exitStatement(ref), key.privateKey).toString("hex");

test("ES-06, ES-07: a bare identifier cannot clear an unknown private read with or without recovery enabled", async t => {
  for (const pin of [undefined, receiver.publicKey]) {
    const journal = new InspectionJournal(":memory:", "archive", packet, grant, Date.now, pin);
    t.after(() => journal.close());
    const a = journal.bind("Mira"), b = journal.bind("Ren");
    const id = a.reviewOffer(5000, 0)!;
    assert.equal(journal.pendingReview(), undefined);
    await a.inspectLater(id, async () => undefined);
    assert.equal(journal.settle(id), false);
    assert.equal(journal.discardExitedReview(1), false);
    assert.equal(Boolean(journal.pendingReview()), !!pin);
    assert.equal(b.read()?.commitment?.state, "pending");
    assert.equal(b.reviewOffer(5000, 1), undefined);
    assert.equal(journal.reserved("account-Mira"), true);
  }
});

test("ES-07, ES-09, ES-19: only the original receiver can reopen the exact operation after restart", async t => {
  const root = mkdtempSync(join(tmpdir(), "egen-review-exit-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, "review.db");
  const original = new InspectionJournal(file, "archive", packet, grant, Date.now, receiver.publicKey);
  const a = original.bind("Mira");
  const id = a.reviewOffer(5000, 0)!;
  await a.inspectLater(id, async () => undefined);
  const ref = original.pendingReview()!;
  const binding = { id, member: "Mira", ...grant("Mira") };
  assert.equal(ref, exitReference("archive", required, 1, binding));
  original.close();
  const reopen = () => new InspectionJournal(file, "archive", packet,
    name => name === "Mira" ? undefined : grant(name), Date.now, other.publicKey);
  const journal = reopen(), sibling = reopen();
  t.after(() => { sibling.close(); journal.close(); });
  const peer = journal.bind("Ren");
  const view = peer.read();
  assert.equal(journal.pendingReview(), ref);
  assert.doesNotMatch(JSON.stringify(view), /account-|receiver|reference|token|proof/);
  for (const value of [ref, id, null, {}, attest(ref, other), "0".repeat(128), attest(ref) + "00",
    attest(exitReference("other", required, 1, binding)),
    attest(exitReference("archive", { ...required, snapshot: "112" }, 1, binding)),
    attest(exitReference("archive", { ...required, operation: "Restore" }, 1, binding)),
    attest(exitReference("archive", required, 2, binding)),
    ...[{ id: "other" }, { member: "Ren" }, { payer: "account-Ren" }, { version: "2" }]
      .map(change => attest(exitReference("archive", required, 1, { ...binding, ...change })))]) {
    assert.equal(journal.acknowledgeReview(value), false);
    assert.deepEqual(peer.read(), view);
  }
  const proof = attest(ref);
  assert.ok(journal.acknowledgeReview(proof));
  assert.equal(sibling.acknowledgeReview(proof), false);
  assert.deepEqual(peer.read(), { ...packet, generation: 1, commitment: null });
  assert.ok(journal.reserved("account-Mira"));
  assert.ok(!journal.reserved("account-Ren"));
  assert.equal(peer.reviewOffer(5000, 0), undefined);
  const next = peer.reviewOffer(5000, 1)!;
  await peer.inspectLater(next, async () => undefined);
  assert.equal(journal.acknowledgeReview(proof), false);
  assert.equal(peer.read()?.commitment?.state, "pending");
  const nextProof = attest(journal.pendingReview()!, other);
  assert.equal(sibling.acknowledgeReview(nextProof), false);
  const recovery = reopen();
  t.after(() => recovery.close());
  assert.ok(recovery.acknowledgeReview(nextProof));
  assert.ok(journal.reserved("account-Ren"));
  assert.deepEqual(peer.read()?.records, []);
});

test("ES-04: an acknowledgment cannot preempt a member's live sharing decision", async t => {
  const journal = new InspectionJournal(":memory:", "archive", packet, grant, Date.now, receiver.publicKey);
  t.after(() => journal.close());
  const a = journal.bind("Mira");
  const id = a.reviewOffer(5000, 0)!;
  const launched = a.inspectLater(id, async () => ({ ...required, source: "run-109", status: "failed" }));
  const proof = attest(journal.pendingReview()!);
  assert.equal(journal.acknowledgeReview(proof), false);
  const review = await launched;
  assert.ok(review);
  assert.equal(journal.discardExitedReview(1), false);
  assert.equal(journal.pendingReview(), undefined);
  assert.equal(journal.acknowledgeReview(proof), false);
  assert.equal(review.decide("share"), true);
  assert.equal(journal.acknowledgeReview(proof), false);
  assert.equal(a.read()?.records.length, 1);
});

test("ES-19: a receiver key cannot act as either signed admission principal", t => {
  assert.throws(() => receiverPin(receiver.privateKey));
  const journal = new InspectionJournal(":memory:", "archive", packet, grant, Date.now, receiver.publicKey);
  t.after(() => journal.close());
  for (const [memberKey, ownerKey] of [[receiver.publicKey, other.publicKey], [other.publicKey, receiver.publicKey]] as const) {
    assert.throws(() => reviewAdmission(journal, "Mira", { memberKey, ownerKey, expiresAt: Date.now() + 5000,
      reviewMs: 5000, inspect: () => undefined }));
  }
});

test("ES-09: count every status request, unshared launch, stale replay and unresolved read", () => {
  const data = JSON.parse(readFileSync("docs/evidence/2026-12-27-review-exit.json", "utf8"));
  const rows: ExitRow[] = data.trials;
  const report = exitResults(rows);
  assert.ok(report.complete);
  assert.deepEqual(report.summary, data.summary);
  assert.equal(lookupThreshold(report), 6 / 7);
  assert.equal(lookupThreshold(exitResults(rows.slice(0, -1))), null);
  for (const edit of [{ pending: false }, { probes: 0 }, { killed: false }, { lookups: 0 }, { accepted: true },
    { retriesBlocked: 0 }, { duplicatesBlocked: 0 }, { launched: [1, 1] }, { reserved: [false, true] }]) {
    const copy = structuredClone(rows);
    Object.assign(copy.find(r => r.route === "lookup" && r.scenario === "payer")!, edit);
    assert.equal(lookupThreshold(exitResults(copy)), null);
  }
  const copy = structuredClone(rows);
  const lost = copy.find(r => r.route === "lookup" && r.scenario === "withhold")!;
  lost.launched[1] = 0;
  assert.equal(exitResults(copy).complete, false);
});
