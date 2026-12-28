import assert from "node:assert/strict";
import type { Page } from "playwright-core";
import type { Member } from "../../../scripts/owner-choices.ts";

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
