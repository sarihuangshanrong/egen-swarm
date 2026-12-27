import { spawn } from "node:child_process";
import type { CheckTarget, CheckResult } from "../src/check-evidence.ts";
import { archiveArgs } from "./finding-trial.ts";

// No lookup can finish until the caller releases the barrier. An interrupted
// lookup settles only after the child and its output pipes have closed.
export function startReader(scope: CheckTarget, timeout: number) {
  const child = spawn(process.execPath, [...archiveArgs(scope), "--wait"], {
    env: { SYSTEMROOT: process.env.SYSTEMROOT }, timeout, killSignal: "SIGKILL",
    stdio: ["pipe", "pipe", "ignore"],
  });
  let output = "", waiting = false, failed = false;
  const stop = () => {
    if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
  };
  let settle!: (ready: boolean) => void;
  const ready = new Promise<boolean>(resolve => { settle = resolve; });
  const done = new Promise<CheckResult | undefined>(resolve => {
    child.on("error", () => { failed = true; stop(); });
    child.stdin.on("error", () => { failed = true; stop(); });
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
      output += chunk;
      if (output.length > 4096) { failed = true; stop(); }
      if (output === "ready\n" && !waiting) {
        waiting = true;
        settle(true);
      }
    });
    child.once("close", code => {
      waiting = false;
      settle(false);
      if (code !== 0 || failed || !output.startsWith("ready\n")) return resolve(undefined);
      try { resolve(JSON.parse(output.slice(6))); }
      catch { resolve(undefined); }
    });
  });
  return {
    ready, done, stop,
    get waiting() { return waiting && child.exitCode === null && child.signalCode === null; },
    resume() {
      if (!this.waiting) throw new Error("Reader is not waiting");
      waiting = false;
      child.stdin.end("read");
    },
  };
}
