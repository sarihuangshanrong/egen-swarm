import { spawn } from "node:child_process";
import { assess } from "../adapters/openclaw/index.ts";
import type { ReviewObservation } from "../src/review-observer.ts";
import type { DurableRoom } from "../src/durable-room.ts";
import { observerSession, type CleanObservation } from "../src/observer.ts";
import type { openClawProfile } from "./openclaw-profile.ts";

// One private pipe and at most one outstanding request. Termination is part of the trial.
function launchObserver<T extends CleanObservation | ReviewObservation>(profile: ReturnType<typeof openClawProfile>) {
  const child = spawn(profile.command, profile.args, profile.options);
  const prefix = "EGEN_RESULT ";
  let pending: { input: T; resolve: (value: unknown) => void; reject: (error: Error) => void } | undefined;
  let closing = false;
  let failed = false;
  let output = "";
  let timer: ReturnType<typeof setTimeout> | undefined;

  function fail() {
    if (failed) return;
    failed = true;
    child.stdin.destroy();
    pending?.reject(new Error("Observer protocol failure"));
    pending = undefined;
    if (!child.killed && child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
  }

  let launchError: string | undefined;
  child.on("error", (error: NodeJS.ErrnoException) => {
    if (!child.pid) launchError = error.code;
    fail();
  });
  child.once("exit", code => {
    if (!closing || code !== 0) fail();
  });
  child.stdin.on("error", fail);
  child.stderr.resume();
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk: string) => {
    // A buffered line can arrive after the host signalled termination, before close.
    if (failed || child.killed) return fail();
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

  function exchange(input: T) {
    return new Promise<unknown>((resolve, reject) => {
      if (pending || closing || failed) return reject(new Error("Observer unavailable"));
      pending = { input, resolve, reject };
      child.stdin.write(JSON.stringify(input) + "\n");
    });
  }
  function interruptPending() {
    if (!pending || closing || failed) throw new Error("No pending observation");
    return child.kill("SIGKILL");
  }
  return { exchange, close, exited, abort: fail, interruptPending, signal: () => child.signalCode,
    started: !!child.pid, launchError: () => launchError };
}

// Restart is an explicit host decision. The previous grant cannot silently follow a revision.
export function openObserver(port: ReturnType<DurableRoom["member"]>, profile: ReturnType<typeof openClawProfile>,
  idleMs = 30_000) {
  port.read();
  const pipe = launchObserver<CleanObservation>(profile);
  try {
    const session = observerSession(port, pipe, 30_000, idleMs);
    return { session, exited: pipe.exited, interruptPending: pipe.interruptPending, signal: pipe.signal };
  } catch (error) {
    pipe.close();
    throw error;
  }
}

// One process per synthetic review. Copy only public fields. Never give
// the extension a session, eligibility flag, result or member identity.
export function launchReviewObserver(profile: ReturnType<typeof openClawProfile>, input: ReviewObservation, signal: AbortSignal) {
  signal.throwIfAborted();
  const frame: ReviewObservation = { type: input.type, turn: input.turn, phase: input.phase };
  assess(frame);
  const process = launchObserver<ReviewObservation>(profile);
  signal.addEventListener("abort", process.abort, { once: true });
  void process.exited.then(() => signal.removeEventListener("abort", process.abort));
  const reply = process.exchange(frame);
  return { reply, close: process.close, exited: process.exited, started: process.started,
    interruptPending: process.interruptPending, signal: process.signal, launchError: process.launchError };
}
