import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import test, { type TestContext } from "node:test";
import type { Page } from "playwright-core";
import { launchChrome } from "../../scripts/chrome.ts";
import { checkBrowser } from "../../scripts/desk-browser.ts";
import { startOwners } from "../../scripts/owners.ts";
import { ownerRoom } from "../../scripts/owner-room.ts";
import { owner } from "../fixtures/owner-field.ts";
import { ownerField, reviewedField } from "../../scripts/owner-field.ts";
import { installedDevice } from "./fixtures/installed-device.ts";
import { outcome, select } from "./fixtures/device-pages.ts";

// The control signs offline. Both arms use the same browser checks,
// folder relay, lost reply, enrollment orders and real approval deadline.
const rules = process.env.EGEN_TEST_RULE_FIELD === "1";
const exceptions = process.env.EGEN_TEST_RULE_FIELD === "interruptions";
const cases = exceptions ? ["interrupted", "cancelled", "extra-read"] as const
  : ["expired", "accepted", "recovered", "withdrawn", "denied"] as const;
type Condition = typeof cases[number];

// Give the unrelated tab a real grant with the same display name.
// Only the check text crosses profiles, never the private directories.
async function unrelatedSigner(page: Page, name: string, close: (() => Promise<void>)[]) {
  await page.click("#" + name);
  const pin = await page.inputValue("#pin");
  const other = owner(name === "Mira" ? "Jules" : "Mira");
  const room = await ownerRoom(name === "Mira" ? [pin, other.pin] : [other.pin, pin],
    async () => { throw new Error("Unexpected check in unrelated room"); });
  close.push(room.close);
  const invite = room.state().invitations.find(i => i.name === name)!;
  await page.fill("#code", invite.request);
  await page.click("#inspect");
  await page.click("#join");
  assert.ok(await room.respond(await page.inputValue("#output")));
  let network = 0;
  page.on("request", () => network++);
  await page.evaluate(() => {
    const sign = crypto.subtle.sign.bind(crypto.subtle);
    crypto.subtle.sign = (...args) => {
      document.body.dataset.signed = "yes";
      return sign(...args);
    };
  });
  return async (request: string) => {
    await page.fill("#code", request);
    await page.click("#inspect");
    await page.locator("#error").waitFor({ timeout: 3000 });
    assert.match(await page.innerText("#error"), /different room or agent/);
    assert.equal(await page.locator("#allow,#deny,#output,#approvalDial").count(), 0);
    assert.equal(await page.getAttribute("body", "data-signed"), null);
    assert.ok(await page.isVisible("#stop"));
    assert.equal(room.state().phase, "enroll");
    assert.deepEqual(room.state().invitations.map(i => i.name), [other.name]);
    assert.equal(network, 0);
  };
}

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
  let refusals = 0, refusalMs = 0, deadline = 0;
  try {
    const host = await startOwners(0, async (scope, signal) => {
      launches.push(scope);
      const result = await checkBrowser(scope, signal);
      if (condition === "interrupted" && scope === "workaround") throw new Error("Simulated interruption");
      return result;
    });
    close.push(host.close);
    const browser = await launchChrome();
    close.push(() => browser.close());
    const open = async (url: string, path = "") => {
      const page = await browser.newPage({ locale: "en-US" });
      page.setDefaultTimeout(45_000);
      page.on("pageerror", error => problems.push(error.name));
      page.on("request", request => {
        if (new URL(request.url()).origin !== url) problems.push("outside origin");
        if (request.method() === "POST") requests.push(request.postDataJSON()[0]);
      });
      await page.goto(url + path);
      return page;
    };
    const requester = await open(host.url);
    const checker = reverse ? "Mira" : "Jules";
    const unrelated = condition === "accepted" && await unrelatedSigner(await open(host.url, "/sign"), checker, close);
    const beforeClean = async (request: string) => {
      if (!unrelated) return;
      const began = performance.now();
      deadline = JSON.parse(request)[5];
      const before = requests.length;
      await unrelated(request);
      assert.equal(requests.length, before);
      assert.equal(count("choose"), rules ? 0 : 3);
      assert.equal(count("reply"), 2);
      assert.deepEqual(launches, []);
      refusalMs = Math.ceil(performance.now() - began);
      refusals++;
    };
    let notifyVote!: () => void;
    const heldVote = new Promise<void>(resolve => { notifyVote = resolve; });
    const connect = async (name: "Mira" | "Jules") => {
      const app = rules ? undefined : await installedDevice(name, limit + 5000);
      if (app) close.push(app.close);
      const page = app ? await open(app.url) : await open(host.url, "/sign");
      if (rules) {
        page.on("request", () => problems.push("Offline signer request"));
        await page.context().setOffline(true);
        assert.equal(await page.evaluate(() => navigator.onLine), false);
      }
      await page.click("#" + name);
      await select(page, name, requester, {
        holdDraftVote: condition === "cancelled" && name === checker ? notifyVote : undefined,
      });
      await page.locator("#folderKey").waitFor({ state: "attached" });
      await select(requester, name, page, { beforeClean: name === checker ? beforeClean : undefined });
      await requester.locator("#unlink" + name).waitFor();
      assert.match(await requester.innerText("#mode" + name), rules ? /Rules · 0 model calls/ : /scripted rehearsal/);
      return page;
    };
    const first = await connect(reverse ? "Jules" : "Mira");
    const second = await connect(checker);
    await requester.click("#start");
    await first.click("#join");
    await requester.getByText(/joined. Waiting/).waitFor();
    assert.equal(count("choose"), 0);
    await second.click("#join");
    if (exceptions) {
      if (condition === "cancelled") {
        await heldVote;
        // A committed vote on the second device says nothing about
        // whether the first device's choice reached the requester.
        await requester.waitForFunction(name => {
          const pending = document.querySelectorAll("#initialDecisions [data-member]");
          return pending.length === 1 && pending[0]?.getAttribute("data-member") === name;
        }, checker, { timeout: 15_000 });
        await first.click("#stop");
        await first.waitForSelector("#verified");
        await second.waitForSelector("#deviceStopped");
      } else {
        await second.click("#allow");
        await second.getByText("Offline launch after online setup", { exact: false }).waitFor();
        assert.deepEqual(launches, ["clean"]);
        if (condition === "extra-read") await loseApprovalResponse(requester);
        await second.click("#allow");
        if (condition === "interrupted") await requester.waitForSelector("#interrupted");
        else {
          await requester.click("#recover");
          await requester.click("#accept");
          await first.click("#confirmOutcome");
          await requester.waitForSelector("#returnOutcome .confirmed");
          await second.click("#disputeOutcome");
          await requester.waitForSelector("#returnOutcome .disputed");
        }
      }
      const report = await outcome(requester);
      const cancelled = condition === "cancelled";
      const accepted = condition === "extra-read";
      assert.equal(report.origin, "scripted");
      assert.equal(report.exercise.order, order);
      assert.equal(report.exercise.otherStatusReads, Number(accepted));
      assert.equal(report.exercise.statusAfterClean, false);
      assert.equal(report.inference.pricing, "device-fixture");
      assert.equal(report.inference.usd, 0);
      assert.equal(report.decisions.cancelled, Number(cancelled));
      assert.equal(report.decisions.turns, cancelled ? 2 : 4);
      assert.equal(count("choose"), report.decisions.turns);
      assert.equal(count("state"), Number(accepted));
      assert.equal(count("usage"), 0);
      assert.equal(count("withdraw"), Number(cancelled));
      assert.equal(count("reply"), cancelled ? 2 : 4);
      assert.equal(report.verifiedDeliveries, Number(accepted));
      assert.equal(report.checks.missing, cancelled ? 2 : accepted ? 0 : 1);
      if (accepted) assert.deepEqual(report.reviews, { confirmed: 1, disputed: 1 });
      if (condition === "interrupted") {
        assert.equal(report.failure, "check-interrupted");
        assert.ok(report.checks.workaround.unresolved);
      }
      assert.deepEqual(launches, cancelled ? [] : ["clean", "workaround"]);
      assert.deepEqual(problems, []);
      assert.equal(ownerField([report]).summary.invalid, 1);
      return report;
    }
    await second.locator("#allow").waitFor();
    assert.equal(refusals, Number(condition === "accepted"));
    const face = checker === "Mira" ? "#leftFace" : "#rightFace";
    assert.equal(await second.locator(face + " #approvalDial circle").count(), 1);
    assert.equal(await second.innerText(face + "State"), "Awaiting approval");
    if (unrelated) {
      assert.ok(Date.now() < deadline);
      await second.click("#language");
      assert.equal(await second.innerText("#title"), checker + " 想验证首次启动");
      assert.match(await second.innerText("#deadline"), /剩余/);
      await second.click("#language");
    }
    assert.deepEqual(launches, []);
    assert.equal(count("choose"), rules ? 0 : 3);
    if (condition === "expired") {
      // Keep the real two-minute check deadline and observe both clocks.
      await second.getByText("Check expired", { exact: true }).waitFor({ timeout: 130_000 });
      await requester.getByText("Check expired", { exact: true }).waitFor();
      assert.ok(performance.now() - start >= 120_000, "Expiry ended early");
      assert.equal(await second.locator("#allow, #deny").count(), 0);
      assert.equal(await second.innerText(face + "State"), "Window closed");
      assert.equal(await requester.innerText(face + "State"), "Window closed");
      assert.equal(await second.locator("#approvalDial circle").getAttribute("stroke-dashoffset"), "120");
    } else if (!success) {
      await second.click(condition === "denied" ? "#deny" : "#stop");
      await second.locator("#verified").waitFor();
      if (rules) assert.equal(await first.locator("#verified").count(), 0);
      else await first.locator("#deviceStopped").waitFor();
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
      assert.equal(await second.innerText("#title"), checker + " wants to test a second launch");
      if (unrelated) assert.ok(Date.now() < deadline);
      assert.deepEqual(launches, ["clean"]);
      await second.click("#allow");
      await requester.click("#accept");
      for (const page of [first, second]) await page.click("#confirmOutcome");
      await requester.locator("#returnOutcome .confirmed").nth(1).waitFor();
    }
    const report = await outcome(requester);
    assert.equal(report.origin, "scripted");
    assert.equal(report.inference.pricing, rules ? "rules" : "device-fixture");
    assert.equal(report.decisions.configuredClients, rules ? 0 : 2);
    assert.equal(report.exercise.otherStatusReads, 0);
    assert.equal(report.exercise.statusAfterClean, condition === "recovered");
    assert.equal(report.exercise.order, order);
    assert.equal(report.verifiedDeliveries, Number(success));
    assert.equal(report.checks.missing, success ? 0 : 2);
    assert.equal(report.decisions.turns, rules ? 0 : success ? 4 : 3);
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
      replies: count("reply"), reads: count("state"), refusals, refusalMs, launches, problems }));
    assert.ok(results.every(result => result.status === "fulfilled"), "Device cleanup failed");
    assert.ok(wallMs < limit, "Deadline exceeded including cleanup");
  }
}

test(exceptions ? "Installed device interruptions" : rules ? "Browser rules field rehearsal" : "Installed device field rehearsal", { concurrency: 2, timeout: 650_000 }, async t => {
  assert.equal(process.platform, "darwin", "This rehearsal requires macOS");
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
  assert.equal(packet.complete, !exceptions);
  assert.equal(summary.invalid, exceptions ? 6 : 0);
  assert.equal(summary.automated, exceptions ? 6 : 10);
  assert.equal(summary.verified, exceptions ? 2 : 4);
  assert.equal(summary.confirmed, exceptions ? 2 : 8);
  assert.equal(summary.disputed, exceptions ? 2 : 0);
  assert.equal(summary.missingChecks, exceptions ? 6 : 12);
  assert.equal(summary.launches, 8);
  assert.equal(summary.usdPerVerifiedDelivery, 0);
  const file = (exceptions ? ".local/device-interruptions-" : rules ? ".local/rule-field-" : ".local/device-field-") + started.replaceAll(":", "-") + ".json";
  mkdirSync(".local", { recursive: true });
  writeFileSync(file, JSON.stringify(packet, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  t.diagnostic(file);
});
