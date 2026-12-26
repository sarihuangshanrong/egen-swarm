import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { AgentMemory, kinds } from "../src/memory.ts";
import { Space } from "../src/space.ts";
import { Sandbox } from "../src/sandbox.ts";

const identity = { owner: "Bo", agent: "ren", space: "release", membership: "m1" };

test("ES-02, ES-17: partition by owner, agent, space and membership even on a shared disk", t => {
  const root = mkdtempSync(join(tmpdir(), "egen-memory-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, "agent.sqlite");
  const first = new AgentMemory(path, identity);
  try {
    first.remember({ id: "n1", topic: "release", kind: "business", text: "Private report" });
    for (const key of Object.keys(identity)) {
      const peer = new AgentMemory(path, { ...identity, [key]: "other" });
      try {
        assert.deepEqual(peer.recall("release"), []);
        assert.equal(peer.snapshot("release"), "[]");
      } finally { peer.close(); }
    }
  } finally { first.close(); }
});

test("ES-17: memory outlives revocation, a restart and selective forgetting", t => {
  const root = mkdtempSync(join(tmpdir(), "egen-memory-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, "agent.sqlite");
  const space = new Space("Ada", new Sandbox());
  const { member, owner } = space.join("Ren", { actions: [], runs: 1, modelCalls: 0, backends: [] });
  const original = space.view();
  const book = new AgentMemory(path, identity);
  const notes = kinds.map((kind, index) => ({ id: String(index), kind, topic: "offline", text: "Learned " + kind }));
  for (const note of notes) assert.equal(book.remember(note), true);
  owner.revoke();
  assert.throws(() => member.read(), /Inactive/);
  assert.equal(book.recall("offline").length, 7);
  const target = notes.find(n => n.kind === "impression")!;
  assert.equal(book.forget(target.id), true);
  book.close();
  const reopened = new AgentMemory(path, identity);
  try {
    assert.equal(reopened.remember(target), false);
    assert.deepEqual(reopened.recall("offline", "impression"), []);
    assert.equal(reopened.recall("offline", "BUSINESS").length, 1);
    assert.equal(reopened.recall("offline").length, 6);
    assert.deepEqual(space.view(), original);
  } finally { reopened.close(); }
});

test("A frozen turn has a bounded input and omission never erases history", t => {
  const memory = new AgentMemory(":memory:", identity);
  t.after(() => memory.close());
  const base = { id: "a", topic: "release", kind: "method" as const, text: "Inspect cache" };
  memory.remember(base);
  const turn = memory.snapshot("release", 70);
  memory.remember({ ...base, id: "b", text: "x".repeat(256) });
  assert.equal(turn, memory.snapshot("release", 70));
  assert.ok(turn.length <= 70);
  assert.deepEqual(JSON.parse(turn), [{ kind: base.kind, text: base.text }]);
  assert.equal(memory.recall("release").length, 2);
  assert.throws(() => memory.recall("release", "", -1), /limit/);
  assert.throws(() => memory.remember({ ...base, text: "x".repeat(2049) }), /Invalid/);
});
