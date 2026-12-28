import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { launchChrome } from "../../scripts/chrome.ts";
import { inspectInstallation } from "../../scripts/client-installation.ts";
import { zcodeEngine } from "../../scripts/desk-model.ts";
import { deskUsage } from "../../scripts/desk-usage.ts";
import { runtimes } from "../../scripts/owner-choices.ts";
import { startOwners } from "../../scripts/owners.ts";
import { zcodeModel } from "../../src/magpie.ts";
import { outcome, select } from "./fixtures/device-pages.ts";

// Exercise the installed CLI and real decision path against a private
// loopback fixture. No account confirmation, real key or usage reader.
for (const condition of ["discovery", "rejected", "withdraw", "withdraw-discovery"] as const) {
  for (const name of ["Mira", "Jules"] as const) {
    test("Installed failure / " + name + " / " + condition, {
      skip: process.platform !== "darwin", timeout: 65_000,
    }, async t => {
      const start = performance.now();
      const stopping = condition === "withdraw" || condition === "withdraw-discovery";
      const beforePost = condition === "discovery" || condition === "withdraw-discovery";
      let discoveries = 0, posts = 0, reads = 0, launches = 0, closed = false;
      const errors: string[] = [];
      const server = createServer((req, res) => {
        if (req.headers.authorization !== "Bearer local-fixture") errors.push("wrong credential");
        if (req.method === "GET" && req.url === "/v1/models") {
          discoveries++;
          if (condition === "withdraw-discovery") return res.once("close", () => { closed = true; });
          if (condition === "discovery") return res.writeHead(503).end("private-discovery");
          return res.end(JSON.stringify({ data: [{ id: zcodeModel }] }));
        }
        if (req.method !== "POST" || req.url !== "/v1/chat/completions") errors.push("unknown route");
        posts++;
        req.resume();
        if (condition === "withdraw") res.once("close", () => { closed = true; });
        else res.writeHead(503).end("private-provider");
      }).listen(0, "127.0.0.1");
      t.after(() => { server.close(); server.closeAllConnections(); });
      await once(server, "listening");
      const address = server.address();
      assert.ok(address && typeof address !== "string");
      for (const [key, value] of Object.entries({
        MAGPIE_BASE_URL: "http://127.0.0.1:" + address.port + "/v1", MAGPIE_API_KEY: "local-fixture",
      })) {
        const prior = process.env[key];
        process.env[key] = value;
        t.after(() => {
          if (prior === undefined) delete process.env[key];
          else process.env[key] = prior;
        });
      }
      const usage = deskUsage(async () => {
        reads++;
        return "response_id,requested_model,provider,served_model,swapped,status,cost_usd\n";
      });
      const engine = zcodeEngine("opening", usage);
      const host = await startOwners(0, async () => { launches++; throw new Error("Unexpected check"); });
      t.after(host.close);
      const first = await startOwners(0, undefined, undefined, "scripted", {
        name, mode: "zcode", confirm: async () => true, choose: engine.choose, usage,
        installation: () => inspectInstallation(runtimes[name]),
      });
      t.after(first.close);
      const peerName = name === "Mira" ? "Jules" : "Mira";
      const second = await startOwners(0, undefined, undefined, "scripted", {
        name: peerName, mode: "rehearsal", confirm: async () => false,
        async choose(_runtime, question, _signal, count) { count(); return { choice: "wait", turn: question.turn }; },
      });
      t.after(second.close);
      const browser = await launchChrome();
      t.after(() => browser.close());
      const open = async (url: string) => {
        const page = await browser.newPage({ locale: "en-US", viewport: { width: 320, height: 780 } });
        page.setDefaultTimeout(10_000);
        page.on("pageerror", e => errors.push(e.name));
        page.on("request", r => {
          if (new URL(r.url()).origin !== url) errors.push("external request");
        });
        await page.goto(url);
        return page;
      };
      const requester = await open(host.url), local = await open(first.url), peer = await open(second.url);
      for (const [page, member] of [[local, name], [peer, peerName]] as const) {
        await page.click("#" + member);
        await select(page, member, requester);
        await page.locator("#folderKey").waitFor({ state: "attached" });
        await select(requester, member, page);
        await requester.locator("#unlink" + member).waitFor();
      }
      await requester.click("#start");
      await local.click("#join");
      await requester.getByText(/joined. Waiting/).waitFor();
      await peer.click("#join");
      if (stopping) {
        const arrived = () => beforePost ? discoveries : posts;
        for (let i = 0; i < 600 && !arrived(); i++) await delay(50);
        assert.equal(arrived(), 1);
        await local.click("#stop");
        await local.locator("#verified").waitFor();
        await peer.locator("#deviceStopped").waitFor();
      } else await requester.locator("#gap").waitFor({ timeout: 49_000 });
      const report = await outcome(requester);
      const read = local.waitForResponse(r => r.request().method() === "POST" && r.request().postDataJSON()[0] === "usage");
      await local.click("#checkUsage");
      const estimate = await (await read).json();
      await local.locator("#checkUsage:enabled").waitFor();
      const elapsedMs = Math.ceil(performance.now() - start);
      const diagnosis = await local.isVisible("#turnFailure");
      t.diagnostic(JSON.stringify({ name, condition, discoveries, posts, reads, attempts: estimate.attempts,
        closed, elapsedMs, diagnosis, phase: report.phase, decisions: report.decisions, launches,
        missing: report.checks.missing, verified: report.verifiedDeliveries }));
      assert.equal(discoveries, 1);
      assert.equal(posts, beforePost ? 0 : 1);
      assert.equal(launches, 0);
      assert.equal(report.enrolled, 2);
      assert.equal(report.phase, stopping ? "stopped" : "failed");
      assert.equal(report.checks.missing, 2);
      assert.equal(report.verifiedDeliveries, 0);
      assert.equal(report.decisions.turns, 2);
      assert.equal(report.inference.usd, null);
      assert.equal(estimate.usd, null);
      assert.equal(estimate.attempts, posts);
      assert.equal(reads, posts);
      assert.equal(await local.innerText("#localPrice"), "Price unknown");
      assert.ok(await local.isHidden("#clientLoss"));
      assert.ok(diagnosis);
      assert.match(await local.innerText("#turnFailure"), posts ? /may still be billed/ : /no model request/i);
      await local.click("#language");
      assert.match(await local.innerText("#turnFailure"), posts ? /仍可能收费/ : /未发起模型请求/);
      assert.ok(await local.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      for (const page of [requester, peer]) assert.ok(await page.isHidden("#turnFailure"));
      for (const page of [local, requester, peer]) assert.doesNotMatch(await page.innerText("body"), /private-|local-fixture/);
      assert.doesNotMatch(JSON.stringify(report), /private-|local-fixture|turnFailure/);
      const vote = await requester.evaluate(async member => {
        const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle(member);
        try {
          const file = await (await folder.getFileHandle("egen-vote-draft.json")).getFile();
          const envelope = await file.text();
          const reply = JSON.parse(JSON.parse(envelope)[4]);
          return Array.isArray(reply) && reply.length === 4 && reply[0] === member
            && reply[1] === "draft" && reply[2] === "failed" && /^[a-f0-9]{128}$/.test(reply[3])
            && !/private-|local-fixture|turnFailure|modelAttempted|clientUnavailable/.test(envelope)
            ? "failure" : "unexpected";
        } catch (error) {
          if (error instanceof DOMException && error.name === "NotFoundError") return "none";
          throw error;
        }
      }, name);
      assert.equal(vote, stopping ? "none" : "failure");
      if (stopping) {
        assert.ok(closed);
        assert.equal(report.withdrawals, 1);
        assert.equal(await local.getAttribute("#step-draft", "data-status"), "interrupted");
      }
      assert.deepEqual(errors, []);
      assert.ok(elapsedMs < 60_000);
    });
  }
}
