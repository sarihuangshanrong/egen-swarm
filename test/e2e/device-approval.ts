import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import type { Page } from "playwright-core";
import { testBrowser } from "./fixtures/test-browser.ts";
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

async function approvalRoom(t: TestContext, reverse: boolean, limit: number,
  scope: "clean" | "workaround", connected = false) {
  const start = performance.now();
  const launches: string[] = [], posts: string[] = [], errors: string[] = [];
  const count = (action: string) => posts.filter(v => v === action).length;
  const app = await startOwners(0, (scope, signal) => {
    launches.push(scope);
    return checkBrowser(scope, signal);
  });
  t.after(app.close);
  const browser = await testBrowser(t);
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
  const delivery = scope === "workaround";
  if (delivery) {
    await second.click("#allow");
    await second.getByText("Offline launch after online setup", { exact: false }).waitFor();
  }
  const deadline = await holdApproval(second, member, false, scope);
  const cut = performance.now();
  if (connected) {
    await second.click("#showReply");
    await second.evaluate(() => document.dispatchEvent(new Event("resumeWrite")));
  } else await second.evaluate(async ({ member, pin }) => {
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
  return { start, host, member, first, second, deadline, sameReply, handoffMs, launches, count, errors };
}

for (const condition of ["deliver", "withdraw", "expire"] as const) for (const reverse of [false, true]) {
  const limit = condition === "expire" ? 180_000 : 75_000;
  const order = reverse ? "reverse" : "forward";
  test("Interrupted device approval / " + condition + " / " + order, {
    skip: process.platform !== "darwin", timeout: limit,
  }, async t => {
    const delivery = condition === "deliver";
    const { start, host, member, first, second, deadline, sameReply, handoffMs, launches, count, errors } =
      await approvalRoom(t, reverse, limit, delivery ? "workaround" : "clean");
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
      assert.ok(await host.isHidden("#unlink" + member));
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
      const peer = reverse ? "Jules" : "Mira";
      await first.waitForSelector("#acceptedOutcome");
      await first.click("#confirmOutcome");
      await host.waitForSelector("#review" + peer + ".confirmed");
      assert.ok(await second.isHidden("#acceptedOutcome"));
      assert.equal(await host.locator("#ownerReview").count(), 0);
      const at = performance.now();
      await host.click("#unlink" + member, { timeout: 3000 });
      const receipt = await host.inputValue("#outcome" + member, { timeout: 3000 });
      const manualMs = Math.ceil(performance.now() - at);
      assert.ok(manualMs <= 3000);
      assert.ok(await host.isHidden("#outcome" + peer));
      await second.fill("#code", receipt);
      await second.click("#inspect");
      await second.waitForSelector("#acceptedOutcome");
      await second.click("#disputeOutcome");
      await host.fill("#ownerReview", await second.inputValue("#output"));
      await host.click("#submitReview");
      await host.waitForSelector("#review" + member + ".disputed");
      assert.equal(count("review"), 2);
      t.diagnostic(JSON.stringify({ order, manualMs, reviews: count("review") }));
    } else if (condition === "withdraw") {
      await first.click("#stop");
      await first.waitForSelector("#verified");
      await host.getByText("Room stopped", { exact: true }).waitFor();
    } else {
      // Keep the room-side deadline test independent of the form, which
      // no longer offers expired codes. Hold a valid request in transit.
      let send!: () => void;
      const held = new Promise<void>(resolve => { send = resolve; });
      t.after(send);
      let sentAt = 0;
      await host.route("**/room", async route => {
        if (route.request().postDataJSON()?.[0] === "reply") {
          sentAt = Date.now();
          await held;
        }
        await route.continue();
      });
      await host.fill("#reply", signed);
      await host.click("#submit");
      await host.waitForSelector("#awaitingRoom");
      await second.getByText("Check expired", { exact: true }).waitFor({ timeout: 130_000 });
      assert.ok(sentAt > 0 && sentAt < deadline);
      assert.ok(Date.now() >= deadline);
      await second.fill("#code", original);
      await second.click("#inspect");
      assert.equal(await second.locator("#output,#allow,#deny,#restoreReply").count(), 0);
      assert.ok(await host.isVisible("#withdrawLabel"));
      send();
      await host.waitForSelector("#interrupted");
      assert.match(await host.innerText("#main"), /check approval expired/);
      assert.equal(await host.locator("#reply,#submit,#accept").count(), 0);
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
    if (delivery) assert.deepEqual(report.reviews, { confirmed: 1, disputed: 1 });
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

for (const condition of ["connected", "stop", "timeout"] as const) for (const reverse of [false, true]) {
  const order = reverse ? "reverse" : "forward";
  test("Pending device / " + condition + " / " + order, {
    skip: process.platform !== "darwin", timeout: 100_000,
  }, async t => {
    const connected = condition === "connected";
    const { start, host, member, first, second, deadline, launches, count, errors } =
      await approvalRoom(t, reverse, 100_000, "clean", connected);
    if (reverse) await host.click("#language");
    await host.click("#manualCheck");
    await host.fill("#reply", await second.inputValue("#output"));
    const followUp = host.waitForResponse(async response => {
      if (response.request().postDataJSON()?.[0] !== "questions" || !response.ok()) return false;
      const { questions } = await response.json();
      return questions.some((q: { name: string; scope: string }) => q.name === member && q.scope === "workaround");
    });
    assert.ok(Date.now() < deadline);
    await host.click("#submit");
    const { questions } = await (await followUp).json();
    const due = questions.find((q: { name: string }) => q.name === member).deadline;
    const began = performance.now();
    const face = member === "Mira" ? "#leftFace" : "#rightFace";
    const wait = host.locator("#deviceWait");
    const shown = await wait.waitFor({ timeout: 3000 }).then(() => true, () => false);
    const shownMs = Math.ceil(performance.now() - began);
    const label = shown ? await wait.innerText() : "";
    assert.match(await host.innerText("#firstObservation"), /run\/42/);
    assert.doesNotMatch(label, /MCowBQ|[0-9a-f]{64}|egen-owner/);
    const waiting = shown && await host.isVisible(face + ".deciding");
    const clock = shown && await wait.locator("[role=timer]").isVisible();
    const withdrawal = await host.isVisible("#withdrawLabel");
    const fits = () => host.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert.ok(await fits());
    // Lose one authenticated read or hold its body across withdrawal.
    // The other owner must still be able to send a separate stop.
    if (reverse && !connected) {
      await host.evaluate(hold => {
        const send = window.fetch;
        window.fetch = async (...args) => {
          if (JSON.parse(String(args[1]?.body))[0] !== "questions") return send(...args);
          window.fetch = send;
          const response = await send(...args);
          const data = await response.json();
          if (!hold) throw new TypeError("Lost read");
          response.json = async () => {
            document.body.dataset.holding = "yes";
            await new Promise<void>(done => document.addEventListener("release", () => done(), { once: true }));
            return data;
          };
          return response;
        };
      }, condition === "stop");
      if (condition === "stop") await host.waitForSelector("body[data-holding=yes]");
      else {
        await wait.waitFor({ state: "hidden", timeout: 3000 });
        assert.ok(!await host.isVisible(face + ".deciding"));
        assert.ok(await host.isVisible("#choiceIssue") && !await host.isVisible("#error"));
        const restored = host.waitForResponse(r => r.request().postDataJSON()?.[0] === "questions");
        await wait.waitFor({ timeout: 3000 });
        assert.equal((await (await restored).json()).questions[0].deadline, due);
        await host.locator("#choiceIssue").waitFor({ state: "hidden", timeout: 3000 });
        assert.ok(!await host.isVisible("#error"));
      }
    }
    let stopMs = 0;
    if (condition === "stop") {
      const at = performance.now();
      await first.click("#stop");
      await first.waitForSelector("#verified", { timeout: 5000 });
      stopMs = Math.ceil(performance.now() - at);
      await host.waitForSelector("#returnReceipt");
      if (reverse) await host.evaluate(() => {
        document.dispatchEvent(new Event("release"));
        return new Promise<void>(done => requestAnimationFrame(() => done()));
      });
    } else if (connected) {
      await second.getByText("Offline launch after online setup", { exact: false }).waitFor();
      await second.click("#allow");
      await host.click("#accept");
      await host.waitForSelector("#returnOutcome");
    } else {
      await host.waitForSelector("#gap", { timeout: 55_000 });
      assert.ok(Date.now() >= due);
    }
    const missed = host.locator("#deviceMiss");
    const identified = await missed.isVisible() && (await missed.innerText()).includes(member);
    const report = await outcome(host);
    t.diagnostic(JSON.stringify({ order, condition, launches, choices: count("choose"), shown, shownMs, waiting,
      clock, identified, stopMs, wallMs: Math.ceil(performance.now() - start), elapsedMs: report.elapsedMs,
      verified: report.verifiedDeliveries, missing: report.checks.missing, phase: report.phase, turns: report.decisions.turns,
      failed: report.decisions.failed, cancelled: report.decisions.cancelled, usd: report.inference.usd }));
    assert.deepEqual(errors, []);
    assert.equal(report.verifiedDeliveries, Number(connected));
    assert.equal(report.checks.missing, Number(!connected));
    assert.equal(report.checks.clean.observed, "run/42");
    assert.equal(report.phase, connected ? "accepted" : condition === "stop" ? "stopped" : "failed");
    assert.equal(report.decisions.turns, 4);
    assert.equal(report.decisions.failed, Number(condition === "timeout"));
    assert.equal(report.decisions.cancelled, Number(condition === "stop"));
    assert.equal(report.inference.pricing, "device-fixture");
    assert.equal(report.inference.usd, 0);
    assert.deepEqual(report.devices, { Mira: "rehearsal", Jules: "rehearsal" });
    assert.deepEqual(launches, connected ? ["clean", "workaround"] : ["clean"]);
    assert.equal(count("state"), 0);
    assert.equal(report.exercise.otherStatusReads, 0);
    assert.equal(report.exercise.statusAfterClean, false);
    assert.equal(count("choose"), connected ? 4 : 3);
    assert.equal(count("reply"), connected ? 4 : 3);
    assert.equal(count("withdraw"), Number(condition === "stop"));
    assert.ok(stopMs < 5000 && withdrawal);
    assert.ok(await fits() && !await wait.isVisible() && !await host.isVisible(face + ".deciding"));
    assert.ok(!await host.isVisible("#firstObservation"));
    assert.ok(shown && shownMs <= 3000 && waiting && clock && label.includes(member));
    assert.match(label, reverse ? /设置/ : /setup/i);
    assert.equal(identified, condition === "timeout");
    if (identified) {
      assert.match(await missed.innerText(), /run\/42/);
      assert.match(await missed.innerText(), reverse ? /设置/ : /setup/i);
    }
  });
}
