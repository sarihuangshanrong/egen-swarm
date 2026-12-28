import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { ownerResults, type OwnerRow } from "../scripts/owner-continuity-metrics.ts";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { reviewAdmission } from "../src/local-adapter.ts";
import { AgentMemory, eventNoteId } from "../src/memory.ts";
import { ReviewOwners } from "../src/review-owners.ts";

const scope = { space: "archive", member: "Mira", payer: "account-Mira" };
const key = () => generateKeyPairSync("ed25519");
const signature = (statement: string, pair: ReturnType<typeof key>) =>
  sign(null, Buffer.from(statement), pair.privateKey).toString("hex");

test("ES-01, ES-19: registration survives reopening and competing host handles cannot replace a binding", t => {
  const dir = mkdtempSync(join(tmpdir(), "egen-authority-"));
  const file = join(dir, "owners.db");
  const owner = key(), other = key();
  const first = new ReviewOwners(file);
  try {
    assert.ok(first.register(scope, owner.publicKey));
  } finally { first.close(); }
  const second = new ReviewOwners(file), third = new ReviewOwners(file);
  t.after(() => {
    second.close();
    third.close();
    rmSync(dir, { recursive: true, force: true });
  });
  assert.ok(second.register(scope, owner.publicKey));
  assert.equal(third.register(scope, other.publicKey), false);
  const different = { ...scope, payer: "account-Ren" };
  assert.equal(third.register(different, owner.publicKey), false);
  assert.equal(second.resolve(different), undefined);
  assert.equal(second.resolve({ ...scope, member: "Ren" }), undefined);
  assert.ok(third.register({ ...scope, space: "other" }, other.publicKey));
  assert.ok(second.resolve(scope)?.equals(owner.publicKey));
  assert.throws(() => second.register(scope, owner.privateKey));
  assert.throws(() => second.register(scope, generateKeyPairSync("x25519").publicKey));
  assert.throws(() => second.resolve({ ...scope, payer: " " }));
  assert.throws(() => second.resolve({ ...scope, space: "other\0" }));
});

test("ES-01, ES-07, ES-19: new member keys need fresh owner consent and an active grant", t => {
  const owners = new ReviewOwners(":memory:");
  const owner = key(), replacement = key();
  const required = { snapshot: "120", operation: "Search", revision: "Elm 6", target: "offline index" };
  let now = 10;
  const journal = new InspectionJournal(":memory:", scope.space, { required, records: [] },
    () => ({ payer: scope.payer, version: "1", review: "share" }), () => now);
  t.after(() => { journal.close(); owners.close(); });
  const options = { owners, memberKey: key().publicKey, expiresAt: 20, reviewMs: 40,
    inspect() { throw new Error("Unexpected read"); } };
  const propose = () => reviewAdmission(journal, scope.member, options);
  assert.throws(propose, /No registered/);
  assert.equal(owners.resolve(scope), undefined);
  assert.ok(owners.register(scope, owner.publicKey));
  // @ts-expect-error A host must select one trust source, even when the two agree.
  assert.throws(() => reviewAdmission(journal, scope.member, { ...options, ownerKey: owner.publicKey }), /Ambiguous/);
  const initial = propose();
  const prior = signature(initial.statement, owner);
  assert.ok(initial.approve(prior));
  options.memberKey = replacement.publicKey;
  const next = propose();
  assert.ok(!next.approve(prior));
  assert.ok(!next.approve(signature(next.statement, key())));
  const approved = next.approve(signature(next.statement, owner))!;
  const session = approved.connect(approved.ticket,
    signature("Egen Swarm local review v1/" + approved.ticket, replacement))!;
  assert.equal(session.request({ type: "brief" }).type, "brief");
  const pending = propose();
  now = 20;
  assert.equal(session.request({ type: "brief" }).type, "refused");
  assert.ok(!pending.approve(signature(pending.statement, owner)));
  assert.equal(journal.reserved(scope.payer), false);
});

function trials(): OwnerRow[] {
  return JSON.parse(readFileSync(new URL("../docs/evidence/2026-12-28-owner-continuity.json", import.meta.url),
    "utf8")).trials;
}

test("Exact answers under substituted owners fail verification even with a valid archive citation", () => {
  const rows = trials();
  const { complete, summary } = ownerResults(rows);
  assert.ok(complete);
  assert.equal(summary.session!.exact, 24);
  assert.equal(summary.session!.verified, 16);
  assert.equal(summary.session!.unauthorizedPosts, 8);
  assert.equal(summary.pinned!.verified, 20);
  assert.equal(summary.pinned!.unauthorizedReads, 0);
  assert.equal(summary.pinned!.unanswered, 8);
  assert.equal(summary.pinned!.launchesPerVerified, 2.8);
  const matched = { attempts: 20, verified: 16, launches: 44 };
  assert.deepEqual(ownerResults(rows).unchanged, { session: matched, pinned: matched });
  assert.equal(ownerResults(rows.slice(0, -1)).unchanged, null);
  assert.throws(() => ownerResults(rows.reverse()));
});

test("A missing proof, stale result, extra read or missing isolation check keeps cost and loses credit", () => {
  for (const change of [
    (row: OwnerRow) => row.first.proofs--,
    (row: OwnerRow) => row.second.retriesBlocked--,
    (row: OwnerRow) => row.second.denied--,
    (row: OwnerRow) => row.second.result = row.first.result,
    (row: OwnerRow) => row.second.launched[0] = 2,
    (row: OwnerRow) => row.wallUs = 5_000_001,
  ]) {
    const rows = trials();
    change(rows[1]!);
    const { complete, summary } = ownerResults(rows);
    assert.equal(complete, false);
    assert.equal(summary.pinned!.verified, 19);
    assert.ok(summary.pinned!.launches >= 56);
  }
  const rows = trials();
  Object.assign(rows[1]!.second, { privateText: "unexpected" });
  assert.throws(() => ownerResults(rows));
});

test("Publication latency includes only current verified posts and reports late results separately", () => {
  const rows = trials();
  const row = rows[1]!;
  row.wallUs += 750_001;
  row.second.wallUs += 750_001;
  row.postUs = 750_001;
  const { summary } = ownerResults(rows);
  assert.equal(summary.pinned!.late, 1);
  assert.equal(summary.pinned!.timely, 19);
  assert.equal(summary.pinned!.verified, 20);
});

test("ES-02, ES-17: a notebook partition assumes the owner already controls the file", t => {
  const dir = mkdtempSync(join(tmpdir(), "egen-private-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "own.db");
  const identity = { agent: scope.member, owner: scope.payer, space: scope.space, membership: "m1" };
  const original = new AgentMemory(file, identity);
  const event = { id: "e1", message: "reopened" };
  assert.ok(original.rememberEvent("prior-review", event, "retry-outcome"));
  original.close();
  const recall = (book: AgentMemory) => book.recallEvent("prior-review", "e1", "retry-outcome");
  // A trusted caller given both the path and identical labels needs no review
  // proof to recall. Never give an unauthenticated member the owner's path.
  const reopened = new AgentMemory(file, identity);
  assert.equal(recall(reopened), "reopened");
  const other = new AgentMemory(file, { ...identity, owner: "another" });
  assert.equal(recall(other), undefined);
  other.close();
  const separate = new AgentMemory(join(dir, "fresh.db"), identity);
  assert.equal(recall(separate), undefined);
  separate.close();
  assert.ok(reopened.forget(eventNoteId("prior-review", event.id)));
  reopened.close();
  const forgotten = new AgentMemory(file, identity);
  assert.equal(recall(forgotten), undefined);
  assert.equal(forgotten.rememberEvent("prior-review", event, "retry-outcome"), false);
  forgotten.close();
});
