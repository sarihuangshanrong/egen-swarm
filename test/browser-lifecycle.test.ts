import test from "node:test";
import assert from "node:assert/strict";
import { trackBrowser } from "./e2e/fixtures/test-browser.ts";

test("A late browser closes once without handing a cancelled test a page", async t => {
  const controller = new AbortController();
  let closed = 0;
  const browser = { async close() { closed++; } };
  const late = trackBrowser({
    signal: controller.signal,
    after() { assert.fail("Cleanup already ran"); },
  }, Promise.resolve(browser));
  const reason = new Error("Cancelled during launch");
  controller.abort(reason);
  await assert.rejects(late, reason);
  assert.equal(closed, 1);
  await assert.rejects(trackBrowser(t, Promise.reject(new Error("Launch failed"))), /Launch failed/);
  assert.equal(closed, 1);
});

test("An active test keeps the browser until teardown", async t => {
  let closed = 0;
  const browser = { async close() { closed++; } };
  await t.test("use the browser", async child => {
    assert.equal(await trackBrowser(child, Promise.resolve(browser)), browser);
    assert.equal(closed, 0);
  });
  assert.equal(closed, 1);
});
