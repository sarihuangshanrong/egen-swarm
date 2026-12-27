import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { offerReview } from "../src/inspection-peer.ts";
import { reviewAdapter } from "../src/local-adapter.ts";
import { reviewResults, type ReviewRow } from "../scripts/review-metrics.ts";
import { queryArchive } from "../scripts/finding-trial.ts";

const required = { snapshot: "109", operation: "Captions", revision: "Quartz 2", target: "Italian" };
const result = { ...required, source: "run-109", status: "failed" as const };
const packet = { required, records: [] };
const grant = (member: string) => ({ payer: "account-" + member, version: "1", review: "share" as const });

function connect(port: ReturnType<InspectionJournal["bind"]>) {
  const keys = generateKeyPairSync("ed25519");
  let reads = 0;
  const adapter = reviewAdapter(port, keys.publicKey, 5000, () => {
    reads++;
    return { ...result, notebook: "private" };
  });
  function login(ticket: string) {
    const proof = (purpose: string) => sign(null, Buffer.from("Egen Swarm local " + purpose + " v1/" + ticket),
      keys.privateKey).toString("hex");
    assert.ok(!adapter.connect(ticket, proof("inspection")));
    const session = adapter.connect(ticket, proof("review"));
    assert.ok(session);
    assert.ok(!adapter.connect(ticket, proof("review")));
    return session;
  }
  return { session: login(adapter.ticket), login, reads: () => reads };
}

test("ES-04, ES-06, ES-19: only the holder can decide to share a single checked receipt", t => {
  const journal = new InspectionJournal(":memory:", "test", packet, grant);
  t.after(() => journal.close());
  const a = journal.bind("Mira"), b = journal.bind("Ren");
  const { session, reads } = connect(a);
  const send = session.request;
  const peer = connect(b).session;
  const opening = b.read()!;
  assert.equal(offerReview(opening, false), undefined);
  assert.equal(a.volunteer(5000), undefined);
  const offer = offerReview(opening, true)!;
  assert.equal(send({ ...offer, payer: "account-Ren" }).type, "refused");
  const held = send(offer);
  assert.equal(held.type, "offered");
  assert.equal(peer.request(offer).type, "refused");
  assert.equal(journal.linkReply(1, 1, "offered"), false);
  assert.equal(a.start(held.id), undefined);
  const start = { type: "start", id: held.id };
  assert.equal(peer.request(start).type, "refused");
  assert.equal(reads(), 0);
  const review = send(start);
  assert.equal(review.type, "review");
  assert.deepEqual(review.result, result);
  assert.equal(send(start).type, "refused");
  assert.equal(journal.settle(held.id, result), false);
  assert.equal(b.read()?.commitment?.state, "pending");
  assert.doesNotMatch(JSON.stringify(b.read()), /account-|private|token|run-109|failed|exited/);
  const share = { type: "share", token: review.token };
  assert.equal(peer.request(share).type, "refused");
  assert.equal(send({ ...share, result }).type, "refused");
  assert.equal(send({ ...share, token: held.id }).type, "refused");
  Object.assign(review.result, { status: "passed" });
  assert.equal(send(share).type, "posted");
  assert.equal(send(share).type, "refused");
  assert.equal(reads(), 1);
  assert.deepEqual(b.read(), { required, records: [result], author: "Mira", commitment: null, generation: 1 });
  assert.ok(journal.reserved("account-Mira") && !journal.reserved("account-Ren"));
});

test("ES-07, ES-14: refusals, session changes and owner limits leave no implied consent", () => {
  for (const change of ["withhold", "owner", "revoke", "close", "reconnect"]) {
    let version = "1";
    const journal = new InspectionJournal(":memory:", "test", packet, member => ({
      ...grant(member), version: member === "Mira" ? version : "1", review: change === "owner" ? "withhold" : "share",
    }));
    try {
      const a = journal.bind("Mira"), b = journal.bind("Ren");
      const { session, login } = connect(a);
      const id = a.reviewOffer(5000, 0);
      const receipt = session.request({ type: "start", id });
      assert.equal(receipt.type, "review");
      const share = { type: "share", token: receipt.token };
      if (change === "revoke") version = "2";
      if (change === "withhold") assert.equal(session.request({ ...share, type: "withhold" }).type, "withheld");
      if (change === "close") session.close();
      if (change === "reconnect") assert.equal(login(session.ticket).request(share).type, "refused");
      assert.equal(session.request(share).type, "refused");
      assert.deepEqual(b.read(), { ...packet, commitment: null, generation: 1 });
      assert.equal(b.reviewOffer(5000, 0), undefined);
      assert.equal(a.reviewOffer(5000, 1), undefined);
      assert.ok(b.reviewOffer(5000, 1));
    } finally { journal.close(); }
  }
});

test("ES-07, ES-09: only a confirmed exit can reopen the exact generation after restart", t => {
  const dir = mkdtempSync(join(tmpdir(), "egen-review-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const disposition of ["missing", "throw", "exited", "published"]) {
    const file = join(dir, disposition + ".db");
    const journal = new InspectionJournal(file, "test", packet, grant);
    try {
      const a = journal.bind("Mira");
      const id = a.reviewOffer(5000, 0)!;
      if (disposition === "throw") {
        assert.throws(() => a.inspectPrivately(id, () => { throw new Error("Receiver unavailable"); }));
      } else {
        const review = a.inspectPrivately(id, target => {
          const receipt = queryArchive(target, 5000);
          return disposition === "missing" ? undefined : receipt;
        });
        if (disposition === "published") assert.ok(review?.decide("share"));
      }
    } finally { journal.close(); }
    if (disposition !== "published") assert.ok(!readFileSync(file).includes("run-109"));
    const fresh = new InspectionJournal(file, "test", packet, grant);
    try {
      const b = fresh.bind("Ren");
      assert.ok(fresh.reserved("account-Mira"));
      assert.equal(fresh.discardExitedReview(0), false);
      assert.equal(fresh.discardExitedReview(1), disposition === "exited");
      assert.equal(fresh.discardExitedReview(1), false);
      assert.deepEqual(b.read()?.records, disposition === "published" ? [result] : []);
      const next = b.reviewOffer(5000, 1);
      assert.equal(Boolean(next), disposition === "exited");
      if (next) {
        const second = b.inspectPrivately(next, () => result)!;
        assert.equal(fresh.discardExitedReview(1), false);
        assert.ok(second.decide("share"));
        assert.equal(b.read()?.author, "Ren");
      } else if (disposition !== "published") assert.equal(b.read()?.commitment?.state, "pending");
    } finally { fresh.close(); }
  }
});

test("ES-09: regrade all failed reads, lost reports, missing owners, late replies and substitutions", () => {
  const rows: ReviewRow[] = JSON.parse(readFileSync("docs/evidence/2026-12-27-review-recovery.json", "utf8")).trials;
  const { complete, summary } = reviewResults(rows);
  assert.ok(complete);
  assert.deepEqual(Object.values(summary).map(s => [s.verified, s.launches, s.lost, s.pending]),
    [[12, 48, 4, 0], [12, 36, 4, 8], [16, 36, 0, 4], [20, 40, 0, 0]]);
  assert.equal(reviewResults(rows.slice(0, -1)).complete, false);
  assert.throws(() => reviewResults(rows.slice(1)));
  for (const edit of [{ reserved: [false, true] }, { killed: false }, { authorIndex: 0 }, { wallUs: 5000001 },
    { proofs: 2 }, { launched: [0, 1] }, { result: null }, { retriesBlocked: 0 }, { pending: true }]) {
    const copy = structuredClone(rows);
    Object.assign(copy.find(r => r.route === "resume" && r.scenario === "before")!, edit);
    assert.equal(reviewResults(copy).complete, false);
  }
});
