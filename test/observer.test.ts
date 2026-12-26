import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { assess } from "../adapters/openclaw/index.ts";
import { DurableRoom } from "../src/durable-room.ts";
import { observeCleanCheck } from "../src/observer.ts";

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
