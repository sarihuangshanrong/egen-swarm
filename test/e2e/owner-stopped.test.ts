import test from "node:test";
import assert from "node:assert/strict";
import { stopCases, claimCases, stopInterruption, type StopStep } from "./fixtures/device-exchanges.ts";
import { compareClaim, compareStoppedCheck, compareExpiredCheck, stoppedReview } from "./fixtures/stopped-review.ts";
import { outcome, select } from "./fixtures/device-pages.ts";
import { setTimeout as sleep } from "node:timers/promises";
import type { Page } from "playwright-core";
import { scriptedBrowser } from "./fixtures/test-browser.ts";
import { startOwners } from "../../scripts/owners.ts";
import { checkBrowser, type BrowserMilestones } from "../../scripts/desk-browser.ts";
import { ownerField } from "../../scripts/owner-field.ts";
import type { Member } from "../../scripts/owner-choices.ts";

const installed = process.env.EGEN_TEST_INSTALLED_DEVICES === "1";

for (const scenario of [...stopCases, ...(installed ? [] : claimCases)]) {
  const claim = claimCases.find(item => item === scenario);
  const active = scenario === "active" || scenario === "active-reverse";
  const first = scenario.startsWith("first-result");
  const expiry = scenario.startsWith("expired-reply");
  const limit = installed && expiry ? 180_000 : 65_000;
  const selected = expiry || scenario.startsWith("selected-reply");
  const reply = selected || scenario.startsWith("second-reply");
  const gap = first || reply;
  test((gap ? "Approval or observation gap / " : active ? "Active retest withdrawal / " : claim ? "Public check claim / " : "Private stop receipt / ") + scenario, { skip: process.platform !== "darwin", timeout: limit }, async t => {
    const started = performance.now();
    let step: StopStep | undefined = "setup";
    t.after(() => { if (step) t.diagnostic(stopInterruption(scenario, step)); });
    const outgoing = scenario.startsWith("outgoing-");
    const reverse = scenario.endsWith("checker") || scenario.endsWith("-reverse"), deny = scenario === "deny";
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
    t.after(() => {
      if (active || step) t.diagnostic(JSON.stringify({ writer, checker, installed, approval, browserMs, retestMs, launches, calls }));
    });
    let release!: () => void, ready = false, cancelled = false, returned = false;
    const held = new Promise<void>(resolve => { release = resolve; });
    if (active || first) t.after(release);
    const app = await startOwners(0, async (scope, signal) => {
      launches.push(scope);
      if (scope === "clean") approval.dispatchMs = elapsed();
      if (!first && scope === "clean") {
        try {
          const result = await checkBrowser(scope, signal, browserMs);
          approval.returnedMs = elapsed();
          return result;
        } catch (error) {
          approval.failedMs = elapsed();
          throw error;
        }
      }
      if ((first && scope === "clean") || (active && scope === "workaround")) {
        // Delay only delivery. A browser that has finished can no longer be stopped.
        // A check deadline can precede browser teardown. Wake the test on
        // cancellation too, without treating it as a completed observation.
        signal.addEventListener("abort", () => { cancelled = true; onDispatch(); }, { once: true });
        try {
          const observed = await checkBrowser(scope, signal, first ? browserMs : retestMs);
          assert.equal(observed, first ? "empty-offline" : "cached-offline");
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
    step = "launch Chrome";
    const browser = await scriptedBrowser(t);
    const open = async (url: string, role: "requester" | Member) => {
      step = `${role} tab`;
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
      step = `${role} load`;
      await page.goto(url);
      return page;
    };
    const host = await open(app.url, "requester");
    const pages = new Map<Member, Page>();
    const review = stoppedReview();
    let saved = "", late: (() => Promise<void>) | undefined;
    for (const name of [writer, checker] as const) {
      step = `${name} service`;
      const service = installed ? await (await import("./fixtures/installed-device.ts")).installedDevice(name, limit + 5000)
        : await startOwners(0, undefined, undefined, "scripted", {
          name, mode: "rehearsal", confirm: async () => false,
          async choose(_, input, _signal, count) {
            count();
            const wait = claim && input.scope === "workaround" && (name === checker || claim === "unclaimed");
            return { turn: input.turn, choice: wait ? "wait" : "offer" };
          },
        });
      t.after(service.close);
      const page = await open(service.url, name);
      step = `${name} key`;
      pages.set(name, page);
      if (installed) await page.locator('#clientStatus[data-state="found"]').waitFor();
      await page.click("#" + name);
      const hold = (proof: string, deliver: () => Promise<void>) => { saved = proof; late = deliver; };
      step = `${name} folder write`;
      await select(page, name, host, reply && name === checker ? {
        holdAnswer(send) { assert.equal(late, undefined); late = send; },
      } : name === member && outgoing ? { holdWithdrawal: hold } : {});
      await page.locator("#folderKey").waitFor({ state: "attached" });
      step = `${name} folder read`;
      await select(host, name, page, claim || active || gap ? {} : { stoppedReview: review.hold(name),
        ...(name === member && !outgoing && { stopReceipt: hold }) });
      await host.locator("#unlink" + name).waitFor();
    }
    const signer = pages.get(member)!, other = pages.get(member === writer ? checker : writer)!;
    const tester = pages.get(checker)!;
    step = "enrollment";
    await host.click("#start");
    await pages.get(writer)!.click("#join");
    await host.getByText(/joined. Waiting/).waitFor();
    await tester.click("#join");
    step = "first approval";
    await tester.click("#allow");
    await tester.locator("#allow").waitFor({ state: "detached" });
    step = "second approval";
    if (gap) {
      if (first) {
        await dispatched;
        assert.ok(ready && !cancelled && !returned);
      } else {
        await tester.click("#allow");
        await tester.locator('#relayNotice[data-transfer="saved"]').waitFor();
        assert.ok(late);
      }
      if (reverse) for (const page of [host, tester]) await page.click("#language");
      for (const page of [host, tester]) assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.ok(await tester.isVisible("#stop"));
      assert.equal(await tester.locator("#allow,#deny").count(), 0);
      const face = checker === "Mira" ? "#leftFaceState" : "#rightFaceState";
      if (first) {
        const running = host.locator('#awaitingRoom[data-running="clean"]');
        assert.match(await running.innerText(), reverse ? /结果未返回.*仍可撤回/ : /No result yet.*withdraw/);
        assert.equal(await host.innerText(face), reverse ? "检查中" : "Checking");
        assert.doesNotMatch(await host.innerText("#main .decision"), /run\/42/);
      } else {
        assert.match(await tester.innerText("#relayNotice"), reverse ? /确认是否送达/ : /Check delivery/);
        assert.equal(await host.innerText(face), reverse ? "等待签名回复" : "Awaiting reply");
        const invite = host.locator('#main [data-step="claim"]');
        assert.equal(await invite.getAttribute("data-member"), checker);
        assert.match(await invite.innerText(), reverse ? /等待签名回复.*未启动.*送达/s : /Waiting for a signed reply.*not started.*delivery/s);
        assert.equal(await host.locator("#awaitingRoom").count(), 0);
      }
      let pasted = "";
      if (selected) {
        await tester.click("#showReply");
        await host.click("#manualCheck");
        pasted = await tester.inputValue("#output");
        assert.ok(pasted.length > 6);
        const field = host.locator("#reply");
        await field.fill(pasted);
        await field.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(2, 6, "backward"));
        assert.ok(await field.evaluate((el: HTMLTextAreaElement) =>
          el === document.activeElement && el.selectionStart === 2 && el.selectionEnd === 6));
        assert.ok(await host.isVisible("#submit"));
      }
      const cleared = async () => {
        assert.equal(await host.locator("#reply,#submit,#manualCheck,#request,#accept").count(), 0);
        assert.ok(await host.evaluate(code =>
          [...document.querySelectorAll<HTMLTextAreaElement | HTMLInputElement>("textarea,input")]
            .every(el => !el.value.includes(code)), pasted));
      };
      let expiredReview: Buffer | undefined;
      if (expiry) {
        step = "expiry";
        const deadline = JSON.parse(await host.inputValue("#request"))[5];
        if (!installed) await host.clock.setFixedTime(new Date(deadline + 1));
        const start = performance.now();
        await host.locator("#deadline").getByText(reverse ? "检查授权已过期" : "Check expired").waitFor({
          timeout: installed ? 123_000 : 3000,
        });
        const lag = installed ? Date.now() - deadline : Math.ceil(performance.now() - start);
        t.diagnostic(JSON.stringify({ expiry: scenario, installed, lag, canSubmit: await host.isVisible("#submit"),
          retained: await host.isVisible("#reply"), elapsedMs: elapsed() }));
        assert.ok(lag >= 0 && lag <= 3000);
        await cleared();
        assert.equal(await host.locator("#manualNotice").count(), 0);
        // Moving a fast device clock back must not resurrect the old input.
        if (!installed) await host.clock.setFixedTime(new Date());
        await late!();
        await host.evaluate(() => window.dispatchEvent(new Event("focus")));
        await sleep(600);
        expiredReview = await compareExpiredCheck(browser, host, tester, checker, reverse, installed, cleared);
        assert.equal(actions.filter(action => action === "reply").length, 3);
        assert.deepEqual(launches, ["clean"]);
      }
      step = "review";
      let lateMs = 0;
      const reviewMs = await compareStoppedCheck(browser, host, pages, writer, checker, reverse,
        first ? "first" : "approval", checker, async () => {
          const original = await outcome(host);
          const before = actions.length, start = performance.now();
          if (first) {
            assert.ok(cancelled && !returned);
            release();
            await new Promise<void>(resolve => setImmediate(resolve));
            assert.ok(returned);
          } else if (!expiry) {
            if (selected) await cleared();
            await late!();
          }
          await host.evaluate(() => window.dispatchEvent(new Event("focus")));
          await sleep(600);
          if (selected) {
            for (const language of reverse ? ["en", "zh"] : ["zh", "en"]) {
              await host.click("#language");
              assert.equal(await host.getAttribute("html", "lang"), language);
              await cleared();
            }
          }
          assert.deepEqual(actions.slice(before), []);
          assert.deepEqual(await outcome(host), original);
          lateMs = Math.ceil(performance.now() - start);
        }, expiredReview);
      step = "report";
      const report = await outcome(host);
      assert.equal(report.phase, "stopped");
      assert.equal(report.withdrawals, 1);
      assert.equal(report.checks.clean.observed, first ? null : "run/42");
      assert.equal(report.checks.clean.unresolved, first);
      assert.equal(report.checks.workaround.started, 0);
      assert.equal(report.checks.missing, first ? 2 : 1);
      assert.equal(report.draft.challenged, reply);
      assert.equal(report.verifiedDeliveries, 0);
      assert.equal(ownerField([report]).summary.verified, 0);
      assert.deepEqual(launches, ["clean"]);
      assert.equal(actions.filter(action => action === "withdraw").length, 1);
      if (selected) assert.equal(actions.filter(action => action === "reply").length, 3);
      assert.equal(calls, first ? 3 : 4);
      assert.deepEqual(errors, []);
      step = undefined;
      t.diagnostic(JSON.stringify({ gap: scenario, installed, calls, launches, missing: report.checks.missing,
        reviewMs, lateMs, elapsedMs: elapsed() }));
      return;
    }
    if (active) {
      approval.waitMs = elapsed();
      const allow = tester.locator("#allow");
      await allow.waitFor({ state: "visible" });
      approval.visibleMs = elapsed();
      step = "second approval click";
      const remaining = approvalLimit - (approval.visibleMs - approval.waitMs);
      assert.ok(remaining > 0);
      await allow.click({ timeout: remaining });
      step = "retest";
      await dispatched;
      assert.ok(ready && !cancelled, "The retest did not finish before withdrawal");
      step = "review";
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
      step = "report";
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
      step = undefined;
      t.diagnostic(JSON.stringify({ writer, checker, installed, calls, launches, reviewMs, compareMs, returned, elapsedMs: Math.ceil(performance.now() - started) }));
      return;
    }
    if (claim) {
      step = "claim";
      const reviewMs = await compareClaim(browser, host, pages, writer, checker, claim, dispatched);
      step = "report";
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
      step = undefined;
      t.diagnostic(JSON.stringify({ claim, calls, launches, reviewMs, elapsedMs: Math.ceil(performance.now() - started) }));
      return;
    }
    await tester.locator("#allow").waitFor();
    step = "receipt";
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
    step = "report";
    const report = await outcome(host);
    assert.equal(report.phase, "stopped");
    assert.equal(report.withdrawals, Number(!deny));
    assert.equal(report.checks.clean.observed, "run/42");
    assert.equal(report.checks.missing, 1);
    assert.equal(report.verifiedDeliveries, 0);
    assert.doesNotMatch(JSON.stringify(report), /receipt|[a-f0-9]{64}/i);
    assert.equal(report.decisions.turns, calls);
    step = "review";
    const comparison = await review.compare(browser, host, pages, writer, checker, reverse, scenario === "outgoing-writer");
    assert.deepEqual(actions, [...counts, "report", ...(comparison.matched ? ["playback"] : [])]);
    assert.deepEqual(localActions, localCounts);
    assert.deepEqual(launches, ["clean"]);
    assert.deepEqual(errors, []);
    step = undefined;
    t.diagnostic(JSON.stringify({ scenario, member, installed, calls, verifyMs, comparison, elapsedMs: Math.ceil(performance.now() - started) }));
  });
}
