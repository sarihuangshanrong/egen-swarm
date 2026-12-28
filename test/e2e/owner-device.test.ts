import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { chromium, type Page } from "playwright-core";
import { deskUsage } from "../../scripts/desk-usage.ts";
import { startOwners } from "../../scripts/owners.ts";
import { checkBrowser } from "../../scripts/desk-browser.ts";
import { ownerField } from "../../scripts/owner-field.ts";
import type { Member } from "../../scripts/owner-choices.ts";

// Three origins, three separate Chrome profiles. Only copy committed
// envelopes between the two private directories for a given owner.
async function select(page: Page, member: Member, target: Page) {
  const binding = "mirror" + member;
  await page.exposeFunction(binding, async (key: string, text: string) => {
    assert.equal(JSON.parse(text)[1], member);
    await target.evaluate(async ({ id, key, text }) => {
      const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle(id, { create: true });
      const dest = await folder.getFileHandle(key, { create: true });
      if ((await dest.getFile()).size) throw new Error("Duplicate delivery");
      const writable = await dest.createWritable();
      await writable.write(text);
      await writable.close();
    }, { id: member, key, text });
  });
  await page.evaluate(({ id, binding }) => {
    const picker = async () => {
      const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle(id, { create: true });
      // Mirror only files that the application commits through its
      // picker handle. Incoming writes use an independent native handle.
      const get = dir.getFileHandle.bind(dir);
      dir.getFileHandle = async (key, options) => {
        const file = await get(key, options);
        if (options?.create) {
          const create = file.createWritable.bind(file);
          file.createWritable = async () => {
            const stream = await create();
            const close = stream.close.bind(stream);
            stream.close = async () => {
              await close();
              const mirror = Reflect.get(window, binding);
              await mirror(key, await (await file.getFile()).text());
            };
            return stream;
          };
        }
        return file;
      };
      return dir;
    };
    Object.defineProperty(window, "showDirectoryPicker", { configurable: true, value: picker });
  }, { id: member, binding });
  await page.click("#folder" + member);
}

const installed = process.env.EGEN_TEST_INSTALLED_DEVICES === "1";
for (const trial of ["forward", "reverse", "deny", "withdraw", "meter"] as const) {
  if (installed && trial === "meter") continue;
  test("Owner devices / " + trial, { skip: process.platform !== "darwin", timeout: 65_000 }, async t => {
    const started = performance.now();
    let reads = 0, delayed: ((id: string) => void) | undefined;
    const row = (scope: string) => "private-" + scope + ",zcode/GLM-5.3-Flash,zcode,GLM-5.3-Flash,false,200,0.00123\n";
    const usage = deskUsage(async () => {
      reads++;
      return "response_id,requested_model,provider,served_model,swapped,status,cost_usd\n"
        + row("draft") + row("clean").repeat(reads - 1);
    });
    const launches: string[] = [], errors: string[] = [], calls: string[] = [];
    const aborted = new Set<Member>();
    const host = await startOwners(0, async (scope, signal) => {
      launches.push(scope);
      return checkBrowser(scope, signal);
    }, undefined, "local");
    t.after(host.close);
    const browser = await chromium.launch(process.env.EGEN_CHROME_PATH
      ? { executablePath: process.env.EGEN_CHROME_PATH } : { channel: "chrome" });
    t.after(() => browser.close());
    const open = async (url: string) => {
      const page = await browser.newPage({ locale: "en-US", viewport: { width: 390, height: 844 } });
      page.setDefaultTimeout(16_000);
      page.on("pageerror", e => errors.push(e.name));
      page.on("request", r => {
        if (new URL(r.url()).origin !== url) errors.push("external request");
        if (r.method() === "POST" && r.postDataJSON()[0] === "choose") calls.push(url);
      });
      await page.goto(url);
      return page;
    };
    const requester = await open(host.url);
    const owners = new Map<Member, Page>();
    for (const name of ["Mira", "Jules"] as const) {
      const metered = trial === "meter" && name === "Jules";
      const app = installed ? await (await import("./fixtures/installed-device.ts")).installedDevice(name)
        : await startOwners(0, undefined, undefined, "local", {
          name, mode: metered ? "zcode" : "rehearsal", usage: metered ? usage : undefined,
          confirm: async () => { if (!metered) errors.push("confirmation"); return metered; },
          async choose(runtime, input, signal, count) {
            assert.equal(runtime, name === "Mira" ? "openclaw" : "hermes");
            count();
            if (metered) {
              const receive = usage.begin();
              if (input.scope === "draft") receive("private-draft");
              else delayed = receive;
            }
            if (trial === "withdraw" || (metered && input.scope === "clean")) {
              signal.addEventListener("abort", () => aborted.add(name), { once: true });
              await sleep(10_000, undefined, { signal });
            }
            return { choice: "offer", turn: input.turn };
          },
        });
      t.after(app.close);
      const page = await open(app.url);
      assert.ok(await page.isHidden("#deviceTrack"));
      owners.set(name, page);
      assert.equal(await page.innerText("#title"), name);
      assert.equal(await page.locator(".link-art .avatar:visible").count(), 1);
      assert.match(await page.innerText("#deviceLabel"), metered ? /paid ZCode/ : /scripted rehearsal/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.click(trial === "reverse" ? "#jump" + name : "#" + name);
      assert.equal(reads, 0);
      await select(page, name, requester);
      await page.locator("#folderKey").waitFor({ state: "attached" });
      await select(requester, name, page);
      await requester.locator("#unlink" + name).waitFor();
      assert.match(await requester.innerText("#mode" + name), metered ? /paid ZCode/ : /scripted rehearsal/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    try {
      const first = owners.get(trial === "reverse" ? "Jules" : "Mira")!;
      const second = owners.get(trial === "reverse" ? "Mira" : "Jules")!;
      await requester.click("#start");
      await first.click("#join");
      await requester.getByText(/joined. Waiting/).waitFor();
      assert.equal(calls.length, 0);
      const choosing = first.waitForRequest(r => r.method() === "POST" && r.postDataJSON()[0] === "choose");
      const peerChoosing = second.waitForRequest(r => r.method() === "POST" && r.postDataJSON()[0] === "choose");
      await second.click("#join");
      await Promise.all([choosing, peerChoosing]);
      assert.ok(await requester.isHidden("#deviceTrack"));
      assert.ok(await first.isHidden("#deviceMeter"));
      if (trial === "meter") {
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
        const check = async (price: string) => {
          const done = second.waitForResponse(r => r.request().method() === "POST" && r.request().postDataJSON()[0] === "usage");
          await second.click("#checkUsage");
          assert.doesNotMatch(await (await done).text(), /private-|Bearer/);
          await second.locator("#checkUsage:enabled").waitFor();
          assert.equal(await second.innerText("#localPrice"), price);
          assert.ok(await second.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        };
        await check("Price unknown");
        assert.match(await second.innerText("#matchedUsage"), /2 requests · 1 matched/);
        delayed!("private-clean");
        await check("Estimated USD 0.00246");
        await second.click("#language");
        await check("费用未知");
        assert.match(await second.innerText("#matchedUsage"), /2 次请求 · 1 条匹配/);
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
        assert.ok(await second.isHidden("#deviceMeter"));
        assert.ok(await second.isVisible('#step-draft[data-status="offer"]'));
        assert.ok(await second.isVisible('#step-clean[data-status="offer"]'));
        assert.deepEqual(launches, []);
        assert.equal(await first.locator("#allow").count(), 0);
        if (trial === "deny") {
          await second.click("#deny");
          await second.locator("#verified").waitFor();
          await first.locator("#deviceStopped").waitFor();
        } else {
          await second.click("#allow");
          await second.locator("#allow").waitFor({ state: "detached" });
          await second.click("#allow");
          await requester.click("#accept");
          await first.locator("#acceptedOutcome").waitFor();
          await second.locator("#acceptedOutcome").waitFor();
        }
      }
      const download = requester.waitForEvent("download");
      await requester.click("#report");
      const report = JSON.parse(readFileSync(await (await download).path(), "utf8"));
      const summary = ownerField([report]).summary;
      const success = trial === "forward" || trial === "reverse";
      assert.equal(report.origin, "scripted");
      assert.equal(report.inference.pricing, trial === "meter" ? "owner-unknown" : "device-fixture");
      assert.doesNotMatch(JSON.stringify(report), /private-|0\.00246|readToken/);
      assert.equal(summary.verified, Number(success));
      assert.equal(summary.missingChecks, success ? 0 : 2);
      assert.equal(summary.usd, trial === "meter" ? null : 0);
      assert.equal(summary.twoClientDeliveries, 0);
      assert.equal(summary.automated, 1);
      assert.deepEqual(launches, success ? ["clean", "workaround"] : []);
      if (trial === "withdraw") assert.ok(report.decisions.cancelled > 0);
      else assert.equal(calls.length, success ? 4 : 3);
      assert.deepEqual(errors, []);
      assert.ok(performance.now() - started < 60_000);
      t.diagnostic(JSON.stringify({ trial, installed, calls: calls.length, elapsedMs: Math.ceil(performance.now() - started),
        verified: summary.verified, missing: summary.missingChecks, launches, usd: summary.usd }));
    } catch (error) {
      const visible = await Promise.all([requester, ...owners.values()].map(p => p.evaluate(() =>
        ["error", "allow", "accept", "gap", "deviceStopped", "verified", "deviceTurns"].filter(id =>
          document.getElementById(id)?.getClientRects().length)).catch(() => [])));
      t.diagnostic(JSON.stringify({ trial, installed, calls: calls.length, launches, errors, visible,
        elapsedMs: Math.ceil(performance.now() - started) }));
      throw error;
    }
  });
}
