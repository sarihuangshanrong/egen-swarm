import { spawn } from "node:child_process";
import { assess } from "../adapters/openclaw/index.ts";
import type { CleanObservation } from "../src/observer.ts";
import type { openClawProfile } from "./openclaw-profile.ts";

// One private pipe and at most one outstanding request. Termination is part of the trial.
export function launchObserver(profile: ReturnType<typeof openClawProfile>) {
  const child = spawn(profile.command, profile.args, profile.options);
  const prefix = "EGEN_RESULT ";
  let pending: { input: CleanObservation; resolve: (value: unknown) => void; reject: (error: Error) => void } | undefined;
  let closing = false;
  let failed = false;
  let output = "";
  let timer: ReturnType<typeof setTimeout> | undefined;

  function fail() {
    failed = true;
    pending?.reject(new Error("Observer protocol failure"));
    pending = undefined;
    if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
  }

  child.on("error", fail);
  child.stdin.on("error", fail);
  child.stderr.resume();
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk: string) => {
    output += chunk;
    if (output.length > 65536) return fail();
    const lines = output.split("\n");
    output = lines.pop()!;
    for (const line of lines) {
      if (!line.startsWith(prefix)) continue;
      if (!pending) return fail();
      try {
        const value = JSON.parse(line.slice(prefix.length));
        const baseline = assess(pending.input);
        if (value.turn !== baseline.turn || value.attention !== baseline.attention || Object.keys(value).length !== 2) {
          return fail();
        }
        pending.resolve(value);
        pending = undefined;
      } catch { return fail(); }
    }
  });

  const exited = new Promise<boolean>(resolve => child.once("close", code => {
    clearTimeout(timer);
    if (pending || !closing || code !== 0) fail();
    resolve(!failed);
  }));

  function close() {
    if (closing || failed) return;
    closing = true;
    child.stdin.end();
    timer = setTimeout(fail, 5000);
  }

  function exchange(input: CleanObservation) {
    return new Promise<unknown>((resolve, reject) => {
      if (pending || closing || failed) return reject(new Error("Observer unavailable"));
      pending = { input, resolve, reject };
      child.stdin.write(JSON.stringify(input) + "\n");
    });
  }
  return { exchange, close, exited };
}
