import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, type Page } from "playwright-core";
import { deskUsage } from "../../scripts/desk-usage.ts";
import { zcodeModel } from "../../src/magpie.ts";
import { startOwners } from "../../scripts/owners.ts";
import { checkBrowser } from "../../scripts/desk-browser.ts";

test("Two browser signers control an isolated release task", { timeout: 90_000, skip: process.platform !== "darwin" }, async t => {
  const calls: string[] = [], errors: string[] = [];
  let confirmations = 0;
  const choices: string[] = [];
  let posts = 0;
  const app = await startOwners(0, (scope, signal) => {
    calls.push(scope);
    return checkBrowser(scope, signal);
  }, {
    async confirm(prompt) {
      assert.match(prompt, /Mira \/ openclaw, Jules \/ hermes/);
      return ++confirmations >= 2;
    },
    engine() {
      const usage = deskUsage(async () => "response_id,requested_model,provider,served_model,swapped,status,cost_usd\n"
        + choices.map(id => id + ",zcode/GLM-5.3-Flash,zcode,GLM-5.3-Flash,false,200,0.001").join("\n"));
      return { remoteModel: zcodeModel, usage, async choose(runtime, input, _signal, count) {
        count();
        choices.push(runtime + "-" + input.scope);
        usage.begin()(choices.at(-1)!);
        return { turn: input.turn, choice: confirmations >= 3 && input.scope === "clean" && runtime === "hermes" ? "wait" : "offer" };
      } };
    },
  });
  const remote = await startOwners(0);
  t.after(async () => { await app.close(); await remote.close(); });
  const began = performance.now();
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
      if (page === host && req.method() === "POST") posts++;
      if ((page === b && offline ? url.protocol !== "file:" : url.origin !== (page === b ? remote.url : app.url))
        || (page !== host && req.method() !== "GET")) errors.push("Unexpected egress");
    });
  }
  // Deliver the action normally, then drop exactly one successful response.
  const loseResponse = () => host.evaluate(() => {
    const fetch = window.fetch;
    window.fetch = async (...args) => {
      window.fetch = fetch;
      const response = await fetch(...args);
      if (!response.ok) return response;
      await response.arrayBuffer();
      throw new TypeError("Lost response");
    };
  });
  const recover = async () => {
    await host.locator("#recover").waitFor();
    assert.equal(await host.locator("#clarify,#submit,#accept").count(), 0);
    const before = [posts, choices.length, calls.length], started = performance.now();
    const read = host.waitForRequest(req => req.method() === "POST");
    await host.click("#recover");
    assert.deepEqual((await read).postDataJSON(), ["state", null]);
    await host.locator("#recover").waitFor({ state: "detached" });
    assert.deepEqual([posts, choices.length, calls.length], [before[0]! + 1, before[1], before[2]]);
    t.diagnostic("Recovered current room in " + Math.ceil(performance.now() - started) + " ms");
  };
  const submit = async (reply: string, bad = false) => {
    await host.fill("#reply", reply);
    await host.click("#submit");
    if (bad) await host.locator("#error").waitFor();
  };
  const review = async (page: Page, input: string) => {
    await page.fill("#code", input);
    await page.click("#inspect");
  };
  t.diagnostic("Signer contexts opened in " + Math.round(performance.now()-began));
  await host.goto(app.url);
  const download = host.waitForEvent("download");
  await host.click("#download");
  const folder = mkdtempSync(join(tmpdir(), "egen-owner-web-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const asset = await download;
  assert.equal(asset.suggestedFilename(), "egen-owner.html");
  const path = join(folder, asset.suggestedFilename());
  t.diagnostic("Download started at " + Math.round(performance.now()-began));
  await asset.saveAs(path);
  t.diagnostic("Download finished at " + Math.round(performance.now()-began));
  const file = pathToFileURL(path).href;
  for (const outcome of ["allow", "portable", "reverse", "deny", "revoke", "signed", "idle", "clarify"] as const) {
    offline = outcome !== "allow";
    await b.context().setOffline(offline);
    const start = performance.now();
    calls.length = 0;
    choices.length = 0;
    const signedRoom = outcome === "signed" || outcome === "idle" || outcome === "clarify";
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
    if (outcome === "signed") {
      const before = posts;
      await host.setViewportSize({ width: 390, height: 844 });
      assert.equal(await host.isChecked("#useMira"), false);
      assert.equal(await host.isChecked("#useJules"), false);
      await host.check("#useJules");
      await host.click("#language");
      assert.equal(await host.inputValue("#a"), pa);
      assert.equal(await host.inputValue("#b"), pb);
      assert.equal(await host.innerText("#modeMira"), "固定规则 · 0 次模型调用");
      assert.equal(await host.innerText("#modeJules"), "最多 3 次付费调用");
      assert.equal(await host.isChecked("#useJules"), true);
      assert.equal(await host.isChecked("#useMira"), false);
      assert.ok(await host.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await host.click("#language");
      await host.setViewportSize({ width: 1280, height: 850 });
      assert.equal(posts, before);
    }
    if (signedRoom) {
      await host.check("#useMira");
      await host.check("#useJules");
    }
    if (outcome === "signed") {
      await host.click("#start");
      await host.locator("#error").waitFor();
      assert.equal(confirmations, 1);
      assert.deepEqual(choices, []);
      assert.equal(await host.locator("#inviteMira").count(), 0);
    }
    await host.click("#start");
    const invite = await host.inputValue("#inviteMira");
    await review(b, invite);
    await b.locator("#error").waitFor();
    const changed = JSON.parse(invite);
    if (signedRoom) changed[4][1] = "another/model";
    else changed[2] = changed[2].replace('"modelCalls":0', '"modelCalls":1');
    await review(a, JSON.stringify(changed));
    await a.locator("#error").waitFor();
    const order: [Page, string][] = [[a, "Mira"], [b, "Jules"]];
    if (outcome === "reverse") order.reverse();
    for (const [page, name] of order) {
      const selector = "#invite" + name;
      await review(page, await host.inputValue(selector));
      if (signedRoom) assert.match(await page.innerText("#grant"), /zcode\/GLM-5.3-Flash/);
      await page.click("#join");
      const signed = await page.inputValue("#output");
      const wrong = JSON.parse(signed);
      wrong[0] = name === "Mira" ? "Jules" : "Mira";
      await submit(JSON.stringify(wrong), true);
      assert.deepEqual(choices, []);
      await submit(signed);
      await host.locator(selector).waitFor({ state: "detached" });
      await submit(signed, true);
    }
    if (outcome === "idle" || outcome === "clarify") {
      assert.match(await host.innerText("#gap"), /empty cache/);
      assert.equal(await host.locator("#accept").count(), 0);
      assert.equal(choices.length, 3);
      assert.equal(calls.length, 0);
      assert.deepEqual(errors, []);
      assert.match(await host.innerText("#evidence"), /run.41.*Cached/);
      assert.equal(await host.innerText("#leftFaceState"), "Draft holder");
      if (outcome === "idle") {
        await host.click("#close");
        await host.locator("#start").waitFor();
        t.diagnostic(JSON.stringify({ outcome, checks: calls, wallMs: Math.ceil(performance.now() - start) }));
        continue;
      }
      await host.click("#language");
      await host.setViewportSize({ width: 390, height: 844 });
      assert.equal(await host.innerText("#clarify"), "公开邀请补位");
      assert.ok(await host.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await loseResponse();
      await host.click("#clarify");
      await recover();
      await host.locator("#request").waitFor();
      assert.equal(await host.innerText("#leftFaceState"), "待批准检查");
      assert.equal(await host.locator("#clarify").count(), 0);
      assert.equal(choices.length, 4);
      assert.deepEqual(calls, []);
      await host.setViewportSize({ width: 1280, height: 850 });
      await host.click("#language");
    }
    const holder = order[outcome === "clarify" ? 0 : 1]![0];
    const request = await host.inputValue("#request");
    assert.equal(JSON.parse(request)[3], "clean");
    const other = order[outcome === "clarify" ? 1 : 0]![0];
    await review(other, request);
    await other.locator("#error").waitFor();
    assert.equal(await host.locator("#accept").count(), 0);
    await review(holder, request);
    await holder.locator("#allow").waitFor();
    assert.ok(await holder.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (outcome === "revoke" || outcome === "deny") {
      await holder.click(outcome === "revoke" ? "#stop" : "#deny");
      if (outcome === "revoke") await loseResponse();
      await submit(await holder.inputValue("#output"));
      if (outcome === "revoke") await recover();
      await host.getByText("Room stopped").waitFor();
      assert.deepEqual(calls, []);
    } else {
      await holder.click("#allow");
      const first = await holder.inputValue("#output");
      await submit(first.replace("allow-once", "deny"), true);
      assert.deepEqual(calls, []);
      if (outcome === "clarify") await loseResponse();
      await submit(first);
      if (outcome === "clarify") await recover();
      await host.waitForFunction(() => (document.querySelector<HTMLTextAreaElement>("#request")?.value ?? "").includes("workaround"));
      await submit(first, true);
      assert.deepEqual(calls, ["clean"]);
      const second = order[1]![0];
      await review(second, await host.inputValue("#request"));
      await second.click("#allow");
      await submit(await second.inputValue("#output"));
      await host.locator("#accept").waitFor();
      assert.equal(await host.innerText("#sources"), "run/42 · run/43");
      assert.match(await host.innerText("#details"), /First use needs a connection/);
      assert.doesNotMatch(await host.innerText("#details"), /Owner-|[a-f0-9]{64}|ticket|approval/);
      if (outcome === "signed") {
        assert.equal(confirmations, 2);
        assert.equal(choices.length, 4);
        await host.click("#usage");
        await host.locator("#cost").filter({ hasText: "4/4" }).waitFor();
        assert.match(await host.innerText("#cost"), /0[.]004/);
        assert.doesNotMatch(await host.innerText("#details"), /zcode|hermes|openclaw/i);
      }
      if (outcome === "clarify") {
        assert.equal(choices.length, 5);
        assert.equal(new Set(choices).size, 5);
        assert.match(await host.innerText("#details"), /Run.41 used cached files/);
        assert.equal(await host.innerText("#rightFaceState"), "Challenged v1");
      }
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
