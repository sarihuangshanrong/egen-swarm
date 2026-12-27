import assert from "node:assert/strict";
import { generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { reentryResults, type ReentryRow } from "../scripts/reentry-metrics.ts";
import { reentryTrial } from "../scripts/reentry-trial.ts";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { inspectionReentry } from "../src/local-adapter.ts";

const required = { snapshot: "109", operation: "Captions", revision: "Quartz 2", target: "Italian" };
const result = { ...required, status: "failed" as const, source: "run-109" };
const signature = (key: KeyObject, text: string) => sign(null, Buffer.from(text), key).toString("hex");

function setup() {
  let now = 0, version = "1";
  const owner = generateKeyPairSync("ed25519"), member = generateKeyPairSync("ed25519");
  const journal = new InspectionJournal(":memory:", "checks", { required, records: [] }, name =>
    version ? { version, payer: "account-" + name, ask: true } : undefined, () => now);
  const old = journal.bind("Mira");
  const id = old.volunteer(500)!;
  const options = { ownerKey: owner.publicKey, memberKey: member.publicKey, reviewMs: 500,
    policy: "idle" as const, expiresAt: 100, now: () => now,
    rotate(expected: string, next: string) {
      if (expected !== version) return false;
      version = next;
      return true;
    } };
  function proposal() {
    const request = inspectionReentry(journal, "Mira", options);
    const consent = signature(owner.privateKey, request.statement);
    const proof = signature(member.privateKey, "Egen Swarm inspection key v1/" + request.next);
    return { ...request, consent, proof };
  }
  return { journal, old, id, proposal, options, owner, member, expire() { now = 100; }, revoke() { version = ""; } };
}

test("ES-01, ES-19: either key alone, an altered statement or stale consent cannot replace a member", t => {
  const { journal, proposal, old, id, options, owner, member } = setup();
  t.after(() => journal.close());
  assert.throws(() => inspectionReentry(journal, "Mira", { ...options, memberKey: owner.publicKey }));
  const a = proposal(), b = proposal();
  for (const [from, to] of [["Mira", "Ren"], ["checks", "another"], ["109", "111"], ["Italian", "Dutch"],
    ["idle", "immediate"], ["account-Mira", "account-Ren"], ['"version":"1"', '"version":"2"'], [",500,", ",600,"]]) {
    const text = a.statement.replace(from!, to!);
    assert.notEqual(text, a.statement);
    assert.equal(a.admit(signature(owner.privateKey, text), a.proof), undefined);
  }
  assert.equal(a.admit(signature(member.privateKey, a.statement), a.proof), undefined);
  assert.equal(a.admit(a.consent, b.proof), undefined);
  assert.equal(a.admit(b.consent, a.proof), undefined);
  assert.equal(a.admit(a.consent, signature(member.privateKey, "Egen Swarm local inspection v1/" + a.next)), undefined);
  assert.equal(old.read()?.commitment?.holder, "Mira");
  const adapter = a.admit(a.consent, a.proof)!;
  assert.ok(adapter);
  assert.equal(a.admit(a.consent, a.proof), undefined);
  assert.equal(b.admit(b.consent, b.proof), undefined);
  assert.equal(old.read(), undefined);
  assert.equal(old.start(id), undefined);
  const challenge = "Egen Swarm local inspection v1/" + adapter.ticket;
  assert.equal(adapter.connect(adapter.ticket, signature(owner.privateKey, challenge)), undefined);
  const connected = adapter.connect(adapter.ticket, signature(member.privateKey, challenge))!;
  assert.ok(connected);
  for (const type of ["start", "release"]) assert.equal(connected.request({ type, id }).type, "refused");
  const response = connected.request({ type: "read" });
  assert.equal(response.type, "view");
  assert.equal(response.view.commitment, null);
  assert.doesNotMatch(JSON.stringify(response), /account-|version|ticket|proof|signature|pin/);
  assert.equal(journal.reserved("account-Mira"), false);
});

test("ES-07: an idle-only decision checks pending status at use and cannot be banked for later", t => {
  const { journal, proposal, old, id } = setup();
  t.after(() => journal.close());
  const a = proposal();
  assert.deepEqual(old.start(id), required);
  assert.equal(a.admit(a.consent, a.proof), undefined);
  assert.equal(old.read()?.commitment?.state, "pending");
  assert.ok(journal.settle(id, result));
  assert.equal(a.admit(a.consent, a.proof), undefined);
  assert.deepEqual(old.read()?.records, [result]);
  assert.ok(journal.reserved("account-Mira"));
});

test("ES-07: an expired replacement cannot rotate a grant and pending work cannot defer owner revocation", t => {
  const { journal, proposal, old, id, expire, revoke } = setup();
  t.after(() => journal.close());
  const a = proposal();
  expire();
  assert.equal(a.admit(a.consent, a.proof), undefined);
  assert.deepEqual(old.start(id), required);
  revoke();
  assert.equal(old.read(), undefined);
  assert.equal(journal.settle(id, result), false);
  assert.ok(journal.reserved("account-Mira"));
});

test("ES-19: revocation before activation prevents replacement and a race cannot overwrite the registry", t => {
  const { journal, proposal, options, revoke, old } = setup();
  t.after(() => journal.close());
  options.rotate = () => false;
  const a = proposal();
  assert.equal(a.admit(a.consent, a.proof), undefined);
  assert.ok(old.read());
  options.rotate = () => { throw new Error("Revoked grant must never rotate"); };
  const b = proposal();
  revoke();
  assert.equal(b.admit(b.consent, b.proof), undefined);
});

test("ES-09: reentry costs include unresolved and discarded reads, never count them as deliveries", () => {
  const rows: ReentryRow[] = JSON.parse(readFileSync("docs/evidence/2026-12-27-client-reentry.json", "utf8")).trials;
  const { complete, summary } = reentryResults(rows);
  assert.ok(complete);
  assert.deepEqual(["unbound", "immediate", "idle"].map(policy => {
    const s = summary[policy + "-all"]!;
    return [s.verified, s.pending, s.discarded, s.unitsPerVerified];
  }), [[8, 4, 0, 1.5], [8, 4, 4, 2], [12, 4, 0, 16 / 12]]);
  assert.equal(summary["immediate-delayed"]!.unitsPerVerified, null);
  assert.equal(reentryResults(rows.slice(0, -1)).complete, false);
  assert.throws(() => reentryResults(rows.slice(1)));
  for (const change of [{ launches: 2 }, { admitted: true }, { exited: false }, { refusedTicket: false },
    { denied: 7 }, { staleRefusals: 3 }, { refusedReplays: 1 }, { wallUs: 5000001 }, { result: { ...result, source: "old" } }]) {
    const copy = structuredClone(rows);
    Object.assign(copy[0]!, change);
    const scored = reentryResults(copy);
    assert.equal(scored.complete, false);
    assert.equal(scored.summary["unbound-all"]!.unitsPerVerified, ("launches" in change ? 13 : 12) / 7);
  }
  rows.find(row => row.discarded)!.result = result;
  assert.equal(reentryResults(rows).complete, false);
});

test("ES-01: a willing member can enroll again when another owner declines", {
  skip: process.platform !== "darwin" && "Requires macOS sandbox",
}, async () => {
  const row = await reentryTrial({ snapshot: "111", reverse: true, point: "decline", policy: "idle" });
  assert.ok(!row.interrupted && row.exited && row.refusedTicket && row.signed && row.admitted);
  assert.equal(row.launches, 1);
  assert.equal(row.result?.source, "run-111");
});
