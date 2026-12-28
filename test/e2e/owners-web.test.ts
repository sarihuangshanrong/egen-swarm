import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, type Page } from "playwright-core";
import { startOwners } from "../../scripts/owners.ts";
import { checkBrowser } from "../../scripts/desk-browser.ts";

test("Two browser signers control an isolated release task", { timeout: 90_000, skip: process.platform !== "darwin" }, async t => {
  const calls: string[] = [], errors: string[] = [];
  const app = await startOwners(0, (scope, signal) => {
    calls.push(scope);
    return checkBrowser(scope, signal);
  });
  const remote = await startOwners(0);
  t.after(async () => { await app.close(); await remote.close(); });
  const browser = await chromium.launch(process.env.EGEN_CHROME_PATH
    ? { executablePath: process.env.EGEN_CHROME_PATH } : { channel: "chrome" });
  t.after(() => browser.close());
  const host = await browser.newPage({ locale: "en-US" });
  const a = await browser.newPage({ locale: "en-US" });
  const b = await browser.newPage({ locale: "zh-CN", viewport: { width: 390, height: 844 } });
  let offline = false;
  for (const page of [host, a, b]) {
    page.setDefaultTimeout(9000);
    page.on("pageerror", err => errors.push(err.message));
    page.on("request", req => {
      const url = new URL(req.url());
      if ((page === b && offline ? url.protocol !== "file:" : url.origin !== (page === b ? remote.url : app.url))
        || (page !== host && req.method() !== "GET")) errors.push("Unexpected egress");
    });
  }
  const submit = async (reply: string, bad = false) => {
    await host.fill("#reply", reply);
    await host.click("#submit");
    if (bad) await host.locator("#error").waitFor();
  };
  const review = async (page: Page, input: string) => {
    await page.fill("#code", input);
    await page.click("#inspect");
  };
  await host.goto(app.url);
  const download = host.waitForEvent("download");
  await host.click("#download");
  const folder = mkdtempSync(join(tmpdir(), "egen-owner-web-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const asset = await download;
  assert.equal(asset.suggestedFilename(), "egen-owner.html");
  const path = join(folder, asset.suggestedFilename());
  await asset.saveAs(path);
  const file = pathToFileURL(path).href;
  for (const outcome of ["allow", "portable", "reverse", "deny", "revoke"] as const) {
    offline = outcome !== "allow";
    await b.context().setOffline(offline);
    const start = performance.now();
    calls.length = 0;
    await Promise.all([host.goto(app.url), a.goto(app.url + "/sign"), b.goto(offline ? file : remote.url + "/sign")]);
    await a.click("#Mira");
    await b.click("#Jules");
    const pa = await a.inputValue("#pin"), pb = await b.inputValue("#pin");
    assert.notEqual(pa, pb);
    await host.fill("#a", pa);
    await host.fill("#b", pa);
    await host.click("#start");
    await host.locator("#error").waitFor();
    await host.fill("#b", pb);
    await host.click("#start");
    const invite = await host.inputValue("#inviteMira");
    await review(b, invite);
    await b.locator("#error").waitFor();
    const changed = JSON.parse(invite);
    changed[2] = changed[2].replace('"modelCalls":0', '"modelCalls":1');
    await review(a, JSON.stringify(changed));
    await a.locator("#error").waitFor();
    const order: [Page, string][] = [[a, "Mira"], [b, "Jules"]];
    if (outcome === "reverse") order.reverse();
    for (const [page, name] of order) {
      const selector = "#invite" + name;
      await review(page, await host.inputValue(selector));
      await page.click("#join");
      const signed = await page.inputValue("#output");
      const wrong = JSON.parse(signed);
      wrong[0] = name === "Mira" ? "Jules" : "Mira";
      await submit(JSON.stringify(wrong), true);
      await submit(signed);
      await host.locator(selector).waitFor({ state: "detached" });
      await submit(signed, true);
    }
    const holder = order[1]![0];
    const request = await host.inputValue("#request");
    assert.equal(JSON.parse(request)[3], "clean");
    await review(order[0]![0], request);
    await order[0]![0].locator("#error").waitFor();
    assert.equal(await host.locator("#accept").count(), 0);
    await review(holder, request);
    await holder.locator("#allow").waitFor();
    assert.ok(await holder.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (outcome === "revoke" || outcome === "deny") {
      await holder.click(outcome === "revoke" ? "#stop" : "#deny");
      await submit(await holder.inputValue("#output"));
      await host.getByText("Room stopped").waitFor();
      assert.deepEqual(calls, []);
    } else {
      await holder.click("#allow");
      const first = await holder.inputValue("#output");
      await submit(first.replace("allow-once", "deny"), true);
      assert.deepEqual(calls, []);
      await submit(first);
      await host.waitForFunction(() => (document.querySelector<HTMLTextAreaElement>("#request")?.value ?? "").includes("workaround"));
      await submit(first, true);
      assert.deepEqual(calls, ["clean"]);
      await review(holder, await host.inputValue("#request"));
      await holder.click("#allow");
      await submit(await holder.inputValue("#output"));
      await host.locator("#accept").waitFor();
      assert.equal(await host.innerText("#sources"), "run/42 · run/43");
      assert.match(await host.innerText("#details"), /First use needs a connection/);
      assert.doesNotMatch(await host.innerText("#details"), /Owner-|[a-f0-9]{64}|ticket|approval/);
      await host.click("#accept");
      await host.getByText("Draft accepted locally").waitFor();
      assert.deepEqual(calls, ["clean", "workaround"]);
    }
    assert.deepEqual(errors, []);
    await host.click("#close");
    await host.locator("#start").waitFor();
    t.diagnostic(JSON.stringify({ outcome, checks: calls, wallMs: Math.ceil(performance.now() - start) }));
  }
});
