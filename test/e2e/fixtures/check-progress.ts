import assert from "node:assert/strict";
import type { Page } from "playwright-core";

function gate() {
  let release!: () => void;
  const wait = new Promise<void>(done => { release = done; });
  return { wait, release };
}

// Separate read-only samples from the existing exact command sequence.
// They have no payload and can occur only after submitting a reply.
export function recordRoomCommand(actions: string[], command: unknown[]) {
  if (command[0] !== "activity") {
    actions.push(String(command[0]));
    return;
  }
  assert.deepEqual(command, ["activity", null]);
  assert.equal(actions.at(-1), "reply");
}

// Hold the transport, actual dispatch and next decision independently.
// No test hook in the room and no polling of the status endpoint.
export function checkProgress(reverse: boolean, channel: "questions" | "activity" = "questions") {
  const member = reverse ? "Mira" : "Jules";
  const face = member === "Mira" ? "#leftFace" : "#rightFace";
  const clean = gate(), workaround = gate(), decision = gate();
  const started = { clean: 0, workaround: 0 };
  const shown: number[] = [];
  const pending = (page: Page) => page.locator("#awaitingRoom[data-running]");
  async function running(page: Page, scope: "clean" | "workaround") {
    await pending(page).waitFor({ timeout: 3000 });
    assert.equal(await pending(page).getAttribute("data-running"), scope);
    assert.ok(await page.isVisible(face + ".checking"));
    const label = await pending(page).innerText();
    assert.ok(label.includes(member));
    const work = page.locator("#main .decision");
    assert.equal(await work.locator("[data-step=draft] b").innerText({ timeout: 1000 }), reverse ? "Jules" : "Mira");
    assert.match(await work.innerText(), /run\/41/);
    assert.doesNotMatch(await work.innerText(), /run\/43|v2/);
    assert.equal(await work.locator(".resolution").count(), 0);
    if (scope === "workaround") {
      for (const step of ["clean", "challenge"]) {
        const row = work.locator("[data-step=" + step + "]");
        assert.equal(await row.locator("b").innerText(), member);
        assert.match(await row.innerText(), /run\/42/);
      }
    } else assert.doesNotMatch(await work.innerText(), /run\/42/);
    assert.match(label, scope === "clean" ? /empty cache|空缓存/ : /after online setup|联网设置/);
    assert.match(label, reverse ? /结果未返回/ : /No result yet/);
    assert.match(label, reverse ? /最多等待 30 秒/ : /up to 30 seconds/);
    assert.doesNotMatch(label, /run\/4[23]|[a-f0-9]{64}|MCowBQ/);
    assert.ok(await page.isVisible("#withdrawLabel") && await page.isHidden("#accept"));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  return {
    shown,
    decision,
    release() { clean.release(); workaround.release(); decision.release(); },
    async dispatched(scope: "clean" | "workaround") {
      started[scope] = performance.now();
      await (scope === "clean" ? clean : workaround).wait;
    },
    async prepare(page: Page) {
      if (reverse) await page.click("#language");
      await page.evaluate(channel => {
        const send = window.fetch;
        let hold = true;
        window.fetch = async (...args) => {
          const action = JSON.parse(String(args[1]?.body))[0];
          if (hold && action === "reply") {
            hold = false;
            document.body.dataset.held = "submitted";
            await new Promise<void>(done => document.addEventListener("forwardReply", () => done(), { once: true }));
          }
          const response = await send(...args);
          if (action !== channel) return response;
          // Read the clone before dropping a response. Chrome may evict
          // the discarded body before an outside observer can read it.
          if (channel === "activity") await Reflect.get(window, "sampleActivity")(await response.clone().json());
          const control = document.body.dataset;
          if (control.drop) {
            delete control.drop;
            // Keep the next successful read from clearing the warning mid-assertion.
            control.delay = "yes";
            throw new TypeError("Lost relay read");
          }
          if (control.delay) {
            delete control.delay;
            const data = await response.json();
            response.json = async () => {
              control.held = "read";
              await new Promise<void>(done => document.addEventListener("releaseRead", () => done(), { once: true }));
              delete control.held;
              return data;
            };
          }
          return response;
        };
      }, channel);
    },
    async first(page: Page) {
      await page.waitForSelector('body[data-held="submitted"]');
      assert.ok(!started.clean && await page.isVisible("#awaitingRoom"));
      assert.equal(await pending(page).count(), 0);
      await page.evaluate(() => document.dispatchEvent(new Event("forwardReply")));
      await running(page, "clean");
      shown.push(Math.ceil(performance.now() - started.clean));
      await page.evaluate(() => { document.body.dataset.drop = "yes"; });
      await page.waitForSelector('body[data-held="read"]', { timeout: 3000 });
      assert.ok(await page.isVisible("#choiceIssue"));
      assert.equal(await pending(page).count(), 0);
      assert.equal(await page.locator(".checking").count(), 0);
      assert.match(await page.innerText("#main .decision"), /run\/41/);
      await page.evaluate(() => document.dispatchEvent(new Event("releaseRead")));
      await running(page, "clean");
      assert.ok(await page.isHidden("#choiceIssue"));
      clean.release();
      if (channel === "activity") return;
      await page.waitForSelector("#deviceWait", { timeout: 16_000 });
      assert.equal(await pending(page).count(), 0);
      assert.match(await page.innerText("#firstObservation"), /run\/42/);
      assert.match(await page.innerText("#main .decision"), /run\/41/);
      assert.ok(!started.workaround);
      decision.release();
    },
    async second(page: Page) {
      await running(page, "workaround");
      shown.push(Math.ceil(performance.now() - started.workaround));
      await page.evaluate(() => { document.body.dataset.delay = "yes"; });
      await page.waitForSelector('body[data-held="read"]', { timeout: 3000 });
      workaround.release();
      await page.waitForSelector("#accept");
      await page.evaluate(() => {
        document.dispatchEvent(new Event("releaseRead"));
        return new Promise<void>(done => requestAnimationFrame(() => done()));
      });
      assert.equal(await page.locator("#awaitingRoom,#choiceIssue,#deviceWait,.checking").count(), 0);
      assert.ok(shown.every(ms => ms > 0 && ms <= 3000));
      if (reverse) await page.click("#language");
    },
  };
}
