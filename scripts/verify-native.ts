import assert from "node:assert/strict";
import { deskRoom } from "./desk-room.ts";
import { localChoice, nativeAvailable } from "./desk-mlx.ts";

assert.ok(nativeAvailable(), "Install local MLX, Qwen3-0.6B, OpenClaw and Hermes first");
for (const order of [["openclaw", "hermes"], ["hermes", "openclaw"]] as const) {
  const room = deskRoom({ native: { choose: localChoice } });
  try {
    for (const runtime of order) assert.ok(room.startNative(runtime));
    await room.idle();
    const initial = room.state();
    console.log(JSON.stringify({ order, initial: initial.observations, check: initial.view.work.clean.phase }));
    const holder = initial.peers.find(p => p.name === initial.view.work.clean.holder);
    if (holder) room.remove(holder.id);
    else assert.ok(room.ask("clean"));
    await room.idle();
    const state = room.state();
    console.log(JSON.stringify({ later: state.observations.slice(initial.observations.length), check: state.view.work.clean.phase }));
    const all = state.observations;
    if (initial.observations.length !== 2 || all.length !== (holder ? 3 : 4)
      || !order.every(runtime => initial.observations.some(row => row.runtime === runtime && row.event === "e1"))
      || !all.every(row => row.requests === 1 && ["held", "wait", "stale"].includes(row.outcome))) {
      process.exitCode = 1;
    }
  } finally { room.close(); }
}
