import assert from "node:assert/strict";
import test from "node:test";
import { setImmediate } from "node:timers/promises";
import { personalWorkspace } from "../scripts/personal.ts";
import { startDesk } from "../scripts/desk.ts";

test("Personal desk admits a single installed client and only exact same-origin actions", async t => {
  const desk = await startDesk(0, false, undefined, {}, undefined, {
    available: id => id === "hermes",
    async turn() { throw new Error("No client should be called"); },
  });
  t.after(() => desk.close());
  const post = (body: object, origin = desk.url) => fetch(desk.url + "/personal", {
    method: "POST", headers: { origin, "content-type": "application/json", "sec-fetch-site": "same-origin" },
    body: JSON.stringify(body),
  });
  const { version } = await (await post({ action: "state" })).json();
  const connect = { version, action: "connect", client: "hermes" };
  assert.equal((await post(connect, "https://example.org")).status, 403);
  assert.equal((await post({ ...connect, client: "openclaw" })).status, 409);
  assert.equal((await post({ ...connect, note: "private" })).status, 409);
  const ready = await (await post(connect)).json();
  assert.equal(ready.status, "ready");
  assert.equal((await post(connect)).status, 409);
  const ask = { version: ready.version, action: "ask", finish: "19:00" };
  for (const finish of ["18:60", "17:59", "19:00\n", "20:00", ["18:40"], null]) {
    assert.equal((await post({ ...ask, finish })).status, 409);
  }
  assert.equal((await post({ ...ask, calendar: "unrelated" })).status, 409);
  assert.equal((await post({ ...ask, action: "book" })).status, 409);
  assert.equal((await post({ ...connect, version: ready.version })).status, 409);
});

test("Revoking an in-flight grant discards late replies and fresh grants reject stale tabs", async () => {
  let finish!: (text: string) => void;
  const deferred = new Promise<string>(resolve => { finish = resolve; });
  let active: AbortSignal | undefined;
  const options = { available: () => true, turn: async (_: string, question: string, signal: AbortSignal) => {
    assert.match(question, /ends at 19:00/);
    active = signal;
    return deferred;
  } };
  const desk = personalWorkspace(options);
  const connect = () => desk.apply({ action: "connect", version: desk.state().version, client: "hermes" });
  assert.ok(connect());
  const { version, grant } = desk.state();
  const ask = { action: "ask", version, finish: "19:00" };
  assert.ok(desk.apply(ask));
  assert.ok(!desk.apply(ask));
  assert.ok(!desk.apply({ ...ask, version: desk.state().version }));
  assert.ok(desk.apply({ action: "revoke", grant }));
  assert.ok(active?.aborted);
  assert.ok(connect());
  assert.ok(!desk.apply({ action: "revoke", grant }));
  finish("19:10|19:20");
  await setImmediate();
  assert.equal(desk.state().status, "ready");
  assert.equal(desk.state().trip, null);
  assert.ok(!personalWorkspace(options).apply(ask));
  desk.close();
});

test("Earliest train needs a verified reply, including exact departures and a missed last train", async () => {
  const replies = ["18:55|19:20", "18:55|18:55", "19:20|19:20", "19:21|NONE", "19:21|NONE plus extra"];
  const desk = personalWorkspace({ available: () => true, turn: async () => {
    const answer = replies.shift();
    if (!answer) throw new Error("private client message");
    return answer;
  } });
  desk.apply({ action: "connect", version: desk.state().version, client: "openclaw" });
  for (const [finish, expected] of [["18:45", "invalid"], ["18:45", "18:55"], ["19:10", "19:20"],
    ["19:11", null], ["19:11", "invalid"], ["19:11", "failed"]]) {
    assert.ok(desk.apply({ action: "ask", version: desk.state().version, finish }));
    await setImmediate();
    const { status, trip } = desk.state();
    assert.equal(trip ? trip.train : status, expected);
    assert.doesNotMatch(JSON.stringify(desk.state()), /extra|private client/);
  }
});

test("The 30 second budget stops a stalled client even if it later returns a valid answer", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let calls = 0;
  const desk = personalWorkspace({ available: () => true, turn: (_, __, signal) => new Promise(resolve => {
    calls++;
    signal.addEventListener("abort", () => resolve("18:50|18:55"));
  }) });
  desk.apply({ action: "connect", version: desk.state().version, client: "hermes" });
  desk.apply({ action: "ask", version: desk.state().version, finish: "18:40" });
  t.mock.timers.tick(29_999);
  assert.equal(desk.state().status, "pending");
  t.mock.timers.tick(1);
  await setImmediate();
  assert.equal(desk.state().status, "timeout");
  assert.equal(desk.state().trip, null);
  assert.equal(calls, 1);
});

test("Calendar control rejects a whole entry and shares only the owner's current manual input", async () => {
  const prompts: string[] = [];
  const desk = personalWorkspace({ available: () => true, async turn(_, prompt) {
    prompts.push(prompt);
    return prompts.length === 1 ? "18:50|18:55" : "19:10|19:20";
  } });
  desk.apply({ action: "connect", version: desk.state().version, client: "hermes" });
  const calendar = { finish: "18:40", note: "backstage-guest" };
  const stale = { action: "ask", version: desk.state().version, finish: calendar.finish };
  assert.ok(!desk.apply({ ...stale, ...calendar }));
  assert.equal(prompts.length, 0);
  assert.ok(desk.apply(stale));
  await setImmediate();
  calendar.finish = "19:00";
  assert.ok(desk.apply({ action: "ask", version: desk.state().version, finish: calendar.finish }));
  await setImmediate();
  assert.ok(!desk.apply(stale));
  assert.equal(prompts.length, 2);
  assert.ok(prompts[1]!.includes(calendar.finish));
  assert.ok(!prompts[1]!.includes(stale.finish));
  assert.ok(!JSON.stringify([prompts, desk.state()]).includes(calendar.note));
  assert.equal(desk.state().trip?.train, "19:20");
});
