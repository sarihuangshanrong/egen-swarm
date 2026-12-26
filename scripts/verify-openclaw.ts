import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { assess } from "../adapters/openclaw/index.ts";
import { DurableRoom } from "../src/durable-room.ts";
import { observeCleanCheck } from "../src/observer.ts";

// Run only the CLI registration hook in a fresh synthetic profile. Never load the user's gateway.
if (process.platform !== "darwin") throw new Error("The OpenClaw acceptance harness requires macOS");
const cli = realpathSync(process.env.OPENCLAW_CLI ?? "/opt/homebrew/bin/openclaw");
const pkg = JSON.parse(readFileSync(join(dirname(cli), "package.json"), "utf8"));
assert.equal(pkg.name, "openclaw");
const deadline = 30_000;
const profile = `(version 1)
(allow default)
(deny network*)
(deny file-read* file-write* (subpath (param "USER_HOME")))`;
const grant = { actions: ["claim"], runs: 0, modelCalls: 0, backends: [] } as const;
const claim = { type: "claim", scope: "clean", generation: 0 } as const;
console.log("OpenClaw", pkg.version, "· synthetic observations only");

for (const scenario of ["open", "held", "competing", "revoked"] as const) {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), "egen-openclaw-"));
  const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
  try {
    const plugin = join(dir, "egen-observer");
    mkdirSync(plugin);
    for (const file of ["index.ts", "openclaw.plugin.json"]) {
      copyFileSync(resolve(import.meta.dirname, "../adapters/openclaw", file), join(plugin, file));
    }
    const config = join(dir, "openclaw.json");
    writeFileSync(config, JSON.stringify({
      plugins: { allow: ["egen-observer"], load: { paths: [plugin] }, slots: { memory: "none" },
        entries: { "egen-observer": { enabled: true } } },
      logging: { file: join(dir, "openclaw.log") },
    }));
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
      const child = execFile("/usr/bin/sandbox-exec", [
        "-D", "USER_HOME=" + realpathSync(homedir()), "-p", profile, process.execPath, cli, "egen-observe",
      ], {
        cwd: dir, env: {
          HOME: dir, OPENCLAW_HOME: dir, OPENCLAW_CONFIG_PATH: config, OPENCLAW_STATE_DIR: join(dir, "state"),
          TMPDIR: dir, PATH: dirname(process.execPath) + ":/usr/bin:/bin", NO_COLOR: "1",
        },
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
    rmSync(dir, { recursive: true, force: true });
  }
}
