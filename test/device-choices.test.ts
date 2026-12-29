import { deskUsage } from "../scripts/desk-usage.ts";
import { generateKeyPairSync, createPublicKey, randomUUID, sign, verify } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";
import { ownerRoom } from "../scripts/owner-room.ts";
import { ownerAgent, type Device } from "../scripts/device-runtime.ts";
import { DeviceVersionError, deviceRoute, deviceStatement, parseInvitation, stoppedStatement } from "../src/owner-device.ts";
import { ownerField } from "../scripts/owner-field.ts";
import { owner } from "./fixtures/owner-field.ts";

for (const condition of ["wait", "expire", "withdraw", "bad-response", "lost-client"] as const) {
  test("Device choices / " + condition, { skip: process.platform !== "darwin", timeout: 10_000 }, async t => {
    const a = owner("Mira"), b = owner("Jules");
    let now = Date.now(), confirmed = false, attempts = 0, launches = 0;
    const room = await ownerRoom([a.pin, b.pin], async () => {
      launches++;
      throw new Error("Unexpected check");
    }, () => now, undefined, "local", undefined, { Mira: "zcode", Jules: "zcode" });
    t.after(room.close);
    const [first, second] = room.state().invitations;
    const i = first!.request, j = second!.request;
    let installed = true;
    const device = ownerAgent({ name: "Mira", mode: "zcode", confirm: async () => confirmed,
      installation: () => installed ? "found" : "missing",
      async choose(runtime, question, _signal, count) {
        assert.equal(runtime, "openclaw");
        assert.deepEqual(Object.keys(question).sort(), ["generation", "scope", "turn", "type"]);
        count();
        attempts++;
        return { turn: question.turn, choice: "wait", ...(condition === "bad-response" && { private: true }) };
      },
    }, () => now);
    t.after(device.stop);
    const login = a.enroll(i);
    const consent = JSON.parse(login)[2][2];
    assert.throws(() => parseInvitation(i, a.name, a.pin));
    assert.throws(() => parseInvitation(i, a.name, a.pin, "rehearsal"));
    assert.throws(() => parseInvitation(j, a.name, a.pin, "zcode"));
    const enable = () => device.handle("enable", [i, a.pin, consent, false]);
    assert.equal(await enable(), undefined);
    confirmed = true;
    assert.equal(await device.handle("enable", [i, a.pin, JSON.parse(b.enroll(j))[2][2], false]), undefined);
    const enabled = await enable();
    assert.ok(enabled && "token" in enabled);
    const auth = "Bearer " + enabled.token;
    assert.equal(await enable(), undefined);
    assert.ok(await room.respond(login));
    assert.deepEqual(room.questions()!.questions, []);
    const pending = room.respond(b.enroll(j));
    for (let n = 0; n < 250 && room.questions()!.questions.length < 2; n++) await sleep(10);
    const questions = room.questions()!.questions;
    assert.equal(questions.length, 2);
    assert.ok(questions.every(q => !q.cleanVerified));
    assert.deepEqual(room.rehearsalStatus(), { phase: "working" });
    const q = questions.find(item => item.name === a.name)!;
    const other = questions.find(item => item.name === b.name)!;
    const raw = q.request;
    const choose = (value: string) => device.handle("choose", value, auth);
    assert.equal(await device.handle("choose", raw), undefined);
    assert.equal(await choose(other.request), undefined);
    assert.equal(await choose(raw.replace("draft", "clean")), undefined);
    assert.equal(await choose(JSON.stringify([...JSON.parse(raw), "command"])), undefined);
    assert.equal(attempts, 0);
    assert.equal(room.answer(b.vote(j, raw).replace("Jules", "Mira")), undefined);
    assert.equal(room.answer(a.vote(j, raw)), undefined);
    assert.equal(room.answer(a.vote(i, raw).replace("offer", "wait")), undefined);
    assert.equal(room.answer(a.vote(i, raw, "dispatch")), undefined);
    const late = a.vote(i, raw);
    if (condition === "expire") {
      now = q.deadline;
      assert.equal(await choose(raw), undefined);
      assert.equal(room.answer(late), undefined);
      now = other.deadline;
      assert.equal(room.answer(b.vote(j, other.request)), undefined);
    } else if (condition === "withdraw") {
      assert.ok(await device.handle("stop", null, auth));
      assert.equal(await choose(raw), undefined);
      const stopped = await room.respond(a.stop(i), true);
      const halt = stopped!.halts.find(p => p.name === b.name)!;
      const key = createPublicKey({ key: Buffer.from(JSON.parse(j)[5], "base64"), type: "spki", format: "der" });
      const matches = (invite: string) => verify(null, Buffer.from(stoppedStatement(invite)), key, Buffer.from(halt.code, "hex"));
      assert.ok(matches(j));
      assert.ok(!matches(i) && !matches(j + " "));
      assert.ok(!JSON.stringify(halt).includes(a.pin));
      assert.equal(room.answer(late), undefined);
    } else {
      const value = condition === "wait" ? "wait" : "failed";
      installed = condition !== "lost-client";
      assert.deepEqual(await choose(raw), installed ? { choice: value } : { choice: value, clientUnavailable: true });
      installed = true;
      assert.equal(await choose(raw), undefined);
      assert.equal(attempts, condition === "lost-client" ? 0 : 1);
      const vote = a.vote(i, raw, value);
      assert.ok(room.answer(vote));
      assert.equal(room.answer(vote), undefined);
      assert.ok(room.answer(b.vote(j, other.request, "wait")));
    }
    const result = await pending;
    assert.equal(result?.phase, condition === "withdraw" ? "stopped" : condition === "wait" ? "idle" : "failed");
    assert.equal(launches, 0);
    assert.equal(result?.view.work.draft.phase, "open");
    assert.deepEqual(result?.devices?.timeouts, condition === "expire"
      ? [{ name: "Mira", scope: "draft" }, { name: "Jules", scope: "draft" }] : []);
    const report = JSON.parse(JSON.stringify(room.report()));
    assert.deepEqual(report.inference, { attempts: null, matched: 0, pricing: "owner-unknown", usd: null, usdPerVerifiedDelivery: null });
    assert.equal("timeouts" in report.decisions, false);
    assert.equal(ownerField([report]).summary.usd, null);
    assert.throws(() => ownerField([{ ...report, inference: { ...report.inference, usd: 0 } }]));
    assert.doesNotMatch(JSON.stringify(report), /Bearer|private|signature|ticket|proof|MCowBQ/);
  });
}

for (const condition of ["cancelled", "malformed", "before-provider"] as const) {
  test("Local device estimates / " + condition, { timeout: 10_000 }, async () => {
    let now = Date.now(), reads = 0, launches = 0;
    const a = owner("Mira"), host = generateKeyPairSync("ed25519");
    const hostPin = host.publicKey.export({ format: "der", type: "spki" }).toString("base64");
    const statement = JSON.stringify(["Egen Swarm local enrollment v2", "release", "offline", "Owner-A",
      a.name, 1, owner("member").pin, now + 600_000, "a".repeat(64),
      { actions: ["claim", "dispatch", "challenge", "draft"], execution: "ask", runs: 2,
        modelCalls: 3, backends: ["remote"], cleanEnvironments: null, reminder: null }]);
    const invite = JSON.stringify(["join", a.pin, statement, "b".repeat(64), deviceRoute(a.name, "zcode"), hostPin]);
    const question = (scope: "draft" | "clean") => {
      const turn = randomUUID(), deadline = now + 30_000;
      const proof = sign(null, Buffer.from(deviceStatement(invite, turn, scope, deadline)), host.privateKey);
      return JSON.stringify([turn, scope, deadline, proof.toString("hex")]);
    };
    const header = "response_id,requested_model,provider,served_model,swapped,status,cost_usd,other\n";
    const row = "synthetic-id,zcode/GLM-5.3-Flash,zcode,GLM-5.3-Flash,false,200,0.00023,private-account\n";
    let rows = "", receive: ((id: string) => void) | undefined;
    const usage = deskUsage(async () => { reads++; return header + rows; });
    const device = ownerAgent({ name: "Mira", mode: "zcode", usage, confirm: async () => true,
      async choose(_runtime, input, signal, count) {
        launches++;
        if (condition === "before-provider") throw new Error("No client");
        count();
        receive = usage.begin(input.scope);
        if (condition === "cancelled") await new Promise(resolve => signal.addEventListener("abort", resolve));
        else receive("synthetic-id");
        return { turn: input.turn, choice: "offer", extra: true };
      },
    }, () => now);
    const enabled = await device.handle("enable", [invite, a.pin, JSON.parse(a.enroll(invite))[2][2], false]);
    assert.ok(enabled && "token" in enabled && enabled.readToken && enabled.token !== enabled.readToken);
    const write = "Bearer " + enabled.token, read = "Bearer " + enabled.readToken;
    const refresh = () => device.handle("usage", null, read);
    const raw = question("draft");
    assert.equal(await device.handle("choose", raw, read), undefined);
    assert.equal(await device.handle("stop", null, read), undefined);
    const pending = device.handle("choose", raw, write);
    assert.equal(await device.handle("usage", null), undefined);
    assert.equal(await device.handle("usage", null, write), undefined);
    assert.equal(await device.handle("usage", { id: "synthetic-id" }, read), undefined);
    if (condition === "cancelled") {
      assert.deepEqual(await refresh(), { turns: 1, attempts: 1, matched: null, usd: null, checked: false });
    }
    assert.ok(await device.handle("stop", null, write));
    assert.deepEqual(await pending, { choice: "failed", modelAttempted: condition !== "before-provider" });
    assert.equal(await device.handle("choose", raw, write), undefined);
    assert.equal(reads, 0);
    const attempted = condition !== "before-provider";
    const unknown = { turns: 1, attempts: Number(attempted), matched: attempted ? 0 : null, usd: null, checked: attempted };
    const partial = (status: string) => attempted ? { ...unknown, breakdown: { draft: { status } } } : unknown;
    assert.deepEqual(await refresh(), partial(condition === "cancelled" ? "missing-id" : "unmatched"));
    rows = row;
    if (condition === "cancelled") {
      assert.deepEqual(await refresh(), partial("missing-id"));
      receive!("synthetic-id");
    }
    const one = refresh();
    assert.deepEqual(await refresh(), { ...unknown, matched: null, checked: false });
    assert.deepEqual(await one, attempted ? { ...unknown, matched: 1, usd: 0.00023,
      breakdown: { draft: { status: "matched", usd: 0.00023 } } } : unknown);
    rows += row;
    assert.deepEqual(await refresh(), partial("duplicate"));
    assert.equal(await device.handle("choose", question("clean"), read), undefined);
    assert.equal(await device.handle("choose", question("clean"), write), undefined);
    now += 3_600_000;
    assert.equal(await refresh(), undefined);
    assert.equal(launches, 1);
    assert.equal(reads, attempted ? (condition === "cancelled" ? 4 : 3) : 0);
  });
}

test("A signed device agreement for another version cannot enable a turn", {
  skip: process.platform !== "darwin", timeout: 10_000,
}, async t => {
  const a = owner("Mira"), b = owner("Jules");
  let work = 0;
  const unexpected = async () => { work++; throw new Error("Unexpected work"); };
  const room = await ownerRoom([a.pin, b.pin], unexpected, Date.now, undefined, "local", undefined,
    { Mira: "zcode", Jules: "rehearsal" });
  t.after(room.close);
  for (const member of [a, b]) {
    const name = member === a ? "Mira" : "Jules";
    const device = ownerAgent({ name, mode: member === a ? "zcode" : "rehearsal", confirm: unexpected, choose: unexpected });
    t.after(device.stop);
    const current = room.state().invitations.find(i => i.name === name)!.request;
    for (const replacement of [undefined, "egen.owner.device.future"]) {
      const items = JSON.parse(current);
      assert.equal(items[4].pop(), "egen.owner.device.v2");
      if (replacement) items[4].push(replacement);
      const wrong = JSON.stringify(items);
      const signed = member.enroll(wrong);
      const consent = JSON.parse(signed)[2][2];
      await assert.rejects(device.handle("enable", [wrong, member.pin, consent, false]), DeviceVersionError);
      assert.equal(await device.handle("enable", [current, member.pin, consent, false]), undefined);
      assert.equal(await room.respond(signed), undefined);
    }
  }
  assert.equal(room.state().invitations.length, 2);
  assert.equal(work, 0);
});

test("Only a local scripted device can retire a consent and discard a late choice", {
  skip: process.platform !== "darwin", timeout: 15_000,
}, async t => {
  const rooms: Awaited<ReturnType<typeof ownerRoom>>[] = [];
  const unexpected = async () => { throw new Error("Unexpected work"); };
  async function fresh() {
    const a = owner("Mira"), b = owner("Jules");
    const room = await ownerRoom([a.pin, b.pin], unexpected, Date.now, undefined, "scripted", undefined,
      { Mira: "rehearsal", Jules: "rehearsal" });
    rooms.push(room);
    t.after(room.close);
    const [first, second] = room.state().invitations;
    const i = first!.request, j = second!.request;
    const enable = (s: typeof a, invite: string) => [invite, s.pin, JSON.parse(s.enroll(invite))[2][2], false];
    return { a, b, room, i, j, first: enable(a, i), second: enable(b, j) };
  }
  let turns = 0, interrupted = 0;
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  t.after(release);
  const device = {
    name: "Mira", mode: "rehearsal", confirm: unexpected, installation: () => "found",
    bindRehearsal: (name, invite) => rooms.at(-1)?.bindRehearsal(name, invite),
    async choose(_runtime, question, signal, count) {
      count();
      if (++turns === 1) {
        signal.addEventListener("abort", () => interrupted++);
        await held;
      }
      return { turn: question.turn, choice: "wait" };
    },
  } satisfies Device;
  assert.throws(() => ownerAgent({ ...device, mode: "zcode" }), /scripted device/);
  const local = ownerAgent(device), standalone = ownerAgent({ ...device, bindRehearsal: undefined });
  t.after(local.stop);
  t.after(standalone.stop);
  const previous = await fresh();
  const original = await local.handle("enable", previous.first);
  assert.ok(original && "token" in original);
  const oldAuth = "Bearer " + original.token;
  assert.ok(await standalone.handle("enable", previous.first));
  async function opening(s: typeof previous) {
    assert.ok(await s.room.respond(s.a.enroll(s.i)));
    assert.deepEqual(s.room.questions()!.questions, []);
    const pending = s.room.respond(s.b.enroll(s.j)).catch(() => undefined);
    for (let i = 0; i < 250 && s.room.questions()!.questions.length < 2; i++) await sleep(10);
    const questions = s.room.questions()!.questions;
    assert.equal(questions.length, 2);
    assert.deepEqual(s.room.rehearsalStatus(), { phase: "considering", scope: "draft", members: ["Mira", "Jules"] });
    assert.deepEqual(s.room.progress(), { phase: "working" });
    return { pending, question: questions.find(q => q.name === "Mira")!.request };
  }
  const prior = await opening(previous);
  const late = local.handle("choose", prior.question, oldAuth);
  assert.equal(turns, 1);
  await previous.room.close();
  await prior.pending;
  assert.equal(interrupted, 1);
  assert.ok(!await local.handle("enable", previous.first));
  const next = await fresh();
  assert.ok(!await standalone.handle("enable", next.first));
  assert.ok(!await standalone.handle("installation", null));
  assert.deepEqual(await local.handle("installation", null), { installation: "found" });
  assert.ok(!await local.handle("enable", previous.first));
  assert.ok(!await next.room.respond(previous.a.enroll(previous.i)));
  assert.ok(!await next.room.respond(previous.a.stop(previous.i), true));
  const enabled = await local.handle("enable", next.first);
  assert.ok(enabled && "token" in enabled && enabled.token !== original.token);
  const auth = "Bearer " + enabled.token;
  assert.ok(!await local.handle("stop", null, oldAuth));
  release();
  assert.ok(!await late);
  const active = await opening(next);
  assert.ok(!await local.handle("choose", active.question, oldAuth));
  assert.ok(!await local.handle("choose", prior.question, auth));
  assert.ok(!next.room.answer(previous.a.vote(previous.i, prior.question)));
  assert.equal(turns, 1);
  assert.deepEqual(await local.handle("choose", active.question, auth), { choice: "wait" });
  assert.equal(turns, 2);
  await next.room.close();
  await active.pending;
});
