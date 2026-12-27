import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import test, { type TestContext } from "node:test";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { offerReview } from "../src/inspection-peer.ts";
import { reviewAdmission } from "../src/local-adapter.ts";
import { admissionResults, type AdmissionRow } from "../scripts/admission-metrics.ts";

const required = { snapshot: "109", operation: "Captions", revision: "Quartz 2", target: "Italian" };
const receipt = { ...required, status: "failed" as const, source: "run-109" };

function setup(t: TestContext, ceiling: "share" | "withhold" = "share") {
  let now = 10;
  let review = ceiling;
  let launches = 0;
  const journal = new InspectionJournal(":memory:", "archive", { required, records: [] }, name => ({
    payer: "account-" + name, version: "1", review: name === "Mira" ? review : "share",
  }), () => now);
  t.after(() => journal.close());
  const owner = generateKeyPairSync("ed25519"), member = generateKeyPairSync("ed25519");
  const options = { ownerKey: owner.publicKey, memberKey: member.publicKey, expiresAt: 20, reviewMs: 40,
    inspect() { launches++; return receipt; } };
  const propose = () => reviewAdmission(journal, "Mira", options);
  const signature = (text: string, keys = owner) => sign(null, Buffer.from(text), keys.privateKey).toString("hex");
  const prove = (ticket: string) => signature("Egen Swarm local review v1/" + ticket, member);
  const login = () => {
    const proposal = propose();
    const adapter = proposal.approve(signature(proposal.statement))!;
    const session = adapter.connect(adapter.ticket, prove(adapter.ticket))!;
    return { adapter, session };
  };
  return { journal, options, member, owner, signature, propose, login, prove, peer: journal.bind("Ren"),
    clock(time: number) { now = time; }, limit(next: typeof review) { review = next; }, launches: () => launches };
}

test("ES-01, ES-19: approval covers the exact scope, member key, duration, deadline and initial ticket", t => {
  const { journal, member, options, signature, propose, prove, launches } = setup(t);
  assert.throws(() => reviewAdmission(journal, "Mira", { ...options, memberKey: options.ownerKey }));
  const pending = propose();
  const [domain, scope, pin, interval, expiry, ticket] = JSON.parse(pending.statement);
  assert.equal(scope.review, "share");
  assert.equal(scope.member, "Mira");
  assert.equal(scope.payer, "account-Mira");
  assert.deepEqual(scope.required, required);
  for (const edit of [{ required: { ...required, snapshot: "110" } }, { review: "withhold" },
    { version: "2" }, { space: "other" }, { member: "Ren" }, { payer: "account-Ren" }]) {
    assert.ok(!pending.approve(signature(JSON.stringify([domain, { ...scope, ...edit }, pin, interval, expiry, ticket]))));
  }
  for (const [index, value] of [[2, "other"], [3, 100], [4, 200], [5, "different"]] as const) {
    const changed = JSON.parse(pending.statement);
    changed[index] = value;
    assert.ok(!pending.approve(signature(JSON.stringify(changed))));
  }
  assert.ok(!pending.approve(signature(pending.statement, member)));
  assert.ok(!pending.approve(signature(pending.statement, generateKeyPairSync("ed25519"))));
  const consent = signature(pending.statement);
  assert.ok(!propose().approve(consent));
  const approved = pending.approve(consent)!;
  assert.ok(!pending.approve(consent));
  assert.ok(!approved.connect(ticket, signature("Egen Swarm local review v1/" + ticket)));
  assert.ok(approved.connect(ticket, prove(ticket)));
  assert.equal(launches(), 0);
  assert.equal(journal.reserved("account-Mira"), false);
});

test("ES-07: a peer observing expiry fences the old offer even after clock rollback", t => {
  const { clock, login, peer, prove, launches } = setup(t);
  const { session, adapter } = login();
  const offer = session.request({ type: "offer", generation: 0 });
  assert.equal(offer.type, "offered");
  const second = login();
  assert.equal(second.session.request({ type: "start", id: offer.id }).type, "refused");
  clock(20);
  assert.equal(peer.read()?.commitment, null);
  clock(11);
  assert.equal(session.request({ type: "start", id: offer.id }).type, "refused");
  assert.equal(session.request({ type: "brief" }).type, "refused");
  assert.ok(!adapter.connect(session.ticket, prove(session.ticket)));
  assert.equal(launches(), 0);
  assert.ok(peer.reviewOffer(50, 1));
});

test("ES-04, ES-19: the member may privately explore under a ceiling that excludes publication", t => {
  const { login, peer, limit, launches } = setup(t, "withhold");
  const { session } = login();
  const brief = session.request({ type: "brief" });
  assert.equal(brief.type, "brief");
  assert.equal(brief.canShare, false);
  assert.deepEqual(brief.view, peer.read());
  assert.doesNotMatch(JSON.stringify(brief.view), /account-|withhold|canShare|admission|expiresAt/);
  assert.equal(offerReview(brief.view, true, { publicResultOnly: true, canShare: brief.canShare }), undefined);
  const offered = session.request(offerReview(brief.view, true, { publicResultOnly: false, canShare: brief.canShare }));
  assert.equal(offered.type, "offered");
  const result = session.request({ type: "start", id: offered.id });
  assert.equal(result.type, "review");
  assert.deepEqual(result.result, receipt);
  // Even a host changing the ceiling without rotating its version cannot
  // silently upgrade an existing owner's admission.
  limit("share");
  assert.equal(session.request({ type: "share", token: result.token }).type, "refused");
  assert.equal(launches(), 1);
  assert.deepEqual(peer.read()?.records, []);
  assert.ok(peer.reviewOffer(50, 1));
});

test("ES-07, ES-09: expiry cannot release an unknown receipt or publish a completed one", t => {
  for (const point of ["approval", "before-return", "after-return", "missing"]) {
    const { journal, options, signature, clock, peer, prove } = setup(t);
    const proposal = reviewAdmission(journal, "Mira", { ...options, inspect: () => {
      if (point === "before-return") clock(20);
      return point === "missing" ? undefined : receipt;
    } });
    if (point === "approval") clock(20);
    const adapter = proposal.approve(signature(proposal.statement));
    if (point === "approval") { assert.ok(!adapter); continue; }
    assert.ok(adapter);
    const session = adapter.connect(adapter.ticket, prove(adapter.ticket))!;
    const offered = session.request({ type: "offer", generation: 0 });
    assert.equal(offered.type, "offered");
    const review = session.request({ type: "start", id: offered.id });
    assert.equal(review.type, point === "after-return" ? "review" : "refused");
    clock(20);
    assert.equal(peer.read()?.commitment?.state, point === "missing" ? "pending" : undefined);
    if (review.type === "review") assert.equal(session.request({ type: "share", token: review.token }).type, "refused");
    assert.ok(journal.reserved("account-Mira"));
    assert.deepEqual(peer.read()?.records, []);
    assert.equal(!!peer.reviewOffer(50, 1), point !== "missing");
  }
});

test("ES-19: count stale offers, rejected keys and all charged reads even on silent pairs", () => {
  const rows: AdmissionRow[] = JSON.parse(readFileSync("docs/evidence/2026-12-27-review-admission.json", "utf8")).trials;
  const { complete, summary } = admissionResults(rows);
  assert.ok(complete);
  assert.deepEqual(Object.values(summary).map(s => [s.verified, s.rejected, s.launches, s.signatures, s.briefs]),
    [[24, 4, 44, 0, 0], [24, 4, 44, 52, 0], [24, 4, 40, 52, 68]]);
  assert.equal(admissionResults(rows.slice(0, -1)).complete, false);
  assert.throws(() => admissionResults(rows.slice(1)));
  for (const edit of [{ authorIndex: 0 }, { signatures: 1 }, { proofs: 1 }, { denied: 2 }, { staleOffers: 0 },
    { briefs: 0 }, { wallUs: 5000001 }, { result: null }, { launched: [0, 1] }, { reserved: [true, false] }]) {
    const copy = structuredClone(rows);
    Object.assign(copy.find(r => r.scenario === "after" && r.route === "brief")!, edit);
    assert.equal(admissionResults(copy).complete, false);
  }
});
