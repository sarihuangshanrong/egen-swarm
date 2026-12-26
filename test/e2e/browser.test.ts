import assert from "node:assert/strict";
import { resolve } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const url = pathToFileURL(resolve(import.meta.dirname, "../../.local/replay.html")).href;
const results = {
  single: "Accepted v2", open: "Accepted v2", reminders: "Accepted v2",
  cancelled: "Accepted v1", completed: "Accepted v1", unknown: "Blocked",
};

for (const [width, height] of [[1280, 900], [390, 844]] as const) {
  test(`Public replay / ${width}px / navigation, evidence and privacy`, async t => {
    const chrome = await chromium.launch(process.env.EGEN_CHROME_PATH
      ? { executablePath: process.env.EGEN_CHROME_PATH } : { channel: "chrome" });
    t.after(() => chrome.close());
    const page = await chrome.newPage({ viewport: { width, height }, offline: true });
    page.setDefaultTimeout(5_000);
    const failures: string[] = [];
    page.on("pageerror", error => failures.push(error.message));
    page.on("request", req => { if (req.url() !== url && !req.url().startsWith("data:")) failures.push(req.url()); });
    page.on("console", message => { if (message.type() === "error") failures.push(message.text()); });
    await page.goto(url);
    const text = (selector: string) => page.locator(selector).innerText();
    const click = (selector: string) => page.locator(selector).click();
    const step = page.locator("#step");
    const proof = () => page.locator("#sources code").allTextContents();
    assert.ok(await page.locator(".brand img").evaluate(node => (node as HTMLImageElement).naturalWidth > 0));
    const data: Record<string, object[]> = JSON.parse((await page.locator("#traces").textContent())!);
    assert.equal(Object.keys(data).length, 12);
    assert.doesNotMatch(JSON.stringify(data), /memory|owner|approval|grant|token|private|piCalls|leaseId/i);
    for (const item of Object.values(data).flat()) {
      assert.ok(Object.keys(item).every(k => ["id", "actor", "message", "scope", "type", "sources", "automatic"].includes(k)));
    }

    assert.equal(await text("#outcome"), "Accepted v2");
    await step.press("Home");
    assert.equal(await text("#counter"), "1 / 12");
    assert.equal(await page.isDisabled("#back"), true);
    assert.equal(await text("#outcome"), "In progress");
    assert.deepEqual(await proof(), ["run/41"]);
    assert.doesNotMatch(await text("main"), /After the initial online setup|run\/43|Accepted v2/);
    await click("#next");
    assert.match(await text("#events"), /Kai/);
    await click("#reverse");
    assert.match(await text("#events"), /Sol/);
    assert.doesNotMatch(await text("#events"), /Kai/);
    await step.fill("7");
    assert.equal(await text("#outcome"), "Challenged");
    assert.deepEqual(await proof(), ["run/41", "run/42"]);
    await click("#back");
    assert.equal(await text("#outcome"), "Draft v1");
    await click("#end");
    await click("#play");
    await page.waitForFunction(() => document.querySelectorAll("#events li").length >= 2);
    await page.getByRole("button", { name: "Pause replay" }).click();
    assert.equal(await page.getByRole("button", { name: "Play replay" }).count(), 1);
    assert.notEqual(await step.inputValue(), "12");

    for (const [name, outcome] of Object.entries(results)) {
      await click(`[data-case="${name}"]`);
      assert.equal(await step.inputValue(), "1");
      assert.deepEqual(await proof(), ["run/41"]);
      assert.equal(await page.locator("nav [aria-pressed=true]").count(), 1);
      if (name === "completed" || name === "cancelled") {
        await step.fill("9");
        assert.equal(await text("#outcome"), "Blocked");
        await click("#next");
        assert.equal(await text("#outcome"), "In progress");
        assert.equal((await proof()).length, name === "completed" ? 2 : 1);
      }
      await click("#end");
      for (let order = 0; order < 2; order++) {
        assert.equal(await text("#outcome"), outcome);
        assert.equal(await page.isDisabled("#next"), true);
        assert.deepEqual(await proof(), name === "unknown" ? ["run/41"] : ["run/41", "run/42", "run/43"]);
        assert.equal(await page.locator("#events small").count(), name === "reminders" ? 1 : 0);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
        assert.equal(await page.locator("#events").evaluate(element =>
          Math.abs(element.scrollTop + element.clientHeight - element.scrollHeight) <= 1), true);
        await click("#reverse");
      }
    }
    assert.deepEqual(failures, []);
  });
}
