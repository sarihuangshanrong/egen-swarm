import assert from "node:assert/strict";
import test from "node:test";
import { DurableRoom } from "../src/durable-room.ts";
import { releaseProposal } from "../src/peer.ts";
import { actions } from "../src/security.ts";
import { broad, qualified } from "../src/space.ts";

const grant = { actions, runs: 2, modelCalls: 0, backends: [] } as const;
const check = { type: "dispatch", scope: "workaround", generation: 1 } as const;

for (const change of ["control", "withdrawn", "cancelled", "completed", "unknown"] as const) {
  for (const [a, b] of [["Mira", "Ren"], ["Ren", "Mira"]] as const) {
    test("ES-06/07/09/20: disputed draft held by " + a + " / " + change, async t => {
      const start = performance.now();
      const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
      t.after(() => room.close());
      room.join(a, "Ada", grant);
      room.join(b, "Bo", grant);
      const writer = room.member(a), peer = room.member(b);
      const first = room.owner(a, "Ada"), other = room.owner(b, "Bo");
      const proposal = (waiting = true) => releaseProposal(a, writer.read(), waiting, async () => false);
      writer.send("draft", { type: "claim", scope: "draft", generation: 0 });
      writer.send("v1", { type: "draft", text: broad, sources: ["run/41"] });
      peer.send("clean", { type: "claim", scope: "clean", generation: 0 });
      const run = { ...check, scope: "clean" } as const;
      assert.throws(() => peer.send("start", run), /approval_required/);
      other.decide(other.pending()[0]!.id, "allow-once");
      peer.send("start", run);
      room.resolve("c1", "completed");
      room.reconcile("c1");
      peer.send("challenge", { type: "challenge", version: 1 });
      peer.send("offer", { type: "claim", scope: "workaround", generation: 0 });
      assert.throws(() => peer.send("second", check), /approval_required/);
      const original = other.pending()[0]!.id;
      other.decide(original, "allow-once");
      if (change !== "withdrawn") peer.send("second", check);
      if (change !== "control") {
        other.revoke();
        assert.throws(() => peer.send("second", check), /Stale|Inactive/);
      }
      if (change !== "withdrawn") {
        room.reconcile("w1");
        assert.equal(room.view().work.workaround.phase, "unknown");
        assert.equal(await proposal(), undefined);
        if (change !== "unknown") {
          room.resolve("w1", change === "cancelled" ? "cancelled" : "completed");
          room.reconcile("w1");
          room.reconcile("w1");
        }
      }
      assert.ok(room.view().draft?.disputed);
      assert.throws(() => room.accept("Ada", 1), /Review failed/);
      const replacement = change === "withdrawn" || change === "cancelled";
      if (replacement) assert.equal(await proposal(), undefined);
      room.review(1);
      if (change === "unknown") {
        assert.equal(await proposal(), undefined);
        assert.equal(room.executions, 1);
        assert.deepEqual(other.usage(), { spent: 1, reserved: 1, calls: 0 });
        assert.deepEqual(first.usage(), { spent: 0, reserved: 0, calls: 0 });
        assert.ok(room.view().draft?.disputed);
        assert.ok(performance.now() - start < 5_000);
        return;
      }
      if (replacement) {
        assert.equal(await proposal(false), undefined);
        if (a === "Ren") writer.send("question", { type: "request", scope: "workaround" });
        const offer = await proposal();
        assert.deepEqual(offer, { type: "claim", scope: "workaround", generation: 1 });
        writer.send("continue", offer!);
        const dispatch = await proposal();
        assert.deepEqual(dispatch, { ...check, generation: 2 });
        assert.throws(() => writer.send("retry", dispatch!), /approval_required/);
        assert.throws(() => first.decide(original, "allow-once"), /approval_expired/);
        first.decide(first.pending()[0]!.id, "allow-once");
        writer.send("retry", dispatch!);
        room.resolve("w2", "completed");
        room.reconcile("w2");
      }
      const draft = await proposal();
      assert.equal(draft?.type, "draft");
      writer.send("revision", draft!);
      room.accept("Ada", 2);
      const view = room.view();
      assert.equal(view.accepted, 2);
      assert.equal(view.draft?.text, qualified);
      assert.equal(view.events.filter(e => e.type === "draft.challenged").length, 1);
      assert.equal(view.events.filter(e => e.type === "sandbox.dispatched").length, change === "cancelled" ? 3 : 2);
      assert.equal(room.executions, 2);
      assert.deepEqual(other.usage(), { spent: replacement ? 1 : 2, reserved: 0, calls: 0 });
      assert.deepEqual(first.usage(), { spent: replacement ? 1 : 0, reserved: 0, calls: 0 });
      assert.ok(!JSON.stringify(view).includes(original));
      assert.ok(performance.now() - start < 5_000);
    });
  }
}
