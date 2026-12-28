import assert from "node:assert/strict";
import test from "node:test";
import type { Page } from "playwright-core";
import { launchChrome } from "../../scripts/chrome.ts";
import { checkBrowser } from "../../scripts/desk-browser.ts";
import { startOwners } from "../../scripts/owners.ts";
import { owner } from "../fixtures/owner-field.ts";
import { outcome, select } from "./fixtures/device-pages.ts";
import { holdApproval } from "./fixtures/held-approval.ts";
import { installedDevice } from "./fixtures/installed-device.ts";

async function bytes(page: Page, member: string, scope: string) {
  return page.evaluate(async ({ member, scope }) => {
    const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle(member);
    try { return (await (await folder.getFileHandle("egen-" + scope + "-answer.json")).getFile()).size; }
    catch (e) {
      if (e instanceof DOMException && e.name === "NotFoundError") return 0;
      throw e;
    }
  }, { member, scope });
}

for (const condition of ["deliver", "withdraw", "expire"] as const) for (const reverse of [false, true]) {
  const limit = condition === "expire" ? 180_000 : 75_000;
  const order = reverse ? "reverse" : "forward";
  test("Interrupted device approval / " + condition + " / " + order, {
    skip: process.platform !== "darwin", timeout: limit,
  }, async t => {
    const start = performance.now();
    const launches: string[] = [], posts: string[] = [], errors: string[] = [];
    const count = (action: string) => posts.filter(v => v === action).length;
    const app = await startOwners(0, (scope, signal) => {
      launches.push(scope);
      return checkBrowser(scope, signal);
    });
    t.after(app.close);
    const browser = await launchChrome();
    t.after(() => browser.close());
    async function open(url: string) {
      const page = await browser.newPage({ locale: "en-US", viewport: { width: reverse ? 320 : 1280, height: 800 } });
      page.setDefaultTimeout(20_000);
      page.on("pageerror", e => errors.push(e.name));
      page.on("request", r => {
        if (new URL(r.url()).origin !== url) errors.push("External request");
        if (r.method() === "POST") posts.push(r.postDataJSON()[0]);
      });
      await page.goto(url);
      return page;
    }
    const host = await open(app.url);
    async function connect(member: "Mira" | "Jules") {
      const device = await installedDevice(member, limit + 5000);
      t.after(device.close);
      const page = await open(device.url);
      await page.click("#" + member);
      await select(page, member, host);
      await page.locator("#folderKey").waitFor({ state: "attached" });
      await select(host, member, page);
      await host.waitForSelector("#unlink" + member);
      return page;
    }
    const member = reverse ? "Mira" : "Jules";
    const first = await connect(reverse ? "Jules" : "Mira");
    const second = await connect(member);
    await host.click("#start");
    await first.click("#join");
    await host.getByText(/joined. Waiting/).waitFor();
    await second.click("#join");
    await second.waitForSelector("#allow");
    const delivery = condition === "deliver";
    const scope = delivery ? "workaround" : "clean";
    if (delivery) {
      await second.click("#allow");
      await second.getByText("Offline launch after online setup", { exact: false }).waitFor();
    }
    const deadline = await holdApproval(second, member, false, scope);
    const cut = performance.now();
    await second.evaluate(async ({ member, pin }) => {
      const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle(member);
      if (pin) {
        const stream = await (await folder.getFileHandle("egen-owner.json")).createWritable();
        await stream.write(JSON.stringify(["egen.owner.v1", member, pin]));
        await stream.close();
      } else await folder.removeEntry("egen-owner.json");
      document.dispatchEvent(new Event("resumeWrite"));
    }, { member, pin: reverse ? owner(member).pin : "" });
    await second.waitForSelector("body[data-aborted=yes] #output", { timeout: 3000 });
    const handoffMs = Math.ceil(performance.now() - cut);
    const sameReply = () => second.evaluate(() => {
      document.dispatchEvent(new Event("compareReply"));
      return document.body.dataset.same === "true";
    });
    assert.ok(await sameReply());
    assert.ok(handoffMs <= 3000);
    assert.equal(await bytes(second, member, scope), 0);
    assert.equal(await bytes(host, member, scope), 0);
    assert.deepEqual(launches, delivery ? ["clean"] : []);
    let restoreMs = 0;
    const signed = await second.inputValue("#output");
    let original = "";
    if (condition !== "withdraw") {
      await host.click("#manualCheck");
      original = await host.inputValue("#request");
      const changed = JSON.parse(original);
      assert.equal(changed[5], deadline);
      changed[5] += 1000;
      const prior = await second.evaluate(async member => {
        const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle(member);
        return JSON.parse(await (await (await folder.getFileHandle("egen-clean.json")).getFile()).text())[4] as string;
      }, member);
      for (const raw of [delivery && !reverse ? prior : prior.slice(0, -1), JSON.stringify(changed)]) {
        await second.fill("#code", raw);
        await second.click("#inspect");
        await second.waitForSelector("#restoreReply");
        await second.click("#language");
        assert.equal(await second.locator("#output,#allow,#deny").count(), 0);
        assert.ok(await second.isVisible("#restoreReply"));
        assert.ok(await second.isVisible("#deadline"));
        assert.ok(await second.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        assert.equal(await second.getAttribute("body", "data-signatures"), "1");
      }
    }
    if (delivery) {
      const restore = performance.now();
      await second.fill("#code", original);
      await second.click("#inspect");
      await second.waitForSelector("#output", { timeout: 3000 });
      restoreMs = Math.ceil(performance.now() - restore);
      assert.ok(restoreMs <= 3000 && await sameReply());
      assert.equal(await second.locator("#allow,#deny,#restoreReply").count(), 0);
      assert.equal(await second.getAttribute("body", "data-signatures"), "1");
      await host.fill("#reply", await second.inputValue("#output"));
      assert.ok(Date.now() < deadline);
      await host.click("#submit");
      await host.click("#accept");
      await host.waitForSelector("#returnOutcome");
    } else if (condition === "withdraw") {
      await first.click("#stop");
      await first.waitForSelector("#verified");
      await host.getByText("Room stopped", { exact: true }).waitFor();
    } else {
      await second.getByText("Check expired", { exact: true }).waitFor({ timeout: 130_000 });
      assert.ok(Date.now() >= deadline);
      await second.fill("#code", original);
      await second.click("#inspect");
      assert.equal(await second.locator("#output,#allow,#deny,#restoreReply").count(), 0);
      await host.fill("#reply", signed);
      await host.click("#submit");
      await host.waitForFunction(() => !document.querySelector("#submit"));
    }
    const report = await outcome(host);
    t.diagnostic(JSON.stringify({ order, condition, handoffMs, restoreMs, launches, wallMs: Math.ceil(performance.now() - start),
      elapsedMs: report.elapsedMs, verified: report.verifiedDeliveries, missing: report.checks.missing,
      phase: report.phase, failure: report.failure, turns: report.decisions.turns, usd: report.inference.usd }));
    assert.deepEqual(errors, []);
    assert.equal(report.origin, "scripted");
    assert.equal(report.inference.pricing, "device-fixture");
    assert.equal(report.inference.usd, 0);
    assert.equal(report.verifiedDeliveries, Number(delivery));
    assert.equal(report.checks.missing, delivery ? 0 : 2);
    assert.equal(report.decisions.turns, delivery ? 4 : 3);
    assert.equal(count("choose"), report.decisions.turns);
    assert.equal(count("reply"), delivery ? 4 : condition === "expire" ? 3 : 2);
    assert.equal(count("accept"), Number(delivery));
    assert.equal(count("withdraw"), Number(condition === "withdraw"));
    assert.deepEqual(launches, delivery ? ["clean", "workaround"] : []);
    assert.equal(report.phase, delivery ? "accepted" : condition === "withdraw" ? "stopped" : "failed");
    if (condition === "expire") assert.equal(report.failure, "check-expired");
  });
}
