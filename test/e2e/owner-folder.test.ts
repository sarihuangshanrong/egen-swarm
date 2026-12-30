import { holdApproval, resumeWrite, withdrawManually } from "./fixtures/held-approval.ts";
import { folderExchanges, folderInterruptions, pendingActions, pendingInterruption, type PendingStep } from "./fixtures/folder-exchanges.ts";
import { outcome, select } from "./fixtures/device-pages.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { recordRoomCommand } from "./fixtures/check-progress.ts";
import type { Page } from "playwright-core";
import { scriptedBrowser } from "./fixtures/test-browser.ts";
import { startOwners } from "../../scripts/owners.ts";
import { checkBrowser, type BrowserMilestones } from "../../scripts/desk-browser.ts";

test("Private folder transport keeps decisions with the two signers",
  { skip: process.platform !== "darwin", timeout: 90_000 }, async t => {
    const checks: string[] = [], errors: string[] = [], actions: string[] = [];
    const app = await startOwners(0, async (scope, signal) => {
      checks.push(scope);
      return checkBrowser(scope, signal);
    });
    t.after(app.close);
    const browser = await scriptedBrowser(t);
    // Exercise Chrome's file implementation in an isolated test profile.
    // Substitute only the picker. No real user directory is ever opened.
    async function select(page: Page, folder: string, member: string) {
      await page.evaluate(id => {
        Object.defineProperty(window, "showDirectoryPicker", { configurable: true, value: async () =>
          (await navigator.storage.getDirectory()).getDirectoryHandle(id, { create: true }) });
      }, folder);
      await page.click("#folder" + member);
    }
    let interrupted: string | undefined;
    t.after(() => { if (interrupted) t.diagnostic(interrupted); });
    for (const [index, trial] of folderExchanges.entries()) {
      interrupted = folderInterruptions[index];
      const start = performance.now();
      checks.length = actions.length = 0;
      const context = await browser.newContext({ locale: "en-US" });
      context.setDefaultTimeout(9000);
      const host = await context.newPage();
      const a = await context.newPage(), b = await context.newPage();
      for (const page of [host, a, b]) {
        page.on("pageerror", e => errors.push(e.message));
        page.on("request", req => {
          if (new URL(req.url()).origin !== app.url) errors.push("Egress");
          if (req.method() === "POST") {
            if (page !== host) errors.push("Signer posted");
            recordRoomCommand(actions, req.postDataJSON());
          }
        });
        await page.goto(app.url + (page === host ? "/" : "/sign"));
      }
      await b.setViewportSize({ width: 320, height: 780 });
      if (trial === "conflict") {
        await a.evaluate(async () => {
          const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("occupied", { create: true });
          await dir.getFileHandle("unrelated", { create: true });
        });
        await a.click("#Mira");
        await select(a, "occupied", "Mira");
        await a.locator("#error").waitFor();
        assert.equal(await a.locator("#unlinkMira").count(), 0);
      } else await a.click("#Mira");
      await b.click("#Jules");
      for (const [owner, member] of [[a, "Mira"], [b, "Jules"]] as const) {
        const key = await owner.inputValue("#pin");
        await select(owner, member, member);
        await owner.locator("#unlink" + member).waitFor();
        assert.equal(await owner.inputValue("#folderKey"), key);
        if (trial === "conflict" && member === "Mira") {
          await select(host, member, "Jules");
          await host.locator("#error").waitFor();
          assert.equal(await host.inputValue("#b"), "");
        }
        await select(host, member, member);
        await host.locator("#unlink" + member).waitFor();
        assert.equal(await host.inputValue(member === "Mira" ? "#a" : "#b"), key);
      }
      assert.deepEqual(actions, []);
      if (trial === "conflict") {
        await host.evaluate(async () => {
          const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("Mira");
          const stream = await (await dir.getFileHandle("egen-invitation.json", { create: true })).createWritable();
          await stream.write("Existing file");
          await stream.close();
        });
        await a.locator("#code").waitFor();
      }
      await host.click("#start");
      if (trial === "disconnect") {
        await b.locator("#join").waitFor();
        await host.evaluate(async () => {
          const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("Jules");
          await dir.removeEntry("egen-owner.json");
        });
        await host.locator("#inviteJules").waitFor();
        await b.locator("#unlinkJules").waitFor({ state: "detached" });
        assert.deepEqual(actions, ["start"]);
        assert.deepEqual(checks, []);
      } else if (trial === "conflict") {
        await host.locator("#inviteMira").waitFor();
        assert.equal(await host.evaluate(async () => {
          const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("Mira");
          return (await (await dir.getFileHandle("egen-invitation.json")).getFile()).text();
        }), "Existing file");
        await a.fill("#code", await host.inputValue("#inviteMira"));
        await a.click("#inspect");
        await a.click("#join");
        await host.fill("#reply", await a.inputValue("#output"));
        await host.click("#submit");
        await host.locator("#inviteMira").waitFor({ state: "detached" });
        assert.deepEqual(actions, ["start", "reply"]);
      } else {
        const [first, second] = ["reverse", "overlap", "clear", "second-loss"].includes(trial) ? [b, a] as const : [a, b] as const;
        await first.locator("#join").waitFor();
        await second.locator("#join").waitFor();
        assert.deepEqual(actions, ["start"]);
        assert.equal(await host.locator("#inviteMira,#inviteJules,#reply").count(), 0);
        await first.click("#join");
        await host.getByText(/joined. Waiting/).waitFor();
        assert.deepEqual(actions, ["start", "reply"]);
        await second.click("#join");
        await second.locator("#allow").waitFor();
        assert.equal(await first.locator("#allow").count(), 0);
        assert.deepEqual(actions, ["start", "reply", "reply"]);
        assert.deepEqual(checks, []);
        assert.ok(await b.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (trial === "cutover" || trial === "second-loss") {
          const checker = second === b ? "Jules" : "Mira";
          const original = await host.evaluate(async member => {
            const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle(member);
            const file = await (await dir.getFileHandle("egen-clean.json")).getFile();
            await dir.removeEntry("egen-owner.json");
            return JSON.parse(await file.text())[4];
          }, checker);
          await host.locator("#request").waitFor();
          await second.locator("#unlink" + checker).waitFor({ state: "detached" });
          assert.ok(await host.inputValue("#request") === original);
          assert.deepEqual(JSON.parse(original).slice(3, 5), ["clean", 1]);
          assert.deepEqual(checks, []);
          for (const scope of ["clean", "workaround"]) {
            if (scope === "workaround") {
              try {
                await host.waitForFunction(() =>
                  document.querySelector<HTMLTextAreaElement>("#request")?.value.includes("workaround"));
              } catch (cause) {
                t.diagnostic(JSON.stringify({ trial, firstReplySent: actions.length > 3,
                  firstLaunch: checks.length > 0, errorVisible: await host.locator("#error").isVisible(),
                  awaitingRoom: await host.locator("#awaitingRoom").isVisible() }));
                throw cause;
              }
              assert.ok(!await host.inputValue("#reply"));
              assert.deepEqual(checks, ["clean"]);
              await second.fill("#code", await host.inputValue("#request"));
              await second.click("#inspect");
            }
            await second.click("#allow");
            const answer = await second.inputValue("#output");
            const reply = host.locator("#reply");
            await reply.fill(answer);
            if (trial === "second-loss" && scope === "clean") {
              await reply.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(2, 6, "backward"));
              await host.evaluate(async () => {
                const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("Jules");
                await dir.removeEntry("egen-owner.json");
              });
              await host.locator("#unlinkJules").waitFor({ state: "detached" });
              assert.ok(await host.inputValue("#request") === original);
              assert.ok(await reply.inputValue() === answer);
              const selection = await reply.evaluate((el: HTMLTextAreaElement) =>
                [el === document.activeElement, el.selectionStart, el.selectionEnd, el.selectionDirection]);
              assert.deepEqual(selection, [true, 2, 6, "backward"]);
              assert.deepEqual(actions, ["start", "reply", "reply"]);
              assert.deepEqual(checks, []);
            }
            await host.click("#submit");
          }
          await host.locator("#accept").waitFor();
          assert.equal(await host.innerText("#sources"), "run/42 · run/43");
          await host.click("#accept");
          await host.getByText("Draft accepted locally").waitFor();
          // Only the checker disconnected in cutover. Let the connected
          // writer verify the final file before auditing the directory.
          if (trial === "cutover") await first.locator("#acceptedOutcome").waitFor();
          assert.deepEqual(checks, ["clean", "workaround"]);
          assert.deepEqual(actions, ["start", "reply", "reply", "reply", "reply", "accept"]);
        } else if (trial === "overlap" || trial === "clear") {
          // Pause the first receipt between file creation and commit.
          // Release it after another receipt has verified or the room is cleared.
          await host.evaluate(() => {
            const proto = FileSystemFileHandle.prototype;
            const create = proto.createWritable;
            proto.createWritable = async function(options) {
              if (this.name === "egen-receipt.json") {
                proto.createWritable = create;
                document.body.dataset.held = "yes";
                await new Promise<void>(resolve => {
                  document.addEventListener("commitReceipt", () => resolve(), { once: true });
                });
              }
              const stream = await create.call(this, options);
              const abort = stream.abort.bind(stream);
              stream.abort = async reason => {
                await abort(reason);
                document.body.dataset.aborted = "yes";
              };
              return stream;
            };
          });
          await first.click("#stop");
          await host.locator("body[data-held=yes]").waitFor();
          if (trial === "clear") {
            await host.click("#close");
            await host.locator("#start").waitFor();
            await host.evaluate(() => document.dispatchEvent(new Event("commitReceipt")));
            await host.locator("body[data-aborted=yes]").waitFor();
            const bytes = await host.evaluate(async () => {
              const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("Jules");
              return (await (await dir.getFileHandle("egen-receipt.json")).getFile()).size;
            });
            assert.equal(bytes, 0);
            assert.equal(await first.locator("#verified").count(), 0);
            assert.deepEqual(actions, ["start", "reply", "reply", "withdraw", "close"]);
            assert.deepEqual(checks, []);
            assert.deepEqual(errors, []);
            t.diagnostic(JSON.stringify({ trial, checks, actions, bytes, elapsedMs: Math.ceil(performance.now() - start) }));
            await context.close();
            continue;
          }
          await second.click("#stop");
          await second.locator("#verified").waitFor();
          assert.equal(await first.locator("#verified").count(), 0);
          await host.evaluate(() => document.dispatchEvent(new Event("commitReceipt")));
          await first.locator("#verified").waitFor();
          assert.deepEqual(actions, ["start", "reply", "reply", "withdraw", "withdraw"]);
          assert.deepEqual(checks, []);
          assert.equal(await host.locator("#error").isVisible(), false);
        } else if (trial === "withdraw" || trial === "deny") {
          if (trial === "withdraw") {
            await first.click("#stop");
            await first.locator("#verified").waitFor();
            assert.equal(await second.locator("#verified").count(), 0);
          } else {
            const start = performance.now();
            await second.click("#deny");
            await second.locator("#verified").waitFor({ timeout: 9000 });
            t.diagnostic("Private denial verified in " + Math.ceil(performance.now() - start) + " ms");
            assert.match(await second.innerText("#verified"), /empty cache/);
            assert.equal(await first.locator("#verified").count(), 0);
            assert.deepEqual(await host.evaluate(async () => {
              const root = await navigator.storage.getDirectory();
              return Promise.all(["Mira", "Jules"].map(async name => {
                const directory = await root.getDirectoryHandle(name);
                for await (const path of directory.keys()) if (path === "egen-denial.json") return true;
                return false;
              }));
            }), [false, true]);
          }
          await host.getByText("Room stopped", { exact: true }).waitFor();
          assert.deepEqual(checks, []);
          assert.deepEqual(actions, ["start", "reply", "reply", trial === "withdraw" ? "withdraw" : "reply"]);
        } else {
          if (trial === "reverse") {
            await host.evaluate(() => {
              const fetch = window.fetch;
              window.fetch = async (...args) => {
                window.fetch = fetch;
                const response = await fetch(...args);
                await response.arrayBuffer();
                throw new Error("Lost response");
              };
            });
          }
          await second.click("#allow");
          if (trial === "reverse") {
            await host.locator("#recover").waitFor();
            assert.equal(await second.locator("#allow").count(), 0);
            await host.click("#recover");
          }
          await second.getByText("Offline launch after online setup", { exact: false }).waitFor();
          assert.deepEqual(checks, ["clean"]);
          await second.click("#allow");
          await host.locator("#accept").waitFor();
          assert.deepEqual(actions, ["start", "reply", "reply", "reply", ...(trial === "reverse" ? ["state"] : []), "reply"]);
          assert.deepEqual(checks, ["clean", "workaround"]);
          assert.equal(await host.innerText("#sources"), "run/42 · run/43");
          await host.click("#accept");
          await host.getByText("Draft accepted locally").waitFor();
          const sent = performance.now(), before = [...actions];
          await Promise.all([a, b].map(page => page.locator("#acceptedOutcome").waitFor()));
          const latency = Math.ceil(performance.now() - sent);
          assert.ok(latency < 9000);
          assert.deepEqual(actions, before);
          assert.equal(await host.locator("#returnOutcome .waiting").count(), 2);
          assert.equal(await host.locator("#returnOutcome textarea").count(), 0);
          await Promise.all([first.click("#confirmOutcome"), second.click("#disputeOutcome")]);
          await host.locator("#returnOutcome .confirmed").waitFor();
          await host.locator("#returnOutcome .disputed").waitFor();
          assert.deepEqual(actions, [...before, "review", "review"]);
          assert.deepEqual(checks, ["clean", "workaround"]);
          t.diagnostic("Both folder receipts verified in " + latency + " ms");
        }
        assert.equal(await host.locator("#reply,#request").count(), 0);
        assert.doesNotMatch(await host.innerText("#details"), /MCowBQ|[a-f0-9]{64}|egen-owner/);
      }
      const files = await host.evaluate(async () => {
        const root = await navigator.storage.getDirectory();
        const names: Record<string, string[]> = {};
        for (const member of ["Mira", "Jules"]) {
          const folder = await root.getDirectoryHandle(member);
          const found = names[member] = [] as string[];
          for await (const file of folder.keys()) {
            const body = await (await (await folder.getFileHandle(file)).getFile()).text();
            if (body !== "Existing file" && (JSON.parse(body)[1] !== member
              || /PRIVATE KEY|bearer |egen-room|gateway|private.db/i.test(body))) throw new Error("Disclosure");
            found.push(file);
          }
        }
        return names;
      });
      if (trial === "forward" || trial === "reverse") {
        const writer = trial === "forward" ? "Mira" : "Jules";
        assert.equal(files[writer]!.length, 5);
        assert.equal(files[writer === "Mira" ? "Jules" : "Mira"]!.length, 9);
      }
      assert.deepEqual(errors, []);
      await host.click("#close");
      await host.locator("#start").waitFor();
      assert.equal(await host.inputValue("#a"), "");
      assert.equal(await host.inputValue("#b"), "");
      t.diagnostic(JSON.stringify({ trial, checks, actions, elapsedMs: Math.ceil(performance.now() - start) }));
      await context.close();
    }
    interrupted = undefined;
  });

for (const name of ["Mira", "Jules"] as const) {
  for (const action of pendingActions) {
    test("Uncommitted approval / " + name + " / " + action,
      { skip: process.platform !== "darwin", timeout: 35_000 }, async t => {
        const start = performance.now();
        let step: PendingStep | undefined = "setup";
        t.after(() => { if (step) t.diagnostic(pendingInterruption(name, action, step)); });
        const checks: string[] = [], actions: string[] = [], problems: string[] = [];
        const timings: { scope: string; browserMs: BrowserMilestones }[] = [];
        const app = await startOwners(0, async (scope, signal) => {
          checks.push(scope);
          const browserMs: BrowserMilestones = {};
          timings.push({ scope, browserMs });
          return checkBrowser(scope, signal, browserMs);
        });
        // A timeout can leave newPage pending and skip the body's finally block.
        t.after(app.close);
        const browser = await scriptedBrowser(t);
        let actionMs = 0;
        t.after(() => {
          const wallMs = Math.ceil(performance.now() - start);
          t.diagnostic(JSON.stringify({ name, action, wallMs, actionMs, checks, actions, problems, timings }));
          if (!step && wallMs >= 30_000) t.diagnostic(pendingInterruption(name, action, "deadline"));
          assert.ok(wallMs < 30_000);
        });
        const open = async (path: string) => {
          const context = await browser.newContext({ locale: "en-US", viewport: { width: 390, height: 844 } });
          const page = await context.newPage();
          page.setDefaultTimeout(6000);
          page.on("pageerror", e => problems.push(e.name));
          page.on("request", r => {
            if (new URL(r.url()).origin !== app.url) problems.push("Outside origin");
            if (r.method() === "POST") {
              if (path === "/sign") problems.push("Signer POST");
              recordRoomCommand(actions, r.postDataJSON());
            }
          });
          await page.goto(app.url + path);
          return page;
        };
        const host = await open("/");
        const connect = async (member: "Mira" | "Jules") => {
          const page = await open("/sign");
          await page.click("#" + member);
          await select(page, member, host);
          await page.locator("#unlink" + member).waitFor();
          await select(host, member, page);
          await host.locator("#unlink" + member).waitFor();
          return page;
        };
        const first = await connect(name === "Mira" ? "Jules" : "Mira");
        const second = await connect(name);
        await host.click("#start");
        await first.click("#join");
        await host.getByText(/joined. Waiting/).waitFor();
        await second.click("#join");
        await second.locator("#allow").waitFor();
        step = "staging";
        const deadline = await holdApproval(second, name, action === "failure");
        assert.deepEqual(actions, ["start", "reply", "reply"]);
        assert.deepEqual(checks, []);
        step = "recovery";
        if (action === "withdraw") {
          actionMs = await withdrawManually(second, host, name);
          assert.deepEqual(actions, ["start", "reply", "reply", "withdraw"]);
          assert.deepEqual(checks, []);
        } else {
          const at = performance.now();
          if (action === "switch") await second.click("#unlink" + name);
          else if (action === "occupied") {
            // A second handle writes to the same destination after the
            // approval was staged. It does not use the signer's mirror.
            const writer = await second.context().newPage();
            await writer.goto(app.url + "/sign");
            await writer.evaluate(async member => {
              const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle(member);
              const handle = await dir.getFileHandle("egen-clean-answer.json");
              const stream = await handle.createWritable();
              await stream.write("Existing file");
              await stream.close();
            }, name);
            await writer.close();
            await second.evaluate(() => document.dispatchEvent(new Event("resumeWrite")));
            await second.locator("#error, #relayNotice[data-transfer=saved]").filter({ visible: true }).first().waitFor();
            const preserved = await second.evaluate(async member => {
              const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle(member);
              const file = await (await dir.getFileHandle("egen-clean-answer.json")).getFile();
              return await file.text() === "Existing file";
            }, name);
            assert.ok(preserved, "The competing write must survive");
            assert.equal(await second.getAttribute("body", "data-aborted"), "yes");
            assert.ok(await host.isVisible("#unlink" + (name === "Mira" ? "Jules" : "Mira")));
          } else await second.locator("#error").waitFor();
          await second.locator("#output").waitFor({ timeout: 3000 });
          actionMs = Math.ceil(performance.now() - at);
          assert.ok(actionMs < 3000);
          await host.click("#unlink" + name);
          const original = await host.inputValue("#request");
          assert.equal(JSON.parse(original)[5], deadline);
          await second.fill("#code", original);
          await second.click("#inspect");
          assert.equal(await second.locator("#allow,#deny").count(), 0);
          if (action === "occupied") {
            await second.evaluate(() => document.dispatchEvent(new Event("compareReply")));
            assert.equal(await second.getAttribute("body", "data-same"), "true");
          } else await resumeWrite(second, name, false);
          assert.ok(await second.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          assert.deepEqual(checks, []);
          step = "first check";
          await host.fill("#reply", await second.inputValue("#output"));
          assert.ok(Date.now() < deadline);
          await host.click("#submit");
          await host.waitForFunction(() => document.querySelector<HTMLTextAreaElement>("#request")?.value.includes("workaround"));
          assert.deepEqual(checks, ["clean"]);
          step = "retest";
          await second.fill("#code", await host.inputValue("#request"));
          await second.click("#inspect");
          step = "retest approval";
          await second.click("#allow");
          step = "retest submission";
          await host.fill("#reply", await second.inputValue("#output"));
          await host.click("#submit");
          step = "local acceptance";
          await host.click("#accept");
          await host.getByText("Draft accepted locally").waitFor();
          assert.equal(await second.getAttribute("body", "data-signatures"), "2");
          assert.deepEqual(checks, ["clean", "workaround"]);
          assert.ok(timings.every(({ browserMs }) =>
            browserMs.launched !== undefined && browserMs.recovered !== undefined && browserMs.closed !== undefined));
          assert.deepEqual(actions, ["start", "reply", "reply", "reply", "reply", "accept"]);
        }
        step = "report";
        const report = await outcome(host);
        assert.equal(report.origin, "scripted");
        assert.equal(report.verifiedDeliveries, Number(action !== "withdraw"));
        assert.equal(report.checks.missing, action === "withdraw" ? 2 : 0);
        assert.equal(report.withdrawals, Number(action === "withdraw"));
        assert.equal(report.inference.pricing, "rules");
        assert.equal(report.inference.attempts, 0);
        assert.deepEqual(problems, []);
        step = undefined;
      });
  }
}

test("A folder notification only wakes the reader of an outstanding invitation",
  { skip: process.platform !== "darwin", timeout: 20_000 }, async t => {
    const { owner } = await import("../fixtures/owner-field.ts");
    const browser = await scriptedBrowser(t);
    for (const mode of ["missing", "rejected", "notified"] as const) {
      const app = await startOwners(0);
      t.after(app.close);
      const context = await browser.newContext({ locale: "en-US" });
      const actions: string[] = [], errors: string[] = [];
      context.setDefaultTimeout(3000);
      const host = await context.newPage(), signer = await context.newPage();
      context.on("weberror", () => errors.push("page error"));
      context.on("request", request => {
        if (request.method() === "POST") actions.push(request.postDataJSON()[0]);
        if (new URL(request.url()).origin !== app.url) errors.push("offsite");
      });
      await signer.addInitScript(mode => {
        // Hold periodic reads only for the controlled notification.
        if (mode === "notified") {
          const timer = window.setTimeout.bind(window);
          Reflect.set(window, "setTimeout", (fn: TimerHandler, ms?: number, ...args: unknown[]) =>
            ms === 250 || ms === 500 ? 0 : timer(fn, ms, ...args));
        }
        Reflect.set(window, "FileSystemObserver", mode === "missing" ? undefined : class {
          constructor(callback: (changes: unknown[]) => void) {
            Reflect.set(window, "notify", (name: string) => callback([{ type: "modified", relativePathComponents: [name] }]));
          }
          async observe() {
            if (mode === "rejected") throw new DOMException("Unavailable");
          }
          disconnect() { document.body.dataset.disconnected = "yes"; }
        });
      }, mode);
      await host.goto(app.url);
      await signer.goto(app.url + "/sign");
      await signer.click("#Mira");
      const pin = await signer.inputValue("#pin");
      await host.fill("#a", pin);
      await host.fill("#b", owner("Jules").pin);
      await host.click("#start");
      const invite = await host.inputValue("#inviteMira");
      await signer.evaluate(async () => {
        const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("Mira", { create: true });
        const get = dir.getFileHandle.bind(dir);
        let reads = 0;
        dir.getFileHandle = async (key, options) => {
          if (key === "egen-invitation.json") document.body.dataset.reads = String(++reads);
          return get(key, options);
        };
        Reflect.set(window, "showDirectoryPicker", () => dir);
      });
      await signer.click("#folderMira");
      await signer.locator("#unlinkMira").waitFor();
      await signer.evaluate(() => window.dispatchEvent(new Event("focus")));
      await signer.locator("body[data-reads]").waitFor();
      const notify = async (key: string) => signer.evaluate(key => {
        const fire = Reflect.get(window, "notify");
        fire(key);
        fire(key);
        return new Promise<void>(resolve => setTimeout(resolve, 100));
      }, key);
      const file = "egen-invitation.json";
      if (mode === "notified") {
        await notify("unrelated");
        assert.equal(await signer.getAttribute("body", "data-reads"), "1");
        await signer.evaluate(async key => {
          const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle("Mira");
          await folder.getFileHandle(key, { create: true });
        }, file);
        await notify(file);
        assert.equal(await signer.getAttribute("body", "data-reads"), "2");
        assert.equal(await signer.locator("#join").count(), 0);
      }
      await signer.evaluate(async ({ file, invite, pin }) => {
        const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("Mira");
        const stream = await (await dir.getFileHandle(file, { create: true })).createWritable();
        await stream.write(JSON.stringify(["egen.relay.v1", "Mira", pin, "invitation", invite]));
        await stream.close();
      }, { file, invite, pin });
      const start = performance.now();
      if (mode === "notified") await notify(file);
      await signer.locator("#join").waitFor({ timeout: 2000 });
      const elapsed = Math.ceil(performance.now() - start);
      assert.ok(elapsed < 2000);
      if (mode === "notified") {
        await notify(file);
        await signer.click("#unlinkMira");
        await notify(file);
        assert.equal(await signer.getAttribute("body", "data-disconnected"), "yes");
        assert.equal(await signer.getAttribute("body", "data-reads"), "3");
      }
      assert.deepEqual(actions, ["start"]);
      assert.deepEqual(errors, []);
      t.diagnostic(JSON.stringify({ mode, elapsed }));
      await context.close();
    }
  });

test("Stopping a folder operation preserves manual keys and ignores late reads and staged writes",
  { skip: process.platform !== "darwin", timeout: 30_000 }, async t => {
    const { owner } = await import("../fixtures/owner-field.ts");
    const app = await startOwners(0);
    t.after(app.close);
    const browser = await scriptedBrowser(t);
    const posts: string[] = [];
    for (const member of ["Mira", "Jules"] as const) {
      const zh = member === "Jules";
      const context = await browser.newContext({ locale: zh ? "zh-CN" : "en-US", viewport: { width: zh ? 320 : 1280, height: 840 } });
      context.setDefaultTimeout(3000);
      const host = await context.newPage(), signer = await context.newPage();
      const errors: string[] = [];
      context.on("request", req => {
        if (req.method() === "POST") posts.push(req.method());
        if (new URL(req.url()).origin !== app.url) errors.push("External request");
      });
      context.on("weberror", () => errors.push("Page error"));
      await host.goto(app.url);
      await signer.goto(app.url + "/sign");
      await signer.click("#" + member);
      const original = await signer.inputValue("#pin");
      const next = owner(member).pin, manual = owner(member).pin, other = owner(zh ? "Mira" : "Jules").pin;
      const field = zh ? "#b" : "#a", peer = zh ? "#a" : "#b";
      const folder = "#folder" + member, stop = "#cancelFolder" + member, notice = "#folderWait" + member;
      await host.fill(peer, other);
      // Replace only the picker and delay one actual private Chrome storage operation.
      async function pick(page: Page, id: string, hold: "read" | "write" | "recheck" | "none", key?: string) {
        await page.evaluate(async ({ id, hold, key, member }) => {
          const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle(id, { create: true });
          if (key) {
            const stream = await (await dir.getFileHandle("egen-owner.json", { create: true })).createWritable();
            await stream.write(JSON.stringify(["egen.owner.v1", member, key]));
            await stream.close();
          }
          let reads = 0;
          const pause = () => new Promise<void>(resolve => Reflect.set(window, "resumeFolder", resolve));
          const get = dir.getFileHandle.bind(dir);
          dir.getFileHandle = async (path, options) => {
            const handle = await get(path, options);
            if (hold === "write" && options?.create) {
              const create = handle.createWritable.bind(handle);
              handle.createWritable = async () => {
                const stream = await create();
                const write = stream.write.bind(stream);
                stream.write = async data => { await write(data); await pause(); };
                const abort = stream.abort.bind(stream);
                stream.abort = async () => { await abort(); Reflect.set(window, "abortedWrite", true); };
                return stream;
              };
            }
            if (hold === "read" || (hold === "recheck" && ++reads === 2)) {
              const file = handle.getFile.bind(handle);
              handle.getFile = async () => { const saved = await file(); await pause(); return saved; };
            }
            return handle;
          };
          Object.defineProperty(window, "showDirectoryPicker", { configurable: true, value: async () => dir });
        }, { id, hold, key, member });
        await page.click(folder);
      }
      const held = async (page: Page) => {
        await page.waitForFunction(() => !!Reflect.get(window, "resumeFolder"));
        assert.ok(await page.isVisible(stop));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      };
      const release = (page: Page) => page.evaluate(async () => {
        Reflect.get(window, "resumeFolder")();
        Reflect.deleteProperty(window, "resumeFolder");
        await new Promise<void>(resolve => setTimeout(resolve, 0));
      });
      const waits: number[] = [];
      const cancel = async (page: Page, editing = false) => {
        const start = performance.now();
        if (editing) await page.fill(field, manual);
        else await page.locator(stop).press("Enter");
        await page.locator(folder + ":enabled").waitFor();
        assert.match(await page.innerText(notice), /Stopped waiting|已停止等待/);
        waits.push(Math.ceil(performance.now() - start));
      };
      await pick(signer, "delayed", "write");
      await held(signer);
      assert.match(await signer.innerText(notice), /Saving the public key|正在保存公钥/);
      await cancel(signer);
      await pick(signer, "fresh", "none");
      await signer.locator("#folderKey").waitFor({ state: "attached" });
      await release(signer);
      await signer.waitForFunction(() => !!Reflect.get(window, "abortedWrite"));
      assert.equal(await signer.inputValue("#folderKey"), original);
      assert.equal(await signer.evaluate(async () => {
        const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("delayed");
        return (await (await dir.getFileHandle("egen-owner.json")).getFile()).size;
      }), 0);

      await pick(host, "fresh", "read");
      await held(host);
      assert.match(await host.innerText(notice), /Reading the public key|正在读取公钥/);
      await cancel(host, true);
      await release(host);
      assert.equal(await host.inputValue(field), manual);
      assert.ok(await host.isEditable(field));
      await pick(host, "fresh", "read");
      await held(host);
      await cancel(host);
      await pick(host, "replacement", "recheck", next);
      await host.locator("#unlink" + member).waitFor();
      await release(host);
      assert.equal(await host.inputValue(field), next);
      await host.click("#start");
      await held(host);
      assert.match(await host.innerText(notice), /Rechecking the key|重新核对公钥/);
      const before = performance.now();
      await host.locator(stop).press("Enter");
      await host.locator("#start:enabled").waitFor();
      waits.push(Math.ceil(performance.now() - before));
      await release(host);
      assert.ok(await host.isVisible("#unlink" + member));
      assert.equal(await host.inputValue(field), next);
      assert.equal(await host.inputValue(peer), other);
      assert.ok(waits.every(ms => ms < 2000));
      assert.deepEqual(errors, []);
      assert.deepEqual(posts, []);
      t.diagnostic(JSON.stringify({ member, waits, posts: posts.length }));
      await context.close();
    }
  });
