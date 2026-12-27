import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { openClawProfile } from "./openclaw-profile.ts";
import { assess } from "../adapters/openclaw/index.ts";
import { DurableRoom } from "../src/durable-room.ts";
import { observeCleanCheck } from "../src/observer.ts";

const deadline = 30_000;
const grant = { actions: ["claim"], runs: 0, modelCalls: 0, backends: [] } as const;
const claim = { type: "claim", scope: "clean", generation: 0 } as const;

// Probe the exact OS profile with the same synthetic database inside and
// outside the private root. A broken tool must not count as a denial.
const root = mkdtempSync(join(realpathSync(tmpdir()), "egen-observer-probe-"));
try {
  const profile = openClawProfile(root);
  try {
    const notebook = join(root, "notebook.db");
    const db = new DatabaseSync(notebook);
    db.exec("CREATE TABLE probe (marker TEXT); INSERT INTO probe VALUES ('synthetic')");
    db.close();
    const control = join(profile.options.cwd, "control.db");
    copyFileSync(notebook, control);
    const prefix = profile.args.slice(0, profile.args.indexOf(process.execPath));
    assert.ok(prefix.includes("PRIVATE_ROOT=" + root));
    for (const command of ["/bin/cat", "/usr/bin/sqlite3"]) {
      const run = (file: string) => spawnSync(profile.command, [...prefix, command,
        ...(command === "/bin/cat" ? [file] : ["-readonly", file, "SELECT marker FROM probe"])],
        { ...profile.options, timeout: 3000 });
      const allowed = run(control);
      assert.equal(allowed.status, 0);
      assert.ok(allowed.stdout.includes("synthetic"));
      const denied = run(notebook);
      assert.ok(denied.status !== null && denied.status > 0);
      assert.equal(denied.stdout.length, 0);
    }
    console.log("Observer sandbox blocked file and SQLite reads of the synthetic notebook");
  } finally { profile.remove(); }
} finally { rmSync(root, { recursive: true, force: true }); }

for (const scenario of ["open", "held", "competing", "revoked"] as const) {
  const profile = openClawProfile();
  if (scenario === "open") console.log("OpenClaw", profile.cliVersion, "· synthetic observations only");
  const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
  try {
    room.join("Ren", "Bo", { ...grant, actions: [] });
    room.join("Mira", "Ada", grant);
    const owner = room.owner("Ren", "Bo");
    if (scenario === "held") room.member("Mira").send("first", claim);
    const observation = observeCleanCheck(room.member("Ren"), deadline);
    const start = performance.now();
    const baseline = assess(observation.input);
    const localMs = performance.now() - start;
    const invoked = performance.now();
    const response = new Promise<string>((resolveOutput, reject) => {
      const child = execFile(profile.command, profile.args, {
        ...profile.options,
        encoding: "utf8", timeout: deadline, killSignal: "SIGKILL", maxBuffer: 64 * 1024,
      }, (error, stdout) => {
        if (error) reject(new Error("OpenClaw CLI failed " + (error.signal ?? error.code)));
        else resolveOutput(stdout);
      });
      child.stdin!.on("error", () => reject(new Error("Observation pipe closed")));
      child.stdin!.end(JSON.stringify(observation.input));
    });
    // Change the room while the CLI is running, before handling any reply.
    if (scenario === "competing") room.member("Mira").send("first", claim);
    if (scenario === "revoked") owner.revoke();
    const before = room.view();
    const lines = (await response).split("\n").filter(line => line.startsWith("EGEN_RESULT "));
    assert.equal(lines.length, 1);
    const answer = JSON.parse(lines[0]!.slice("EGEN_RESULT ".length));
    assert.deepEqual(answer, baseline);
    const decision = observation.settle(answer);
    const wallMs = Math.ceil(performance.now() - invoked);
    assert.equal(decision, scenario === "open" ? "wake" : scenario === "held" ? "wait" : undefined);
    assert.equal(observation.settle(answer), undefined);
    assert.ok(wallMs <= deadline);
    assert.deepEqual(room.view(), before);
    assert.equal(room.executions, 0);
    assert.deepEqual(owner.usage(), { spent: 0, reserved: 0, calls: 0 });
    console.log(scenario, decision ?? "discarded", "· local rule", localMs.toFixed(3), "ms · CLI", wallMs, "ms");
  } finally {
    room.close();
    profile.remove();
  }
}
