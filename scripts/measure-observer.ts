import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { DurableRoom } from "../src/durable-room.ts";
import { observerSession } from "../src/observer.ts";
import { events, observerDeadline, observerPlan, observerResults, type Sequence } from "./observer-metrics.ts";
import { openClawProfile } from "./openclaw-profile.ts";
import { launchObserver } from "./openclaw-process.ts";

const started = new Date().toISOString();
const trials: Sequence[] = [];
const grant = { actions: ["claim", "release"], runs: 0, modelCalls: 0, backends: [] } as const;
const elapsed = (start: number) => Number((performance.now() - start).toFixed(3));
let cliVersion: string | undefined;

for (const { pair, mode } of observerPlan) {
  const profile = openClawProfile();
  cliVersion ??= profile.cliVersion;
  assert.equal(cliVersion, profile.cliVersion);
  const row: Sequence = { pair, mode, turns: [], elapsedMs: 0, processes: 0, interrupted: false, closedOnRevoke: false };
  const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
  const [name, other] = pair === 1 ? ["Ren", "Mira"] as const : ["Mira", "Ren"] as const;
  const principal = pair === 1 ? "Bo" : "Ada";
  room.join(name, principal, grant);
  room.join(other, principal === "Ada" ? "Bo" : "Ada", grant);
  const port = room.member(name), peer = room.member(other), owner = room.owner(name, principal);
  let processHandle: ReturnType<typeof launchObserver> | undefined;
  let session: ReturnType<typeof observerSession> | undefined;
  const start = performance.now();
  try {
    for (const event of events) {
      if (event === "reopened") peer.send(event, { type: "release", scope: "clean", generation: 1 });
      if (event === "held-again") peer.send(event, { type: "claim", scope: "clean", generation: 1 });
      const tick = performance.now();
      if (!session) {
        row.processes++;
        processHandle = launchObserver(profile);
        session = observerSession(port, processHandle, observerDeadline);
      }
      const answer = session.ask();
      if (event === "competing") peer.send(event, { type: "claim", scope: "clean", generation: 0 });
      if (event === "revoked") owner.revoke();
      const before = room.view();
      const actual = await answer ?? "discard";
      if (event === "revoked") {
        assert.ok(session.closed);
        await assert.rejects(session.ask(), /unavailable/);
        row.closedOnRevoke = true;
      }
      const wallMs = elapsed(tick);
      row.turns.push({ event, actual, wallMs });
      assert.deepEqual(room.view(), before);
      assert.deepEqual(owner.usage(), { spent: 0, reserved: 0, calls: 0 });
      assert.equal(room.executions, 0);
      assert.ok(wallMs <= observerDeadline);
      if (mode === "fresh" || session.closed) {
        session.close();
        assert.ok(await processHandle!.exited);
        session = undefined;
        processHandle = undefined;
      }
    }
  } catch {
    // Retain timings and completed attempts without raw CLI output, identities or turn IDs.
    row.interrupted = true;
  } finally {
    session?.close();
    if (processHandle) {
      processHandle.close();
      if (!await processHandle.exited) row.interrupted = true;
    }
    row.elapsedMs = elapsed(start);
    trials.push(row);
    room.close();
    profile.remove();
  }
  if (row.interrupted) break;
}

const summary = observerResults(trials);
const report = { started, experiment: "openclaw-reuse", cliVersion, deadlineMs: observerDeadline,
  scope: "Synthetic read-only observations. Fixed rule, no inference or verified deliverables.", summary, trials };
mkdirSync(".local", { recursive: true });
const path = ".local/openclaw-reuse-" + started.replaceAll(":", "-") + ".json";
writeFileSync(path, JSON.stringify(report, null, 2) + "\n", { flag: "wx" });
console.log(summary, path);
if (!summary.complete) process.exitCode = 1;
