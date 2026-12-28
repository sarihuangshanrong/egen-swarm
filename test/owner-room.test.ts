import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { ownerRoom } from "../scripts/owner-room.ts";
import { deskUsage } from "../scripts/desk-usage.ts";
import { volunteerPrompt } from "../scripts/local-runtime.ts";
import { zcodeModel } from "../src/magpie.ts";
import { startOwners } from "../scripts/owners.ts";

function owner(name: string) {
  const pair = generateKeyPairSync("ed25519");
  const signature = (text: string) => sign(null, Buffer.from(text), pair.privateKey).toString("hex");
  return {
    name, pin: pair.publicKey.export({ format: "der", type: "spki" }).toString("base64"),
    enroll(invite: string, bad = false) {
      const [, , statement, ticket, route] = JSON.parse(invite);
      const proof = [signature(statement), signature("Egen Swarm local approval v1/" + (bad ? "0" : ticket))];
      if (route) proof.push(signature(JSON.stringify(["Egen Swarm model consent v1", invite])));
      return JSON.stringify([name, "join", proof]);
    },
    stop(invitation: string) {
      const id = JSON.parse(JSON.parse(invitation)[2])[8];
      return JSON.stringify([name, "stop", signature(JSON.stringify(["Egen Swarm owner reply v1", id, "stop"]))]);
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

test("Draft openings never imply that either check has already happened", () => {
  const input = { type: "egen.claim.v1", turn: "local-id", generation: 0, scope: "draft" } as const;
  assert.doesNotMatch(volunteerPrompt(input, false, "opening"), /run\/4|succeeded|failed|local-id/i);
  assert.match(volunteerPrompt(input, true, "opening"), /local-id/);
  assert.match(volunteerPrompt(input, false, "verified"), /Run\/42.*Run\/43/);
});

for (const condition of ["mixed", "both-wait", "invalid", "both-offer", "withdraw"] as const) {
  test("Signed model route / " + condition, { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
    const a = owner("Mira"), b = owner("Jules");
    const calls: string[] = [], checks: string[] = [];
    let csv = "response_id,requested_model,provider,served_model,swapped,status,cost_usd\n";
    const usage = deskUsage(async () => csv);
    const room = await ownerRoom([a.pin, b.pin], async scope => {
      checks.push(scope);
      return scope === "clean" ? "empty-offline" : "cached-offline";
    }, Date.now, {
      members: condition === "mixed" ? ["Jules"] : ["Mira", "Jules"],
      engine: { remoteModel: zcodeModel, usage, async choose(runtime, input, _, count) {
        count();
        calls.push(runtime + "/" + input.scope);
        const id = "private-id-" + calls.length;
        usage.begin()(id);
        csv += id + ",zcode/GLM-5.3-Flash,zcode,GLM-5.3-Flash,false,200,0.001\n";
        if (condition === "invalid") throw new Error("Truncated answer");
        return { turn: input.turn, choice: condition === "both-wait" ? "wait" : "offer" };
      } },
    });
    t.after(room.close);
    const { invitations } = room.state();
    for (const signer of [a, b]) {
      const { request } = invitations.find(item => item.name === signer.name)!;
      const signed = signer.enroll(request);
      if (signer === b || condition !== "mixed") {
        const stripped = JSON.parse(signed);
        stripped[2].pop();
        assert.equal(await room.respond(JSON.stringify(stripped)), undefined);
        assert.equal(await room.respond(signer.enroll(request.replace(zcodeModel, "another/model"))), undefined);
      } else assert.equal(JSON.parse(request).length, 4);
      assert.deepEqual(calls, []);
      if (condition === "withdraw" && signer === b) {
        assert.equal((await room.respond(a.stop(invitations[0]!.request)))?.phase, "stopped");
        assert.equal(await room.respond(signed), undefined);
        assert.deepEqual(calls, []);
        return;
      }
      assert.ok(await room.respond(signed));
    }
    if (condition === "both-wait" || condition === "invalid") {
      assert.equal(room.state().phase, condition === "invalid" ? "failed" : "idle");
      assert.equal(room.state().models!.failed, condition === "invalid" ? 2 : 0);
      assert.equal(calls.length, 2);
      assert.deepEqual(checks, []);
    } else {
      for (const scope of ["clean", "workaround"]) {
        const { pending } = room.state();
        assert.equal(pending?.name, b.name);
        assert.equal(JSON.parse(pending!.request)[3], scope);
        const reply = b.allow(pending!.request);
        assert.ok(await room.respond(reply));
        assert.equal(await room.respond(reply), undefined);
      }
      assert.deepEqual(checks, ["clean", "workaround"]);
      assert.equal(room.state().phase, "review");
      assert.equal(room.state().view.accepted, undefined);
      assert.deepEqual(calls.sort(), [...(condition === "mixed" ? [] : ["openclaw/draft"]), "hermes/draft",
        "hermes/clean", "hermes/workaround"].sort());
    }
    const summary = await room.usage();
    assert.equal(summary!.models!.usage.usd, calls.length * 0.001);
    assert.doesNotMatch(JSON.stringify(summary), /private-id/);
    assert.doesNotMatch(JSON.stringify(summary!.view), /[0-9a-f]{64}|zcode|hermes|openclaw/i);
  });
}
