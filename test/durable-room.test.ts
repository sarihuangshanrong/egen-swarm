import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import test, { type TestContext } from "node:test";
import { DurableRoom } from "../src/durable-room.ts";
import { actions, type Grant } from "../src/security.ts";

const key = { space: "releases", thread: "offline", requester: "Ada" };
const grant: Grant = { actions, runs: 1, modelCalls: 0, backends: [] };
const claim = { type: "claim", scope: "clean", generation: 0 } as const;
const start = { type: "dispatch", scope: "clean", generation: 1 } as const;

function database(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "egen-room-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, "test.sqlite");
}

test("Two hosts serialize competing claims and keep thread and grant versions separate", t => {
  const file = database(t);
  const first = new DurableRoom(file, key);
  const second = new DurableRoom(file, key);
  const other = new DurableRoom(file, { ...key, thread: "other" });
  try {
    first.join("Sol", "Ada", grant);
    second.join("Ren", "Bo", grant);
    other.join("Ren", "Bo", grant);
    const sol = first.member("Sol");
    const ren = second.member("Ren");
    sol.send("draft-check", claim);
    assert.throws(() => ren.send("draft-check", claim), /Occupied/);
    assert.equal(other.member("Ren").send("draft-check", claim).actor, "Ren");
    assert.equal(second.view().work.clean.holder, "Sol");
    second.owner("Sol", "Ada").revise({ ...grant, actions: [] });
    assert.throws(() => sol.send("draft-check", claim), /Stale/);
    assert.throws(() => second.member("Sol", sol.version), /Stale/);
    assert.throws(() => first.member("Sol").send("draft-check", claim), /policy_denied/);
    assert.throws(() => new DurableRoom(file, { ...key, requester: "Bo" }), /Incompatible/);
  } finally { first.close(); second.close(); other.close(); }
});

test("Approval expiry, rate limits and space restrictions survive restart", t => {
  const file = database(t);
  const one = new DurableRoom(file, { ...key, policy: { postsPerMinute: 1, deny: ["invite"] } });
  one.join("Sol", "Ada", grant);
  const sol = one.member("Sol");
  sol.send("first", claim);
  assert.throws(() => sol.send("start", start), /approval_required/);
  const request = one.owner("Sol", "Ada").pending()[0]!;
  one.close();
  const two = new DurableRoom(file, key);
  try {
    const member = two.member("Sol");
    assert.throws(() => member.send("post", { type: "decline" }), /rate_limited/);
    assert.throws(() => member.send("invite", { type: "invite", peer: "Sol" }), /policy_denied/);
    two.review(request.expiresAt);
    assert.throws(() => two.owner("Sol", "Ada").decide(request.id, "allow-once"), /approval_expired/);
    assert.throws(() => member.send("start", start), /approval_expired/);
    assert.equal(two.executions, 0);
  } finally { two.close(); }
});

test("Cancellation frees the slot for a new generation and charges only the replacement", t => {
  const file = database(t);
  const first = new DurableRoom(file, key);
  for (const name of ["Mira", "Jules"]) first.join(name, name, { ...grant, execution: "allow" });
  first.member("Mira").send("one", claim);
  first.member("Mira").send("two", start);
  first.owner("Mira", "Mira").revoke();
  first.resolve("c1", "cancelled");
  first.close();
  const next = new DurableRoom(file, key);
  try {
    next.reconcile("c1");
    assert.throws(() => next.resolve("c1", "completed"), /Terminal/);
    assert.equal(next.view().work.clean.holder, undefined);
    next.member("Jules").send("one", { ...claim, generation: 1 });
    next.member("Jules").send("two", { ...start, generation: 2 });
    next.resolve("c2", "completed");
    next.reconcile("c2");
    assert.equal(next.executions, 1);
    assert.deepEqual(next.owner("Mira", "Mira").usage(), { spent: 0, reserved: 0, calls: 0 });
    assert.equal(next.owner("Jules", "Jules").usage().spent, 1);
  } finally { next.close(); }
});

test("Fail closed on a damaged public history and reject unknown grant fields", t => {
  const file = database(t);
  const one = new DurableRoom(file, key);
  const bad = { ...grant, privateText: "synthetic" };
  assert.throws(() => one.join("Sol", "Ada", bad), /Invalid grant/);
  one.join("Sol", "Ada", grant);
  one.member("Sol").send("first", claim);
  one.close();
  const db = new DatabaseSync(file);
  db.exec("DELETE FROM events WHERE seq=2");
  db.close();
  assert.throws(() => new DurableRoom(file, key), /Inconsistent event sequence/);
});

test("ES-07, ES-19: replacing an idle observer suppresses its request without retiring the member", async t => {
  const { observerSession } = await import("../src/observer.ts");
  const { assess } = await import("../adapters/openclaw/index.ts");
  for (const overlap of [false, true]) {
    const file = database(t);
    const first = new DurableRoom(file, key);
    const second = new DurableRoom(file, key);
    try {
      first.join("Ren", "Bo", { ...grant, execution: "allow" });
      const a = first.member("Ren");
      const b = second.member("Ren", a.version);
      let requests = 0;
      const sessions = (overlap ? [a, b] : [a]).map(port => observerSession(port, {
        async exchange(input) { requests++; return assess(input); }, close() {},
      }));
      const answers = await Promise.all(sessions.map(session => session.ask()));
      sessions.forEach(s => s.close());
      assert.equal(requests, 1);
      assert.deepEqual(answers, overlap ? [undefined, "wake"] : ["wake"]);
      const accepted = a.send("offer", claim);
      if (overlap) {
        assert.deepEqual(b.send("offer", claim), accepted);
        assert.throws(() => b.send("new-offer", claim), /Occupied/);
      }
      const dispatched = a.send("run", start);
      if (overlap) {
        assert.deepEqual(b.send("run", start), dispatched);
        assert.throws(() => b.send("new-run", start), /holder/);
      }
      const operation = second.view().work.clean.operation!;
      second.resolve(operation, "completed");
      first.reconcile(operation);
      assert.equal(second.view().work.clean.phase, "verified");
      assert.equal(first.executions, 1);
      assert.equal(second.view().events.filter(e => e.type === "sandbox.dispatched").length, 1);
      assert.deepEqual(second.owner("Ren", "Bo").usage(), { spent: 1, reserved: 0, calls: 0 });
    } finally { first.close(); second.close(); }
  }
});

test("ES-19, ES-20: a replaced approval adapter cannot race the same owner's new refusal", async t => {
  const { approvalAdapter } = await import("../src/local-adapter.ts");
  const file = database(t);
  const first = new DurableRoom(file, key), second = new DurableRoom(file, key);
  t.after(() => { first.close(); second.close(); });
  first.join("Ren", "Bo", grant);
  first.join("Mira", "Ada", grant);
  const member = first.member("Ren");
  member.send("claim", claim);
  assert.throws(() => member.send("start", start), /approval_required/);
  const before = first.view();
  const pending = { type: "pending" };
  const old = approvalAdapter(first, "Ren", "Bo");
  const prior = old.connect(old.ticket)!;
  const other = approvalAdapter(first, "Mira", "Ada");
  const unrelated = other.connect(other.ticket)!;
  const queue = prior.request(pending);
  assert.equal(queue.type, "pending");
  const id = queue.requests[0]!.id;
  const late = { type: "decide", id, answer: "allow-once" };
  const unused = approvalAdapter(first, "Ren", "Bo");
  const next = approvalAdapter(second, "Ren", "Bo");
  assert.equal(next.connect(prior.ticket), undefined);
  assert.deepEqual(prior.request(pending), queue);
  const live = next.connect(next.ticket)!;
  assert.deepEqual(live.request(pending), queue);
  assert.equal(prior.request(late).type, "refused");
  assert.equal(prior.request(pending).type, "refused");
  assert.equal(old.connect(prior.ticket), undefined);
  assert.equal(unused.connect(unused.ticket), undefined);
  assert.deepEqual(unrelated.request(pending), { type: "pending", requests: [] });
  assert.equal(live.request({ ...late, answer: "deny" }).type, "decided");
  assert.equal(live.request(late).type, "refused");
  assert.throws(() => member.send("start", start), /approval_denied/);
  assert.deepEqual(first.view(), before);
  assert.equal(second.executions, 0);
});

test("ES-07, ES-19: switching member connections preserves pending work for the current client only", async t => {
  const { localAdapter, approvalAdapter } = await import("../src/local-adapter.ts");
  const file = database(t);
  const first = new DurableRoom(file, key), second = new DurableRoom(file, key);
  t.after(() => { first.close(); second.close(); });
  first.join("Ren", "Bo", grant);
  first.join("Mira", "Ada", grant);
  const port = first.member("Ren");
  const old = localAdapter(port);
  const prior = old.connect(old.ticket)!;
  const peer = localAdapter(first.member("Mira"));
  const unrelated = peer.connect(peer.ticket)!;
  const owner = approvalAdapter(first, "Ren", "Bo");
  const approval = owner.connect(owner.ticket)!;
  const proposal = { type: "send", command: claim, id: "claim" };
  const held = prior.request(proposal);
  assert.equal(held.type, "recorded");
  const dispatch = { type: "send", command: start, id: "start" };
  assert.equal(prior.request(dispatch).type, "refused");
  const pending = approval.request({ type: "pending" });
  assert.equal(pending.type, "pending");
  const unused = localAdapter(port);
  const next = localAdapter(second.member("Ren"));
  assert.equal(next.connect(prior.ticket), undefined);
  assert.deepEqual(prior.request(proposal), held);
  const live = next.connect(next.ticket)!;
  assert.deepEqual(live.request(proposal), held);
  assert.equal(approval.request({ type: "decide", id: pending.requests[0]!.id, answer: "allow-once" }).type, "decided");
  assert.equal(prior.request(dispatch).type, "refused");
  assert.equal(first.view().work.clean.phase, "held");
  assert.equal(prior.request({ type: "read" }).type, "refused");
  assert.equal(old.connect(prior.ticket), undefined);
  assert.equal(unused.connect(unused.ticket), undefined);
  assert.equal(unrelated.request({ type: "read" }).type, "view");
  const receipt = live.request(dispatch);
  assert.equal(receipt.type, "recorded");
  assert.deepEqual(live.request(dispatch), receipt);
  assert.equal(first.view().events.filter(e => e.type === "sandbox.dispatched").length, 1);
  assert.equal(first.owner("Ren", "Bo").usage().reserved, 1);
  assert.equal(first.owner("Mira", "Ada").usage().reserved, 0);
});
