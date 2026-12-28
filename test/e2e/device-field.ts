import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import test, { type TestContext } from "node:test";
import type { Page } from "playwright-core";
import { launchChrome } from "../../scripts/chrome.ts";
import { checkBrowser } from "../../scripts/desk-browser.ts";
import { startOwners } from "../../scripts/owners.ts";
import { ownerField, reviewedField } from "../../scripts/owner-field.ts";
import { installedDevice } from "./fixtures/installed-device.ts";
import { outcome, select } from "./fixtures/device-pages.ts";

const cases = ["expired", "accepted", "recovered", "withdrawn", "denied"] as const;
type Condition = typeof cases[number];

// Interrupt delivery only after the requester service has handled the
// signed check. Device polling must continue while that reply is pending.
async function loseApprovalResponse(requester: Page) {
  await requester.evaluate(() => {
    const send = window.fetch;
    window.fetch = async (...args) => {
      const body = args[1]?.body;
      if (typeof body !== "string" || JSON.parse(body)[0] !== "reply") return send(...args);
      window.fetch = send;
      const response = await send(...args);
      if (!response.ok) return response;
      await response.arrayBuffer();
      throw new Error("Simulated response loss");
    };
  });
}

async function exercise(t: TestContext, reverse: boolean, condition: Condition, limit: number) {
  const start = performance.now();
  const close: (() => Promise<void>)[] = [];
  const launches: string[] = [], problems: string[] = [], requests: string[] = [];
  const count = (action: string) => requests.filter(a => a === action).length;
  const success = condition === "accepted" || condition === "recovered";
  const order = reverse ? "reverse" : "forward";
  try {
    const host = await startOwners(0, async (scope, signal) => {
      launches.push(scope);
      return checkBrowser(scope, signal);
    });
    close.push(host.close);
    const browser = await launchChrome();
    close.push(() => browser.close());
    const open = async (url: string) => {
      const page = await browser.newPage({ locale: "en-US" });
      page.setDefaultTimeout(45_000);
      page.on("pageerror", error => problems.push(error.name));
      page.on("request", request => {
        if (new URL(request.url()).origin !== url) problems.push("outside origin");
        if (request.method() === "POST") requests.push(request.postDataJSON()[0]);
      });
      await page.goto(url);
      return page;
    };
    const requester = await open(host.url);
    const connect = async (name: "Mira" | "Jules") => {
      const app = await installedDevice(name, limit + 5000);
      close.push(app.close);
      const page = await open(app.url);
      await page.click("#" + name);
      await select(page, name, requester);
      await page.locator("#folderKey").waitFor({ state: "attached" });
      await select(requester, name, page);
      await requester.locator("#unlink" + name).waitFor();
      assert.match(await requester.innerText("#mode" + name), /scripted rehearsal/);
      return page;
    };
    const first = await connect(reverse ? "Jules" : "Mira");
    const second = await connect(reverse ? "Mira" : "Jules");
    await requester.click("#start");
    await first.click("#join");
    await requester.getByText(/joined. Waiting/).waitFor();
    assert.equal(count("choose"), 0);
    await second.click("#join");
    await second.locator("#allow").waitFor();
    assert.deepEqual(launches, []);
    assert.equal(count("choose"), 3);
    if (condition === "expired") {
      // Keep the real two-minute check deadline and observe both clocks.
      await second.getByText("Check expired", { exact: true }).waitFor({ timeout: 130_000 });
      await requester.getByText("Check expired", { exact: true }).waitFor();
      assert.equal(await second.locator("#allow, #deny").count(), 0);
    } else if (!success) {
      await second.click(condition === "denied" ? "#deny" : "#stop");
      await second.locator("#verified").waitFor();
      await first.locator("#deviceStopped").waitFor();
    } else {
      if (condition === "recovered") await loseApprovalResponse(requester);
      await second.click("#allow");
      if (condition === "recovered") {
        await requester.locator("#recover").waitFor();
        assert.deepEqual(launches, ["clean"]);
        assert.equal(count("reply"), 3);
        await requester.click("#recover");
        await requester.locator("#statusAfterClean").waitFor();
      }
      await second.getByText("Offline launch after online setup", { exact: false }).waitFor();
      assert.deepEqual(launches, ["clean"]);
      await second.click("#allow");
      await requester.click("#accept");
      for (const page of [first, second]) await page.click("#confirmOutcome");
      await requester.locator("#returnOutcome .confirmed").nth(1).waitFor();
    }
    const report = await outcome(requester);
    assert.equal(report.origin, "scripted");
    assert.equal(report.inference.pricing, "device-fixture");
    assert.equal(report.exercise.order, order);
    assert.equal(report.verifiedDeliveries, Number(success));
    assert.equal(report.checks.missing, success ? 0 : 2);
    assert.equal(report.decisions.turns, success ? 4 : 3);
    assert.equal(report.decisions.turns, count("choose"));
    assert.equal(count("state"), Number(condition === "recovered"));
    assert.equal(count("reply"), success ? 4 : condition === "denied" ? 3 : 2);
    assert.equal(count("withdraw"), Number(condition === "withdrawn"));
    assert.equal(count("usage"), 0);
    assert.deepEqual(launches, success ? ["clean", "workaround"] : []);
    assert.deepEqual(problems, []);
    const { missing, invalid } = ownerField([report]).summary;
    assert.equal(invalid, 0);
    assert.ok(!missing.includes(order + "/" + condition));
    return report;
  } finally {
    const results = await Promise.allSettled(close.map(dispose => dispose()));
    const wallMs = Math.ceil(performance.now() - start);
    t.diagnostic(JSON.stringify({ order, condition, wallMs, choices: count("choose"),
      replies: count("reply"), reads: count("state"), launches, problems }));
    assert.ok(results.every(result => result.status === "fulfilled"), "Device cleanup failed");
    assert.ok(wallMs < limit, "Deadline exceeded including cleanup");
  }
}

test("Installed device field rehearsal", { concurrency: 2, timeout: 650_000 }, async t => {
  assert.equal(process.platform, "darwin", "This rehearsal needs macOS and both installed clients");
  const started = new Date().toISOString();
  const trials: unknown[] = [];
  await Promise.all([false, true].flatMap(reverse => cases.map(condition => {
    const limit = condition === "expired" ? 180_000 : 60_000;
    return t.test((reverse ? "reverse/" : "forward/") + condition, { timeout: limit + 5000 }, async sub => {
      trials.push(await exercise(sub, reverse, condition, limit));
    });
  })));
  const packet = { started, ...ownerField(trials) };
  const { reviewed, summary } = reviewedField(packet);
  assert.equal(reviewed, false);
  t.diagnostic(JSON.stringify(summary));
  assert.ok(packet.complete);
  assert.equal(summary.automated, 10);
  assert.equal(summary.verified, 4);
  assert.equal(summary.confirmed, 8);
  assert.equal(summary.missingChecks, 12);
  assert.equal(summary.launches, 8);
  assert.equal(summary.usdPerVerifiedDelivery, 0);
  const file = ".local/device-field-" + started.replaceAll(":", "-") + ".json";
  mkdirSync(".local", { recursive: true });
  writeFileSync(file, JSON.stringify(packet, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  t.diagnostic(file);
});
