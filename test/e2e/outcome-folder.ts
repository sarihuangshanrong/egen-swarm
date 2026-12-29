import assert from "node:assert/strict";
import { recordRoomCommand } from "./fixtures/check-progress.ts";
import test from "node:test";
import { testBrowser } from "./fixtures/test-browser.ts";
import { checkBrowser } from "../../scripts/desk-browser.ts";
import { startOwners } from "../../scripts/owners.ts";
import { owner } from "../fixtures/owner-field.ts";
import { outcome, select } from "./fixtures/device-pages.ts";

for (const writer of ["Mira", "Jules"] as const) for (const change of ["removed", "replaced"]) {
  test("Uncommitted outcome / " + writer + " / " + change, {
    timeout: 35_000, skip: process.platform !== "darwin",
  }, async t => {
    const actions: string[] = [], launches: string[] = [];
    const app = await startOwners(0, (scope, signal) => {
      launches.push(scope);
      return checkBrowser(scope, signal);
    });
    t.after(app.close);
    const browser = await testBrowser(t);
    const host = await browser.newPage({ locale: "en-US" });
    host.setDefaultTimeout(9000);
    host.on("request", r => { if (r.method() === "POST") recordRoomCommand(actions, r.postDataJSON()); });
    await host.goto(app.url);
    async function connect(member: "Mira" | "Jules") {
      const page = await browser.newPage({ locale: "en-US" });
      page.setDefaultTimeout(9000);
      await page.goto(app.url + "/sign");
      await page.click("#" + member);
      await select(page, member, host);
      await page.waitForSelector("#unlink" + member);
      await select(host, member, page);
      await host.waitForSelector("#unlink" + member);
      return page;
    }
    const peer = writer === "Mira" ? "Jules" : "Mira";
    const first = await connect(writer), second = await connect(peer);
    await host.click("#start");
    await first.click("#join");
    await host.getByText(/joined. Waiting/).waitFor();
    await second.click("#join");
    await second.click("#allow");
    await second.getByText("Offline launch after online setup", { exact: false }).waitFor();
    await second.click("#allow");
    await host.waitForSelector("#accept");
    await host.evaluate(member => {
      const proto = FileSystemFileHandle.prototype;
      const original = proto.createWritable;
      proto.createWritable = async function(options) {
        const stream = await original.call(this, options);
        if (this.name !== "egen-outcome.json") return stream;
        const write = stream.write.bind(stream);
        stream.write = async data => {
          await write(data);
          if (JSON.parse(String(data))[1] !== member) return;
          document.body.dataset.held = "yes";
          await new Promise<void>(done => document.addEventListener("resume", () => done(), { once: true }));
        };
        return stream;
      };
    }, writer);
    const accepted = host.waitForResponse(r => r.request().postDataJSON()?.[0] === "accept");
    await host.click("#accept");
    const original = (await (await accepted).json()).outcomes.find((o: { name: string }) => o.name === writer).code;
    await host.waitForSelector("body[data-held=yes]");
    const start = performance.now();
    await second.click("#disputeOutcome");
    await host.waitForSelector("#review" + peer + ".disputed");
    const peerMs = Math.ceil(performance.now() - start);
    await host.evaluate(async ({ writer, replacement }) => {
      const directory = await (await navigator.storage.getDirectory()).getDirectoryHandle(writer);
      if (!replacement) await directory.removeEntry("egen-owner.json");
      else {
        const file = await directory.getFileHandle("egen-owner.json");
        const stream = await file.createWritable();
        await stream.write(JSON.stringify(["egen.owner.v1", writer, replacement]));
        await stream.close();
      }
      document.dispatchEvent(new Event("resume"));
    }, { writer, replacement: change === "replaced" ? owner(writer).pin : "" });
    const resume = performance.now();
    const manual = host.locator("#outcome" + writer);
    await host.waitForFunction(async member => {
      const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle(member);
      return !!document.querySelector("#outcome" + member)
        || (await (await folder.getFileHandle("egen-outcome.json")).getFile()).size > 0;
    }, writer);
    const returnMs = Math.ceil(performance.now() - resume);
    const directoryBytes = async (page: typeof host) => page.evaluate(async member => {
      const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle(member);
      try { return (await (await folder.getFileHandle("egen-outcome.json")).getFile()).size; }
      catch (e) {
        if (e instanceof DOMException && e.name === "NotFoundError") return 0;
        throw e;
      }
    }, writer);
    const report = await outcome(host);
    const bytes = await directoryBytes(host), copied = await directoryBytes(first);
    t.diagnostic(JSON.stringify({ writer, change, bytes, copied, peerMs, returnMs,
      verified: report.verifiedDeliveries, missing: report.checks.missing, elapsedMs: report.elapsedMs,
      disputed: report.reviews.disputed, usd: report.inference.usd, launches }));
    assert.equal(bytes, 0);
    assert.equal(copied, 0);
    assert.ok(await manual.inputValue() === original);
    assert.ok(await host.isVisible("#review" + peer + ".disputed"));
    assert.ok(peerMs <= 9000 && returnMs <= 9000);
    assert.equal(report.verifiedDeliveries, 1);
    assert.equal(report.reviews.disputed, 1);
    assert.equal(report.checks.missing, 0);
    assert.equal(report.inference.usd, 0);
    assert.deepEqual(actions, ["start", "reply", "reply", "reply", "reply", "accept", "review", "report"]);
    assert.deepEqual(launches, ["clean", "workaround"]);
  });
}
