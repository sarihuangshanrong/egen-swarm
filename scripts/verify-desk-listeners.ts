import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import { checkBrowser } from "./desk-browser.ts";
import { deskRoom } from "./desk-room.ts";
import { nativeTurn } from "./local-runtime.ts";

// Installed CLI clients, scripted responses and a real local browser.
// No user settings, model credentials or external services are needed.
for (const [first, second] of [["openclaw", "hermes"], ["hermes", "openclaw"]] as const) {
  const start = performance.now();
  let release!: () => void;
  const filter = new Promise<void>(resolve => { release = resolve; });
  const runs: string[] = [];
  let filters = 0, replies = 0;
  const room = deskRoom({
    native: {
      async jev() { filters++; await filter; return "wait"; },
      async choose(runtime, input, signal, count) {
        const volunteer = input.scope === "workaround" ? second : first;
        return nativeTurn(runtime, input, async () => {
          replies++;
          return runtime === volunteer ? "offer" : "wait";
        }, signal, count, "egen-fixture", "verified");
      },
    },
    check(scope, signal) {
      runs.push(scope);
      return checkBrowser(scope, signal);
    },
  });
  let expired = false;
  const deadline = setTimeout(() => { expired = true; release(); room.close(); }, 150_000);
  const name = (runtime: string) => runtime === "openclaw" ? "OpenClaw" : "Hermes";
  let verified = 0;
  let step = "connect";
  try {
    assert.ok(room.startNative(first, true));
    assert.ok(room.startNative(second));
    for (const scope of ["clean", "workaround"] as const) {
      step = scope + "-offer";
      if (scope === "workaround") assert.ok(room.ask(scope));
      await room.idle();
      assert.equal(room.acceptDraft(1), false);
      const work = room.state().view.work[scope];
      assert.equal(work.holder, name(scope === "clean" ? first : second));
      step = scope + "-approval";
      assert.ok(room.reviewCheck(work.claim!));
      const request = room.state().checks!.requests.find(r => r.scope === scope)!;
      assert.ok(room.decideCheck(request.id!, "allow-once"));
      assert.equal(room.decideCheck(request.id!, "allow-once"), false);
      step = scope + "-receipt";
      await room.idle();
      assert.equal(room.state().view.work[scope].phase, "verified");
      verified++;
    }
    step = "draft";
    const { view, observations } = room.state();
    assert.equal(view.work.draft.holder, name(first));
    assert.deepEqual(view.draft?.sources, ["run/42", "run/43"]);
    assert.deepEqual(runs, ["clean", "workaround"]);
    assert.equal(filters, 1);
    assert.equal(replies, 6);
    assert.equal(observations.length, 6);
    assert.ok(observations.every(o => o.requests === 1 && (o.outcome === "held" || o.outcome === "wait")));
    assert.equal(observations.find(o => o.runtime === first && o.scope === "clean")?.attention, "timeout");
    assert.equal(observations.filter(o => o.outcome === "held").length, 3);
    assert.ok(room.acceptDraft(1));
    step = "late-filter";
    const before = structuredClone(room.state());
    release();
    await setImmediate();
    assert.deepEqual(room.state(), before);
    assert.equal(room.acceptDraft(1), false);
    const elapsedMs = Math.ceil(performance.now() - start);
    assert.ok(elapsedMs < 150_000);
    console.log(JSON.stringify({ first, second, filters, replies, runs, verifiedDeliveries: 1,
      missingChecks: 2 - verified, elapsedMs, scripted: true, inferenceUsd: 0 }));
  } catch {
    process.exitCode = 1;
    console.log(JSON.stringify({ first, second, step, expired, filters, replies, runs, verifiedDeliveries: 0,
      missingChecks: 2 - verified, elapsedMs: Math.ceil(performance.now() - start), scripted: true, inferenceUsd: 0 }));
  } finally {
    clearTimeout(deadline);
    release();
    if (!expired) room.close();
  }
}
