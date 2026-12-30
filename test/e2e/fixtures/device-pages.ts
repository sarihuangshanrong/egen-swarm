import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import type { Page } from "playwright-core";
import type { Member } from "../../../scripts/owner-choices.ts";

// Three origins, three separate Chrome profiles. Only copy committed
// envelopes between the two private directories for a given owner.
type Delivery = {
  directory?: string;
  holdDraftVote?: () => void;
  holdWithdrawal?: (signature: string, deliver: () => Promise<void>) => void;
  stoppedReview?: (raw: string, deliver: (text: string) => Promise<void>) => void;
  stopReceipt?: (proof: string, deliver: () => Promise<void>) => void;
  beforeClean?: (request: string) => Promise<void>;
  outcome?: (receipt: string, deliver: () => Promise<void>) => Promise<void>;
  holdAnswer?: (resume: () => Promise<void>) => void;
};
export async function select(page: Page, member: Member, target: Page, options: Delivery = {}) {
  const { directory = member, beforeClean, holdAnswer } = options;
  const binding = "mirror" + member;
  await page.exposeFunction(binding, async (key: string, text: string) => {
    const envelope = JSON.parse(text);
    assert.equal(envelope[1], member);
    if (envelope[3] === "clean") await beforeClean?.(envelope[4]);
    const copy = () => target.evaluate(async ({ id, key, text }) => {
      const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle(id, { create: true });
      const dest = await folder.getFileHandle(key, { create: true });
      if ((await dest.getFile()).size) throw new Error("Duplicate delivery");
      const writable = await dest.createWritable();
      await writable.write(text);
      await writable.close();
    }, { id: directory, key, text });
    // A committed local file may still be absent at the other end.
    if (options.stoppedReview && envelope[3] === "stopped-review") return options.stoppedReview(envelope[4], raw => {
      envelope[4] = raw;
      text = JSON.stringify(envelope);
      return copy();
    });
    if (options.holdWithdrawal && envelope[3] === "stop") return options.holdWithdrawal(envelope[4], copy);
    if (options.stopReceipt && ["receipt", "denial"].includes(envelope[3])) return options.stopReceipt(envelope[4], copy);
    if (options.holdDraftVote && envelope[3] === "vote-draft") return options.holdDraftVote();
    if (options.outcome && envelope[3] === "outcome") return options.outcome(envelope[4], copy);
    if (holdAnswer && envelope[3] === "workaround-answer") return holdAnswer(copy);
    await copy();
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
  }, { id: directory, binding });
  await page.click("#folder" + member);
}

export async function outcome(page: Page) {
  const download = page.waitForEvent("download");
  await page.click("#report");
  return JSON.parse(readFileSync(await (await download).path(), "utf8"));
}

// The requester commits both receipts to healthy folders. Only the
// peer's copy arrives before the waiting member returns a manual review.
export function delayedOutcome(delayWriter: boolean, reverse: boolean) {
  const writer = reverse ? "Jules" : "Mira";
  const checker = reverse ? "Mira" : "Jules";
  const delayedMember = delayWriter ? writer : checker;
  const other = delayWriter ? checker : writer;
  const receipts = new Map<Member, string>();
  let deliverLate: (() => Promise<void>) | undefined;
  let check = "";
  function delivery(name: Member): Delivery {
    return {
      async beforeClean(raw) { check = raw; },
      async outcome(raw, deliver) {
        receipts.set(name, raw);
        if (name === delayedMember) deliverLate = deliver;
        else await deliver();
      },
    };
  }
  const unfinished = "unfinished-local-receipt";
  async function prepare(owners: Map<Member, Page>) {
    const signer = owners.get(delayedMember)!;
    await signer.click("#receiptHelp");
    await signer.fill("#finalCode", unfinished);
    await signer.locator("#finalCode").evaluate(field => (field as HTMLTextAreaElement).setSelectionRange(3, 7));
    assert.equal(receipts.size, 0);
  }
  async function review(requester: Page, owners: Map<Member, Page>, reviews: () => number) {
    const signer = owners.get(delayedMember)!;
    const peer = owners.get(other)!;
    await peer.click("#confirmOutcome");
    await requester.waitForSelector("#review" + other + ".confirmed");
    assert.ok(deliverLate && check && receipts.size === 2);
    assert.ok(await signer.isHidden("#acceptedOutcome"));
    assert.ok(await signer.isVisible("#folderStatus"));
    assert.ok(await signer.isVisible("#finalCode"));
    for (let i = 0; i < (reverse ? 1 : 2); i++) {
      await signer.click("#language");
      assert.ok(await signer.isVisible("#finalCode"), "Waiting owner lost the open receipt panel");
      assert.ok(await signer.inputValue("#finalCode") === unfinished);
      assert.ok(await signer.locator("#finalCode").evaluate(field => field instanceof HTMLTextAreaElement
        && field.selectionStart === 3 && field.selectionEnd === 7));
      assert.ok(await signer.isHidden("#acceptedOutcome"));
      assert.equal(reviews(), 1);
      for (const page of [peer, requester]) {
        assert.ok(await page.evaluate(value => !Array.from(document.querySelectorAll("textarea,input"))
          .some(field => (field as HTMLTextAreaElement).value.includes(value)), unfinished));
      }
    }
    await signer.click("#receiptHelp");
    await requester.click("#unlink" + delayedMember);
    const code = await requester.inputValue("#outcome" + delayedMember);
    assert.ok(code === receipts.get(delayedMember));
    assert.ok(await requester.isHidden("#outcome" + other));
    if (delayedMember === checker) await signer.click("#showReply");
    const signed = delayedMember === checker ? await signer.inputValue("#output") : undefined;
    const start = performance.now();
    await signer.click("#receiptHelp", { timeout: 3000 });
    await signer.waitForSelector("#finalCode", { timeout: 3000 });
    const openMs = Math.ceil(performance.now() - start);
    assert.ok(openMs <= 3000);
    assert.ok(await signer.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const verify = async (value: string, changeLanguage = false) => {
      await signer.fill("#finalCode", value);
      assert.equal(await signer.locator("#invalidFinal").count(), 0);
      if (!changeLanguage) return signer.locator("#verifyFinal").press("Enter");
      // Request the change in the same task as the click, before the browser
      // can report the result. Use the real verifier for both outcomes.
      const prior = await signer.evaluate(() => {
        const language = document.documentElement.lang;
        document.getElementById("verifyFinal")!.click();
        document.getElementById("language")!.click();
        return language;
      });
      await signer.waitForFunction(old => document.documentElement.lang !== old, prior, { timeout: 3000 });
    };
    for (const invalid of [receipts.get(other)!, code.slice(0, -1), check]) {
      await verify(invalid, delayWriter && invalid === receipts.get(other));
      await signer.waitForSelector("#invalidFinal", { timeout: 3000 });
      const zh = await signer.getAttribute("html", "lang") === "zh";
      assert.match(await signer.innerText("#invalidFinal"), zh ? /回执未通过核验/ : /Receipt not verified/);
      assert.equal(reviews(), 1);
      assert.ok(await signer.isVisible("#folderStatus"));
      assert.ok(await signer.isHidden("#acceptedOutcome") && await signer.isHidden("#allow"));
      assert.ok(!await signer.inputValue("#finalCode"));
      if (signed) assert.ok(await signer.inputValue("#output") === signed);
    }
    const at = performance.now();
    await verify(code, true);
    await signer.waitForSelector("#acceptedOutcome:focus", { timeout: 3000 });
    const verifyMs = Math.ceil(performance.now() - at);
    assert.equal(await signer.locator("#invalidFinal,#finalCode").count(), 0);
    assert.match(await signer.innerText("#acceptedOutcome"), await signer.getAttribute("html", "lang") === "zh"
      ? /已核验主机签名/ : /Host signature verified/);
    assert.ok(verifyMs <= 3000);
    await signer.keyboard.press("Enter");
    assert.ok(await signer.isHidden("#signedReview") && await signer.isHidden("#folderStatus"));
    assert.equal(reviews(), 1);
    await signer.click("#disputeOutcome");
    const verdict = await signer.inputValue("#output");
    await deliverLate();
    await signer.evaluate(() => window.dispatchEvent(new Event("focus")));
    assert.ok(await signer.inputValue("#output") === verdict);
    await requester.fill("#ownerReview", verdict);
    await requester.click("#submitReview");
    await requester.waitForSelector("#review" + delayedMember + ".disputed");
    assert.ok(await requester.isVisible("#review" + other + ".confirmed"));
    assert.equal(reviews(), 2);
    return { delayedMember, openMs, verifyMs };
  }
  return { delayedMember, prepare, delivery, review };
}
