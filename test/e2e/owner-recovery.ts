import assert from "node:assert/strict";
import { recordRoomCommand } from "./fixtures/check-progress.ts";
import test, { type TestContext } from "node:test";
import { testBrowser } from "./fixtures/test-browser.ts";
import { checkBrowser } from "../../scripts/desk-browser.ts";
import { ownerField } from "../../scripts/owner-field.ts";
import { startOwners } from "../../scripts/owners.ts";
import { qualified } from "../../src/space.ts";
import { owner } from "../fixtures/owner-field.ts";
import { outcome } from "./fixtures/device-pages.ts";

function gate() {
  let resolve!: () => void;
  const promise = new Promise<void>(done => { resolve = done; });
  return { promise, resolve };
}

async function prepare(t: TestContext, app: Awaited<ReturnType<typeof startOwners>>, reverse: boolean) {
  const actions: string[] = [];
  t.after(app.close);
  const browser = await testBrowser(t);
  const page = await browser.newPage({ viewport: { width: reverse ? 320 : 1280, height: 800 } });
  page.setDefaultTimeout(4000);
  page.on("request", r => { if (r.method() === "POST") recordRoomCommand(actions, r.postDataJSON()); });
  await page.goto(app.url + (reverse ? "/#zh" : "/#en"));
  const a = owner("Mira"), b = owner("Jules");
  const first = reverse ? b : a, second = reverse ? a : b;
  await page.fill("#a", a.pin);
  await page.fill("#b", b.pin);
  await page.click("#start");
  const invitation = await page.inputValue("#invite" + first.name);
  const otherInvite = await page.inputValue("#invite" + second.name);
  async function reply(raw: string) {
    await page.fill("#reply", raw);
    await page.click("#submit");
  }
  for (const member of [first, second]) {
    const field = page.locator("#invite" + member.name);
    await reply(member.enroll(await field.inputValue()));
    await field.waitFor({ state: "detached" });
  }
  const original = await page.inputValue("#request");
  await reply(second.allow(original));
  await page.waitForFunction(prev => (document.querySelector<HTMLTextAreaElement>("#request")?.value || prev) !== prev, original);
  return { page, actions, first, second, invitation, otherInvite, reply };
}

for (const reverse of [false, true]) for (const end of ["accept", "withdraw", "late", "offline"]) {
  const order = reverse ? "reverse" : "forward";
  test("Lost final reply / " + order + " / " + end, {
    skip: process.platform !== "darwin", timeout: 30_000,
  }, async t => {
    const accept = end === "accept" || end === "offline";
    const launches: string[] = [];
    const reached = gate(), release = gate();
    t.after(release.resolve);
    const app = await startOwners(0, async (scope, signal) => {
      launches.push(scope);
      const result = await checkBrowser(scope, signal);
      if (scope === "workaround") {
        reached.resolve();
        await release.promise;
      }
      return result;
    });
    const { page, actions, first, second, invitation, reply } = await prepare(t, app, reverse);
    // Cut the requester's connection only after the host dispatched the second check.
    await page.evaluate(() => {
      const send = window.fetch;
      const controller = new AbortController();
      window.addEventListener("cut", () => controller.abort(), { once: true });
      window.fetch = (input, init) => {
        window.fetch = send;
        return send(input, { ...init, signal: controller.signal });
      };
    });
    await reply(second.allow(await page.inputValue("#request")));
    await reached.promise;
    const start = performance.now();
    await page.evaluate(() => window.dispatchEvent(new Event("cut")));
    await page.waitForSelector("#recover");
    assert.ok(!await page.isVisible("#lastCheck"));
    const status = () => page.waitForResponse(r => r.request().postDataJSON()?.[0] === "state");
    const reading = status();
    const previous = await page.waitForSelector("#recover");
    await page.click("#recover");
    const busy = await reading;
    assert.equal(busy.status(), 409);
    const payload = await busy.json().catch(() => null);
    await previous.waitForElementState("hidden");
    await page.waitForSelector("#recover:enabled");
    const shownMs = Math.ceil(performance.now() - start);
    const running = await page.isVisible("#lastCheck");
    const label = running ? await page.innerText("#lastCheck") : "";
    assert.ok(!await page.isVisible("#submit") && !await page.isVisible("#accept"));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.ok(await page.isVisible("#withdrawLabel"));
    const face = second.name === "Mira" ? "#leftFace" : "#rightFace";
    assert.equal(await page.isVisible(face + ".lastSeen"), running);
    if (running) {
      const [left, right] = await Promise.all(["#leftFace", "#rightFace"].map(id => page.locator(id).boundingBox()));
      assert.equal(left?.y, right?.y);
      if (reverse) assert.ok(await page.locator(face + "State").evaluate(el =>
        el.clientHeight < parseFloat(getComputedStyle(el).fontSize) * 2));
    }
    if (end === "offline") {
      const refused = await fetch(app.url + "/room", { method: "POST", headers: { origin: app.url,
        "sec-fetch-site": "same-origin", "content-type": "application/json" }, body: JSON.stringify(["state", null]) });
      assert.equal(refused.status, 403);
      assert.equal((await refused.text()).length, 0);
      await page.route("**/room", route => route.abort("internetdisconnected"), { times: 1 });
      const old = await page.waitForSelector("#recover");
      await page.click("#recover");
      await old.waitForElementState("hidden");
      await page.waitForSelector("#recover:enabled");
      assert.ok(!await page.isVisible("#lastCheck") && !await page.isVisible(face + ".lastSeen"));
      assert.equal(await page.textContent(face + "State"), "");
    }
    if (end !== "withdraw") {
      release.resolve();
      for (let i = 0; i < 200 && app.rehearsalStatus().phase !== "review"; i++)
        await new Promise(resolve => setTimeout(resolve, 20));
      assert.equal(app.rehearsalStatus().phase, "review");
    }
    if (accept) {
      await page.click("#recover");
      await page.waitForSelector("#accept");
      assert.equal(await page.textContent("#sources"), "run/42 · run/43");
      assert.ok((await page.innerText("body")).includes(qualified));
      await page.click("#accept");
      await page.waitForSelector("#returnOutcome");
    } else {
      if (end === "late") {
        // Hold the actual browser response, preserving the real same-origin checks.
        await page.evaluate(() => {
          const send = window.fetch;
          window.fetch = async (...args) => {
            window.fetch = send;
            const response = await send(...args);
            const data = await response.json();
            response.json = async () => {
              await new Promise<void>(done => window.addEventListener("deliver", () => done(), { once: true }));
              return data;
            };
            return response;
          };
        });
        const review = status();
        await page.click("#recover");
        assert.equal((await (await review).json()).phase, "review");
      }
      await page.click("#withdrawLabel");
      await page.fill("#withdrawCode", first.stop(invitation));
      await page.click("#withdrawNow");
      await page.waitForSelector("#receipt" + first.name);
      release.resolve();
      if (end === "late") {
        await page.evaluate(() => {
          window.dispatchEvent(new Event("deliver"));
          return new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
        });
      }
      assert.ok(!await page.isVisible("#accept"));
      assert.ok(await page.isVisible("#receipt" + first.name));
    }
    const report = await outcome(page);
    const { summary } = ownerField([report]);
    const noRead = !summary.missing.includes(order + "/accepted");
    t.diagnostic(JSON.stringify({ order, end, actions, shownMs, running, noRead, elapsedMs: report.elapsedMs,
      verified: summary.verified, missing: summary.missingChecks, launches: summary.launches, usd: summary.usd }));
    assert.equal(report.phase, accept ? "accepted" : "stopped");
    assert.equal(report.checks.workaround.unresolved, end === "withdraw");
    assert.equal(summary.missingChecks, Number(end === "withdraw"));
    assert.equal(summary.verified, Number(accept));
    assert.equal(summary.usd, 0);
    assert.deepEqual(launches, ["clean", "workaround"]);
    assert.deepEqual(actions, ["start", "reply", "reply", "reply", "reply", "state",
      ...(end === "offline" ? ["state"] : []), ...(end === "withdraw" ? [] : ["state"]), accept ? "accept" : "withdraw", "report"]);
    assert.ok(!noRead);
    assert.ok(running && shownMs <= 4000 && label.includes(second.name));
    assert.match(label, reverse ? /设置/ : /setup/i);
    assert.deepEqual(payload, { progress: { phase: "running", member: second.name, scope: "workaround" } });
    assert.equal(report.exercise.otherStatusReads, end === "withdraw" ? 1 : 2);
  });
}

for (const reverse of [false, true]) {
  const order = reverse ? "reverse" : "forward";
  test("Lost acceptance and dispute / " + order, {
    skip: process.platform !== "darwin", timeout: 30_000,
  }, async t => {
    const launches: string[] = [];
    const app = await startOwners(0, (scope, signal) => {
      launches.push(scope);
      return checkBrowser(scope, signal);
    });
    const { page, actions, first, second, invitation, otherInvite, reply } = await prepare(t, app, reverse);
    await reply(second.allow(await page.inputValue("#request")));
    await page.waitForSelector("#accept");
    const readMs: number[] = [];
    async function loseResponse(button: string) {
      await page.evaluate(() => {
        const send = window.fetch;
        window.fetch = async (...args) => {
          window.fetch = send;
          const response = await send(...args);
          await response.arrayBuffer();
          throw new TypeError("Disconnected");
        };
      });
      const response = page.waitForResponse(r => r.request().method() === "POST");
      await page.click(button);
      const original = await response;
      assert.ok(original.ok());
      await page.waitForSelector("#recover");
      assert.ok(!await page.isVisible("#accept"));
      const start = performance.now();
      await page.click("#recover");
      await page.waitForSelector("#returnOutcome");
      readMs.push(Math.ceil(performance.now() - start));
      return original.json();
    }
    const accepted = await loseResponse("#accept");
    assert.equal(accepted.phase, "accepted");
    assert.equal(accepted.outcomes.length, 2);
    const receipt = (name: string) => accepted.outcomes.find((item: { name: string }) => item.name === name).code;
    for (const { name } of [first, second]) {
      assert.ok(await page.inputValue("#outcome" + name) === receipt(name));
    }
    await page.fill("#ownerReview", first.review(invitation, receipt(first.name), "confirmed"));
    await page.click("#submitReview");
    await page.waitForSelector("#review" + first.name + ".confirmed");
    await page.fill("#ownerReview", second.review(otherInvite, receipt(second.name), "disputed"));
    await loseResponse("#submitReview");
    assert.ok(await page.isVisible("#review" + first.name + ".confirmed"));
    assert.ok(await page.isVisible("#review" + second.name + ".disputed"));
    assert.ok(!await page.isVisible("#accept"));
    assert.ok((await page.innerText("body")).includes(qualified));
    assert.equal(await page.textContent("#sources"), "run/42 · run/43");
    const report = await outcome(page);
    const { summary } = ownerField([report]);
    t.diagnostic(JSON.stringify({ order, readMs, elapsedMs: report.elapsedMs, verified: summary.verified,
      missing: summary.missingChecks, launches: summary.launches, disputed: summary.disputed, usd: summary.usd }));
    assert.equal(summary.verified, 1);
    assert.equal(summary.disputed, 1);
    assert.equal(summary.confirmed, 1);
    assert.equal(summary.missingChecks, 0);
    assert.equal(summary.usd, 0);
    assert.equal(report.exercise.otherStatusReads, 0);
    assert.ok(!summary.missing.includes(order + "/accepted"));
    assert.deepEqual(launches, ["clean", "workaround"]);
    assert.deepEqual(actions, ["start", "reply", "reply", "reply", "reply", "accept", "state", "review", "review", "state", "report"]);
    assert.ok(readMs.every(ms => ms <= 4000));
  });
}
