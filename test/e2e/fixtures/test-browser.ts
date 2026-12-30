import { after, type TestContext } from "node:test";
import type { Browser } from "playwright-core";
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

// Reuse the process displaying scripted owner, desk or replay controls.
// Each page or context remains isolated. Checks for the offline claim
// and installed-client runs launch separately.
let controls: ReturnType<typeof launchChrome> | undefined;
after(async () => {
  if (controls) await (await controls).close();
});

export async function scriptedBrowser(t: TestContext): Promise<Pick<Browser, "newPage" | "newContext">> {
  if (process.env.EGEN_TEST_INSTALLED_DEVICES === "1") return testBrowser(t);
  t.signal.throwIfAborted();
  const browser = await (controls ??= launchChrome());
  t.signal.throwIfAborted();
  return {
    newPage(options) {
      t.signal.throwIfAborted();
      // Browser.newPage owns a new context and closes it with the page.
      return trackBrowser(t, browser.newPage(options));
    },
    newContext(options) {
      t.signal.throwIfAborted();
      return trackBrowser(t, browser.newContext(options));
    },
  };
}
