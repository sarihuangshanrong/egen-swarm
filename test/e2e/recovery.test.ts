import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { DurableRoom } from "../../src/durable-room.ts";
import { observerSession } from "../../src/observer.ts";
import { assess } from "../../adapters/openclaw/index.ts";

const identity = { space: "release", thread: "offline", requester: "Ada" };

test("ES-03, ES-07: a host crash mid-observation needs no expiry or new member grant", async t => {
  const dir = mkdtempSync(join(tmpdir(), "egen-observer-"));
  const file = join(dir, "room.sqlite");
  const room = new DurableRoom(file, identity);
  t.after(() => { room.close(); rmSync(dir, { recursive: true, force: true }); });
  room.join("Mira", "Bo", { actions: [], runs: 0, modelCalls: 0, backends: [] });
  const port = room.member("Mira");
  const before = port.read();
  const child = spawnSync(process.execPath, [resolve(import.meta.dirname, "fixtures/interrupt.ts"), file, "observing"], {
    timeout: 10_000, encoding: "utf8", env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT },
  });
  assert.ifError(child.error);
  assert.equal(child.signal, "SIGKILL", child.stderr);
  assert.equal(child.stdout, "sent");
  const next = observerSession(port, { async exchange(input) { return assess(input); }, close() {} });
  assert.equal(await next.ask(), "wake");
  assert.equal(next.requests, 1);
  next.close();
  assert.deepEqual(port.read(), before);
  assert.deepEqual(room.owner("Mira", "Bo").usage(), { spent: 0, reserved: 0, calls: 0 });
});

test("ES-06/07/09/20: seven abrupt exits preserve the slot, approval, payer and final version", t => {
  const dir = mkdtempSync(join(tmpdir(), "egen-recovery-"));
  const file = join(dir, "release.sqlite");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  function interrupt(point: string) {
    const child = spawnSync(process.execPath, [resolve(import.meta.dirname, "fixtures/interrupt.ts"), file, point], {
      timeout: 10_000, encoding: "utf8", env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT },
    });
    assert.ifError(child.error);
    assert.equal(child.signal, "SIGKILL", point + " " + child.stderr);
    return child.stdout;
  }
  function inspect(check: (room: DurableRoom) => void) {
    const room = new DurableRoom(file, identity);
    try { check(room); } finally { room.close(); }
  }
  const requests = JSON.parse(interrupt("pending"));
  inspect(room => {
    const member = room.member("Mira");
    const owner = room.owner("Mira", "Bo");
    assert.equal(requests.length, 1);
    assert.deepEqual(owner.pending(), requests);
    assert.equal(requests[0].expiresAt, 2);
    assert.throws(() => room.owner("Mira", "Ada").decide(requests[0].id, "allow-once"), /Wrong owner/);
    assert.equal(member.send("claim", { type: "claim", generation: 0, scope: "clean" }).id, "e2");
    assert.throws(() => member.send("claim", { type: "decline" }), /reused/);
    assert.equal(room.view().events.length, 2);
    assert.throws(() => room.member("Jules").send("claim", { type: "claim", generation: 0, scope: "clean" }), /Occupied/);
  });
  interrupt("approved");
  interrupt("before-commit");
  inspect(room => {
    assert.equal(room.view().work.clean.phase, "held");
    assert.equal(room.owner("Mira", "Bo").usage().reserved, 0);
    assert.equal(room.owner("Mira", "Bo").audit().at(-1)?.reason, "approved_once");
    assert.equal(room.view().events.length, 2);
  });
  interrupt("dispatched");
  inspect(room => {
    const member = room.member("Mira");
    const start = { type: "dispatch", scope: "clean", generation: 1 } as const;
    assert.equal(member.send("start", start).id, "e3");
    assert.equal(room.view().events.length, 3);
    assert.throws(() => member.send("another-start", start), /holder/);
    room.owner("Mira", "Bo").revoke();
    assert.throws(() => member.send("start", start), /Stale/);
  });
  inspect(room => {
    room.reconcile("c1");
    assert.equal(room.view().work.clean.phase, "unknown");
    assert.throws(() => room.member("Mira").read(), /Inactive/);
    assert.throws(() => room.member("Jules").send("retry", { type: "claim", generation: 1, scope: "clean" }), /Occupied/);
    assert.equal(room.owner("Mira", "Bo").usage().reserved, 1);
    assert.equal(room.executions, 0);
  });
  interrupt("completed");
  inspect(room => {
    assert.equal(room.executions, 1);
    assert.equal(room.view().work.clean.phase, "unknown");
    assert.equal(room.owner("Mira", "Bo").usage().reserved, 1);
    assert.equal(room.owner("Mira", "Bo").usage().spent, 0);
  });
  interrupt("settled");
  inspect(room => {
    room.resolve("c1", "completed");
    room.reconcile("c1");
    assert.deepEqual(room.owner("Mira", "Bo").usage(), { spent: 1, reserved: 0, calls: 0 });
    assert.equal(room.owner("Jules", "Ada").usage().spent, 0);
    assert.equal(room.view().events.filter(e => e.type === "sandbox.observed").length, 1);
  });
  const final = JSON.parse(interrupt("accepted"));
  inspect(room => {
    assert.equal(room.executions, 2);
    assert.equal(room.view().accepted, 1);
    assert.deepEqual(room.view(), final);
    assert.equal(room.view().events.at(-1)?.type, "draft.accepted");
    assert.doesNotMatch(JSON.stringify(final), /approval|grant|Bo|payer|owner|budget|bindingVersion/);
    assert.ok(!JSON.stringify(final).includes(requests[0].id));
  });
});
