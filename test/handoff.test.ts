import assert from "node:assert/strict";
import test from "node:test";
import { assess } from "../adapters/openclaw/index.ts";
import { handoffTrial } from "../scripts/handoff.ts";
import { handoffDeadline, handoffPlan, handoffResults } from "../scripts/handoff-metrics.ts";
import { observerSession } from "../src/observer.ts";
import { InnerWorld } from "../src/inner-world.ts";
import { AgentMemory } from "../src/memory.ts";
import { Peer } from "../src/peer.ts";
import { Sandbox } from "../src/sandbox.ts";
import { actions } from "../src/security.ts";
import { Space } from "../src/space.ts";

test("ES-03, ES-07, ES-17: direct evidence, validated recall and forgetting survive both handoffs", async () => {
  const rows = await Promise.all(handoffPlan.map(plan => handoffTrial(plan, port => ({
    session: observerSession(port, { async exchange(input) { return assess(input); }, close() {} }),
    exited: Promise.resolve(true),
  }))));
  const summary = handoffResults(rows);
  for (const [route, outcome] of Object.entries(summary)) {
    assert.equal(outcome.verified, route === "unchecked" ? 0 : 2);
    assert.equal(outcome.missed, route === "unchecked" ? 2 : 0);
    assert.equal(outcome.falseWakes, 0);
  }
  assert.equal(summary.fresh!.requestsPerVerified, 4);
  assert.equal(summary.retained!.requestsPerVerified, 3);
  assert.equal(summary.forgotten!.requestsPerVerified, 4);
  assert.equal(summary.unchecked!.requestsPerVerified, null);
  assert.equal(summary.lookup!.requestsPerVerified, 1);
  assert.equal(summary.rules!.requestsPerVerified, 0);
  assert.throws(() => handoffResults(rows.slice(1)));
  assert.throws(() => handoffResults(rows.toReversed()));
  rows[0]!.wallMs = handoffDeadline + 1;
  const late = handoffResults(rows).fresh!;
  assert.equal(late.verified, 1);
  assert.equal(late.requestsPerVerified, 8);
  assert.equal(late.msPerVerified, rows[0]!.wallMs + rows.at(-1)!.wallMs);
  rows.at(-1)!.charges++;
  assert.equal(handoffResults(rows).fresh!.verified, 0);
});

test("An observer failure still costs a request and cannot authorize a dispatch", async () => {
  const row = await handoffTrial(handoffPlan[0]!, port => ({
    session: observerSession(port, { async exchange() { throw new Error("Closed"); }, close() {} }),
    exited: Promise.resolve(false),
  }));
  assert.equal(row.failed, true);
  assert.equal(row.requests, 1);
  assert.equal(row.executions, 0);
  assert.equal(row.charges, 0);
  assert.equal(row.supportedV2, false);
});

test("ES-03, ES-07: a private wait expires when another volunteer hands back the check", async () => {
  const room = new Space("Ada", new Sandbox());
  const grant = { actions, runs: 2, modelCalls: 2, backends: ["jev"] } as const;
  const writer = room.join("Mira", grant).member;
  const reviewer = room.join("Ren", grant);
  writer.send({ type: "claim", scope: "draft", generation: 0 });
  const memory = new AgentMemory(":memory:", { owner: "Bo", agent: "Ren", space: "release", membership: "one" });
  try {
    let calls = 0;
    const peer = new Peer(reviewer.member, memory, new InnerWorld(memory, {
      jev: async () => ++calls === 1 ? "wait" : "wake",
    }), false);
    assert.equal(await peer.propose(), undefined);
    assert.equal(await peer.propose(), undefined);
    assert.equal(calls, 1);
    writer.send({ type: "claim", scope: "clean", generation: 0 });
    writer.send({ type: "release", scope: "clean", generation: 1 });
    const offer = await peer.propose();
    assert.ok(offer);
    offer();
    assert.equal(room.view().work.clean.holder, "Ren");
    assert.equal(reviewer.owner.usage().calls, 2);
  } finally { memory.close(); }
});

test("ES-03, ES-07: a grant change invalidates a cached wake before a new offer", async () => {
  const room = new Space("Ada", new Sandbox());
  const grant = { actions, runs: 2, modelCalls: 2, backends: ["jev"] } as const;
  room.join("Mira", grant).member.send({ type: "claim", scope: "draft", generation: 0 });
  const reviewer = room.join("Ren", grant);
  const memory = new AgentMemory(":memory:", { owner: "Bo", agent: "Ren", space: "release", membership: "one" });
  try {
    const peer = new Peer(reviewer.member, memory, new InnerWorld(memory, { jev: async () => "wake" }), false);
    const offer = await peer.propose();
    assert.ok(offer);
    reviewer.owner.revise({ ...grant, backends: [] });
    assert.throws(offer, /stale/);
    assert.equal(await peer.propose(), undefined);
    assert.equal(reviewer.owner.usage().calls, 1);
    assert.equal(room.view().work.clean.phase, "open");
  } finally { memory.close(); }
});

for (const change of ["none", "handoff", "revision", "unobserved release"] as const) {
  test("ES-03, ES-19: overlapping attention reads during " + change, async () => {
    const room = new Space("Ada", new Sandbox());
    const grant = { actions, runs: 2, modelCalls: 2, backends: ["jev"] } as const;
    const writer = room.join("Mira", grant).member;
    const reviewer = room.join("Ren", grant);
    writer.send({ type: "claim", scope: "draft", generation: 0 });
    const memory = new AgentMemory(":memory:", { owner: "Bo", agent: "Ren", space: "release", membership: "one" });
    try {
      let respond!: (answer: "wake") => void;
      const pending = new Promise<"wake">(resolve => { respond = resolve; });
      let calls = 0;
      const peer = new Peer(reviewer.member, memory, new InnerWorld(memory, {
        jev: async () => ++calls === 1 ? pending : "wake",
      }), false);
      const first = peer.propose();
      const duplicate = peer.propose();
      if (change === "handoff" || change === "unobserved release") {
        writer.send({ type: "claim", scope: "clean", generation: 0 });
        writer.send({ type: "release", scope: "clean", generation: 1 });
      }
      if (change === "revision") reviewer.owner.revise(grant);
      let fresh = change === "handoff" || change === "revision" ? await peer.propose() : undefined;
      respond("wake");
      const stale = await first;
      assert.equal(await duplicate, undefined);
      if (change !== "none") {
        assert.equal(stale, undefined);
        if (change === "unobserved release") fresh = await peer.propose();
        assert.ok(fresh);
        assert.ok(await peer.propose(), "the old result cannot erase a newer wake");
      } else assert.ok(stale);
      assert.equal(reviewer.owner.usage().calls, change === "none" ? 1 : 2);
      const offer = fresh ?? stale;
      assert.ok(offer);
      offer();
      assert.equal(room.view().work.clean.holder, "Ren");
      assert.equal(reviewer.owner.usage().spent, 0);
    } finally { memory.close(); }
  });
}
