import test from "node:test";
import assert from "node:assert/strict";
import { createPublicKey, verify } from "node:crypto";
import { ownerClient } from "../scripts/two-owners.ts";
import { ownerField } from "../scripts/owner-field.ts";
import { ownerReport } from "../scripts/owner-report.ts";
import { ownerRoom } from "../scripts/owner-room.ts";
import { deskUsage } from "../scripts/desk-usage.ts";
import { volunteerPrompt } from "../scripts/local-runtime.ts";
import { parseInvitation } from "../src/owner-device.ts";
import { DecisionFailure, zcodeEngine } from "../scripts/desk-model.ts";
import { zcodeModel } from "../src/magpie.ts";
import { startOwners } from "../scripts/owners.ts";
import { owner } from "./fixtures/owner-field.ts";
import { withdrawalSummary } from "../web/decision.ts";

test("Retest by invitation needs two hosted clients before account confirmation", async t => {
  let prompts = 0;
  const app = await startOwners(0, undefined, {
    async confirm() { prompts++; return false; },
    engine() { throw Error("Unexpected model client"); },
  });
  t.after(app.close);
  const request = { pins: [owner("Mira").pin, owner("Jules").pin], members: ["Mira", "Jules"], zh: false, retestOnRequest: true };
  for (const value of [{ ...request, members: ["Mira"] }, { ...request, members: ["Jules", "Jules"] },
    { ...request, members: ["Mira"], invitation: "specific" }, { ...request, invitation: "custom" },
    { ...request, retestOnRequest: "true" }, { ...request, retestOnRequest: false }, { ...request, extra: true }]) {
    const response = await fetch(app.url + "/room", { method: "POST", headers: { origin: app.url,
      "sec-fetch-site": "same-origin", "content-type": "application/json" }, body: JSON.stringify(["zcode", value]) });
    assert.equal(response.status, 400);
  }
  assert.equal(prompts, 0);
});

test("The two hosted signers consent to the specific invitation before any decision", async t => {
  const a = owner("Mira"), b = owner("Jules");
  const pins = [a.pin, b.pin];
  const engine = { ...zcodeEngine("specific", deskUsage(async () => "")),
    async choose(): Promise<never> { throw new Error("Unexpected choice"); } };
  const check = async (): Promise<never> => { throw new Error("Unexpected launch"); };
  await assert.rejects(ownerRoom(pins, check, Date.now, { members: ["Mira"], engine, retestOnRequest: true }), /both hosted/);
  const room = await ownerRoom(pins, check, Date.now, { members: ["Mira", "Jules"], engine,
    retestOnRequest: true }, "local");
  t.after(room.close);
  for (const signer of [a, b]) {
    const { request } = room.state().invitations.find(item => item.name === signer.name)!;
    assert.ok(parseInvitation(request, signer.name, signer.pin).specific);
    assert.throws(() => parseInvitation(request, signer.name, signer.pin, "zcode"));
    const copy = JSON.parse(request);
    copy[4][4] = "custom";
    assert.throws(() => parseInvitation(JSON.stringify(copy), signer.name, signer.pin));
    copy[4].pop();
    assert.equal(await room.respond(signer.enroll(JSON.stringify(copy))), undefined);
  }
  assert.equal(engine.usage.state().attempts, 0);
  const saved = JSON.parse(JSON.stringify(room.report()));
  assert.equal(saved.invitation, "specific");
  assert.equal(saved.retestOnRequest, true);
  assert.equal(ownerField([saved]).summary.verified, 0);
});

for (const member of ["Mira", "Jules"] as const) {
  test("Only the hosted checker signs the explicit model invitation / " + member, async t => {
    const people = [owner("Mira"), owner("Jules")];
    const engine = { ...zcodeEngine("specific", deskUsage(async () => "")),
      async choose(): Promise<never> { throw new Error("Unexpected choice"); } };
    const room = await ownerRoom(people.map(p => p.pin), async () => { throw Error("Unexpected launch"); },
      Date.now, { members: [member], engine }, "local");
    t.after(room.close);
    for (const person of people) {
      const { request } = room.state().invitations.find(i => i.name === person.name)!;
      const grant = parseInvitation(request, person.name, person.pin);
      assert.equal(!!grant.specific, person.name === member);
      assert.equal(!!grant.runtime, person.name === member);
      const copy = JSON.parse(request);
      if (person.name === member) copy[4].pop();
      else copy[4] = ["openclaw", zcodeModel, "public-scope-generation", 3, "specific"];
      assert.equal(await room.respond(person.enroll(JSON.stringify(copy))), undefined);
    }
    const saved = JSON.parse(JSON.stringify(room.report()));
    assert.equal(saved.hostedMember, people.findIndex(p => p.name === member));
    assert.equal(saved.invitation, "specific");
    assert.equal(saved.enrolled, 0);
    assert.equal(engine.usage.state().attempts, 0);
    assert.equal(ownerField([saved]).summary.twoClientDeliveries, 0);
  });
}

test("The private owner room requires a local requester session", async t => {
  const app = await startOwners(0);
  t.after(app.close);
  for (const origin of [app.url, "https://example.org"]) {
    const response = await fetch(app.url + "/room", { method: "POST", headers: { origin,
      "sec-fetch-site": "same-origin", "content-type": "application/json" }, body: JSON.stringify(["state", null]) });
    assert.equal(response.status, 403);
  }
  assert.equal((await fetch(app.url + "/room", { method: "POST", headers: { origin: app.url,
    "sec-fetch-site": "same-origin", "content-type": "application/json" },
    body: JSON.stringify(["report", null]) })).status, 403);
  const command = (action: string, value: unknown, token?: string) => fetch(app.url + "/room", {
    method: "POST", headers: { origin: app.url, "sec-fetch-site": "same-origin", "content-type": "application/json",
      ...(token && { authorization: "Bearer " + token }) }, body: JSON.stringify([action, value]),
  });
  assert.equal((await command("playback", true)).status, 403);
  if (process.platform === "darwin") {
    const response = await command("start", [owner("Mira").pin, owner("Jules").pin]);
    const { token } = await response.json() as { token: string };
    assert.ok(token);
    assert.equal((await command("playback", { html: "not a room" }, token)).status, 409);
    assert.equal((await command("playback", true, token)).status, 200);
    assert.equal((await command("close", null, token)).status, 200);
    assert.equal((await command("playback", true, token)).status, 403);
  }
  const page = await fetch(app.url + "/sign");
  assert.match(page.headers.get("content-security-policy")!, /connect-src 'none'/);
  // Chrome may request a linked favicon after the signing page has loaded.
  assert.match(await page.text(), /<link rel="icon" href="data:image\/svg\+xml,/);
});

for (const reverse of [false, true]) {
  for (const stop of ["pending", "expired", "writer-first", "denied"] as const) {
    test("Signed retest stop / " + (reverse ? "reverse" : "forward") + " / " + stop,
      { skip: process.platform !== "darwin", timeout: 5000 }, async t => {
        const a = owner("Mira"), b = owner("Jules");
        const [writer, checker] = reverse ? [b, a] : [a, b];
        let now = Date.now();
        const launches: string[] = [];
        const room = await ownerRoom([a.pin, b.pin], async scope => {
          launches.push(scope);
          return "empty-offline";
        }, () => now);
        t.after(room.close);
        const { invitations } = room.state();
        const invite = (who: typeof a) => invitations.find(item => item.name === who.name)!.request;
        for (const signer of [writer, checker]) assert.ok(await room.respond(signer.enroll(invite(signer))));
        const first = room.state().pending!;
        const next = (await room.respond(checker.allow(first.request)))!.pending!;
        assert.equal(next.name, checker.name);
        const signed = checker.allow(next.request);
        now = next.deadline - Number(stop !== "expired");
        const before = room.report()!;
        assert.equal(before.exercise!.expiredCheck, stop === "expired" ? "workaround" : null);
        if (stop === "denied") {
          assert.ok(await room.respond(checker.allow(next.request, "deny")));
        } else {
          const signers = stop === "writer-first" ? [writer, checker] : [checker, writer];
          for (const signer of signers) assert.ok(await room.respond(signer.stop(invite(signer))));
        }
        assert.equal(await room.respond(signed), undefined);
        const result = room.report()!;
        assert.equal(result.withdrawals, stop === "denied" ? 0 : 2);
        assert.equal(result.exercise!.withdrawnCheck, stop === "pending" ? "workaround" : null);
        assert.equal(result.exercise!.expiredCheck, null);
        assert.equal(result.deniedCheck, stop === "denied" ? "workaround" : undefined);
        assert.deepEqual(launches, ["clean"]);
        for (const row of [before, result]) {
          const { summary } = ownerField([JSON.parse(JSON.stringify(row))]);
          assert.deepEqual([summary.verified, summary.launches, summary.missingChecks, summary.usd], [0, 1, 1, 0]);
          assert.equal(row.inference.attempts, 0);
        }
      });
  }
}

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
    assert.deepEqual(room.rehearsalStatus(), { phase: "check", member: "Jules", scope: "clean", remainingMs: 120_000 });
    assert.equal(await room.respond(b.allow(request.replace("clean", "workaround"))), undefined);
    if (condition === "expired") {
      now = pending!.deadline;
      assert.deepEqual(room.rehearsalStatus(), { phase: "expired" });
      await assert.rejects(room.respond(signed), /Expired/);
      assert.deepEqual(room.rehearsalStatus(), { phase: "expired" });
      assert.throws(() => room.state());
      assert.equal(room.report()!.failure, "check-expired");
      assert.equal(room.report()!.checks.clean.started, 0);
      now = pending!.deadline + 600_000;
      assert.throws(() => room.report());
    } else if (condition === "disagree") {
      await assert.rejects(room.respond(signed), /Unexpected result/);
      assert.equal(room.report()!.failure, "unexpected-observation");
      assert.equal(room.report()!.checks.clean.unresolved, true);
      await room.close();
      assert.throws(() => room.report());
      assert.throws(() => room.state());
    } else if (condition === "double-submit") {
      const [first, second] = await Promise.all([room.respond(signed), room.respond(signed)]);
      assert.equal(second, undefined);
      assert.match(first!.pending!.request, /workaround/);
      assert.deepEqual(room.rehearsalStatus(), { phase: "check", member: "Jules", scope: "workaround", remainingMs: 120_000 });
      assert.equal(room.report()?.exercise?.statusAfterClean, false);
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
  assert.equal(volunteerPrompt(input, false, "specific"), volunteerPrompt(input, false, "opening"));
  for (const scope of ["clean", "workaround"] as const) {
    const text = volunteerPrompt({ ...input, scope }, false, "specific");
    assert.match(text, /browser.*separate approval.*offer or wait/);
    assert.doesNotMatch(text, /run\/4|succeeded|failed|local-id|Mira|Jules/i);
    assert.doesNotMatch(volunteerPrompt({ ...input, scope }, false, "opening"), /separate approval/);
  }
});

for (const condition of ["mixed", "writer-only", "both-wait", "invalid", "handoff", "both-offer", "withdraw"] as const) {
  test("Signed model route / " + condition, { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
    const a = owner("Mira"), b = owner("Jules");
    const calls: string[] = [], checks: string[] = [];
    let csv = "response_id,requested_model,provider,served_model,swapped,status,cost_usd\n";
    const usage = deskUsage(async () => csv);
    const room = await ownerRoom([a.pin, b.pin], async scope => {
      checks.push(scope);
      return scope === "clean" ? "empty-offline" : "cached-offline";
    }, Date.now, {
      members: condition === "mixed" ? ["Jules"] : condition === "writer-only" ? ["Mira"] : ["Mira", "Jules"],
      engine: { remoteModel: zcodeModel, usage, async choose(runtime, input, _, count) {
        count();
        calls.push(runtime + "/" + input.scope);
        const id = "private-id-" + calls.length;
        usage.begin()(id);
        csv += id + ",zcode/GLM-5.3-Flash,zcode,GLM-5.3-Flash,false,200,0.001\n";
        if (condition === "invalid") throw new Error("Private diagnostic");
        if (condition === "handoff") return { turn: "private-stale-turn", choice: "offer" };
        return { turn: input.turn, choice: condition === "both-wait" ? "wait" : "offer" };
      } },
    });
    t.after(room.close);
    const { invitations } = room.state();
    for (const signer of [a, b]) {
      const { request } = invitations.find(item => item.name === signer.name)!;
      const signed = signer.enroll(request);
      if (condition === "writer-only" ? signer === a : signer === b || condition !== "mixed") {
        const stripped = JSON.parse(signed);
        stripped[2].pop();
        assert.equal(await room.respond(JSON.stringify(stripped)), undefined);
        assert.equal(await room.respond(signer.enroll(request.replace(zcodeModel, "another/model"))), undefined);
      } else assert.equal(JSON.parse(request)[4], null);
      assert.deepEqual(calls, []);
      if (condition === "withdraw" && signer === b) {
        assert.equal((await room.respond(a.stop(invitations[0]!.request)))?.phase, "stopped");
        assert.equal(await room.respond(signed), undefined);
        assert.deepEqual(calls, []);
        return;
      }
      assert.ok(await room.respond(signed));
    }
    if (condition === "both-wait" || condition === "invalid" || condition === "handoff") {
      const failed = condition !== "both-wait";
      const issues = room.state().models!.issues;
      if (failed) {
        assert.deepEqual(issues, [{ scope: "draft", stage: condition === "handoff" ? "handoff" : "unknown", count: 2 }]);
      } else assert.equal(issues, undefined);
      assert.equal(room.state().clarification, undefined);
      assert.equal(room.state().phase, failed ? "failed" : "idle");
      assert.equal(room.state().models!.failed, failed ? 2 : 0);
      assert.equal(room.report()!.decisions.failed, failed ? 2 : 0);
      assert.equal(room.report()!.checks.missing, 2);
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
      const expected = condition === "mixed" ? [] : ["openclaw/draft"];
      if (condition !== "writer-only") expected.push("hermes/draft", "hermes/clean", "hermes/workaround");
      assert.deepEqual(calls.sort(), expected.sort());
    }
    const summary = await room.usage();
    assert.equal(summary!.models!.usage.usd, calls.length * 0.001);
    const report = room.report()!;
    assert.equal(report.hostedMember, condition === "mixed" ? 1 : condition === "writer-only" ? 0 : undefined);
    assert.doesNotMatch(JSON.stringify(report), /Mira|Jules|private-|hermes|openclaw|"issues"/i);
    assert.equal(report.inference.pricing, "fixture");
    assert.equal(report.inference.usd, calls.length * 0.001);
    assert.equal(report.inference.usdPerVerifiedDelivery, null);
    assert.equal(report.verifiedDeliveries, 0);
    if (summary?.phase === "review") {
      assert.equal(report.draft.supported, true);
      assert.equal(report.draft.accepted, false);
      assert.equal(room.accept(2)?.phase, "accepted");
      assert.equal(room.state().canWithdraw, false);
      assert.equal(await room.respond(a.stop(invitations[0]!.request), true), undefined);
      const accepted = room.report()!;
      assert.equal(accepted.verifiedDeliveries, 1);
      assert.equal(accepted.inference.usdPerVerifiedDelivery, calls.length * 0.001);
      assert.equal(accepted.independentOwners, "unverified");
      assert.deepEqual(room.report(), accepted);
    }
    assert.doesNotMatch(JSON.stringify(summary), /private-|private diagnostic/i);
    assert.doesNotMatch(JSON.stringify(summary!.view), /[0-9a-f]{64}|zcode|hermes|openclaw|"issues"/i);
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
    assert.equal(room.report(), undefined);
    const [result, duplicate] = await Promise.all([posted, room.requestEvidence(after)]);
    assert.deepEqual(room.snapshot(), result);
    assert.equal(duplicate, undefined);
    assert.equal(result!.history.evidenceRequests, "clean");
    assert.equal(room.report()!.evidenceRequests, "clean");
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
      assert.deepEqual(result!.history.checkClaim, { scope: "clean", member: null });
      const download = JSON.parse(JSON.stringify(room.report()));
      assert.equal(ownerField([download]).summary.verified, 0);
      delete download.evidenceRequests;
      assert.throws(() => ownerField([download]));
      assert.equal(result!.models!.failed, Number(scenario === "failure"));
      if (scenario === "failure") assert.deepEqual(result!.models!.issues, [{ scope: "clean", stage: "unknown", count: 1 }]);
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
      assert.equal(more!.history.evidenceRequests, "both");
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

for (const reverse of [false, true]) {
  test("Status after first use with an unclaimed retest / " + (reverse ? "Jules" : "Mira"),
    { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
      const a = owner("Mira"), b = owner("Jules");
      const [writer, peer] = reverse ? [b, a] as const : [a, b] as const;
      const calls: string[] = [], checks: string[] = [];
      const room = await ownerRoom([a.pin, b.pin], async scope => {
        checks.push(scope);
        return scope === "clean" ? "empty-offline" : "cached-offline";
      }, Date.now, {
        members: [reverse ? "Mira" : "Jules"],
        engine: { remoteModel: zcodeModel, usage: deskUsage(async () => ""), async choose(_, input, signal, count) {
          signal.throwIfAborted();
          count();
          calls.push(input.scope);
          return { turn: input.turn, choice: input.scope === "workaround" ? "wait" : "offer" };
        } },
      });
      t.after(room.close);
      const { invitations } = room.state();
      for (const person of [writer, peer]) {
        const invite = invitations.find(item => item.name === person.name)!;
        assert.ok(await room.respond(person.enroll(invite.request)));
      }
      const initial = peer.allow(room.state().pending!.request);
      await room.respond(initial); // the reply does not reach the requester
      const status = room.snapshot()!;
      assert.equal(status.phase, "idle");
      assert.equal(status.pending, undefined);
      assert.equal(status.clarification?.scope, "workaround");
      const before = room.report()!;
      assert.equal(before.checks.clean.observed, "run/42");
      assert.equal(before.checks.missing, 1);
      assert.equal(before.draft.challenged, true);
      assert.equal(before.exercise?.otherStatusReads, 1);
      assert.equal(before.exercise?.statusAfterClean, false);
      assert.equal(room.accept(1), undefined);
      assert.equal(before.evidenceRequests, undefined);
      assert.equal(ownerField([before]).trials[0]!.evidenceRequests, undefined);
      for (const invalid of ["both", "workaround"]) {
        assert.throws(() => ownerField([{ ...before, evidenceRequests: invalid, draft: { ...before.draft, challenged: false },
          contributors: { ...before.contributors!, challenge: null } }]));
      }
      const after = status.clarification!.after;
      const offer = await room.requestEvidence(after);
      assert.equal(await room.requestEvidence(after), undefined);
      assert.equal(offer!.history.evidenceRequests, "workaround");
      assert.equal(room.report()!.evidenceRequests, "workaround");
      const notice = offer!.view.events.findLast(event => event.type === "goal.evidence")!;
      assert.deepEqual(notice.sources, ["run/42"]);
      assert.equal(notice.mention, undefined);
      const second = offer!.pending!;
      assert.equal(second.name, writer.name);
      assert.equal(await room.respond(initial), undefined);
      assert.equal(await room.respond(peer.allow(second.request)), undefined);
      assert.deepEqual(checks, ["clean"]);
      assert.equal((await room.respond(writer.allow(second.request)))?.phase, "review");
      assert.deepEqual(calls, ["draft", "clean", "workaround"]);
      assert.deepEqual(checks, ["clean", "workaround"]);
      assert.equal(room.report()!.verifiedDeliveries, 0);
      assert.ok(room.accept(2));
      const result = ownerField([room.report()!]);
      assert.equal(result.trials[0]!.evidenceRequests, "workaround");
      assert.equal(before.evidenceRequests, undefined);
      for (const invalid of [null, "retest", "Mira", ["clean"], { member: "Jules" }]) {
        assert.throws(() => ownerField([{ ...result.trials[0], evidenceRequests: invalid }]));
      }
      assert.equal(result.summary.verified, 1);
      assert.equal(result.summary.invalid, 1);
      assert.ok(result.summary.missing.includes((reverse ? "reverse" : "forward") + "/recovered"));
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
      assert.deepEqual(room.rehearsalStatus(), during === "browser"
        ? { phase: "running", member: "Jules", scope: "clean" } : { phase: "working" });
      assert.deepEqual(room.progress(), room.rehearsalStatus());
      const withdraw = signer === "Mira" ? a.stop(first!.request) : b.stop(second!.request);
      const forged = JSON.parse(withdraw);
      forged[0] = signer === "Mira" ? "Jules" : "Mira";
      assert.equal(await room.respond(JSON.stringify(forged)), undefined);
      assert.equal(await room.respond(login), undefined);
      assert.ok(held.every(s => !s.aborted));
      const start = performance.now();
      const stopped = await room.respond(withdraw);
      assert.deepEqual(room.rehearsalStatus(), { phase: "withdrawn", member: signer });
      const elapsed = performance.now() - start;
      assert.equal(room.progress(), undefined);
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
      assert.equal(final.models!.issues, undefined);
      assert.equal(final.models!.cancelled, stopped.models!.cancelled);
      assert.equal(final.models!.usage.attempts, expected);
      assert.equal(final.models!.usage.usd, null);
      const report = room.report()!;
      assert.equal(report.verifiedDeliveries, 0);
      assert.equal(report.phase, "stopped");
      assert.equal(report.withdrawals, 1);
      assert.equal(report.checks.clean.unresolved, during === "browser");
      assert.equal(report.checks.missing, during === "workaround" ? 1 : 2);
      assert.equal(report.decisions.cancelled, stopped.models!.cancelled);
      assert.equal(report.inference.attempts, expected);
      assert.equal(report.inference.usd, null);
      assert.equal(report.inference.usdPerVerifiedDelivery, null);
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

for (const index of [0, 1]) {
  test("Only a verified withdrawal produces a private recoverable receipt / " + index,
    { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
      const owners = [owner("Mira"), owner("Jules")];
      const room = await ownerRoom(owners.map(o => o.pin), async () => { throw new Error("Unexpected browser work"); });
      t.after(room.close);
      const signer = owners[index]!, other = owners[1 - index]!;
      const { invitations } = room.state();
      const invite = invitations[index]!.request;
      const stop = signer.stop(invite);
      assert.equal(await room.respond(other.stop(invite)), undefined);
      assert.equal(room.state().receipts.length, 0);
      const stopped = await room.respond(stop);
      assert.equal(stopped?.phase, "stopped");
      const read = room.snapshot()!;
      assert.equal(read.receipts.length, 1);
      const [receipt] = read.receipts;
      assert.ok(receipt);
      assert.deepEqual(read.receipts, stopped.receipts);
      assert.equal(receipt.name, signer.name);
      assert.deepEqual(Object.keys(receipt).sort(), ["code", "name"]);
      assert.match(receipt.code, /^[a-f0-9]{128}$/);
      assert.deepEqual(read.invitations, []);
      const peerInvite = invitations[1 - index]!.request;
      assert.equal(confirmed(invite, stop, receipt.code), true);
      assert.equal(confirmed(peerInvite, other.stop(peerInvite), receipt.code), false);
      assert.equal(confirmed(invite, signer.allow(invite), receipt.code), false);
      assert.ok(!JSON.stringify(read.view).includes(receipt.code));
      assert.equal(await room.respond(stop), undefined);
      assert.deepEqual(room.snapshot(), read);
    });
}

function confirmed(invite: string, withdrawal: string, code: string) {
  const key = createPublicKey({ key: Buffer.from(JSON.parse(invite)[5], "base64"), format: "der", type: "spki" });
  const statement = JSON.stringify(["Egen Swarm withdrawal receipt v1", invite, withdrawal, "stopped"]);
  return verify(null, Buffer.from(statement), key, Buffer.from(code, "hex"));
}

for (const reverse of [false, true]) {
  test("ES-03, ES-19: withdrawal after a failed retest choice / " + reverse,
    { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
      const a = owner("Mira"), b = owner("Jules");
      const [writer, checker] = reverse ? [b, a] as const : [a, b] as const;
      const launches: string[] = [];
      let turns = 0;
      const room = await ownerRoom([a.pin, b.pin], async scope => {
        launches.push(scope);
        return "empty-offline";
      }, Date.now, { members: ["Mira", "Jules"], engine: {
        remoteModel: zcodeModel, usage: deskUsage(async () => ""),
        async choose(runtime, input, _, count) {
          count();
          turns++;
          if (input.scope === "draft" && runtime === (reverse ? "openclaw" : "hermes")) throw new DecisionFailure("exchange");
          if (input.scope === "workaround") throw new DecisionFailure("choice");
          return { turn: input.turn, choice: "offer" };
        },
      } });
      t.after(room.close);
      const invites = room.state().invitations;
      const invite = (o: typeof a) => invites.find(i => i.name === o.name)!.request;
      for (const signer of [writer, checker]) await room.respond(signer.enroll(invite(signer)));
      const approval = checker.allow(room.state().pending!.request);
      await room.respond(approval);
      const before = room.snapshot()!;
      assert.equal(before.phase, "failed");
      assert.ok(before.canWithdraw);
      assert.equal(before.history.checks.clean.observed, "run/42");
      assert.ok(before.history.draft.challenged);
      assert.equal(await room.respond(approval), undefined);
      assert.equal(await room.respond(a.enroll(invite(a))), undefined);
      assert.equal(await room.respond(b.stop(invite(a)), true), undefined);
      assert.deepEqual(room.snapshot(), before);
      for (const [i, signer] of [a, b].entries()) {
        const stop = signer.stop(invite(signer));
        await room.respond(stop, true);
        const state = room.snapshot()!;
        assert.equal(state.phase, "stopped");
        assert.equal(state.canWithdraw, i === 0);
        assert.deepEqual(state.view.events.slice(0, before.view.events.length), before.view.events);
        const released = signer === writer || i === 1;
        const extra = state.view.events.slice(before.view.events.length).map(e => [e.type, e.scope]);
        assert.deepEqual(extra, released ? [["work.open", "draft"]] : []);
        assert.equal(state.view.work.draft.holder, released ? undefined : writer.name);
        assert.deepEqual(state.history.checks, before.history.checks);
        assert.deepEqual(state.history.contributors, before.history.contributors);
        assert.deepEqual(state.history.draft, before.history.draft);
        assert.deepEqual(state.models, before.models);
        assert.equal(state.receipts.length, i + 1);
        assert.ok(confirmed(invite(signer), stop, state.receipts[i]!.code));
        assert.equal(await room.respond(stop, true), undefined);
        assert.equal(await room.respond(approval), undefined);
        assert.equal(room.accept(2), undefined);
        assert.equal(await room.requestEvidence("e1"), undefined);
        const report = room.report()!;
        assert.equal(report.withdrawals, i + 1);
        assert.equal(report.decisions.failed, 2);
        assert.equal(report.checks.missing, 1);
        assert.equal(ownerField([report]).summary.verified, 0);
        assert.doesNotMatch(JSON.stringify(report), /issues|receipt|signature|[a-f0-9]{64}/i);
      }
      assert.deepEqual(launches, ["clean"]);
      assert.equal(turns, 4);
    });
}

test("A signed stop cannot confirm another room with the same owner keys",
  { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
    const a = owner("Mira"), b = owner("Jules");
    const open = () => ownerRoom([a.pin, b.pin], async () => { throw new Error("Unexpected launch"); });
    const first = await open();
    const original = first.state().invitations[0]!.request;
    const prior = (await first.respond(a.stop(original)))!.receipts[0]!;
    await first.close();
    const next = await open();
    t.after(next.close);
    const invite = next.state().invitations[0]!.request;
    const changed = JSON.parse(invite);
    changed[5] = JSON.parse(original)[5];
    assert.notEqual(changed[5], JSON.parse(invite)[5]);
    assert.equal(await next.respond(a.enroll(JSON.stringify(changed))), undefined);
    assert.equal(await next.respond(a.stop(JSON.stringify(changed))), undefined);
    assert.equal(await next.respond(a.stop(original)), undefined);
    assert.equal(next.state().receipts.length, 0);
    assert.equal((await next.respond(a.enroll(invite)))?.invitations.length, 1);
    const stop = a.stop(invite);
    const current = (await next.respond(stop))!.receipts[0]!;
    assert.equal(confirmed(invite, stop, prior.code), false);
    assert.equal(confirmed(invite, stop, current.code), true);
    current.code = "";
    assert.ok(next.snapshot()!.receipts[0]!.code);
  });

for (const index of [0, 1]) {
  test("Two independent withdrawal receipts in the same room / first signer " + index,
    { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
      const owners = [owner("Mira"), owner("Jules")];
      let checks = 0;
      const room = await ownerRoom(owners.map(o => o.pin), async () => { checks++; return "empty-offline"; });
      t.after(room.close);
      const invites = room.state().invitations.map(i => i.request);
      for (const [i, signer] of owners.entries()) await room.respond(signer.enroll(invites[i]!));
      const signed = owners.map((signer, i) => signer.stop(invites[i]!));
      const approval = owners[1]!.allow(room.state().pending!.request);
      const first = await room.respond(signed[index]!, true);
      assert.equal(first?.phase, "stopped");
      assert.equal(await room.respond(approval), undefined);
      assert.equal(await room.respond(signed[index]!, true), undefined);
      const second = await room.respond(signed[1 - index]!, true);
      assert.equal(second?.phase, "stopped");
      const read = room.snapshot()!;
      assert.equal(read.receipts.length, 2);
      assert.deepEqual(read.receipts[0], first.receipts[0]);
      for (const [i, signer] of owners.entries()) {
        const code = read.receipts.find(r => r.name === signer.name)!.code;
        assert.equal(confirmed(invites[i]!, signed[i]!, code), true);
        assert.equal(confirmed(invites[1 - i]!, signed[1 - i]!, code), false);
        assert.equal(await room.respond(signed[i]!, true), undefined);
        assert.ok(!JSON.stringify(read.view).includes(code));
      }
      assert.deepEqual(room.snapshot(), read);
      assert.equal(checks, 0);
    });
}

test("The portable outcome excludes pending invitations, approvals and receipts",
  { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
    const a = owner("Mira"), b = owner("Jules");
    const room = await ownerRoom([a.pin, b.pin], async () => { throw new Error("No launch"); });
    t.after(room.close);
    const [ma, mb] = room.state().invitations;
    assert.ok(JSON.stringify(room.state()).includes(a.pin));
    assert.ok(!JSON.stringify(room.report()).includes(a.pin));
    await room.respond(a.enroll(ma!.request));
    await room.respond(b.enroll(mb!.request));
    const pending = room.state().pending!;
    assert.ok(!JSON.stringify(room.report()).includes(JSON.parse(pending.request)[2]));
    const stopped = (await room.respond(b.stop(mb!.request)))!;
    const text = JSON.stringify(room.report());
    assert.ok(!text.includes(stopped.receipts[0]!.code));
    assert.doesNotMatch(text, /Mira|Jules|Owner-[AB]\b|[0-9a-f]{64}|message|ticket|approval|prompt|private|\btoken\b/i);
  });

test("A verified outcome requires the complete ordered evidence and requester decision",
  { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
    const a = owner("Mira"), b = owner("Jules");
    let now = Date.now();
    const room = await ownerRoom([a.pin, b.pin], async scope =>
      scope === "clean" ? "empty-offline" : "cached-offline", () => now);
    t.after(room.close);
    const [ma, mb] = room.state().invitations;
    await room.respond(a.enroll(ma!.request));
    await room.respond(b.enroll(mb!.request));
    for (let i = 0; i < 2; i++) {
      const { name, request } = room.state().pending!;
      await room.respond((name === a.name ? a : b).allow(request));
    }
    now += 1234;
    const { view } = room.accept(2)!;
    now += 7654;
    assert.equal(room.report()!.elapsedMs, 1234);
    assert.equal(room.report()!.verifiedDeliveries, 1);
    const report = (events: typeof view.events) =>
      ownerReport({ ...view, events }, "accepted", undefined, "scripted", 2, 0, 1234);
    const { events } = view;
    for (const event of events.filter(e => /^(draft|sandbox)\./.test(e.type))) {
      assert.equal(report(events.filter(e => e !== event)).verifiedDeliveries, 0, "missing " + event.type);
      assert.equal(report(events.flatMap(e => e === event ? [e, e] : [e])).verifiedDeliveries, 0, "repeated " + event.type);
    }
    const challenge = events.find(e => e.type === "draft.challenged")!;
    assert.equal(report([challenge, ...events.filter(e => e !== challenge)]).verifiedDeliveries, 0);
    assert.equal(report(events.map(e => e === challenge ? { ...e, actor: view.work.draft.holder! } : e)).verifiedDeliveries, 0);
    assert.equal(report([...events.slice(0, -1), { ...events.at(-1)!, sources: ["run/41"] }]).verifiedDeliveries, 0);
  });

for (const fault of ["Mira", "Jules", "second check", "room deadline"] as const) {
  test("Only an incomplete outcome survives interruption / " + fault,
    { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
      const a = owner("Mira"), b = owner("Jules");
      const clients: ReturnType<typeof ownerClient>[] = [];
      const checks: string[] = [];
      let now = Date.now();
      const room = await ownerRoom([a.pin, b.pin], async scope => {
        checks.push(scope);
        if (scope === "workaround") throw new DOMException("private browser error", "TimeoutError");
        return "empty-offline";
      }, () => now, undefined, "scripted", (...args) => {
        const client = ownerClient(...args);
        clients.push(client);
        return client;
      });
      t.after(room.close);
      const { invitations, until } = room.state();
      await room.respond(a.enroll(invitations[0]!.request));
      await room.respond(b.enroll(invitations[1]!.request));
      const first = b.allow(room.state().pending!.request);
      if (fault === "room deadline") now = until;
      else if (fault === "second check") await room.respond(first);
      else await clients[fault === "Mira" ? 0 : 1]!.stop();
      await assert.rejects(room.respond(fault === "second check" ? b.allow(room.state().pending!.request) : first));
      assert.throws(() => room.state());
      if (fault === "room deadline") {
        assert.throws(() => room.report());
        assert.equal(room.failure(), undefined);
        return;
      }
      const result = room.report()!;
      assert.equal(result.failure, fault === "second check" ? "check-interrupted" : "member-interrupted");
      assert.equal(result.withdrawals, 0);
      assert.equal(result.verifiedDeliveries, 0);
      assert.equal(result.inference.usdPerVerifiedDelivery, null);
      assert.equal(result.checks.missing, fault === "second check" ? 1 : 2);
      assert.equal(result.checks.workaround.unresolved, fault === "second check");
      assert.equal(await room.respond(first), undefined);
      assert.equal(await room.respond(a.stop(invitations[0]!.request)), undefined);
      assert.throws(() => room.accept(2));
      assert.doesNotMatch(JSON.stringify(result), /private|Mira|Jules|receipt|[a-f0-9]{64}/i);
      assert.deepEqual(checks, fault === "second check" ? ["clean", "workaround"] : []);
      now = until - 1;
      assert.deepEqual(room.report(), result);
      now = until;
      assert.throws(() => room.report());
      assert.equal(room.failure(), undefined);
    });
}

for (const scope of ["clean", "workaround"] as const) {
  test("Recover a denied check / " + scope, { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
    const started = performance.now();
    const owners = [owner("Mira"), owner("Jules")], launches: string[] = [];
    const room = await ownerRoom(owners.map(o => o.pin), async check => {
      launches.push(check);
      return "empty-offline";
    });
    t.after(room.close);
    const { invitations } = room.state();
    const invitation = (name: string) => invitations.find(i => i.name === name)!.request;
    const holder = (name: string) => owners.find(o => o.name === name)!;
    if (scope === "workaround") owners.reverse();
    for (const o of owners) await room.respond(o.enroll(invitation(o.name)));
    if (scope === "workaround") {
      const first = room.state().pending!;
      await room.respond(holder(first.name).allow(first.request));
    }
    const { name, request } = room.state().pending!;
    const invite = invitation(name), answer = holder(name).allow(request, "deny");
    const allow = holder(name).allow(request);
    assert.equal(await room.respond(allow.replace("allow-once", "deny")), undefined);
    assert.equal(room.state().denial, undefined);
    const stopped = await room.respond(answer);
    assert.equal(stopped?.phase, "stopped");
    assert.equal(await room.respond(allow), undefined);
    assert.deepEqual(launches, scope === "clean" ? [] : ["clean"]);
    const report = room.report()!;
    assert.equal(report.withdrawals, 0);
    assert.equal(report.verifiedDeliveries, 0);
    assert.equal(report.checks.missing, 2 - launches.length);
    const proof = room.snapshot()!.denial;
    t.diagnostic(JSON.stringify({ scope, ms: Math.ceil(performance.now() - started), launches,
      confirmed: !!proof, missing: report.checks.missing, usd: report.inference.usd }));
    assert.ok(proof);
    assert.equal(proof.name, name);
    assert.equal(proof.scope, scope);
    assert.equal(report.deniedCheck, scope);
    assert.ok(!JSON.stringify([report, stopped.view]).includes(proof.code));
    const key = createPublicKey({ key: Buffer.from(JSON.parse(invite)[5], "base64"), format: "der", type: "spki" });
    const matches = (join: string, check: string, reply: string) => verify(null, Buffer.from(JSON.stringify(
      ["Egen Swarm denial receipt v1", join, check, reply, "stopped"])), key, Buffer.from(proof.code, "hex"));
    assert.ok(matches(invite, request, answer));
    assert.ok(!matches(invitation(name === "Mira" ? "Jules" : "Mira"), request, answer));
    assert.ok(!matches(invite, request + " ", answer));
    assert.ok(!matches(invite, request, allow));
    proof.code = "";
    assert.deepEqual(room.snapshot()!.denial, stopped.denial);
    assert.deepEqual(stopped.receipts, []);
  });
}

for (const first of ["Mira", "Jules"]) {
  test("Accepted result returns to both signers / " + first,
    { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
      const signers = [owner("Mira"), owner("Jules")];
      let now = Date.now(), launches = 0;
      const begin = performance.now();
      const room = await ownerRoom(signers.map(s => s.pin), async scope => {
        launches++;
        return scope === "clean" ? "empty-offline" : "cached-offline";
      }, () => now);
      t.after(room.close);
      const order = first === "Mira" ? signers : [...signers].reverse();
      const invites = room.state().invitations;
      for (const s of order) await room.respond(s.enroll(invites.find(i => i.name === s.name)!.request));
      for (let i = 0; i < 2; i++) {
        const { name, request } = room.state().pending!;
        await room.respond(signers.find(s => s.name === name)!.allow(request));
      }
      assert.equal(room.state().outcomes.length, 0);
      assert.equal(room.review("[]"), undefined);
      const result = room.accept(2)!;
      const report = room.report()!;
      t.diagnostic(JSON.stringify({ ms: Math.round(performance.now() - begin), returned: result.outcomes?.length ?? 0,
        deliveries: report.verifiedDeliveries, missing: report.checks.missing, usd: report.inference.usdPerVerifiedDelivery }));
      assert.equal(result.outcomes.length, 2);
      assert.deepEqual(report.reviews, { confirmed: 0, disputed: 0 });
      const [ma, jb] = result.outcomes, [a, b] = signers, [i, j] = invites;
      const [writer, text, proof] = JSON.parse(ma!.code);
      assert.equal(text, result.view.draft!.text);
      assert.equal(writer, first);
      const host = createPublicKey({ key: Buffer.from(JSON.parse(i!.request)[5], "base64"), type: "spki", format: "der" });
      const statement = JSON.stringify(["Egen Swarm accepted outcome v1", i!.request, writer,
        order[1]!.name, "run/42", "empty-offline", "run/43", "cached-offline", 2, text, "accepted"]);
      assert.ok(verify(null, Buffer.from(statement), host, Buffer.from(proof, "hex")));
      const confirm = a!.review(i!.request, ma!.code, "confirmed");
      const dispute = b!.review(j!.request, jb!.code, "disputed");
      for (const invalid of ["bad", "[]", confirm.replace("confirmed", "disputed"), confirm.replace("Mira", "Jules"),
        b!.review(i!.request, jb!.code, "disputed"), a!.review(i!.request, jb!.code, "confirmed"),
        b!.review(j!.request, jb!.code, "allow-once")]) assert.equal(room.review(invalid), undefined);
      assert.equal(await room.respond(confirm), undefined);
      assert.deepEqual(room.report(), report);
      assert.ok(room.review(confirm));
      assert.ok(room.review(confirm));
      assert.equal(room.review(a!.review(i!.request, ma!.code, "disputed")), undefined);
      assert.ok(room.review(dispute));
      ma!.verdict = "disputed";
      assert.equal(room.state().outcomes[0]!.verdict, "confirmed");
      assert.deepEqual(room.report(), { ...report, reviews: { confirmed: 1, disputed: 1 } });
      assert.equal(report.independentOwners, "unverified");
      assert.equal(launches, 2);
      assert.deepEqual(room.state().view, result.view);
      now = result.until;
      assert.throws(() => room.review(confirm), /Expired/);
      if (first === "Mira") {
        const next = await ownerRoom(signers.map(s => s.pin), async scope =>
          scope === "clean" ? "empty-offline" : "cached-offline");
        t.after(next.close);
        for (const [index, item] of next.state().invitations.entries()) {
          await next.respond(signers[index]!.enroll(item.request));
        }
        for (let i = 0; i < 2; i++) await next.respond(b!.allow(next.state().pending!.request));
        next.accept(2);
        assert.equal(next.review(confirm), undefined);
        assert.deepEqual(next.report()!.reviews, { confirmed: 0, disputed: 0 });
        t.diagnostic("Replay control " + next.report()!.elapsedMs + " ms");
      }
    });
}

test("Abandoned rehearsals release the map at room expiry", {
  skip: process.platform !== "darwin", timeout: 15_000,
}, async t => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: Date.now() });
  for (const interrupted of ["enroll", "check"]) {
    const app = await startOwners(0, async () => { throw new Error("Unexpected check"); });
    t.after(app.close);
    const a = owner("Mira"), b = owner("Jules");
    const next = [owner("Mira").pin, owner("Jules").pin];
    const send = (action: string, value: unknown, token?: string) => fetch(app.url + "/room", {
      method: "POST", headers: { origin: app.url, "sec-fetch-site": "same-origin",
        "content-type": "application/json", ...(token && { authorization: "Bearer " + token }) },
      body: JSON.stringify([action, value]),
    });
    const { token, invitations } = await (await send("start", [a.pin, b.pin])).json();
    assert.ok((await send("reply", a.enroll(invitations[0].request), token)).ok);
    if (interrupted === "check") {
      const { pending } = await (await send("reply", b.enroll(invitations[1].request), token)).json();
      const answer = b.allow(pending.request);
      t.mock.timers.tick(120_000);
      const failure = await (await send("reply", answer, token)).json();
      assert.equal(failure.failure, "check-expired");
    }
    t.mock.timers.tick(interrupted === "check" ? 479_999 : 599_999);
    assert.equal(app.rehearsalStatus().phase, interrupted === "check" ? "expired" : "enroll");
    assert.equal((await send("start", next)).status, 409);
    const report = await (await send("report", null, token)).json();
    assert.equal(report.verifiedDeliveries, 0);
    assert.equal(report.checks.clean.started + report.checks.workaround.started, 0);
    const began = performance.now();
    t.mock.timers.tick(1);
    t.diagnostic(JSON.stringify({ interrupted, readyMs: Math.ceil(performance.now() - began), phase: app.rehearsalStatus().phase }));
    assert.equal(app.rehearsalStatus().phase, "ready");
    const replacement = await (await send("start", next)).json();
    assert.ok(replacement.token && replacement.token !== token);
    assert.equal((await send("close", null, token)).status, 403);
    assert.deepEqual(app.rehearsalStatus(), { phase: "enroll", member: null });
    assert.ok((await send("close", null, replacement.token)).ok);
  }
});

for (const first of ["Mira", "Jules"]) {
  for (const requests of [0, 2]) {
    test("Cancelled draft usage / " + first + " first / " + requests + " requests",
      { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
        const { ownerCosts, ownerField, compareOwners } = await import("../scripts/owner-field.ts");
        const agents = [owner("Mira"), owner("Jules")];
        const ready = barrier(), release = barrier(), lookup = barrier();
        let decisions = 0, checks = 0, reads = 0, aborted = 0;
        let csv = "response_id,requested_model,provider,served_model,swapped,status,cost_usd\n";
        const usage = deskUsage(async () => {
          if (++reads === 1) {
            await lookup.promise;
            throw new Error("unavailable");
          }
          return csv;
        });
        const room = await ownerRoom(agents.map(a => a.pin), async () => {
          checks++;
          throw new Error("Unexpected launch");
        }, Date.now, {
          members: ["Mira", "Jules"],
          engine: { remoteModel: zcodeModel, usage, async choose(_, input, signal, count) {
            const id = ++decisions;
            const reply = requests ? usage.begin() : undefined;
            if (reply) count();
            if (id === 2) ready.resolve();
            await release.promise;
            if (signal.aborted) aborted++;
            reply?.("private-response-" + id);
            return { turn: input.turn, choice: "offer" };
          } },
        });
        t.after(async () => { release.resolve(); lookup.resolve(); await room.close(); });
        const invites = room.state().invitations;
        const request = (name: string) => invites.find(i => i.name === name)!.request;
        if (first === "Jules") agents.reverse();
        const [a, b] = agents;
        await room.respond(a!.enroll(request(first)));
        const pending = room.respond(b!.enroll(request(b!.name)));
        await ready.promise;
        const start = performance.now();
        assert.equal((await room.respond(a!.stop(request(first))))?.phase, "stopped");
        const stopMs = Math.ceil(performance.now() - start);
        release.resolve();
        assert.equal((await pending)?.phase, "stopped");
        const download = () => JSON.parse(JSON.stringify(room.report())) as ReturnType<typeof ownerReport>;
        const initial = download();
        assert.equal(aborted, 2);
        const inspect = (status: string, matched: number | null, usd: number | null = null) => {
          const report = download();
          const packet = ownerField([report]);
          const group = ownerCosts(packet)[0]!;
          assert.equal(group.verified, 0);
          assert.equal(group.missingChecks, 2);
          assert.equal(group.cancelledDecisions, 2);
          assert.equal(group.usd, usd);
          assert.equal(group.usdPerVerifiedDelivery, null);
          assert.deepEqual(group.unclassifiedAttempts?.[0]?.usage, { turns: 2, requests, matched, status });
          assert.doesNotMatch(JSON.stringify([packet, group]), /private-response|response_id|cost_usd/);
          return report;
        };
        assert.ok(stopMs < 1000);
        inspect(requests ? "unchecked" : "none", null);
        const looking = room.usage();
        if (requests) {
          inspect("refreshing", null);
          lookup.resolve();
          await looking;
          inspect("unavailable", null);
          await room.usage();
          const empty = inspect("checked", 0);
          const packet = (trial: unknown) => ({ started: new Date().toISOString(), ...ownerField([trial]) });
          assert.deepEqual(compareOwners([packet(initial), packet(empty)]).repeatedPackets, [2]);
          for (const n of [1, 2]) {
            csv += "private-response-" + n + ",zcode/GLM-5.3-Flash,zcode,GLM-5.3-Flash,false,200,0.001\n";
            await room.usage();
            inspect("checked", n, n === 2 ? 0.002 : null);
          }
        } else await looking;
        assert.equal(reads, requests ? 4 : 0);
        assert.equal(decisions, 2);
        assert.equal(checks, 0);
        t.diagnostic(JSON.stringify({ first, requests, stopMs, reads, checks, roomMs: initial.elapsedMs }));
      });
  }
}

for (const reverse of [false, true]) {
  test("ES-09: public contributions survive a missing result or a released writer / " + reverse,
    { skip: process.platform !== "darwin", timeout: 15000 }, async t => {
      const people = [owner("Mira"), owner("Jules")];
      const writer = Number(reverse), peer = 1 - writer;
      const calls: string[] = [];
      const room = await ownerRoom(people.map(p => p.pin), async scope => {
        calls.push(scope);
        if (reverse && scope === "workaround") throw new Error("Synthetic interruption");
        return scope === "clean" ? "empty-offline" : "cached-offline";
      });
      t.after(room.close);
      const { invitations } = room.state();
      for (const i of [writer, peer]) await room.respond(people[i]!.enroll(invitations[i]!.request));
      const slots = { draft: writer, clean: null, challenge: null, workaround: null };
      const before = room.report()!;
      assert.deepEqual(before.contributors, slots);
      assert.deepEqual(before.checkClaim, { scope: "clean", member: peer });
      assert.deepEqual(room.state().history.contributors, slots);
      const json = (record: unknown) => JSON.parse(JSON.stringify(record));
      assert.equal(ownerField([json(before)]).summary.verified, 0);
      const legacy = json(before);
      delete legacy.checkClaim;
      assert.equal(ownerField([legacy]).trials[0]!.checkClaim, undefined);
      for (const checkClaim of [null, { scope: "workaround", member: peer }, { scope: "clean", member: null },
        { scope: "clean", member: 2 }, { scope: "clean", member: peer, approved: true }]) {
        assert.throws(() => ownerField([{ ...json(before), checkClaim }]));
      }
      for (const change of [{ draft: null }, { clean: peer }, { challenge: peer }, { workaround: peer }, { draft: "Mira" }]) {
        assert.throws(() => ownerField([{ ...json(before), contributors: { ...slots, ...change } }]));
      }
      const approve = () => room.respond(people[peer]!.allow(room.state().pending!.request));
      await approve();
      const challenged = room.report()!;
      assert.deepEqual(challenged.contributors, { ...slots, clean: peer, challenge: peer });
      assert.deepEqual(challenged.checkClaim, { scope: "workaround", member: peer });
      assert.throws(() => ownerField([{ ...json(challenged), checkClaim: before.checkClaim }]));
      assert.equal(challenged.draft.challenged, true);
      assert.equal(challenged.checks.workaround.started, 0);
      const disputed = json(challenged);
      for (const change of [{ challenge: writer }, { clean: null }, { challenge: null }, { workaround: 2 }]) {
        assert.throws(() => ownerField([{ ...disputed, contributors: { ...disputed.contributors, ...change } }]));
      }
      if (reverse) await assert.rejects(approve());
      else {
        await approve();
        assert.equal(room.report()!.phase, "review");
        await room.respond(people[writer]!.stop(invitations[writer]!.request));
        assert.equal(room.state().view.work.draft.holder, undefined);
        assert.match(withdrawalSummary(room.state().history, en => en), /Both results stand.*never accepted.*fresh consent/);
        assert.equal(room.accept(2), undefined);
      }
      const last = room.report()!;
      assert.deepEqual(last.contributors, { draft: writer, clean: peer, challenge: peer, workaround: peer });
      assert.equal(last.checkClaim, undefined);
      assert.throws(() => ownerField([{ ...json(last), checkClaim: challenged.checkClaim }]));
      const history = reverse ? room.failure()!.history : room.state().history;
      assert.deepEqual(history.contributors, last.contributors);
      assert.deepEqual(history.checks, last.checks);
      assert.deepEqual(history.draft, last.draft);
      assert.equal(ownerField([json(last)]).summary.verified, 0);
      assert.throws(() => ownerField([{ ...json(last), verifiedDeliveries: 1 }]));
      assert.throws(() => ownerField([{ ...json(last), draft: { ...last.draft, accepted: true } }]));
      assert.ok(last.draft.challenged);
      assert.equal(last.draft.supported, !reverse);
      assert.equal(last.checks.workaround.unresolved, reverse);
      assert.equal(last.verifiedDeliveries, 0);
      assert.equal(last.draft.accepted, false);
      assert.equal(last.inference.usdPerVerifiedDelivery, null);
      assert.doesNotMatch(JSON.stringify(last), /Mira|Jules|Synthetic interruption|[0-9a-f]{64}|message|ticket/);
      assert.deepEqual(calls, ["clean", "workaround"]);
    });
}

for (const reverse of [false, true]) {
  test("ES-06, ES-21: an unanswered draft leaves the peer offer and both approvals intact / " + reverse,
    { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
      const a = owner("Mira"), b = owner("Jules");
      const [slow, peer] = reverse ? [b, a] as const : [a, b] as const;
      const delayed = reverse ? "hermes" : "openclaw";
      let refusals = 0;
      const held = barrier(), started = barrier();
      const checks: string[] = [], calls: string[] = [];
      const usage = deskUsage(async () => "");
      const room = await ownerRoom([a.pin, b.pin], async scope => {
        checks.push(scope);
        return scope === "clean" ? "empty-offline" : "cached-offline";
      }, Date.now, {
        members: ["Mira", "Jules"],
        engine: { remoteModel: zcodeModel, usage, async choose(runtime, input, signal, count) {
          calls.push(runtime + "/" + input.scope);
          count();
          usage.begin();
          if (runtime === delayed && input.scope === "draft") {
            started.resolve();
            await held.promise;
            if (reverse) throw new Error("Late private failure");
          } else signal.throwIfAborted();
          return { turn: input.turn, choice: "offer" };
        } },
      }, "scripted", (...args) => {
        // Force the isolated client's refusal path without a minute-long
        // sleep. The fallback wait cannot resolve an unrelated turn.
        const choose = args[7];
        if (reverse && args[2] === slow.name && choose) {
          args[7] = Object.assign(async (...input: Parameters<typeof choose>) => {
            const answer = await choose(...input);
            return input[1].scope === "draft" ? { turn: "stale", choice: "wait" } : answer;
          }, { onRefused(question: Parameters<typeof choose>[1]) {
            refusals++;
            choose.onRefused!(question);
          } });
        }
        return ownerClient(...args);
      });
      t.after(async () => { held.resolve(); await room.close(); });
      const invite = (person: typeof a) => room.state().invitations.find(i => i.name === person.name)!.request;
      await room.respond(slow.enroll(invite(slow)));
      const original = AbortSignal.timeout;
      const deadlines: AbortController[] = [];
      const mock = t.mock.method(AbortSignal, "timeout", (ms: number) => {
        if (ms !== 60_000) return original(ms);
        const controller = new AbortController();
        deadlines.push(controller);
        return controller.signal;
      });
      const joined = room.respond(peer.enroll(invite(peer)));
      await started.promise;
      const index = calls.indexOf(delayed + "/draft");
      deadlines[index]!.abort();
      mock.mock.restore();
      const state = (await joined)!;
      assert.equal(state.view.work.draft.holder, peer.name);
      assert.equal(refusals, Number(reverse));
      assert.equal(state.models!.failed, 1);
      assert.deepEqual(state.models!.issues, [{ scope: "draft", stage: "timeout", count: 1 }]);
      assert.equal(state.pending!.name, slow.name);
      for (const scope of ["clean", "workaround"]) {
        const pending = room.state().pending!;
        assert.equal(JSON.parse(pending.request)[3], scope);
        const answer = slow.allow(pending.request);
        assert.ok(await room.respond(answer));
        assert.equal(await room.respond(answer), undefined);
      }
      assert.equal(room.accept(2)!.phase, "accepted");
      const before = room.report()!;
      assert.equal(before.verifiedDeliveries, 1);
      assert.equal(before.checks.missing, 0);
      assert.equal(before.inference.attempts, 4);
      assert.equal(before.inference.usd, null);
      assert.deepEqual(before.decisions, { configuredClients: 2, turns: 4, failed: 1, cancelled: 0 });
      held.resolve();
      await new Promise<void>(resolve => setImmediate(resolve));
      assert.deepEqual(room.report(), before);
      assert.equal(new Set(calls).size, 4);
      assert.deepEqual(checks, ["clean", "workaround"]);
    });
}

for (const result of ["both", "peer", "wait", "deny", "withdraw", "interrupted"] as const) {
  test("Retest by invitation / " + result, { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
    const a = owner("Mira"), b = owner("Jules");
    const [writer, peer] = result === "peer" || result === "deny" ? [b, a] as const : [a, b] as const;
    const checks: string[] = [], calls: string[] = [];
    const room = await ownerRoom([a.pin, b.pin], async scope => {
      checks.push(scope);
      if (scope === "workaround" && result === "interrupted") throw Error("interrupted");
      return scope === "clean" ? "empty-offline" : "cached-offline";
    }, Date.now, {
      members: ["Mira", "Jules"], retestOnRequest: true,
      engine: { remoteModel: zcodeModel, usage: deskUsage(async () => ""), async choose(runtime, input, _, count) {
        count();
        calls.push(runtime + "/" + input.scope);
        const wait = input.scope === "workaround" && (result === "wait" || (result === "peer" && runtime === "hermes"));
        return { turn: input.turn, choice: wait ? "wait" : "offer" };
      } },
    });
    t.after(room.close);
    const { invitations } = room.state();
    const invite = (signer: typeof a) => invitations.find(i => i.name === signer.name)!.request;
    for (const person of [writer, peer]) assert.ok(await room.respond(person.enroll(invite(person))));
    const first = peer.allow(room.state().pending!.request);
    await room.respond(first);
    const status = room.state();
    const after = status.clarification!.after;
    assert.equal(status.phase, "idle");
    assert.equal(status.clarification!.scope, "workaround");
    assert.equal(status.pending, undefined);
    assert.equal(status.history.retestOnRequest, true);
    assert.equal(await room.requestEvidence("stale"), undefined);
    assert.equal(room.accept(2), undefined);
    const paused = room.report()!;
    assert.equal(paused.evidenceRequests, undefined);
    assert.equal(paused.decisions.turns, 3);
    assert.throws(() => ownerField([{ ...paused, decisions: { ...paused.decisions, turns: 4 } }]));
    assert.equal(ownerField([paused]).summary.missingChecks, 1);
    assert.equal(calls.filter(x => x.endsWith("/workaround")).length, 0);
    assert.deepEqual(checks, ["clean"]);
    if (result === "withdraw") {
      assert.equal((await room.respond(peer.stop(invite(peer))))?.phase, "stopped");
      assert.equal(await room.requestEvidence(after), undefined);
      assert.equal(calls.length, 3);
      assert.equal(ownerField([room.report()!]).summary.missingChecks, 1);
      return;
    }
    const reply = await room.requestEvidence(after);
    assert.equal(reply!.history.evidenceRequests, "workaround");
    assert.equal(await room.requestEvidence(after), undefined);
    assert.equal(await room.respond(first), undefined);
    assert.equal(calls.length, 5);
    assert.deepEqual(calls.filter(x => x.endsWith("/workaround")).sort(), ["hermes/workaround", "openclaw/workaround"]);
    assert.deepEqual(checks, ["clean"]);
    if (result === "wait") {
      assert.equal(reply!.phase, "idle");
      assert.equal(reply!.pending, undefined);
      assert.equal(reply!.clarification, undefined);
      assert.equal(room.accept(2), undefined);
    } else {
      const holder = result === "peer" ? peer : writer;
      assert.equal(reply!.pending!.name, holder.name);
      const request = reply!.pending!.request;
      const other = holder === peer ? writer : peer;
      assert.equal(await room.respond(other.allow(request)), undefined);
      const answer = holder.allow(request, result === "deny" ? "deny" : "allow-once");
      if (result === "interrupted") {
        await assert.rejects(room.respond(answer));
        assert.equal(room.failure()!.history.retestOnRequest, true);
        assert.equal(room.failure()!.history.evidenceRequests, "workaround");
      } else {
        const outcome = (await room.respond(answer))!;
        if (result === "deny") assert.equal(outcome.phase, "stopped");
        else assert.equal(room.accept(2)!.phase, "accepted");
      }
    }
    const saved = room.report()!;
    const accepted = result === "both" || result === "peer";
    assert.equal(saved.checks.clean.observed, "run/42");
    assert.equal(saved.retestOnRequest, true);
    assert.equal(saved.evidenceRequests, "workaround");
    assert.deepEqual(checks, accepted || result === "interrupted" ? ["clean", "workaround"] : ["clean"]);
    const { summary } = ownerField([saved]);
    assert.equal(summary.verified, Number(accepted));
    assert.equal(summary.invalid, 1);
    assert.equal(calls.length, 5);
    if (accepted) {
      const { evidenceRequests: _request, ...noInvite } = saved;
      assert.throws(() => ownerField([noInvite]));
      assert.equal(ownerField([{ ...saved, invitation: "specific" }]).complete, false);
      assert.throws(() => ownerField([{ ...saved, invitation: "specific", devices: { Mira: "zcode" } }]));
      assert.throws(() => ownerField([{ ...saved, retestOnRequest: "Mira" }]));
    }
  });
}
