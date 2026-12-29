import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { deskRoom } from "../scripts/desk-room.ts";
import type { BrowserCheck } from "../scripts/desk-browser.ts";
import type { NativeOptions } from "../scripts/native-listener.ts";
import { startDesk } from "../scripts/desk.ts";

const native: NativeOptions = {
  async choose(_, { turn }, _signal, count) {
    count();
    return { turn, choice: "offer" };
  },
};
async function prepare(t: TestContext, check: BrowserCheck) {
  const room = deskRoom({ native, check });
  t.after(() => room.close());
  room.startNative("hermes");
  await room.idle();
  const claim = room.state().view.work.clean.claim!;
  assert.ok(room.reviewCheck(claim));
  const approval = room.state().checks!.requests[0]!;
  assert.equal(approval.status, "pending");
  assert.equal(approval.generation, 1);
  assert.ok(!JSON.stringify(room.state().view).includes(approval.id!));
  assert.ok(!room.reviewCheck(claim));
  return { room, id: approval.id! };
}

test("ES-20: the member rechecks access after approval, before dispatch", async t => {
  for (const reason of ["denied", "approved-then-revoked", "revoked", "expired"]) {
    let calls = 0;
    const { room, id } = await prepare(t, async () => { calls++; return "empty-offline"; });
    const peer = room.state().peers[0]!.id;
    if (reason === "denied") assert.ok(room.decideCheck(id, "deny"));
    if (reason === "approved-then-revoked") assert.ok(room.decideCheck(id, "allow-once"));
    if (reason.includes("revoked")) room.remove(peer);
    if (reason === "expired") {
      const clock = t.mock.method(performance, "now", () => Number.MAX_SAFE_INTEGER);
      assert.equal(room.state().checks!.requests[0]!.status, "expired");
      clock.mock.restore();
    }
    assert.ok(!room.decideCheck(id, "allow-once"));
    await room.idle();
    assert.equal(calls, 0);
    assert.ok(!room.state().view.events.some(e => e.type.startsWith("sandbox.")));
  }
});

test("ES-20: one execution slot, one approval per check and one receipt each", async t => {
  const calls: string[] = [];
  const { room, id } = await prepare(t, async scope => {
    calls.push(scope);
    return scope === "clean" ? "empty-offline" : "cached-offline";
  });
  assert.ok(!room.ask("draft"));
  assert.ok(!room.acceptDraft(1));
  room.ask("workaround");
  await room.idle();
  assert.ok(room.reviewCheck(room.state().view.work.workaround.claim!));
  const other = room.state().checks!.requests.find(r => r.scope === "workaround")!.id!;
  assert.ok(room.decideCheck(id, "allow-once"));
  assert.ok(!room.decideCheck(id, "allow-once"));
  assert.ok(!room.decideCheck(other, "allow-once"));
  await room.idle();
  assert.equal(room.state().view.draft, undefined);
  assert.ok(!room.ask("draft"));
  assert.ok(room.decideCheck(other, "allow-once"));
  await room.idle();
  assert.deepEqual(calls, ["clean", "workaround"]);
  assert.deepEqual(room.state().view.draft?.sources, ["run/42", "run/43"]);
  assert.equal(room.state().view.accepted, undefined);
  assert.ok(!room.acceptDraft(2));
  assert.ok(room.acceptDraft(1));
  assert.ok(!room.acceptDraft(1));
  assert.ok(!room.ask("draft"));
  assert.equal(room.state().view.events.at(-1)?.type, "draft.accepted");
  assert.deepEqual(room.state().view.events.filter(e => e.type === "sandbox.observed").flatMap(e => e.sources),
    ["run/42", "run/43"]);
});

test("An infrastructure failure or contrary observation cannot attest to offline behavior", async t => {
  for (const error of [true, false]) {
    const { room, id } = await prepare(t, async () => {
      if (error) throw new Error("unavailable");
      return "cached-offline";
    });
    assert.ok(room.decideCheck(id, "allow-once"));
    await room.idle();
    assert.equal(room.state().checks!.failure, "clean");
    assert.ok(!room.state().view.events.some(e => e.type === "sandbox.observed"));
    assert.ok(!room.decideCheck(id, "allow-once"));
  }
});

test("Desk accepts neither a browser result nor a URL from the owner surface", async t => {
  const desk = await startDesk(0, false, undefined, { native, check: async () => "empty-offline" });
  t.after(() => desk.close());
  const send = (payload: object) => fetch(desk.url + "/desk", { method: "POST",
    headers: { origin: desk.url, "sec-fetch-site": "same-origin", "content-type": "application/json" },
    body: JSON.stringify(payload) });
  assert.equal((await send({ action: "reviewCheck", id: "e1", url: "http://example.org" })).status, 400);
  assert.equal((await send({ action: "decideCheck", id: "e1", mode: "allow-once", result: "passed" })).status, 400);
  assert.equal((await send({ action: "decideCheck", id: "e1", mode: "allow-once" })).status, 409);
  const sample = await (await send({ action: "example" })).json();
  assert.equal((await send({ action: "reviewCheck", id: sample.view.work.clean.claim })).status, 409);
});

for (const saved of [false, true]) {
  test("A stopped host never reruns a lost check, receipt saved = " + saved, t => {
    const storage = mkdtempSync(join(tmpdir(), "egen-desk-receipt-"));
    t.after(() => rmSync(storage, { recursive: true, force: true }));
    const child = spawnSync(process.execPath, ["--input-type=module", "-e", `
      import {deskRoom} from "./scripts/desk-room.ts";
      import {DurableRoom} from "./src/durable-room.ts";
      const resolve = DurableRoom.prototype.resolve;
      DurableRoom.prototype.resolve = function(id, result) {
        if (${saved}) resolve.call(this, id, result);
        process.exit(result === "completed" ? 0 : 1);
      };
      const room = deskRoom({storage:process.argv[1],check:async()=>"empty-offline",native:{
        async choose(_, {turn}, _signal, count) { count(); return {turn, choice:"offer"}; }
      }});
      room.startNative("openclaw"); await room.idle();
      room.reviewCheck(room.state().view.work.clean.claim);
      room.decideCheck(room.state().checks.requests[0].id,"allow-once");
      await room.idle(); process.exit(2);
    `, storage], { timeout: 8000 });
    assert.equal(child.status, 0, child.stderr.toString());
    for (let i = 0; i < 2; i++) {
      const room = deskRoom({ storage });
      try {
        const { peers, view } = room.state();
        assert.equal(peers.length, 0);
        assert.equal(view.work.clean.phase, saved ? "verified" : "open");
        assert.equal(view.events.filter(e => e.type === "sandbox.dispatched").length, 1);
        assert.equal(view.events.filter(e => e.type === "sandbox.observed").length, Number(saved));
      } finally { room.close(); }
    }
  });
}

test("ES-09: waiting leaves the draft open and two later offers submit only one version", async t => {
  let ready = false;
  const room = deskRoom({
    native: { async choose(_, input, _signal, count) {
      count();
      return { turn: input.turn, choice: input.scope === "draft" && !ready ? "wait" : "offer" };
    } },
    check: async scope => scope === "clean" ? "empty-offline" : "cached-offline",
  });
  t.after(() => room.close());
  room.startNative("openclaw");
  room.startNative("hermes");
  for (const scope of ["clean", "workaround"] as const) {
    if (scope === "workaround") room.ask(scope);
    await room.idle();
    assert.equal(room.state().view.draft, undefined);
    assert.ok(room.reviewCheck(room.state().view.work[scope].claim!));
    assert.ok(room.decideCheck(room.state().checks!.requests[0]!.id!, "allow-once"));
    await room.idle();
  }
  assert.equal(room.state().view.draft, undefined);
  assert.equal(room.state().view.work.draft.phase, "open");
  ready = true;
  assert.ok(room.ask("draft"));
  await room.idle();
  assert.equal(room.state().view.events.filter(e => e.type === "draft.submitted").length, 1);
  assert.deepEqual(room.state().observations.filter(o => o.scope === "draft").map(o => o.outcome),
    ["wait", "wait", "held", "stale"]);
});

test("A contrary browser observation stops the two-owner rehearsal before acceptance", async () => {
  const { twoOwners } = await import("../scripts/two-owners.ts");
  const checks: string[] = [];
  await assert.rejects(twoOwners("control", false, "membership",
    async (_, question) => ({ turn: question.turn, choice: "offer" }),
    async check => { checks.push(check); return "cached-offline"; }), { code: "ERR_ASSERTION" });
  assert.deepEqual(checks, ["clean"]);
});

test("ES-20: a stalled desk check releases the slot and cannot spend the approval twice",
  { timeout: 5000 }, async t => {
    let calls = 0, release!: () => void, started!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    const running = new Promise<void>(resolve => { started = resolve; });
    const { room, id } = await prepare(t, async () => {
      calls++;
      started();
      await gate;
      return "empty-offline";
    });
    const deadline = new AbortController();
    const original = AbortSignal.timeout;
    t.mock.method(AbortSignal, "timeout", (ms: number) => ms === 30_000 ? deadline.signal : original(ms));
    assert.ok(room.decideCheck(id, "allow-once"));
    await running;
    deadline.abort();
    await room.idle();
    const before = room.state();
    assert.equal(before.checks!.busy, false);
    assert.equal(before.checks!.failure, "clean");
    // This fixture always volunteers again. A new claim needs fresh review.
    assert.ok(before.view.events.some(e => e.type === "work.open" && e.scope === "clean"));
    assert.equal(before.view.work.clean.phase, "held");
    assert.equal(before.view.work.clean.generation, 2);
    assert.equal(before.checks!.requests[0]?.status, "ready");
    assert.equal(before.checks!.requests[0]?.id, undefined);
    assert.ok(!room.decideCheck(id, "allow-once"));
    release();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(room.state().view, before.view);
    assert.equal(calls, 1);
    assert.equal(before.view.events.filter(e => e.type === "sandbox.observed").length, 0);
  });
