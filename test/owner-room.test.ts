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
    allow(request: string, action = "allow-once") {
      return JSON.stringify([name, action, signature(JSON.stringify(["Egen Swarm owner reply v1", request, action]))]);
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
      assert.equal(room.state().clarification, undefined);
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

for (const scenario of ["control", "offer", "reverse", "two gaps", "wait again", "failure", "deny", "withdraw", "expired"] as const) {
  test("Public evidence request / " + scenario, { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
    const a = owner("Mira"), b = owner("Jules");
    const [writer, peer] = scenario === "reverse" ? [b, a] as const : [a, b] as const;
    const runtime = writer === a ? "openclaw" : "hermes";
    const calls = new Set<string>(), checks: string[] = [];
    let now = Date.now();
    const room = await ownerRoom([a.pin, b.pin], async scope => {
      checks.push(scope);
      return scope === "clean" ? "empty-offline" : "cached-offline";
    }, () => now, {
      members: ["Mira", "Jules"],
      engine: { remoteModel: zcodeModel, usage: deskUsage(async () => ""), async choose(client, input, _, count) {
        count();
        const id = client + "/" + input.scope;
        assert.ok(!calls.has(id));
        calls.add(id);
        if (input.scope === "clean" && client === runtime && scenario === "failure") throw new Error("Invalid choice");
        const wait = input.scope === "clean" ? client !== runtime || scenario === "wait again"
          : input.scope === "workaround" && scenario === "two gaps" && client !== runtime;
        return { turn: input.turn, choice: wait ? "wait" : "offer" };
      } },
    });
    t.after(room.close);
    const { invitations } = room.state();
    const invite = (person: typeof a) => invitations.find(i => i.name === person.name)!.request;
    for (const person of [writer, peer]) assert.ok(await room.respond(person.enroll(invite(person))));
    const { phase, clarification, view } = room.state();
    assert.equal(phase, "idle");
    assert.equal(view.work.draft.holder, writer.name);
    assert.equal(clarification?.scope, "clean");
    const after = clarification!.after;
    assert.equal(await room.requestEvidence("e1"), undefined);
    assert.equal(room.accept(1), undefined);
    assert.equal(calls.size, 3);
    assert.deepEqual(checks, []);
    if (scenario === "control") return;
    if (scenario === "withdraw") {
      assert.equal((await room.respond(peer.stop(invite(peer))))?.phase, "stopped");
      assert.equal(await room.requestEvidence(after), undefined);
      assert.equal(calls.size, 3);
      return;
    }
    if (scenario === "expired") {
      now = room.state().until;
      await assert.rejects(room.requestEvidence(after), /Expired/);
      assert.equal(calls.size, 3);
      return;
    }
    const posted = room.requestEvidence(after);
    assert.equal(room.snapshot(), undefined);
    const [result, duplicate] = await Promise.all([posted, room.requestEvidence(after)]);
    assert.deepEqual(room.snapshot(), result);
    assert.equal(duplicate, undefined);
    const notice = result!.view.events.find(e => e.type === "goal.evidence")!;
    assert.equal(notice.actor, "Ada");
    assert.equal(notice.mention, undefined);
    assert.deepEqual(notice.sources, ["run/41"]);
    assert.equal(result!.clarification, undefined);
    assert.equal(await room.requestEvidence(notice.id), undefined);
    assert.equal(calls.size, 4);
    assert.deepEqual(checks, []);
    if (scenario === "wait again" || scenario === "failure") {
      assert.equal(result!.phase, scenario === "failure" ? "failed" : "idle");
      assert.equal(result!.models!.failed, Number(scenario === "failure"));
      assert.equal(result!.pending, undefined);
      return;
    }
    const first = result!.pending!;
    assert.equal(first.name, writer.name);
    assert.equal(await room.respond(peer.allow(first.request)), undefined);
    if (scenario === "deny") {
      assert.equal((await room.respond(writer.allow(first.request, "deny")))?.phase, "stopped");
      assert.equal(await room.requestEvidence(after), undefined);
      assert.deepEqual(checks, []);
      return;
    }
    const next = (await room.respond(writer.allow(first.request)))!;
    assert.equal(next.view.draft?.disputed, true);
    assert.equal(next.view.events.find(e => e.type === "draft.challenged")?.actor, peer.name);
    assert.deepEqual(checks, ["clean"]);
    if (scenario === "two gaps") {
      assert.equal(next.clarification?.scope, "workaround");
      assert.equal(await room.requestEvidence(after), undefined);
      const more = await room.requestEvidence(next.clarification!.after);
      assert.deepEqual(more!.view.events.findLast(e => e.type === "goal.evidence")?.sources, ["run/42"]);
    }
    const second = room.state().pending!, last = scenario === "two gaps" ? writer : peer;
    assert.equal(second.name, last.name);
    assert.equal(await room.respond(writer.allow(first.request)), undefined);
    const review = (await room.respond(last.allow(second.request)))!;
    assert.equal(review.phase, "review");
    assert.equal(review.view.accepted, undefined);
    assert.deepEqual(review.view.draft?.sources, ["run/42", "run/43"]);
    assert.deepEqual(checks, ["clean", "workaround"]);
    assert.equal(review.models!.turns, scenario === "two gaps" ? 6 : 5);
    assert.equal(review.models!.turns, calls.size);
  });
}

function barrier() {
  let resolve!: () => void;
  const promise = new Promise<void>(done => { resolve = done; });
  return { promise, resolve };
}

for (const during of ["draft", "clarification", "browser", "workaround"] as const) {
  for (const signer of ["Mira", "Jules"] as const) {
    test("Signed withdrawal during " + during + " by " + signer,
      { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
      const a = owner("Mira"), b = owner("Jules");
      const atBarrier = barrier(), release = barrier();
      const held: AbortSignal[] = [], checks: string[] = [];
      async function hold(signal: AbortSignal) {
        held.push(signal);
        if (held.length === (during === "draft" ? 2 : 1)) atBarrier.resolve();
        // A slow provider may ignore cancellation and still answer successfully.
        await release.promise;
      }
      const usage = deskUsage(async () => "response_id,requested_model,provider,served_model,swapped,status,cost_usd\n");
      const room = await ownerRoom([a.pin, b.pin], async (scope, signal) => {
        checks.push(scope);
        if (during === "browser") await hold(signal);
        return scope === "clean" ? "empty-offline" : "cached-offline";
      }, Date.now, {
        members: ["Mira", "Jules"],
        engine: { remoteModel: zcodeModel, usage, async choose(runtime, input, signal, count) {
          count();
          usage.begin();
          const gap = during === "clarification" && input.scope === "clean";
          if (input.scope === during || (gap && runtime === "openclaw")) await hold(signal);
          return { turn: input.turn, choice: gap && runtime === "hermes" ? "wait" : "offer" };
        } },
      });
      t.after(async () => { release.resolve(); await room.close(); });
      const [first, second] = room.state().invitations;
      const login = b.enroll(second!.request);
      await room.respond(a.enroll(first!.request));
      const pending = (async () => {
        const joined = (await room.respond(login))!;
        if (during === "draft") return joined;
        if (during === "clarification") return room.requestEvidence(joined.clarification!.after);
        return room.respond(b.allow(joined.pending!.request));
      })();
      await Promise.race([atBarrier.promise, pending.then(() => { throw new Error("Missed barrier"); })]);
      const withdraw = signer === "Mira" ? a.stop(first!.request) : b.stop(second!.request);
      const forged = JSON.parse(withdraw);
      forged[0] = signer === "Mira" ? "Jules" : "Mira";
      assert.equal(await room.respond(JSON.stringify(forged)), undefined);
      assert.equal(await room.respond(login), undefined);
      assert.ok(held.every(s => !s.aborted));
      const start = performance.now();
      const stopped = await room.respond(withdraw);
      const elapsed = performance.now() - start;
      const snapshot = room.snapshot();
      const aborted = held.every(s => s.aborted);
      release.resolve();
      const late = await pending;
      t.diagnostic(JSON.stringify({ during, signer, stopMs: Math.ceil(elapsed), stopped: stopped?.phase ?? false,
        phaseAfterReply: late?.phase, requests: usage.state().attempts, checks }));
      assert.equal(stopped?.phase, "stopped");
      assert.ok(elapsed < 1000);
      assert.ok(aborted);
      assert.deepEqual(snapshot, stopped);
      assert.equal(stopped.models!.cancelled, during === "browser" ? 0 : held.length);
      assert.equal(late?.phase, "stopped");
      assert.equal(late?.pending, undefined);
      assert.equal(room.accept(2), undefined);
      assert.equal(await room.respond(withdraw), undefined);
      assert.deepEqual(late?.view, stopped!.view);
      assert.equal(stopped!.view.accepted, undefined);
      const expected = { draft: 2, clarification: 4, browser: 3, workaround: 4 }[during];
      assert.equal(stopped!.models!.usage.attempts, expected);
      const final = (await room.usage())!;
      assert.equal(final.models!.turns, expected);
      assert.equal(final.models!.failed, 0);
      assert.equal(final.models!.cancelled, stopped.models!.cancelled);
      assert.equal(final.models!.usage.attempts, expected);
      assert.equal(final.models!.usage.usd, null);
      assert.deepEqual(checks, during === "browser" || during === "workaround" ? ["clean"] : []);
      assert.equal(final.view.events.filter(e => e.type === "sandbox.observed").length, Number(during === "workaround"));
      assert.doesNotMatch(JSON.stringify(final.view), /[0-9a-f]{64}|zcode|hermes|openclaw/i);
    });
  }
}

test("Withdrawal requires the current admission and survives expiry of a check ticket",
  { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
    const a = owner("Mira"), b = owner("Jules");
    let now = Date.now(), runs = 0;
    const open = () => ownerRoom([a.pin, b.pin], async () => { runs++; return "empty-offline"; }, () => now);
    const first = await open();
    const old = a.stop(first.state().invitations[0]!.request);
    await first.close();
    const room = await open();
    t.after(room.close);
    const [ma, mb] = room.state().invitations;
    const enrollment = a.enroll(ma!.request);
    assert.equal(await room.respond(enrollment, true), undefined);
    assert.equal(await room.respond(old, true), undefined);
    assert.equal(room.state().invitations.length, 2);
    await room.respond(enrollment);
    const joined = (await room.respond(b.enroll(mb!.request)))!;
    const ticket = joined.pending!;
    const approval = b.allow(ticket.request);
    assert.equal(await room.respond(approval, true), undefined);
    assert.equal(runs, 0);
    now = ticket.deadline;
    assert.ok(now < joined.until);
    assert.equal((await room.respond(a.stop(ma!.request), true))?.phase, "stopped");
    assert.equal(await room.respond(approval), undefined);
    assert.equal(runs, 0);
  });
