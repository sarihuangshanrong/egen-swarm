import { owner } from "../fixtures/owner-field.ts";
import type { Installation } from "../../scripts/client-installation.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { consentChanges, consentInterruption, deviceCases, deviceInterruption, type DeviceStep,
  versionInterruption, type VersionStep } from "./fixtures/device-exchanges.ts";
import { compareClaim, compareStoppedCheck, stoppedReview } from "./fixtures/stopped-review.ts";
import { checkProgress } from "./fixtures/check-progress.ts";
import { delayedOutcome, outcome, select } from "./fixtures/device-pages.ts";
import { holdApproval, resumeWrite, withdrawManually } from "./fixtures/held-approval.ts";
import { setTimeout as sleep } from "node:timers/promises";
import type { Page } from "playwright-core";
import { testBrowser } from "./fixtures/test-browser.ts";
import { deskUsage } from "../../scripts/desk-usage.ts";
import { startOwners } from "../../scripts/owners.ts";
import { checkBrowser, type BrowserMilestones } from "../../scripts/desk-browser.ts";
import { ownerField } from "../../scripts/owner-field.ts";
import type { Member } from "../../scripts/owner-choices.ts";

async function checkUsage(page: Page, price: string) {
  const done = page.waitForResponse(r => r.request().method() === "POST" && r.request().postDataJSON()[0] === "usage");
  await page.click("#checkUsage");
  const response = await done;
  assert.doesNotMatch(await response.text(), /private-|Bearer/);
  await page.locator("#checkUsage:enabled").waitFor();
  assert.equal(await page.innerText("#localPrice"), price);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  return response.json();
}

const header = "response_id,requested_model,provider,served_model,swapped,status,cost_usd\n";
const row = (id: string, price = "0.00123") =>
  "private-" + id + ",zcode/GLM-5.3-Flash,zcode,GLM-5.3-Flash,false,200," + price + "\n";

function pairedReaders(reverse: boolean) {
  const reads = { Mira: 0, Jules: 0 };
  const first = reverse ? "Jules" : "Mira", second = reverse ? "Mira" : "Jules";
  // The same export deliberately contains both agents' charges.
  const csv = header + row(first + "-draft", "0.00031") + row(second + "-clean", "0.00146") + row(second + "-draft", "0.001");
  function reader(name: Member) {
    return deskUsage(async () => {
      if (++reads[name] === 2) {
        if (name === second) return "";
        throw new Error("private-account");
      }
      return csv;
    });
  }
  async function inspect(owners: Map<Member, Page>) {
    const price = (name: Member) => name === first ? "Estimated USD 0.00031" : "Estimated USD 0.00246";
    assert.deepEqual(reads, { Mira: 0, Jules: 0 });
    for (const name of [first, second] as const) {
      const n = name === first ? 1 : 2;
      const page = owners.get(name)!;
      const draft = n === 1 ? 0.00031 : 0.001;
      assert.deepEqual(await checkUsage(page, price(name)), {
        turns: n, attempts: n, matched: n, checked: true, usd: n === 1 ? draft : 0.00246,
        breakdown: { draft: { status: "matched", usd: draft },
          ...(n === 2 && { clean: { status: "matched", usd: 0.00146 } }) },
      });
      assert.equal(await page.innerText("#step-draft span"), "Est. USD " + draft);
      assert.equal(await page.locator("#localDecisions span").count(), n);
      if (n === 2) assert.equal(await page.innerText("#step-clean span"), "Est. USD 0.00146");
    }
    for (const name of [first, second] as const) {
      const page = owners.get(name)!, peer = owners.get(name === first ? second : first)!;
      const unchanged = await peer.innerText("#deviceTrack");
      const failure = await checkUsage(page, "Price unknown");
      assert.match(await page.innerText("#meterNote"), /Usage unavailable/);
      assert.equal(failure.checked, false);
      assert.equal(failure.breakdown, undefined);
      assert.equal(await page.locator("#localDecisions span").count(), 0);
      assert.equal(failure.matched, null);
      assert.doesNotMatch(await page.innerText("#matchedUsage"), /matched|null/);
      assert.equal(await peer.innerText("#deviceTrack"), unchanged);
      await checkUsage(page, price(name));
      assert.doesNotMatch(await page.innerText("#meterNote"), /Usage unavailable/);
      assert.equal(await peer.innerText("#deviceTrack"), unchanged);
    }
    assert.deepEqual(reads, { Mira: 3, Jules: 3 });
  }
  return { reader, inspect };
}

const installed = process.env.EGEN_TEST_INSTALLED_DEVICES === "1";
for (const trial of deviceCases) {
  const loss = trial.startsWith("lost-");
  const reverse = trial === "reverse" || trial === "handoff-stop" || trial === "lost-Jules"
    || trial.endsWith("-reverse");
  const paired = trial === "pair" || trial === "pair-reverse";
  const hasUsage = paired || trial === "meter";
  const responder = trial.startsWith("draft-Mira") ? "Mira" : trial.startsWith("draft-Jules") ? "Jules" : undefined;
  if (installed && (hasUsage || loss || responder)) continue;
  test("Owner devices / " + trial, { skip: process.platform !== "darwin", timeout: 65_000 }, async t => {
    const started = performance.now();
    let step: DeviceStep | undefined = "connect";
    t.after(() => { if (step) t.diagnostic(deviceInterruption(trial, step)); });
    const progress = trial.startsWith("receipt-writer") ? checkProgress(reverse) : undefined;
    if (progress) t.after(progress.release);
    let readsOfState = 0;
    let release!: () => void;
    const gate = new Promise<void>(done => { release = done; });
    let reads = 0, delayed: ((id: string) => void) | undefined;
    const pair = paired ? pairedReaders(reverse) : undefined;
    const delayedUsage = deskUsage(async () => header + row("draft") + row("clean").repeat(reads++));
    const launches: string[] = [], errors: string[] = [], calls: string[] = [];
    type CheckTiming = { scope: string; startMs: number; returnedMs?: number; failedMs?: number };
    const timings: CheckTiming[] = [];
    const elapsed = () => Math.ceil(performance.now() - started);
    let awaitingAcceptanceMs: number | undefined, readyMs: number | undefined;
    const aborted = new Set<Member>();
    let unavailable: Member | undefined;
    const invoked: Member[] = [];
    const host = await startOwners(0, async (scope, signal) => {
      launches.push(scope);
      await progress?.dispatched(scope);
      const item: CheckTiming = { scope, startMs: elapsed() };
      timings.push(item);
      try {
        const result = await checkBrowser(scope, signal);
        item.returnedMs = elapsed();
        return result;
      } catch (error) {
        item.failedMs = elapsed();
        throw error;
      }
    }, undefined, paired ? "scripted" : "local");
    t.after(host.close);
    step = "launch Chrome";
    const browser = await testBrowser(t);
    const open = async (url: string, role: "requester" | Member) => {
      step = `${role} tab`;
      const page = await browser.newPage({ locale: "en-US", viewport: { width: 390, height: 844 } });
      page.setDefaultTimeout(16_000);
      page.on("pageerror", e => errors.push(e.name));
      page.on("request", r => {
        if (new URL(r.url()).origin !== url) errors.push("external request");
        if (r.method() === "POST" && r.postDataJSON()[0] === "choose") calls.push(url);
      });
      step = `${role} load`;
      await page.goto(url);
      return page;
    };
    const requester = await open(host.url, "requester");
    if (responder) await requester.setViewportSize({ width: responder === "Mira" ? 1280 : 320, height: 860 });
    const owners = new Map<Member, Page>();
    const receipt = trial.startsWith("receipt-") ? delayedOutcome(trial.startsWith("receipt-writer"), reverse) : undefined;
    let reviews = 0;
    requester.on("request", r => {
      if (r.method() === "POST" && r.postDataJSON()[0] === "review") reviews++;
      if (r.method() === "POST" && r.postDataJSON()[0] === "state") readsOfState++;
    });
    for (const name of ["Mira", "Jules"] as const) {
      step = `${name} service`;
      const usage = pair?.reader(name) ?? (trial === "meter" && name === "Jules" ? delayedUsage : undefined);
      const metered = !!usage;
      const app = installed ? await (await import("./fixtures/installed-device.ts")).installedDevice(name)
        : await startOwners(0, undefined, undefined, "local", {
          name, mode: metered ? "zcode" : "rehearsal", usage,
          installation: loss ? () => unavailable === name ? "missing" : "found" : undefined,
          confirm: async () => { if (!metered) errors.push("confirmation"); return metered; },
          async choose(runtime, input, signal, count) {
            assert.equal(runtime, name === "Mira" ? "openclaw" : "hermes");
            invoked.push(name);
            if (progress && input.scope === "workaround") await progress.decision.wait;
            if (name === unavailable) throw new Error("private-installation-error");
            count();
            if (loss) return { choice: "wait", turn: input.turn };
            if (usage && pair) usage.begin(input.scope)("private-" + name + "-" + input.scope);
            else if (usage) {
              const receive = usage.begin(input.scope);
              if (input.scope === "draft") receive("private-draft");
              else delayed = receive;
            }
            if (responder && name === responder) {
              await gate;
              return { choice: name === "Mira" ? "offer" : "wait", turn: input.turn };
            }
            if (responder || trial === "withdraw" || (trial === "meter" && metered && input.scope === "clean")) {
              signal.addEventListener("abort", () => aborted.add(name), { once: true });
              await sleep(responder ? 30_000 : 10_000, undefined, { signal });
            }
            return { choice: "offer", turn: input.turn };
          },
        });
      t.after(app.close);
      const page = await open(app.url, name);
      step = `${name} key`;
      if (installed || loss) {
        await page.locator('#clientStatus[data-state="found"]').waitFor();
        assert.equal(await page.locator("#clientIssue").count(), 0);
      }
      assert.ok(await page.isHidden("#deviceTrack"));
      owners.set(name, page);
      assert.equal(await page.innerText("#title"), name);
      assert.equal(await page.locator(".link-art .avatar:visible").count(), 1);
      assert.match(await page.innerText("#deviceLabel"), metered ? /paid ZCode/ : /scripted rehearsal/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.click(reverse ? "#jump" + name : "#" + name);
      assert.equal(reads, 0);
      step = `${name} folder write`;
      await select(page, name, requester);
      await page.locator("#folderKey").waitFor({ state: "attached" });
      step = `${name} folder read`;
      await select(requester, name, page, receipt?.delivery(name));
      await requester.locator("#unlink" + name).waitFor();
      assert.match(await requester.innerText("#mode" + name), metered ? /paid ZCode/ : /scripted rehearsal/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    let stopped: unknown;
    try {
      const first = owners.get(reverse ? "Jules" : "Mira")!;
      const second = owners.get(reverse ? "Mira" : "Jules")!;
      step = "enroll";
      await requester.click("#start");
      await first.click("#join");
      await requester.getByText(/joined. Waiting/).waitFor();
      assert.equal(calls.length, 0);
      const choosing = first.waitForRequest(r => r.method() === "POST" && r.postDataJSON()[0] === "choose");
      const peerChoosing = second.waitForRequest(r => r.method() === "POST" && r.postDataJSON()[0] === "choose");
      if (loss) unavailable = reverse ? "Jules" : "Mira";
      if (responder === "Jules") await requester.click("#language");
      step = "initial decisions";
      await second.click("#join");
      await Promise.all([choosing, peerChoosing]);
      assert.ok(await requester.isHidden("#deviceTrack"));
      assert.equal(await first.isHidden("#deviceMeter"), !paired);
      if (responder) {
        const remaining = responder === "Mira" ? "Jules" : "Mira";
        const sample = async (names: Member[]) => {
          const response = await requester.waitForResponse(async r => {
            if (r.request().postDataJSON()?.[0] !== "questions" || !r.ok()) return false;
            return (await r.json()).questions.length === names.length;
          });
          const { questions } = await response.json() as { questions: { name: Member; deadline: number }[] };
          const deadline = (name: Member) => questions.find(q => q.name === name)!.deadline;
          const due = deadline(remaining);
          const panel = requester.locator("#initialDecisions");
          const visible = await requester.waitForFunction(count =>
            document.querySelectorAll('#initialDecisions [role=timer]').length === count, names.length, { timeout: 3000 })
            .then(() => true, () => false);
          if (!visible) return { visible, due };
          assert.equal(await requester.locator(".deciding").count(), names.length);
          for (const name of names) {
            const row = panel.locator('[data-member="' + name + '"]');
            assert.ok((await row.innerText()).includes(name));
            const time = await row.locator('[role=timer]').innerText();
            assert.match(time, /0:[0-5][0-9]$/);
            assert.ok(Math.abs(Number(time.slice(-2)) - Math.ceil((deadline(name) - Date.now()) / 1000)) <= 1);
          }
          assert.doesNotMatch(await requester.innerText("#main"), /consent|signature|offered|declined|签署|已认领|已拒绝|[a-f0-9]{64}/i);
          assert.ok(await requester.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          return { visible, due };
        };
        const both = await sample(["Mira", "Jules"]);
        const waiting = owners.get(responder)!;
        await waiting.click("#receiptHelp");
        await waiting.fill("#finalCode", "[]");
        await waiting.click("#verifyFinal");
        await waiting.waitForSelector("#invalidFinal", { timeout: 3000 });
        assert.ok(await waiting.isVisible('#step-draft[data-status="deciding"]'));
        assert.ok(await waiting.isVisible("#folderStatus"));
        release();
        const one = await sample([remaining]);
        const start = performance.now();
        const page = owners.get(responder)!;
        await page.click("#stop");
        await page.locator("#verified").waitFor({ timeout: 5000 });
        const stopMs = Math.ceil(performance.now() - start);
        await owners.get(remaining)!.locator("#deviceStopped").waitFor();
        const report = await outcome(requester);
        const elapsedMs = Math.ceil(performance.now() - started);
        t.diagnostic(JSON.stringify({ trial, both: both.visible, one: one.visible, stopMs, elapsedMs,
          calls: calls.length, launches, verified: report.verifiedDeliveries, missing: report.checks.missing,
          cancelled: report.decisions.cancelled, usd: report.inference.usd }));
        assert.equal(await requester.locator("#initialDecisions,.deciding").count(), 0);
        assert.equal(report.phase, "stopped");
        assert.equal(report.decisions.cancelled, 1);
        assert.equal(report.verifiedDeliveries, 0);
        assert.equal(report.checks.missing, 2);
        assert.equal(report.inference.pricing, "device-fixture");
        assert.equal(report.inference.usd, 0);
        assert.deepEqual(errors, []);
        assert.deepEqual(launches, []);
        assert.equal(calls.length, 2);
        assert.equal(one.due, both.due);
        assert.ok(stopMs < 5000 && elapsedMs < 30_000);
        assert.ok(both.visible && one.visible);
        step = undefined;
        return;
      }
      if (loss) {
        await requester.locator("#gap").waitFor();
        const report = await outcome(requester);
        const summary = ownerField([report]).summary;
        t.diagnostic(JSON.stringify({ trial, invoked, elapsedMs: Math.ceil(performance.now() - started),
          enrolled: report.enrolled, decisions: report.decisions, launches, missing: summary.missingChecks,
          verified: summary.verified, diagnosis: await first.isVisible("#clientLoss") }));
        assert.equal(report.phase, "failed");
        assert.equal(report.enrolled, 2);
        assert.equal(report.decisions.failed, 1);
        assert.equal(summary.missingChecks, 2);
        assert.equal(summary.verified, 0);
        assert.equal(summary.usd, 0);
        assert.deepEqual(launches, []);
        assert.equal(calls.length, 2);
        assert.deepEqual(invoked, [reverse ? "Mira" : "Jules"]);
        assert.match(await first.innerText("#clientLoss"), /launcher.*no retry/i);
        await first.click("#language");
        assert.match(await first.innerText("#clientLoss"), /启动文件.*不会重试/);
        assert.ok(await first.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        assert.equal(await first.getAttribute("#step-draft", "data-status"), "failed");
        assert.equal(await second.getAttribute("#step-draft", "data-status"), "wait");
        assert.doesNotMatch(JSON.stringify(report), /private-installation-error|launcher|installation/i);
        const stopStart = performance.now();
        await Promise.all([first.click("#stop"), second.click("#stop")]);
        await Promise.all([first, second].map(page => page.locator("#verified").waitFor({ timeout: 5000 })));
        const stopped = await outcome(requester);
        const stopMs = Math.ceil(performance.now() - stopStart);
        t.diagnostic(JSON.stringify({ trial, stopMs, withdrawals: stopped.withdrawals }));
        assert.ok(stopMs < 5000);
        assert.equal(stopped.phase, "stopped");
        assert.equal(stopped.withdrawals, 2);
        assert.deepEqual(stopped.decisions, report.decisions);
        assert.equal(calls.length, 2);
        assert.deepEqual(launches, []);
        assert.ok(await requester.isHidden("#interrupt"));
        assert.equal(await requester.locator("#returnReceipt textarea").count(), 0);
        await requester.click("#showReceiptMira");
        assert.ok(await requester.isVisible("#receiptMira"));
        await requester.click("#showReceiptJules");
        assert.ok(await requester.isVisible("#receiptJules"));
        assert.equal(await requester.locator("#receiptMira").count(), 0);
        assert.equal(await requester.getAttribute("#showReceiptMira", "aria-expanded"), "false");
        await requester.click("#showReceiptJules");
        assert.equal(await requester.locator("#returnReceipt textarea").count(), 0);
        for (const remote of [requester, second]) {
          assert.ok(await remote.isHidden("#clientLoss"));
          assert.doesNotMatch(await remote.innerText("body"), /private-installation-error|launcher/i);
        }
        assert.deepEqual(errors, []);
        assert.ok(performance.now() - started < 30_000);
        step = undefined;
        return;
      }
      step = "first approval";
      if (pair) {
        await second.click("#deny");
        await second.locator("#verified").waitFor();
        await first.locator("#deviceStopped").waitFor();
        const before = await outcome(requester);
        assert.equal(before.phase, "stopped");
        assert.equal(before.deniedCheck, "clean");
        assert.equal(before.exercise.order, reverse ? "reverse" : "forward");
        stopped = before;
        await pair.inspect(owners);
      } else if (trial === "meter") {
        await second.locator('#step-clean[data-status="deciding"]').waitFor();
        assert.ok(await second.isVisible('#step-draft[data-status="offer"]'));
        assert.ok(await second.isDisabled("#checkUsage"));
        assert.equal(reads, 0);
        await second.click("#stop");
        await second.locator("#verified").waitFor();
        await first.locator("#deviceStopped").waitFor();
        assert.ok(aborted.has("Jules"));
        assert.ok(await second.isVisible('#step-clean[data-status="interrupted"]'));
        assert.ok(await second.isVisible('#step-draft[data-status="offer"]'));
        assert.equal(reads, 0);
        await checkUsage(second, "Total unknown");
        assert.match(await second.innerText("#meterNote"), /one hour of joining/);
        assert.match(await second.innerText("#matchedUsage"), /2 requests · 1 matched/);
        assert.equal(await second.innerText("#step-draft span"), "Est. USD 0.00123");
        assert.equal(await second.innerText("#step-clean span"), "No response ID");
        delayed!("private-clean");
        await checkUsage(second, "Estimated USD 0.00246");
        assert.equal(await second.innerText("#step-clean span"), "Est. USD 0.00123");
        assert.equal(await second.getAttribute("#step-clean", "data-status"), "interrupted");
        await second.click("#language");
        await checkUsage(second, "总价未知");
        assert.match(await second.innerText("#meterNote"), /重复记录/);
        assert.match(await second.innerText("#matchedUsage"), /2 次请求 · 1 条匹配/);
        assert.equal(await second.innerText("#step-draft span"), "预估 USD 0.00123");
        assert.equal(await second.innerText("#step-clean span"), "记录重复");
        assert.equal(reads, 3);
      } else if (trial === "withdraw") {
        await first.click("#stop");
        await first.locator("#verified").waitFor();
        await second.locator("#deviceStopped").waitFor();
        if (!installed) {
          for (let i = 0; i < 50 && aborted.size !== 2; i++) await sleep(20);
          assert.equal(aborted.size, 2);
        }
      } else {
        await second.locator("#allow").waitFor();
        assert.ok(await second.isHidden("#receiptHelp"));
        assert.ok(await second.isHidden("#deviceMeter"));
        assert.ok(await second.isVisible('#step-draft[data-status="offer"]'));
        assert.ok(await second.isVisible('#step-clean[data-status="offer"]'));
        assert.deepEqual(launches, []);
        assert.equal(await first.locator("#allow").count(), 0);
        if (trial === "deny") {
          await second.click("#deny");
          await second.locator("#verified").waitFor();
          await first.locator("#deviceStopped").waitFor();
        } else if (trial === "handoff-stop") {
          await holdApproval(second, "Mira");
          const stopMs = await withdrawManually(second, requester, "Mira");
          await first.locator("#deviceStopped").waitFor();
          t.diagnostic(JSON.stringify({ trial, stopMs }));
        } else {
          if (trial === "handoff") {
            const deadline = await holdApproval(second, "Jules");
            const start = performance.now();
            await second.click("#showReply");
            await second.locator("#output").waitFor({ timeout: 3000 });
            const handoffMs = Math.ceil(performance.now() - start);
            assert.ok(handoffMs < 3000);
            await requester.click("#manualCheck");
            await requester.locator("#manualNotice").waitFor();
            for (const page of [requester, second]) {
              await page.click("#language");
              assert.match(await page.innerText("#folderStatus"), /本次回复改用手动传码/);
              assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
              await page.click("#language");
            }
            await resumeWrite(second, "Jules", false);
            assert.deepEqual(launches, []);
            await requester.fill("#reply", await second.inputValue("#output"));
            assert.ok(Date.now() < deadline);
            await requester.click("#submit");
            await second.getByText("Offline launch after online setup", { exact: false }).waitFor();
            assert.equal(await requester.locator("#manualNotice,#reply").count(), 0);
            assert.equal(await second.locator("#output").count(), 0);
            assert.deepEqual(launches, ["clean"]);
            t.diagnostic(JSON.stringify({ trial, handoffMs }));
          } else {
            await progress?.prepare(requester);
            await second.click("#allow");
            await second.locator("#allow").waitFor({ state: "detached" });
            step = "first check";
            await progress?.first(requester);
          }
          step = "second approval";
          await second.click("#allow");
          step = "second check";
          await progress?.second(requester);
          const typing = trial === "forward" || trial === "reverse";
          if (typing) {
            awaitingAcceptanceMs = elapsed();
            await requester.waitForSelector("#accept");
            readyMs = elapsed();
            await first.click("#receiptHelp");
            await first.fill("#finalCode", "unfinished");
            await second.click("#receiptHelp");
            await second.focus("#verifyFinal");
          }
          step = "acceptance";
          await requester.click("#accept");
          step = "receipt review";
          if (receipt) {
            const result = await receipt.review(requester, owners, () => reviews);
            t.diagnostic(JSON.stringify({ trial, ...result, reviews }));
          } else {
            await first.locator("#acceptedOutcome").waitFor();
            await second.locator("#acceptedOutcome").waitFor();
            if (typing) for (const owner of [first, second]) {
              await owner.waitForSelector("#acceptedOutcome:focus", { timeout: 3000 });
              await owner.keyboard.press("Enter");
              assert.ok(await owner.isHidden("#signedReview") && await owner.isHidden("#finalCode"));
              assert.ok(await owner.isVisible("#folderStatus"));
              assert.equal(reviews, 0);
            }
          }
          if (trial === "handoff") {
            await first.click("#confirmOutcome");
            await requester.waitForSelector("#reviewMira.confirmed");
            assert.ok(await requester.isHidden("#unlinkMira"));
            for (const page of [requester, second]) {
              await page.click("#language");
              assert.match(await page.innerText("#unlinkJules"), /Jules.*手动复核/);
              assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
              await page.click("#unlinkJules");
            }
            assert.ok(await requester.isVisible("#outcomeJules:focus"));
            assert.ok(await requester.isHidden("#outcomeMira"));
            await second.keyboard.press("Enter");
            await second.waitForSelector("#signedReview, #acceptedOutcome:focus", { timeout: 3000 });
            assert.ok(await second.isHidden("#signedReview"), "Repeating the navigation key must not sign a review");
            assert.ok(await second.isVisible("#acceptedOutcome:focus"));
            await second.click("#disputeOutcome");
            await requester.fill("#ownerReview", await second.inputValue("#output"));
            await requester.click("#submitReview");
            await requester.waitForSelector("#reviewJules.disputed");
            assert.ok(await requester.isHidden("#accept"));
          }
        }
      }
      step = "outcome";
      if (trial === "deny" || trial === "withdraw") {
        const reviewStart = performance.now();
        for (const page of owners.values()) {
          const box = page.locator("#stoppedReview");
          await box.getByText("Host record verified", { exact: true }).waitFor({ timeout: 5000 });
          assert.doesNotMatch(await box.innerText(), /run\/42|run\/43|Challenged v1|v2/);
          if (trial === "deny") assert.match(await box.innerText(), /First use is untested/);
          else assert.match(await box.innerText(), /No draft or browser check/);
        }
        const reviewMs = Math.ceil(performance.now() - reviewStart);
        t.diagnostic(JSON.stringify({ trial, reviewMs }));
        assert.ok(reviewMs < 5000);
      }
      const report = await outcome(requester);
      if (progress) {
        assert.equal(readsOfState, 0);
        assert.equal(report.exercise.otherStatusReads, 0);
        assert.equal(report.exercise.statusAfterClean, false);
        t.diagnostic(JSON.stringify({ trial, dispatchShownMs: progress.shown, readsOfState }));
      }
      if (pair) assert.deepEqual(report, stopped);
      const summary = ownerField([report]).summary;
      const success = !!receipt || trial === "forward" || trial === "reverse" || trial === "handoff";
      if (trial === "handoff-stop") assert.equal(report.withdrawals, 1);
      if (receipt || trial === "handoff") assert.deepEqual(report.reviews, { confirmed: 1, disputed: 1 });
      assert.equal(report.origin, "scripted");
      assert.equal(report.inference.pricing, hasUsage ? "owner-unknown" : "device-fixture");
      assert.doesNotMatch(JSON.stringify(report), /private-|0\.00(?:246|031|123)|readToken/);
      assert.equal(summary.verified, Number(success));
      assert.equal(summary.missingChecks, success ? 0 : 2);
      assert.equal(summary.usd, hasUsage ? null : 0);
      assert.equal(summary.twoClientDeliveries, 0);
      assert.equal(summary.automated, 1);
      assert.deepEqual(launches, success ? ["clean", "workaround"] : []);
      if (trial === "withdraw") assert.ok(report.decisions.cancelled > 0);
      else assert.equal(calls.length, success ? 4 : 3);
      assert.deepEqual(errors, []);
      assert.ok(performance.now() - started < 60_000);
      t.diagnostic(JSON.stringify({ trial, installed, calls: calls.length, elapsedMs: elapsed(),
        timings, awaitingAcceptanceMs, readyMs,
        verified: summary.verified, missing: summary.missingChecks, launches, usd: summary.usd }));
      step = undefined;
    } catch (error) {
      progress?.release();
      const visible = await Promise.all([requester, ...owners.values()].map(p => p.evaluate(() =>
        ["error", "allow", "accept", "gap", "deviceStopped", "verified", "deviceTurns"].filter(id =>
          document.getElementById(id)?.getClientRects().length)).catch(() => [])));
      t.diagnostic(JSON.stringify({ trial, installed, calls: calls.length, launches, errors, visible,
        timings, awaitingAcceptanceMs, readyMs, elapsedMs: elapsed() }));
      throw error;
    }
  });
}

if (!installed) for (const name of ["Mira", "Jules"] as const) {
  test("Client repair / " + name, { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
    let status: Installation = "missing";
    const posts: string[] = [];
    const unexpected = async () => { throw new Error("Unexpected work"); };
    const host = await startOwners(0, unexpected, undefined, "local");
    t.after(host.close);
    const app = await startOwners(0, undefined, undefined, "local", {
      name, mode: "rehearsal", installation: () => status, confirm: unexpected, choose: unexpected,
    });
    t.after(app.close);
    const browser = await testBrowser(t);
    const page = await browser.newPage({ locale: "en-US", viewport: { width: 320, height: 780 } });
    const requester = await browser.newPage({ locale: "en-US" });
    for (const p of [page, requester]) p.setDefaultTimeout(5000);
    page.on("request", r => {
      if (r.method() === "POST") posts.push(r.postDataJSON()[0]);
    });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.route("**/agent", route => route.abort(), { times: 1 });
    await page.goto(app.url);
    const visible = (value: string) => page.locator('#clientStatus[data-state="' + value + '"]').waitFor();
    await visible("unavailable");
    assert.ok(await page.isHidden("#jump" + name));
    const art = page.locator(".link-art .avatar:visible svg");
    assert.equal(await art.evaluate(e => getComputedStyle(e).animationName), "none");
    await page.click("#retryClient");
    await visible("missing");
    assert.match(await page.innerText("#clientIssue"), name === "Mira" ? /OPENCLAW_CLI/ : /HERMES_CLI/);
    assert.ok(await page.isHidden("#jump" + name));
    assert.ok(await page.isHidden("#" + name));
    await page.click("#language");
    assert.match(await page.innerText("#clientStatus"), /未找到客户端/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    status = "layout";
    await page.click("#retryClient");
    await visible(status);
    assert.ok(await page.isHidden("#" + name));
    status = "found";
    await page.click("#retryClient");
    await visible(status);
    assert.equal(await page.locator("#clientIssue").count(), 0);
    const shortcut = page.locator("#jump" + name);
    assert.ok(await shortcut.isVisible());
    assert.equal(await shortcut.getAttribute("aria-label"), await page.innerText("#" + name));
    await page.click("#language");
    assert.equal(await shortcut.getAttribute("aria-label"), await page.innerText("#" + name));
    await shortcut.focus();
    await page.mouse.move(205, 170);
    const eyes = art.locator(".gaze");
    assert.match(await eyes.getAttribute("transform") ?? "", /^translate/);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.mouse.move(220, 195);
    await art.locator(".gaze[transform]").waitFor({ state: "detached" });
    await shortcut.press("Enter");
    await requester.goto(host.url);
    await select(page, name, requester);
    await page.locator("#folderKey").waitFor({ state: "attached" });
    const pin = await page.inputValue("#folderKey");
    await select(requester, name, page);
    await requester.locator("#unlink" + name).waitFor();
    await requester.fill(name === "Mira" ? "#b" : "#a", owner(name === "Mira" ? "Jules" : "Mira").pin);
    await requester.click("#start");
    await page.locator("#join").waitFor();
    await page.evaluate(() => {
      const sign = crypto.subtle.sign.bind(crypto.subtle);
      let signatures = 0;
      crypto.subtle.sign = (...args) => {
        document.body.dataset.signatures = String(++signatures);
        return sign(...args);
      };
    });
    status = "unusable";
    await page.click("#join");
    await visible(status);
    assert.ok(await page.isHidden("#join"));
    assert.ok(await page.isVisible("#stop"));
    status = "found";
    await page.click("#retryClient");
    await page.locator("#join").waitFor();
    assert.ok(await page.inputValue("#folderKey") === pin);
    assert.equal(await page.getAttribute("body", "data-signatures"), null);
    assert.deepEqual(posts, Array(6).fill("installation"));
    await page.click("#join");
    await requester.getByText(/joined. Waiting/).waitFor();
    // One enrollment signs the member statement, local ticket and invitation consent.
    assert.equal(await page.getAttribute("body", "data-signatures"), "3");
    assert.deepEqual(posts, [...Array(7).fill("installation"), "enable"]);
    assert.ok(await page.isHidden("#clientStatus"));
    assert.ok(await page.isVisible("#stop"));
  });
}

if (!installed) for (const name of ["Mira", "Jules"] as const) {
  test("Device version / " + name, { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
    let step: VersionStep | undefined = "setup";
    t.after(() => { if (step) t.diagnostic(versionInterruption(name, step)); });
    const unexpected = async () => { throw new Error("Unexpected work"); };
    const host = await startOwners(0, unexpected, { confirm: unexpected, engine: () => { throw new Error(); } });
    t.after(host.close);
    const mode = name === "Mira" ? "zcode" : "rehearsal";
    const app = await startOwners(0, unexpected, undefined, "scripted", {
      name, mode, installation: () => "found", confirm: unexpected, choose: unexpected,
    });
    t.after(app.close);
    const browser = await testBrowser(t);
    const options = { locale: "en-US", viewport: { width: 320, height: 780 } };
    const h = await browser.newPage(options), p = await browser.newPage(options);
    const posts: string[] = [];
    for (const page of [h, p]) {
      page.setDefaultTimeout(4000);
      page.on("request", r => { if (r.method() === "POST") posts.push(r.postDataJSON()[0]); });
    }
    step = "legacy requester";
    await h.goto(host.url);
    const self = name === "Mira" ? "#a" : "#b", other = self === "#a" ? "#b" : "#a";
    const pin = owner(name).pin, peer = owner(name === "Mira" ? "Jules" : "Mira").pin;
    const stale = await h.evaluate(async ({ pins, routes }) => (await fetch("/room", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(["devices", { pins, routes }]),
    })).status, { pins: self === "#a" ? [pin, peer] : [peer, pin], routes: { [name]: mode } });
    assert.equal(stale, 400);
    posts.length = 0;
    await h.fill(other, peer);
    await h.check("#use" + name);
    const write = (protocol: string) => h.evaluate(async ({ protocol, name, pin, mode }) => {
      const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("older", { create: true });
      Object.defineProperty(window, "showDirectoryPicker", { configurable: true, value: async () => dir });
      const file = await dir.getFileHandle("egen-owner.json", { create: true });
      const stream = await file.createWritable();
      await stream.write(JSON.stringify([protocol, name, pin, mode]));
      await stream.close();
    }, { protocol, name, pin, mode });
    step = "folder warning";
    const issue = "#versionIssue" + name;
    await write(name === "Mira" ? "egen.owner.device.v1" : "egen.owner.device.private-version");
    await h.click("#folder" + name);
    await h.waitForSelector(issue);
    assert.ok(!await h.isChecked("#use" + name));
    assert.equal(await h.inputValue(self), "");
    assert.doesNotMatch(await h.innerText("body"), /private-version/);
    step = "language switch";
    await h.click("#language");
    assert.match(await h.innerText(issue), /协议不一致.*v2/);
    assert.equal(await h.innerText(name === "Mira" ? "#leftFaceState" : "#rightFaceState"), "需更新设备端");
    await h.click("#jump" + name);
    assert.equal(await h.evaluate(() => document.activeElement?.id), "folder" + name);
    await h.click("#start");
    step = "reconnect";
    await write("egen.owner.device.v2");
    await h.click("#folder" + name);
    await h.waitForSelector("#unlink" + name);
    assert.ok(await h.isHidden(issue));
    step = "submit check";
    await write("egen.owner.device.v1");
    await h.click("#start");
    await h.waitForSelector(issue);
    assert.equal(await h.inputValue(other), peer);
    assert.equal(await h.inputValue(self), "");
    assert.deepEqual(posts, []);
    step = "owner link";
    await p.goto(app.url);
    await p.click("#" + name);
    await select(p, name, h);
    await p.locator("#folderKey").waitFor({ state: "attached" });
    await select(h, name, p);
    await h.waitForSelector("#unlink" + name);
    assert.match(await h.innerText("#mode" + name), /v2/);
    assert.ok(await h.isHidden(issue));
    step = "invitation";
    // Simulate an older invitation in transit. Keep Chrome's same-origin
    // request and leave the actual room's expected invitation intact.
    await h.evaluate(member => {
      const send = window.fetch;
      window.fetch = async (...args) => {
        window.fetch = send;
        const response = await send(...args);
        const json = await response.json();
        const invite = json.invitations.find((item: { name: string }) => item.name === member);
        const changed = JSON.parse(invite.request);
        changed[4].pop();
        invite.request = JSON.stringify(changed);
        return Response.json(json);
      };
    }, name);
    await h.click("#start");
    step = "owner warning";
    await p.waitForSelector(issue);
    assert.match(await p.innerText(issue), /versions differ/);
    await p.click("#language");
    assert.match(await p.innerText(issue), /协议不一致.*v2/);
    assert.ok(await p.isHidden("#join"));
    assert.deepEqual(posts.filter(action => action !== "questions"), ["installation", "devices"]);
    for (const page of [h, p]) assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    step = undefined;
  });
}

if (!installed) for (const name of ["Mira", "Jules"] as const) {
  for (const change of consentChanges) {
    test("Device consent / " + name + " / " + change, { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
      const started = performance.now();
      const posts: string[] = [];
      let checked = false;
      t.after(() => { if (!checked) t.diagnostic(consentInterruption(name, change)); });
      let launches = 0, choices = 0, confirmations = 0;
      const host = await startOwners(0, async () => { launches++; throw new Error(); });
      t.after(host.close);
      const app = await startOwners(0, undefined, undefined, "scripted", {
        name, mode: change === "before" ? "rehearsal" : "zcode", installation: () => "found",
        confirm: async () => { confirmations++; return true; },
        choose: async () => { choices++; throw new Error(); },
      });
      t.after(app.close);
      const browser = await testBrowser(t);
      const options = { locale: "en-US", viewport: { width: 320, height: 780 } };
      const page = await browser.newPage(options), requester = await browser.newPage(options);
      for (const p of [page, requester]) {
        p.setDefaultTimeout(4000);
        p.on("request", req => { if (req.method() === "POST") posts.push(req.postDataJSON()[0]); });
      }
      await page.goto(app.url);
      await page.click("#" + name);
      await requester.goto(host.url);
      await select(page, name, requester);
      await page.locator("#folderKey").waitFor({ state: "attached" });
      await select(requester, name, page);
      await requester.locator("#unlink" + name).waitFor();
      await requester.fill(name === "Mira" ? "#b" : "#a", owner(name === "Mira" ? "Jules" : "Mira").pin);
      await requester.click("#start");
      await page.locator("#join").waitFor();
      posts.length = 0;
      const stopped = change === "confirmation" ? page.waitForResponse(r => r.request().method() === "POST"
        && r.request().postDataJSON()[0] === "stop").catch(() => undefined) : undefined;
      await page.evaluate(async ({ member, at }) => {
        const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle(member);
        async function replace() {
          const file = await dir.getFileHandle("egen-owner.json");
          const data = JSON.parse(await (await file.getFile()).text());
          if (at === "signing") return dir.removeEntry("egen-owner.json");
          if (at === "installation") data[2] = "changed-pin";
          else data[0] = "egen.owner.device.private-version";
          const stream = await file.createWritable();
          await stream.write(JSON.stringify(data));
          await stream.close();
        }
        const send = window.fetch;
        window.fetch = async (...args) => {
          const response = await send(...args);
          const action = JSON.parse(String(args[1]?.body))[0];
          if ((at === "installation" && action === "installation") || (at === "confirmation" && action === "enable")) {
            await replace();
          }
          return response;
        };
        const sign = crypto.subtle.sign.bind(crypto.subtle);
        let signatures = 0;
        crypto.subtle.sign = async (...args) => {
          document.body.dataset.signatures = String(++signatures);
          if (at === "signing" && signatures === 1) await replace();
          return sign(...args);
        };
        if (at === "before") await replace();
        document.getElementById("join")!.click();
      }, { member: name, at: change });
      const mismatch = change === "before" || change === "confirmation";
      const issue = mismatch ? "#versionIssue" + name : "#enrollmentIssue";
      await page.locator(issue + ", #output, #error").filter({ visible: true }).first().waitFor();
      if (stopped) assert.deepEqual(await (await stopped)?.json(), { stopped: true });
      const signatures = Number(await page.getAttribute("body", "data-signatures"));
      t.diagnostic(JSON.stringify({ name, change, signatures, confirmations, choices, launches,
        stops: posts.filter(p => p === "stop").length, elapsedMs: Math.ceil(performance.now() - started) }));
      assert.equal(signatures, change === "confirmation" ? 3 : change === "signing" ? 1 : 0);
      assert.equal(confirmations, change === "confirmation" ? 1 : 0);
      assert.equal(choices + launches, 0);
      assert.match(await page.innerText(issue), mismatch ? /versions differ/ : /folder changed/);
      assert.deepEqual(posts.filter(p => p !== "questions"), change === "confirmation"
        ? ["installation", "enable", "stop"] : ["installation"]);
      await page.click("#language");
      assert.match(await page.innerText(issue), mismatch ? /协议不一致/ : /文件夹已变更/);
      assert.doesNotMatch(await page.innerText("body"), /private-version|changed-pin/);
      assert.equal(await page.locator("#join, #output, #relayNotice").count(), 0);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      for (const p of [page, requester]) assert.ok(await p.evaluate(async member => {
        const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle(member);
        for await (const file of dir.keys()) if (file === "egen-join.json") return false;
        return true;
      }, name));
      checked = true;
    });
  }
}

const claimCases = ["unclaimed", "claimed", "claimed-reverse", "interrupted"] as const;
for (const scenario of ["writer", "checker", "deny", "late", "outgoing-writer", "outgoing-checker",
  "active", "active-reverse", ...(installed ? [] : claimCases)] as const) {
  const claim = claimCases.find(item => item === scenario);
  const active = scenario === "active" || scenario === "active-reverse";
  test((active ? "Active retest withdrawal / " : claim ? "Public check claim / " : "Private stop receipt / ") + scenario, { skip: process.platform !== "darwin", timeout: 65_000 }, async t => {
    const started = performance.now();
    const outgoing = scenario.startsWith("outgoing-");
    const reverse = scenario.endsWith("checker") || scenario === "active-reverse" || claim === "claimed-reverse", deny = scenario === "deny";
    const arrivesWhileTyping = scenario === "late";
    const writer = reverse ? "Jules" : "Mira", checker = reverse ? "Mira" : "Jules";
    const member = scenario.endsWith("writer") ? writer : checker;
    const launches: string[] = [], actions: string[] = [], errors: string[] = [];
    const localActions: string[] = [];
    let calls = 0;
    let onDispatch!: () => void;
    const dispatched = new Promise<void>(resolve => { onDispatch = resolve; });
    const elapsed = () => Math.ceil(performance.now() - started);
    const approvalLimit = installed ? 22_000 : 8000;
    const approval: { dispatchMs?: number; returnedMs?: number; failedMs?: number; waitMs?: number; visibleMs?: number } = {};
    const browserMs: BrowserMilestones = {}, retestMs: BrowserMilestones = {};
    if (active) t.after(() => t.diagnostic(JSON.stringify({ writer, checker, installed, approval, browserMs, retestMs, launches, calls })));
    let release!: () => void, ready = false, cancelled = false, returned = false;
    const held = new Promise<void>(resolve => { release = resolve; });
    if (active) t.after(release);
    const app = await startOwners(0, async (scope, signal) => {
      launches.push(scope);
      if (active && scope === "clean") {
        approval.dispatchMs = elapsed();
        try {
          const result = await checkBrowser(scope, signal, browserMs);
          approval.returnedMs = elapsed();
          return result;
        } catch (error) {
          approval.failedMs = elapsed();
          throw error;
        }
      }
      if (active && scope === "workaround") {
        // Delay only delivery. A browser that has finished can no longer be stopped.
        // A check deadline can precede browser teardown. Wake the test on
        // cancellation too, without treating it as a completed observation.
        signal.addEventListener("abort", () => { cancelled = true; onDispatch(); }, { once: true });
        try {
          const observed = await checkBrowser(scope, signal, retestMs);
          assert.equal(observed, "cached-offline");
          ready = true;
          onDispatch();
          await held;
          returned = true;
          return observed;
        } finally {
          onDispatch();
        }
      }
      if (claim && scope === "workaround") {
        onDispatch();
        return new Promise<never>((_, reject) => signal.addEventListener("abort", () => reject(signal.reason), { once: true }));
      }
      return checkBrowser(scope, signal);
    }, undefined, "scripted");
    t.after(app.close);
    const browser = await testBrowser(t);
    const open = async (url: string) => {
      const page = await browser.newPage({ locale: "en-US", viewport: { width: reverse ? 320 : 1280, height: 840 } });
      page.setDefaultTimeout(approvalLimit);
      page.on("pageerror", error => errors.push(error.name));
      page.on("request", r => {
        if (new URL(r.url()).origin !== url) errors.push("unexpected request");
        if (r.method() !== "POST") return;
        const action = r.postDataJSON()[0];
        if (url === app.url) actions.push(action);
        else {
          localActions.push(action);
          if (action === "choose") calls++;
        }
      });
      await page.goto(url);
      return page;
    };
    const host = await open(app.url);
    const pages = new Map<Member, Page>();
    const review = stoppedReview();
    let saved = "", late: (() => Promise<void>) | undefined;
    for (const name of [writer, checker] as const) {
      const service = installed ? await (await import("./fixtures/installed-device.ts")).installedDevice(name)
        : await startOwners(0, undefined, undefined, "scripted", {
          name, mode: "rehearsal", confirm: async () => false,
          async choose(_, input, _signal, count) {
            count();
            const wait = claim && input.scope === "workaround" && (name === checker || claim === "unclaimed");
            return { turn: input.turn, choice: wait ? "wait" : "offer" };
          },
        });
      t.after(service.close);
      const page = await open(service.url);
      pages.set(name, page);
      if (installed) await page.locator('#clientStatus[data-state="found"]').waitFor();
      await page.click("#" + name);
      const hold = (proof: string, deliver: () => Promise<void>) => { saved = proof; late = deliver; };
      await select(page, name, host, name === member && outgoing ? { holdWithdrawal: hold } : {});
      await page.locator("#folderKey").waitFor({ state: "attached" });
      await select(host, name, page, claim || active ? {} : { stoppedReview: review.hold(name),
        ...(name === member && !outgoing && { stopReceipt: hold }) });
      await host.locator("#unlink" + name).waitFor();
    }
    const signer = pages.get(member)!, other = pages.get(member === writer ? checker : writer)!;
    const tester = pages.get(checker)!;
    await host.click("#start");
    await pages.get(writer)!.click("#join");
    await host.getByText(/joined. Waiting/).waitFor();
    await tester.click("#join");
    await tester.click("#allow");
    await tester.locator("#allow").waitFor({ state: "detached" });
    if (active) {
      approval.waitMs = elapsed();
      const allow = tester.locator("#allow");
      await allow.waitFor({ state: "visible" });
      approval.visibleMs = elapsed();
      const remaining = approvalLimit - (approval.visibleMs - approval.waitMs);
      assert.ok(remaining > 0);
      await allow.click({ timeout: remaining });
      await dispatched;
      assert.ok(ready && !cancelled, "The retest did not finish before withdrawal");
      let compareMs = 0;
      const reviewMs = await compareStoppedCheck(browser, host, pages, writer, checker, reverse, "checker", writer, async () => {
        const original = await outcome(host);
        assert.ok(cancelled && !returned);
        const before = actions.length, start = performance.now();
        release();
        await new Promise<void>(resolve => setImmediate(resolve));
        assert.ok(returned);
        await host.click("#checkStopped");
        const match = host.locator('#stoppedResult[data-status="same"]');
        assert.match(await match.innerText(), reverse ? /复测结果仍未确认/ : /retest still has no confirmed result/);
        compareMs = Math.ceil(performance.now() - start);
        assert.deepEqual(actions.slice(before), ["report"]);
        if (!installed) {
          const labels = { draft: ["Draft", "起草"], clean: ["First launch", "首次启动"],
            challenge: ["Challenge", "质疑"], workaround: ["Retest", "设置后复测"] } as const;
          for (const step of [...Object.keys(labels), "multiple", "mixed"]) {
            const count = actions.length;
            const changed = step === "multiple" ? { clean: null, workaround: null }
              : step === "mixed" ? { workaround: null } : { [step]: "untrusted-replacement" };
            await host.route("**/room", route => route.fulfill({ json: { ...original,
              ...(step === "mixed" && { verifiedDeliveries: 1 }),
              contributors: { ...original.contributors, ...changed } } }), { times: 1 });
            await host.click("#checkStopped");
            const warning = host.locator('#stoppedResult[data-status="different"]');
            const text = await warning.innerText();
            if (step === "multiple" || step === "mixed") assert.doesNotMatch(text, /Mira|Jules/);
            else {
              assert.ok(text.includes(labels[step as keyof typeof labels][Number(reverse)]!));
              assert.ok(text.includes(step === "draft" ? writer : checker));
            }
            assert.doesNotMatch(await host.innerText("#main"), /untrusted-replacement/);
            assert.deepEqual(actions.slice(count), ["report"]);
            assert.ok(await host.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          }
        }
        assert.deepEqual(await outcome(host), original);
        assert.equal(await host.locator("#allow,#accept,#request").count(), 0);
      });
      const report = await outcome(host);
      assert.equal(report.phase, "stopped");
      assert.deepEqual([report.withdrawals, report.verifiedDeliveries, report.checks.missing], [1, 0, 1]);
      assert.equal(report.checks.clean.observed, "run/42");
      assert.equal(report.checks.workaround.started, 1);
      assert.equal(report.checks.workaround.unresolved, true);
      assert.equal(report.contributors.workaround, Number(!reverse));
      assert.equal(report.checkClaim, undefined);
      assert.equal(ownerField([report]).summary.verified, 0);
      assert.equal(actions.filter(action => action === "withdraw").length, 1);
      assert.deepEqual(launches, ["clean", "workaround"]);
      assert.equal(calls, 4);
      assert.deepEqual(errors, []);
      t.diagnostic(JSON.stringify({ writer, checker, installed, calls, launches, reviewMs, compareMs, returned, elapsedMs: Math.ceil(performance.now() - started) }));
      return;
    }
    if (claim) {
      const reviewMs = await compareClaim(browser, host, pages, writer, checker, claim, dispatched);
      const report = await outcome(host);
      const launched = claim === "interrupted";
      assert.deepEqual(report.checkClaim, launched ? undefined :
        { scope: "workaround", member: claim === "unclaimed" ? null : Number(reverse) });
      assert.equal(report.contributors.workaround, launched ? 0 : null);
      assert.equal(report.checks.workaround.unresolved, launched);
      assert.equal(report.checks.missing, 1);
      assert.equal(ownerField([report]).summary.verified, 0);
      assert.deepEqual(launches, launched ? ["clean", "workaround"] : ["clean"]);
      assert.equal(actions.filter(action => action === "withdraw").length, 1);
      assert.equal(calls, 5);
      assert.deepEqual(errors, []);
      t.diagnostic(JSON.stringify({ claim, calls, launches, reviewMs, elapsedMs: Math.ceil(performance.now() - started) }));
      return;
    }
    await tester.locator("#allow").waitFor();
    await signer.click(deny ? "#deny" : "#stop");
    let handoff = 0;
    if (outgoing) {
      await signer.locator('#relayNotice[data-transfer="saved"]').waitFor({ timeout: 5000 });
      assert.equal(actions.includes("withdraw"), false);
      assert.equal(await host.locator("#showReceipt" + member).count(), 0);
      assert.equal(await signer.locator("#output,#stop,#verified,#withdrawalCopy").count(), 0);
      assert.ok(late && saved);
      handoff = performance.now();
      await signer.click("#missingStopReceipt summary");
      await signer.click("#showWithdrawal");
      assert.ok(await signer.inputValue("#withdrawalCopy") === saved);
      await signer.click("#showWithdrawal");
      assert.equal(await signer.locator("#withdrawalCopy").count(), 0);
      if (reverse) await signer.click("#language");
      await signer.click("#showWithdrawal");
      assert.ok(await signer.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const code = await signer.inputValue("#withdrawalCopy");
      assert.ok(code === saved);
      await host.click("#withdrawLabel");
      await host.fill("#withdrawCode", code);
      await host.click("#withdrawNow");
      await signer.locator("#verified").waitFor({ timeout: 5000 });
    }
    await other.locator("#deviceStopped").waitFor({ timeout: 5000 });
    assert.ok(late && saved);
    const counts = [...actions], localCounts = [...localActions];
    const begin = handoff || performance.now();
    if (!outgoing) {
      await signer.locator("#awaitReceipt").waitFor();
      if (deny) assert.equal(await signer.locator("#showWithdrawal").count(), 0);
      const receipt = "#" + (deny ? "denial" : "receipt") + member;
      assert.match(await other.innerText("#deviceStopped"), /does not confirm a withdrawal by you/);
      assert.match(await other.innerText("#stopCost"), /No paid calls/);
      assert.match(await signer.innerText("#title"), deny ? /Awaiting denial receipt/ : /Awaiting withdrawal receipt/);
      assert.equal(await other.locator("#verified,#verifyReceipt,#stop").count(), 0);
      assert.equal(await host.locator(receipt).count(), 0);
      assert.equal(await signer.locator("#output").count(), 0);
      await host.click("#showReceipt" + member);
      const proof = await host.inputValue(receipt);
      assert.ok(proof === saved);
      await host.click("#showReceipt" + member);
      assert.equal(await host.locator(receipt).count(), 0);
      assert.equal(await host.locator("[id^=showReceipt]").count(), 1);
      await signer.click("#missingStopReceipt summary");
      const verify = async (text: string) => {
        await signer.fill("#receiptCode", text);
        await signer.click("#verifyReceipt");
      };
      await verify((proof[0] === "0" ? "1" : "0") + proof.slice(1));
      await signer.locator("#error").waitFor();
      assert.equal(await signer.inputValue("#receiptCode"), "");
      assert.ok(await signer.isHidden("#verified"));
      await signer.fill("#receiptCode", arrivesWhileTyping ? proof.slice(0, 10) : proof);
      if (reverse) {
        await signer.click("#language");
        await other.click("#language");
        assert.match(await other.innerText("#deviceStopped"), /不能证明你已撤回授权/);
        assert.ok(await signer.isVisible("#verifyReceipt"));
        assert.ok(await signer.inputValue("#receiptCode") === proof);
      }
      assert.ok(await signer.isVisible("#folderStatus"));
      assert.ok(await host.isVisible("#unlink" + member));
      assert.ok(await signer.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (arrivesWhileTyping) await late();
      else await signer.click("#verifyReceipt");
    }
    await signer.locator("#verified").waitFor({ timeout: 5000 });
    if (outgoing) {
      assert.equal(actions.filter(action => action === "withdraw").length, 1);
      assert.equal(await signer.locator("#withdrawalCopy,#showWithdrawal").count(), 0);
      assert.equal(await host.inputValue("#withdrawCode"), "");
    }
    const verifyMs = Math.ceil(performance.now() - begin);
    if (!arrivesWhileTyping) await late();
    await sleep(600);
    assert.ok(await signer.isVisible("#verified"));
    assert.match(await signer.innerText("#stopCost"), /No paid calls|没有付费调用/);
    assert.equal(await signer.locator("#output,#receiptCode,#missingStopReceipt,#stop").count(), 0);
    assert.ok(await signer.isHidden("#error"));
    assert.ok(verifyMs < 5000);
    assert.deepEqual(actions, counts);
    assert.deepEqual(localActions, localCounts);
    assert.equal(calls, 4);
    const report = await outcome(host);
    assert.equal(report.phase, "stopped");
    assert.equal(report.withdrawals, Number(!deny));
    assert.equal(report.checks.clean.observed, "run/42");
    assert.equal(report.checks.missing, 1);
    assert.equal(report.verifiedDeliveries, 0);
    assert.doesNotMatch(JSON.stringify(report), /receipt|[a-f0-9]{64}/i);
    assert.equal(report.decisions.turns, calls);
    const comparison = await review.compare(browser, host, pages, writer, checker, reverse, scenario === "outgoing-writer");
    assert.deepEqual(actions, [...counts, "report", ...(comparison.matched ? ["playback"] : [])]);
    assert.deepEqual(localActions, localCounts);
    assert.deepEqual(launches, ["clean"]);
    assert.deepEqual(errors, []);
    t.diagnostic(JSON.stringify({ scenario, member, installed, calls, verifyMs, comparison, elapsedMs: Math.ceil(performance.now() - started) }));
  });
}
