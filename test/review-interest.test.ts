import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { recoveryInterest } from "../src/inspection-peer.ts";
import { reviewAdapter } from "../src/local-adapter.ts";
import { observePendingReview } from "../src/review-observer.ts";
import { assess } from "../adapters/openclaw/index.ts";
import { reviewRecovery } from "../src/review-recovery.ts";
import { exitStatement } from "../src/review-exit.ts";
import { interestResults, interestTradeoff, type InterestRow } from "../scripts/interest-metrics.ts";

async function restart(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), "egen-interest-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, "review.db");
  const receiver = generateKeyPairSync("ed25519");
  const packet = { required: { snapshot: "114", operation: "Export", revision: "Marigold 6", target: "EPUB" }, records: [] };
  let now = 10;
  const grant = (member: string) => ({ payer: member === "Same" ? "Mira" : member, version: "1",
    localObserver: member === "Observer" || member === "Private",
    review: member === "Private" ? "withhold" as const : "share" as const });
  const open = () => new InspectionJournal(file, "archive", packet, grant, () => now, receiver.publicKey);
  const original = open();
  const holder = original.bind("Mira");
  await holder.inspectLater(holder.reviewOffer(500, 0)!, async () => undefined);
  const reference = original.pendingReview()!;
  assert.equal(original.bind("Ren").recoveryReference(1), undefined);
  original.close();
  const journal = open();
  t.after(() => journal.close());
  const login = (member: string) => {
    const keys = generateKeyPairSync("ed25519");
    const adapter = reviewAdapter(journal.bind(member, 100), keys.publicKey, 50, () => assert.fail("Unexpected read"));
    const connect = (ticket: string) => adapter.connect(ticket, sign(null,
      Buffer.from("Egen Swarm local review v1/" + ticket), keys.privateKey).toString("hex"))!;
    return { session: connect(adapter.ticket), connect };
  };
  const proof = sign(null, exitStatement(reference), receiver.privateKey).toString("hex");
  return { journal, login, reference, proof, expire() { now = 100; } };
}

test("ES-04, ES-08: refusal and malformed replies spend only their own private turn", async t => {
  const { journal, login, reference } = await restart(t);
  const { session } = login("Ren");
  const before = session.request({ type: "read" });
  for (const response of [null, {}, { type: "lookup", turn: "wrong" }, { type: "wait" }, { payer: "Mira" }]) {
    const turn = session.prepareRecovery()!;
    assert.doesNotMatch(JSON.stringify(turn.input), /reference|receiver|payer|token|signature/);
    const yes = recoveryInterest(turn.input, true);
    assert.equal(turn.dispatch(response && Object.keys(response).length ? { ...yes, ...response } : response), undefined);
    assert.equal(turn.dispatch(yes), undefined);
    assert.deepEqual(session.request({ type: "read" }), before);
  }
  const first = session.prepareRecovery()!, later = session.prepareRecovery()!;
  assert.equal(first.dispatch(recoveryInterest(first.input, true)), undefined);
  assert.equal(later.dispatch(recoveryInterest(later.input, true)), reference);
  assert.equal(later.dispatch(recoveryInterest(later.input, true)), undefined);
  assert.deepEqual(session.request({ type: "lookup" }), { type: "refused" });
  assert.deepEqual(session.request({ type: "read" }), before);
  assert.equal(journal.reserved("Ren"), false);
});

test("ES-07, ES-19: a private-only grant, spent payer, reconnect or expired session cannot dispatch", async t => {
  const { login, expire } = await restart(t);
  for (const member of ["Private", "Same"]) {
    const turn = login(member).session.prepareRecovery()!;
    if (member === "Private") assert.equal(recoveryInterest(turn.input, true).type, "wait");
    assert.equal(turn.dispatch({ type: "lookup", turn: turn.input.turn }), undefined);
  }
  const { session, connect } = login("Ren");
  const stale = session.prepareRecovery()!;
  const current = connect(session.ticket);
  assert.equal(stale.dispatch(recoveryInterest(stale.input, true)), undefined);
  const late = current.prepareRecovery()!;
  expire();
  assert.equal(late.dispatch(recoveryInterest(late.input, true)), undefined);
});

test("ES-06, ES-07: a stale opt-in cannot query a second pending operation", async t => {
  const { journal, login, proof } = await restart(t);
  const { session } = login("Ren");
  const stale = session.prepareRecovery()!;
  assert.ok(journal.acknowledgeReview(proof));
  assert.equal(session.prepareRecovery(), undefined);
  const other = journal.bind("Ari");
  await other.inspectLater(other.reviewOffer(50, 1)!, async () => undefined);
  assert.equal(other.read()?.commitment?.state, "pending");
  assert.equal(stale.dispatch(recoveryInterest(stale.input, true)), undefined);
  assert.equal(journal.bind("Ren").recoveryReference(2), undefined);
});

test("ES-08, ES-09: a missed opportunity or uncounted request invalidates the comparison", () => {
  const report = JSON.parse(readFileSync("docs/evidence/2026-12-27-review-interest.json", "utf8"));
  const rows: InterestRow[] = report.trials;
  assert.deepEqual(interestResults(rows), { complete: true, summary: report.summary });
  assert.deepEqual(interestTradeoff(interestResults(rows)),
    { added: 24, saved: 12, extraPending: 12, decisionsPerSavedLookup: 2 });
  assert.equal(interestTradeoff(interestResults(rows.slice(0, -1))), null);
  const late = structuredClone(rows);
  const delivery = late.find(r => r.route === "refresh" && r.postUs)!;
  delivery.wallUs = delivery.postUs = 751000;
  assert.equal(interestTradeoff(interestResults(late)), null);
  for (const change of [{ offers: 0 }, { publications: 0 }, { pending: true }, { requested: 0 }, { lookups: 0 }, { launched: [1, 0] },
    { authorIndex: 0 }, { result: null }, { turns: 1 }, { reserved: [false, true] }, { refreshed: false }]) {
    const copy = structuredClone(rows);
    Object.assign(copy.find(r => r.scenario === "reconsider" && r.route === "refresh")!, change);
    assert.equal(interestResults(copy).complete, false);
  }
  const stale = structuredClone(rows);
  stale.find(r => r.scenario === "revoked" && r.route === "once")!.lookups++;
  assert.equal(interestResults(stale).complete, false);
  const wrong = structuredClone(rows);
  wrong.find(r => r.route === "refresh" && r.scenario === "arrival")!.result!.source = "run-114a";
  assert.equal(interestResults(wrong).summary.refresh!.unsupported, 1);
  assert.throws(() => interestResults(rows.toReversed()));
  assert.throws(() => interestResults(rows.map(row => ({ ...row, turn: "extra" }))));
});

test("ES-04, ES-06, ES-19: only the receiver work overlaps, each caller needs its own live turn", async t => {
  const { journal, login, reference, proof } = await restart(t);
  let calls = 0;
  let finish!: (value: string) => void;
  const recover = reviewRecovery(ref => {
    assert.equal(ref, reference);
    calls++;
    return new Promise(resolve => { finish = resolve; });
  });
  const first = login("Ren").session, second = login("Ari").session;
  const pending = second.request({ type: "read" });
  const start = (session: typeof first) => {
    const turn = session.prepareRecovery()!;
    return recover(journal, turn, recoveryInterest(turn.input, true));
  };
  const a = start(first);
  first.close();
  const b = start(second);
  const blocked = login("Private").session.prepareRecovery()!;
  assert.equal(await recover(journal, blocked, { type: "lookup", turn: blocked.input.turn }), false);
  assert.equal(calls, 1);
  assert.deepEqual(second.request({ type: "read" }), pending);
  finish(proof);
  assert.equal((await Promise.all([a, b])).filter(Boolean).length, 1);
  assert.equal(journal.pendingReview(), undefined);
  assert.equal(journal.reserved("Ren"), false);
  assert.equal(journal.reserved("Ari"), false);
  assert.deepEqual(journal.bind("Ari").read()?.records, []);
});

test("ES-07, ES-08: a failed or empty lookup cannot outlive its turn or block a new one", async t => {
  const { journal, login, proof } = await restart(t);
  const first = login("Ren").session, second = login("Ari").session;
  let calls = 0;
  const recover = reviewRecovery(async () => {
    if (++calls === 1) throw new Error("Offline");
    return calls === 2 ? null : proof;
  });
  const run = (session: typeof first) => {
    const turn = session.prepareRecovery()!;
    return recover(journal, turn, recoveryInterest(turn.input, true));
  };
  const failures = await Promise.allSettled([run(first), run(second)]);
  assert.ok(failures.every(r => r.status === "rejected"));
  assert.equal(calls, 1);
  assert.equal(await run(first), false);
  assert.ok(journal.pendingReview());
  assert.equal(await run(second), true);
  assert.equal(calls, 3);
});

test("ES-06, ES-09: simultaneous identical goals never borrow another operation's confirmation", async t => {
  const left = await restart(t), right = await restart(t);
  const seen = new Set<string>();
  const recover = reviewRecovery(async ref => { seen.add(ref); return left.proof; });
  const run = (room: typeof left) => {
    const turn = room.login("Ren").session.prepareRecovery()!;
    return recover(room.journal, turn, recoveryInterest(turn.input, true));
  };
  const wrong = left.login("Ren").session.prepareRecovery()!;
  assert.equal(await recover(right.journal, wrong, recoveryInterest(wrong.input, true)), false);
  assert.equal(seen.size, 0);
  assert.deepEqual(await Promise.all([run(left), run(right)]), [true, false]);
  assert.equal(seen.size, 2);
  assert.equal(right.journal.pendingReview(), right.reference);
});

test("ES-03, ES-04: settling a pending observation cannot cancel an earlier member decision", async t => {
  const { login, reference, journal } = await restart(t);
  const { session } = login("Observer");
  const pending = session.prepareRecovery()!;
  const seen = observePendingReview(session, 1000)!;
  assert.deepEqual(Object.keys(seen.input).sort(), ["phase", "turn", "type"]);
  assert.equal(seen.input.phase, "pending");
  const answer = assess(seen.input);
  assert.equal(answer.attention, "wait");
  const settled = seen.settle(answer);
  assert.ok(settled && typeof settled !== "string");
  assert.equal(seen.settle(answer), undefined);
  assert.equal(pending.dispatch(recoveryInterest(pending.input, true)), reference);
  assert.equal(journal.pendingReview(), reference);
  assert.equal(journal.reserved("Observer"), false);
});

test("ES-03, ES-19: a current wait permits an independent, voluntary status decision once", async t => {
  const { login, reference } = await restart(t);
  assert.equal(observePendingReview(login("Ren").session, 1000), undefined);
  const { session } = login("Observer");
  for (const attention of ["wake", "wait"]) {
    const observation = observePendingReview(session, 1000)!;
    const reply = { turn: observation.input.turn, attention };
    const next = observation.settle(reply);
    assert.ok(next && typeof next !== "string");
    const decision = next.prepare()!;
    assert.equal(next.prepare(), undefined);
    assert.equal(decision.dispatch(reply), undefined);
    const fresh = observePendingReview(session, 1000)!;
    const prompt = fresh.settle({ ...reply, turn: fresh.input.turn });
    assert.ok(prompt && typeof prompt !== "string");
    const turn = prompt.prepare()!;
    const willing = attention === "wait";
    assert.equal(turn.dispatch(recoveryInterest(turn.input, willing)), willing ? reference : undefined);
    assert.equal(turn.dispatch(recoveryInterest(turn.input, true)), undefined);
  }
});

test("ES-07, ES-19: changed permission, connection or operation retires unconsumed advice", async t => {
  const { login, journal, proof, expire } = await restart(t);
  const { session, connect } = login("Observer");
  const prepare = (client: typeof session) => {
    const seen = observePendingReview(client, 1000)!;
    const decision = seen.settle(assess(seen.input));
    assert.ok(decision && typeof decision !== "string");
    return decision.prepare;
  };
  const malformed = observePendingReview(session, 1000)!;
  assert.equal(malformed.settle({ ...assess(malformed.input), type: "lookup" }), undefined);
  assert.equal(malformed.settle(assess(malformed.input)), undefined);
  assert.equal(prepare(login("Private").session)(), undefined);
  const replaced = prepare(session);
  const fresh = connect(session.ticket);
  assert.equal(replaced(), undefined);
  const changed = prepare(fresh);
  assert.ok(journal.acknowledgeReview(proof));
  const next = journal.bind("Ari");
  await next.inspectLater(next.reviewOffer(50, 1)!, async () => undefined);
  assert.equal(changed(), undefined);
  const late = prepare(fresh);
  expire();
  assert.equal(late(), undefined);
});
