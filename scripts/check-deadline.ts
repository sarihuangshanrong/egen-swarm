import type { Check } from "../src/sandbox.ts";
import type { BrowserCheck } from "./desk-browser.ts";
import { untilAbort } from "./until-abort.ts";

export const checkDeadlineMs = 30_000;
export class CheckDeadlineExceeded extends Error {}

// The signal tells a runner to stop. It cannot force a pending browser
// operation to settle, so the caller must also stop waiting independently.
export async function runBrowserCheck(run: BrowserCheck, scope: Check, signal: AbortSignal) {
  const start = performance.now();
  const observation = await untilAbort(signal, () => run(scope, signal));
  signal.throwIfAborted();
  if (performance.now() - start >= checkDeadlineMs) throw new CheckDeadlineExceeded("Check deadline exceeded");
  return observation;
}
