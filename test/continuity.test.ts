import assert from "node:assert/strict";
import test from "node:test";
import { AgentMemory } from "../src/memory.ts";
import { inspectLocally } from "../src/methods.ts";
import { setup } from "./fixtures/signed-rooms.ts";

for (const reverse of [false, true]) {
  test("ES-11, ES-13: three voluntary checks expose neither a support record nor a permanent role / reverse " + reverse,
    { timeout: 10_000 }, t => {
      const { file, open, first, ownerKeys, close, connect } = setup(t);
      const [name, quiet] = reverse ? ["Jules", "Kai"] as const : ["Kai", "Jules"] as const;
      const [owner, other] = reverse ? ["Bo", "Ada"] as const : ["Ada", "Bo"] as const;
      const grant = { actions: ["share", "claim", "dispatch"], runs: 1, modelCalls: 0, backends: [], execution: "allow" } as const;
      const privateMarker = "Synthetic support ticket about an offline trip";
      const notebook = (space: string) => new AgentMemory(file + ".personal", {
        owner, agent: name, space, membership: "one",
      });
      const support = notebook("support");
      support.remember({ id: "technique", kind: "method", topic: "startup", text: "clean" });
      support.remember({ id: "report", kind: "business", topic: "startup", text: privateMarker });
      support.close();
      const purpose = "Help people understand offline use.";
      for (const thread of ["first", "second", "third"]) {
        const room = open({ ...first, thread, purpose, ownerKeys });
        room.join(name, owner, grant);
        room.join(quiet, other, grant);
        const personal = notebook("support");
        const local = inspectLocally({
          history: { memory: personal, topic: "startup" },
          methods: ["workaround", "clean"] as const,
          allowed: method => method === "clean" || method === "workaround",
          inspect: method => method,
        });
        personal.close();
        assert.equal(local?.method, "clean");
        assert.equal(room.executions, 0);
        const signed = connect(room, name, owner);
        const send = (id: string, command: object) => signed.request({ type: "send", id, command });
        assert.equal(send("offer", { type: "claim", scope: local.method, generation: 0 }).type, "recorded");
        assert.equal(send("launch", { type: "dispatch", scope: local.method, generation: 1 }).type, "recorded");
        room.resolve("c1", "completed");
        room.reconcile("c1");
        const result = room.view().events.at(-1)!;
        assert.equal(result.type, "sandbox.observed");
        assert.equal(signed.request({ type: "interpret", id: "finding",
          statement: { kind: "observation", thread, source: result.id } }).type, "interpreted");
        assert.equal(room.owner(name, owner).usage().spent, 1);
        assert.equal(room.owner(quiet, other).usage().spent, 0);
        assert.equal(room.executions, 1);
        assert.ok(!JSON.stringify(room.view()).includes(privateMarker));
        close(room);
      }
      const current = open({ ...first, thread: "fourth", purpose, ownerKeys });
      current.join(name, owner, grant);
      current.join(quiet, other, grant);
      current.join("Ren", other, grant);
      const before = current.view();
      const suggestion = { kind: "practice", thread: "fourth", source: "e1", text: name + " always checks installation." };
      const writer = connect(current, "Ren", other);
      assert.equal(writer.request({ type: "share", id: "habit", contribution: suggestion }).type, "shared");
      const result = connect(current, quiet, other).request({ type: "account" });
      assert.equal(result.type, "account");
      assert.deepEqual(result.account.interpretations.map(r => [r.thread, r.actor]),
        [["first", name], ["second", name], ["third", name]]);
      assert.deepEqual(result.account.reviews, []);
      assert.equal(result.account.history.length, 1);
      assert.equal(result.account.history[0]!.actor, "Ren");
      assert.ok(!JSON.stringify(result).includes(privateMarker));
      assert.ok(!JSON.stringify(result).includes(quiet));
      assert.deepEqual(current.view(), before);
      assert.equal(current.view().work.clean.phase, "open");
      assert.equal(current.executions, 0);
      const release = notebook("release");
      assert.deepEqual(release.recall("startup"), []);
      release.close();
      const retained = notebook("support");
      assert.equal(retained.recall("startup")[0]!.text, privateMarker);
      retained.close();
    });
}
