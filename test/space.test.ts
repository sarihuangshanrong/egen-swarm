import assert from "node:assert/strict";
import test from "node:test";
import { Sandbox } from "../src/sandbox.ts";
import { broad, qualified, Space, type Grant } from "../src/space.ts";
import { scenarios, simulate } from "../src/simulation.ts";
import { actions } from "../src/security.ts";

const grant: Grant = { actions, execution: "allow", runs: 1, modelCalls: 2, backends: ["local"] };
const allowed: Grant = { ...grant, reminder: { check: "clean", until: 5 } };
const claim = { type: "claim", scope: "clean", generation: 0 } as const;
const start = { type: "dispatch", scope: "clean", generation: 1 } as const;

function setup() {
  const bench = new Sandbox();
  const space = new Space("Ada", bench);
  const mira = space.join("Mira", grant);
  const jules = space.join("Jules", allowed);
  const ren = space.join("Ren", allowed);
  return { bench, space, mira, jules, ren };
}

test("ES-06, ES-07: racing offers and a late start cannot bypass a handoff", () => {
  const { mira, jules, space } = setup();
  const offer = mira.member.prepare(claim);
  const other = jules.member.prepare(claim);
  assert.deepEqual(offer(), offer());
  assert.throws(other, /Occupied/);
  const delayed = mira.member.prepare(start);
  mira.member.pause();
  assert.equal(space.view().work.clean.phase, "open");
  jules.member.send({ ...claim, generation: 1 });
  mira.member.resume();
  assert.throws(delayed, /stale/);
  assert.throws(() => mira.member.send(start), /holder/);
  assert.throws(() => jules.member.send(start), /holder/);
  jules.member.send({ ...start, generation: 2 });
  assert.equal(jules.owner.usage().reserved, 1);
  assert.equal(mira.owner.usage().reserved, 0);
});

test("ES-07: an unresolved dispatch fences even a different use of the physical slot", () => {
  const { bench, space, mira, jules } = setup();
  mira.member.send(claim);
  const dispatch = mira.member.prepare(start);
  dispatch();
  assert.deepEqual(dispatch(), space.view().events.at(-1));
  mira.owner.revoke();
  assert.throws(dispatch, /Inactive/);
  assert.throws(() => mira.member.read(), /Inactive/);
  space.reconcile("c1");
  space.review(5);
  assert.equal(space.view().work.clean.phase, "unknown");
  assert.throws(() => jules.member.send({ ...claim, generation: 1 }), /Occupied/);
  jules.member.send({ ...claim, scope: "workaround" });
  assert.throws(() => jules.member.send({ ...start, scope: "workaround" }), /occupied/);
  assert.equal(mira.owner.usage().reserved, 1);
  assert.equal(jules.owner.usage().reserved, 0);
  bench.resolve("c1", "cancelled");
  assert.throws(() => bench.resolve("c1", "completed"), /Terminal/);
  space.reconcile("c1");
  assert.deepEqual(mira.owner.usage(), { reserved: 0, calls: 0, spent: 0 });
  assert.deepEqual(space.view().work.clean, { phase: "open", generation: 1 });
});

test("A verified late completion settles once against the original owner grant", () => {
  const { space, bench, mira, jules } = setup();
  mira.member.send(claim);
  mira.member.send(start);
  bench.resolve("c1", "completed");
  mira.owner.revoke();
  assert.throws(() => bench.resolve("c1", "cancelled"), /Terminal/);
  space.reconcile("c1");
  space.reconcile("c1");
  assert.deepEqual(mira.owner.usage(), { spent: 1, reserved: 0, calls: 0 });
  assert.equal(jules.owner.usage().spent, 0);
  assert.equal(space.view().events.filter(e => e.type === "sandbox.observed").length, 1);
  assert.throws(() => jules.member.send({ ...claim, generation: 1 }), /Occupied/);
});

test("ES-01: spending authority is checked again at dispatch", () => {
  const { space, mira } = setup();
  mira.member.send(claim);
  const send = mira.member.prepare(start);
  mira.owner.revise({ ...grant, runs: 0 });
  assert.throws(send, /stale/);
  assert.throws(() => mira.member.send(start), /limit/);
  assert.equal(space.view().work.clean.phase, "held");
  assert.equal("revise" in mira.member, false);
});

test("ES-14, ES-15: a public mention, voluntary decline, private limits and two automatic reminders", () => {
  const { space, mira, jules, ren } = setup();
  mira.member.send({ type: "invite", peer: "Jules" });
  jules.member.send({ type: "decline" });
  const outsider = ren.member.read();
  assert.equal(outsider.events[1]?.mention, "Jules");
  assert.equal(outsider.events[2]?.type, "work.declined");
  outsider.events.length = 0;
  mira.member.send(claim);
  const request = mira.member.send({ type: "request", scope: "clean" });
  const first = jules.member.prepareReminder(request.id);
  const second = ren.member.prepareReminder(request.id);
  assert.throws(mira.member.prepareReminder(request.id), /denied/);
  const event = first();
  assert.throws(second, /Already/);
  assert.throws(() => ren.member.prepareReminder(event.id), /Missing/);
  assert.equal(event.actor, "Jules");
  assert.equal(event.automatic, true);
  assert.equal(space.view().events.length, 6);
  assert.doesNotMatch(JSON.stringify(space.view()), /modelCalls|backends|budget|rule_id|reserved|calls|owner/);
  assert.equal(jules.owner.usage().calls, 0);
});

for (const change of ["revoked", "paused", "released", "expired"] as const) {
  test(`ES-15: pending notice is suppressed when ${change}`, () => {
    const { space, mira, jules } = setup();
    mira.member.send(claim);
    const request = mira.member.send({ type: "request", scope: "clean" });
    const send = jules.member.prepareReminder(request.id);
    if (change === "revoked") jules.owner.revise(grant);
    if (change === "paused") jules.member.pause();
    if (change === "released") mira.member.send({ type: "release", scope: "clean", generation: 1 });
    if (change === "expired") space.review(5);
    assert.throws(send);
    assert.equal(space.view().events.some(e => e.automatic), false);
  });
}

test("ES-08: a review can make a delay visible without appointing a volunteer", () => {
  const { space, ren } = setup();
  space.review(5);
  assert.equal(ren.member.read().events.at(-1)?.type, "goal.review");
  ren.member.send({ type: "clarify" });
  assert.ok(Object.values(space.view().work).every(item => !item.holder));
});

test("ES-09: only the latest evidence-backed version can be accepted by the requester", () => {
  const { space, mira, jules, ren, bench } = setup();
  ren.member.send({ ...claim, scope: "draft" });
  const valid = { type: "draft", text: qualified, sources: ["run/42", "run/43"] } as const;
  const draft = () => ren.member.send({ ...valid, sources: [...valid.sources] });
  assert.throws(draft, /Unsupported/);
  mira.member.send(claim);
  mira.member.send(start);
  bench.resolve("c1", "completed");
  space.reconcile("c1");
  jules.member.send({ ...claim, scope: "workaround" });
  jules.member.send({ ...start, scope: "workaround" });
  bench.resolve("w1", "completed");
  space.reconcile("w1");
  // Model-authored wording has a separate review boundary.
  const external = JSON.parse(JSON.stringify({ ...valid, text: "Set up online once to start offline." }));
  assert.throws(() => ren.member.send(external), /Unsupported/);
  draft();
  assert.throws(() => space.accept("Ren", 1), /Review/);
  space.accept("Ada", 1);
  ren.member.send({ type: "draft", text: broad, sources: ["run/41"] });
  assert.equal(space.view().accepted, undefined);
  assert.equal(space.view().draft?.disputed, true);
  assert.throws(() => space.accept("Ada", 1), /Review/);
  assert.throws(() => space.accept("Ada", 2), /Review/);
});

for (const scenario of scenarios) {
  test(`Five interchangeable peers / ${scenario}: replay with Pi and rules in either order`, async () => {
    const first = await simulate({ scenario });
    const baseline = await simulate({ scenario, mode: "rules" });
    const shuffled = await simulate({ scenario, order: ["Sol", "Ren", "Mira", "Jules", "Kai"] });
    assert.equal(first.piCalls > 0, true);
    assert.equal(baseline.piCalls, 0);
    assert.deepEqual(first.events, baseline.events);
    assert.notEqual(first.events[2]?.actor, shuffled.events[2]?.actor);
    for (const run of [first, shuffled]) {
      assert.equal(run.executions, scenario === "unknown" ? 0 : 2);
      assert.equal(run.status, scenario === "unknown" ? "blocked" : "accepted");
      assert.equal(run.events.filter(e => e.automatic).length, scenario === "reminders" ? 1 : 0);
      assert.equal(run.events.filter(e => e.type === "sandbox.dispatched" && e.scope === "clean").length,
        scenario === "cancelled" ? 2 : 1);
      assert.equal(run.events.some(e => e.type === "draft.challenged"), ["single", "open", "reminders"].includes(scenario));
      if (scenario === "open") assert.ok(run.conflicts >= 7);
      assert.equal(run.events.some(e => e.type === "draft.published"), false);
    }
  });
}

test("ES-19: a grant change during proposal preparation invalidates the snapshot", async () => {
  const { AgentMemory } = await import("../src/memory.ts");
  const { InnerWorld } = await import("../src/inner-world.ts");
  const { Peer } = await import("../src/peer.ts");
  const { mira, space } = setup();
  const memory = new AgentMemory(":memory:", { owner: "Bo", agent: "Mira", space: "release", membership: "1" });
  try {
    const peer = new Peer(mira.member, memory, new InnerWorld(memory), true);
    const old = peer.propose();
    mira.owner.revise(grant);
    assert.equal(await old, undefined);
    assert.equal(space.view().work.draft.phase, "open");
    const fresh = await peer.propose();
    assert.ok(fresh);
    fresh();
    assert.equal(space.view().work.draft.holder, "Mira");
  } finally { memory.close(); }
});

test("ES-04: an evidence request belongs to the current requester, writer and opening", () => {
  const { space, mira, jules } = setup();
  const latest = () => space.view().events.at(-1)!.id;
  assert.throws(() => space.requestEvidence("Ada", latest()), /gap/);
  const draft = { ...claim, scope: "draft" } as const;
  mira.member.send(draft);
  const current = latest();
  assert.throws(() => space.requestEvidence("Mira", current), /gap/);
  space.requestEvidence("Ada", current);
  assert.deepEqual(mira.member.read(), jules.member.read());
  assert.throws(() => space.requestEvidence("Ada", latest()), /gap/);
  mira.member.send({ type: "release", scope: "draft", generation: 1 });
  jules.member.send({ ...draft, generation: 1 });
  assert.throws(() => space.requestEvidence("Ada", current), /gap/);
  space.requestEvidence("Ada", latest());
  mira.member.send(claim);
  assert.throws(() => space.requestEvidence("Ada", latest()), /gap/);
  mira.member.send({ type: "release", scope: "clean", generation: 1 });
  space.requestEvidence("Ada", latest());
  assert.equal(space.view().events.filter(e => e.type === "goal.evidence").length, 3);
});
