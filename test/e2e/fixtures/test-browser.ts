import type { TestContext } from "node:test";
import { launchChrome } from "../../../scripts/chrome.ts";

// A test may finish running its after hooks while Chrome is still starting.
// In that case registration is too late and the child keeps the worker alive.
export async function trackBrowser<T extends { close(): Promise<void> }>(
  t: Pick<TestContext, "signal" | "after">, opening: Promise<T>,
) {
  const browser = await opening;
  if (t.signal.aborted) {
    await browser.close();
    t.signal.throwIfAborted();
  }
  t.after(() => browser.close());
  return browser;
}

export function testBrowser(t: TestContext, timeout?: number) {
  t.signal.throwIfAborted();
  return trackBrowser(t, launchChrome(timeout));
}
