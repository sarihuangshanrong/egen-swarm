import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import test from "node:test";
import { DurableRoom } from "../../src/durable-room.ts";
import { approvalAdapter, localAdapter } from "../../src/local-adapter.ts";

const grant = { actions: ["claim", "dispatch"], runs: 1, modelCalls: 0, backends: [] } as const;
const claim = { type: "claim", scope: "clean", generation: 0 } as const;
const dispatch = { type: "send", id: "run", command: { type: "dispatch", scope: "clean", generation: 1 } } as const;
const pending = { type: "pending" };

for (const change of ["unchanged", "denied", "expired", "revised", "revoked"] as const) {
  test("ES-20: separate local approval client / " + change, { timeout: 10_000 }, async t => {
    const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
    t.after(() => room.close());
    room.join("Mira", "Bo", grant);
    room.join("Jules", "Ada", grant);
    assert.throws(() => approvalAdapter(room, "Mira", "Ada"), /Wrong owner/);
    const owner = approvalAdapter(room, "Mira", "Bo");
    const other = approvalAdapter(room, "Jules", "Ada");
    const port = room.member("Mira");
    const member = localAdapter(port);
    assert.ok(!member.connect(owner.ticket) && !owner.connect(other.ticket) && !owner.connect(member.ticket));
    const agent = member.connect(member.ticket)!;
    const unrelated = other.connect(other.ticket)!;
    port.send("offer", claim);
    assert.equal(agent.request(dispatch).type, "refused");
    assert.equal(agent.request(pending).type, "refused");
    assert.deepEqual(unrelated.request(pending), { type: "pending", requests: [] });

    const child = fork(resolve(import.meta.dirname, "fixtures/approval.ts"), [change === "denied" ? "deny" : "allow-once"], {
      execArgv: [], env: { SYSTEMROOT: process.env.SYSTEMROOT },
    });
    const done = once(child, "exit");
    t.after(() => { if (child.exitCode === null && !child.signalCode) child.kill(); });
    function exchange(message: string | object): Promise<unknown> {
      const reply = once(child, "message").then(([value]) => value);
      child.send(message);
      return Promise.race([reply, done.then(() => { throw new Error("Early approval client exit"); })]);
    }
    const original = owner.connect(await exchange(owner.ticket))!;
    const request = original.request(await exchange(original.ticket));
    assert.equal(request.type, "pending");
    const id = request.requests[0]!.id;
    const channel = owner.connect(await exchange(request))!;
    const answer = await exchange("ready");
    assert.equal(original.request(answer).type, "refused");
    assert.equal(agent.request(answer).type, "refused");
    assert.equal(unrelated.request(answer).type, "refused");
    for (const invalid of [dispatch, { type: "revise", grant }, { type: "pending", member: "Mira" },
      { type: "decide", id, answer: "allow" }, { type: "decide", id, answer: "allow-once", actor: "Bo" }]) {
      assert.equal(channel.request(invalid).type, "refused");
    }
    const bound = room.owner("Mira", "Bo");
    assert.equal(bound.pending().length, 1);
    if (change === "expired") room.review(request.requests[0]!.expiresAt);
    if (change === "revised") bound.revise(grant);
    if (change === "revoked") bound.revoke();
    const response = channel.request(answer);
    child.send(response);
    assert.deepEqual(await done, [0, null]);
    assert.equal(response.type, change === "unchanged" || change === "denied" ? "decided" : "refused");
    assert.equal(channel.request(answer).type, "refused");
    assert.equal(bound.usage().reserved, 0);
    if (change === "unchanged") {
      const receipt = agent.request(dispatch);
      assert.equal(receipt.type, "recorded");
      assert.deepEqual(agent.request(dispatch), receipt);
      assert.equal(bound.usage().reserved, 1);
    } else {
      assert.equal(agent.request(dispatch).type, "refused");
      assert.equal(room.view().events.some(e => e.type === "sandbox.dispatched"), false);
    }
    if (change === "revised") {
      assert.throws(() => room.member("Mira").send("new", dispatch.command), /approval_required/);
      assert.equal(bound.pending().length, 1);
      assert.notEqual(bound.pending()[0]!.id, id);
    }
    if (change === "revoked" || change === "revised") {
      assert.equal(channel.request(pending).type, "refused");
      assert.ok(!owner.connect(channel.ticket));
    }
    const trace = JSON.stringify(room.view());
    assert.ok(!trace.includes(id) && !trace.includes(owner.ticket) && !trace.includes(channel.ticket));
  });
}
