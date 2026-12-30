import { owner } from "../fixtures/owner-field.ts";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Page } from "playwright-core";
import { launchChrome } from "../../scripts/chrome.ts";
import { activityInterruption, type ActivityStep, signerCases, signerInterruption, type SignerStep } from "./fixtures/device-exchanges.ts";
import { checkProgress } from "./fixtures/check-progress.ts";
import { outcome as savedOutcome } from "./fixtures/device-pages.ts";
import { scriptedBrowser } from "./fixtures/test-browser.ts";
import { DecisionFailure } from "../../scripts/desk-model.ts";
import { deskUsage } from "../../scripts/desk-usage.ts";
import { zcodeModel } from "../../src/magpie.ts";
import { startOwners } from "../../scripts/owners.ts";
import { readerKit } from "../../scripts/prepare-readers.ts";
import { compareOwners, ownerField, reviewedField } from "../../scripts/owner-field.ts";
import { caseId } from "../../scripts/owner-observations.ts";
import { checkBrowser } from "../../scripts/desk-browser.ts";

test("Scripted owner pages discard state between tests on the same origin",
  { skip: process.platform !== "darwin", timeout: 15_000 }, async t => {
    const url = "http://127.0.0.1/fixture";
    let prior: Page | undefined;
    for (const pass of ["seed", "revisit"]) {
      await t.test(pass, async child => {
        const browser = await scriptedBrowser(child);
        const page = await browser.newPage();
        await page.route(url, route => route.fulfill({ contentType: "text/html", body: "<title>Room</title>" }));
        await page.goto(url);
        if (pass === "seed") {
          prior = page;
          await page.evaluate(() => {
            localStorage.setItem("room", "first");
            document.cookie = "role=first";
          });
          assert.deepEqual(await page.evaluate(() => [localStorage.getItem("room"), document.cookie]), ["first", "role=first"]);
        } else {
          assert.ok(prior && prior.isClosed());
          const chrome = page.context().browser()!;
          assert.ok(chrome === prior.context().browser());
          assert.equal(chrome.contexts().length, 1);
          assert.deepEqual(await page.evaluate(() => [localStorage.getItem("room"), document.cookie]), [null, ""]);
        }
      });
    }
  });

for (const outcome of ["accept", "deny", "wait", "interrupted", "pause", "specific", "both", "no-check", "solo", "solo-reverse", "incomplete", "unusable", "earlier", "earlier-reverse", "double"] as const) {
  test("Requester invites a volunteer after a lost reply / " + outcome,
    { skip: process.platform !== "darwin", timeout: 30_000 }, async t => {
      const double = outcome === "double";
      const earlier = outcome === "earlier" || outcome === "earlier-reverse" || double;
      const pause = outcome === "pause" || outcome === "both";
      const incomplete = outcome === "incomplete" || outcome === "unusable";
      const solo = outcome === "solo" || outcome === "solo-reverse" || incomplete;
      const specific = outcome === "specific" || outcome === "both" || outcome === "no-check" || solo;
      const accepts = outcome === "accept" || pause || outcome === "specific" || solo;
      const two = earlier || outcome === "wait" || pause || (specific && !solo);
      const reverse = double || outcome === "earlier-reverse" || outcome === "deny" || pause || outcome === "solo-reverse" || incomplete, width = reverse ? 320 : 1280;
      let confirmation = "";
      const a = owner("Mira"), b = owner("Jules");
      const [writer, peer] = reverse ? [b, a] as const : [a, b] as const;
      const checks: string[] = [], decisions: string[] = [];
      const app = await startOwners(0, async scope => {
        checks.push(scope);
        if (scope === "workaround" && outcome === "interrupted") throw new Error("Private failure");
        return scope === "clean" ? "empty-offline" : "cached-offline";
      }, {
        async confirm(prompt) { confirmation = prompt; return true; },
        engine(invitation) {
          assert.equal(invitation, specific ? "specific" : "opening");
          return { remoteModel: zcodeModel, ...(invitation === "specific" && { invitation }), usage: deskUsage(async () => ""), async choose(runtime, input, _signal, count) {
            count();
            decisions.push(runtime + "/" + input.scope);
            if (earlier && input.scope === "draft" && runtime === (reverse ? "openclaw" : "hermes")) {
              throw new DecisionFailure("exchange");
            }
            if (double && input.scope === "workaround") throw new DecisionFailure("choice");
            if (incomplete && input.scope === "workaround") {
              throw new DecisionFailure(outcome === "unusable" ? "choice" : "exchange");
            }
            const wait = outcome === "no-check" ? input.scope === "clean"
              : !pause && input.scope === "workaround" && (outcome !== "specific" || runtime === "hermes");
            return { turn: input.turn, choice: wait ? "wait" : "offer" };
          } };
        },
      });
      t.after(app.close);
      const browser = await scriptedBrowser(t);
      const host = await browser.newPage({ locale: "en-US", viewport: { width, height: 844 } });
      host.setDefaultTimeout(5000);
      const actions: string[] = [];
      host.on("request", r => { if (r.method() === "POST") actions.push(r.postDataJSON()[0]); });
      await host.goto(app.url);
      await host.fill("#a", a.pin);
      await host.fill("#b", b.pin);
      await host.check("#use" + peer.name);
      assert.ok(await host.isHidden("#retestOption"));
      assert.ok(await host.isVisible("#specificOption"));
      assert.match(await host.innerText("#specificOption"), new RegExp(peer.name));
      assert.doesNotMatch(await host.innerText("#specificOption"), new RegExp(writer.name));
      if (two) {
        await host.check("#use" + writer.name);
        assert.ok(await host.isVisible("#retestOption"));
        assert.equal(await host.isChecked("#retestOnRequest"), false);
      }
      if (specific) {
        assert.ok(await host.isVisible("#specificOption"));
        assert.equal(await host.isChecked("#specificInvitation"), false);
        await host.check("#specificInvitation");
        await host.uncheck("#use" + peer.name);
        assert.equal(await host.isHidden("#specificOption"), solo);
        await host.check("#use" + peer.name);
        assert.equal(await host.isChecked("#specificInvitation"), false);
        await host.check("#specificInvitation");
        await host.click("#language");
        assert.match(await host.innerText("#specificOption"), /所有者批准后/);
        assert.ok(await host.isChecked("#specificInvitation"));
        await host.click("#language");
        assert.ok(await host.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
      if (pause) {
        await host.check("#retestOnRequest");
        await host.uncheck("#useMira");
        assert.equal(await host.isChecked("#retestOnRequest"), false);
        await host.check("#useMira");
        if (specific) await host.check("#specificInvitation");
        await host.check("#retestOnRequest");
        await host.click("#language");
        assert.equal(await host.isChecked("#retestOnRequest"), true);
        assert.match(await host.innerText("#retestOption"), /复测前先暂停/);
        await host.click("#language");
        assert.ok(await host.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
      await host.click("#start");
      const submit = async (text: string) => {
        await host.fill("#reply", text);
        await host.click("#submit");
      };
      const stops = new Map<string, string>();
      for (const person of [writer, peer]) {
        const selector = "#invite" + person.name;
        const invitation = await host.inputValue(selector);
        if (double) stops.set(person.name, person.stop(invitation));
        assert.equal(JSON.parse(invitation)[4]?.[4], specific && (!solo || person === peer) ? "specific" : undefined);
        await submit(person.enroll(invitation));
        await host.locator(selector).waitFor({ state: "detached" });
      }
      if (solo) {
        assert.ok(confirmation.includes(peer.name) && !confirmation.includes(writer.name));
        assert.ok(decisions.every(turn => turn.startsWith(peer === a ? "openclaw/" : "hermes/")));
      }
      assert.equal(confirmation.includes("Both retest decisions"), pause);
      assert.equal(confirmation.includes("separate owner approval"), specific);
      assert.equal(await host.locator("#specificMode").count(), Number(specific));
      if (outcome === "no-check") {
        await host.click("#clarify");
        await host.locator('[data-invitation="clean"]').waitFor();
        assert.match(await host.innerText("#gap"), /No one took the first check.*browser never ran.*no draft/);
        await host.click("#language");
        assert.match(await host.innerText("#gap"), /首次检查仍无人认领.*浏览器未启动/);
        assert.equal(await host.locator("#clarify,#request,#accept").count(), 0);
        assert.equal(decisions.length, 4);
        assert.deepEqual(checks, []);
        return;
      }
      const signed = peer.allow(await host.inputValue("#request"));
      const lose = (action: string) => host.evaluate(expected => {
        const original = window.fetch;
        window.fetch = async (...args) => {
          const response = await original(...args);
          if (JSON.parse(String(args[1]?.body))[0] !== expected || !response.ok) return response;
          window.fetch = original;
          await response.arrayBuffer();
          throw new TypeError("Lost response");
        };
      }, action);
      await lose("reply");
      await submit(signed);
      await host.click("#recover");
      if (earlier) {
        await host.locator("#gap").waitFor();
        assert.equal(await host.innerText("#confirmedCheck strong"), peer.name);
        assert.match(await host.innerText("#confirmedCheck"), /first launch failed offline.*run\/42/s);
        if (double) {
          const lines = host.locator("#decisionIssue p");
          assert.equal(await lines.count(), 2);
          assert.match(await lines.first().innerText(), /^Draft · No complete, valid model reply × 1$/);
          assert.match(await lines.last().innerText(), /^Retest · Model replied.*no valid offer or wait × 1$/);
          assert.match(await host.innerText("#gap"), /decision was incomplete.*never started/i);
          await host.click("#language");
          assert.match(await lines.last().innerText(), /^复测 · 模型已回复/);
          assert.ok(await host.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          const report = await savedOutcome(host);
          assert.equal(report.decisions.failed, 2);
          assert.equal(report.phase, "failed");
          await host.click("#withdrawLabel");
          await host.fill("#withdrawCode", stops.get(peer.name)!);
          await lose("withdraw");
          await host.click("#withdrawNow");
          await host.click("#recover");
          await host.locator("#withdrawalSummary").waitFor();
          assert.match(await host.innerText("#main"), /前私下发回回执/);
          assert.match(await host.innerText("#withdrawalSummary"), /Mira.*run\/42.*复测没有启动.*两位所有者重新授权/s);
          assert.equal(await host.locator("#decisionIssue p").count(), 2);
          assert.equal(await host.locator("#accept,#submit,#request,#clarify").count(), 0);
          assert.ok(await host.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          const first = await host.inputValue("#receipt" + peer.name);
          await host.click("#language");
          assert.match(await host.innerText("#withdrawalSummary"), /Mira.*run\/42.*retest never started.*fresh consent from both owners/s);
          await host.click("#withdrawLabel");
          await host.fill("#withdrawCode", stops.get(writer.name)!);
          await host.click("#withdrawNow");
          await host.locator("#receipt" + writer.name).waitFor();
          assert.equal(await host.inputValue("#receipt" + peer.name), first);
          assert.ok(await host.isHidden("#interrupt"));
          assert.match(await host.innerText("#recent"), /Draft · Task released. The room is stopped/);
          assert.doesNotMatch(await host.innerText("#recent"), /Open to volunteers/);
          await host.click("#language");
          assert.match(await host.innerText("#recent"), /起草 · 已释放任务，房间已停止/);
          const stopped = await savedOutcome(host);
          assert.equal(stopped.phase, "stopped");
          assert.equal(stopped.withdrawals, 2);
          assert.deepEqual(stopped.decisions, report.decisions);
          assert.deepEqual(stopped.checks, report.checks);
          assert.deepEqual(stopped.draft, report.draft);
          assert.equal(stopped.verifiedDeliveries, 0);
          assert.equal(actions.filter(a => a === "withdraw").length, 2);
          assert.doesNotMatch(JSON.stringify(stopped), /"issues"|exchange|choice|receipt|[a-f0-9]{64}/i);
          assert.doesNotMatch(JSON.stringify(report), /"issues"|exchange|choice/);
          assert.equal(report.checks.missing, 1);
          assert.equal(report.verifiedDeliveries, 0);
          assert.deepEqual(checks, ["clean"]);
          assert.equal(decisions.length, 4);
          return;
        }
        assert.match(await host.innerText("#decisionIssue"), /^Draft · No complete, valid model reply × 1$/);
        assert.match(await host.innerText("#gap"), /first result still stands.*No one claimed the retest/);
        assert.match(await host.innerText("#main h2:first-of-type"), /No further offers/);
        await host.click("#language");
        assert.equal(await host.innerText("#confirmedCheck strong"), peer.name);
        assert.match(await host.innerText("#confirmedCheck"), /首次离线启动失败/);
        assert.ok(await host.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        assert.match(await host.innerText("#decisionIssue"), /^起草 · 未收到完整有效的模型回复 × 1$/);
        assert.match(await host.innerText("#gap"), /首次检查结果仍有效.*复测尚未认领/);
        assert.deepEqual(checks, ["clean"]);
        assert.equal(decisions.length, 4);
        assert.equal(await host.locator("#accept,#request,#clarify").count(), 0);
        const report = await savedOutcome(host);
        assert.equal(report.decisions.failed, 1);
        assert.equal(report.checks.missing, 1);
        assert.equal(report.verifiedDeliveries, 0);
        assert.doesNotMatch(JSON.stringify(report), /"issues"|exchange/);
        return;
      }
      if (incomplete) {
        await host.locator("#gap").waitFor();
        assert.match(await host.innerText("#decisionIssue"), /^Retest · /);
        assert.match(await host.innerText("#gap"), /decision was incomplete.*never started/i);
        assert.match(await host.innerText("#decisionIssue"), outcome === "unusable"
          ? /Model replied.*no valid offer or wait × 1/ : /No complete, valid model reply × 1/);
        assert.equal(await host.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        assert.deepEqual(checks, ["clean"]);
        assert.equal(decisions.length, 3);
        assert.equal(await host.locator("#accept,#request,#clarify").count(), 0);
        await host.click("#language");
        assert.match(await host.innerText("#gap"), /决策未完成.*复测没有启动/);
        assert.match(await host.innerText("#decisionIssue"), outcome === "unusable"
          ? /模型已回复.*有效的认领或等待选择 × 1/ : /未收到完整有效的模型回复 × 1/);
        const failed = await savedOutcome(host);
        assert.doesNotMatch(JSON.stringify(failed), /"issues"|exchange|choice/);
        assert.equal(failed.decisions.failed, 1);
        assert.equal(failed.checks.missing, 1);
        assert.equal(failed.verifiedDeliveries, 0);
        return;
      }
      await host.locator("#clarify").waitFor();
      assert.equal(await host.locator("#decisionIssue").count(), 0);
      assert.deepEqual(checks, ["clean"]);
      assert.equal(await host.locator("[data-invitation]").count(), 0);
      assert.match(await host.innerText("#main .decision"), /run\/42.*Challenged v1/s);
      if (pause) {
        assert.equal(decisions.length, 3);
        assert.match(await host.innerText("#gap"), /Neither agent has been asked/);
        assert.match(await host.innerText("#evidence"), /two paid decisions/);
        const download = host.waitForEvent("download");
        await host.click("#playback");
        const file = await download;
        const dir = mkdtempSync(join(tmpdir(), "egen-paused-"));
        t.after(() => rmSync(dir, { recursive: true, force: true }));
        const path = join(dir, "paused.html");
        await file.saveAs(path);
        const prior = await browser.newPage({ viewport: { width, height: 844 } });
        prior.setDefaultTimeout(4000);
        await prior.context().setOffline(true);
        await prior.goto(pathToFileURL(path).href);
        const text = await prior.innerText(".savedWork");
        assert.match(text, /Paused by the requester/);
        assert.doesNotMatch(text, /No one volunteered|invited both agents/);
        await prior.close();
        assert.equal(decisions.length, 3);
      }
      await host.click("#language");
      if (pause) assert.match(await host.innerText("#evidence"), /最多 2 次/);
      await host.click("#clarify");
      const invite = host.locator('#main [data-invitation="workaround"]');
      await invite.waitFor();
      assert.match(await invite.innerText(), /请求人.*run\/42.*联网设置/s);
      assert.equal(await host.locator("#clarify,#accept").count(), 0);
      assert.deepEqual(checks, ["clean"]);
      assert.equal(actions.filter(action => action === "evidence").length, 1);
      assert.equal(actions.filter(action => action === "state").length, 1);
      assert.equal(decisions.length, two ? 5 : 3);
      assert.equal(new Set(decisions).size, decisions.length);
      if (outcome !== "wait") {
        const request = await host.inputValue("#request");
        assert.equal(JSON.parse(request)[3], "workaround");
        await submit(writer.allow(request, outcome === "deny" ? "deny" : "allow-once"));
        if (accepts) {
          await host.click("#accept");
          await host.locator("#outcomeMira").waitFor();
        } else if (outcome === "interrupted") {
          await host.locator("#interrupted").waitFor();
          assert.match(await invite.innerText(), /run\/42/);
          assert.match(await host.innerText("#main"), /尚未确认结果/);
        } else await host.locator("#request").waitFor({ state: "detached" });
      } else assert.equal(await host.locator("#request").count(), 0);
      assert.deepEqual(checks, accepts || outcome === "interrupted" ? ["clean", "workaround"] : ["clean"]);
      const download = host.waitForEvent("download");
      await host.click("#playback");
      const file = await download;
      const dir = mkdtempSync(join(tmpdir(), "egen-retest-"));
      t.after(() => rmSync(dir, { recursive: true, force: true }));
      const path = join(dir, "review.html");
      await file.saveAs(path);
      const saved = await browser.newPage({ viewport: { width, height: 844 } });
      saved.setDefaultTimeout(5000);
      await saved.context().setOffline(true);
      const requests: string[] = [];
      saved.on("request", req => requests.push(req.url()));
      const url = pathToFileURL(path).href;
      await saved.goto(url);
      const work = saved.locator(".savedWork");
      assert.match(await work.innerText(), /质疑初稿.*请求人向双方公开邀请补位/s);
      await saved.click("#language");
      const text = await work.innerText();
      assert.match(text, /Challenged v1.*Requester invited both agents.*run\/42/s);
      assert.equal(await work.locator(".retestPause").count(), Number(pause));
      const playback = await saved.innerText("body");
      assert.equal(playback.includes("Explicit invitation"), specific);
      assert.equal(playback.includes("Retest by invitation"), pause);
      if (accepts) assert.match(text, /invited both agents.*Tested after setup.*Accepted locally/s);
      else assert.doesNotMatch(text, /run\/43|v2/);
      if (outcome === "wait") {
        assert.match(text, /already invited/);
        assert.doesNotMatch(text, /If Invite volunteers/);
      }
      if (outcome === "deny") assert.match(text, /declined/);
      if (outcome === "interrupted") {
        assert.match(text, /No confirmed result/);
        assert.doesNotMatch(text, /Private failure/);
      }
      assert.equal(await work.locator("[data-invitation]").count(), 1);
      assert.equal(await saved.locator("button:visible").count(), 1);
      assert.ok(await saved.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(requests, [url]);
      assert.equal(decisions.length, two ? 5 : 3);
    });
}

test("Two browser signers control an isolated release task", { timeout: 90_000, skip: process.platform !== "darwin" }, async t => {
  const calls: string[] = [], errors: string[] = [];
  let confirmations = 0;
  const choices: string[] = [];
  let posts = 0, blocking = false;
  let pending!: () => void, finish!: () => void;
  const waiting = new Promise<void>(resolve => { pending = resolve; });
  const released = new Promise<void>(resolve => { finish = resolve; });
  t.after(() => finish());
  let delayReceipt = false, mismatch = false;
  const observations: { scope: string; returned: boolean; ms?: number }[] = [];
  let observed!: () => void, deliver!: () => void;
  const completed = new Promise<void>(resolve => { observed = resolve; });
  const delayedReceipt = new Promise<void>(resolve => { deliver = resolve; });
  t.after(() => deliver());
  const app = await startOwners(0, async (scope, signal) => {
    calls.push(scope);
    const start = performance.now();
    const observation: typeof observations[number] = { scope, returned: false };
    observations.push(observation);
    const result = await checkBrowser(scope, signal);
    observation.returned = true;
    observation.ms = Math.ceil(performance.now() - start);
    if (delayReceipt) {
      observed();
      await delayedReceipt;
    }
    return mismatch ? "cached-offline" : result;
  }, {
    async confirm(prompt) {
      assert.match(prompt, /Mira \/ openclaw, Jules \/ hermes/);
      return ++confirmations >= 2;
    },
    engine() {
      let reads = 0;
      const usage = deskUsage(async () => ++reads === 2 ? "" : "response_id,requested_model,provider,served_model,swapped,status,cost_usd\n"
        + choices.map(id => id + ",zcode/GLM-5.3-Flash,zcode,GLM-5.3-Flash,false,200,0.001").join("\n"));
      return { remoteModel: zcodeModel, usage, async choose(runtime, input, _signal, count) {
        count();
        choices.push(runtime + "-" + input.scope);
        const receipt = usage.begin();
        if (blocking) {
          if (choices.length === 2) pending();
          await released;
        } else receipt(choices.at(-1)!);
        return { turn: input.turn, choice: confirmations >= 3 && input.scope === "clean" && runtime === "hermes" ? "wait" : "offer" };
      } };
    },
  });
  const remote = await startOwners(0);
  t.after(async () => { await app.close(); await remote.close(); });
  const began = performance.now();
  const browser = await launchChrome();
  t.after(async () => {
    t.diagnostic("Closing signing browser at " + Math.ceil(performance.now() - began) + " ms");
    await browser.close();
  });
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
      if (JSON.parse(String(args[1]?.body))[0] === "activity") return fetch(...args);
      window.fetch = fetch;
      const response = await fetch(...args);
      if (!response.ok) return response;
      await response.arrayBuffer();
      throw new TypeError("Lost response");
    };
  });
  // Withdrawal settles the HTTP request even when the adapter is stuck.
  // Hold delivery to the tab separately to exercise a stale response.
  const holdReply = () => host.evaluate(() => {
    const original = window.fetch;
    Reflect.deleteProperty(window, "releaseReply");
    window.fetch = async (...args) => {
      window.fetch = original;
      const response = await original(...args);
      await new Promise<void>(resolve => Reflect.set(window, "releaseReply", resolve));
      return response;
    };
  });
  const releaseReply = async () => {
    await host.waitForFunction(() => !!Reflect.get(window, "releaseReply"));
    await host.evaluate(() => Reflect.get(window, "releaseReply")());
  };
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
  const save = async (phase: string, missing: number, verified = 0) => {
    const before = [posts, calls.length, choices.length], start = performance.now();
    const download = host.waitForEvent("download", { timeout: 9000 });
    await host.click("#report");
    const file = await download;
    assert.equal(file.suggestedFilename(), "egen-room-" + phase + ".json");
    const text = readFileSync((await file.path())!, "utf8");
    await file.delete();
    const elapsed = Math.ceil(performance.now() - start);
    assert.ok(elapsed < 9000);
    assert.doesNotMatch(text, /Mira|Jules|Owner-[AB]\b|[0-9a-f]{64}|ticket|message|event|signature|receipt|invite|prompt|token|MCowBQ/i);
    const data = JSON.parse(text);
    assert.equal(data.format, "egen.owner-room.v1");
    assert.equal(data.origin, "scripted");
    assert.equal(data.independentOwners, "unverified");
    assert.equal(data.phase, phase);
    assert.equal(data.checks.missing, missing);
    assert.equal(data.verifiedDeliveries, verified);
    assert.equal(data.draft.accepted, verified === 1);
    assert.equal(data.decisions.turns, choices.length);
    assert.equal(data.inference.attempts, choices.length);
    if (!verified) assert.equal(data.inference.usdPerVerifiedDelivery, null);
    assert.deepEqual([posts, calls.length, choices.length], [before[0]! + 1, before[1], before[2]]);
    t.diagnostic(JSON.stringify({ phase, exportMs: elapsed, verified, missing }));
    return data;
  };
  let previous = "";
  const rejectReceipt = async (page: Page, code: string) => {
    await page.fill("#receiptCode", code);
    await page.click("#verifyReceipt");
    await page.locator("#error").waitFor();
    assert.equal(await page.locator("#verified").count(), 0);
    assert.equal(await page.locator("#awaitReceipt").count(), 1);
  };
  const confirmReceipt = async (page: Page, outcome: string) => {
    const before = [posts, choices.length, calls.length];
    const code = await host.inputValue(outcome === "deny" ? "#denialJules" : page === a ? "#receiptMira" : "#receiptJules");
    assert.match(code, /^[a-f0-9]{128}$/);
    assert.ok(!(await host.innerText("#details")).includes(code));
    assert.equal(await page.locator("#verified").count(), 0);
    await rejectReceipt(page, (code.startsWith("0") ? "1" : "0") + code.slice(1));
    if (previous) await rejectReceipt(page, previous);
    previous = code;
    await page.fill("#receiptCode", code);
    await page.click("#language");
    assert.equal(await page.inputValue("#receiptCode"), code);
    const start = performance.now();
    await page.click("#verifyReceipt");
    await page.locator("#verified").waitFor();
    const elapsed = Math.ceil(performance.now() - start);
    assert.ok(elapsed < 9000);
    assert.equal(await page.locator("#output,#receiptCode,#stop").count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual([posts, choices.length, calls.length], before);
    t.diagnostic(JSON.stringify({ outcome, verifiedMs: elapsed, offlineFile: page === b && offline }));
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
  const snapshot = async (phase: string, expected: RegExp) => {
    const before = [posts, choices.length, calls.length], start = performance.now();
    assert.equal(await host.getAttribute("#fieldLink", "href"), "/review#en-field");
    assert.equal(await host.getAttribute("#fieldLink", "rel"), "noopener noreferrer");
    const download = host.waitForEvent("download", { timeout: 9000 });
    await host.locator("#playback").press("Enter");
    const file = await download;
    assert.equal(file.suggestedFilename(), "egen-room.html");
    const target = join(folder, phase + ".html");
    await file.saveAs(target);
    const page = await browser.newPage({ locale: "zh-CN", viewport: { width: 320, height: 800 } });
    await page.context().setOffline(true);
    page.setDefaultTimeout(4500);
    const requests: string[] = [];
    page.on("pageerror", err => errors.push(err.message));
    page.on("request", req => requests.push(req.url()));
    const url = pathToFileURL(target).href;
    await page.goto(url);
    const text = await page.innerText(".savedWork");
    assert.match(text, expected);
    const payload = JSON.parse(await page.locator("#fixtures").textContent() ?? "");
    assert.deepEqual(Object.keys(payload), ["snapshot"]);
    assert.equal(payload.snapshot.length, 1);
    assert.equal(payload.snapshot[0].phase, phase);
    assert.doesNotMatch(JSON.stringify(payload), /Mira|Jules|Owner-[AB]\b|[0-9a-f]{64}|message|ticket|signature|receipt|prompt|token|MCowBQ/i);
    assert.equal(await page.locator("button:visible").count(), 1);
    assert.equal(await page.locator("#saveBatch").count(), 0);
    assert.equal(await page.locator("form,textarea,a").count(), 0);
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    await page.click("#language");
    assert.equal(await page.locator("html").getAttribute("lang"), "zh-CN");
    assert.match(await page.innerText(".savedWork"), /未发布/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(requests, [url]);
    assert.deepEqual([posts, choices.length, calls.length], [before[0]! + 1, before[1], before[2]]);
    const ms = Math.ceil(performance.now() - start);
    assert.ok(ms < 9000);
    t.diagnostic(JSON.stringify({ snapshot: phase, ms, checks: calls.length, missing: payload.snapshot[0].checks.missing }));
    return page;
  };
  const file = pathToFileURL(path).href;
  let current: typeof signerCases[number] | undefined;
  let step: SignerStep = "pairing";
  t.after(() => { if (current) t.diagnostic(signerInterruption(current, step)); });
  for (const outcome of signerCases) {
    current = outcome;
    step = "pairing";
    const start = performance.now();
    if (outcome === "portable") {
      await b.context().setOffline(true);
      offline = true;
    }
    calls.length = observations.length = 0;
    choices.length = 0;
    blocking = outcome === "interrupt";
    delayReceipt = outcome === "unresolved";
    mismatch = outcome === "mismatch";
    const signedRoom = outcome === "signed" || outcome === "idle" || outcome === "clarify" || blocking;
    await Promise.all([host.goto(app.url), a.goto(app.url + "/sign"), b.goto(offline ? file : remote.url + "/sign")]);
    assert.equal(await b.evaluate(() => navigator.onLine), !offline);
    await a.click(outcome === "allow" ? "#jumpMira" : "#Mira");
    await b.click(outcome === "portable" ? "#jumpJules" : "#Jules");
    const pa = await a.inputValue("#pin"), pb = await b.inputValue("#pin");
    assert.notEqual(pa, pb);
    const beforePairing = posts;
    await host.fill("#a", pa);
    assert.equal(await host.innerText("#leftFaceState"), "Verify key");
    assert.equal(await host.innerText("#rightFaceState"), "Needs key");
    await host.focus("#jumpJules");
    await host.keyboard.press("Enter");
    assert.equal(await host.evaluate(() => document.activeElement?.id), "b");
    await host.fill("#b", pa);
    assert.equal(await host.innerText("#leftFaceState"), "Same key");
    await host.click("#start");
    await host.locator("#error").waitFor();
    assert.equal(posts, beforePairing);
    await host.fill("#b", pb);
    assert.equal(await host.innerText("#rightFaceState"), "Verify key");
    if (outcome === "signed") {
      const before = posts;
      await host.setViewportSize({ width: 390, height: 844 });
      assert.equal(await host.isChecked("#useMira"), false);
      assert.equal(await host.isChecked("#useJules"), false);
      await host.check("#useJules");
      await host.click("#language");
      assert.equal(await host.inputValue("#a"), pa);
      assert.equal(await host.inputValue("#b"), pb);
      assert.equal(await host.innerText("#rightFaceState"), "待核对公钥");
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
    if (outcome === "prejoin") {
      const unbound = JSON.parse(invite);
      unbound.pop();
      await review(a, JSON.stringify(unbound));
      await a.locator("#error").waitFor();
      assert.equal(await a.locator("#join").count(), 0);
      await review(a, invite);
      await a.click("#stop");
      await submit(await a.inputValue("#output"));
      await host.getByText("Room stopped", { exact: true }).waitFor();
      await confirmReceipt(a, outcome);
      assert.equal((await save("stopped", 2)).enrolled, 0);
      assert.deepEqual(calls, []);
      assert.deepEqual(choices, []);
      await host.click("#close");
      await host.locator("#start").waitFor();
      t.diagnostic(JSON.stringify({ outcome, checks: calls, wallMs: Math.ceil(performance.now() - start) }));
      continue;
    }
    step = "enrollment";
    const order: [Page, string][] = [[a, "Mira"], [b, "Jules"]];
    if (outcome === "reverse" || outcome === "delayed-reverse") order.reverse();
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
      if (blocking && name === "Jules") await holdReply();
      await submit(signed);
      if (blocking && name === "Jules") break;
      await host.locator(selector).waitFor({ state: "detached" });
      await submit(signed, true);
    }
    if (blocking) {
      await waiting;
      assert.ok(await host.isDisabled("#submit"));
      await host.setViewportSize({ width: 390, height: 844 });
      await b.click("#stop");
      const withdrawal = await b.inputValue("#output");
      await host.click("#withdrawLabel");
      await host.fill("#withdrawCode", withdrawal.replace("Jules", "Mira"));
      await host.click("#withdrawNow");
      await host.locator("#error").waitFor();
      await host.fill("#withdrawCode", withdrawal);
      const at = performance.now();
      const reply = host.waitForResponse(r => r.request().method() === "POST" && r.request().postDataJSON()[0] === "reply");
      await host.click("#withdrawNow");
      assert.equal((await reply).status(), 200);
      await host.getByText("Room stopped", { exact: true }).waitFor();
      const stopMs = Math.ceil(performance.now() - at);
      assert.ok(stopMs < 9000);
      assert.equal(await host.inputValue("#withdrawCode"), "");
      await confirmReceipt(b, outcome);
      const current = await host.inputValue("#receiptJules");
      const report = await save("stopped", 2);
      assert.equal(report.inference.usd, null);
      assert.equal(report.decisions.cancelled, 2);
      assert.match(await host.innerText("#turns"), /2 cancelled/);
      assert.match(await host.innerText("#cost"), /Not checked.*Cost unknown/);
      assert.ok(await host.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      finish();
      await releaseReply();
      await host.click("#usage");
      await host.getByText("Room stopped", { exact: true }).waitFor();
      assert.equal(await host.locator("#accept,#request,#submit").count(), 0);
      assert.equal(await host.inputValue("#receiptJules"), current);
      assert.deepEqual(choices.sort(), ["hermes-draft", "openclaw-draft"]);
      assert.deepEqual(calls, []);
      assert.deepEqual(errors, []);
      await host.click("#close");
      await host.locator("#start").waitFor();
      t.diagnostic(JSON.stringify({ outcome, stopMs, checks: calls, wallMs: Math.ceil(performance.now() - start) }));
      continue;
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
        await save("idle", 2);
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
      assert.equal(await host.innerText("#leftFaceState"), "等待签名回复");
      assert.match(await host.innerText('#main [data-invitation="clean"]'), /run\/41.*缓存/s);
      assert.equal(await host.locator("#clarify").count(), 0);
      assert.equal(choices.length, 4);
      assert.deepEqual(calls, []);
      await host.setViewportSize({ width: 1280, height: 850 });
      await host.click("#language");
    }
    step = "first approval";
    const holder = order[outcome === "clarify" ? 0 : 1]![0];
    const request = await host.inputValue("#request");
    assert.equal(JSON.parse(request)[3], "clean");
    const other = order[outcome === "clarify" ? 1 : 0]![0];
    await review(other, request);
    await other.locator("#error").waitFor();
    assert.equal(await other.locator("#output,#allow,#deny").count(), 0);
    assert.match(await other.innerText("#error"), other === a ? /Mira/ : /Jules/);
    assert.match(await other.innerText("#error"), /different room or agent|不匹配/);
    assert.equal(await host.locator("#accept").count(), 0);
    if (outcome === "resume") {
      for (const delta of [-30_000, 121_000]) {
        await holder.evaluate(offset => {
          const original = Date.now.bind(Date);
          Date.now = () => original() + offset;
        }, delta);
        await review(holder, request);
        await holder.locator("#error").waitFor();
        assert.match(await holder.innerText("#error"), /设备时间|clocks/);
        assert.equal(await holder.locator("#output,#allow,#deny").count(), 0);
        await holder.evaluate(() => { Date.now = () => +new Date(); });
      }
    }
    await review(holder, request);
    await holder.locator("#allow").waitFor();
    const face = holder === a ? "#leftFace" : "#rightFace";
    assert.match(await holder.innerText(face + "State"), /Awaiting approval|待批准检查/);
    assert.match(await holder.innerText("#title"), holder === a ? /Mira/ : /Jules/);
    const arc = holder.locator(face + " #approvalDial circle");
    assert.match(await arc.getAttribute("stroke-dashoffset") ?? "", /^\d+$/);
    for (const page of [holder, host]) {
      assert.match(await page.innerText("#deadline"), holder === a ? /Mira/ : /Jules/);
      assert.match(await page.innerText("#deadline"), /[12]:[0-5][0-9]/);
    }
    if (outcome === "late" || outcome === "resume") {
      const before = posts;
      if (outcome === "resume") {
        await holder.click("#allow");
        await holder.locator("#output").waitFor();
        assert.match(await holder.innerText("#signedLocally"), /本机签名|Signed locally/);
        const expired = await holder.evaluate(() => {
          // Resume before any interval can tick. A clock rollback must not restore a code.
          const wall = Date.now;
          Date.now = () => wall() + 121_000;
          window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
          Date.now = wall;
          window.dispatchEvent(new Event("focus"));
          return !document.getElementById("output");
        });
        assert.ok(expired);
        await holder.click("#language");
        assert.equal(await holder.locator("#output,#signedLocally").count(), 0);
        await review(holder, request);
        assert.equal(await holder.locator("#allow,#deny,#output").count(), 0);
        assert.match(await holder.innerText("#deadline"), /过期|expired/);
      } else await holder.clock.setFixedTime(new Date(Date.now() + 121_000));
      await holder.locator("#allow").waitFor({ state: "detached" });
      assert.equal(await holder.locator("#deny,#output").count(), 0);
      assert.ok(await holder.isVisible("#stop"));
      assert.match(await holder.innerText("#deadline"), /过期|expired/);
      if (outcome === "late") {
        assert.equal(await arc.getAttribute("stroke-dashoffset"), "120");
        assert.match(await holder.innerText(face + "State"), /Window closed|授权窗口已关闭/);
        await holder.click("#language");
        assert.equal(await holder.locator("#allow,#deny").count(), 0);
        assert.equal(await arc.getAttribute("stroke-dashoffset"), "120");
      } else {
        // Reformatted input no longer matches the current text, but
        // it is still the same operation after the clock rollback.
        await review(holder, JSON.stringify(JSON.parse(request), null, 1));
        assert.match(await holder.innerText("#error"), /Already signed|已签署过/);
        assert.equal(await holder.locator("#allow,#deny,#output").count(), 0);
        assert.ok(await holder.isVisible("#stop"));
      }
      // Exercise the gap between expiry and the next countdown tick.
      await host.fill("#reply", "unsubmitted");
      const copied = await host.evaluate(async copy => {
        const clock = Date.now;
        let writes = 0;
        Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
          writeText: async () => { writes++; },
        } });
        try {
          const control = document.querySelector<HTMLButtonElement>(copy ? "#request + button" : "#submit")!;
          Date.now = () => clock() + 121_000;
          control.click();
          await Promise.resolve();
        } finally {
          Date.now = clock;
          Reflect.deleteProperty(navigator, "clipboard");
        }
        return writes;
      }, outcome === "resume");
      assert.equal(copied, 0);
      await host.waitForSelector("#expiredReply");
      await host.click("#language");
      assert.equal(await host.locator("#reply,#request,#submit").count(), 0);
      assert.ok(await host.isVisible("#withdrawLabel"));
      await host.click("#language");
      assert.equal(before, posts);
      assert.deepEqual(choices, []);
      assert.deepEqual(calls, []);
      assert.deepEqual(errors, []);
      await host.click("#close");
      await host.locator("#start").waitFor();
      t.diagnostic(JSON.stringify({ outcome, checks: calls, wallMs: Math.ceil(performance.now() - start) }));
      continue;
    }
    assert.ok(await holder.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (outcome === "delayed" || outcome === "delayed-reverse") {
      await holder.click("#allow");
      let resume!: () => void;
      const release = new Promise<void>(resolve => { resume = resolve; });
      await host.route("**/room", async route => {
        assert.equal(route.request().postDataJSON()[0], "reply");
        await release;
        await route.continue();
      }, { times: 1 });
      const receipt = holder === a ? "#receiptMira" : "#receiptJules";
      const waiting = host.waitForRequest(r => r.postDataJSON()?.[0] === "reply");
      let original: string, late: Promise<number>;
      try {
        await submit(await holder.inputValue("#output"));
        await waiting;
        await holder.click("#stop");
        await host.click("#withdrawLabel");
        await host.fill("#withdrawCode", await holder.inputValue("#output"));
        await host.click("#withdrawNow");
        original = await host.inputValue(receipt);
        late = host.waitForResponse(r => r.request().postDataJSON()?.[0] === "reply").then(r => r.status());
      } finally {
        resume();
      }
      assert.equal(await late, 409);
      await confirmReceipt(holder, outcome);
      assert.equal(await host.inputValue(receipt), original);
      assert.equal(await host.isVisible("#error"), false);
      assert.equal((await save("stopped", 2)).withdrawals, 1);
      assert.deepEqual(calls, []);
      assert.deepEqual(choices, []);
      assert.ok(performance.now() - start < 30_000);
    } else if (outcome === "revoke" || outcome === "deny") {
      await holder.click(outcome === "revoke" ? "#stop" : "#deny");
      await loseResponse();
      await submit(await holder.inputValue("#output"));
      await recover();
      await host.getByText("Room stopped", { exact: true }).waitFor();
      if (outcome === "deny") {
        assert.equal(await host.locator("#returnReceipt,#denialMira").count(), 0);
        assert.equal(await host.innerText("#rightFaceState"), "Check denied");
        assert.match(await holder.innerText("#rightFaceState"), /Awaiting receipt|等待回执/);
        await holder.evaluate(() => {
          const wall = Date.now;
          Date.now = () => wall() + 121_000;
          window.dispatchEvent(new Event("focus"));
          Date.now = wall;
        });
        assert.equal(await holder.locator("#output,#verified").count(), 0);
        await confirmReceipt(holder, outcome);
        assert.match(await holder.innerText("#verified"), /empty cache|空缓存/);
        assert.match(await holder.innerText("#rightFaceState"), /Check denied|检查被拒绝/);
        assert.equal(await holder.locator("#deadline").count(), 0);
      } else {
        await a.click("#stop");
        await rejectReceipt(a, await host.inputValue("#receiptJules"));
        await confirmReceipt(holder, outcome);
        const original = await host.inputValue("#receiptJules");
        await host.click("#withdrawLabel");
        await host.fill("#withdrawCode", await a.inputValue("#output"));
        await loseResponse();
        await host.click("#withdrawNow");
        await recover();
        assert.equal(await host.inputValue("#receiptJules"), original);
        assert.equal(await host.locator("#interrupt").isVisible(), false);
        await confirmReceipt(a, "second withdrawal");
      }
      const saved = await save("stopped", 2);
      if (outcome === "revoke") await (await snapshot("stopped", /Mira.*Not accepted.*withdrew.*No browser check started.*fresh consent/s)).close();
      else assert.equal(await host.locator("#withdrawalSummary").count(), 0);
      assert.equal(saved.withdrawals, outcome === "deny" ? 0 : 2);
      assert.equal(saved.deniedCheck, outcome === "deny" ? "clean" : undefined);
      assert.deepEqual(calls, []);
    } else {
      await holder.click("#allow");
      const first = await holder.inputValue("#output");
      const beforeRepeat = posts;
      if (outcome === "portable" || outcome === "reverse") {
        const wrongRoom = JSON.parse(request);
        wrongRoom[1] = "another-admission";
        await review(holder, JSON.stringify(wrongRoom));
        await holder.waitForSelector("#restoreReply");
        assert.match(await holder.innerText("#error"), /different room or agent|不匹配/);
        assert.equal(await holder.locator("#output,#allow,#deny").count(), 0);
      }
      await review(holder, request);
      assert.equal(await holder.locator("#allow,#deny,#approvalDial").count(), 0);
      assert.ok(await holder.inputValue("#output") === first);
      assert.match(await holder.innerText("#signedLocally"), /Already signed|已签署过/);
      assert.ok(await holder.isVisible("#stop"));
      assert.equal(posts, beforeRepeat);
      await submit(first.replace("allow-once", "deny"), true);
      assert.deepEqual(calls, []);
      if (outcome === "clarify" || mismatch) await loseResponse();
      if (delayReceipt) await holdReply();
      await submit(first);
      if (mismatch) {
        await recover();
        await host.locator("#interrupted").waitFor();
        assert.match(await host.innerText("#main"), /unexpected result/);
        assert.equal(await host.locator("textarea:visible,#accept,#submit,#recover,#usage").count(), 0);
        const report = await save("failed", 2);
        const history = host.locator("#main .decision");
        assert.match(await history.innerText(), /Mira.*Jules.*No confirmed result/s);
        assert.equal(await history.locator(".resolution > b").innerText(), "First launch result unknown");
        assert.doesNotMatch(await history.innerText(), /run\/42|run\/43|v2/);
        const copy = await snapshot("failed", /Jules.*No confirmed result.*Chrome returned an unexpected result/s);
        assert.equal(await copy.innerText(".savedWork .resolution > b"), "首次启动结果未确认");
        assert.match(await copy.innerText(".savedWork .blocked"), /与预期不符/);
        await copy.close();
        assert.equal(report.failure, "unexpected-observation");
        assert.equal(report.withdrawals, 0);
        assert.equal(report.checks.clean.unresolved, true);
        assert.deepEqual(calls, ["clean"]);
        assert.deepEqual(choices, []);
        assert.deepEqual(errors, []);
        await host.click("#close");
        await host.locator("#start").waitFor();
        t.diagnostic(JSON.stringify({ outcome, checks: calls, wallMs: Math.ceil(performance.now() - start) }));
        continue;
      }
      if (delayReceipt) {
        await completed;
        await a.click("#stop");
        await host.click("#withdrawLabel");
        await host.fill("#withdrawCode", await a.inputValue("#output"));
        const reply = host.waitForResponse(r => r.request().method() === "POST" && r.request().postDataJSON()[0] === "reply");
        await loseResponse();
        await host.click("#withdrawNow");
        assert.equal((await reply).status(), 200);
        await recover();
        await host.getByText("Room stopped", { exact: true }).waitFor();
        await confirmReceipt(a, outcome);
        assert.equal((await save("stopped", 2)).checks.clean.unresolved, true);
        assert.match(await host.innerText("#unresolved"), /First launch result unknown/);
        assert.match(await host.innerText("#withdrawalSummary"), /First launch started.*unknown.*original receipt.*fresh consent/s);
        deliver();
        await releaseReply();
        const original = await save("stopped", 2);
        assert.equal(original.checks.clean.unresolved, true);
        assert.equal(await host.innerText("#main .resolution > b"), "First launch result unknown");
        const saved = await snapshot("stopped", /First launch result unknown/);
        assert.equal(await saved.innerText(".savedWork .resolution > b"), "首次启动结果未确认");
        await saved.close();
        const compare = async (status: string, message: RegExp) => {
          await host.click("#checkStopped");
          assert.match(await host.locator('#stoppedResult[data-status="' + status + '"]').innerText(), message);
        };
        await compare("same", /First launch still has no confirmed result/);
        const conflict = () => host.route("**/room", route => {
          assert.equal(route.request().postDataJSON()[0], "report");
          return route.fulfill({ json: { ...original, contributors: { ...original.contributors, clean: null } } });
        }, { times: 1 });
        await conflict();
        await compare("different", /Records differ.*First launch.*Jules.*original receipt/);
        await compare("same", /Records match/);
        await loseResponse();
        await compare("unavailable", /Could not read/);
        assert.deepEqual(await save("stopped", 2), original);
        assert.match(await host.innerText("#unresolved"), /unknown/);
        assert.equal(await host.locator("#request,#accept").count(), 0);
        assert.deepEqual(calls, ["clean"]);
        assert.deepEqual(choices, []);
        assert.deepEqual(errors, []);
        for (const action of ["language", "close"]) {
          await conflict();
          await holdReply();
          const before = posts;
          const old = await host.locator("#checkStopped").elementHandle();
          assert.ok(old);
          await old.click();
          await host.waitForFunction(() => !!Reflect.get(window, "releaseReply"));
          assert.ok(await old.isDisabled());
          const began = performance.now();
          await host.click("#" + action, { timeout: 1000 });
          const next = action === "language" ? 'html[lang="zh"] #checkStopped' : "#start";
          await host.locator(next).waitFor({ timeout: 1000 });
          const switchMs = Math.ceil(performance.now() - began);
          assert.ok(switchMs < 1000);
          if (action === "language") await compare("same", /记录一致.*首次启动/);
          await releaseReply();
          await host.waitForFunction(button => !(button as HTMLButtonElement).disabled, old);
          await old.dispose();
          assert.equal(posts - before, 2);
          if (action === "language") assert.match(await host.innerText("#stoppedResult"), /记录一致/);
          else assert.equal(await host.locator("#stoppedResult,#checkStopped").count(), 0);
          assert.deepEqual(calls, ["clean"]);
          assert.deepEqual(choices, []);
          assert.deepEqual(errors, []);
          t.diagnostic(JSON.stringify({ action, switchMs, checks: calls }));
        }
        t.diagnostic(JSON.stringify({ outcome, checks: calls, wallMs: Math.ceil(performance.now() - start) }));
        continue;
      }
      if (outcome === "clarify") await recover();
      await host.waitForFunction(() => (document.querySelector<HTMLTextAreaElement>("#request")?.value ?? "").includes("workaround"));
      const progress = host.locator("#main .decision");
      const author = outcome === "reverse" ? "Jules" : "Mira";
      assert.equal(await progress.locator('[data-step="draft"] b').innerText(), author);
      assert.equal(await progress.locator('[data-step="challenge"] b').innerText(), author === "Mira" ? "Jules" : "Mira");
      assert.equal(await progress.locator('[data-step="clean"] b').innerText(), outcome === "clarify" ? author
        : author === "Mira" ? "Jules" : "Mira");
      assert.match(await progress.innerText(), /run\/42.*Challenged v1.*Not accepted/s);
      assert.doesNotMatch(await progress.innerText(), /run\/43|v2/);
      if (outcome === "reverse") {
        const before = await host.inputValue("#request");
        await host.fill("#reply", "unsent");
        const status = host.waitForRequest(r => r.method() === "POST");
        await host.click("#readStatus");
        assert.deepEqual((await status).postDataJSON(), ["state", null]);
        await host.locator("#statusAfterClean").waitFor();
        assert.equal(await host.inputValue("#reply"), "unsent");
        assert.equal(await host.inputValue("#request"), before);
      }
      await submit(first, true);
      assert.deepEqual(calls, ["clean"]);
      step = "second approval";
      const second = order[1]![0];
      await review(second, await host.inputValue("#request"));
      await second.click("#allow");
      await submit(await second.inputValue("#output"));
      try {
        await host.locator("#accept").waitFor();
      } finally {
        const visible = await host.locator("#awaitingRoom:visible,#interrupted:visible,#error:visible,#recover:visible,#accept:visible")
          .evaluateAll(nodes => nodes.map(node => node.id)).catch(() => []);
        t.diagnostic(JSON.stringify({ outcome, observations, visible }));
      }
      step = "review";
      const reasoning = await host.innerText("#main .decision");
      assert.match(reasoning, /The app works offline.*run\/42.*empty cache.*run\/43.*After the initial online setup/s);
      assert.match(reasoning, /unpublished|won.t publish/i);
      if (outcome === "clarify") {
        assert.match(await host.innerText('#main [data-step="clean"]'), /Mira/);
        assert.match(await host.innerText('#main [data-step="challenge"]'), /Jules/);
      }
      assert.equal(await host.innerText("#sources"), "run/42 · run/43");
      assert.match(await host.innerText("#details"), /First use needs a connection/);
      assert.doesNotMatch(await host.innerText("#details"), /Owner-|[a-f0-9]{64}|ticket|approval/);
      if (outcome === "signed") {
        assert.equal(confirmations, 2);
        assert.equal(choices.length, 4);
        await host.click("#usage");
        await host.locator("#cost").filter({ hasText: "4/4" }).waitFor();
        assert.match(await host.innerText("#cost"), /0[.]004/);
        await host.click("#usage");
        await host.locator("#cost").filter({ hasText: "Usage unavailable" }).waitFor();
        assert.doesNotMatch(await host.innerText("#cost"), /Matched|USD/);
        await host.click("#usage");
        await host.locator("#cost").filter({ hasText: "4/4" }).waitFor();
        assert.equal(choices.length, 4);
        assert.deepEqual(calls, ["clean", "workaround"]);
        assert.doesNotMatch(await host.innerText("#details"), /zcode|hermes|openclaw/i);
      }
      if (outcome === "clarify") {
        assert.equal(choices.length, 5);
        assert.equal(new Set(choices).size, 5);
        assert.match(await host.innerText("#details"), /Run.41 used cached files/);
        assert.equal(await host.innerText("#rightFaceState"), "Challenged v1");
      }
      const startFocus = performance.now(), beforeFocus = posts;
      const history = () => host.locator("#recent li").allInnerTexts();
      const original = await history();
      const writer = outcome === "reverse" ? "Jules" : "Mira";
      await host.fill("#reply", "unsent");
      for (const name of ["Mira", "Jules"]) {
        assert.equal(await host.locator("#focus" + name).count(), 1);
        await host.click((outcome === "reverse" ? "#jump" : "#focus") + name);
        assert.equal(await host.getAttribute("#jump" + name, "aria-pressed"), "true");
        const focused = await history();
        assert.deepEqual(focused, original.filter(line => line.startsWith(name)));
        assert.match(focused.join(" "), name === writer ? /v2/ : /First use needs a connection/);
        assert.equal(await host.innerText("#sources"), "run/42 · run/43");
      }
      if (outcome === "reverse") {
        await host.setViewportSize({ width: 320, height: 760 });
        await host.click("#language");
        assert.equal(await host.getAttribute("#focusJules", "aria-pressed"), "true");
        assert.match(await host.innerText("#recent"), /v2/);
        assert.ok(await host.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await host.click("#language");
        await host.setViewportSize({ width: 1280, height: 850 });
      }
      await host.click("#focusAll");
      assert.deepEqual(await history(), original);
      assert.equal(await host.inputValue("#reply"), "unsent");
      assert.equal(posts, beforeFocus);
      const focusMs = Math.ceil(performance.now() - startFocus);
      assert.ok(focusMs < 9000);
      t.diagnostic(JSON.stringify({ outcome, focusMs, writer, events: original.length }));
      const draft = await save("review", 0);
      const savedReview = outcome === "reverse" ? await snapshot("review", /Jules.*Awaiting requester review/s) : undefined;
      assert.equal(draft.draft.supported, true);
      assert.equal(draft.contributors.draft, Number(outcome === "reverse"));
      assert.equal(draft.contributors.challenge, Number(outcome !== "reverse"));
      step = "acceptance";
      await host.click("#accept");
      await host.getByText("Draft accepted locally").waitFor();
      if (savedReview) {
        assert.match(await savedReview.innerText(".savedWork"), /保存时待请求人验收/);
        await savedReview.close();
        await (await snapshot("accepted", /Jules.*Accepted locally/s)).close();
      }
      const accepted = await save("accepted", 0, 1);
      assert.equal(accepted.exercise.order, outcome === "reverse" ? "reverse" : "forward");
      assert.equal(accepted.exercise.statusAfterClean, outcome === "reverse" || outcome === "clarify");
      assert.deepEqual(accepted.reviews, { confirmed: 0, disputed: 0 });
      if (outcome === "portable") {
        const started = performance.now();
        const ma = await host.inputValue("#outcomeMira"), jb = await host.inputValue("#outcomeJules");
        for (const code of [ma, jb.replace("online setup", "offline setup")]) {
          await b.fill("#code", code);
          await b.click("#inspect");
          await b.locator("#error").waitFor();
          assert.equal(await b.locator("#acceptedOutcome,#confirmOutcome").count(), 0);
        }
        for (const [page, code, choice] of [[a, ma, "confirm"], [b, jb, "dispute"]] as const) {
          await page.fill("#code", code);
          await page.click("#inspect");
          await page.locator("#acceptedOutcome").waitFor();
          assert.match(await page.innerText("#acceptedOutcome"), /After the initial online setup/);
          assert.match(await page.innerText("#details"), /run\/42.*run\/43/s);
          assert.equal(await page.locator("#allow,#stop,#output").count(), 0);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          await page.click("#jumpJules");
          assert.equal(await page.getAttribute("#traceJules", "aria-pressed"), "true");
          await page.click("#jumpMira");
          assert.equal(await page.getAttribute("#traceMira", "aria-pressed"), "true");
          assert.equal(await page.locator("#output").count(), 0);
          await page.click("#" + choice + "Outcome");
          await page.locator("#signedReview").waitFor();
          assert.equal(await page.locator("#confirmOutcome,#disputeOutcome").count(), 0);
          await host.fill("#ownerReview", await page.inputValue("#output"));
          if (page === b) await loseResponse();
          await host.click("#submitReview");
          if (page === b) await recover();
          else await host.locator("#reviewMira.confirmed").waitFor();
        }
        await host.locator("#reviewJules.disputed").waitFor();
        assert.equal(await host.locator("#ownerReview,#submitReview,#accept").count(), 0);
        const reviewed = await save("accepted", 0, 1);
        assert.deepEqual(reviewed, { ...accepted, reviews: { confirmed: 1, disputed: 1 } });
        t.diagnostic("Manual outcome and two reviews in " + Math.ceil(performance.now() - started) + " ms");
      }
      assert.equal(accepted.inference.usdPerVerifiedDelivery, outcome === "signed" ? 0.004 : signedRoom ? null : 0);
      if (!signedRoom) assert.equal(await host.locator("#usage,#cost").count(), 0);
      assert.deepEqual(calls, ["clean", "workaround"]);
    }
    assert.deepEqual(errors, []);
    await host.click("#close");
    await host.locator("#start").waitFor();
    t.diagnostic(JSON.stringify({ outcome, checks: calls, wallMs: Math.ceil(performance.now() - start) }));
  }
  current = undefined;
});

test("Requester partial pricing agrees with the room report in both orders",
  { timeout: 48_000, skip: process.platform !== "darwin" }, async t => {
    const { owner } = await import("../fixtures/owner-field.ts");
    const { outcome } = await import("./fixtures/device-pages.ts");
    const browser = await scriptedBrowser(t);
    for (const failed of ["openclaw", "hermes", "both", "withdraw"] as const) await t.test(failed, async t => {
      const started = performance.now();
      let launches = 0, reads = 0, turns = 0;
      let ready!: () => void;
      const waiting = new Promise<void>(resolve => { ready = resolve; });
      const usage = deskUsage(async () => {
        reads++;
        return "response_id,requested_model,provider,served_model,swapped,status,cost_usd\n"
        + "private-id,zcode/GLM-5.3-Flash,zcode,GLM-5.3-Flash,false,200,0.00037\n";
      });
      const app = await startOwners(0, async () => { launches++; throw new Error("Unexpected check"); }, {
        confirm: async () => true,
        engine: () => ({ remoteModel: zcodeModel, usage, async choose(runtime, input, signal, count) {
          turns++;
          if (failed === "withdraw") {
            if (turns === 2) ready();
            await new Promise<void>(resolve => signal.addEventListener("abort", () => resolve(), { once: true }));
            signal.throwIfAborted();
          }
          if (failed === "both" || runtime === failed) throw new Error("No submission");
          count();
          usage.begin()("private-id");
          return { turn: input.turn, choice: "wait" };
        } }),
      });
      t.after(app.close);
      const page = await browser.newPage({ locale: "en-US", viewport: { width: 320, height: 780 } });
      try {
        page.setDefaultTimeout(5000);
        await page.goto(app.url);
        const a = owner("Mira"), b = owner("Jules");
        await page.fill("#a", a.pin);
        await page.fill("#b", b.pin);
        await page.check("#useMira");
        await page.check("#useJules");
        await page.click("#start");
        for (const member of failed === "openclaw" ? [a, b] : [b, a]) {
          const field = page.locator("#invite" + member.name);
          const invite = await field.inputValue();
          await page.fill("#reply", member.enroll(invite));
          await page.click("#submit");
          if (failed === "withdraw" && member === a) {
            await waiting;
            await page.click("#withdrawLabel");
            await page.fill("#withdrawCode", member.stop(invite));
            await page.click("#withdrawNow");
            await page.getByText("Room stopped", { exact: true }).waitFor();
          }
          await field.waitFor({ state: "detached" });
        }
        if (failed !== "withdraw") await page.locator("#gap").waitFor();
        if (failed === "both" || failed === "withdraw") {
          const report = await outcome(page);
          const en = await page.locator("#cost").allInnerTexts();
          await page.click("#language");
          const zh = await page.locator("#cost").allInnerTexts();
          const elapsedMs = Math.ceil(performance.now() - started);
          t.diagnostic(JSON.stringify({ failed, elapsedMs, turns, reads, launches,
            attempts: report.inference.attempts, missing: report.checks.missing, visible: !!en.length }));
          assert.equal(turns, 2);
          assert.equal(reads, 0);
          assert.equal(launches, 0);
          assert.equal(report.inference.attempts, 0);
          assert.equal(report.inference.usd, null);
          assert.equal(report.decisions.failed, failed === "both" ? 2 : 0);
          assert.equal(report.decisions.cancelled, failed === "withdraw" ? 2 : 0);
          assert.equal(report.checks.missing, 2);
          assert.equal(report.verifiedDeliveries, 0);
          assert.ok(await page.isHidden("#usage"));
          assert.match(en.join(""), /0 model requests.*Cost unknown/);
          assert.match(zh.join(""), /0 次模型请求.*费用未知/);
          assert.ok(elapsedMs < 15_000);
          return;
        }
        const read = page.waitForResponse(r => r.request().method() === "POST" && r.request().postDataJSON()[0] === "usage");
        await page.click("#usage");
        const state = await (await read).json();
        await page.locator("#cost").filter({ hasText: "1/1" }).waitFor();
        const report = await outcome(page);
        const en = await page.innerText("#cost");
        await page.click("#language");
        const zh = await page.innerText("#cost");
        const elapsedMs = Math.ceil(performance.now() - started);
        t.diagnostic(JSON.stringify({ failed, elapsedMs, launches, missing: report.checks.missing,
          verified: report.verifiedDeliveries, decisions: report.decisions, reportUsd: report.inference.usd,
          pageShowsAmount: en.includes("0.00037"), serviceShowsAmount: JSON.stringify(state).includes("0.00037") }));
        assert.equal(report.checks.missing, 2);
        assert.equal(report.decisions.turns, 2);
        assert.equal(report.decisions.failed, 1);
        assert.equal(report.verifiedDeliveries, 0);
        assert.equal(report.inference.matched, 1);
        assert.equal(report.inference.usd, null);
        assert.equal(launches, 0);
        assert.doesNotMatch(en + zh, /0\.00037|private-id/);
        assert.ok(!/0\.00037|private-id/.test(JSON.stringify(state)));
        assert.match(en, /Cost unknown.*without a model request/);
        assert.match(zh, /费用未知.*未发起模型请求/);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        assert.ok(elapsedMs < 15_000);
      } finally { await page.close(); }
    });
  });

for (const [width, lang] of [[1280, "en"], [320, "zh"]] as const) {
  test("Requester checks saved evidence offline / " + lang, { timeout: 30_000 }, async t => {
    const begin = performance.now();
    const app = await startOwners(0);
    t.after(app.close);
    const browser = await scriptedBrowser(t);
    const context = await browser.newContext({ viewport: { width, height: 810 }, reducedMotion: "reduce" });
    const unexpected: string[] = [];
    let loaded = false;
    context.on("request", r => {
      if (loaded || r.method() !== "GET" || new URL(r.url()).origin !== app.url) unexpected.push(r.method());
    });
    context.on("weberror", () => unexpected.push("script error"));
    const host = await context.newPage();
    host.setDefaultTimeout(4000);
    await host.goto(app.url + "/sign#" + lang);
    assert.ok(await host.isHidden("#reviewLink"));
    assert.equal(await host.getAttribute("#reviewLink", "href"), null);
    await host.goto(app.url + "/#" + lang);
    const tab = context.waitForEvent("page", { timeout: 5000 });
    const response = context.waitForEvent("response", { predicate: r => r.url() === app.url + "/review", timeout: 5000 });
    await host.click("#reviewLink");
    const page = await tab;
    page.setDefaultTimeout(4000);
    assert.match((await response).headers()["content-security-policy"]!, /connect-src 'none'/);
    await page.waitForSelector("#story .writing");
    assert.equal(await page.evaluate(() => window.opener === null), true);
    assert.equal(new URL(page.url()).hash, "#" + lang + "-writing");
    assert.ok(await page.locator("#story .decision").isVisible());
    loaded = true;
    await context.setOffline(true);
    const content = () => page.innerText("#results");
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth
      && [...document.querySelectorAll("td button")].every(b => b.scrollWidth <= b.clientWidth + 1));
    assert.ok(await fits());
    const exchange = page.locator("#story .writing");
    for (const [i, name] of ["forward", "reverse", "verdict-stop", "review-stop", "initial"].entries()) {
      const packet = JSON.parse(readFileSync("docs/evidence/2026-12-29-writing-" + name + ".json", "utf8"));
      const trial = packet.trials[0];
      if (i < 2) await page.locator(".recordings button").nth(i).press("Enter");
      else {
        if (i === 2) await page.locator(".recordings .gap").press("Enter");
        await page.locator(".stops button").nth(i - 2).press("Enter");
      }
      assert.ok(await fits());
      assert.match(await exchange.innerText(), /Not accepted · Unpublished|未验收 · 未发布/);
      assert.equal(await exchange.locator("[data-step]").count(), trial.events.length);
      assert.equal(await exchange.locator(".change").count(), Number(i < 2));
      assert.ok((await content()).includes(String(trial.usd)));
      for (const { actor, step, outcome } of trial.events) {
        const row = exchange.locator('[data-step="' + step + '"]');
        assert.equal(await row.locator("b").innerText(), actor);
        if (typeof outcome === "object") {
          assert.equal(await row.locator("p").innerText(), outcome[lang]);
          assert.equal(await row.locator("code").innerText(), outcome.refs.join(" + "));
        }
      }
      if (i < 2) {
        assert.match(await exchange.innerText(), /run\/41.*run\/42.*run\/43/s);
        assert.match(await exchange.locator("[data-step=review]").innerText(), i ? /supports|支持/ : /questions|质疑/);
      } else {
        assert.match(await exchange.innerText(), /No usable reply|Reply failed validation|未收到有效回复|回复未通过校验/);
        assert.doesNotMatch(await exchange.innerText(), /supports v2|支持 v2/);
        if (i > 2) assert.doesNotMatch(await exchange.innerText(), /run\/43|v2/);
      }
    }
    await page.locator("#language").press("Enter");
    assert.equal(await page.locator(".stops button[aria-pressed=true]").count(), 1);
    await page.locator("#language").press("Enter");
    await page.locator("#attention").press("Enter");
    const cards = page.locator(".pairs article");
    assert.equal(await cards.count(), 2);
    assert.match(await cards.first().innerText(), /public-1.*(repeated|多查).*public-1.*(waited|等待)/s);
    assert.match(await cards.last().innerText(), /x86.*Atlas 7.*(failed|失败).*run-102/s);
    assert.match(await page.innerText(".insight"), /5\/8.*0\.000183.*7\/8.*0\.000323/s);
    assert.equal(await page.locator(".art.solo .ren svg").count(), 1);
    assert.match(await page.innerText(".insight"), /2048\.73 ms.*0\.00003660.*8\/8.*27\.62.*USD 0.*1774\.77 ms.*0\.00004614.*8\/8.*27\.59 ms.*USD 0/s);
    for (const [i, source] of ["run-102", "run-103", "run-105", "run-108"].entries()) {
      await page.locator(".choices button").nth(i).press("Enter");
      const local = cards.locator(".ruleAnswer");
      assert.equal(await local.count(), 2);
      assert.ok((await cards.locator("section").allInnerTexts()).join(" ").includes(source));
      assert.deepEqual(await local.locator("code").allInnerTexts(),
        i === 0 || i === 3 ? ["public-" + (i ? 2 : 1), source] : [source, i === 1 ? "public-2" : "public-1"]);
      assert.deepEqual((await cards.locator(":scope > small").allInnerTexts()).map(v => v.split(" ")[1]), ["A", "B"]);
      assert.ok(await fits());
      if (i === 2) {
        await page.locator("#language").press("Enter");
        const last = cards.last().locator("section").last();
        assert.match(await last.innerText(), /No supported answer|未给出有依据的答案/);
        assert.doesNotMatch(await last.innerText(), /public-1|failed|失败/);
        assert.match(await local.last().innerText(), /(?:worked|成功).*public-1.*(?:No lookup|无需再查档)/s);
        assert.match(await local.first().innerText(), /(?:failed|失败).*run-105/s);
        await page.locator("#language").press("Enter");
      }
    }
    await page.locator("#example").press("Enter");
    await page.waitForSelector("[data-example=true]");
    assert.equal(await page.locator("[data-example=true]").count(), 1);
    assert.equal(await page.locator("td button.stop").count(), 12);
    assert.match(await content(), /10\/10/);
    assert.match(await content(), /Operator review is missing|尚缺人工评审/);
    await page.locator("#invites").press("Enter");
    const invites = page.locator(".inviteTabs button");
    assert.equal(await invites.count(), 3);
    const invitationStory = page.locator("#story");
    for (const [i, steps] of [
      ["clean", "draft", "clean", "challenge", "workaround"],
      ["draft", "clean", "challenge"],
      ["draft", "clean", "challenge", "workaround", "workaround"],
    ].entries()) {
      await invites.nth(i).press("Enter");
      assert.deepEqual(await invitationStory.locator(".reasoning > div").evaluateAll(list =>
        list.map(item => item.getAttribute("data-invitation") ?? item.getAttribute("data-step"))), steps);
      const note = await invitationStory.locator(".insight").innerText();
      assert.match(note, i ? /Fixture cost|演练设定费用/ : /Magpie/);
      assert.match(note, i ? /3\/3/ : /5\/5/);
      assert.equal(await invitationStory.locator("[data-invitation]").count(), Number(i !== 1));
      if (i !== 1) assert.match(await invitationStory.locator("[data-invitation]").innerText(), i ? /run\/42/ : /run\/41/);
      const resolution = await invitationStory.locator(".resolution").innerText();
      assert.match(resolution, i === 1 ? /Not accepted|未验收/ : /Accepted locally|已在本机验收/);
      assert.ok(await fits());
    }
    await page.locator("#language").press("Enter");
    assert.equal(await invites.last().getAttribute("aria-pressed"), "true");
    assert.match(await invitationStory.locator("[data-invitation]").innerText(), /run\/42/);
    await page.locator("#language").press("Enter");
    await page.locator(".openPause").press("Enter");
    const pauseTabs = page.locator(".pauseTabs button");
    assert.equal(await pauseTabs.count(), 3);
    const compareInvitation = invitationStory.locator(".compareInvitation");
    assert.equal(await compareInvitation.count(), 0);
    assert.match(await invitationStory.innerText(), /1\/2.*run\/42/s);
    assert.doesNotMatch(await invitationStory.innerText(), /run\/43|v2|0\.000599/);
    assert.equal(await invitationStory.locator("[data-invitation]").count(), 0);
    assert.equal(await invitationStory.locator(".retestPause").count(), 1);
    assert.ok(await fits());
    await page.locator(".revealRetest").press("Enter");
    assert.equal(await pauseTabs.nth(1).getAttribute("aria-pressed"), "true");
    assert.equal(await invitationStory.locator('[data-step="clean"]').getAttribute("data-member"), "Mira");
    assert.equal(await invitationStory.locator('[data-step="workaround"]').getAttribute("data-member"), "Jules");
    assert.match(await invitationStory.innerText(), /2\/2.*run\/43.*5\/5.*0\.000599/s);
    assert.equal(await invitationStory.locator('[data-invitation="workaround"]').count(), 1);
    await compareInvitation.press("Enter");
    const pair = invitationStory.locator(".invitationPair");
    assert.match(await pair.innerText(), /0\.000599.*0\.000908/s);
    assert.equal(await invitationStory.locator('[data-step="draft"]').getAttribute("data-member"), "Jules");
    assert.equal(await invitationStory.locator('[data-step="challenge"]').getAttribute("data-member"), "Mira");
    assert.ok(await fits());
    await compareInvitation.press("Enter");
    assert.equal(await pair.count(), 0);
    assert.ok(await fits());
    await page.locator("#language").press("Enter");
    assert.equal(await pauseTabs.nth(1).getAttribute("aria-pressed"), "true");
    await pauseTabs.last().press("Enter");
    assert.match(await invitationStory.innerText(), /0\/2.*run\/41.*4\/4.*0\.000388/s);
    assert.doesNotMatch(await invitationStory.innerText(), /run\/42|run\/43|v2/);
    assert.equal(await invitationStory.locator(".retestPause,[data-step]").count(), 0);
    assert.ok(await fits());
    await compareInvitation.press("Enter");
    assert.match(await pair.innerText(), /0\/2.*0\.000388.*2\/2.*0\.000895/s);
    assert.equal(await invitationStory.locator('[data-step="clean"]').getAttribute("data-member"), "Jules");
    assert.equal(await invitationStory.locator('[data-step="workaround"]').getAttribute("data-member"), "Mira");
    assert.ok(await fits());
    await page.locator("#language").press("Enter");
    assert.equal(await compareInvitation.getAttribute("aria-expanded"), "true");
    assert.match(await pair.innerText(), /New room|新房间/);
    assert.ok(await fits());
    await compareInvitation.press("Enter");
    assert.equal(await pair.count(), 0);
    assert.doesNotMatch(await invitationStory.innerText(), /run\/42|run\/43|v2/);
    await page.locator("#routes").press("Enter");
    const writers = page.locator(".routeWriter button"), clients = page.locator(".routeCards button");
    const evidence = page.locator("#story");
    await clients.first().waitFor();
    for (const writer of [0, 1]) {
      await writers.nth(writer).press("Enter");
      for (const client of [0, 1]) {
        await clients.nth(client).press("Enter");
        const cost = [["0.000099", "0.000409"], ["0.000628", "0.000189"]][writer]![client]!;
        assert.ok((await clients.nth(client).innerText()).includes("USD " + cost));
        const name = writer ? "Jules" : "Mira";
        assert.equal(await evidence.locator('[data-step="revision"]').getAttribute("data-member"), name);
        assert.equal(await evidence.locator('[data-step="clean"]').getAttribute("data-member"), writer ? "Mira" : "Jules");
        assert.match(await evidence.locator(".insight").innerText(), writer === client ? /1\/1/ : /3\/3/);
        const explanation = await evidence.locator(".routeSummary").innerText();
        assert.match(explanation, writer === client ? /considered only|只判断/ : /three tasks|分别判断/);
        assert.match(explanation, /scripted|预设/);
        assert.ok(await fits());
      }
    }
    const scenarios = page.locator(".routeCases button");
    const result = evidence.locator(".routeResult");
    const rows = ["openclaw", "hermes"].map(name => JSON.parse(readFileSync(
      "docs/evidence/2026-12-29-single-" + name + "-live.json", "utf8")).trials as ReturnType<typeof ownerField>["trials"]);
    assert.equal(await scenarios.count(), 5);
    for (const [caseIndex, scenario] of ["recovered", "denied", "withdrawn", "expired"].entries()) {
      await scenarios.nth(caseIndex + 1).press("Enter");
      for (const writer of [0, 1]) {
        await writers.nth(writer).press("Enter");
        for (const client of [0, 1]) {
          await clients.nth(client).press("Enter");
          const trial = rows[client]!.find(r =>
            r.contributors?.draft === writer && (scenario === "recovered" ? r.exercise?.statusAfterClean || r.phase === "idle"
              : scenario === "denied" ? r.deniedCheck : scenario === "expired" ? r.exercise?.expiredCheck : r.exercise?.withdrawnCheck));
          assert.ok(trial?.contributors);
          const card = await clients.nth(client).innerText();
          assert.ok(card.includes("USD " + trial.inference.usd));
          assert.ok(card.includes((trial.elapsedMs / 1000).toFixed(3) + " s"));
          assert.ok((await result.innerText()).includes((2 - trial.checks.missing) + "/2"));
          assert.ok((await evidence.locator(".insight").innerText()).includes(trial.inference.matched + "/" + trial.inference.attempts));
          for (const step of ["draft", "clean", "challenge", "workaround", "revision"] as const) {
            const slot: number | null = step === "revision"
              ? trial.verifiedDeliveries ? writer : null : trial.contributors[step];
            const item = evidence.locator('[data-step="' + step + '"]');
            if (slot === null) assert.equal(await item.count(), 0);
            else assert.equal(await item.getAttribute("data-member"), slot === 0 ? "Mira" : "Jules");
          }
          const compare = evidence.locator(".compareInvitation");
          const available = scenario === "recovered" && client !== writer;
          assert.equal(await compare.count(), Number(available));
          if (available) {
            await compare.press("Enter");
            assert.match(await clients.nth(client).innerText(), /Original|原房间/);
            const panel = evidence.locator(".invitationPair");
            const costs = await panel.innerText();
            assert.match(costs, writer ? /2\/2.*0\.000372.*1\/2.*0\.001463/s : /1\/2.*0\.000729.*2\/2.*0\.000663/s);
            assert.equal(await evidence.locator('[data-step="clean"]').getAttribute("data-member"), writer ? "Mira" : "Jules");
            if (writer) {
              assert.match(await evidence.innerText(), /retest never started|复测没有启动/);
              assert.match(await evidence.innerText(), lang === "en" ? /without identifying the affected task/ : /无法确定失败发生在哪项任务/);
              assert.doesNotMatch(await evidence.innerText(), /run\/43|v2/);
            } else assert.match(await evidence.innerText(), /run\/43/);
            assert.ok(await fits());
            await page.click("#language");
            assert.equal(await compare.getAttribute("aria-expanded"), "true");
            await page.click("#language");
            await compare.press("Enter");
            assert.equal(await panel.count(), 0);
          }
          const advice = await result.innerText();
          if (trial.phase === "idle") {
            assert.match(advice, /Invite volunteers|公开邀请补位/);
            assert.match(card, /Retest open|复测待认领/);
            assert.doesNotMatch(await evidence.innerText(), /run\/43|v2/);
          } else if (scenario === "recovered") assert.match(advice, /One status read|读取一次房间状态/);
          else {
            assert.match(advice, scenario === "denied" ? /denied|拒绝/ : scenario === "expired" ? /expired|失效/ : /withdrew|撤回/);
            assert.doesNotMatch(await evidence.innerText(), /run\/4[23]|v2/);
          }
          assert.ok(await fits());
        }
      }
    }
    await page.locator("#language").press("Enter");
    assert.equal(await scenarios.last().getAttribute("aria-pressed"), "true");
    assert.equal(await clients.last().getAttribute("aria-pressed"), "true");
    assert.equal(await writers.last().getAttribute("aria-pressed"), "true");
    await page.locator("#language").press("Enter");
    await page.locator(".checkOverlap").press("Enter");
    await page.locator(".overlap").first().waitFor();
    assert.match(await page.innerText("#headline"), /24.*4.*20/);
    assert.match(await page.innerText("#next"), /0\.005266/);
    assert.equal(await page.locator(".overlap").count(), 4);
    await page.locator(".overlap").first().click();
    assert.match(await page.locator("article").first().innerText(), /run\/42.*run\/43/s);
    assert.ok(await fits());
    await page.locator("#zcode").press("Enter");
    await page.locator(".recordings button").first().waitFor();
    assert.equal(await clients.count(), 0);
    assert.match(await page.innerText("#source"), /ZCode/i);
    assert.match(await page.innerText("h1"), /offline|离线/);
    const story = page.locator("#story .decision");
    assert.ok(await story.isVisible());
    assert.match(await story.innerText(), /The app works offline|这款应用可以离线使用/);
    assert.match(await story.innerText(), /empty cache|空缓存/);
    assert.match(await story.innerText(), /run\/41.*run\/42.*run\/43/s);
    assert.match(await story.innerText(), /After the initial online setup|首次联网设置后/);
    assert.match(await story.innerText(), /unpublished|未发布/i);
    assert.match(await page.innerText("#next"), /automated|自动/);
    assert.match(await content(), /8\/10/);
    assert.equal(await page.locator("td [data-issue=true]").count(), 2);
    for (const [index, price] of ["0.000693", "0.000412"].entries()) {
      await page.locator(".recordings button").nth(index).press("Enter");
      const writer = index ? "Jules" : "Mira", checker = index ? "Mira" : "Jules";
      for (const step of ["draft", "clean", "challenge", "workaround", "revision"]) {
        assert.equal(await story.locator('[data-step="' + step + '"] b').first().innerText(),
          step === "draft" || step === "revision" ? writer : checker);
      }
      const note = await page.innerText(".insight");
      assert.ok(note.includes(price));
      assert.match(note, /run\/42.*run\/43/);
      assert.match(note, /4\/4/);
      assert.ok(await fits());
    }
    await page.locator(".recordings .gap").press("Enter");
    assert.match(await page.innerText("#story"), /No one volunteered|无人认领/);
    assert.doesNotMatch(await page.innerText("#story"), /run\/42|run\/43|Accepted locally|已在本机验收/);
    assert.ok(await fits());
    await page.locator("#interruptions").press("Enter");
    await page.waitForSelector(".unclassified[open] li");
    assert.equal(await page.locator(".recordings").count(), 0);
    assert.equal(await page.locator("#story .decision").count(), 0);
    assert.equal(await page.locator("[data-example=true]").count(), 1);
    assert.equal(await page.locator(".unclassified li").count(), 6);
    assert.equal(await page.locator("td [data-issue=true]").count(), 10);
    assert.match(await content(), /After setup unresolved|设置后复测结果未明/);
    assert.match(await content(), /Cancelled decisions 1|决策取消 1/);
    assert.match(await content(), /Extra status reads 1|额外读取状态 1/);
    assert.match(await content(), /2 disputed receipts|2 份回执有争议/);
    for (const size of [960, 1160, width]) {
      await page.setViewportSize({ width: size, height: 810 });
      assert.ok(await fits());
    }
    await page.click("#example");
    await page.waitForSelector("article:nth-of-type(2)");
    assert.equal(await page.locator(".unclassified").count(), 0);
    type Packet = ReturnType<typeof ownerField> & { started: string };
    assert.equal(await page.locator("#saveBatch").count(), 0);
    const fixture = (name: string): Packet => JSON.parse(readFileSync(join(import.meta.dirname,
      "../../docs/evidence/2026-12-28-coverage-" + name + ".json"), "utf8"));
    const rules = fixture("rules"), devices = fixture("devices");
    const pick = async (...records: unknown[]) => {
      await page.setInputFiles("#files", records.map((record, index) => ({
        name: "private-name-" + index + ".json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(record)),
      })));
      await page.waitForFunction(() => !document.getElementById("results")!.hidden ||
        /Could not verify|未通过/.test(document.getElementById("message")!.textContent!));
      assert.equal(await page.inputValue("#files"), "");
      assert.doesNotMatch(await page.innerText("body"), /private-name|private-value/);
    };
    const hostedControls = ["openclaw", "hermes"].map(name => JSON.parse(readFileSync(join(import.meta.dirname,
      "../../docs/evidence/2026-12-29-single-" + name + "-control.json"), "utf8")));
    const live = ["client", "openclaw-live", "hermes-live"].map(name => JSON.parse(readFileSync(join(import.meta.dirname,
      "../../docs/evidence/2026-12-29-single-" + name + ".json"), "utf8")) as Packet);
    for (const packets of [live, live.slice().reverse()]) {
      await pick(...packets);
      assert.match(await page.innerText("#headline"), /4 matching observations|4 条记录重合/);
      assert.match(await page.innerText("#next"), /before adding deliveries|合计交付/);
      const marked = page.locator("td button:has(.overlap)");
      assert.equal(await marked.count(), 4);
      const groups = page.locator("article");
      assert.equal(await groups.count(), 4);
      assert.equal(await page.locator(".notes p").getByText(/observations match earlier|条与此前/).count(), 2);
      for (let i = 0; i < 4; i++) {
        const button = marked.nth(i);
        assert.match((await button.getAttribute("data-case"))!, /\/accepted$/);
        assert.equal(await button.getAttribute("data-issue"), "true");
        await button.press("Enter");
        assert.match(await groups.nth(2 + Math.floor(i / 2)).locator(".insight").innerText(),
          /Matches packet [12], row [126]|与第 [12] 份汇总中同配置的第 [126] 条/);
      }
      await groups.first().locator('[data-case="forward/accepted"]').press("Enter");
      assert.match(await groups.first().locator(".insight").innerText(), /Row 1|组内序号 1/);
      assert.ok(await fits());
    }
    const stalled = live[2]!.trials.find(r => r.phase === "idle")!;
    await pick(live[2], { started: live[2]!.started, ...ownerField([stalled]) });
    assert.match(await page.locator("article").last().locator(".unclassified[open]").innerText(),
      /Matches packet 1|与第 1 份汇总/);
    await pick(...hostedControls);
    assert.equal(await page.locator(".overlap").count(), 0);
    assert.match(await page.innerText("#headline"), /10\/10/);
    const hostedNotes = await page.locator("article .notes").allInnerTexts();
    assert.equal(hostedNotes.length, 2);
    for (const notes of hostedNotes) assert.match(notes, /USD 0\.017 .*USD 0\.00425 /);
    const control = compareOwners([rules, devices]);
    await pick(rules, devices);
    assert.equal(await page.locator("[data-example=true]").count(), 0);
    for (const [i, group] of control.groups.entries()) {
      const card = page.locator("article").nth(i);
      assert.deepEqual(await card.locator(".metrics b").allTextContents(),
        [group.verified + " / " + group.rooms, String(group.missingChecks), (group.elapsedMs / 1000).toFixed(3) + " s"]);
      assert.deepEqual(await card.locator("td button").evaluateAll(list => list.map(el => el.getAttribute("data-case")).sort()),
        control.sharedOnce.slice().sort());
      assert.equal(await card.locator('td button[data-issue=true]').count(), 0);
      assert.match(await card.locator(".notes").innerText(), /USD 0/);
    }
    const first = page.locator("article").first();
    await first.locator('[data-case="reverse/expired"]').click();
    assert.match(await first.locator(".insight").innerText(), /Jules.*\n121\.873 s/);
    const again = { started: rules.started, ...ownerField(devices.trials.slice().reverse()) };
    await pick(rules, devices, again);
    assert.match(await page.innerText("#headline"), /Repeated|等同/);
    assert.equal(await page.locator("article").count(), 3);
    assert.match(await page.locator("article").last().innerText(), /Same trials|等同/);

    const bundled = { started: rules.started, ...ownerField([...rules.trials, ...again.trials]) };
    for (const packets of [[devices, bundled], [bundled, devices]]) {
      await pick(...packets);
      assert.match(await page.innerText("#headline"), /Repeated group|配置组重复/);
      assert.equal(await page.locator("article").count(), 3);
      assert.match(await page.locator("article").last().innerText(), /packet 1|第 1 份/);
      assert.equal(await page.locator("article .notes").getByText(/packet 1|第 1 份/).count(), 1);
      assert.ok(await fits());
    }

    const disputed = { ...devices.trials[0]!, reviews: { confirmed: 1, disputed: 1 } };
    for (const row of [disputed, devices.trials[3]!]) {
      await pick({ ...row, exercise: { ...row.exercise, expiredCheck: "clean" } });
      assert.equal(await page.locator("article").count(), 0);
      assert.equal(await page.locator(".savedWork").count(), 0);
    }
    for (const order of ["forward", "reverse"]) {
      const rows = devices.trials.filter(row => row.exercise?.order === order);
      const accepted = rows.find(row => row.verifiedDeliveries)!;
      const stopped = rows.find(row => row.exercise?.withdrawnCheck)!;
      for (const invalid of [
        { ...accepted, exercise: { ...accepted.exercise, withdrawnCheck: "workaround" } },
        { ...stopped, deniedCheck: "clean" }, { ...stopped, withdrawals: 0 },
      ]) {
        await pick(accepted, invalid);
        assert.ok(await page.isHidden("#results"));
        assert.equal(await page.locator("#saveBatch,article,.savedWork").count(), 0);
      }
    }
    const fileWarning = page.locator("#message");
    const bad = { ...disputed, secret: "private-value" };
    const invalidSet = { ...rules, review: {} };
    for (const [position, files] of [[2, [disputed, bad]], [1, [bad, disputed]], [2, [rules, invalidSet]]] as const) {
      await pick(...files);
      assert.ok((await fileWarning.innerText()).match(new RegExp("file " + position + " of 2|第 " + position + " 份文件")));
      assert.equal(await page.locator("#saveBatch,#saveReview,article").count(), 0);
    }
    await pick(rules, disputed);
    assert.match(await fileWarning.innerText(), /separately|分开导入/);
    assert.doesNotMatch(await fileWarning.innerText(), /[0-9]/);
    await page.setInputFiles("#files", [JSON.stringify(disputed), JSON.stringify(bad), "{private-value"].map((text, i) =>
      ({ name: "private-name-" + i + ".json", buffer: Buffer.from(text), mimeType: "application/json" })));
    await fileWarning.filter({ hasText: /file 2 of 3|第 2 份文件/ }).waitFor();
    for (let i = 0; i < 2; i++) {
      await page.click("#language");
      assert.match(await fileWarning.innerText(), /file 2 of 3|第 2 份文件/);
      assert.doesNotMatch(await page.innerText("body"), /private-name|private-value|SyntaxError/);
      assert.ok(await fits());
    }
    await page.click("#clear");
    assert.equal(await fileWarning.innerText(), "");
    const pendingFeedback = { ...disputed, reviews: { confirmed: 1, disputed: 0 } };
    const withFeedback = (trial: typeof disputed) => ({
      started: devices.started, ...ownerField(devices.trials.with(0, trial).reverse()),
    });
    for (const order of [[pendingFeedback, disputed], [disputed, pendingFeedback]]) {
      await pick(rules, ...order.map(withFeedback));
      assert.match(await page.innerText("#headline"), /Repeated|等同/);
      const notes = page.locator("article").last().locator(".notes");
      assert.match(await notes.innerText(), /Owner feedback differs from packet 2|所有者反馈与第 2 份汇总不同/);
      assert.doesNotMatch(await notes.innerText(), /Usage or price changed|用量或价格有变化/);
      for (const [i, trial] of order.entries()) {
        const group = page.locator("article").nth(i + 1);
        await group.locator('[data-case="forward/accepted"]').click();
        const text = await group.locator(".insight").innerText();
        assert.match(text, /Owner confirmations 1|所有者确认 1/);
        assert.match(text, trial === disputed ? /Disputes 1.*No reply recorded 0|争议 1.*未收到回复 0/
          : /Disputes 0.*No reply recorded 1|争议 0.*未收到回复 1/);
        assert.equal(await group.locator(".contested").count(), Number(trial === disputed));
      }
      assert.ok(await fits());
    }
    await pick({ ...disputed, reviews: undefined });
    assert.match(await first.locator(".notes").innerText(), /Owner feedback was not recorded|未记录所有者反馈/);
    const unknown = { ...disputed, origin: "local", devices: { Mira: "zcode", Jules: "zcode" },
      inference: { attempts: null, matched: 0, pricing: "owner-unknown", usd: null, usdPerVerifiedDelivery: null } };
    // Extra outcomes are projections of synthetic rooms, never real owner evidence.
    const failed = structuredClone(devices.trials[3]!);
    delete failed.deniedCheck;
    failed.elapsedMs = 4179;
    failed.phase = "failed";
    failed.failure = "check-interrupted";
    failed.checks.clean = { started: 1, observed: null, unresolved: true };
    const cancelled = structuredClone(devices.trials[8]!);
    delete cancelled.deniedCheck;
    cancelled.elapsedMs = 2968;
    cancelled.decisions.cancelled = 1;
    const extra = { ...disputed, exercise: { ...disputed.exercise, otherStatusReads: 2 } };
    const expanded = { started: devices.started, ...ownerField([...devices.trials, failed, cancelled, extra]) };
    await pick(rules, expanded);
    const deviceCard = page.locator("article").last();
    assert.equal(await deviceCard.locator("td button[data-issue=true]").count(), 0);
    assert.deepEqual((await deviceCard.locator(".metrics b").allTextContents()).slice(0, 2), ["5 / 13", "16"]);
    const outside = deviceCard.locator(".unclassified");
    assert.ok(await outside.isVisible());
    assert.match(await page.innerText("#headline"), /3 outside|另有 3/);
    assert.equal(await first.locator(".unclassified").count(), 0);
    await outside.locator(":scope > summary").press("Enter");
    const attempts = outside.locator("li");
    assert.equal(await attempts.count(), 3);
    const row = async (i: number) => attempts.nth(i).innerText();
    assert.match(await row(0), /#11.*Mira/);
    assert.match(await row(0), /Check interrupted|检查中断/);
    assert.match(await row(0), /First launch unresolved|首次启动结果未明/);
    assert.match(await row(0), /4\.179 s/);
    assert.match(await row(0), /USD 0/);
    assert.match(await row(1), /#12.*Jules/);
    assert.match(await row(1), /Cancelled decisions 1|决策取消 1/);
    assert.match(await row(1), /Missing checks 2|缺少检查 2/);
    assert.match(await row(2), /Extra status reads 2|额外读取状态 2/);
    assert.match(await row(2), /Disputes 1|争议 1/);
    assert.match(await row(2), /Verified draft|文稿已核验/);
    for (const index of [0, 2]) {
      const line = attempts.nth(index);
      await line.locator(".attemptHistory summary").press("Enter");
      const steps = line.locator(".decision");
      await steps.waitFor();
      assert.match(await steps.innerText(), /Unrecorded agent|未记录执行者/);
      if (index === 0) assert.doesNotMatch(await steps.innerText(), /run\/42|run\/43|v2/);
      else assert.match(await steps.innerText(), /dispute|异议/);
    }
    assert.ok(await fits());
    const early = { ...cancelled, enrolled: 1, exercise: { ...cancelled.exercise, order: null },
      devices: unknown.devices, origin: unknown.origin, inference: unknown.inference };
    await pick(early);
    await first.locator(".unclassified > summary").press("Enter");
    assert.match(await content(), /Order unknown|加入顺序未知/);
    assert.match(await first.locator(".unclassified li").innerText(), /Unknown|未知费用/);
    assert.doesNotMatch(await content(), /USD 0|4\.179 s/);
    assert.ok(await fits());
    assert.match(await first.locator(".unclassified li").innerText(), /Device usage undisclosed|设备未提供用量/);
    const gateway = { ...cancelled, origin: "local", decisions: { ...cancelled.decisions, turns: 2 } };
    delete gateway.devices;
    const sample = (attempts: number, matched: number, usageStatus?: string) => ({
      ...gateway, inference: { pricing: "gateway-estimate", attempts, matched, usd: null, usdPerVerifiedDelivery: null,
        ...(usageStatus && { usageStatus }) },
    });
    await pick(sample(0, 0), sample(2, 0), sample(2, 1), sample(1, 1));
    await first.locator(".unclassified > summary").press("Enter");
    const costs = await first.locator(".unclassified li").allInnerTexts();
    assert.match(costs[0]!, /2 decisions · 0 model requests|决策 2 次 · 模型请求 0 次/);
    assert.match(costs[1]!, /Match status unknown|匹配状态未知/);
    assert.match(costs[2]!, /Usage matched 1\/2|用量匹配 1\/2/);
    assert.match(costs[3]!, /Usage matched 1\/1|用量匹配 1\/1/);
    assert.match(costs[3]!, /1 decision without a request|1 次决策未发起请求/);
    assert.doesNotMatch(await content(), /USD 0/);
    assert.ok(await fits());
    await pick(...["unchecked", "unavailable", "refreshing", "checked"].map(s => sample(2, 0, s)));
    await first.locator(".unclassified > summary").press("Enter");
    const statuses = await first.locator(".unclassified li").allInnerTexts();
    assert.match(statuses[0]!, /Usage unchecked|尚未核对用量/);
    assert.match(statuses[1]!, /Usage unavailable|无法核对用量/);
    assert.match(statuses[2]!, /Lookup in progress at export|导出时正在核对/);
    assert.match(statuses[3]!, /Usage matched 0\/2|用量匹配 0\/2/);
    assert.doesNotMatch(await content(), /USD 0/);
    assert.ok(await fits());
    const waiting = { ...disputed, reviews: undefined, phase: "review", draft: { ...disputed.draft, accepted: false },
      contributors: { draft: 1, clean: 1, challenge: 0, workaround: 0 },
      verifiedDeliveries: 0, inference: { ...disputed.inference, usdPerVerifiedDelivery: null } };
    const work = first.locator(".savedWork");
    const paused = rows[1]!.find(trial => trial.phase === "idle")!;
    await pick(paused);
    assert.match(await work.innerText(), /run\/42.*(Invite volunteers|公开邀请补位)/s);
    assert.doesNotMatch(await work.innerText(), /lost reply|回执丢失|run\/43|v2/i);
    const delayed = JSON.parse(readFileSync("docs/evidence/2026-12-29-delayed-draft.json", "utf8"));
    for (const trial of delayed.trials) {
      await pick(trial);
      const saved = await work.innerText();
      assert.match(saved, /run\/42.*run\/43.*(Accepted locally|已在本机验收).*(Failed 1|失败 1)/s);
      assert.match(saved, /outside the comparison|不纳入对照/);
      assert.equal(await work.locator(".blocked").count(), 0);
      assert.ok(await fits());
    }
    await pick(sample(0, 0));
    assert.match(await work.innerText(), /Cancelled 1|取消 1/);
    for (const count of [0, 1, 2]) {
      await pick({ ...sample(2 - count, 0), phase: count ? "failed" : "idle", withdrawals: 0,
        draft: { version: null, accepted: false, challenged: false, supported: false },
        decisions: { ...gateway.decisions, failed: count, cancelled: 0 } });
      const note = await work.locator(".blocked").innerText();
      if (count) {
        assert.ok(note.includes("Failed " + count) || note.includes("失败 " + count));
        assert.doesNotMatch(note, /No one volunteered|无人认领|Mira|Jules/);
      } else {
        assert.match(note, /No browser check started|浏览器检查未启动/);
        assert.doesNotMatch(note, /No one volunteered|无人认领/);
      }
    }
    await pick(waiting);
    assert.match(await work.innerText(), /Awaiting requester review at export|保存时待请求人验收/);
    assert.deepEqual(await work.locator(".credit b").allTextContents(), ["Jules", "Jules", "Mira", "Mira", "Jules"]);
    await pick({ ...waiting, phase: "stopped", withdrawals: 1 });
    assert.match(await work.innerText(), /Stopped before acceptance|验收前已停止/);
    assert.equal(await work.locator("[data-step=revision] b").innerText(), "Jules");
    assert.equal(await work.locator("button").count(), 0);
    assert.ok(await fits());
    const interrupted = { ...failed, checks: { clean: disputed.checks.clean, workaround: failed.checks.clean, missing: 1 },
      draft: { ...failed.draft, challenged: true }, contributors: { draft: 1, clean: 1, challenge: 0, workaround: 0 } };
    await pick(interrupted, disputed);
    assert.match(await page.locator(".batchWork>div").first().innerText(), /Mira[\s\S]*(Retests started|发起复测) 1/);
    assert.match(await page.innerText("#batch"), /Verified deliveries 1|1 次核验交付/);
    await pick(interrupted);
    assert.match(await work.innerText(), /run\/42.*(No confirmed result|尚未确认结果)/s);
    assert.doesNotMatch(await work.innerText(), /run\/43|v2|Accepted locally|已在本机验收/);
    assert.deepEqual(await work.locator(".credit b").allTextContents(), ["Jules", "Jules", "Mira", "Mira"]);
    assert.ok(await fits());
    assert.match(await work.innerText(), /cause was not recorded|没有具体原因/);
    const timeout = { ...interrupted, elapsedMs: 41_000, failure: "check-timeout" };
    await pick(timeout);
    assert.match(await work.innerText(), /run\/42.*Mira.*(30 seconds|30 秒)/s);
    assert.doesNotMatch(await work.innerText(), /run\/43|v2|expired|过期/);
    assert.ok(await fits());
    await pick({ ...timeout, failure: "check-interrupted" });
    assert.doesNotMatch(await work.innerText(), /30 seconds|30 秒/);
    await pick({ ...timeout, failure: "unexpected-observation" });
    assert.match(await work.innerText(), /unexpected result|与预期不符/);
    await pick({ ...timeout, checks: disputed.checks });
    assert.equal(await page.locator(".savedWork").count(), 0);
    await pick({ ...interrupted, contributors: { ...interrupted.contributors, challenge: 1 } });
    assert.ok(await page.isHidden("#results"));
    assert.equal(await page.locator(".savedWork").count(), 0);
    await pick(disputed);
    assert.match(await first.locator(".decision").innerText(), /Unrecorded agent|未记录执行者/);
    assert.match(await first.locator(".decision .contested").innerText(), /dispute|异议/);
    assert.doesNotMatch(await first.locator(".decision").innerText(), /Mira|Jules/);
    const partial = { started: devices.started, ...ownerField([unknown]) };
    await pick(partial);
    assert.equal(await page.locator(".unclassified").count(), 0);
    assert.equal(await first.locator('td button[data-issue=true]').count(), 10);
    assert.match(await page.innerText("#headline"), /1\/10/);
    assert.match(await content(), /disputed receipts|回执有争议/);
    assert.match(await content(), /Device cost unknown|设备费用未知/);
    assert.doesNotMatch(await content(), /USD 0/);
    await first.locator('[data-case="reverse/denied"]').click();
    assert.match(await first.locator(".insight").innerText(), /Jules.*\n.*(saved outcome|已保存记录)/);
    assert.ok(await fits());
    await pick(disputed, disputed, devices.trials[1]);
    assert.match(await first.locator('[data-case="forward/accepted"]').innerText(), /Repeated|重复/);
    assert.equal(await first.locator(".metrics b").first().innerText(), "3 / 3");
    await page.click("#language");
    assert.match(await page.innerText("#source"), lang === "en" ? /房间记录/ : /ROOM FILES/);
    await page.click("#language");
    // Constructed pricing and review fields exercise the schema only.
    // Never persist them or present them as observations from owners.
    const local = rules.trials.map(row => ({ ...row, origin: "local" }));
    const priced = local[0]!;
    priced.decisions = { configuredClients: 2, turns: 4, failed: 0, cancelled: 0 };
    priced.inference = { attempts: 4, matched: 4, pricing: "gateway-estimate", usd: 0.004, usdPerVerifiedDelivery: 0.004 };
    const missing = { ...priced, inference: { ...priced.inference, usd: null, usdPerVerifiedDelivery: null, matched: 3 } };
    const short = { ...priced, decisions: { ...priced.decisions, turns: 3 },
      inference: { ...priced.inference, attempts: 3, matched: 3, usd: 0.003, usdPerVerifiedDelivery: 0.003 } };
    // Identical contributions cannot identify the member connected to a single client.
    const one = { ...priced, contributors: { draft: 0, clean: 1, challenge: 1, workaround: 1 },
      decisions: { ...priced.decisions, configuredClients: 1, turns: 1 },
      inference: { ...priced.inference, attempts: 1, matched: 1, usd: 0.001, usdPerVerifiedDelivery: 0.001 } };
    const mira = { ...one, hostedMember: 0 }, jules = { ...one, hostedMember: 1 };
    await pick(mira, jules, one);
    const routes = page.locator(".choiceRoutes");
    assert.equal(await routes.count(), 3);
    assert.match(await routes.nth(0).innerText(), /Mira \/ OpenClaw.*Jules \/ (Rules|规则)/s);
    assert.match(await routes.nth(1).innerText(), /Mira \/ (Rules|规则).*Jules \/ Hermes/s);
    assert.match(await routes.nth(2).innerText(), /Agent unknown|未记录接入/);
    assert.doesNotMatch(await routes.nth(2).innerText(), /Mira|Jules/);
    assert.ok(await fits());
    await pick(jules);
    assert.match(await routes.innerText(), /Jules \/ Hermes.*(whether to volunteer|是否认领).*(supplies the wording|演练预设)/s);
    assert.equal(await work.locator('[data-step="draft"]').getAttribute("data-member"), "Mira");
    assert.match(await first.locator(".notes").innerText(), /USD 0\.001/);
    assert.ok(await fits());
    await pick(short);
    const issue = first.locator(".unclassified[open]");
    assert.match(await issue.innerText(), /Recorded 3 client decisions.*4–6.*both checks|记录了 3 次客户端判断.*两项检查.*4–6/);
    assert.match(await issue.innerText(), /USD 0\.003/);
    assert.ok(await fits());
    await pick(priced, missing);
    assert.equal(await issue.count(), 0);
    assert.match(await content(), /Gateway estimate|网关估算/);
    assert.match(await content(), /(Priced subtotal|已知小计) USD 0\.004/);
    assert.match(await content(), /cost per delivery are unknown|交付费用未知/);
    await first.locator('[data-case="forward/accepted"]').click();
    assert.match(await first.locator(".insight").innerText(), /Usage matched 3\/4|用量匹配 3\/4/);
    const reviewed = { started: rules.started, ...ownerField(local) };
    const previous = { started: rules.started, ...ownerField([missing]) };
    for (const pair of [[reviewed, previous], [previous, reviewed]]) {
      await pick(...pair);
      assert.match(await page.innerText("#headline"), /Repeated group|配置组重复/);
      assert.equal(await page.locator("article").count(), 3);
      assert.equal(await page.locator(".notes").getByText(/Usage or price changed|用量或价格有变化/).count(), 1);
      assert.match(await content(), /USD 0\.004/);
      assert.match(await content(), /cost per delivery are unknown|交付费用未知/);
      assert.ok(await fits());
    }
    await pick(reviewed, { started: rules.started, ...ownerField([{ ...missing, reviews: disputed.reviews }]) });
    const combinedNotes = await page.locator("article").last().locator(".notes").innerText();
    assert.match(combinedNotes, /Owner feedback differs|所有者反馈与/);
    assert.match(combinedNotes, /Usage or price changed|用量或价格有变化/);
    const review = { basis: reviewed.basis, authenticatedOwners: 2, independentlyProvisioned: true,
      isolatedRuntimes: true, unscriptedChoices: true, unrelatedSignerRefused: true, lostReplyChecked: true,
      noDisclosure: true, disputes: "none" };
    await pick({ ...reviewed, review });
    assert.equal(await page.locator("article").count(), 2);
    assert.match(await content(), /Operator review recorded|已附人工评审/);
    assert.equal(await page.locator("#saveBatch").count(), 0);
    assert.match(await page.innerText("#headline"), /0\/10/);
    const reordered = { started: rules.started, ...ownerField(local.slice().reverse()), review };
    for (const records of [[sample(2, 1, "unchecked")], [sample(2, 0, "private-value")], [sample(0, 0, "checked")],
      [partial, disputed], [{ ...rules, basis: devices.basis }],
      [{ ...jules, hostedMember: "private-value" }], [{ ...priced, hostedMember: 0 }],
      [{ ...rules, summary: { ...rules.summary, verified: 10 } }], [{ ...rules, review: {} }],
      [{ ...disputed, secret: "private-value" }], [reordered]]) {
      await pick(...records);
      assert.ok(await page.isHidden("#results"));
      assert.equal(await page.locator("article").count(), 0);
      assert.match(await page.innerText("#message"), /Could not verify|未通过/);
    }
    await page.click("#example");
    await page.waitForSelector("article");
    // A late read cannot bring a cleared result back.
    for (const late of [disputed, bad]) await page.evaluate(async record => {
      const file = new File([JSON.stringify(record)], "late.json");
      let release!: () => void;
      const wait = new Promise<void>(resolve => { release = resolve; });
      const read = file.text.bind(file);
      file.text = () => wait.then(read);
      const files = new DataTransfer();
      files.items.add(file);
      const input = document.querySelector<HTMLInputElement>("#files")!;
      input.files = files.files;
      input.dispatchEvent(new Event("change"));
      document.getElementById("clear")!.click();
      release();
      await new Promise(resolve => setTimeout(resolve, 100));
    }, late);
    assert.equal(await fileWarning.innerText(), "");
    assert.ok(await page.isHidden("#results"));
    assert.equal(await page.locator("article").count(), 0);
    assert.equal(await page.locator("#saveBatch").count(), 0);
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    assert.deepEqual(unexpected, []);
    t.diagnostic(JSON.stringify({ width, ms: Math.ceil(performance.now() - begin), unexpected: unexpected.length }));
  });
}

for (const [width, lang] of [[1280, "en"], [320, "zh"]] as const) {
  test("Reader records first explanations offline / " + lang, { timeout: 30_000 }, async t => {
    const start = performance.now();
    const app = await startOwners(0);
    t.after(app.close);
    const browser = await scriptedBrowser(t);
    const page = await browser.newPage({ viewport: { width, height: 810 } });
    page.setDefaultTimeout(3500);
    const unexpected: string[] = [];
    page.on("pageerror", e => unexpected.push(e.message));
    await page.clock.install();
    await page.goto(app.url + "/review#" + lang + "-reader");
    await page.context().setOffline(true);
    page.on("request", r => unexpected.push(r.method()));
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const story = page.locator("#story");
    const next = page.locator(".reader>button.primary");
    const saves: string[] = [];
    const download = async () => {
      const file = page.waitForEvent("download");
      await page.locator(".reader>button").last().press("Enter");
      saves.push(readFileSync(await (await file).path(), "utf8"));
    };
    assert.ok(await fits());
    await page.locator("#language").press("Enter");
    assert.equal(await page.locator("html").getAttribute("lang"), lang === "zh" ? "en" : "zh-CN");
    await page.locator("#language").press("Enter");
    for (let i = 0; i < 9; i++) {
      assert.equal(await page.locator("#story,fieldset,.actions,details").count(), 0);
      await next.press("Enter");
      assert.equal(await page.locator(".recordings,.choices,.stops,fieldset,.ruleAnswer,.runCost").count(), 0);
      assert.ok(await fits());
      const text = await story.innerText();
      if (i < 7) {
        assert.equal(await story.locator("[data-step=draft]").getAttribute("data-member"),
          [1, 5, 6].includes(i) ? "Jules" : "Mira");
      }
      if (i === 0) assert.match(text, /questions v1|质疑 v1/);
      if (i === 1) assert.match(text, /supports v1|支持 v1/);
      if (i === 2) assert.match(text, /No usable reply|未收到有效回复/);
      if (i === 3) assert.match(text, /Awaiting requester|待请求人/);
      if (i === 4) assert.match(text, /run\/43.*(Stopped before|验收前已停止)/s);
      if (i === 5) {
        assert.match(text, /receipt|原回执/);
        assert.doesNotMatch(text, /run\/43|v2/);
      }
      if (i === 6) assert.match(text, /Accepted locally|已在本机验收/);
      if (i === 7) assert.match(text, /Atlas 8.*run-102/s);
      if (i === 8) assert.match(text, /Flora 3.*run-105.*(CASE B|示例 B).*(No supported answer|未给出有依据的答案)/s);
      if (!i) {
        await page.clock.fastForward(30001);
      } else if (i === 1) {
        await page.evaluate(() => {
          Object.defineProperty(document, "hidden", { configurable: true, value: true });
          document.dispatchEvent(new Event("visibilitychange"));
          Reflect.deleteProperty(document, "hidden");
        });
      } else await page.locator(".readerBar button").press("Enter");
      assert.equal(await page.locator("#story,fieldset").count(), 0);
      await page.locator(".reader>button").press("Enter");
      assert.ok(await next.isDisabled());
      assert.ok(await fits());
      await page.locator(i === 1 ? "[data-value=yes]" : "[data-value=no]").press("Enter");
      if (i === 0) {
        await page.locator("[data-value=incorrect]").nth(1).press("Enter");
        await page.locator("[data-value=incorrect]").nth(2).press("Enter");
        await page.locator(".reader>button").last().press("Enter");
        assert.ok(await next.isDisabled());
        await page.selectOption("select", "review");
      } else if (i === 1) await page.locator(".reader>button").last().press("Enter");
      else await page.locator("[data-value=correct]").evaluateAll(buttons => buttons.forEach(b => (b as HTMLButtonElement).click()));
      await next.press("Enter");
      if (i < 2) await download();
    }
    assert.equal(await page.locator("details").count(), 9);
    assert.ok(await fits());
    await download();
    const raw = saves[2]!;
    assert.doesNotMatch(raw, /passed|verified|https?:|run-105|run\/42|Mira|Jules|Chrome|ZCode/);
    const data = JSON.parse(raw);
    assert.equal(data.language, lang);
    assert.equal(data.observations.length, 9);
    const [one, two, three] = data.observations;
    assert.equal(one.width, width);
    assert.equal(one.end, "timeout");
    assert.ok(one.elapsedMs >= 30000);
    assert.equal(one.firstError, "review");
    assert.equal(one.observations.author, "incorrect");
    assert.equal(one.observations.task, "missing");
    assert.equal(two.end, "hidden");
    assert.equal(two.prompted, true);
    assert.equal(three.end, "done");
    assert.equal(three.firstError, null);
    assert.equal(three.observations.decision, "correct");
    assert.equal(unexpected.length, 0);
    const dir = mkdtempSync(join(tmpdir(), "egen-reader-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const kit = readerKit();
    for (const [filename, text] of Object.entries(kit)) writeFileSync(join(dir, filename), text);
    const offline = await browser.newPage({ viewport: { width, height: 810 } });
    await offline.context().setOffline(true);
    offline.setDefaultTimeout(4000);
    offline.on("pageerror", () => unexpected.push("script error"));
    offline.on("request", r => { if (!r.url().startsWith("file:")) unexpected.push(r.method()); });
    await offline.goto(pathToFileURL(join(dir, "reader-" + lang + ".html")).href);
    await offline.locator(".reader>.primary").waitFor();
    assert.equal(await offline.locator("html").getAttribute("lang"), lang === "zh" ? "zh-CN" : "en");
    await offline.goto(pathToFileURL(join(dir, "observer.html")).href + "#" + lang);
    const choose = async (...samples: string[]) => offline.setInputFiles("#files", samples.map((text, i) => ({
      name: "local-" + i + ".json", mimeType: "application/json", buffer: Buffer.from(text),
    })));
    const good = async () => {
      await choose(raw, ...saves);
      await offline.locator(".totals").waitFor();
      assert.deepEqual(await offline.locator(".totals b").allTextContents(), ["1", "9", "2", "12"]);
      assert.match(await offline.innerText(".firstFact"), /Jules/);
    };
    // Keep the overall counts identical while swapping which reading received a hint.
    const misread = JSON.parse(saves[0]!);
    const explained = structuredClone(misread);
    explained.slot = crypto.randomUUID();
    const wrong = misread.observations[0], right = explained.observations[0];
    wrong.elapsedMs = right.elapsedMs = 30000;
    right.firstError = null;
    for (const key of Object.keys(right.observations)) right.observations[key] = "correct";
    const firstReading = offline.locator(".firstReading");
    for (const hinted of [true, false]) {
      wrong.prompted = hinted;
      right.prompted = !hinted;
      await choose(JSON.stringify(misread), JSON.stringify(explained));
      const review = firstReading.locator(".point").filter({ hasText: "Jules" }).first();
      await review.filter({ hasText: hinted ? /Mistaken 0|误解 0/ : /Mistaken 1|误解 1/ }).waitFor();
      assert.match(await firstReading.innerText(), /Included 1 of 2|共 2 份首题记录，纳入 1 份/);
      assert.ok(await offline.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    wrong.end = "hidden";
    await choose(JSON.stringify(misread));
    await firstReading.filter({ hasText: /unknown|无法判断/ }).waitFor();
    assert.equal(await firstReading.locator(".point").count(), 0);
    await good();
    await offline.locator("summary").first().press("Enter");
    assert.match(await offline.innerText(".focus"), /Jules/);
    assert.ok(await offline.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await offline.click("#language");
    assert.equal(await offline.locator("#sessions details").count(), 9);
    assert.doesNotMatch(await offline.innerText("main"), new RegExp(data.slot));
    const conflict = JSON.parse(saves[0]!);
    conflict.observations[0].firstError = "author";
    await choose(raw, JSON.stringify(conflict));
    await offline.locator("#message").filter({ hasText: /disagree|冲突/ }).waitFor();
    assert.equal(await offline.locator(".totals, #sessions details, .firstReading").count(), 0);
    await good();
    await choose(JSON.stringify({ ...data, note: "private-note" }));
    await offline.locator("#message").filter({ hasText: /Invalid|未通过/ }).waitFor();
    assert.doesNotMatch(await offline.innerText("main"), /private-note/);
    assert.equal(await offline.locator(".totals, #sessions details, .firstReading").count(), 0);
    await good();
    await offline.click("#clear");
    assert.equal(await offline.locator(".totals, #sessions details, .firstReading").count(), 0);
    assert.deepEqual(unexpected, []);
    t.diagnostic("Nine scripted observations and offline review in " + Math.round(performance.now() - start) + " ms");
  });
}

for (const [lang, width] of [["en", 1280], ["zh", 1280], ["zh", 320], ["en", 320]] as const) {
  test("Single first reading from the offline observer / " + lang + " / " + width, { timeout: 30_000 }, async t => {
    const dir = mkdtempSync(join(tmpdir(), "egen-single-reader-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    for (const [file, text] of Object.entries(readerKit())) writeFileSync(join(dir, file), text);
    const browser = await scriptedBrowser(t);
    const observer = await browser.newPage({ viewport: { width, height: 840 } });
    const context = observer.context();
    context.setDefaultTimeout(4000);
    await context.setOffline(true);
    const unexpected: string[] = [];
    context.on("request", r => { if (!r.url().startsWith("file:")) unexpected.push(r.method()); });
    context.on("weberror", () => unexpected.push("page error"));
    const fit = async (p: Page) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const started = performance.now();
    await observer.goto(pathToFileURL(join(dir, "observer.html")).href + "#" + lang);
    const links = observer.locator("#openings a");
    await links.first().waitFor();
    assert.equal(await links.count(), 10);
    assert.ok(await links.last().evaluate(e => e.getBoundingClientRect().bottom <= innerHeight));
    await fit(observer);
    const files: string[] = [];
    for (const [i, name] of ["paused", "retested", "unclaimed", "no-retest-claim",
      "awaiting-approval", "claim-stopped", "reverse-stopped", "launch-unresolved", "expiry-pair", "reverse-expiry-pair"].entries()) {
      const tab = context.waitForEvent("page");
      await links.nth(i).press("Enter");
      const page = await tab;
      const next = page.locator(".reader>button.primary");
      await next.waitFor();
      if (i >= 8 && width === 320) await page.setViewportSize({ width, height: 680 });
      assert.equal(await page.evaluate(() => !!window.opener), false);
      for (const [step, choice] of [lang, lang === "zh" ? "en" : "zh", lang].entries()) {
        if (step) await page.click("#language");
        assert.equal(new URL(page.url()).hash, "#" + choice + "-sample-" + (i + 1));
        assert.equal(await page.locator("html").getAttribute("lang"), choice === "zh" ? "zh-CN" : "en");
        assert.match(await next.innerText(), /1 \/ 1/);
        assert.doesNotMatch(await page.innerText("main"), /Jules|Mira|run\//);
      }
      await next.press("Enter");
      const story = page.locator("#story");
      await story.waitFor();
      assert.equal(await page.locator("#story button,.pauseTabs,fieldset,details,.checkTrail").count(), 0);
      const text = await story.innerText();
      if (i < 3) assert.ok(text.includes(["1/2", "2/2", "0/2"][i]!));
      for (const area of [i < 3 ? ".routeResult" : i < 8 ? ".claimStatus" : ".expiryStates", ".resolution"]) {
        assert.ok(await story.locator(area).evaluate(e => e.getBoundingClientRect().bottom <= innerHeight));
      }
      if (i < 2) {
        const summary = await story.locator(".routeResult").innerText();
        assert.match(summary, /Mira/);
        assert.match(summary, /first use failed offline|首次断网启动失败/);
      }
      if (i !== 1) assert.doesNotMatch(text, /run\/43|v2|0\.000599/);
      if (i === 0) {
        assert.match(text, /Neither model|尚未收到/);
        assert.equal(await story.locator("[data-invitation]").count(), 0);
      } else if (i === 1) {
        assert.match(text, /separate approval|单次批准/);
        assert.equal(await story.locator("[data-step=workaround]").getAttribute("data-member"), "Jules");
        assert.equal(await story.locator("[data-invitation=workaround]").count(), 1);
      } else if (i === 2) {
        assert.equal(await story.locator("[data-step]").count(), 0);
        assert.equal(await story.locator("[data-invitation=clean]").count(), 1);
        assert.match(text, /Four decisions|4 次模型决策/);
      } else if (i >= 8) {
        const checker = i === 8 ? "Mira" : "Jules", writer = i === 8 ? "Jules" : "Mira";
        const states = story.locator(".expiryStates");
        assert.match(await states.innerText(), /SAME ROOM|同一房间/);
        assert.ok((await states.locator("h2").innerText()).includes(checker));
        assert.match(await states.locator("p").first().innerText(), /Reply expired.*Room open|回复过期.*房间开放/);
        assert.match(await states.locator("p").last().innerText(), /withdrawn.*Room stopped|撤回授权.*房间停止/);
        for (const ref of await states.locator("code").allInnerTexts()) assert.match(ref, /^run\/42.* 0$/);
        assert.equal(await states.locator("code").count(), 2);
        assert.equal(await story.locator("[data-step=draft]").getAttribute("data-member"), writer);
        for (const step of ["clean", "challenge", "claim"]) {
          assert.equal(await story.locator("[data-step=" + step + "]").getAttribute("data-member"), checker);
        }
        assert.equal(await story.locator("[data-step=workaround],.filePair,#expiryExample").count(), 0);
        assert.doesNotMatch(text, /Both saves|两份记录和质疑|Why keep|为什么每个房间|four decisions|四次决策/);
        if (width === 320) {
          assert.ok(await story.locator(".resolution").evaluate(e => e.getBoundingClientRect().bottom <= 680));
        }
      } else {
        assert.equal(await story.locator(".claimTabs,.claimMoments,.actions").count(), 0);
        const proof = story.locator(".claimProof");
        assert.match(await proof.innerText(), i === 6 ? /Mira.*Jules.*run\/42/ : /Jules.*Mira.*run\/42/);
        assert.match(await proof.innerText(), /empty cache|空缓存/);
        if (width === 320) assert.ok(await proof.evaluate(e => e.getBoundingClientRect().bottom <= 680));
        assert.doesNotMatch(text, /Select “After stop”|选择「停止后」/);
        assert.equal(await story.locator("[data-step=challenge]").getAttribute("data-member"), i === 6 ? "Mira" : "Jules");
        assert.equal(await story.locator("[data-unclaimed]").count(), Number(i === 3));
        assert.equal(await story.locator("[data-step=workaround]").count(), Number(i === 7));
        assert.equal(await story.locator("[data-step=claim]").count(), Number(i >= 4 && i <= 6));
        assert.equal(/was awaiting a signed reply|当时在等.*签名回复/.test(text), i === 4);
        if (i === 4) assert.match(text, /already signed locally|是否已在本机签名/);
        if (i === 7) assert.match(text, /original receipt|原回执/);
        if (i === 5 || i === 6) assert.match(text, /fresh permission|另行授权/);
      }
      await fit(page);
      await page.locator(".readerBar button").press("Enter");
      assert.equal(await page.locator("#story,fieldset").count(), 0);
      await page.locator(".reader>button").press("Enter");
      const questions = page.locator("fieldset");
      assert.equal(await questions.count(), i >= 8 ? 7 : [7, 9, 6][i] ?? 6);
      await questions.first().locator(i === 1 || i === 9 ? "[data-value=yes]" : "[data-value=no]").press("Enter");
      await questions.nth(i === 1 || i === 2 ? 1 : 4).locator("[data-value=incorrect]").press("Enter");
      if (i >= 8) {
        await questions.nth(2).locator("[data-value=incorrect]").press("Enter");
        await page.locator("select").selectOption("evidence");
      }
      await page.locator(".reader>button:not(.primary)").press("Enter");
      await fit(page);
      await next.press("Enter");
      assert.equal(await page.locator("details").count(), 1);
      const download = page.waitForEvent("download");
      await page.locator(".reader>button").press("Enter");
      const raw = readFileSync(await (await download).path(), "utf8");
      const data = JSON.parse(raw);
      assert.equal(data.format, "egen.reader-sample.v1");
      assert.equal(data.observations.length, 1);
      assert.equal(data.observations[0].case, name);
      if (i >= 8) {
        assert.equal(data.observations[0].firstError, "evidence");
        assert.equal(data.observations[0].observations.expiry, "incorrect");
        assert.equal(data.observations[0].observations.withdrawal, "missing");
      }
      assert.equal(data.language, lang);
      assert.doesNotMatch(raw, /Mira|Jules|run\/|file:|https?:/);
      files.push(raw);
      await page.close();
    }
    await observer.setInputFiles("#files", [...files, ...files].map((raw, i) => ({
      buffer: Buffer.from(raw), name: i + ".json", mimeType: "application/json",
    })));
    await observer.locator(".totals").waitFor();
    assert.deepEqual(await observer.locator(".totals b").allTextContents(), ["10", "10", "12", "44"]);
    assert.match(await observer.innerText("#summary"), /0 unrecorded|0 题无记录/);
    const first = observer.locator(".firstReading");
    assert.equal(await first.count(), 10);
    assert.match(await first.filter({ hasText: /Two saves · Mira tests|两份记录 · Mira 检查/ }).innerText(), /Both saves|两份记录和质疑/);
    assert.match(await first.filter({ hasText: /Two saves · Jules tests|两份记录 · Jules 检查/ }).innerText(), /Hint given|有提示/);
    assert.match(await first.filter({ hasText: /Awaiting a signed reply|等待签名回复/ }).innerText(), /may already have signed locally|可能已在本机签名/);
    assert.match(await first.filter({ hasText: /Stop after Mira’s claim|Mira 认领后停止/ }).innerText(), /fresh permission|重新授权/);
    assert.match(await first.filter({ hasText: /Result unresolved|结果未明/ }).innerText(), /original receipt|原回执/);
    assert.match(await first.filter({ hasText: /Before the invitation|邀请复测前/ }).innerText(), /The requester paused|请求人选择暂停/);
    assert.match(await first.filter({ hasText: /Approved retest|已批准复测/ }).innerText(), /unknown|无法判断/);
    assert.match(await first.filter({ hasText: /Unclaimed first check|首次检查无人认领/ }).innerText(), /Four model decisions|四次模型决策/);
    assert.equal(await links.count(), 0);
    await fit(observer);
    assert.deepEqual(unexpected, []);
    t.diagnostic(JSON.stringify({ lang, width, elapsedMs: Math.ceil(performance.now() - started), unexpected }));
  });
}

for (const [lang, width] of [["en", 1280], ["zh", 320]] as const) {
  test("Direct collaboration replay / " + lang, { timeout: 20_000 }, async t => {
    const files = readerKit();
    const dir = mkdtempSync(join(tmpdir(), "egen-collaboration-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const browser = await scriptedBrowser(t);
    const page = await browser.newPage({ viewport: { width, height: 840 } });
    await page.context().setOffline(true);
    page.setDefaultTimeout(5000);
    const unexpected: string[] = [];
    page.on("pageerror", e => unexpected.push(e.name));
    page.on("request", r => { if (!r.url().startsWith("file:")) unexpected.push(r.method()); });
    page.on("download", () => unexpected.push("download"));
    const open = async (name: keyof typeof files) => {
      const file = join(dir, name);
      const body = files[name];
      assert.equal(typeof body, "string", name);
      writeFileSync(file, body);
      await page.goto(pathToFileURL(file).href);
    };
    const start = performance.now();
    await open(`collaboration-${lang}.html`);
    const story = page.locator("#story");
    const cases = story.locator(".inviteTabs button");
    await cases.first().waitFor();
    const ms = Math.ceil(performance.now() - start);
    assert.ok(ms < 5000);
    assert.equal(await page.locator("html").getAttribute("lang"), lang === "zh" ? "zh-CN" : "en");
    assert.equal(await cases.count(), 3);
    assert.match(await cases.first().innerText(), /ZCode/);
    assert.match(await page.innerText("#guide"), /One Mac automated signing and acceptance|一台 Mac 自动完成/);
    assert.equal(await cases.filter({ hasText: /Scripted control|脚本演练/ }).count(), 2);
    for (const [step, actor] of [["draft", "Jules"], ["clean", "Jules"], ["challenge", "Mira"], ["workaround", "Mira"]]) {
      assert.equal(await story.locator('[data-step="' + step + '"]').getAttribute("data-member"), actor);
    }
    assert.match(await story.innerText(), /run\/42[\s\S]*run\/43/);
    assert.match(await story.innerText(), /Accepted locally|已在本机验收/);
    assert.match(await story.innerText(), /Magpie.*0\.001249/);
    const nav = page.locator("#collaboration");
    assert.ok(await nav.isVisible());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const trail = story.locator(".checkTrail");
    const first = trail.locator('[data-check-stage="clean"]');
    const retest = trail.locator('[data-check-stage="workaround"]');
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const launched = async (card: typeof first, member: string, receipt?: string) => {
      assert.ok((await card.locator(".volunteer").innerText()).includes(member));
      assert.match(await card.locator(".permission").innerText(), new RegExp(member + ".*(approved once|单次授权)"));
      if (receipt) assert.ok((await card.locator(".hostResult").innerText()).includes(receipt));
      else assert.match(await card.locator(".hostResult").innerText(), /result unknown|结果未确认/);
      assert.ok(await fits());
    };
    const noLaunch = async (owner: RegExp, reply: RegExp) => {
      assert.match(await retest.locator(".volunteer").innerText(), owner);
      assert.match(await retest.locator(".permission").innerText(), reply);
      assert.doesNotMatch(await retest.innerText(), /approved once|单次授权|run\/43/);
      assert.match(await retest.locator(".hostResult").innerText(), /Not started|未启动/);
      assert.ok(await fits());
    };
    assert.equal(await trail.count(), 1);
    assert.match(await trail.innerText(), /Automated|自动签署/);
    const a = (await first.boundingBox())!;
    const b = (await retest.boundingBox())!;
    assert.equal(width === 320 ? a.x : a.y, width === 320 ? b.x : b.y);
    assert.ok(Math.abs(b.x + b.width - a.x - (await trail.boundingBox())!.width) < 1);
    await launched(first, "Jules", "run/42");
    await launched(retest, "Mira", "run/43");
    await cases.nth(1).press("Enter");
    await noLaunch(/No claim|无人认领/, /No request|未请求/);
    await page.click("#language");
    assert.equal(await cases.nth(1).getAttribute("aria-pressed"), "true");
    assert.doesNotMatch(await story.innerText(), /run\/43/);
    await noLaunch(/No claim|无人认领/, /No request|未请求/);
    await cases.last().press("Enter");
    await launched(retest, "Jules", "run/43");
    await story.locator(".openPause").press("Enter");
    await noLaunch(/Not invited|尚未邀请/, /No request|未请求/);
    assert.doesNotMatch(await retest.innerText(), /Jules|Mira/);
    await story.locator(".revealRetest").press("Enter");
    await launched(retest, "Jules", "run/43");
    await cases.last().press("Enter");
    assert.doesNotMatch(await trail.innerText(), /run\/4[23]|Jules|Mira/);
    await nav.locator("#claims").press("Enter");
    const stops = story.locator("[data-claim-room]");
    await noLaunch(/No claim|无人认领/, /No request|未请求/);
    await stops.nth(1).press("Enter");
    await noLaunch(/Mira/, /No approval recorded|未记录批准/);
    await story.locator(".claimMoments button").first().press("Enter");
    await noLaunch(/Mira/, /Awaiting reply|等待回复/);
    await stops.nth(2).press("Enter");
    await noLaunch(/Jules/, /No approval recorded|未记录批准/);
    await stops.last().press("Enter");
    await launched(retest, "Mira");
    assert.doesNotMatch(await story.innerText(), /run\/43/);
    await nav.locator("#writing").press("Enter");
    assert.equal(await trail.count(), 0);
    assert.equal(await story.locator(".inviteTabs").count(), 0);
    assert.equal(await story.locator('[data-step="draft"]').getAttribute("data-member"), "Mira");
    assert.equal(await story.locator('[data-step="revise"]').getAttribute("data-member"), "Mira");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await nav.locator("#invites").press("Enter");
    assert.equal(await cases.first().getAttribute("aria-pressed"), "true");
    const outcomes = (file: string) => JSON.parse(readFileSync(join(import.meta.dirname, "../../", file), "utf8"));
    const [pending, stopped] = outcomes("web/claim-boundary.json");
    const [expired] = outcomes("web/expiry-boundary.json");
    const dispatched = outcomes("docs/evidence/2026-12-29-check-claims.json").trials[3];
    const saved = page.locator(".savedWork");
    const delivery = /check delivery before asking again|再次请求前请先核对回复是否送达/i;
    const replace = async (row: unknown) => {
      await page.setInputFiles("#files", { name: "private-example.json", mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(row)) });
      await page.waitForFunction(() => document.querySelector(".savedWork")
        || /Could not verify|未通过/.test(document.getElementById("message")!.textContent!));
      assert.equal(await page.locator(".checkTrail").count(), 0);
      assert.doesNotMatch(await page.innerText("main"), /private-example|approved once|单次授权|run\/43/);
      assert.ok(await fits());
    };
    await replace(pending);
    for (let i = 0; i < 2; i++) {
      assert.equal(await saved.locator('[data-step="claim"]').getAttribute("data-member"), "Mira");
      assert.match(await saved.innerText(), /may already have signed locally|可能已在本机签名/);
      assert.match(await saved.innerText(), delivery);
      if (!i) await page.click("#language");
    }
    for (const [row, advice] of [[stopped, /fresh consent|重新授权/], [expired, /Discard the old code|丢弃旧码/],
      [dispatched, /original receipt|原回执/]] as const) {
      await replace(row);
      assert.doesNotMatch(await saved.innerText(), delivery);
      assert.match(await saved.innerText(), advice);
    }
    const legacy = { ...pending };
    delete legacy.checkClaim;
    const unknown = /claim status was not recorded|未记录认领情况/i;
    const unclaimed = /No one (claimed|volunteered)|无人认领/i;
    const firstOpen = outcomes("docs/evidence/2026-12-29-retest-live.json").trials[0];
    const openRetest = { ...legacy, phase: "idle" };
    for (const row of [firstOpen, openRetest]) {
      await replace(row);
      const content = await saved.innerText();
      assert.doesNotMatch(content, unclaimed);
      assert.match(content, unknown);
      assert.equal(await saved.locator("[data-step=claim],[data-unclaimed]").count(), 0);
      assert.equal(await saved.locator("[data-invitation]").count(), 1);
      assert.equal(content.includes("run/42"), row === openRetest);
      if (row === openRetest) {
        assert.match(content, /already invited|已邀请双方/);
        assert.doesNotMatch(content, /If Invite volunteers|如果原房间仍有/);
      }
      await replace({ ...row, checkClaim: { scope: row.evidenceRequests, member: null } });
      assert.match(await saved.innerText(), unclaimed);
      assert.doesNotMatch(await saved.innerText(), unknown);
    }
    for (const row of [legacy, { ...legacy, contributors: undefined, exercise: { ...legacy.exercise, order: "reverse" } }]) {
      await replace(row);
      const block = await saved.locator(".blocked").innerText();
      assert.match(block, /volunteer is not identified|未注明认领人/);
      assert.match(block, delivery);
      assert.doesNotMatch(block, /Mira|Jules|无人认领/);
      assert.equal(await saved.locator("[data-step=claim],[data-unclaimed]").count(), 0);
      assert.equal(await saved.locator("[data-member]").count(), row.contributors ? 3 : 0);
    }
    await replace({ ...stopped, checkClaim: undefined });
    assert.match(await saved.innerText(), unknown);
    assert.doesNotMatch(await saved.innerText(), delivery);
    await replace({ ...expired, checkClaim: undefined });
    assert.match(await saved.innerText(), /Discard the old code|丢弃旧码/);
    assert.doesNotMatch(await saved.innerText(), delivery);
    await replace({ ...pending, contributors: undefined });
    assert.equal(await saved.locator("[data-member]").count(), 1);
    assert.match(await saved.locator(".blocked").innerText(), /Mira/);
    await replace(pending);
    assert.match(await saved.innerText(), delivery);
    await replace({});
    assert.equal(await saved.count(), 0);
    assert.doesNotMatch(await page.innerText("main"), delivery);
    await open(`reader-${lang}.html`);
    await page.locator(".reader>.primary").waitFor();
    assert.equal(await page.locator("#collaboration:visible,.inviteTabs:visible").count(), 0);
    assert.deepEqual(unexpected, []);
    t.diagnostic(JSON.stringify({ lang, width, ms, unexpected }));
  });

  test("Requester prepares an owner packet offline / " + lang, { timeout: 30_000 }, async t => {
    const dir = mkdtempSync(join(tmpdir(), "egen-field-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const file = join(dir, "reader.html");
    writeFileSync(file, readerKit()[lang === "zh" ? "reader-zh.html" : "reader-en.html"]);
    const browser = await scriptedBrowser(t);
    const page = await browser.newPage({ viewport: { width, height: 840 } });
    await page.context().setOffline(true);
    page.setDefaultTimeout(4000);
    const unexpected: string[] = [];
    page.on("request", r => { if (!r.url().startsWith("file:")) unexpected.push(r.method()); });
    page.on("pageerror", e => unexpected.push(e.name));
    const start = performance.now();
    await page.goto(pathToFileURL(file).href + "#" + lang + "-field");
    assert.equal(await page.locator("html").getAttribute("lang"), lang === "zh" ? "zh-CN" : "en");
    assert.ok(await page.isVisible("#choose"));
    const save = page.locator("#saveBatch");
    assert.equal(await save.count(), 0);
    const set = async (values: unknown[]) => {
      await page.setInputFiles("#files", values.map((value, i) => ({ name: "private-name-" + i + ".json",
        mimeType: "application/json", buffer: Buffer.from(JSON.stringify(value)) })));
      await page.waitForFunction(() => !document.getElementById("results")!.hidden
        || /Could not verify|未通过/.test(document.getElementById("message")!.textContent!));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.doesNotMatch(await page.innerText("main"), /private-/);
    };
    const rows = (name: string): ReturnType<typeof ownerField>["trials"] =>
      JSON.parse(readFileSync(join(import.meta.dirname, "../../docs/evidence/2026-12-" + name + ".json"), "utf8")).trials;
    const rules = rows("28-coverage-rules"), devices = rows("28-coverage-devices");
    const paused = rows("29-retest-live"), interrupted = rows("29-device-interruptions");
    const exportSet = async (trials: unknown[]) => {
      await set(trials);
      return downloadSet(trials);
    };
    const downloadSet = async (trials: unknown[]) => {
      const pending = page.waitForEvent("download");
      await save.press("Enter");
      const file = await pending;
      assert.match(file.suggestedFilename(), /^owner-field-.*\.json$/);
      const raw = readFileSync(await file.path(), "utf8");
      assert.doesNotMatch(raw, /private-|token|secret|MCow|signature|https?:|file:/i);
      const packet = JSON.parse(raw);
      assert.deepEqual(packet, { started: packet.started, ...ownerField(trials) });
      assert.equal(reviewedField(packet).reviewed, false);
      assert.match(await page.innerText("#batch"), /Unverified|尚未核实/);
      return packet;
    };
    const expiry = devices.find(r => r.exercise?.expiredCheck)!;
    const stopped = devices.find(r => r.withdrawals)!;
    const [earlier, later] = JSON.parse(readFileSync("web/claim-boundary.json", "utf8"));
    delete earlier.checkClaim;
    for (const ordered of [[earlier, later], [later, earlier]]) {
      await set(ordered);
      await page.locator(".fileBasis summary").press("Enter");
      const files = page.locator(".fileBasis .filePair>div");
      for (let i = 0; i < 2; i++) {
        for (const [index, record] of ordered.entries()) {
          const side = files.nth(index);
          await side.locator(".blocked").waitFor({ timeout: 5000 });
          const prior = record === earlier;
          const claim = side.locator('[data-step="claim"]');
          assert.equal(await claim.count(), prior ? 0 : 1);
          if (!prior) assert.equal(await claim.getAttribute("data-member"), "Mira");
          const text = await side.innerText();
          assert.match(text, /run\/42/);
          assert.doesNotMatch(text, /run\/43|无人认领|No one claimed/);
          assert.equal(/volunteer is not identified|未注明认领人/.test(text), prior);
          assert.equal(/Check delivery|核对回复是否送达/.test(text), prior);
          assert.equal(/fresh consent|重新授权/.test(text), !prior);
        }
        await page.click("#language");
      }
    }
    const pair = [expiry, stopped];
    assert.deepEqual(ownerField(pair).summary.repeated, []);
    await set(pair);
    const source = page.locator(".fileBasis");
    assert.equal(await source.count(), 1);
    assert.match(await source.innerText(), /2 files|2 份文件/);
    assert.match(await source.innerText(), /repeat checks and costs|重复计算检查和费用/);
    assert.match(await page.locator(".metrics").first().innerText(), /Verified \/ records|核验交付 \/ 记录/);
    const compare = source.locator("summary");
    await compare.press("Enter");
    const sides = source.locator(".filePair>div");
    await sides.first().locator(".blocked").waitFor();
    assert.match(await sides.first().innerText(), /approval expired|授权已过期/);
    assert.match(await sides.last().innerText(), /withdrew permission|撤回了授权/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const choosing = page.waitForEvent("filechooser");
    await source.locator("button").press("Enter");
    await (await choosing).setFiles([{ name: "private-final.json", mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(stopped)) }]);
    await source.waitFor({ state: "detached" });
    await save.waitFor();
    assert.equal(await source.count(), 0);
    const a = await exportSet(rules);
    assert.match(await page.innerText("#batch"), /All ten cases|十个场景齐全/);
    assert.equal(await page.locator(".batchWork b").count(), 0);
    assert.match(await page.innerText(".batchWork"), /0\/10/);
    const credited = await exportSet(rows("29-single-openclaw-live"));
    assert.equal(credited.summary.verified, 4);
    assert.match(await page.innerText("#batch"), /USD 0\.002486/);
    const work = page.locator(".batchWork>div");
    assert.match(await work.first().innerText(), /Mira[\s\S]*5.*2.*1.*2/);
    assert.match(await work.last().innerText(), /Jules[\s\S]*5.*2.*3.*2/);
    const b = await exportSet(devices.toReversed());
    assert.equal(compareOwners([a, b]).sharedOnce.length, 10);
    await set([a, b]);
    assert.equal(await save.count(), 0);
    assert.match(await page.innerText("#headline"), /10\/10/);
    // The two archived orders differ in the last two rows. Keep the
    // positional mix as a counterexample, then match by public case.
    const interleaved = rules.map((r, i) => i % 2 ? devices[i] : r);
    await set(interleaved);
    await compare.press("Enter");
    const selectors = source.locator("select");
    await selectors.first().selectOption("8");
    await selectors.last().selectOption("9");
    assert.ok(await selectors.last().locator('option[value="8"]').isDisabled());
    assert.ok(await selectors.first().locator('option[value="9"]').isDisabled());
    for (let i = 0; i < 2; i++) {
      await page.click("#language");
      assert.ok(await selectors.first().isVisible());
      assert.equal(await selectors.first().inputValue(), "8");
      assert.equal(await selectors.last().inputValue(), "9");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    const positional = await downloadSet(interleaved);
    assert.deepEqual(positional.summary.repeated, ["reverse/expired"]);
    assert.deepEqual(positional.summary.missing, ["reverse/denied"]);
    const issues = await page.innerText(".batchIssues");
    assert.match(issues, /Jules.*(Expiry|超时).*9.*10/);
    assert.match(issues, /Jules.*(Denial|拒绝).*(Missing|缺记录)/);
    const mixed = rules.map((r, i) => i % 2 ? devices.find(d => caseId(d) === caseId(r)) : r);
    assert.ok((await exportSet(mixed)).complete);
    assert.match(await page.innerText("#batch"), /mixes configurations|含多种配置/);
    assert.match(await page.innerText("#headline"), /0\/10/);
    const extra = await exportSet([rules[0], ...interrupted, ...paused, rules[0]]);
    assert.equal(extra.summary.disputed, 2);
    assert.match(await page.innerText(".batchWork"), /1\/10/);
    assert.equal(extra.summary.invalid, 8);
    assert.match(await page.innerText("#batch"), /Repeated cases|重复场景/);
    const partial = structuredClone(paused[1]!);
    partial.inference.matched--;
    partial.inference.usd = partial.inference.usdPerVerifiedDelivery = null;
    const incomplete = await exportSet([partial, rules[1]]);
    assert.equal(incomplete.summary.usd, null);
    assert.match(await page.innerText("#batch"), /1 unpriced|1 份费用未知/);
    await page.click("#language");
    assert.match(await page.innerText("#batch"), lang === "zh" ? /Total unknown/ : /总费用未知/);
    const stale = await save.elementHandle();
    assert.ok(stale);
    await page.click("#clear");
    assert.equal(await save.count(), 0);
    let downloads = 0;
    page.on("download", () => downloads++);
    await stale.evaluate(button => (button as HTMLButtonElement).click());
    for (const invalid of [[rules[0], b], [{ ...rules[0], secret: "private-data" }], [{ ...a, review: {} }]]) {
      await set(invalid);
      assert.ok(await page.isHidden("#results"));
      assert.equal(await save.count(), 0);
    }
    assert.equal(downloads, 0);
    assert.deepEqual(unexpected, []);
    t.diagnostic(JSON.stringify({ lang, width, packets: 7, ms: Math.ceil(performance.now() - start), unexpected }));
  });
}

for (const [lang, width] of [["en", 1280], ["zh", 320]] as const) {
  test("ES-09: offline reader compares authors and corrections / " + lang, { timeout: 20_000 }, async t => {
    const dir = mkdtempSync(join(tmpdir(), "egen-disputes-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const filename = lang === "zh" ? "disputes-zh.html" : "disputes-en.html";
    const file = join(dir, filename);
    writeFileSync(file, readerKit()[filename]);
    const browser = await scriptedBrowser(t);
    const page = await browser.newPage({ viewport: { width, height: 860 } });
    await page.context().setOffline(true);
    const unexpected: string[] = [];
    page.on("request", r => { if (r.url() !== pathToFileURL(file).href) unexpected.push(r.method()); });
    page.on("pageerror", e => unexpected.push(e.name));
    page.setDefaultTimeout(4000);
    await page.goto(pathToFileURL(file).href);
    assert.equal(await page.locator("html").getAttribute("lang"), lang === "zh" ? "zh-CN" : "en");
    const more = page.locator(".withdrawals");
    assert.equal(await more.getAttribute("open"), null);
    await more.locator("summary").press("Enter");
    for (const [i, ms] of [863, 873, 1038, 1168].entries()) {
      await page.locator(".choices button").nth(i).press("Enter");
      const initial = i % 2 ? "Ren" : "Mira", reviewer = i % 2 ? "Mira" : "Ren";
      assert.deepEqual(await page.locator(".disputes b").allTextContents(), [initial, initial, initial, reviewer]);
      const decision = page.locator(".corrected section strong");
      assert.match(await decision.innerText(), i < 2 ? /Confirmed failure|确认失败/ : /Confirmed pass|确认通过/);
      assert.match(await page.innerText(".openConflict section strong"), /Unresolved|暂时无法下结论/);
      assert.ok((await page.innerText(".openConflict section small")).includes(reviewer));
      assert.ok((await page.innerText(".openConflict .timing")).includes(ms + " ms"));
      const archive = i < 2 ? "run-109" : "run-110";
      const examples = more.locator("article");
      assert.equal(await examples.count(), 4);
      assert.ok(await examples.last().isVisible());
      assert.deepEqual(await more.locator("section code").allTextContents(), ["note-a", archive, archive]);
      assert.deepEqual(await more.locator("li:last-child code").allTextContents(), ["note-b", "note-b", "note-a", archive]);
      assert.equal(await examples.last().locator("section code").count(), 0);
      assert.match(await examples.last().innerText(), /No usable citation|仍无可用依据/);
      assert.match(await examples.last().locator("section").innerText(), /did not record|未记录/);
      assert.equal(await more.locator("aside").count(), 1);
      const refusal = await examples.last().locator("aside").innerText();
      assert.match(refusal, /SEPARATE LOCAL TEST · NO MODEL|单独的本机复测 · 未调用模型/);
      assert.match(refusal, /rejected|拒绝引用/);
      assert.ok(refusal.includes(archive));
      assert.ok((await more.locator("section small").allTextContents()).every(label => label.startsWith(reviewer)));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.locator("#language").press("Enter");
      assert.equal(await page.locator(".choices button").nth(i).getAttribute("aria-pressed"), "true");
    }
    await page.locator("#attention").press("Enter");
    assert.equal(await page.locator(".disputes").count(), 0);
    await page.locator("#disputes").press("Enter");
    assert.match(await page.innerText(".openConflict"), /863 ms/);
    assert.equal(await more.getAttribute("open"), null);
    assert.deepEqual(unexpected, []);
  });

  test("Two saves of one scripted room / " + lang, { timeout: 15_000 }, async t => {
    const dir = mkdtempSync(join(tmpdir(), "egen-expiry-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const file = join(dir, "example.html");
    writeFileSync(file, readerKit()[lang === "zh" ? "expiry-zh.html" : "expiry-en.html"]);
    const browser = await scriptedBrowser(t);
    const page = await browser.newPage({ viewport: { width, height: 860 } });
    await page.context().setOffline(true);
    page.setDefaultTimeout(4000);
    const unexpected: string[] = [];
    page.on("request", r => { if (r.url() !== pathToFileURL(file).href) unexpected.push(r.method()); });
    page.on("pageerror", e => unexpected.push(e.name));
    const start = performance.now();
    await page.goto(pathToFileURL(file).href);
    assert.equal(await page.locator("html").getAttribute("lang"), lang === "zh" ? "zh-CN" : "en");
    const pair = page.locator("#expiryExample .filePair>div");
    for (let i = 0; i < 2; i++) {
      assert.match(await page.innerText("h1"), /Mira.*retest|Mira.*复测/);
      assert.match(await page.innerText("#expiryExample"), /One scripted room|单机脚本演练/);
      assert.match(await pair.first().locator(".blocked").innerText(), /still open|仍开放/);
      assert.match(await pair.last().locator(".blocked").innerText(), /withdrew|撤回/);
      for (const card of await pair.all()) {
        assert.equal(await card.locator('[data-step="draft"]').getAttribute("data-member"), "Jules");
        assert.equal(await card.locator('[data-step="challenge"]').getAttribute("data-member"), "Mira");
        for (const step of ["clean", "challenge"]) {
          const line = card.locator('[data-step="' + step + '"]');
          assert.equal(await line.count(), 1);
          assert.equal(await line.getByText("run/42", { exact: true }).count(), 1);
        }
        assert.doesNotMatch(await card.innerText(), /run\/43/);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.equal(await page.locator("#saveBatch, #saveReview").count(), 0);
      await page.click("#language");
    }
    const trials = JSON.parse(readFileSync(join(import.meta.dirname, "../../web/expiry-boundary.json"), "utf8"));
    const packet = { started: new Date().toISOString(), ...ownerField(trials) };
    await page.setInputFiles("#files", { name: "set.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(packet)) });
    const comparison = page.locator("#operatorReview .fileBasis");
    await comparison.locator("summary").press("Enter");
    assert.equal(await pair.count(), 0);
    assert.match(await comparison.innerText(), /2 records|2 条记录/);
    await comparison.locator(".blocked").first().waitFor();
    assert.match(await comparison.locator(".blocked").first().innerText(), /still open|仍开放/);
    assert.match(await comparison.locator(".blocked").last().innerText(), /withdrew|撤回/);
    assert.equal(await page.locator("#saveReview").count(), 0);
    assert.deepEqual(unexpected, []);
    t.diagnostic(JSON.stringify({ lang, width, elapsedMs: Math.ceil(performance.now() - start) }));
  });

  test("Maintainer checks one original set offline / " + lang, { timeout: 30_000 }, async t => {
    const dir = mkdtempSync(join(tmpdir(), "egen-assessment-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const filename = lang === "zh" ? "owner-review-zh.html" : "owner-review-en.html";
    const file = join(dir, filename);
    writeFileSync(file, readerKit()[filename]);
    const browser = await scriptedBrowser(t);
    const page = await browser.newPage({ viewport: { width, height: 860 } });
    await page.context().setOffline(true);
    page.setDefaultTimeout(4000);
    const unexpected: string[] = [];
    let downloads = 0;
    page.on("request", r => { if (r.url() !== pathToFileURL(file).href) unexpected.push(r.method()); });
    page.on("pageerror", e => unexpected.push(e.name));
    page.on("download", () => downloads++);
    const start = performance.now();
    await page.goto(pathToFileURL(file).href);
    assert.equal(await page.locator("html").getAttribute("lang"), lang === "zh" ? "zh-CN" : "en");
    assert.ok(await page.isVisible("#choose"));
    assert.match(await page.innerText("#guide"), /reviewed copy|评审副本/);
    const panel = page.locator("#operatorReview");
    const save = panel.locator("#saveReview");
    const checks = panel.getByRole("checkbox");
    async function open(...packets: unknown[]) {
      await page.setInputFiles("#files", packets.map((packet, i) => ({ name: "private-name-" + i + ".json",
        mimeType: "application/json", buffer: Buffer.from(JSON.stringify(packet)) })));
      await page.waitForFunction(() => !document.getElementById("results")!.hidden
        || /Could not verify|未通过/.test(document.getElementById("message")!.textContent!));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.doesNotMatch(await page.innerText("main"), /private-name-/);
    }
    // Temporary schema controls only. The browser context owns all downloads.
    const rules = JSON.parse(readFileSync(join(import.meta.dirname, "../../docs/evidence/2026-12-28-coverage-rules.json"), "utf8"));
    const packet = (rows: unknown[]) => ({ started: rules.started, ...ownerField(rows) });
    const local = rules.trials.map((row: object) => ({ ...row, origin: "local" }));
    const rows = structuredClone(local);
    rows[0].decisions = { configuredClients: 2, turns: 4, failed: 0, cancelled: 0 };
    rows[0].inference = { attempts: 4, matched: 4, pricing: "gateway-estimate", usd: 0.004, usdPerVerifiedDelivery: 0.004 };
    const priced = packet(rows);
    const unknown = structuredClone(rows);
    delete unknown[0].exercise.otherStatusReads;
    const unpriced = structuredClone(rows);
    Object.assign(unpriced[0].inference, { usd: null, matched: 3, usdPerVerifiedDelivery: null });
    const gaps = panel.locator(".priceGap");
    const partial = structuredClone(unpriced);
    partial[0].reviews = { confirmed: 1, disputed: 1 };
    partial[7].decisions = { ...partial[0].decisions };
    partial[7].inference = { ...partial[0].inference };
    for (const [ordered, positions] of [[partial, [1, 8]], [partial.toReversed(), [3, 10]]] as const) {
      await open(packet(ordered));
      assert.match(await panel.innerText(), /Total unknown|总费用未知/);
      assert.equal(await gaps.count(), 2);
      assert.equal(await panel.locator(".priceGap.disputeRow").count(), 1);
      assert.equal(await panel.locator(".disputeRow").count(), 1);
      for (const [i, position] of positions.entries()) {
        const gap = gaps.nth(i);
        assert.match(await gap.locator("summary").innerText(), new RegExp("(Row |原始行号 )" + position + " ·"));
        assert.match(await gap.innerText(), /Price missing|费用缺失/);
        await gap.locator("summary").press("Enter");
        await gap.locator(".usage").waitFor();
        assert.match(await gap.locator(".usage").innerText(), /3\/4/);
        assert.equal((await gap.innerText()).includes("run/43"), !!ordered[position - 1].verifiedDeliveries);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
      await page.click("#language");
      assert.equal(await gaps.locator(".usage").count(), 2);
      assert.equal(await save.count(), 0);
      assert.equal(await checks.count(), 0);
      await page.click("#language");
    }
    const device = structuredClone(rows);
    device[7].devices = { Mira: "zcode", Jules: "zcode" };
    device[7].decisions = { ...partial[7].decisions };
    device[7].inference = { attempts: null, matched: 0, pricing: "owner-unknown", usd: null, usdPerVerifiedDelivery: null };
    await open(packet(device));
    assert.equal(await gaps.count(), 1);
    assert.match(await panel.innerText(), /Total unknown|总费用未知/);
    assert.match(await gaps.innerText(), /Row 8|原始行号 8/);
    await gaps.locator("summary").press("Enter");
    const usage = await gaps.locator(".usage").innerText();
    assert.match(usage, /Device usage undisclosed|设备未提供用量/);
    assert.doesNotMatch(usage, /0 model requests|模型请求 0|0\/4|USD 0/);
    assert.match(await page.innerText("#groups"), /USD 0\.004/);
    assert.equal(await save.count(), 0);
    assert.equal(await checks.count(), 0);
    assert.equal(downloads, 0);
    for (const blocked of [rules, packet(local), packet(unknown), packet(unpriced), packet(rows.slice(1))]) {
      await open(blocked);
      assert.match(await panel.innerText(), /Review unavailable|暂不能记录评审/);
      assert.equal(await checks.count(), 0);
      assert.equal(await save.count(), 0);
    }
    assert.equal(await gaps.count(), 0);
    const comparison = panel.locator(".fileBasis");
    assert.equal(await comparison.count(), 1);
    assert.match(await comparison.innerText(), /9 records|9 条记录/);
    assert.equal(await comparison.locator("button").count(), 0);
    await open(priced, rules);
    assert.ok(await panel.isHidden());
    const disputed = structuredClone(rows);
    for (const i of [0, 6]) disputed[i].reviews = { confirmed: 1, disputed: 1 };
    // Interleave a separately priced group. Show row numbers in the original packet.
    const swapped = disputed.toReversed();
    const source = packet(swapped);
    await open(source);
    await panel.locator(".reviewBasis summary").press("Enter");
    assert.equal(await panel.locator("code").innerText(), source.basis);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.match(await panel.locator(":scope > .batchHead strong").innerText(), /10\/10/);
    assert.match(await page.innerText("#headline"), /^0\/10/);
    assert.equal(await checks.count(), 9);
    assert.equal(await panel.locator("input:checked").count(), 0);
    const details = panel.locator(".disputeRow");
    assert.equal(await details.count(), 2);
    assert.match(await details.first().innerText(), /4.*Jules/);
    assert.match(await details.last().innerText(), /10.*Mira/);
    await details.first().locator("summary").press("Enter");
    await details.first().locator(".decision .contested").waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await comparison.locator("summary").press("Enter");
    const positions = comparison.locator("select");
    await positions.first().selectOption("3");
    await positions.last().selectOption("9");
    assert.equal(await comparison.locator(".contested").count(), 2);
    assert.equal(await panel.locator("input:checked").count(), 0);
    assert.ok(await save.isDisabled());
    const download = async (original: typeof priced, disputes: string) => {
      const pending = page.waitForEvent("download");
      await save.press("Enter");
      const file = await pending;
      assert.match(file.suggestedFilename(), /^owner-reviewed-.*\.json$/);
      const text = readFileSync(await file.path(), "utf8");
      assert.doesNotMatch(text, /private-name-|signature|MCow|file:|https?:/i);
      const copy = JSON.parse(text);
      const { review, ...untouched } = copy;
      assert.deepEqual(untouched, original);
      assert.equal(review.basis, original.basis);
      assert.equal(review.disputes, disputes);
      assert.ok(reviewedField(copy).reviewed);
      assert.equal(reviewedField(original).reviewed, false);
      const before = join(dir, "private-original.json"), after = join(dir, "private-copy.json");
      const check = (source: unknown, target: unknown, match: boolean) => {
        writeFileSync(before, JSON.stringify(source));
        writeFileSync(after, JSON.stringify(target));
        const run = spawnSync(process.execPath, [join(import.meta.dirname, "../../scripts/review-owners.ts"),
          "--check", before, after], { cwd: dir, encoding: "utf8", timeout: 5000 });
        assert.equal(run.status, match ? 0 : 1);
        assert.doesNotMatch(run.stdout + run.stderr, /private-|[0-9a-f]{64}|authenticatedOwners|trials/);
        if (match) assert.deepEqual(JSON.parse(run.stdout), { originalMatched: true, reviewRecorded: true,
          disputedReceipts: original.summary.disputed, disputes });
        else assert.equal(run.stdout, "");
        rmSync(before);
        rmSync(after);
      };
      check(original, copy, true);
      check({ ...original, started: new Date(Date.parse(original.started) + 1).toISOString() }, copy, false);
      check(packet(original.trials.toReversed()), copy, false);
      if (disputes === "resolved") {
        const changed = structuredClone(original.trials);
        changed[9]!.inference = { ...changed[9]!.inference, usd: 0.006, usdPerVerifiedDelivery: 0.006 };
        check(packet(changed), copy, false);
        changed[9]!.inference = unpriced[0].inference;
        check(packet(changed), copy, false);
      }
      check(original, original, false);
      check(copy, original, false);
      await file.delete();
      return copy;
    };
    for (let i = 0; i < 8; i++) {
      await checks.nth(i).press("Space");
      assert.ok(await save.isDisabled());
    }
    await page.click("#language");
    assert.equal(await panel.locator("input:checked").count(), 8);
    assert.equal(await positions.first().inputValue(), "3");
    assert.equal(await positions.last().inputValue(), "9");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.ok(await save.isDisabled());
    await checks.last().press("Space");
    assert.ok(await save.isEnabled());
    for (let i = 0; i < 9; i++) {
      await checks.nth(i).uncheck();
      assert.ok(await save.isDisabled());
      await checks.nth(i).check();
    }
    const copy = await download(source, "resolved");
    assert.equal(copy.summary.disputed, 2);
    const stale = await save.elementHandle();
    assert.ok(stale);
    const result = page.locator("#headline");
    const copyStatus = () => result.getAttribute("data-copy");
    // Check either selection order against the same original used by --check.
    for (const pair of [[source, copy], [copy, source]]) {
      await open(...pair);
      assert.equal(await copyStatus(), "matched");
      assert.match(await comparison.innerText(), /10 records|10 条记录/);
      await comparison.locator("summary").press("Enter");
      assert.equal(await positions.first().inputValue(), "0");
      assert.equal(await positions.last().inputValue(), "1");
      assert.match(await page.innerText("#next"), /independent operation|独立操作/);
      assert.equal(await details.count(), 2);
      assert.match(await details.first().innerText(), /4.*Jules/);
      assert.equal(await checks.count(), 0);
      assert.equal(await save.count(), 0);
      assert.equal(await page.locator("article").count(), 2);
      await page.click("#language");
      assert.equal(await copyStatus(), "matched");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await open({ ...source, started: new Date(Date.parse(source.started) + 1).toISOString() }, copy);
    assert.equal(await copyStatus(), "timestamp");
    const differences = page.locator(".copyDetail");
    assert.ok((await differences.first().innerText()).endsWith(new Date(Date.parse(source.started) + 1).toISOString()));
    assert.ok((await differences.last().innerText()).endsWith(source.started));
    assert.equal(await page.locator("article").count(), 4);
    assert.ok(await panel.isHidden());
    await open(copy, packet(disputed));
    assert.equal(await copyStatus(), "records");
    assert.match(await differences.innerText(), /Row 1|第 1 行/);
    // A review follows the exact original rows. A new usage lookup or
    // estimate must not be silently folded into the reviewed result.
    const revisedRows = structuredClone(swapped);
    Object.assign(revisedRows[9].inference, { usd: 0.006, usdPerVerifiedDelivery: 0.006 });
    const corrected = packet(revisedRows);
    const incomplete = packet(swapped.with(9, { ...swapped[9], inference: unpriced[0].inference }));
    for (const other of [incomplete, corrected]) {
      assert.throws(() => reviewedField({ ...other, review: copy.review }), /Unsubstantiated/);
      await open({ ...other, review: copy.review });
      assert.ok(await page.isHidden("#results"));
      assert.match(await page.innerText("#message"), /owner review|人工评审/);
      assert.equal(await panel.locator(".operatorChecks").count(), 0);
    }
    await open(corrected);
    assert.equal(await panel.locator("input:checked").count(), 0);
    assert.ok(await save.isDisabled());
    const usageRows = page.locator("#next .copyUsage");
    for (const other of [incomplete, corrected]) {
      for (const pair of [[other, copy], [copy, other]]) {
        const began = performance.now();
        await open(...pair);
        assert.equal(await copyStatus(), "records");
        assert.ok(await panel.isHidden());
        assert.match(await differences.innerText(), /Row 10|第 10 行/);
        for (let i = 0; i < 2; i++) {
          assert.equal(await usageRows.count(), 2);
          const original = await usageRows.first().innerText();
          assert.match(original, /Original|原始汇总/);
          assert.match(original, other === incomplete ? /3\/4.*(Unknown|未知)/ : /4\/4.*USD 0\.006/);
          assert.match(await usageRows.last().innerText(), /(Reviewed copy|评审副本).*4\/4.*USD 0\.004/);
          assert.equal(await save.count(), 0);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          if (!i) await page.click("#language");
        }
        assert.ok(performance.now() - began < 4000);
      }
    }
    // A withdrawn check costs money but cannot count as a delivery.
    // These synthetic review objects stay inside the offline browser test.
    const impact = page.locator("#next .copyImpact");
    for (const [deliveries, before, after] of [[1, "0.006", "0.01"], [2, "0.005", "0.007"], [0, "", ""]] as const) {
      const group = structuredClone(swapped);
      group[2].decisions = { ...rows[0].decisions };
      group[2].inference = { ...rows[0].inference, usd: 0.002, usdPerVerifiedDelivery: null };
      if (deliveries === 2) {
        group[4].decisions = { ...rows[0].decisions };
        group[4].inference = { ...rows[0].inference };
      }
      if (!deliveries) {
        group[2].hostedMember = 0;
        Object.assign(group[2].decisions, { configuredClients: 1, turns: 2 });
        Object.assign(group[2].inference, { attempts: 2, matched: 2 });
      }
      const previous = packet(group);
      const review = { ...previous, review: { ...copy.review, basis: previous.basis } };
      assert.ok(reviewedField(review).reviewed);
      for (const partial of deliveries ? [false, true] : [false]) {
        const newer = structuredClone(group);
        if (partial) newer[2].inference = unpriced[0].inference;
        else newer[2].inference.usd = 0.006;
        const original = packet(newer);
        for (const pair of [[original, review], [review, original]]) {
          const began = performance.now();
          await open(...pair);
          assert.equal(await copyStatus(), "records");
          assert.match(await differences.innerText(), /Row 3|第 3 行/);
          assert.equal(await usageRows.count(), 2);
          for (let i = 0; i < 2; i++) {
            assert.equal(await impact.count(), 2);
            for (const [index, price] of [after, before].entries()) {
              const line = await impact.nth(index).innerText();
              assert.match(line, /Withdrawal.*No delivery from this attempt|撤回授权，本次未交付/);
              assert.match(line, new RegExp((deliveries + 1) + " (attempt|次尝试)"));
              if (!deliveries) assert.match(line, /No verified delivery|无核验交付/);
              else {
                assert.ok(line.includes(deliveries + " verified") || line.includes(deliveries + " 次核验交付"));
                if (partial && !index) assert.match(line, /Unknown|未知/);
                else assert.ok(line.endsWith("USD " + price));
              }
            }
            assert.equal(await save.count(), 0);
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
            if (!i) await page.click("#language");
          }
          assert.ok(performance.now() - began < 4000);
        }
        if (deliveries === 1 && !partial) {
          newer[9].inference = revisedRows[9].inference;
          const changed = packet(newer);
          const jump = page.locator("#next select");
          for (const pair of [[review, changed], [changed, review]]) {
            const began = performance.now();
            await open(...pair);
            assert.equal(await usageRows.count(), 2);
            assert.equal(await impact.count(), 0);
            assert.match(await page.innerText("#next"), /Other rows also differ|其他行也有变化/);
            assert.deepEqual(await jump.locator("option").evaluateAll(items => items.map(item => item.getAttribute("value"))),
              ["3", "10"]);
            assert.equal(await jump.inputValue(), "3");
            assert.match(await page.innerText("#next"), /Jules.*(?:Withdrawal|撤回)/);
            await jump.selectOption("10");
            for (let i = 0; i < 2; i++) {
              assert.equal(await jump.inputValue(), "10");
              assert.match(await page.innerText("#next"), /Mira.*(?:Disputed receipts|异议回执) 1/);
              assert.match(await usageRows.first().innerText(), /^(Original|原始汇总).*USD 0\.006$/);
              assert.match(await usageRows.last().innerText(), /^(Reviewed copy|评审副本).*USD 0\.004$/);
              assert.equal(await impact.count(), 0);
              assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
              if (!i) await page.click("#language");
            }
            await jump.selectOption("3");
            assert.match(await usageRows.last().innerText(), /USD 0\.002$/);
            assert.ok(performance.now() - began < 4000);
          }
          const mixed = structuredClone(newer);
          mixed[9].reviews = { confirmed: 2, disputed: 0 };
          await open(packet(mixed), review);
          assert.equal(await usageRows.count(), 2);
          await jump.selectOption("10");
          assert.equal(await usageRows.count(), 0);
          const feedback = page.locator("#next .copyRecord");
          assert.match(await feedback.first().innerText(), /(?:Disputes|争议) 0/);
          assert.match(await feedback.last().innerText(), /(?:Disputes|争议) 1/);
          assert.doesNotMatch(await page.innerText("#next"), /USD/);
          assert.equal(await impact.count(), 0);
        }
      }
    }
    const alsoChanged = structuredClone(revisedRows);
    alsoChanged[9].reviews = { confirmed: 2, disputed: 0 };
    await open(packet(alsoChanged), copy);
    assert.equal(await copyStatus(), "records");
    assert.equal(await usageRows.count(), 0);
    await open(source, copy);
    assert.equal(await copyStatus(), "matched");
    assert.equal(await usageRows.count(), 0);
    const changed = structuredClone(swapped);
    changed[3].reviews = { confirmed: 2, disputed: 0 };
    await open(packet(changed), copy);
    assert.equal(await copyStatus(), "records");
    assert.match(await differences.innerText(), /Row 4|第 4 行/);
    await open(packet(swapped.slice(0, -1)), copy);
    assert.match(await differences.innerText(), /Row 10|第 10 行/);
    assert.match(await page.innerText("#next"), /Missing from the original|原始汇总缺少这一行/);
    assert.equal(await page.locator("#next select, #next .copyUsage").count(), 0);
    await open(copy, packet([...swapped, swapped[0]]));
    assert.match(await differences.innerText(), /Row 11|第 11 行/);
    for (const pair of [[source, source], [copy, copy], [source, copy, copy]]) {
      await open(...pair);
      assert.equal(await copyStatus(), null);
      assert.ok(await panel.isHidden());
    }
    await open(source, copy);
    const warning = page.locator("#message");
    const broken = (index: number) => ({ ...source, trials: swapped.with(index, { ...swapped[index],
      exercise: { ...swapped[index].exercise, withdrawnCheck: "clean" } }) });
    const checksFailed: [unknown, RegExp][] = [
      [broken(3), /Row 4|第 4 行/],
      [broken(9), /Row 10|第 10 行/],
      [{ ...source, summary: { ...source.summary, verified: 123456 } }, /totals|合计/],
      [{ ...source, trials: disputed }, /records or their order|记录或其顺序/],
      [{ ...source, review: { ...copy.review, basis: priced.basis } }, /owner review|人工评审/],
    ];
    for (const [rejected, reason] of checksFailed) {
      const began = performance.now();
      await open(rejected);
      for (let i = 0; i < 2; i++) {
        assert.match(await warning.innerText(), reason);
        assert.doesNotMatch(await warning.innerText(), /Mira|Jules|123456|[a-f0-9]{64}|run\/|private-/);
        assert.ok(await page.isHidden("#results"));
        assert.equal(await page.locator("article,#saveReview,#saveBatch,.operatorChecks").count(), 0);
        assert.equal(await copyStatus(), null);
        await page.click("#language");
      }
      assert.ok(performance.now() - began < 5000);
    }
    const lookup = page.locator("#sourceCheck");
    const find = async (inputs: unknown[], expected: "matched" | "different" | "invalid") => {
      const began = performance.now();
      const picker = page.waitForEvent("filechooser");
      await lookup.getByRole("button").press("Enter");
      await (await picker).setFiles(inputs.map((value, i) => ({ name: "private-source-" + i + ".json",
        mimeType: "application/json", buffer: Buffer.from(JSON.stringify(value)) })));
      await page.locator('#sourceCheck[data-state="' + expected + '"]').waitFor();
      assert.ok(performance.now() - began < 5000);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.doesNotMatch(await page.innerText("main"), /private-source-|[a-f0-9]{64}/);
      assert.ok(await page.isHidden("#results"));
      assert.equal(await page.locator("#saveBatch,#saveReview,.operatorChecks").count(), 0);
      assert.equal(await lookup.locator(".decision").count(), expected === "matched" ? 1 : 0);
    };
    await open(broken(3));
    assert.ok(await lookup.isVisible());
    await find(disputed, "different");
    await find(swapped.slice(1), "different");
    await find([source, swapped[0]], "invalid");
    await find([broken(3)], "invalid");
    await find(swapped, "matched");
    assert.match(await lookup.innerText(), /File 4|第 4 份/);
    assert.match(await lookup.innerText(), /Rules USD 0|规则 USD 0/);
    assert.doesNotMatch(await lookup.innerText(), /USD 0\.004/);
    assert.equal(await lookup.locator(".contested").count(), 1);
    await page.click("#language");
    assert.match(await lookup.innerText(), /File 4|第 4 份/);
    await find([priced], "different");
    await page.click("#language");
    await open(broken(9));
    await find([source], "matched");
    assert.match(await lookup.innerText(), /Row 10|第 10 行/);
    assert.match(await lookup.innerText(), /Estimate USD 0\.004|预估 USD 0\.004/);
    assert.equal(await lookup.locator(".contested").count(), 1);
    await page.evaluate(async original => {
      const input = document.querySelector<HTMLInputElement>("#originals")!;
      const file = new File([JSON.stringify(original)], "private-late.json");
      const read = file.text.bind(file);
      let release!: () => void;
      const wait = new Promise<void>(resolve => { release = resolve; });
      file.text = () => wait.then(read);
      const selected = new DataTransfer();
      selected.items.add(file);
      input.files = selected.files;
      input.dispatchEvent(new Event("change"));
      document.getElementById("clear")!.click();
      release();
      await new Promise(resolve => setTimeout(resolve, 100));
    }, source);
    assert.ok(await lookup.isHidden());
    assert.equal(await lookup.innerText(), "");
    await open(broken(3));
    await find([source, copy], "invalid");
    const scripted = JSON.parse(readFileSync("docs/evidence/2026-12-29-single-hermes-control.json", "utf8"));
    const rejected = structuredClone(scripted);
    rejected.trials[5].exercise.withdrawnCheck = "clean";
    await open(rejected);
    await find([scripted], "matched");
    assert.match(await lookup.innerText(), /Simulated USD 0\.001|模拟 USD 0\.001/);
    assert.match(await lookup.innerText(), /Scripted exercise|脚本演练/);
    for (const step of ["draft", "clean", "challenge", "workaround"]) {
      assert.equal(await lookup.locator('[data-step="' + step + '"]').getAttribute("data-member"),
        step === "draft" ? "Jules" : "Mira");
    }
    assert.match(await lookup.innerText(), /run\/42[\s\S]*run\/43/);
    await open({ ...broken(3), basis: "private-data" });
    assert.ok(await lookup.isHidden());
    await open(source, broken(9), broken(3));
    assert.match(await warning.innerText(), /file 2 of 3.*Row 10|第 2 份文件.*第 10 行/);
    await open({ ...source, unexpected: "private-value" });
    assert.doesNotMatch(await warning.innerText(), /Row |第 .* 行|totals|合计|owner review|人工评审|private-value/);
    await open(source, copy);
    assert.equal(await warning.innerText(), "");
    assert.equal(await copyStatus(), "matched");
    await open(source, { ...copy, review: { ...copy.review, disputes: "none" } });
    assert.match(await warning.innerText(), /owner review|人工评审/);
    assert.ok(await page.isHidden("#results"));
    assert.equal(await copyStatus(), null);
    await open(copy);
    assert.equal(await copyStatus(), null);
    assert.match(await panel.innerText(), /recorded all disputes as resolved|所有异议均已解决/);
    assert.equal(await details.count(), 2);
    assert.equal(await save.count(), 0);
    await open(priced);
    await stale.evaluate(el => (el as HTMLButtonElement).click());
    assert.equal(await checks.count(), 8);
    assert.equal(await panel.locator("input:checked").count(), 0);
    for (const box of await checks.all()) await box.check();
    const uncontested = await download(priced, "none");
    await open(priced, uncontested);
    assert.equal(await copyStatus(), "matched");
    assert.equal(await details.count(), 0);
    await page.click("#clear");
    assert.equal(await copyStatus(), null);
    assert.ok(await panel.isHidden());
    assert.equal(await save.count(), 0);
    for (const malformed of [{ ...packet(disputed), review: copy.review }, { ...priced, review: copy.review },
      { ...source, review: { ...copy.review, disputes: "none" } }, { ...source, extra: true }]) {
      await open(malformed);
      assert.ok(await page.isHidden("#results"));
      assert.equal(await save.count(), 0);
    }
    assert.equal(downloads, 2);
    assert.deepEqual(unexpected, []);
    t.diagnostic(JSON.stringify({ lang, width, downloads, ms: Math.ceil(performance.now() - start), unexpected }));
  });
}

for (const reverse of [false, true]) {
  test("Manual check activity / " + (reverse ? "reverse" : "forward"),
    { skip: process.platform !== "darwin", timeout: 30_000 }, async t => {
      let step: ActivityStep | undefined = "setup";
      t.after(() => { if (step) t.diagnostic(activityInterruption(reverse, step)); });
      const start = performance.now(), launches: string[] = [], actions: string[] = [];
      const progress = checkProgress(reverse, "activity");
      const app = await startOwners(0, async (scope, signal) => {
        launches.push(scope);
        await progress.dispatched(scope);
        return checkBrowser(scope, signal);
      });
      t.after(app.close);
      t.after(progress.release);
      const browser = await scriptedBrowser(t);
      const page = await browser.newPage({ locale: "en-US", viewport: { width: reverse ? 320 : 1280, height: 844 } });
      page.setDefaultTimeout(6000);
      page.on("request", r => {
        if (r.method() === "POST") actions.push(r.postDataJSON()[0]);
      });
      t.after(() => t.diagnostic(JSON.stringify({ reverse, elapsedMs: Math.ceil(performance.now() - start),
        launches, shown: progress.shown, activity: actions.filter(action => action === "activity").length })));
      await page.goto(app.url);
      step = "enrollment";
      const a = owner("Mira"), b = owner("Jules");
      const [writer, checker] = reverse ? [b, a] : [a, b];
      await page.fill("#a", a.pin);
      await page.fill("#b", b.pin);
      await page.click("#start");
      const reply = async (raw: string) => {
        await page.fill("#reply", raw);
        await page.click("#submit");
      };
      for (const person of [writer, checker]) {
        const field = page.locator("#invite" + person.name);
        await reply(person.enroll(await field.inputValue()));
        await field.waitFor({ state: "detached" });
      }
      step = "first approval";
      const first = await page.inputValue("#request");
      const unauthenticated = await page.evaluate(async () => {
        const r = await fetch("/room", { method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify(["activity", null]) });
        return [r.status, await r.text()];
      });
      assert.deepEqual(unauthenticated, [403, ""]);
      const samples: unknown[] = [];
      await page.exposeFunction("sampleActivity", (sample: unknown) => { samples.push(sample); });
      await progress.prepare(page);
      await reply(checker.allow(first));
      step = "first progress";
      await progress.first(page);
      step = "second approval";
      await page.locator("#request").waitFor();
      const second = await page.inputValue("#request");
      assert.notEqual(second, first);
      await reply(checker.allow(second));
      step = "retest progress";
      await progress.second(page);
      step = "acceptance";
      await page.click("#accept");
      await page.locator("#returnOutcome").waitFor();
      step = "report";
      const report = await savedOutcome(page);
      assert.deepEqual(launches, ["clean", "workaround"]);
      assert.deepEqual(actions.filter(action => action !== "activity"), ["start", "reply", "reply", "reply", "reply", "accept", "report"]);
      assert.equal(report.exercise.otherStatusReads, 0);
      assert.equal(report.exercise.statusAfterClean, false);
      const allowed = [{}, { progress: { phase: "working" } }, ...launches.map(scope =>
        ({ progress: { phase: "running", member: checker.name, scope } }))];
      assert.ok(samples.length >= 4);
      for (const sample of samples) {
        assert.ok(allowed.some(item => JSON.stringify(item) === JSON.stringify(sample)));
      }
      assert.equal(report.verifiedDeliveries, 1);
      assert.equal(report.checks.missing, 0);
      assert.equal(report.inference.usd, 0);
      step = undefined;
    });
}

for (const lang of ["zh", "en"]) {
  test("A retest at 30 seconds and one millisecond later / " + lang, { timeout: 30_000 }, async t => {
    const dir = mkdtempSync(join(tmpdir(), "egen-reader-limit-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    for (const [file, text] of Object.entries(readerKit())) writeFileSync(join(dir, file), text);
    const browser = await scriptedBrowser(t);
    const page = await browser.newPage({ viewport: { width: 320, height: 680 } });
    page.setDefaultTimeout(4000);
    const unexpected: string[] = [];
    page.on("pageerror", error => unexpected.push(error.message));
    page.on("request", r => { if (!r.url().startsWith("file:")) unexpected.push(r.method()); });
    await page.context().setOffline(true);
    await page.clock.install({ time: 1_000_000 });
    await page.clock.pauseAt(1_005_000);
    const files: Buffer[] = [];
    const url = pathToFileURL(join(dir, "reader-" + lang + ".html")).href + "#" + lang + "-sample-6";
    for (const ms of [30000, 30001, 15000]) {
      if (files.length) await page.reload();
      else await page.goto(url);
      const next = page.locator(".reader>button.primary");
      await next.press("Enter");
      await page.clock.fastForward(ms);
      if (ms === 15000) await page.evaluate(() => {
        Object.defineProperty(document, "hidden", { configurable: true, value: true });
        document.dispatchEvent(new Event("visibilitychange"));
        Reflect.deleteProperty(document, "hidden");
      });
      assert.equal(await page.locator("#story,fieldset").count(), 0);
      await page.locator(".reader>button").press("Enter");
      await page.locator(ms === 15000 ? "[data-value=yes]" : "[data-value=no]").press("Enter");
      await page.locator(".reader>button:not(.primary)").press("Enter");
      await next.press("Enter");
      const line = await page.innerText("summary");
      assert.ok(line.includes((ms / 1000).toFixed(3)));
      assert.match(line, ms === 30000 ? /Included in first reading|已计入无提示初读/ : /Excluded from first reading|未计入无提示初读/);
      if (ms !== 15000) assert.match(line, /Timer ended|倒计时结束/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const download = page.waitForEvent("download");
      await page.locator(".reader>button").press("Enter");
      const file = readFileSync(await (await download).path());
      assert.equal(JSON.parse(file.toString()).observations[0].elapsedMs, ms);
      files.push(file);
    }
    await page.goto(pathToFileURL(join(dir, "observer.html")).href + "#" + lang);
    await page.setInputFiles("#files", [...files, ...files].map((buffer, i) => ({
      buffer, name: i + ".json", mimeType: "application/json",
    })));
    const box = page.locator(".firstReading");
    assert.match(await box.innerText(), /Included 1 of 3|共 3 份首题记录，纳入 1 份/);
    assert.match(await box.innerText(), /Interrupted \+ Hint given|已中断 \+ 有提示/);
    assert.match(await box.innerText(), /Over 30 s|超过 30 秒/);
    assert.deepEqual(await box.locator(".excluded span").allTextContents(), ["1", "1"]);
    assert.deepEqual(await page.locator(".totals b").allTextContents(), ["3", "3", "0", "15"]);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(unexpected, []);
  });
}
