import assert from "node:assert/strict";
import test from "node:test";
import { launchChrome } from "../../scripts/chrome.ts";
import { testBrowser } from "./fixtures/test-browser.ts";
import { startDesk } from "../../scripts/desk.ts";

test("Desk checks a real empty and configured browser cache before requester review",
  { timeout: 60_000 }, async t => {
    const { checkBrowser } = await import("../../scripts/desk-browser.ts");
    let resume!: () => void;
    const desk = await startDesk(0, false, undefined, {
      native: { async choose(_, input, _signal, count) { count(); return { turn: input.turn, choice: "offer" }; } },
      async check(scope, signal) {
        await new Promise<void>(resolve => { resume = resolve; });
        return checkBrowser(scope, signal);
      },
    });
    const browser = await launchChrome();
    t.after(async () => { desk.close(); resume?.(); await browser.close(); });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: "zh-CN" });
    page.setDefaultTimeout(15_000);
    await page.goto(desk.url);
    await page.click("#connect");
    await page.click("#native");
    for (const ref of ["run/42", "run/43"]) {
      if (ref === "run/43") await page.getByRole("button", { name: "发出请求" }).click();
      await page.click(".review");
      await page.locator(".allow").waitFor();
      assert.match(await page.innerText("#checks"), /两分钟内有效。检查启动后最多等待 30 秒/);
      assert.equal(await page.locator("#draft .accept").count(), 0);
      const approval = await page.innerText("#checks .check .row strong");
      const [task, member] = approval.split(" · ");
      assert.ok(task && member);
      await page.click(".allow");
      const checking = page.locator("#work .slot").filter({ hasText: "检查中" });
      await checking.waitFor();
      assert.equal(await checking.locator("span").innerText(), member + " · " + task);
      assert.match(await page.innerText("#checks"), /正在等 Chrome 返回结果。.*30 秒/);
      assert.deepEqual(await page.locator(".verified code").allTextContents(), ref === "run/42" ? [] : ["run/42"]);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      resume();
      const receipt = page.locator(".verified").filter({ hasText: ref });
      await receipt.locator("code").waitFor();
      assert.ok((await receipt.locator("span").innerText()).startsWith(member + " · "));
    }
    await page.locator(".accept").waitFor();
    assert.match(await page.innerText("#draft"), /After the initial online setup/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.click(".accept");
    await page.locator("#draft").filter({ hasText: "已在本机验收" }).waitFor();
    await page.reload();
    await page.locator("#draft").filter({ hasText: "未发布" }).waitFor();
    assert.equal(await page.locator("#draft .accept").count(), 0);
  });

for (const width of [1280, 320]) {
  test("Follow an agent in the isolated public replay / " + width, { timeout: 30_000 }, async t => {
    const begin = performance.now();
    let calls = 0;
    const desk = await startDesk(0, true, undefined, { native: { async choose() { calls++; } } });
    t.after(() => desk.close());
    const browser = await testBrowser(t);
    const phone = width === 320;
    const page = await browser.newPage({ viewport: { width, height: phone ? 680 : 844 },
      reducedMotion: phone ? "reduce" : "no-preference", locale: phone ? "zh-CN" : "en-US" });
    page.setDefaultTimeout(5000);
    const errors: string[] = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("request", r => {
      if (new URL(r.url()).origin !== desk.url) errors.push("offsite");
      if (r.method() === "POST" && r.postDataJSON().action !== "state") errors.push("mutation");
    });
    await page.goto(desk.url);
    const opened = page.waitForEvent("popup");
    await page.locator("#recordedRoom").press("Enter");
    const recording = await opened;
    await recording.waitForSelector("#story .decision", { timeout: 5000 });
    assert.match(await recording.innerText("h1"), phone ? /离线/ : /offline/);
    assert.equal(await recording.evaluate(() => window.opener === null), true);
    await recording.close();
    await page.locator("#watch").press("Enter");
    const stage = page.locator("#theater");
    const step = page.locator("#storyStep");
    const fits = async () => assert.ok(await stage.evaluate(d => d.scrollWidth <= d.clientWidth
      && d.getBoundingClientRect().right <= innerWidth && document.documentElement.scrollWidth <= innerWidth));
    await fits();
    assert.match(await stage.innerText(), /LOCAL SIMULATION|本机模拟/);
    assert.equal(await page.locator("#cast button").count(), 5);
    assert.equal(await page.innerText("#speaker"), "Ada");
    if (!phone) {
      await page.waitForFunction(() => document.getElementById("speaker")?.textContent === "Kai");
      await page.click("#playStory");
    } else assert.equal(await page.getAttribute("#playStory", "aria-label"), "播放回放");
    await step.press("Home");
    for (let i = 0; i < 6; i++) await step.press("ArrowRight");
    assert.equal(await page.innerText("#cast .speaking"), "Mira");
    assert.match(await page.innerText("#verdict"), /Challenged|初稿被质疑/);
    const quote = page.locator("#priorAction");
    const link = page.locator("#exchange");
    assert.ok(await link.isVisible());
    assert.match(await quote.textContent() ?? "", /Kai.*v1/);
    await fits();
    const inspect = (name: string) => page.locator("#cast button").filter({ hasText: name }).press("Enter");
    await inspect("Kai");
    assert.match(await page.innerText("#line"), /^v1/);
    assert.ok(await quote.isHidden() && await link.isHidden());
    await inspect("Ren");
    assert.ok(await quote.isHidden() && await link.isHidden());
    assert.match(await page.innerText("#line"), /No public action|暂无公开动作/);
    assert.equal(await page.locator("#cast .speaking").count(), 0);
    await step.press("End");
    assert.match(await page.innerText("#verdict"), /Accepted|已接受/);
    await page.click("#backBeat");
    assert.match(await page.innerText("#line"), /^v2/);
    assert.match(await quote.textContent() ?? "", /Mira.*(connection|联网)/);
    assert.ok(await link.isVisible());
    await inspect("Mira");
    assert.match(await quote.textContent() ?? "", /Kai.*v1/);
    assert.doesNotMatch(await quote.textContent() ?? "", /v2/);
    await step.press("Home");
    for (let i = 0; i < 3; i++) await page.click("#nextBeat");
    assert.doesNotMatch(await stage.innerText(), /v2|Challenged|初稿被质疑/);
    await inspect("Jules");
    assert.match(await page.innerText("#line"), /No public action|暂无公开动作/);
    await step.press("End");
    await page.click("#alternate");
    assert.equal(await page.innerText("#elapsed"), "1 / 9");
    assert.ok(await quote.isHidden() && await link.isHidden());
    for (let i = 0; i < 3; i++) await step.press("ArrowRight");
    assert.match(await quote.textContent() ?? "", /Kai.*@Mira/);
    assert.ok(await link.isVisible());
    await fits();
    await step.press("End");
    assert.ok(await quote.isHidden() && await link.isHidden());
    assert.equal(await page.innerText("#speaker"), "Sol");
    assert.match(await page.innerText("#verdict"), /Unresolved|回执待核实/);
    assert.doesNotMatch(await stage.innerText(), /Accepted|已接受|v2/);
    await fits();
    await page.keyboard.press("Escape");
    assert.ok(await page.isVisible("#watch:focus"));
    await page.click("#missing");
    assert.equal(await page.innerText("#elapsed"), "1 / 9");
    await page.click("#exitStory");
    await page.click("#challenge");
    assert.equal(await page.innerText("#elapsed"), "7 / 12");
    assert.match(await page.getAttribute("#playStory", "aria-label") ?? "", /Play|播放/);
    await quote.press("Enter");
    assert.equal(await page.innerText("#elapsed"), "4 / 12");
    assert.equal(await page.innerText("#cast .speaking"), "Kai");
    assert.ok(await step.evaluate(s => s === document.activeElement));
    assert.ok(await quote.isHidden() && await link.isHidden());
    assert.doesNotMatch(await stage.innerText(), /v2|Challenged|初稿被质疑/);
    await page.click("#theater .close");
    assert.equal(await page.innerText("#count"), "0");
    assert.deepEqual(await page.locator("#recent strong").allTextContents(), ["Ada"]);
    await page.click("#connect");
    assert.ok(await page.isVisible("#joinPanel"));
    assert.equal(calls, 0);
    assert.deepEqual(errors, []);
    t.diagnostic(JSON.stringify({ width, ms: Math.ceil(performance.now() - begin), calls }));
  });
}

for (const width of [1280, 320]) {
  test("Public retest replay / " + width + "px", { timeout: 30_000 }, async t => {
    let calls = 0;
    const desk = await startDesk(0, true, undefined, { native: { async choose() { calls++; } } });
    t.after(() => desk.close());
    const browser = await testBrowser(t);
    const zh = width === 320;
    const context = await browser.newContext({ viewport: { width, height: 800 },
      locale: zh ? "zh-CN" : "en-US", reducedMotion: zh ? "reduce" : "no-preference" });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors: string[] = [];
    page.context().on("weberror", e => errors.push(e.error().message));
    await page.goto(desk.url);
    const opened = page.waitForEvent("popup");
    await page.locator("#checkClaims").press("Enter");
    const replay = await opened;
    replay.setDefaultTimeout(5000);
    const rooms = replay.locator("[data-claim-room]");
    await rooms.first().waitFor();
    assert.equal(await rooms.count(), 4);
    assert.equal(await replay.evaluate(() => window.opener === null), true);
    assert.match(await replay.innerText("h1"), zh ? /复测停在/ : /retest stop/);
    await page.close();
    replay.on("request", () => errors.push("network request"));
    await replay.context().setOffline(true);
    const moments = replay.locator(".claimMoments button");
    const claim = replay.locator('[data-step="claim"]');
    const status = replay.locator(".claimStatus");
    const fits = () => replay.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert.ok(await fits());
    assert.equal(await replay.locator('[data-unclaimed="workaround"]').count(), 1);
    assert.equal(await claim.count(), 0);
    await rooms.nth(1).press("Enter");
    assert.equal(await claim.getAttribute("data-member"), "Mira");
    assert.match(await status.innerText(), zh ? /无需继续等/ : /no approval to wait/);
    await moments.first().press("Space");
    assert.match(await status.innerText(), zh ? /当时在等.*签名回复/ : /was awaiting a signed reply/);
    assert.ok(await fits());
    await replay.click("#language");
    assert.match(await status.innerText(), zh ? /was awaiting a signed reply/ : /当时在等.*签名回复/);
    assert.equal(await moments.first().getAttribute("aria-pressed"), "true");
    await moments.last().click();
    assert.match(await status.innerText(), zh ? /no approval to wait/ : /无需继续等/);
    await moments.first().click();
    await rooms.nth(2).click();
    assert.equal(await moments.first().isVisible(), false);
    assert.equal(await claim.getAttribute("data-member"), "Jules");
    assert.match(await replay.innerText(".claimProof"), /Mira.*Jules.*run\/42/);
    assert.equal(await replay.locator('[data-step="challenge"]').getAttribute("data-member"), "Mira");
    assert.ok(await fits());
    await rooms.last().click();
    assert.equal(await claim.count(), 0);
    assert.equal(await replay.locator('[data-step="workaround"]').getAttribute("data-member"), "Mira");
    assert.match(await status.innerText(), zh ? /original receipt/ : /原回执/);
    assert.ok(await fits());
    await replay.click("#writing");
    await replay.click("#claims");
    assert.equal(await rooms.first().getAttribute("aria-pressed"), "true");
    await replay.click("#clear");
    assert.equal(await rooms.count(), 0);
    assert.equal(calls, 0);
    assert.deepEqual(errors, []);
  });
}
