import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { promisify } from "node:util";
import { twoOwners, limitMs } from "./two-owners.ts";
import type { Runtime } from "./local-runtime.ts";

const args = process.argv.slice(2);
assert.ok(process.platform === "darwin" && (!args.length || args.length === 2),
  "Use macOS and supply either no paths or two trusted Node executables");
const run = promisify(execFile);
const root = mkdtempSync(join(realpathSync(tmpdir()), "egen-installs-"));

function install(runtime: Runtime, executable = process.execPath) {
  const dir = join(root, runtime);
  for (const path of ["package.json", "src/space.ts", "src/sandbox.ts", "src/security.ts",
    "scripts/client-node.ts", "scripts/local-runtime.ts", "scripts/fixtures/installed-choice.ts"]) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    copyFileSync(resolve(import.meta.dirname, "..", path), join(dir, path));
  }
  const node = realpathSync(executable);
  return async (question: object, signal: AbortSignal) => {
    const env = { HOME: homedir(), PATH: "/opt/homebrew/bin:/usr/bin:/bin", TMPDIR: tmpdir(),
      LANG: "en_US.UTF-8", OPENCLAW_CLI: process.env.OPENCLAW_CLI, HERMES_CLI: process.env.HERMES_CLI };
    const pending = run(node, ["scripts/fixtures/installed-choice.ts", runtime], {
      cwd: dir, env, signal, timeout: 22_500, maxBuffer: 8192, encoding: "utf8",
    });
    pending.child.stdin!.on("error", () => {}).end(JSON.stringify(question));
    const { stdout } = await pending;
    return JSON.parse(stdout) as unknown;
  };
}

try {
  const openclaw = install("openclaw", args[0]), hermes = install("hermes", args[1]);
  for (const choose of [openclaw, hermes]) {
    const extra = { type: "egen.claim.v1", turn: randomUUID(), scope: "draft", generation: 0, command: "unexpected" };
    await assert.rejects(choose(extra, AbortSignal.timeout(5000)), { code: 3 });
  }
  for (const condition of ["control", "revoked"] as const) for (const reverse of [false, true]) {
    const started = performance.now();
    const turns = { openclaw: 0, hermes: 0 };
    const trial = { condition, reverse, turns, scripted: true };
    try {
      const result = await twoOwners(condition, reverse, "membership", async (name, question, signal) => {
        const runtime = name === "Mira" ? "openclaw" : "hermes";
        turns[runtime]++;
        const reply = await (runtime === "openclaw" ? openclaw : hermes)(question, signal);
        assert.deepEqual(reply, { choice: "offer", turn: question.turn });
        return reply;
      });
      const wallMs = Math.ceil(performance.now() - started);
      const success = condition === "control";
      assert.ok(wallMs <= limitMs);
      assert.equal(result.verified, success);
      assert.equal(result.blocked, !success);
      assert.equal(result.executions, success ? 2 : 0);
      assert.equal(result.deniedReads, 4);
      assert.equal(result.connections![1]!.refused, Number(!success));
      assert.equal(turns[reverse ? "hermes" : "openclaw"], 1);
      assert.equal(turns[reverse ? "openclaw" : "hermes"], success ? 3 : 2);
      console.log(JSON.stringify({ ...trial, wallMs, verified: result.verified, blocked: result.blocked,
        missing: 2 - result.executions, deniedReads: result.deniedReads, usd: 0 }));
    } catch {
      process.exitCode = 1;
      console.log(JSON.stringify({ ...trial, failed: true, wallMs: Math.ceil(performance.now() - started) }));
    }
  }
} catch {
  throw new Error("Check both disposable installations and the supported Node versions");
} finally {
  rmSync(root, { recursive: true, force: true });
}
