import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DurableRoom } from "../src/durable-room.ts";
import { actions } from "../src/security.ts";
import { broad } from "../src/space.ts";
import { finishRelease, recordRelease } from "./handoff.ts";
import { openClawProfile } from "./openclaw-profile.ts";
import { openObserver } from "./openclaw-process.ts";
import { reconnectDeadline, reconnectPlan, reconnectResults, type Reconnect } from "./reconnect-metrics.ts";

const started = new Date().toISOString();
const trials: Reconnect[] = [];
const grant = { actions, execution: "allow", runs: 2, modelCalls: 0, backends: [] } as const;
const identity = { space: "release", thread: "offline", requester: "Ada" };
let cliVersion: string | undefined;
for (const plan of reconnectPlan) {
  const row: Reconnect = { ...plan, original: "error", replacement: "error", originalRequests: 0,
    replacementRequests: 0, wallMs: 0, executions: 0, charges: 0, challenges: 0, supportedV2: false, failed: false };
  const dir = mkdtempSync(join(tmpdir(), "egen-reconnect-"));
  const file = join(dir, "room.sqlite");
  const left = openClawProfile(), right = openClawProfile();
  cliVersion ??= left.cliVersion;
  assert.equal(cliVersion, left.cliVersion);
  assert.equal(cliVersion, right.cliVersion);
  const start = performance.now();
  const first = new DurableRoom(file, identity), second = new DurableRoom(file, identity);
  const [a, b] = plan.pair === 1 ? ["Ren", "Mira"] as const : ["Mira", "Ren"] as const;
  let old: ReturnType<typeof openObserver> | undefined, fresh: typeof old;
  try {
    first.join("Ren", "Bo", grant);
    first.join("Mira", "Ada", grant);
    const writer = first.member(a), reviewer = first.member(b);
    writer.send("draft", { type: "claim", scope: "draft", generation: 0 });
    writer.send("clean", { type: "claim", scope: "clean", generation: 0 });
    writer.send("first", { type: "draft", text: broad, sources: ["run/41"] });
    writer.send("drop", { type: "release", scope: "clean", generation: 1 });
    const before = first.view();
    old = openObserver(reviewer, left);
    const ask = async (child: ReturnType<typeof openObserver>) => {
      try { return await child.session.ask() ?? "discard"; }
      catch { row.failed = true; return "error"; }
    };
    const pending = plan.timing === "pending" ? ask(old) : undefined;
    const reader = second.member(b, reviewer.version);
    fresh = openObserver(reader, right);
    [row.original, row.replacement] = await Promise.all([pending ?? ask(old), ask(fresh)]);
    assert.deepEqual(second.view(), before);
    await finishRelease(second, writer, reader, a, b, row.replacement === "wake");
  } catch { row.failed = true; }
  finally {
    row.originalRequests = old?.session.requests ?? 0;
    row.replacementRequests = fresh?.session.requests ?? 0;
    old?.session.close();
    fresh?.session.close();
    if (old && !await old.exited) row.failed = true;
    if (fresh && !await fresh.exited) row.failed = true;
    recordRelease(row, second, a, b);
    first.close();
    second.close();
    row.wallMs = Math.ceil(performance.now() - start);
    trials.push(row);
    left.remove();
    right.remove();
    rmSync(dir, { recursive: true, force: true });
  }
}

const summary = reconnectResults(trials);
const report = { started, experiment: "observer-reconnect", cliVersion, deadlineMs: reconnectDeadline,
  scope: "Two SQLite connections and sandboxed CLI processes. One synthetic release family. No inference.",
  model: null, summary, trials };
mkdirSync(".local", { recursive: true });
const path = ".local/reconnect-" + started.replaceAll(":", "-") + ".json";
writeFileSync(path, JSON.stringify(report, null, 2) + "\n", { flag: "wx" });
console.log(summary, path);
if (summary.cleanDeliveries !== reconnectPlan.length || summary.requests !== 6) process.exitCode = 1;
