import assert from "node:assert/strict";
import type { Page } from "playwright-core";
import type { Member } from "../../../scripts/owner-choices.ts";

// A successful local write can reach the requester twice. Keep the link
// active, submit the same reply manually, then let the folder catch up.
export function savedRetest(reverse: boolean, editing: boolean) {
  const member = reverse ? "Mira" : "Jules";
  let deliver: (() => Promise<void>) | undefined;
  let resume!: () => void;
  const running = new Promise<void>(resolve => { resume = resolve; });
  let replies = 0;
  return {
    running, resume,
    holdAnswer(send: () => Promise<void>) {
      assert.equal(deliver, undefined);
      deliver = send;
    },
    async recover(host: Page, owner: Page) {
      await owner.waitForSelector("#allow");
      if (reverse) for (const page of [owner, host]) await page.click("#language");
      await owner.evaluate(() => {
        const sign = crypto.subtle.sign.bind(crypto.subtle);
        let signatures = 0;
        crypto.subtle.sign = (...args) => {
          document.body.dataset.signatures = String(++signatures);
          return sign(...args);
        };
      });
      host.on("request", r => {
        if (r.method() === "POST" && r.postDataJSON()[0] === "reply") replies++;
      });
      await owner.click("#allow");
      await owner.waitForSelector('#relayNotice[data-transfer="saved"]');
      assert.ok(deliver);
      const start = performance.now();
      await owner.click("#showReply");
      await host.click("#manualCheck");
      assert.ok(await owner.evaluate(async member => {
        const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle(member);
        const file = await (await folder.getFileHandle("egen-workaround-answer.json")).getFile();
        return JSON.parse(await file.text())[4] === document.querySelector<HTMLTextAreaElement>("#output")?.value;
      }, member));
      await host.fill("#reply", await owner.inputValue("#output"));
      for (const page of [owner, host]) {
        assert.match(await page.innerText("#link" + member), /Private folder connected|已连接私密文件夹/);
        assert.match(await page.innerText("#folderStatus"), /Using a code for this reply|本次回复改用手动传码/);
      }
      const deliverCopy = async () => {
        await deliver!();
        await host.evaluate(() => window.dispatchEvent(new Event("focus")));
        await host.waitForTimeout(600);
      };
      if (editing) {
        const request = await host.inputValue("#request");
        const reply = host.locator("#reply");
        await reply.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(2, 6, "backward"));
        const verifyEdit = async () => {
          // Do not log the reply or original request even on failure.
          assert.ok(await host.inputValue("#request") === request);
          assert.ok(await reply.inputValue() === await owner.inputValue("#output"));
          assert.equal(replies, 0);
          assert.ok(await owner.isVisible("#stop"));
          assert.ok(await host.isHidden("#awaitingRoom"));
          assert.deepEqual(await reply.evaluate((el: HTMLTextAreaElement) =>
            [el.selectionStart, el.selectionEnd, el.selectionDirection]), [2, 6, "backward"]);
        };
        await deliverCopy();
        await verifyEdit();
        await host.click("#language");
        await verifyEdit();
      }
      const sent = performance.now();
      await host.click("#submit");
      await host.waitForSelector('#awaitingRoom[data-running="workaround"]', { timeout: 3000 });
      const runningMs = Math.ceil(performance.now() - sent);
      assert.ok(runningMs <= 3000);
      if (!editing) await deliverCopy();
      assert.ok(await owner.isVisible("#stop"));
      assert.equal(await owner.locator("#allow,#deny").count(), 0);
      assert.ok(await host.isHidden("#accept"));
      const decision = host.locator("#main .decision");
      assert.equal(await decision.locator("[data-step=challenge]").getAttribute("data-member"), member);
      assert.match(await decision.innerText(), /run\/42/);
      assert.doesNotMatch(await decision.innerText(), /run\/43/);
      assert.equal(replies, 1);
      resume();
      await host.waitForSelector("#accept");
      for (const step of ["clean", "challenge", "workaround"]) {
        const row = decision.locator("[data-step=" + step + "]");
        assert.equal(await row.getAttribute("data-member"), member);
        assert.match(await row.innerText(), step === "workaround" ? /run\/43/ : /run\/42/);
      }
      for (const page of [owner, host]) assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      return { manualMs: Math.ceil(sent - start), runningMs };
    },
    async confirm(owner: Page) {
      assert.equal(await owner.getAttribute("body", "data-signatures"), "1");
      assert.equal(replies, 1);
    },
  };
}

// Pause after the real Chrome stream has written the envelope but before
// close commits it. Only counters leave the signer in the diagnostics.
export async function holdApproval(page: Page, member: Member, fail = false, scope: "clean" | "workaround" = "clean") {
  const deadline = await page.evaluate(async ({ member, fail, scope }) => {
    const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle(member);
    const file = await (await folder.getFileHandle("egen-" + scope + ".json")).getFile();
    const request = JSON.parse(await file.text())[4];
    const sign = crypto.subtle.sign.bind(crypto.subtle);
    let signatures = 0;
    crypto.subtle.sign = (...args) => {
      document.body.dataset.signatures = String(++signatures);
      return sign(...args);
    };
    const proto = FileSystemFileHandle.prototype;
    const create = proto.createWritable;
    proto.createWritable = async function(options) {
      if (this.name === "egen-stop.json") throw new DOMException("Offline", "NotAllowedError");
      const stream = await create.call(this, options);
      if (this.name !== "egen-" + scope + "-answer.json") return stream;
      const write = stream.write.bind(stream), abort = stream.abort.bind(stream);
      stream.write = async data => {
        await write(data);
        const signed = JSON.parse(String(data))[4];
        document.addEventListener("compareReply", () => {
          const reply = document.querySelector<HTMLTextAreaElement>("#output");
          document.body.dataset.same = String(reply?.value === signed);
        });
        document.body.dataset.held = "yes";
        if (fail) throw new DOMException("Offline", "NotAllowedError");
        await new Promise<void>(resolve => document.addEventListener("resumeWrite", () => resolve(), { once: true }));
      };
      stream.abort = async reason => {
        await abort(reason);
        document.body.dataset.aborted = "yes";
      };
      return stream;
    };
    return JSON.parse(request)[5] as number;
  }, { member, fail, scope });
  await page.click("#allow");
  await page.locator("body[data-held=yes]").waitFor();
  assert.equal(await page.getAttribute("body", "data-signatures"), "1");
  if (!fail) {
    assert.match(await page.innerText("#relayNotice"), /Writing/);
    assert.equal(await page.innerText(member === "Mira" ? "#leftFaceState" : "#rightFaceState"), "Sending reply");
  }
  return deadline;
}

export async function resumeWrite(page: Page, member: Member, withdrawal: boolean) {
  if (!withdrawal) {
    assert.equal(await page.innerText(member === "Mira" ? "#leftFaceState" : "#rightFaceState"), "Reply ready");
    await page.evaluate(() => document.dispatchEvent(new Event("compareReply")));
    assert.equal(await page.getAttribute("body", "data-same"), "true");
  }
  await page.evaluate(() => document.dispatchEvent(new Event("resumeWrite")));
  await page.locator("body[data-aborted=yes]").waitFor({ timeout: 3000 });
  const bytes = await page.evaluate(async member => {
    const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle(member);
    return (await (await folder.getFileHandle("egen-clean-answer.json")).getFile()).size;
  }, member);
  assert.equal(bytes, 0);
  assert.equal(await page.getAttribute("body", "data-signatures"), withdrawal ? "2" : "1");
}

export async function withdrawManually(page: Page, host: Page, member: Member) {
  const at = performance.now();
  await page.click("#stop");
  await page.locator("#receiptCode").waitFor({ timeout: 3000 });
  const elapsed = Math.ceil(performance.now() - at);
  assert.ok(elapsed < 3000);
  const code = await page.inputValue("#output");
  assert.equal(JSON.parse(code)[1], "stop");
  await host.click("#withdrawLabel");
  await host.fill("#withdrawCode", code);
  await host.click("#withdrawNow");
  await host.getByText("Room stopped", { exact: true }).waitFor();
  await host.click("#unlink" + member);
  await page.fill("#receiptCode", await host.inputValue("#receipt" + member));
  await page.click("#verifyReceipt");
  await page.locator("#verified").waitFor();
  await resumeWrite(page, member, true);
  assert.equal(await page.locator("#output,#allow,#deny").count(), 0);
  return elapsed;
}
