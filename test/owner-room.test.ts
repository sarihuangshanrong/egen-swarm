import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { ownerRoom } from "../scripts/owner-room.ts";
import { startOwners } from "../scripts/owners.ts";

function owner(name: string) {
  const pair = generateKeyPairSync("ed25519");
  const signature = (text: string) => sign(null, Buffer.from(text), pair.privateKey).toString("hex");
  return {
    name, pin: pair.publicKey.export({ format: "der", type: "spki" }).toString("base64"),
    enroll(invite: string, bad = false) {
      const [, , statement, ticket] = JSON.parse(invite);
      return JSON.stringify([name, "join", [signature(statement), signature("Egen Swarm local approval v1/" + (bad ? "0" : ticket))]]);
    },
    allow(request: string) {
      return JSON.stringify([name, "allow-once", signature(JSON.stringify(["Egen Swarm owner reply v1", request, "allow-once"]))]);
    },
  };
}

test("The private owner room requires a local requester session", async t => {
  const app = await startOwners(0);
  t.after(app.close);
  for (const origin of [app.url, "https://example.org"]) {
    const response = await fetch(app.url + "/room", { method: "POST", headers: { origin,
      "sec-fetch-site": "same-origin", "content-type": "application/json" }, body: JSON.stringify(["state", null]) });
    assert.equal(response.status, 403);
  }
  const page = await fetch(app.url + "/sign");
  assert.match(page.headers.get("content-security-policy")!, /connect-src 'none'/);
});

for (const condition of ["bad-login", "expired", "disagree", "double-submit"] as const) {
  test("Independent enrollment / " + condition, { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
    const a = owner("Mira"), b = owner("Jules");
    let now = Date.now(), launches = 0;
    const room = await ownerRoom([a.pin, b.pin], async () => {
      launches++;
      return condition === "disagree" ? "cached-offline" : "empty-offline";
    }, () => now);
    t.after(room.close);
    const { invitations } = room.state();
    for (const signer of [a, b]) {
      const request = invitations.find(item => item.name === signer.name)!.request;
      if (condition === "bad-login") assert.equal(await room.respond(signer.enroll(request, true)), undefined);
      assert.ok(await room.respond(signer.enroll(request)));
    }
    const { pending } = room.state();
    assert.equal(pending?.name, "Jules");
    assert.equal(room.accept(1), undefined);
    const request = pending!.request, signed = b.allow(request);
    assert.equal(await room.respond(b.allow(request.replace("clean", "workaround"))), undefined);
    if (condition === "expired") {
      now = pending!.deadline;
      await assert.rejects(room.respond(signed), /Expired/);
      assert.throws(() => room.state());
    } else if (condition === "disagree") {
      await assert.rejects(room.respond(signed), /Unexpected result/);
      assert.throws(() => room.state());
    } else if (condition === "double-submit") {
      const [first, second] = await Promise.all([room.respond(signed), room.respond(signed)]);
      assert.equal(second, undefined);
      assert.match(first!.pending!.request, /workaround/);
      assert.equal(await room.respond(signed), undefined);
    }
    assert.equal(launches, Number(condition === "disagree" || condition === "double-submit"));
  });
}
