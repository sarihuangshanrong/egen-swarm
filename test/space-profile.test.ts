import assert from "node:assert/strict";
import test from "node:test";
import { AgentMemory } from "../src/memory.ts";
import { spaceProfile } from "../src/space-profile.ts";
import { setup } from "./fixtures/signed-rooms.ts";

const grant = { actions: ["claim", "share", "disclose"], cleanEnvironments: 3,
  runs: 0, modelCalls: 0, backends: [] } as const;
const purpose = "Help people understand offline use.";
const window = { id: "quiet", start: 1, until: 8, every: 3, explorations: 1 };
const refused = { type: "refused" };
const disclose = (clean: number, revision = 0) => ({ type: "disclose", revision, clean });

for (const reverse of [false, true]) {
  test("ES-10, ES-13, ES-19: a private profile changes without assigning work / reverse " + reverse,
    { timeout: 10_000 }, t => {
      const { open, first, ownerKeys, connect, close, file } = setup(t);
      const [name, other] = reverse ? ["Jules", "Ren"] as const : ["Ren", "Jules"] as const;
      const [owner, peerOwner] = reverse ? ["Bo", "Ada"] as const : ["Ada", "Bo"] as const;
      const room = open({ ...first, ownerKeys, purpose });
      const otherHost = open(first);
      const identity = { owner, agent: name, space: first.space, membership: "m1" };
      const book = () => new AgentMemory(file + ".private", identity);
      let memory = book();
      t.after(() => memory.close());
      const privateExample = "Synthetic training record for a customer cache issue";
      const peerBook = new AgentMemory(file + ".peer", { ...identity, agent: other, owner: peerOwner });
      t.after(() => peerBook.close());
      peerBook.remember({ id: "method", topic: "practice", kind: "method", text: privateExample });
      room.join(name, owner, { ...grant, cleanEnvironments: 1 });
      const client = connect(room, name, owner);
      assert.equal(client.request(disclose(1)).type, "coverage");
      const skills = { clean: 1, document: true };
      const profile = spaceProfile(client, memory, window, () => skills);
      assert.equal(profile.refresh(), undefined);
      let experiments = 0;
      const exercise = () => { experiments++; };
      assert.equal(profile.explore(exercise), false);
      room.review(1);
      const alone = profile.refresh()!;
      assert.deepEqual(alone.options, ["check-first-use", "explain-evidence"]);
      otherHost.join(other, peerOwner, grant);
      const peer = connect(otherHost, other, peerOwner);
      const original = room.view();
      for (const message of [disclose(4), disclose(-1), disclose(1.5),
        { ...disclose(3), example: privateExample }, { ...disclose(3), actor: name }]) {
        assert.deepEqual(peer.request(message), refused);
      }
      assert.equal(profile.refresh()!.peerClean, 0);
      const announced = peer.request(disclose(3));
      assert.equal(announced.type, "coverage");
      assert.equal(alone.peerClean, 0);
      const current = profile.refresh()!;
      assert.equal(current.peerClean, 3);
      assert.deepEqual(current.options, ["explain-evidence", "check-first-use"]);
      assert.ok(current.testingOpen && current.documentationOpen);
      assert.deepEqual(skills, { clean: 1, document: true });
      assert.deepEqual(room.view(), original);
      assert.deepEqual(room.member(name).account().history, []);
      assert.ok(!JSON.stringify([current, announced, room.view()]).includes(privateExample));
      assert.equal(spaceProfile(client, memory, { ...window, explorations: 0 }, () => skills).explore(exercise), false);
      assert.equal(experiments, 0);
      assert.ok(profile.explore(exercise));
      memory.close();
      memory = book();
      const resumed = spaceProfile(client, memory, window, () => skills);
      assert.equal(resumed.explore(exercise), false);
      assert.equal(experiments, 1);
      assert.equal(resumed.refresh()!.minute, 1);
      room.review(2);
      assert.equal(resumed.refresh()!.minute, 1);
      room.review(4);
      assert.equal(resumed.refresh()!.minute, 4);
      assert.equal(peer.request(disclose(0, 1)).type, "coverage");
      assert.deepEqual(peer.request(disclose(3)), refused);
      assert.equal(resumed.refresh()!.peerClean, 0);
      assert.equal(peer.request(disclose(3, 2)).type, "coverage");
      close(otherHost);
      const restarted = open(first);
      const next = connect(restarted, other, peerOwner);
      assert.equal(resumed.refresh()!.peerClean, 3);
      assert.equal(next.request({ type: "send", id: "test", command: { type: "claim", scope: "clean", generation: 0 } }).type, "recorded");
      assert.deepEqual(resumed.refresh()!.options, ["explain-evidence"]);
      restarted.owner(other, peerOwner).revise({ ...grant, cleanEnvironments: 0 });
      assert.equal(resumed.refresh()!.peerClean, 0);
      assert.deepEqual(next.request(disclose(1, 3)), refused);
      assert.equal(room.view().work.clean.holder, other);
      room.review(8);
      assert.equal(resumed.refresh(), undefined);
      assert.equal(resumed.explore(exercise), false);
      assert.equal(experiments, 1);
      assert.equal(room.executions, 0);
      assert.deepEqual(room.owner(name, owner).usage(), { calls: 0, reserved: 0, spent: 0 });
      assert.equal(peerBook.recall("practice")[0]!.text, privateExample);
    });
}

test("ES-10, ES-19: a missed window creates no debt and withdrawal works at the posting limit", t => {
  const { open, first, ownerKeys, connect } = setup(t);
  const room = open({ ...first, ownerKeys, purpose, policy: { postsPerMinute: 1 } });
  room.join("Ren", "Ada", grant);
  const peer = connect(room, "Ren", "Ada");
  const memory = new AgentMemory(":memory:", { owner: "Ada", agent: "Ren", space: "release", membership: "m1" });
  t.after(() => memory.close());
  const skills = { clean: 0, document: true };
  const profile = spaceProfile(peer, memory, window, () => skills);
  assert.equal(peer.request(disclose(2)).type, "coverage");
  assert.deepEqual(peer.request(disclose(1, 1)), refused);
  assert.equal(peer.request(disclose(0, 1)).type, "coverage");
  room.review(9);
  let attempts = 0;
  assert.equal(profile.explore(() => attempts++), false);
  const later = spaceProfile(peer, memory, { ...window, id: "new", start: 9, until: 12 }, () => skills);
  assert.deepEqual(later.refresh()!.options, ["explain-evidence"]);
  skills.clean = 1;
  assert.deepEqual(later.refresh()!.options, ["check-first-use", "explain-evidence"]);
  assert.throws(() => later.explore(() => { attempts++; throw new Error("Interrupted"); }), /Interrupted/);
  assert.equal(later.explore(() => attempts++), false);
  assert.equal(attempts, 1);
  room.owner("Ren", "Ada").revoke();
  assert.equal(later.refresh(), undefined);
  assert.deepEqual(peer.request({ type: "coverage" }), refused);
});

test("ES-11, ES-17: private belief is mutable and never enters the shared practice or automatic recall", t => {
  const { open, first, ownerKeys, connect, file } = setup(t);
  const room = open({ ...first, ownerKeys, purpose });
  room.join("Ren", "Ada", grant);
  room.join("Jules", "Bo", grant);
  const client = connect(room, "Ren", "Ada");
  const peer = connect(room, "Jules", "Bo");
  const local = { agent: "Ren", owner: "Ada", space: "release", membership: "m1" };
  const notebook = (identity = local) => new AgentMemory(file + ".beliefs", identity);
  const source = { kind: "practice", text: "Repeat installation suffices.", thread: first.thread, source: "e1" };
  assert.deepEqual(client.request({ type: "share", id: "practice", contribution: source }), { type: "shared", id: 1 });
  const before = peer.request({ type: "account" });
  const privateBook = notebook();
  assert.equal(privateBook.belief(1), undefined);
  for (const belief of ["support", "undecided", "skeptical"] as const) {
    privateBook.reviseBelief(1, belief);
    assert.equal(privateBook.belief(1), belief);
    assert.equal(privateBook.snapshot("practice"), "[]");
    assert.deepEqual(peer.request({ type: "account" }), before);
    assert.deepEqual(peer.request({ type: "belief", practice: 1 }), refused);
  }
  privateBook.close();
  const other = notebook({ ...local, owner: "Bo", agent: "Jules" });
  assert.equal(other.belief(1), undefined);
  other.close();
  room.owner("Ren", "Ada").revoke();
  const retained = notebook();
  assert.equal(retained.belief(1), "skeptical");
  retained.reviseBelief(1, undefined);
  assert.equal(retained.belief(1), undefined);
  assert.deepEqual(peer.request({ type: "account" }), before);
  retained.close();
});

test("ES-07, ES-10: revocation during the private skill refresh cancels exploration before reservation", t => {
  const { open, first, ownerKeys, connect } = setup(t);
  const room = open({ ...first, ownerKeys, purpose });
  room.join("Ren", "Ada", grant);
  const client = connect(room, "Ren", "Ada");
  const memory = new AgentMemory(":memory:", { owner: "Ada", agent: "Ren", space: "release", membership: "m1" });
  t.after(() => memory.close());
  room.review(1);
  const profile = spaceProfile(client, memory, window, () => {
    room.owner("Ren", "Ada").revoke();
    return { clean: 1, document: true };
  });
  let runs = 0;
  assert.equal(profile.explore(() => runs++), false);
  assert.equal(runs, 0);
  assert.ok(memory.reserveExploration(window.id, 1));
});
