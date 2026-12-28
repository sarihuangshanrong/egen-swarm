import assert from "node:assert/strict";
import test from "node:test";
import { DatabaseSync } from "node:sqlite";
import { Sandbox } from "../src/sandbox.ts";
import { setup } from "./fixtures/signed-rooms.ts";

const grant = { actions: ["share", "claim", "dispatch"], runs: 1,
  execution: "allow", modelCalls: 0, backends: [] } as const;
const refused = { type: "refused" };
const post = (id: string, statement: object) => ({ type: "interpret", id, statement });

for (const reverse of [false, true]) {
  test("ES-09, ES-16: question a description of the group across three failures / reverse " + reverse,
    { timeout: 10_000 }, t => {
      const { first, ownerKeys, open, close, connect, file } = setup(t);
      const [name, peer] = reverse ? ["Mira", "Kai"] as const : ["Kai", "Mira"] as const;
      const [owner, other] = reverse ? ["Bo", "Ada"] as const : ["Ada", "Bo"] as const;
      const purpose = "Explain first use.";
      let executions = 0;
      for (const [i, thread] of ["one", "two", "three", "other"].entries()) {
        const room = open({ ...first, thread, ownerKeys, purpose });
        room.join(name, owner, grant);
        const scope = i < 3 ? "clean" : "workaround";
        const worker = room.member(name);
        worker.send("claim", { type: "claim", scope, generation: 0 });
        worker.send("start", { type: "dispatch", scope, generation: 1 });
        const operation = room.view().work[scope].operation!;
        room.resolve(operation, "completed");
        room.reconcile(operation);
        const receipt = room.view().events.at(-1)!;
        const author = connect(room, name, owner);
        const cite = { kind: "observation", thread, source: receipt.id };
        assert.deepEqual(author.request(post("wrong", { ...cite, thread: "different" })), refused);
        assert.deepEqual(author.request(post("wrong", { ...cite, source: "e1" })), refused);
        assert.deepEqual(author.request(post("cite", cite)), { type: "interpreted", id: i + 1 });
        assert.deepEqual(author.request(post("cite", cite)), { type: "interpreted", id: i + 1 });
        executions += room.executions;
        assert.equal(room.owner(name, owner).usage().spent, 1);
        close(room);
      }
      assert.equal(executions, 4);
      const identity = { ...first, thread: "one" };
      let room = open(identity);
      room.join(peer, other, grant);
      const before = room.view();
      const author = connect(room, name, owner);
      const duplicate = { kind: "observation", thread: "one", source: before.events.at(-1)!.id };
      assert.deepEqual(author.request(post("repeat", duplicate)), { type: "interpreted", id: 5 });
      const reading = { kind: "description", mood: "cautious", citations: [1, 2, 3] };
      for (const extra of [{ citations: [1, 1, 1] }, { citations: [1, 2, 5] }, { citations: [1, 2, 6] },
        { citations: [] }, { actor: peer }, { subject: name }, { score: 0.5 }, { mood: "Kai feels nervous" }]) {
        assert.deepEqual(author.request(post("invalid", { ...reading, ...extra })), refused);
      }
      assert.deepEqual(author.request(post("reading", reading)), { type: "interpreted", id: 6 });
      assert.deepEqual(author.request(post("reading", { ...reading, mood: "confident" })), refused);
      assert.deepEqual(author.request(post("mixed", { ...reading, citations: [1, 4] })), { type: "interpreted", id: 7 });
      close(room);
      room = open(identity);
      const otherRoom = open({ ...first, thread: "two" });
      const challenger = connect(room, peer, other);
      const objection = { kind: "objection", description: 6, reason: "shared-fixture" };
      for (const description of [1, 7, 8]) {
        assert.deepEqual(challenger.request(post("bad", { ...objection, description })), refused);
      }
      assert.deepEqual(challenger.request(post("wrong", { ...objection, belief: "private" })), refused);
      assert.deepEqual(challenger.request(post("dispute", objection)), { type: "interpreted", id: 8 });
      room.owner(peer, other).revise({ ...grant, actions: [] });
      assert.deepEqual(challenger.request(post("stale", objection)), refused);
      const readOnly = connect(room, peer, other);
      assert.deepEqual(readOnly.request(post("unapproved", objection)), refused);
      const result = readOnly.request({ type: "account" });
      assert.equal(result.type, "account");
      const entries = result.account.interpretations;
      assert.equal(entries.length, 8);
      assert.deepEqual(entries.slice(0, 3).map(item => {
        assert.equal(item.kind, "observation");
        assert.equal(item.fixture, "empty-cache-v1");
        assert.match(item.evidence.message, /failed offline/);
        return [item.thread, item.evidence.id];
      }), [["one", "e4"], ["two", "e4"], ["three", "e4"]]);
      assert.deepEqual(entries[5], { ...reading, id: 6, actor: name, thread: "one" });
      assert.deepEqual(entries[7], { ...objection, id: 8, actor: peer, thread: "one" });
      assert.deepEqual(otherRoom.member(name).account().interpretations, entries);
      assert.deepEqual(room.view(), before);
      assert.equal(room.executions, 1);
      assert.deepEqual(result.account.practices, []);
      assert.doesNotMatch(JSON.stringify(entries), /owner|subject|emotion|score|belief|role|version|private/i);
      const unrelated = open({ ...identity, space: "different", ownerKeys, purpose });
      unrelated.join(name, owner, grant);
      assert.deepEqual(connect(unrelated, name, owner).request(post("wrong-space", reading)), refused);
      close(room);
      close(otherRoom);
      close(unrelated);
      const reopened = open(identity);
      assert.deepEqual(reopened.member(peer).account().interpretations, entries);
      close(reopened);
      const damaged = new DatabaseSync(file);
      damaged.exec("DROP TABLE interpretations");
      damaged.close();
      assert.throws(() => open(identity), /Missing interpretation history/);
    });
}

test("ES-09, ES-16: a missing fixture identifier cannot be reconstructed from a reused receipt name", () => {
  const receiver = new Sandbox({ operations: [["c1", { status: "completed", check: "clean" }]] });
  assert.equal(receiver.fixture("clean"), undefined);
});
