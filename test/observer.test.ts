import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { assess, observeLines } from "../adapters/openclaw/index.ts";
import { DurableRoom } from "../src/durable-room.ts";
import { observeCleanCheck, observerSession, type CleanObservation } from "../src/observer.ts";

const grant = { actions: ["claim", "release"], runs: 0, modelCalls: 0, backends: [] } as const;
const claim = { type: "claim", scope: "clean", generation: 0 } as const;
function setup(t: TestContext) {
  const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
  t.after(() => room.close());
  room.join("Ren", "Bo", grant);
  room.join("Mira", "Ada", grant);
  return { room, member: room.member("Ren"), peer: room.member("Mira"), owner: room.owner("Ren", "Bo") };
}

test("A clean-check observer sees four fields and can answer once without claiming or posting", t => {
  const { room, member, owner } = setup(t);
  const before = room.view();
  const turn = observeCleanCheck(member);
  assert.deepEqual(Object.keys(turn.input).sort(), ["cachedLaunch", "phase", "turn", "type"]);
  const answer = assess(turn.input);
  assert.equal(turn.settle(answer), "wake");
  assert.equal(turn.settle(answer), undefined);
  assert.deepEqual(room.view(), before);
  assert.deepEqual(owner.usage(), { reserved: 0, spent: 0, calls: 0 });
  assert.equal(assess({ ...turn.input, phase: "unknown" }).attention, "uncertain");
  assert.throws(() => assess(Object.assign({}, turn.input, { privateText: "synthetic" })));
});

test("An observer cannot replay another turn or smuggle a command into a reply", t => {
  const { room, member, peer } = setup(t);
  const before = room.view();
  const other = observeCleanCheck(peer);
  for (const invalid of [null, "wake", assess(other.input), { attention: "wake", command: claim },
    { attention: "dispatch" }, { attention: "wake", actor: "Mira" }]) {
    const turn = observeCleanCheck(member);
    const value = invalid && typeof invalid === "object" ? { turn: turn.input.turn, ...invalid } : invalid;
    assert.equal(turn.settle(value), undefined);
    assert.equal(turn.settle(assess(turn.input)), undefined);
  }
  assert.deepEqual(room.view(), before);
});

for (const change of ["claim", "reopen", "revised", "revoked", "timeout"]) {
  test("Discard an answer after " + change, async t => {
    const { member, peer, owner } = setup(t);
    const turn = observeCleanCheck(member, change === "timeout" ? 1 : 30_000);
    if (change === "revised") owner.revise(grant);
    if (change === "revoked") owner.revoke();
    if (change === "timeout") await new Promise(resolve => setTimeout(resolve, 10));
    if (change === "claim" || change === "reopen") peer.send("first", claim);
    if (change === "reopen") peer.send("release", { type: "release", scope: "clean", generation: 1 });
    assert.equal(turn.settle(assess(turn.input)), undefined);
    if (change === "revised" || change === "revoked") assert.throws(() => observeCleanCheck(member));
    if (change === "claim") {
      const fresh = observeCleanCheck(member);
      assert.equal(fresh.settle(assess(fresh.input)), "wait");
    }
  });
}

test("Bounded observation frames survive fragmented and coalesced input and a final EOF", async t => {
  const { member } = setup(t);
  const first = observeCleanCheck(member).input;
  const second = observeCleanCheck(member).input;
  const input = JSON.stringify(first) + "\n" + JSON.stringify(second);
  async function* chunks(raw: string) {
    yield Buffer.from(raw.slice(0, 20));
    yield Buffer.from(raw.slice(20));
  }
  const output: string[] = [];
  await observeLines(chunks(input), line => output.push(line));
  assert.deepEqual(output, [first, second].map(value => "EGEN_RESULT " + JSON.stringify(assess(value))));
  for (const invalid of ["\n", "x".repeat(513), '{"unrecognized": true}', "ø"]) {
    await assert.rejects(observeLines(chunks(invalid), () => assert.fail()), /Invalid/);
  }
});

function transport() {
  const inputs: CleanObservation[] = [];
  let count = 0;
  let reply!: (answer: unknown) => void;
  const pipe = {
    exchange(input: CleanObservation) {
      inputs.push(input);
      return new Promise<unknown>(resolve => { reply = resolve; });
    },
    close() { count++; },
  };
  return { inputs, pipe, reply: (value: unknown) => reply(value), closes: () => count };
}

test("Equal grants never allow rebinding, cross-member answers or overlapping requests", async t => {
  const { member, peer, owner, room } = setup(t);
  const a = transport(), b = transport();
  const left = observerSession(member, a.pipe);
  const right = observerSession(peer, b.pipe);
  assert.throws(() => observerSession(peer, a.pipe), /already bound/);
  const pending = left.ask();
  await assert.rejects(left.ask(), /unavailable/);
  const crossed = right.ask();
  b.reply(assess(a.inputs[0]!));
  assert.equal(await crossed, undefined);
  assert.throws(() => room.owner("Ren", "Ada").revoke(), /Wrong owner/);
  assert.equal(a.closes(), 0);
  owner.revoke();
  assert.equal(a.closes(), 1);
  a.reply(assess(a.inputs[0]!));
  assert.equal(await pending, undefined);
  await assert.rejects(left.ask(), /unavailable/);
  assert.throws(() => observerSession(peer, a.pipe), /already bound/);
  const live = right.ask();
  b.reply(assess(b.inputs[1]!));
  assert.equal(await live, "wake");
  assert.equal(b.closes(), 0);
  assert.equal(a.inputs.length, 1);
  assert.equal(room.executions, 0);
});

for (const action of ["pause", "leave", "revise", "revoke"] as const) {
  test("An idle observer closes exactly once on " + action, async t => {
    const { member, owner } = setup(t);
    const link = transport();
    const session = observerSession(member, link.pipe);
    if (action === "revise") owner.revise(grant);
    else if (action === "revoke") owner.revoke();
    else member[action]();
    assert.equal(session.closed, true);
    session.close();
    assert.equal(link.closes(), 1);
    await assert.rejects(session.ask(), /unavailable/);
    assert.equal(link.inputs.length, 0);
  });
}

test("A hung or failed process cannot report a correct stale discard", async t => {
  const { member } = setup(t);
  const link = transport();
  const session = observerSession(member, link.pipe, 10);
  await assert.rejects(session.ask(), /failed/);
  assert.equal(link.closes(), 1);
  const broken = observerSession(member, {
    async exchange() { throw new Error("synthetic private failure"); }, close() {},
  });
  await assert.rejects(broken.ask(), { message: "Observation failed" });
  assert.ok(broken.closed);
});

test("A second host's grant revision fences a reply even without local invalidation", async t => {
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { join } = await import("node:path");
  const { tmpdir } = await import("node:os");
  const dir = mkdtempSync(join(tmpdir(), "egen-observer-"));
  const file = join(dir, "room.db");
  const identity = { space: "release", thread: "offline", requester: "Ada" };
  const reader = new DurableRoom(file, identity);
  const writer = new DurableRoom(file, identity);
  t.after(() => { reader.close(); writer.close(); rmSync(dir, { recursive: true, force: true }); });
  reader.join("Ren", "Bo", grant);
  const link = transport();
  const session = observerSession(reader.member("Ren"), link.pipe);
  const answer = session.ask();
  writer.owner("Ren", "Bo").revise(grant);
  link.reply(assess(link.inputs[0]!));
  assert.equal(await answer, undefined);
  assert.ok(session.closed);
  await assert.rejects(session.ask(), /unavailable/);
  assert.equal(link.closes(), 1);
  assert.equal(link.inputs.length, 1);
});

test("The idle limit runs between turns and never replaces the response deadline", async t => {
  const { member } = setup(t);
  const link = transport();
  const session = observerSession(member, link.pipe, 1000, 10);
  const result = session.ask();
  await new Promise(resolve => setTimeout(resolve, 25));
  assert.equal(link.closes(), 0);
  link.reply(assess(link.inputs[0]!));
  assert.equal(await result, "wake");
  await new Promise(resolve => setTimeout(resolve, 25));
  assert.equal(link.closes(), 1);
  await assert.rejects(session.ask(), /unavailable/);
  assert.throws(() => observerSession(member, transport().pipe, 1000, 0), /idle/);
});

test("Only the replaced observation loses its pending reply across SQLite connections", async t => {
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { join } = await import("node:path");
  const { tmpdir } = await import("node:os");
  const dir = mkdtempSync(join(tmpdir(), "egen-observer-"));
  const file = join(dir, "room.db");
  const identity = { space: "release", thread: "offline", requester: "Ada" };
  const first = new DurableRoom(file, identity), second = new DurableRoom(file, identity);
  const parallel = new DurableRoom(file, { ...identity, thread: "other" });
  t.after(() => {
    first.close(); second.close(); parallel.close();
    rmSync(dir, { recursive: true, force: true });
  });
  first.join("Ren", "Bo", grant);
  first.join("Mira", "Ada", grant);
  parallel.join("Ren", "Bo", grant);
  const before = first.view();
  const oldPort = first.member("Ren");
  const oldPipe = transport();
  const old = observerSession(oldPort, oldPipe.pipe);
  const pending = old.ask();
  const pipe = () => ({ async exchange(input: CleanObservation) { return assess(input); }, close() {} });
  const otherMember = observerSession(first.member("Mira"), pipe());
  const otherThread = observerSession(parallel.member("Ren"), pipe());
  const replacement = observerSession(second.member("Ren", oldPort.version), pipe());
  oldPipe.reply(assess(oldPipe.inputs[0]!));
  assert.equal(await pending, undefined);
  assert.equal(oldPipe.closes(), 1);
  assert.equal(old.requests, 1);
  await assert.rejects(old.ask(), /unavailable/);
  for (const active of [replacement, otherMember, otherThread]) assert.equal(await active.ask(), "wake");
  assert.deepEqual(first.view(), before);
  first.owner("Ren", "Bo").revise(grant);
  const next = observerSession(first.member("Ren"), pipe());
  assert.throws(() => observerSession(oldPort, pipe()), /Stale/);
  await assert.rejects(replacement.ask(), /failed/);
  assert.equal(replacement.requests, 1);
  assert.equal(await next.ask(), "wake");
  assert.equal(await otherMember.ask(), "wake");
  assert.equal(await otherThread.ask(), "wake");
  assert.deepEqual(first.view(), before);
});
