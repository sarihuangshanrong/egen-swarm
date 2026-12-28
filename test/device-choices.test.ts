import { createPublicKey, verify } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";
import { ownerRoom } from "../scripts/owner-room.ts";
import { ownerAgent } from "../scripts/device-runtime.ts";
import { parseInvitation, stoppedStatement } from "../src/owner-device.ts";
import { ownerField } from "../scripts/owner-field.ts";
import { owner } from "./fixtures/owner-field.ts";

for (const condition of ["wait", "expire", "withdraw", "bad-response"] as const) {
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
    const device = ownerAgent({ name: "Mira", mode: "zcode", confirm: async () => confirmed,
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
    const auth = "Bearer " + (await enable())!.token;
    assert.equal(await enable(), undefined);
    assert.ok(await room.respond(login));
    assert.deepEqual(room.questions()!.questions, []);
    const pending = room.respond(b.enroll(j));
    for (let n = 0; n < 250 && room.questions()!.questions.length < 2; n++) await sleep(10);
    const questions = room.questions()!.questions;
    assert.equal(questions.length, 2);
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
      assert.deepEqual(await choose(raw), { choice: value });
      assert.equal(await choose(raw), undefined);
      assert.equal(attempts, 1);
      const vote = a.vote(i, raw, value);
      assert.ok(room.answer(vote));
      assert.equal(room.answer(vote), undefined);
      assert.ok(room.answer(b.vote(j, other.request, "wait")));
    }
    const result = await pending;
    assert.equal(result?.phase, condition === "withdraw" ? "stopped" : condition === "wait" ? "idle" : "failed");
    assert.equal(launches, 0);
    assert.equal(result?.view.work.draft.phase, "open");
    const report = JSON.parse(JSON.stringify(room.report()));
    assert.deepEqual(report.inference, { attempts: null, matched: 0, pricing: "owner-unknown", usd: null, usdPerVerifiedDelivery: null });
    assert.equal(ownerField([report]).summary.usd, null);
    assert.throws(() => ownerField([{ ...report, inference: { ...report.inference, usd: 0 } }]));
    assert.doesNotMatch(JSON.stringify(report), /Bearer|private|signature|ticket|proof|MCowBQ/);
  });
}
