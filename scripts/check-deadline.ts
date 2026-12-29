import type { Check } from "../src/sandbox.ts";
import type { BrowserCheck, BrowserResult } from "./desk-browser.ts";

export const checkDeadlineMs = 30_000;
export class CheckDeadlineExceeded extends Error {}

// The signal tells a runner to stop. It cannot force a pending browser
// operation to settle, so the caller must also stop waiting independently.
export async function runBrowserCheck(run: BrowserCheck, scope: Check, signal: AbortSignal) {
  signal.throwIfAborted();
  const start = performance.now();
  let cancel: () => void;
  const result = new Promise<BrowserResult>((resolve, reject) => {
    cancel = () => reject(signal.reason);
    signal.addEventListener("abort", cancel, { once: true });
    // Observe both outcomes even after cancellation. Late replies carry
    // no authority to change the room or start another operation.
    run(scope, signal).then(resolve, reject);
  });
  try {
    const observation = await result;
    signal.throwIfAborted();
    if (performance.now() - start >= checkDeadlineMs) throw new CheckDeadlineExceeded("Check deadline exceeded");
    return observation;
  } finally {
    signal.removeEventListener("abort", cancel!);
  }
}
