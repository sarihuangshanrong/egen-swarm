import { deviceProtocol } from "../../src/owner-device.ts";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { owner } from "../fixtures/owner-field.ts";
import type { RehearsalStatus } from "../../scripts/owner-room.ts";
import { select, outcome } from "./fixtures/device-pages.ts";
import { ownerField } from "../../scripts/owner-field.ts";
import assert from "node:assert/strict";
import test from "node:test";
import { checkBrowser } from "../../scripts/desk-browser.ts";
import { testBrowser } from "./fixtures/test-browser.ts";
import { startDesk } from "../../scripts/desk.ts";
import { startRehearsal } from "../../scripts/rehearsal.ts";
import { startOwners } from "../../scripts/owners.ts";
import { inspectInstallation } from "../../scripts/client-installation.ts";

test("Star maps open only their own local rehearsal pages", {
  skip: process.platform !== "darwin", timeout: 40_000,
}, async t => {
  const first = await startRehearsal();
  t.after(first.close);
  const second = await startRehearsal();
  t.after(second.close);
  const origins = [first, second].flatMap(app => [app.url, ...Object.values(app.links)]);
  assert.equal(new Set(origins).size, 8);
  await assert.rejects(startDesk(0, false, undefined, {}, { ...first.links, Mira: "https://example.invalid", status: () => ({ phase: "ready" }) }));
  const browser = await testBrowser(t);
  for (const [app, width, lang] of [[first, 1280, "en"], [second, 320, "zh"]] as const) {
    const start = performance.now();
    const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: "reduce" });
    const allowed = [app.url, ...Object.values(app.links)];
    const unexpected: string[] = [], reads: string[] = [];
    context.on("request", r => {
      if (!allowed.includes(new URL(r.url()).origin)) unexpected.push("other origin");
      if (r.method() === "POST") {
        const action = r.postDataJSON();
        if (action.action !== "state") reads.push(action[0]);
      }
    });
    const desk = await context.newPage();
    desk.setDefaultTimeout(4000);
    await desk.goto(app.url + "/#" + lang);
    await desk.waitForSelector("#sceneLabel.preview");
    assert.match(await desk.innerText("#sceneLabel"), lang === "zh" ? /脚本演练预览.*无模型/ : /SCRIPTED PREVIEW.*NO MODEL/);
    assert.equal(await desk.locator(".orbit").count(), 0);
    for (const runtime of ["openclaw", "hermes"] as const) {
      const status = desk.locator('#shortcuts [data-client="' + runtime + '"] small');
      assert.ok(await status.isVisible());
      assert.equal(await status.getAttribute("data-state"), inspectInstallation(runtime));
    }
    for (const member of ["Mira", "Jules"]) {
      await desk.locator("#discover .beacon", { hasText: member }).press("Enter");
      assert.ok(await desk.locator("#ownerLinks a", { hasText: member }).evaluate(a => document.activeElement === a));
      await desk.keyboard.press("Escape");
    }
    await desk.click("#pairSetup");
    assert.ok(await desk.isVisible("#rehearsal"));
    await desk.keyboard.press("Escape");
    await desk.click("#owners");
    assert.match(await desk.innerText("#rehearsal"), lang === "zh" ? /脚本决策/ : /Scripted choices/);
    assert.ok(await desk.isHidden("#dualSetup"));
    assert.ok(await desk.locator("#dual").evaluate(el => el.scrollWidth <= el.clientWidth));
    assert.equal(await desk.locator("#dual a").count(), 3);
    for (const member of ["Mira", "Jules", "requester"] as const) {
      const link = member === "requester" ? desk.locator("#dualLink") : desk.locator("#ownerLinks a", { hasText: member });
      const target = app.links[member] + "/#" + lang;
      assert.equal(await link.getAttribute("href"), target);
      const opened = context.waitForEvent("page", { timeout: 4000 });
      await link.click();
      const page = await opened;
      page.setDefaultTimeout(4000);
      await page.waitForURL(target);
      if (member === "requester") {
        assert.match(await page.innerText("#connectHeading"), /v2/);
        assert.ok(await page.isHidden("#useMira"));
      } else {
        await page.locator("#clientStatus:not([data-state=checking])").waitFor();
        assert.equal(await page.innerText("#title"), member);
        assert.match(await page.innerText("#deviceLabel"), lang === "zh" ? /脚本演练/ : /scripted rehearsal/);
        assert.ok(await page.isHidden("#pin"));
      }
      assert.ok(await page.evaluate(() => !window.opener && document.documentElement.scrollWidth <= innerWidth));
      await page.close();
    }
    assert.deepEqual(unexpected, []);
    assert.deepEqual(reads, ["installation", "installation"]);
    await context.close();
    const ms = Math.ceil(performance.now() - start);
    t.diagnostic(JSON.stringify({ width, lang, ms, links: 3 }));
    assert.ok(ms < 15_000);
    await app.close();
    for (const origin of allowed) await assert.rejects(fetch(origin, { signal: AbortSignal.timeout(1000) }));
  }
  const normal = await startDesk(0, false);
  t.after(normal.close);
  const desk = await browser.newPage();
  const ordinary = desk.waitForResponse(r => r.url() === normal.url + "/desk");
  await desk.goto(normal.url + "/#en");
  assert.ok(!("rehearsal" in await (await ordinary).json()));
  await desk.waitForSelector("#discover .beacon");
  assert.doesNotMatch(await desk.innerText("#sceneLabel"), /scripted|preview/i);
  await desk.click("#owners");
  assert.ok(await desk.isHidden("#rehearsal"));
  assert.equal(await desk.getAttribute("#dualLink", "href"), "http://127.0.0.1:4318/#en");
});

test("A preview name grants no access and pairing navigation cannot approve a client", { timeout: 30_000 }, async t => {
  const original = process.env.HERMES_CLI;
  process.env.HERMES_CLI = "/dev/null/no-such-test-client";
  t.after(() => {
    if (original === undefined) delete process.env.HERMES_CLI;
    else process.env.HERMES_CLI = original;
  });
  const app = await startDesk(0, false, undefined, {}, { requester: "http://127.0.0.1:1",
    Mira: "http://127.0.0.1:2", Jules: "http://127.0.0.1:3", status: () => ({ phase: "ready" }) });
  t.after(app.close);
  const browser = await testBrowser(t);
  const page = await browser.newPage({ viewport: { width: 320, height: 710 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  const writes: string[] = [];
  page.on("request", req => {
    if (new URL(req.url()).origin !== app.url) writes.push("unexpected origin");
    if (req.method() === "POST" && req.postDataJSON().action !== "state") writes.push(req.postDataJSON().action);
  });
  const first = page.waitForResponse(r => r.url() === app.url + "/desk");
  await page.goto(app.url + "/#zh");
  const files = (await (await first).json()).installations;
  assert.deepEqual(files, { openclaw: inspectInstallation("openclaw"), hermes: "unusable" });
  await page.waitForSelector("#sceneLabel.preview");
  assert.equal(await page.innerText('#shortcuts [data-client="hermes"] small'), "启动文件不可用");
  await page.click("#connect");
  await page.fill("#name", "Jules");
  await page.selectOption("#client", "json");
  const config = JSON.parse(await page.innerText("#code")).mcpServers["egen-jules"];
  await page.keyboard.press("Escape");
  await page.click("#recordings summary");
  await page.click("#watch");
  await page.locator("#storyStep").press("End");
  await page.locator("#cast button").filter({ hasText: "Jules" }).click();
  assert.match(await page.innerText("#line"), /w1/);
  const client = new Client({ name: "egen-test", version: "1" });
  t.after(() => client.close());
  await client.connect(new StdioClientTransport({ ...config, env: {} }));
  await page.waitForSelector("#pendingLink");
  assert.ok(await page.isHidden("#theater"));
  assert.ok(await page.isHidden("#stories"));
  assert.match(await page.innerText("#pendingLink"), /Jules.*核对配对码/);
  assert.equal(await page.innerText("#count"), "0");
  assert.ok(await page.isHidden("#discover"));
  assert.equal(await page.locator(".orbit").count(), 0);
  await page.click("#expand");
  await page.locator("#pendingLink").press("Enter");
  assert.ok(await page.isVisible(".pair:focus"));
  assert.ok(await page.isHidden("body.wide"));
  const read = () => client.callTool({ name: "egen_read", arguments: {} });
  assert.ok((await read()).isError);
  assert.deepEqual(writes, []);
  await page.locator(".peer .primary").click();
  await page.locator(".orbit").click();
  assert.equal(await page.innerText("#count"), "1");
  assert.ok(await page.isHidden("#pendingLink"));
  assert.equal(await page.innerText("#focus p:first-of-type"), "MCP · 只读");
  assert.equal(await page.locator("#recent strong").count(), 0);
  const view = await read();
  assert.ok(!view.isError);
  assert.doesNotMatch(JSON.stringify(view.content), /rehearsal|installations|no-such-test-client/i);
  await client.close();
  await page.waitForSelector("#sceneLabel.preview");
  assert.equal(await page.getAttribute('#shortcuts [data-client="hermes"] small', "data-state"), "unusable");
  assert.equal(await page.innerText("#count"), "0");
  assert.equal(await page.locator(".slot.held").count(), 0);
  assert.deepEqual(writes, ["approve"]);
});

test("A rehearsal loses contact, recovers and expires without a second signing tab", { timeout: 20_000 }, async t => {
  let status: RehearsalStatus = { phase: "check", member: "Mira", scope: "workaround", remainingMs: 70_000 };
  const desk = await startDesk(0, false, undefined, {}, { requester: "http://127.0.0.1:1",
    Mira: "http://127.0.0.1:2", Jules: "http://127.0.0.1:3", status: () => status });
  t.after(desk.close);
  const browser = await testBrowser(t);
  const page = await browser.newPage({ viewport: { width: 320, height: 780 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(4000);
  const unexpected: string[] = [];
  page.on("request", req => {
    if (new URL(req.url()).origin !== desk.url || req.method() === "POST" && req.postDataJSON().action !== "state") {
      unexpected.push("unexpected action");
    }
  });
  const state = async (phase: string) => {
    await page.waitForSelector('#rehearsalInfo[data-phase="' + phase + '"]');
    assert.equal(await page.locator("#discover [role=timer]").count(), Number(phase === "check"));
    if (phase !== "check" && phase !== "enroll") assert.ok(await page.isHidden("#discover .attention"));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  };
  await page.goto(desk.url + "/#en");
  await state("check");
  await page.reload();
  await state("check");
  assert.match(await page.innerText('[data-client="openclaw"] .cueClock'), /^1:(09|10)$/);
  await page.waitForFunction(() => document.querySelector(".cueClock")?.textContent === "1:09");
  await page.click("#discover .attention");
  assert.match(await page.innerText("#roomGuide"), /Mira.*Offline after setup/);
  assert.equal(await page.locator("#dual a:visible").count(), 0);
  await page.route("**/desk", route => route.abort(), { times: 1 });
  await state("offline");
  assert.doesNotMatch(await page.innerText("#roomGuide"), /Mira|Offline after setup/);
  status = { phase: "denied", member: "Mira" };
  await state("denied");
  assert.match(await page.innerText("#roomGuide"), /Check denied.*Verify the receipt in the original Mira tab.*requester/s);
  assert.match(await page.innerText("#rehearsalInfo"), /original Mira tab/);
  assert.equal(await page.locator("#dual a:visible").count(), 0);
  await page.keyboard.press("Escape");
  status = { phase: "check", member: "Jules", scope: "clean", remainingMs: 600 };
  await state("check");
  assert.equal(await page.innerText("#discover .attention strong"), "Jules");
  assert.equal(await page.innerText('[data-client="hermes"] .cueClock.urgent'), "0:01");
  status = { phase: "expired" };
  await state("expired");
  await page.click("#pairSetup");
  assert.match(await page.innerText("#roomGuide"), /Time expired/);
  assert.equal(await page.locator("#dual a:visible").count(), 0);
  status = { phase: "ready" };
  await page.waitForSelector("#dualLink");
  assert.equal(await page.locator("#dual a:visible").count(), 3);
  await page.keyboard.press("Escape");
  status = { phase: "enroll", member: null };
  await state("enroll");
  assert.equal(await page.locator("#discover .attention").count(), 2);
  status = { phase: "enroll", member: "Jules" };
  await page.waitForSelector('#rehearsalInfo[data-member="Jules"]');
  assert.equal(await page.innerText("#discover .attention strong"), "Jules");
  assert.deepEqual(unexpected, []);
});

test("An active room is visible only on its own map and stays outside MCP", {
  skip: process.platform !== "darwin", timeout: 20_000,
}, async t => {
  const first = await startRehearsal();
  t.after(first.close);
  const second = await startRehearsal();
  t.after(second.close);
  const browser = await testBrowser(t);
  const desk = await browser.newPage({ locale: "en-US" });
  const other = await browser.newPage({ locale: "en-US" });
  const requester = await browser.newPage({ locale: "en-US" });
  for (const page of [desk, other, requester]) page.setDefaultTimeout(5000);
  await desk.goto(first.url);
  await other.goto(second.url);
  await requester.goto(first.links.requester);
  await desk.click("#connect");
  await desk.fill("#name", "Reader");
  await desk.click("#json");
  const config = JSON.parse(await desk.innerText("#code")).mcpServers["egen-reader"];
  await desk.keyboard.press("Escape");
  const reader = new Client({ name: "egen-test", version: "1" });
  t.after(() => reader.close());
  await reader.connect(new StdioClientTransport({ ...config, env: {} }));
  await desk.locator(".peer .primary").click();
  await desk.locator(".peer .state.read").waitFor();
  async function inspect() {
    const result = [];
    for (const name of ["egen_status", "egen_read"]) {
      const reply = await reader.callTool({ name, arguments: {} });
      assert.ok(!reply.isError);
      const text = (reply.content as { text: string }[])[0]!.text;
      assert.ok(!/rehearsal|remainingMs|invitation|signature|ticket/i.test(text));
      result.push(text);
    }
    return result;
  }
  const before = await inspect();
  const host = (action: string, value: unknown, token?: string) =>
    requester.evaluate(async ({ action, value, token }) => {
      const response = await fetch("/room", {
        method: "POST", headers: { "content-type": "application/json", ...(token && { authorization: "Bearer " + token }) },
        body: JSON.stringify([action, value]),
      });
      if (!response.ok) throw new Error("Room rejected the synthetic request");
      return response.json();
    }, { action, value, token });
  const a = owner("Mira"), b = owner("Jules");
  const { token, invitations } = await host("start", [a.pin, b.pin]);
  await host("reply", a.enroll(invitations[0].request), token);
  const pending = await host("reply", b.enroll(invitations[1].request), token);
  assert.equal(pending.pending.name, "Jules");
  await desk.waitForSelector('#rehearsalInfo[data-phase="check"][data-member="Jules"]');
  const [local, remote] = await Promise.all([desk, other].map(async p =>
    (await p.waitForResponse(r => r.url().endsWith("/desk") && r.ok(), { timeout: 4000 })).json()));
  assert.deepEqual(remote.rehearsal, { phase: "ready" });
  assert.equal(local.rehearsal.phase, "check");
  assert.equal(local.rehearsal.member, "Jules");
  const visibleClock = desk.locator("[role=timer]:visible");
  await visibleClock.waitFor({ timeout: 4000 });
  assert.equal(await desk.locator("#rehearsalInfo [role=timer]:visible").count(), 1);
  assert.equal(await desk.locator("#nodes [role=timer]").count(), 0);
  assert.ok(await other.isHidden("#rehearsalInfo"));
  const after = await inspect();
  assert.ok(JSON.stringify(before) === JSON.stringify(after));
  const exposed = JSON.stringify([local, remote, after]);
  for (const value of [token, a.pin, b.pin, pending.pending.request]) assert.ok(!exposed.includes(value));
  const report = await host("report", null, token);
  assert.equal(report.checks.clean.started, 0);
  assert.equal(report.verifiedDeliveries, 0);
  await host("close", null, token);
  await desk.waitForSelector("#rehearsalInfo", { state: "hidden" });
});

if (process.env.EGEN_TEST_INSTALLED_DEVICES === "1") for (const reverse of [true, false]) {
  for (const withdraw of [true, false]) {
    const opener = reverse ? "Jules" : "Mira";
    test("Return to map / " + opener + " first / " + (withdraw ? "withdraw" : "accept"), {
      skip: process.platform !== "darwin", timeout: 135_000,
    }, async t => {
      const browser = await testBrowser(t);
      let start = performance.now();
      const launches: string[] = [];
      let release!: () => void;
      const held = new Promise<void>(resolve => { release = resolve; });
      t.after(release);
      const app = await startRehearsal(async (scope, signal) => {
        launches.push(scope);
        const result = await checkBrowser(scope, signal);
        if (scope === "workaround") await held;
        return result;
      });
      t.after(app.close);
      const context = await browser.newContext({ viewport: { width: reverse ? 320 : 1280, height: 844 } });
      context.setDefaultTimeout(20_000);
      let choices = 0, unexpected = 0;
      context.on("request", request => {
        const origin = new URL(request.url()).origin;
        if (![app.url, ...Object.values(app.links)].includes(origin)) unexpected++;
        if (request.method() === "POST" && request.postDataJSON()[0] === "choose") choices++;
      });
      context.on("page", page => page.on("pageerror", () => unexpected++));
      const desk = await context.newPage();
      desk.on("request", r => {
        if (new URL(r.url()).origin !== app.url || (r.method() === "POST" && r.postDataJSON().action !== "state")) unexpected++;
      });
      await desk.goto(app.url + (reverse ? "/#zh" : "/#en"));
      async function open(name: keyof typeof app.links) {
        const link = name === "requester" ? desk.locator("#dualLink") : desk.locator("#ownerLinks a", { hasText: name });
        const opened = context.waitForEvent("page");
        await link.click();
        const page = await opened;
        await page.waitForURL(app.links[name] + (reverse ? "/#zh" : "/#en"));
        return page;
      }
      const keys = new Set<string>();
      for (const round of [1, 2]) {
        const first = round === 1 ? opener : opener === "Mira" ? "Jules" : "Mira";
        const second = first === "Mira" ? "Jules" : "Mira";
        const stop = round === 1 && withdraw;
        if (round === 2) start = performance.now();
        choices = 0;
        launches.length = 0;
        let deliver: (() => Promise<void>) | undefined;
        const holdAnswer = (send: () => Promise<void>) => {
          assert.equal(deliver, undefined);
          deliver = send;
        };
        await desk.click("#pairSetup");
        if (round === 2) await desk.waitForSelector("#newRound", { timeout: 4000 });
        const launching = performance.now();
        const a = await open(first), b = await open(second), host = await open("requester");
        await Promise.all([a, b].map(p => p.waitForSelector('#clientStatus[data-state="found"]', { timeout: 5000 })));
        const ready = Math.ceil(performance.now() - launching);
        assert.ok(ready < 5000);
        await desk.keyboard.press("Escape");
        for (const [member, page] of [[first, a], [second, b]] as const) {
          await page.click("#jump" + member);
          const directory = member + round;
          await select(page, member, host, { directory, holdAnswer: round === 1 ? holdAnswer : undefined });
          await page.locator("#folderKey").waitFor({ state: "attached" });
          const key = await page.inputValue("#folderKey");
          assert.ok(!keys.has(key));
          keys.add(key);
          await select(host, member, page, { directory });
          await host.waitForSelector("#unlink" + member);
        }
        await host.click("#start");
        const joined = host.waitForResponse(r => r.request().method() === "POST" && r.request().postDataJSON()[0] === "reply" && r.ok());
        await a.click("#join");
        await joined;
        assert.equal(choices, 0);
        await b.click("#join");
        const returns: number[] = [];
        async function inspect(phase: "clean" | "workaround" | "withdrawn" | "accepted") {
          const begin = performance.now();
          const pending = phase === "clean" || phase === "workaround";
          const actor = pending ? second : phase === "withdrawn" ? first : "";
          const response = desk.waitForResponse(r => r.url() === app.url + "/desk" && r.ok(), { timeout: 4000 });
          await desk.bringToFront();
          const { rehearsal } = await (await response).json();
          if (pending) {
            assert.deepEqual(rehearsal, { phase: "check", member: second, scope: phase, remainingMs: rehearsal.remainingMs });
            assert.ok(rehearsal.remainingMs > 0 && rehearsal.remainingMs <= 120_000);
          } else assert.deepEqual(rehearsal, actor ? { phase, member: actor } : { phase });
          const selector = '#rehearsalInfo[data-phase="' + rehearsal.phase + '"][data-member="' + actor + '"]';
          await desk.locator(selector).waitFor({ timeout: 4000 });
          const ms = Math.ceil(performance.now() - begin);
          returns.push(ms);
          assert.ok(ms < 4000);
          assert.ok(await desk.isHidden("#mapStatus"));
          assert.equal(await desk.locator("#discover .attention").count(), Number(pending));
          assert.equal(await desk.locator("#discover [role=timer]").count(), Number(pending));
          if (pending) {
            assert.equal(await desk.innerText("#discover .attention strong"), second);
            const time = await desk.innerText("#discover .attention [role=timer]");
            assert.match(time, /^[0-2]:[0-5][0-9]$/);
            const seconds = Number(time[0]) * 60 + Number(time.slice(2));
            assert.ok("remainingMs" in rehearsal && seconds > 0 && Math.abs(seconds - rehearsal.remainingMs / 1000) <= 2);
            assert.equal(await desk.innerText("#rehearsalInfo [aria-current] strong"), phase === "clean"
              ? reverse ? "首次启动" : "First launch" : reverse ? "完成设置后" : "After setup");
          }
          assert.ok(await desk.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          await desk.click(pending ? "#discover .attention" : "#pairSetup");
          assert.ok(await desk.isVisible("#roomGuide"));
          assert.equal(await desk.locator("#dual a:visible").count(), 0);
          assert.equal(context.pages().length, 1 + 3 * round);
          await desk.keyboard.press("Escape");
        }
        async function waitForCheck(scope: "clean" | "workaround") {
          try { await b.waitForSelector("#allow"); }
          catch (error) {
            // Keep only public phase and counts. A timed out page can
            // contain signed codes or requests that must stay local.
            t.diagnostic(JSON.stringify({ first, round, scope, ready, choices, unexpected, launches,
              elapsed: Math.ceil(performance.now() - start),
              phase: await desk.getAttribute("#rehearsalInfo", "data-phase"),
              hostError: await host.isVisible("#error"), signingError: await b.isVisible("#error"),
              interrupted: await host.isVisible("#interrupted"), pending: await host.isVisible("#deadline") }));
            throw error;
          }
        }
        await waitForCheck("clean");
        await inspect("clean");
        await b.click("#allow");
        await b.locator("#allow").waitFor({ state: "detached" });
        await waitForCheck("workaround");
        await inspect("workaround");
        await b.click("#allow");
        let runningMs: number | undefined;
        if (round === 1) {
          await b.waitForSelector('#relayNotice[data-transfer="saved"]', { timeout: 4000 });
          assert.match(await b.innerText("#relayNotice"), reverse ? /核对|确认/ : /Check delivery/);
          const before = await outcome(host);
          assert.equal(before.checks.workaround.started, 0);
          assert.equal(before.checks.missing, 1);
          assert.equal(before.verifiedDeliveries, 0);
          assert.deepEqual(launches, ["clean"]);
          await inspect("workaround");
          assert.match(await desk.innerText("#rehearsalInfo"), reverse ? /检查尚未启动/ : /check has not started/);
          assert.match(await desk.innerText("#roomGuide"), reverse ? /如已签署/ : /Already signed/);
          assert.ok(deliver);
        }
        if (stop) {
          await a.click("#stop");
          await a.waitForSelector("#verified");
          await b.waitForSelector("#deviceStopped");
          await deliver!();
          await inspect("withdrawn");
          const receiptGuide = reverse ? /Jules 的原标签页核验回执.*私下发回/ : /original Mira tab.*show it privately/;
          for (const selector of ["#roomGuide", "#rehearsalInfo"]) {
            assert.match(await desk.innerText(selector), receiptGuide);
          }
          release();
        } else {
          if (round === 1) {
            const sent = performance.now();
            await deliver!();
            try {
              await desk.waitForSelector('#rehearsalInfo[data-phase="running"][data-member="' + second + '"]', { timeout: 4000 });
              runningMs = Math.ceil(performance.now() - sent);
              assert.ok(runningMs < 4000);
              assert.deepEqual(launches, ["clean", "workaround"]);
              assert.equal(await desk.locator("#discover [role=timer], #discover .attention").count(), 0);
              assert.equal(await desk.innerText("#discover .executing strong"), second);
              assert.equal(await desk.innerText("#rehearsalInfo [aria-current] strong"), reverse ? "完成设置后" : "After setup");
              assert.match(await desk.innerText("#rehearsalInfo"), reverse ? /检查已启动/ : /Check started/);
              assert.ok(await host.isHidden("#accept"));
              assert.ok(await host.isVisible("#awaitingRoom"));
              assert.ok(await host.isHidden("#deadline"));
              assert.ok(await host.isVisible("#withdrawLabel"));
            } finally { release(); }
          }
          await host.click("#accept");
          for (const page of [a, b]) await page.waitForSelector("#acceptedOutcome");
          await inspect("accepted");
        }
        const report = await outcome(host);
        const { verified, usd, missingChecks } = ownerField([report]).summary;
        await host.click("#close");
        await host.waitForSelector("#start");
        await desk.waitForSelector("#rehearsalInfo", { state: "hidden", timeout: 4000 });
        const elapsed = Math.ceil(performance.now() - start);
        t.diagnostic(JSON.stringify({ first, stop, round, ready, returns, elapsed, choices, unexpected, verified, usd, missingChecks,
          launches, runningMs, statusAfterClean: report.exercise.statusAfterClean }));
        assert.equal(report.exercise.statusAfterClean, false);
        assert.deepEqual(launches, stop ? ["clean"] : ["clean", "workaround"]);
        assert.equal(report.checks.workaround.started, Number(!stop));
        assert.equal(verified, Number(!stop));
        assert.equal(missingChecks, Number(stop));
        assert.equal(usd, 0);
        assert.equal(choices, 4);
        assert.equal(unexpected, 0);
        assert.ok(elapsed < 65_000);
      }
    });
  }
}

for (const first of ["Mira", "Jules"] as const) {
  test("Clear before the second owner signs / " + first, {
    skip: process.platform !== "darwin", timeout: 20_000,
  }, async t => {
    const app = await startRehearsal();
    t.after(app.close);
    const browser = await testBrowser(t);
    const desk = await browser.newPage({ locale: "en-US", viewport: { width: 320, height: 780 } });
    desk.setDefaultTimeout(4500);
    await desk.goto(app.url + (first === "Mira" ? "/#zh" : "/#en"));
    const second = first === "Mira" ? "Jules" : "Mira";
    async function send(target: keyof typeof app.links, action: string, value: unknown, token?: string) {
      const origin = app.links[target];
      return fetch(origin + (target === "requester" ? "/room" : "/agent"), {
        method: "POST", headers: { origin, "sec-fetch-site": "same-origin", "content-type": "application/json",
          ...(token && { authorization: "Bearer " + token }) }, body: JSON.stringify([action, value]),
      });
    }
    async function create() {
      const owners = { Mira: owner("Mira"), Jules: owner("Jules") };
      const response = await send("requester", "devices", { protocol: deviceProtocol,
        pins: [owners.Mira.pin, owners.Jules.pin], routes: { Mira: "rehearsal", Jules: "rehearsal" } });
      assert.ok(response.ok);
      const { invitations, token } = await response.json();
      function enrollment(name: keyof typeof owners) {
        const invite = invitations.find((entry: { name: string }) => entry.name === name).request;
        const reply = owners[name].enroll(invite);
        return { reply, enable: [invite, owners[name].pin, JSON.parse(reply)[2][2], false] };
      }
      return { token, early: enrollment(first), late: enrollment(second) };
    }
    const old = await create();
    const { token: oldDevice } = await (await send(first, "enable", old.early.enable)).json();
    assert.ok(oldDevice);
    assert.ok((await send("requester", "reply", old.early.reply, old.token)).ok);
    await desk.waitForSelector('#rehearsalInfo[data-member="' + second + '"]');
    assert.ok((await send("requester", "close", null, old.token)).ok);
    assert.equal((await send(second, "enable", old.late.enable)).status, 409);
    await desk.waitForSelector("#rehearsalInfo", { state: "hidden" });
    await desk.click("#pairSetup");
    await desk.waitForSelector("#newRound");
    assert.match(await desk.innerText("#newRound"), first === "Mira" ? /上一轮已清除/ : /last room was cleared/);
    assert.equal(await desk.locator("#dual a:visible").count(), 3);
    assert.ok(await desk.locator("#dual").evaluate(el => el.scrollWidth <= el.clientWidth));
    const next = await create();
    assert.ok(next.token !== old.token);
    assert.equal((await send("requester", "close", null, old.token)).status, 403);
    assert.equal((await send("requester", "reply", old.late.reply, old.token)).status, 403);
    assert.equal((await send("requester", "reply", old.late.reply, next.token)).status, 409);
    assert.equal((await send(second, "enable", old.late.enable)).status, 409);
    assert.equal((await send(first, "enable", old.early.enable)).status, 409);
    for (const member of [first, second] as const) assert.ok((await send(member, "installation", null)).ok);
    assert.ok((await send(first, "enable", next.early.enable)).ok);
    assert.equal((await send(first, "stop", null, oldDevice)).status, 409);
    assert.ok((await send(second, "enable", next.late.enable)).ok);
    assert.ok((await send("requester", "reply", next.late.reply, next.token)).ok);
    const report = await (await send("requester", "report", null, next.token)).json();
    assert.equal(report.enrolled, 1);
    assert.equal(report.decisions.turns, 0);
    assert.equal(report.checks.clean.started, 0);
    assert.ok((await send("requester", "close", null, next.token)).ok);
  });
}

for (const reverse of [false, true]) {
  test("Requester awaiting verification / " + (reverse ? "Jules" : "Mira") + " first", {
    skip: process.platform !== "darwin", timeout: 20_000,
  }, async t => {
    const start = performance.now();
    const launches: string[] = [], actions: string[] = [];
    let send!: () => void, finish!: () => void;
    const delayed = new Promise<void>(resolve => { send = resolve; });
    const held = new Promise<void>(resolve => { finish = resolve; });
    t.after(() => { send(); finish(); });
    const app = await startOwners(0, async scope => {
      launches.push(scope);
      await held;
      return "empty-offline";
    });
    t.after(app.close);
    const browser = await testBrowser(t);
    const page = await browser.newPage({ viewport: { width: reverse ? 320 : 1280, height: 800 } });
    page.setDefaultTimeout(4000);
    page.on("request", r => { if (r.method() === "POST") actions.push(r.postDataJSON()[0]); });
    await page.goto(app.url + (reverse ? "/#zh" : "/#en"));
    const a = owner("Mira"), b = owner("Jules");
    const first = reverse ? b : a, second = reverse ? a : b;
    await page.fill("#a", a.pin);
    await page.fill("#b", b.pin);
    await page.click("#start");
    const invitation = await page.inputValue("#invite" + first.name);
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
    const wrong = first.allow(original);
    await reply(wrong);
    await page.waitForSelector("#error");
    assert.equal(await page.inputValue("#request"), original);
    assert.equal(await page.inputValue("#reply"), wrong);
    assert.ok(await page.isVisible("#deadline"));
    assert.deepEqual(launches, []);
    await page.route("**/room", async route => {
      await delayed;
      await route.continue();
    }, { times: 1 });
    const posted = page.waitForRequest(r => r.method() === "POST");
    const response = page.waitForResponse(r => r.request().postDataJSON()?.[0] === "reply");
    const sent = performance.now();
    await reply(second.allow(original));
    await posted;
    const face = second.name === "Mira" ? "#leftFaceState" : "#rightFaceState";
    async function snapshot() {
      return { label: await page.innerText(face), clock: await page.isVisible("#deadline"),
        waiting: await page.isVisible("#awaitingRoom"), withdraw: await page.isVisible("#withdrawLabel") };
    }
    const queued = await snapshot();
    const shownMs = Math.ceil(performance.now() - sent);
    send();
    for (let i = 0; i < 100 && !launches.length; i++) await new Promise(resolve => setTimeout(resolve, 20));
    assert.deepEqual(launches, ["clean"]);
    await page.locator('#awaitingRoom[data-running="clean"]').waitFor({ timeout: 3000 });
    const active = await snapshot();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.click("#withdrawLabel");
    await page.fill("#withdrawCode", first.stop(invitation));
    await page.click("#withdrawNow");
    await page.waitForSelector("#receipt" + first.name);
    finish();
    await response;
    const report = await outcome(page);
    const ms = Math.ceil(performance.now() - start);
    t.diagnostic(JSON.stringify({ first: first.name, ms, shownMs, queued, active, actions, launches,
      missing: report.checks.missing, verified: report.verifiedDeliveries }));
    assert.ok(actions.includes("activity"));
    assert.deepEqual(actions.filter(action => action !== "activity"), ["start", "reply", "reply", "reply", "reply", "withdraw", "report"]);
    assert.equal(report.checks.clean.unresolved, true);
    assert.equal(report.checks.missing, 2);
    assert.equal(report.verifiedDeliveries, 0);
    assert.equal(report.inference.usd, 0);
    assert.equal(await page.locator("#awaitingRoom").count(), 0);
    assert.deepEqual(active, { ...queued, label: reverse ? "检查中" : "Checking" });
    assert.deepEqual(queued, { label: reverse ? "等待房间回应" : "Awaiting response", clock: false, waiting: true, withdraw: true });
    assert.ok(shownMs < 2000 && ms < 20_000);
  });
}

if (process.env.EGEN_TEST_INSTALLED_DEVICES === "1") for (const reverse of [false, true]) {
  const first = reverse ? "Jules" : "Mira", second = reverse ? "Mira" : "Jules";
  test("Pending on map / " + first + " first", {
    skip: process.platform !== "darwin", timeout: 65_000,
  }, async t => {
    const start = performance.now();
    const launches: string[] = [];
    const app = await startRehearsal((scope, signal) => {
      launches.push(scope);
      return checkBrowser(scope, signal);
    });
    t.after(app.close);
    const browser = await testBrowser(t);
    const desk = await browser.newPage({ viewport: { width: reverse ? 320 : 1280, height: 860 }, reducedMotion: "reduce" });
    desk.setDefaultTimeout(4000);
    const errors: string[] = [];
    desk.on("pageerror", e => errors.push(e.name));
    desk.on("request", r => {
      if (new URL(r.url()).origin !== app.url) errors.push("Unexpected origin");
    });
    await desk.goto(app.url + (reverse ? "/#zh" : "/#en"));
    const agents = { Mira: owner("Mira"), Jules: owner("Jules") };
    type Name = keyof typeof agents;
    const call = async (target: keyof typeof app.links, action: string, value: unknown, token?: string) => {
      const origin = app.links[target];
      const response = await fetch(origin + (target === "requester" ? "/room" : "/agent"), {
        method: "POST", headers: { origin, "sec-fetch-site": "same-origin", "content-type": "application/json",
          ...(token && { authorization: "Bearer " + token }) }, body: JSON.stringify([action, value]),
      });
      assert.ok(response.ok, action + " failed with " + response.status);
      return response.json();
    };
    const { invitations, token } = await call("requester", "devices", { protocol: deviceProtocol,
      pins: [agents.Mira.pin, agents.Jules.pin], routes: { Mira: "rehearsal", Jules: "rehearsal" } });
    const send = (action: string, value: unknown) => call("requester", action, value, token);
    const invite = (name: Name) => invitations.find((v: { name: string }) => v.name === name).request;
    const devices = new Map<Name, string>();
    for (const name of [first, second] as const) {
      const login = agents[name].enroll(invite(name));
      const enabled = await call(name, "enable", [invite(name), agents[name].pin, JSON.parse(login)[2][2], false]);
      devices.set(name, enabled.token);
    }
    await send("reply", agents[first].enroll(invite(first)));
    const joining = send("reply", agents[second].enroll(invite(second))).catch(() => undefined);
    const observations: { scope: string; count: number; ms: number }[] = [];
    let calls = 0, restoredMs = 0;
    async function hold(scope: string, pending: Name[], release: Name | null) {
      type Question = { name: Name; scope: string; request: string };
      let questions: Question[] = [];
      for (let n = 0; n < 200; n++) {
        questions = (await send("questions", null)).questions;
        if (questions.length === pending.length) break;
        await new Promise(done => setTimeout(done, 20));
      }
      assert.deepEqual(questions.map(q => q.name).sort(), [...pending].sort());
      assert.ok(questions.every(q => q.scope === scope));
      const start = performance.now();
      const response = await desk.waitForResponse(async r => {
        if (r.url() !== app.url + "/desk" || !r.ok()) return false;
        const { rehearsal } = await r.json();
        return rehearsal.phase === "considering" && rehearsal.scope === scope && rehearsal.members.length === pending.length;
      });
      const { rehearsal } = await response.json();
      assert.deepEqual(Object.keys(rehearsal).sort(), ["members", "phase", "scope"]);
      assert.deepEqual(rehearsal.members, pending);
      const panel = desk.locator('#rehearsalInfo[data-phase="considering"][data-scope="' + scope + '"]');
      await panel.waitFor();
      await desk.waitForFunction(count => document.querySelectorAll("#discover .considering").length === count, pending.length);
      assert.deepEqual(await desk.locator("#discover .considering strong").allTextContents(), pending);
      assert.equal(await desk.locator("#discover :is(.attention,.executing,[role=timer])").count(), 0);
      const info = await panel.innerText();
      for (const member of pending) assert.ok(info.includes(member));
      assert.doesNotMatch(info, /[a-f0-9]{64}|signature|volunteered|已认领/);
      assert.ok(await desk.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      observations.push({ scope, count: pending.length, ms: Math.ceil(performance.now() - start) });
      if (scope === "draft" && pending.length === 1) {
        await desk.route("**/desk", route => route.abort(), { times: 1 });
        await desk.waitForSelector('#rehearsalInfo[data-phase="offline"]');
        const lost = performance.now();
        assert.equal(await desk.locator(".considering").count(), 0);
        await panel.waitFor();
        assert.deepEqual(await desk.locator("#discover .considering strong").allTextContents(), pending);
        restoredMs = Math.ceil(performance.now() - lost);
        assert.ok(restoredMs < 4000);
      }
      if (!release) return;
      const request = questions.find(q => q.name === release)!.request;
      const { choice } = await call(release, "choose", request, devices.get(release));
      calls++;
      assert.equal(choice, "offer");
      await send("choice", agents[release].vote(invite(release), request, choice));
    }
    await hold("draft", ["Mira", "Jules"], second);
    await hold("draft", [first], reverse ? null : first);
    if (reverse) {
      await desk.click("#connect");
      await desk.fill("#name", first);
      await desk.click("#json");
      const config = JSON.parse(await desk.innerText("#code")).mcpServers["egen-jules"];
      await desk.keyboard.press("Escape");
      const reader = new Client({ name: "egen-test", version: "1" });
      t.after(() => reader.close());
      await reader.connect(new StdioClientTransport({ ...config, env: {} }));
      await desk.locator(".peer .primary").click();
      await desk.locator(".peer .state.read").waitFor();
      await desk.waitForSelector("#nodes [data-member]");
      assert.ok(await desk.isHidden("#discover"));
      assert.equal(await desk.locator("#nodes .considering").count(), 0);
      assert.doesNotMatch(await desk.innerText("#nodes"), /决策|演练|considering/i);
      assert.match(await desk.innerText("#rehearsalInfo"), /Jules/);
      for (const name of ["egen_status", "egen_read"]) {
        const result = await reader.callTool({ name, arguments: {} });
        assert.ok(!result.isError);
        const content = JSON.stringify(result.content);
        assert.ok(!/considering|rehearsal|signature|invitation|ticket/i.test(content) && !content.includes(token));
      }
      await send("withdraw", agents[second].stop(invite(second)));
      await joining;
    } else {
      await hold("clean", [second], second);
      const initial = await joining;
      assert.equal(initial.pending.name, second);
      const checking = send("reply", agents[second].allow(initial.pending.request));
      await hold("workaround", [second], second);
      const next = await checking;
      assert.equal(next.pending.name, second);
      await send("reply", agents[second].allow(next.pending.request));
      await send("accept", 2);
    }
    await desk.waitForSelector('#rehearsalInfo[data-phase="' + (reverse ? "withdrawn" : "accepted") + '"]');
    assert.equal(await desk.locator(".considering").count(), 0);
    const report = await send("report", null);
    const wallMs = Math.ceil(performance.now() - start);
    t.diagnostic(JSON.stringify({ first, observations, restoredMs, launches, calls, wallMs, elapsedMs: report.elapsedMs,
      missing: report.checks.missing, verified: report.verifiedDeliveries, usd: report.inference.usd }));
    assert.deepEqual(errors, []);
    assert.equal(report.verifiedDeliveries, reverse ? 0 : 1);
    assert.equal(report.checks.missing, reverse ? 2 : 0);
    assert.equal(report.decisions.cancelled, Number(reverse));
    assert.equal(report.decisions.turns, reverse ? 2 : 4);
    assert.equal(report.exercise.otherStatusReads, 0);
    assert.equal(report.exercise.statusAfterClean, false);
    assert.equal(report.inference.pricing, "device-fixture");
    assert.equal(report.inference.usd, 0);
    assert.deepEqual(launches, reverse ? [] : ["clean", "workaround"]);
    assert.equal(calls, reverse ? 1 : 4);
    assert.ok(observations.every(o => o.ms < 4000));
  });
}
