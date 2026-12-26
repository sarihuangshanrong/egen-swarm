import assert from "node:assert/strict";
import test from "node:test";
import { InnerWorld } from "../src/inner-world.ts";
import { AgentMemory } from "../src/memory.ts";
import { Sandbox } from "../src/sandbox.ts";
import { actions, type Grant, type SpacePolicy } from "../src/security.ts";
import { Space, type Command } from "../src/space.ts";

const grant: Grant = { actions, runs: 2, modelCalls: 2, backends: ["local", "remote", "jev"] };
const claim = { type: "claim", scope: "clean", generation: 0 } as const;
const start = { type: "dispatch", scope: "clean", generation: 1 } as const;

function setup(policy: SpacePolicy = {}) {
  const bench = new Sandbox();
  const space = new Space("Ada", bench, policy);
  const mira = space.join("Mira", grant);
  const jules = space.join("Jules", grant);
  return { space, mira, jules, bench };
}

test("ES-19: owner permissions and a space restriction are intersected at execution", () => {
  const { mira, jules, bench } = setup({ deny: ["dispatch"], denyBackends: ["remote", "jev"] });
  mira.owner.revise({ ...grant, execution: "allow" });
  mira.member.send(claim);
  assert.throws(() => mira.member.send(start), /policy_denied/);
  assert.equal(mira.owner.pending().length, 0);
  assert.equal(mira.member.permit().reserve("remote"), false);
  assert.equal(mira.member.permit().reserve("jev"), false);
  assert.equal(mira.member.permit().reserve("local"), true);
  assert.equal(bench.executions, 0);
  jules.owner.revise({ ...grant, actions: [] });
  assert.throws(() => jules.member.send({ type: "clarify" }), /policy_denied/);
  assert.equal("decide" in jules.member, false);
});

test("ES-19: malformed controls and unrecognized commands cannot change public state", () => {
  const { space, mira } = setup();
  const before = space.view();
  for (const value of [
    { ...claim, actor: "Jules" }, { ...claim, scope: "unsupported" }, { ...claim, generation: -1 },
    { ...start, scope: "draft" }, { type: "owner.approve" }, { type: "publish" },
    { type: "clarify", privateText: "sensitive" }, { type: "draft", text: "sensitive", sources: "run/41" },
  ]) assert.throws(() => mira.member.send(value as Command), /malformed/);
  assert.deepEqual(space.view(), before);
  assert.doesNotMatch(JSON.stringify(mira.owner.audit()), /sensitive|Jules|publish/);
  assert.throws(() => space.join("journal", grant), /Invalid/);
  assert.throws(() => space.join("Ren\nTimer", grant), /Invalid/);
  assert.throws(() => setup({ deny: ["bad"] } as unknown as SpacePolicy), /Invalid/);
  assert.throws(() => mira.owner.revise({ ...grant, runs: -1 }), /Invalid/);
});

test("ES-20: only the bound owner can allow one exact dispatch, and review has no effect by itself", () => {
  const { space, mira, jules } = setup();
  mira.member.send(claim);
  const before = space.view();
  const send = mira.member.prepare(start);
  assert.throws(send, /approval_required/);
  assert.throws(send, /approval_required/);
  assert.equal(mira.owner.pending().length, 1);
  const request = mira.owner.pending()[0]!;
  assert.equal(request.generation, 1);
  assert.equal(request.check, "clean");
  assert.deepEqual(jules.owner.pending(), []);
  assert.throws(() => jules.owner.decide(request.id, "allow-once"), /approval_expired/);
  mira.owner.decide(request.id, "allow-once");
  assert.deepEqual(space.view(), before);
  assert.equal(mira.owner.usage().reserved, 0);
  assert.throws(() => mira.owner.decide(request.id, "allow-once"), /approval_expired/);
  mira.member.send({ ...claim, scope: "workaround" });
  assert.throws(() => mira.member.send({ ...start, scope: "workaround" }), /approval_required/);
  const sent = send();
  assert.deepEqual(send(), sent);
  assert.equal(mira.owner.usage().reserved, 1);
  assert.equal(mira.owner.audit().filter(e => e.reason === "consumed").length, 1);
  assert.doesNotMatch(JSON.stringify(space.view()), /approval|bindingVersion|allow-once/);
});

for (const reason of ["denied", "timed out", "paused", "revoked", "revised", "released"] as const) {
  test(`ES-20: a request fails closed when ${reason}`, () => {
    const { space, mira, bench } = setup();
    mira.member.send(claim);
    const send = mira.member.prepare(start);
    assert.throws(send, /approval_required/);
    const request = mira.owner.pending()[0]!;
    if (reason === "denied") mira.owner.decide(request.id, "deny");
    else mira.owner.decide(request.id, "allow-once");
    if (reason === "timed out") space.review(request.expiresAt);
    if (reason === "paused") { mira.member.pause(); mira.member.resume(); }
    if (reason === "revoked") mira.owner.revoke();
    if (reason === "revised") mira.owner.revise(grant);
    if (reason === "released") {
      mira.member.send({ ...start, type: "release" });
      mira.member.send({ ...claim, generation: 1 });
      assert.throws(() => mira.member.send({ ...start, generation: 2 }), /approval_required/);
    }
    assert.throws(send);
    assert.equal(bench.executions, 0);
    assert.equal(mira.owner.usage().reserved, 0);
    assert.equal(space.view().events.some(e => e.type === "sandbox.dispatched"), false);
  });
}

test("ES-21: even a shareable excerpt with a credential shape stays local", async t => {
  const { mira, space } = setup();
  const memory = new AgentMemory(":memory:", { owner: "Bo", agent: "Mira", space: "release", membership: "m1" });
  t.after(() => memory.close());
  let calls = 0;
  const inner = new InnerWorld(memory, { jev: async () => { calls++; return "wake"; } });
  for (const excerpt of ["Authorization: Bearer test-value", "password = synthetic", "API_KEY: example"]) {
    const answer = await inner.assess({ topic: "x", excerpt, shareable: true }, mira.member.permit());
    assert.equal(answer, "uncertain");
  }
  assert.equal(calls, 0);
  assert.equal(mira.owner.usage().calls, 0);
  assert.ok(mira.owner.audit().every(e => e.reason === "disclosure_blocked"));
  assert.doesNotMatch(JSON.stringify([space.view(), mira.owner.audit()]), /test-value|synthetic|example/);
});

test("ES-21: repetitive posts are bounded per member and never block a release", () => {
  const { space, mira, jules } = setup({ postsPerMinute: 1 });
  mira.member.send(claim);
  for (let i = 0; i < 70; i++) assert.throws(() => mira.member.send({ type: "clarify" }), /rate_limited/);
  assert.equal(mira.owner.audit().length, 64);
  assert.equal(jules.owner.audit().length, 0);
  mira.member.send({ ...start, type: "release" });
  jules.member.send({ type: "clarify" });
  space.review(1);
  mira.member.send({ ...claim, generation: 1 });
  assert.equal(space.view().work.clean.holder, "Mira");
});
