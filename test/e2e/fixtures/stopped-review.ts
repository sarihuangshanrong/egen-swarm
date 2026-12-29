import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, Page } from "playwright-core";
import type { Member } from "../../../scripts/owner-choices.ts";

// Hold both copies after commit. The stop and each private receipt
// must still verify independently, even if no history ever arrives.
export function stoppedReview() {
  const copies = new Map<Member, { raw: string; deliver: (text: string) => Promise<void> }>();
  return {
    hold: (member: Member) => (raw: string, deliver: (text: string) => Promise<void>) => {
      assert.ok(!copies.has(member));
      copies.set(member, { raw, deliver });
    },
    async compare(browser: Browser, host: Page, pages: Map<Member, Page>, writer: Member, checker: Member,
      reverse: boolean, invalid: boolean) {
      const start = performance.now();
      const elapsed = () => Math.ceil(performance.now() - start);
      const wait = () => ({ timeout: Math.max(1, 5000 - elapsed()) });
      for (const page of pages.values()) {
        await page.locator("#stoppedReview").waitFor(wait());
        assert.match(await page.innerText("#stoppedReview"), /Waiting for the collaboration record|正在等待协作记录/);
        assert.equal(await page.locator("#stoppedReview .decision").count(), 0);
      }
      assert.equal(copies.size, 2);
      const a = copies.get(writer)!, b = copies.get(checker)!;
      const [history, proof] = JSON.parse(a.raw);
      assert.deepEqual(history, JSON.parse(b.raw)[0]);
      assert.notEqual(proof, JSON.parse(b.raw)[1]);
      assert.deepEqual(Object.keys(history).sort(), ["checks", "contributors", "draft", "phase"]);
      assert.doesNotMatch(JSON.stringify(history), /[a-f0-9]{64}|MCowBQ|private|withdraw|denial|usage|offer|token|invite/i);
      if (invalid) {
        // A valid record issued to the other owner and a modified history.
        history.contributors.challenge = history.contributors.draft;
        await a.deliver(b.raw);
        await b.deliver(JSON.stringify([history, JSON.parse(b.raw)[1]]));
        for (const page of pages.values()) {
          await page.getByText(/Could not verify the collaboration record/).waitFor(wait());
          assert.equal(await page.locator("#stoppedReview .decision,#stop,#allow").count(), 0);
          assert.ok(await page.isVisible("#deviceStopped,#verified"));
        }
        return { rejected: 2, ms: elapsed() };
      }
      await a.deliver(a.raw);
      await b.deliver(b.raw);
      for (const page of pages.values()) {
        await page.locator("#stoppedReview .resolution").waitFor(wait());
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
      const ms = elapsed();
      assert.ok(ms < 5000);

      const folder = mkdtempSync(join(tmpdir(), "egen-stopped-"));
      const saved = await browser.newPage({ viewport: { width: reverse ? 320 : 1280, height: 840 } });
      try {
        const download = host.waitForEvent("download");
        await host.click("#playback");
        const path = join(folder, "review.html");
        await (await download).saveAs(path);
        await saved.context().setOffline(true);
        await saved.goto(pathToFileURL(path).href);
        if (reverse) await saved.click("#language");
        const ref = saved.locator(".savedWork .decision");
        const expected = await ref.textContent({ timeout: 5000 });
        assert.equal(await ref.locator('[data-step="draft"]').getAttribute("data-member"), writer);
        assert.equal(await ref.locator('[data-step="challenge"]').getAttribute("data-member"), checker);
        assert.match(expected!, reverse ? /run\/42.*质疑初稿.*还没验证设置后能否启动.*未验收/s
          : /run\/42.*Challenged v1.*After setup is still untested.*Not accepted/s);
        assert.doesNotMatch(expected!, /run\/43|v2/);
        for (const page of pages.values()) {
          if (reverse && await page.isVisible("#deviceStopped") && (await page.innerText("#deviceStopped")).includes("notice")) {
            await page.click("#language");
          }
          const view = page.locator("#stoppedReview .decision");
          assert.equal(await view.textContent(), expected);
          for (const step of ["draft", "clean", "challenge"]) {
            const row = '[data-step="' + step + '"]';
            assert.equal(await view.locator(row).getAttribute("data-member"), await ref.locator(row).getAttribute("data-member"));
          }
          assert.equal(await view.locator("button,input,textarea").count(), 0);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        }
        return { matched: 2, ms };
      } finally {
        await saved.close();
        rmSync(folder, { recursive: true, force: true });
      }
    },
  };
}
