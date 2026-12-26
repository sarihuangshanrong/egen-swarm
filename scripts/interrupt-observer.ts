import assert from "node:assert/strict";
import { DurableRoom } from "../src/durable-room.ts";
import { openClawProfile } from "./openclaw-profile.ts";
import { openObserver } from "./openclaw-process.ts";

const grant = { actions: ["claim"], runs: 0, modelCalls: 0, backends: [] } as const;
for (const change of ["claim", "revoke"] as const) {
  const profile = openClawProfile();
  const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
  const start = performance.now();
  const processes: ReturnType<typeof openObserver>[] = [];
  try {
    room.join("Ren", "Bo", grant);
    room.join("Mira", "Ada", grant);
    const port = room.member("Ren");
    const launch = () => {
      const child = openObserver(port, profile, 100);
      processes.push(child);
      return child;
    };
    const initial = launch();
    const before = room.view();
    assert.equal(await initial.session.ask(), "wake");
    const pending = initial.session.ask();
    assert.ok(initial.interruptPending());
    await assert.rejects(pending, /Observation failed/);
    assert.equal(await initial.exited, false);
    assert.equal(initial.signal(), "SIGKILL");
    assert.ok(initial.session.closed);
    assert.deepEqual(room.view(), before);
    if (change === "claim") {
      room.member("Mira").send("offer", { type: "claim", scope: "clean", generation: 0 });
      const held = room.view();
      const replacement = launch();
      assert.equal(await replacement.session.ask(), "wait");
      assert.ok(await replacement.exited);
      assert.ok(replacement.session.closed);
      assert.deepEqual(room.view(), held);
    } else {
      room.owner("Ren", "Bo").revoke();
      assert.throws(launch, /Stale/);
      assert.equal(processes.length, 1);
    }
    assert.deepEqual(room.owner("Ren", "Bo").usage(), { spent: 0, reserved: 0, calls: 0 });
    assert.equal(room.executions, 0);
    const wallMs = Math.ceil(performance.now() - start);
    assert.ok(wallMs <= 30_000);
    console.log(change, "· interrupted 1 · launches", processes.length, "· elapsed ms", wallMs);
  } finally {
    for (const child of processes) {
      child.session.close();
      await child.exited;
    }
    room.close();
    profile.remove();
  }
}
