import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { deskRoom } from "../scripts/desk-room.ts";
import { nativeChoice } from "../scripts/local-runtime.ts";

test("A CLI response must be one word with at most one final period", () => {
  assert.equal(nativeChoice(" Offer. "), "offer");
  assert.equal(nativeChoice("WAIT"), "wait");
  for (const text of ["wait...", "wait or offer", "I offer.", "offer\nwait", ""]) assert.throws(() => nativeChoice(text));
});

test("Two offers race once, only one commits, and the remaining listener hears a reopened check", async t => {
  const room = deskRoom({ native: { async choose(_, { turn }, signal, count) {
    count();
    assert.equal(signal.aborted, false);
    return { turn, choice: "offer" };
  } } });
  t.after(() => room.close());
  assert.ok(room.startNative("openclaw"));
  assert.ok(!room.startNative("openclaw"));
  assert.ok(room.startNative("hermes"));
  await room.idle();
  const { observations, peers, view } = room.state();
  assert.deepEqual(observations.map(o => o.outcome), ["held", "stale"]);
  assert.equal(view.work.clean.holder, "OpenClaw");
  assert.ok(!room.ask("clean"));
  assert.ok(room.remove(peers[0]!.id));
  await room.idle();
  assert.equal(room.state().view.work.clean.holder, "Hermes");
  assert.equal(room.state().observations[2]!.generation, 1);
});

test("Disconnect cancels an in-flight choice and discards queued work", async t => {
  const room = deskRoom({ native: { async choose(_, { turn }, signal, count) {
    count();
    await new Promise<void>(resolve => signal.addEventListener("abort", () => resolve(), { once: true }));
    return { turn, choice: "offer" };
  } } });
  t.after(() => room.close());
  room.startNative("hermes");
  await Promise.resolve();
  const done = room.idle();
  assert.ok(room.ask("workaround"));
  room.remove(room.state().peers[0]!.id);
  await done;
  assert.deepEqual(room.state().observations.map(o => o.outcome), ["cancelled"]);
  assert.equal(room.state().view.work.clean.phase, "open");
});

test("Failed attempts count, repeated requests coalesce and exhausted grants stop inference", async t => {
  let calls = 0;
  const room = deskRoom({ native: { async choose(_, { turn }, _signal, count) {
    if (++calls === 1) throw new Error();
    count();
    return { turn, choice: calls === 2 ? "yes" : "wait" };
  } } });
  t.after(() => room.close());
  room.startNative("openclaw");
  await room.idle();
  for (let i = 0; i < 4; i++) {
    room.ask("clean");
    room.ask("clean");
    await room.idle();
  }
  assert.equal(calls, 4);
  assert.deepEqual(room.state().observations.map(o => o.outcome), ["failed", "failed", "wait", "wait", "limit"]);
  assert.equal(room.state().view.work.clean.phase, "open");
});

test("Only an opted-in listener filters with Jev, and direct requests bypass it", async t => {
  let filters = 0;
  const room = deskRoom({ native: {
    async jev() { filters++; return "wait"; },
    async choose(_, { turn }, _signal, count) { count(); return { turn, choice: "wait" }; },
  } });
  t.after(() => room.close());
  room.startNative("openclaw", true);
  room.startNative("hermes");
  await room.idle();
  room.ask("workaround");
  await room.idle();
  assert.equal(filters, 1);
  assert.deepEqual(room.state().observations.map(o => o.outcome).sort(), ["filtered", "wait", "wait", "wait"]);
});

test("An abruptly stopped desk preserves public work and ends the old grant before opening another", t => {
  const storage = mkdtempSync(join(tmpdir(), "egen-restart-"));
  t.after(() => rmSync(storage, { force: true, recursive: true }));
  const child = spawnSync(process.execPath, ["--input-type=module", "-e", `
    import { deskRoom } from "./scripts/desk-room.ts";
    const r = deskRoom({storage:process.argv[1]});
    r.example();
    process.exit(r.state().view.work.clean.phase === "held" ? 0 : 1);
  `, storage]);
  assert.equal(child.status, 0, child.stderr.toString());
  const room = deskRoom({ storage });
  try {
    assert.equal(statSync(join(storage, "owner.der")).mode & 0o077, 0);
    const { peers, view } = room.state();
    assert.deepEqual(peers, []);
    assert.equal(view.work.clean.phase, "open");
    assert.equal(view.work.clean.generation, 1);
    assert.equal(view.events.at(-1)!.type, "work.open");
    room.example();
    assert.equal(room.state().view.work.clean.holder, "Pip-2");
  } finally { room.close(); }
});

test("An arriving member answers the still-open request for the right check", async t => {
  const room = deskRoom({ native: {
    async jev() { return "wait"; },
    async choose(_, { turn }, _signal, count) { count(); return { turn, choice: "offer" }; },
  } });
  t.after(() => room.close());
  room.ask("workaround");
  room.example();
  room.startNative("hermes", true);
  await room.idle();
  const { observations, view } = room.state();
  assert.equal(observations[0]!.event, "e2");
  assert.equal(observations[0]!.scope, "workaround");
  assert.equal(view.work.workaround.holder, "Hermes");
});

test("A local-only allowance cannot authorize a decision through Magpie", async t => {
  const { nativeListener } = await import("../scripts/native-listener.ts");
  const room = deskRoom();
  t.after(() => room.close());
  const backends: string[] = [];
  let calls = 0;
  const listener = nativeListener("hermes", {
    remoteModel: "zcode/GLM-5.3-Flash",
    async choose() { calls++; },
  }, {
    read: () => room.state().view,
    reserve: backend => { backends.push(backend); return backend === "local"; },
    claim: () => false,
    record() {},
  });
  listener.notify(room.state().view);
  await listener.idle();
  assert.deepEqual(backends, ["remote"]);
  assert.equal(calls, 0);
  assert.equal(listener.state().latest?.outcome, "limit");
});

test("A rejected Jev request is distinct from uncertainty and suspends further filtering on that membership", async t => {
  const { jevClassifier } = await import("../src/inner-world.ts");
  let requests = 0;
  t.mock.method(globalThis, "fetch", async () => {
    requests++;
    return new Response("private-provider-detail", { status: 451 });
  });
  const room = deskRoom({ native: { jev: jevClassifier("offline-test"), async choose(_, { turn }, _signal, count) {
    count(); return { turn, choice: "wait" };
  } } });
  t.after(() => room.close());
  room.startNative("hermes", true);
  await room.idle();
  room.example();
  room.remove(room.state().peers.find(p => p.demo)!.id);
  await room.idle();
  const { observations, peers } = room.state();
  assert.equal(requests, 1);
  assert.equal(peers[0]!.native!.suspended, 451);
  assert.deepEqual(observations.map(o => [o.attention, o.jevStatus, o.outcome]),
    [["unavailable", 451, "wait"], ["unavailable", 451, "wait"]]);
  assert.doesNotMatch(JSON.stringify(room.state()), /private-provider-detail|offline-test/);
});

test("A single Jev diagnostic hides provider errors and distinguishes a completed uncertain choice", async t => {
  const { checkJev } = await import("../scripts/verify-jev.ts");
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (_url: unknown, options: RequestInit) => {
    assert.equal(options.redirect, "error");
    assert.equal(String(_url), "https://api.typesafe.ai/v1/systemone");
    assert.equal(options.method, "POST");
    assert.equal(new Headers(options.headers).get("authorization"), "Bearer synthetic-key");
    assert.deepEqual(JSON.parse(String(options.body)), JSON.parse(readFileSync("docs/assets/jev-check.json", "utf8")));
    if (++calls === 1) return new Response("private-error", { status: 451 });
    return Response.json({ id: "private-diagnostic", model: "jev-1.14.0", usage: { input_tokens: 92, output_tokens: 7 },
      answers: { attention: { type: "choice", choice: "uncertain", confidence: 1,
      probabilities: { wake: 0, wait: 0, uncertain: 1 } } } });
  });
  const failed = await checkJev("synthetic-key");
  assert.equal(failed.completed, false);
  assert.equal(failed.decision, null);
  assert.equal(failed.httpStatus, 451);
  assert.doesNotMatch(JSON.stringify(failed), /private-error|synthetic-key/);
  const ok = await checkJev("synthetic-key");
  assert.ok(ok.completed);
  assert.equal(ok.decision, "uncertain");
  assert.equal(ok.model, "jev-1.14.0");
  assert.equal(ok.inputTokens, 92);
  assert.equal(ok.tokens, 99);
  assert.doesNotMatch(JSON.stringify(ok), /private-diagnostic/);
  assert.equal(calls, 2);
});
