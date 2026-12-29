import assert from "node:assert/strict";
import { Server } from "node:http";
import { setImmediate } from "node:timers/promises";
import test from "node:test";
import { chromium } from "playwright-core";
import { runBrowserCheck } from "../scripts/check-deadline.ts";
import { checkBrowser, type BrowserResult } from "../scripts/desk-browser.ts";
import { summarizeOutcomes } from "../scripts/owner-observations.ts";
import { ownerRoom } from "../scripts/owner-room.ts";
import { owner } from "./fixtures/owner-field.ts";

function barrier() {
  let release!: () => void;
  const wait = new Promise<void>(resolve => { release = resolve; });
  return { wait, release };
}

test("A stopped check never starts, accepts a delayed success or loses a late error", async t => {
  const stop = new AbortController();
  let calls = 0;
  const check = async () => { calls++; return "empty-offline" as const; };
  stop.abort();
  await assert.rejects(runBrowserCheck(check, "clean", stop.signal), { name: "AbortError" });
  assert.equal(calls, 0);
  const late = new AbortController();
  const gate = barrier();
  const pending = runBrowserCheck(async () => {
    await gate.wait;
    throw new Error("Browser closed after cancellation");
  }, "clean", late.signal);
  late.abort();
  await assert.rejects(pending, { name: "AbortError" });
  gate.release();
  await setImmediate();
  // A delayed timer callback must not extend the observation window.
  let now = 0;
  t.mock.method(performance, "now", () => now);
  await assert.rejects(runBrowserCheck(async () => {
    now = 30_000;
    return check();
  }, "clean", new AbortController().signal), /deadline exceeded/);
  assert.equal(calls, 1);
});

for (const stage of ["bind", "launch", "page", "close"] as const) {
  test("The disposable origin closes on cancellation during " + stage, { timeout: 5000 }, async t => {
    const entered = barrier(), gate = barrier();
    const old = process.env.EGEN_CHROME_PATH;
    process.env.EGEN_CHROME_PATH = process.execPath;
    t.after(() => {
      gate.release();
      if (old === undefined) delete process.env.EGEN_CHROME_PATH;
      else process.env.EGEN_CHROME_PATH = old;
    });
    const listens = t.mock.method(Server.prototype, "listen");
    let opens = 0, closes = 0, navigations = 0;
    const hold = async (step: typeof stage) => {
      if (step !== stage) return;
      entered.release();
      await gate.wait;
    };
    // No browser or external profile. Exercise the real loopback server.
    const launches = t.mock.method(chromium, "launch", async () => {
      await hold("launch");
      return {
        async newContext() {
          opens++;
          return {
            async newPage() {
              await hold("page");
              return { setDefaultTimeout() {}, async goto() { navigations++; throw new Error("Stop before evaluation"); } };
            },
          };
        },
        async close() { closes++; await hold("close"); },
      };
    });
    const controller = new AbortController();
    let runner!: Promise<BrowserResult>;
    const observed = runBrowserCheck((scope, signal) => runner = checkBrowser(scope, signal), "clean", controller.signal);
    if (stage !== "bind") await entered.wait;
    const server = listens.mock.calls[0]!.this as Server;
    t.after(() => { server.close(); });
    if (stage !== "bind") assert.ok(server.listening);
    controller.abort();
    await assert.rejects(observed, { name: "AbortError" });
    await setImmediate();
    assert.equal(server.listening, false);
    gate.release();
    await assert.rejects(runner, { name: "AbortError" });
    assert.equal(server.listening, false);
    assert.equal(launches.mock.calls.length, Number(stage !== "bind"));
    assert.equal(closes, Number(stage !== "bind"));
    assert.equal(opens, Number(stage === "page" || stage === "close"));
    assert.equal(navigations, Number(stage === "close"));
  });
}

for (const reverse of [false, true]) {
  test("ES-07, ES-09: the signed room reports a stalled check before its late reply / " + reverse,
    { skip: process.platform !== "darwin", timeout: 10_000 }, async t => {
      const a = owner("Mira"), b = owner("Jules");
      const order = reverse ? [b, a] as const : [a, b] as const;
      const scope = reverse ? "workaround" : "clean";
      const held = barrier(), started = barrier(), deadline = new AbortController();
      const calls: string[] = [];
      const room = await ownerRoom([a.pin, b.pin], async check => {
        calls.push(check);
        if (check === scope) { started.release(); await held.wait; }
        return check === "clean" ? "empty-offline" : "cached-offline";
      });
      t.after(async () => { held.release(); await room.close(); });
      for (const signer of order) {
        const invite = room.state().invitations.find(item => item.name === signer.name)!;
        await room.respond(signer.enroll(invite.request));
      }
      if (reverse) await room.respond(a.allow(room.state().pending!.request));
      const request = order[1].allow(room.state().pending!.request);
      const original = AbortSignal.timeout;
      t.mock.method(AbortSignal, "timeout", (ms: number) => ms === 30_000 ? deadline.signal : original(ms));
      const pending = room.respond(request);
      await started.wait;
      assert.equal(room.rehearsalStatus().phase, "running");
      deadline.abort();
      await assert.rejects(pending, { name: "AbortError" });
      const before = room.report()!;
      assert.equal(room.rehearsalStatus().phase, "failed");
      assert.equal(before.failure, "check-timeout");
      assert.equal(before.checks[scope].unresolved, true);
      assert.equal(before.checks.clean.observed, reverse ? "run/42" : null);
      assert.equal(before.checks.missing, reverse ? 1 : 2);
      assert.equal(before.verifiedDeliveries, 0);
      const { summary, complete } = summarizeOutcomes([before]);
      assert.equal(complete, false);
      assert.equal(summary.invalid, 1);
      assert.equal(summary.missingChecks, before.checks.missing);
      assert.equal(summary.usdPerVerifiedDelivery, null);
      for (const conflict of [{ phase: "check" }, { deniedCheck: scope }, { withdrawals: 1 },
        { exercise: { ...before.exercise, expiredCheck: scope } }]) {
        assert.throws(() => summarizeOutcomes([{ ...before, ...conflict }]), /Invalid owner outcome set/);
      }
      held.release();
      await setImmediate();
      assert.deepEqual(room.report(), before);
      assert.deepEqual(calls, reverse ? ["clean", "workaround"] : ["clean"]);
    });
}
