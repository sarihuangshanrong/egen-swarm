import assert from "node:assert/strict";
import test from "node:test";
import { launchChrome } from "../../scripts/chrome.ts";
import { startDesk } from "../../scripts/desk.ts";
import { startRehearsal } from "../../scripts/rehearsal.ts";

test("Star maps open only their own local rehearsal pages", {
  skip: process.platform !== "darwin", timeout: 40_000,
}, async t => {
  const first = await startRehearsal();
  t.after(first.close);
  const second = await startRehearsal();
  t.after(second.close);
  const origins = [first, second].flatMap(app => [app.url, ...Object.values(app.links)]);
  assert.equal(new Set(origins).size, 8);
  await assert.rejects(startDesk(0, false, undefined, {}, { ...first.links, Mira: "https://example.invalid" }));
  const browser = await launchChrome();
  t.after(() => browser.close());
  for (const [app, width, lang] of [[first, 1280, "en"], [second, 320, "zh"]] as const) {
    const start = performance.now();
    const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: "reduce" });
    const allowed = [app.url, ...Object.values(app.links)];
    const unexpected: string[] = [], reads: string[] = [];
    context.on("request", r => {
      if (!allowed.includes(new URL(r.url()).origin)) unexpected.push("other origin");
      if (r.method() === "POST") {
        const action = r.postDataJSON();
        if (action.action !== "state") reads.push(action[0]);
      }
    });
    const desk = await context.newPage();
    desk.setDefaultTimeout(4000);
    await desk.goto(app.url + "/#" + lang);
    for (const member of ["Mira", "Jules"]) {
      await desk.locator("#discover .beacon", { hasText: member }).press("Enter");
      assert.ok(await desk.locator("#ownerLinks a", { hasText: member }).evaluate(a => document.activeElement === a));
      await desk.keyboard.press("Escape");
    }
    await desk.click("#pairSetup");
    assert.ok(await desk.isVisible("#rehearsal"));
    await desk.keyboard.press("Escape");
    await desk.click("#owners");
    assert.match(await desk.innerText("#rehearsal"), lang === "zh" ? /脚本决策/ : /Scripted choices/);
    assert.ok(await desk.isHidden("#dualSetup"));
    assert.ok(await desk.locator("#dual").evaluate(el => el.scrollWidth <= el.clientWidth));
    assert.equal(await desk.locator("#dual a").count(), 3);
    for (const member of ["Mira", "Jules", "requester"] as const) {
      const link = member === "requester" ? desk.locator("#dualLink") : desk.locator("#ownerLinks a", { hasText: member });
      const target = app.links[member] + "/#" + lang;
      assert.equal(await link.getAttribute("href"), target);
      const opened = context.waitForEvent("page", { timeout: 4000 });
      await link.click();
      const page = await opened;
      page.setDefaultTimeout(4000);
      await page.waitForURL(target);
      if (member === "requester") {
        assert.match(await page.innerText("#connectHeading"), /v2/);
        assert.ok(await page.isHidden("#useMira"));
      } else {
        await page.locator("#clientStatus:not([data-state=checking])").waitFor();
        assert.equal(await page.innerText("#title"), member);
        assert.match(await page.innerText("#deviceLabel"), lang === "zh" ? /脚本演练/ : /scripted rehearsal/);
        assert.ok(await page.isHidden("#pin"));
      }
      assert.ok(await page.evaluate(() => !window.opener && document.documentElement.scrollWidth <= innerWidth));
      await page.close();
    }
    assert.deepEqual(unexpected, []);
    assert.deepEqual(reads, ["installation", "installation"]);
    await context.close();
    const ms = Math.ceil(performance.now() - start);
    t.diagnostic(JSON.stringify({ width, lang, ms, links: 3 }));
    assert.ok(ms < 15_000);
    await app.close();
    for (const origin of allowed) await assert.rejects(fetch(origin, { signal: AbortSignal.timeout(1000) }));
  }
  const normal = await startDesk(0, false);
  t.after(normal.close);
  const desk = await browser.newPage();
  await desk.goto(normal.url + "/#en");
  await desk.click("#owners");
  assert.ok(await desk.isHidden("#rehearsal"));
  assert.equal(await desk.getAttribute("#dualLink", "href"), "http://127.0.0.1:4318/#en");
});
