import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import test, { type TestContext } from "node:test";
import { setTimeout } from "node:timers/promises";
import { assess, observeLines } from "../adapters/openclaw/index.ts";
import { launchReviewObserver } from "../scripts/openclaw-process.ts";
import { observationResults, type ObservationRow } from "../scripts/review-observation-metrics.ts";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { reviewAdmission } from "../src/local-adapter.ts";
import { deferOpenReview, observeReview } from "../src/review-observer.ts";

function setup(t: TestContext) {
  let enabled = true, now = 10;
  const required = { snapshot: "109", operation: "Captions", revision: "Quartz 2", target: "Italian" };
  const journal = new InspectionJournal(":memory:", "archive", { required, records: [] }, name => ({
    payer: "account-" + name, version: "1", review: "share", localObserver: enabled && name === "Mira",
  }), () => now);
  t.after(() => journal.close());
  const owner = generateKeyPairSync("ed25519"), member = generateKeyPairSync("ed25519");
  const propose = () => reviewAdmission(journal, "Mira", {
    ownerKey: owner.publicKey, memberKey: member.publicKey, expiresAt: 20, reviewMs: 40,
    inspect() { throw new Error("Observer cannot launch a read"); },
  });
  const consent = (text: string) => sign(null, Buffer.from(text), owner.privateKey).toString("hex");
  const proof = (ticket: string) => sign(null, Buffer.from("Egen Swarm local review v1/" + ticket),
    member.privateKey).toString("hex");
  const login = () => {
    const proposal = propose();
    const adapter = proposal.approve(consent(proposal.statement))!;
    const session = adapter.connect(adapter.ticket, proof(adapter.ticket))!;
    return { session, reconnect: () => adapter.connect(session.ticket, proof(session.ticket))! };
  };
  return { consent, propose, login, peer: journal.bind("Ren"), enable(value: boolean) { enabled = value; },
    expire() { now = 20; } };
}

test("ES-01, ES-19: an observer needs the original signed permission and the current connection", t => {
  const { consent, propose, login, peer, enable, expire } = setup(t);
  const proposal = propose();
  const unsigned = JSON.parse(proposal.statement);
  assert.equal(unsigned[1].localObserver, true);
  delete unsigned[1].localObserver;
  assert.ok(!proposal.approve(consent(JSON.stringify(unsigned))));
  enable(false);
  assert.ok(!proposal.approve(consent(proposal.statement)));
  const denied = login().session;
  enable(true);
  assert.equal(observeReview(denied, 1000), undefined);
  assert.equal(peer.observation(), undefined);
  const { session, reconnect } = login();
  assert.equal(session.request({ type: "observe", member: "Ren" }).type, "refused");
  const old = observeReview(session, 1000)!;
  const fresh = reconnect();
  assert.equal(old.settle(assess(old.input)), "inactive");
  const pending = observeReview(fresh, 1000)!;
  enable(false);
  assert.equal(pending.settle(assess(pending.input)), "inactive");
  assert.equal(observeReview(fresh, 1000), undefined);
  assert.equal(fresh.request({ type: "brief" }).type, "brief");
  enable(true);
  const last = observeReview(login().session, 1000)!;
  expire();
  assert.equal(last.settle(assess(last.input)), "inactive");
});

test("ES-03, ES-19: delay exposes no frame until the same member and grant are checked again", async t => {
  const { login, enable, expire } = setup(t);
  const { session, reconnect } = login();
  const stale = deferOpenReview(session, 1000)!;
  const fresh = reconnect();
  assert.equal(stale(), "inactive");
  assert.equal(stale(), undefined);
  const revoked = deferOpenReview(fresh, 1000)!;
  enable(false);
  assert.equal(revoked(), "inactive");
  assert.equal(deferOpenReview(fresh, 1000), undefined);
  enable(true);
  assert.equal(revoked(), undefined);
  const short = deferOpenReview(fresh, 1)!;
  await setTimeout(5);
  assert.equal(short(), undefined);
  const expired = deferOpenReview(fresh, 1000)!;
  expire();
  assert.equal(expired(), "inactive");
});

test("ES-03, ES-06: a delayed turn checks the whole opening twice and never dispatches twice", t => {
  const { login, peer } = setup(t);
  const { session } = login();
  const queued = deferOpenReview(session, 1000)!;
  const offer = peer.reviewOffer(50, 0)!;
  assert.equal(deferOpenReview(session, 1000)!(), "wait");
  assert.ok(peer.release(offer));
  assert.equal(queued(), "changed");
  assert.equal(queued(), undefined);
  const dispatch = deferOpenReview(session, 1000)!;
  const turn = dispatch();
  assert.ok(turn && typeof turn === "object");
  assert.equal(dispatch(), undefined);
  assert.equal(turn.input.phase, "open");
  assert.ok(peer.reviewOffer(50, 1));
  assert.equal(turn.settle(assess(turn.input)), "changed");
  assert.equal(turn.settle(assess(turn.input)), undefined);
  assert.equal(peer.read()?.commitment?.holder, "Ren");
});

test("ES-03, ES-07: a returned opening invalidates both a wait and an earlier wake", t => {
  const { login, peer } = setup(t);
  const { session } = login();
  const initial = observeReview(session, 1000)!;
  const offer = peer.reviewOffer(50, 0)!;
  const held = observeReview(session, 1000)!;
  assert.equal(held.input.phase, "held");
  assert.equal(assess(held.input).attention, "wait");
  assert.ok(peer.release(offer));
  for (const turn of [initial, held]) {
    assert.equal(turn.settle(assess(turn.input)), "changed");
    assert.equal(turn.settle(assess(turn.input)), undefined);
  }
  const fresh = observeReview(session, 1000)!;
  assert.equal(fresh.settle(assess(fresh.input)), "wake");
  assert.equal(peer.read()?.commitment, null);
  assert.deepEqual(peer.read()?.records, []);
});

test("ES-04, ES-19: one projected frame, no private fields, no late or malformed retries", async t => {
  const { login, peer } = setup(t);
  const { session } = login();
  const turn = observeReview(session, 1000)!;
  const { input } = turn;
  assert.deepEqual(input, { type: "egen.review.v1", turn: input.turn, phase: "open" });
  const lines: string[] = [];
  async function* frames() { yield Buffer.from(JSON.stringify(input) + "\n"); }
  await observeLines(frames(), line => lines.push(line));
  assert.deepEqual(lines, ["EGEN_RESULT " + JSON.stringify({ turn: input.turn, attention: "wake" })]);
  assert.throws(() => assess(Object.assign({}, input, { payer: "account-Mira" })));
  assert.throws(() => assess({ ...input, turn: "Mira" }));
  for (const phase of ["closed", "pending"] as const) assert.equal(assess({ ...input, phase }).attention, "wait");
  const stale = observeReview(session, 1)!;
  await setTimeout(5);
  assert.ok(peer.reviewOffer(50, 0));
  assert.equal(stale.settle(assess(stale.input)), undefined);
  assert.equal(turn.settle({ ...assess(input), command: "start" }), undefined);
  assert.equal(turn.settle(assess(input)), undefined);
  const other = observeReview(session, 1000)!;
  assert.equal(other.settle(assess(input)), undefined);
  assert.equal(other.settle(assess(other.input)), undefined);
});

test("a stalled observer loses the pending turn when the trial ends", async t => {
  const turn = observeReview(setup(t).login().session, 1000)!;
  const cancel = new AbortController();
  const env = { HOME: "", OPENCLAW_HOME: "", OPENCLAW_CONFIG_PATH: "", OPENCLAW_STATE_DIR: "",
    TMPDIR: "", PATH: "", NO_COLOR: "1" };
  const child = launchReviewObserver({ command: process.execPath, prefix: [], args: ["-e", "process.stdin.resume()"],
    options: { cwd: process.cwd(), env }, cliVersion: "fixture", remove() {} }, turn.input, cancel.signal);
  cancel.abort();
  await assert.rejects(child.reply, /Observer protocol failure/);
  assert.equal(await child.exited, false);
});

test("review evidence retains missed opportunities, withheld costs and all observer starts", () => {
  const report = JSON.parse(readFileSync("docs/evidence/2026-12-27-review-observer.json", "utf8"));
  const rows: ObservationRow[] = report.trials;
  assert.deepEqual(observationResults(rows), { complete: true, summary: report.summary });
  assert.equal(observationResults(rows.slice(0, -1)).complete, false);
  for (const change of [{ processes: 0 }, { launched: [0, 0] }, { wallUs: 5_000_001 }, { briefs: 1 }]) {
    const copy = structuredClone(rows);
    Object.assign(copy.find(r => r.scenario === "withheld" && r.route === "cli")!, change);
    assert.equal(observationResults(copy).complete, false);
  }
});
