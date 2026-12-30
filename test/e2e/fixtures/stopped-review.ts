import assert from "node:assert/strict";
import { outcome } from "./device-pages.ts";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
    async compare(browser: Pick<Browser, "newPage">, host: Page, pages: Map<Member, Page>, writer: Member, checker: Member,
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
      assert.deepEqual(Object.keys(history).sort(), ["checkClaim", "checks", "contributors", "draft", "phase"]);
      assert.deepEqual(history.checkClaim, { scope: "workaround", member: checker === "Mira" ? 0 : 1 });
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

// Let the challenger wait. Only a separate public invitation can bring
// the writer back for this retest. Compare every surface in the same room.
export async function compareClaim(browser: Pick<Browser, "newPage">, host: Page, pages: Map<Member, Page>,
  writer: Member, checker: Member, scenario: "unclaimed" | "claimed" | "claimed-reverse" | "interrupted",
  dispatched: Promise<void>) {
  const owner = pages.get(writer)!;
  const reverse = scenario === "claimed-reverse", launched = scenario === "interrupted";
  const open = scenario === "unclaimed";
  await host.click("#clarify");
  if (open) await host.locator('[data-unclaimed="workaround"]').waitFor();
  else {
    await owner.locator("#allow").waitFor();
    const claim = host.locator('[data-step="claim"]');
    assert.equal(await claim.getAttribute("data-member"), writer);
    assert.match(await claim.innerText(), /Waiting for a signed reply.*has not started/);
    if (reverse) {
      // Only the requester clock advances. The claim remains public.
      await host.clock.setFixedTime(new Date(Date.now() + 121_000));
      await host.locator("#deadline").getByText("Check expired").waitFor({ timeout: 3000 });
      assert.match(await claim.innerText(), /approval window closed/);
      assert.doesNotMatch(await claim.innerText(), /Waiting for a signed reply|Awaiting owner approval/);
    }
    if (launched) {
      await owner.click("#allow");
      await dispatched;
    }
  }
  return compareStoppedCheck(browser, host, pages, writer, checker, reverse,
    open ? "open" : launched ? "writer" : "claimed", reverse ? writer : checker);
}

export async function compareExpiredCheck(browser: Pick<Browser, "newPage">, host: Page, owner: Page, checker: Member,
  reverse: boolean, realTime: boolean, cleared: () => Promise<void>) {
  assert.ok(await owner.isVisible("#stop"));
  if (realTime) assert.equal(await owner.locator("#output,#showReply").count(), 0);
  for (const zh of [reverse, !reverse, reverse]) {
    if ((await host.getAttribute("html", "lang") === "zh") !== zh) await host.click("#language");
    await cleared();
    assert.ok(await host.isVisible("#withdrawLabel"));
    assert.ok(await host.isHidden("#withdrawalSummary"));
    assert.match(await host.innerText("#main"), zh ? /丢弃旧码/ : /Discard the old code/);
    assert.doesNotMatch(await host.innerText("#main"), /Waiting for a signed reply|等待签名回复|正在申请检查|is asking to run/);
    for (const step of ["clean", "challenge", "claim"]) {
      assert.equal(await host.locator('#main [data-step="' + step + '"]').getAttribute("data-member"), checker);
    }
    assert.ok(await host.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  const report = await outcome(host);
  assert.equal(report.exercise.expiredCheck, realTime ? "workaround" : null);
  assert.equal(report.withdrawals, 0);
  assert.equal(report.checks.clean.observed, "run/42");
  assert.equal(report.checks.workaround.started, 0);
  assert.equal(report.checks.missing, 1);
  assert.equal(report.verifiedDeliveries, 0);
  const folder = mkdtempSync(join(tmpdir(), "egen-expired-"));
  const reader = await browser.newPage({ viewport: { width: reverse ? 320 : 1280, height: 840 } });
  try {
    const download = host.waitForEvent("download");
    await host.click("#playback");
    const path = join(folder, "review.html");
    await (await download).saveAs(path);
    await reader.context().setOffline(true);
    await reader.goto(pathToFileURL(path).href);
    const work = reader.locator(".savedWork");
    const text = await work.innerText({ timeout: 5000 });
    assert.match(text, /run\/42/);
    assert.doesNotMatch(text, /run\/43|v2|An owner withdrew|所有者撤回了授权/);
    assert.match(text, realTime ? /Discard the old code|丢弃旧码/ : /waiting for a signed reply|等待签名回复/);
    if (realTime) assert.match(text, /Retest approval expired.*still open|复测授权已过期.*仍开放/);
    // A virtual clock changes the host view alone. An actual expiry reaches the export.
    assert.equal(/Check delivery before asking again|再次请求前请先核对回复是否送达/.test(text), !realTime);
    assert.ok(await reader.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (realTime && process.env.EGEN_SAVE_STOPPED_REVIEW === "1") return readFileSync(path);
  } finally {
    await reader.close();
    rmSync(folder, { recursive: true, force: true });
  }
}

export async function compareStoppedCheck(browser: Pick<Browser, "newPage">, host: Page, pages: Map<Member, Page>,
  writer: Member, checker: Member, reverse: boolean, state: "open" | "claimed" | "writer" | "checker" | "first" | "approval", withdrawing: Member,
  afterSave?: () => Promise<void>, expiredReview?: Buffer) {
  const owner = pages.get(writer)!, peer = pages.get(checker)!;
  const open = state === "open", launched = state === "writer" || state === "checker";
  const start = performance.now();
  const [signer, other] = withdrawing === writer ? [owner, peer] : [peer, owner];
  await signer.click("#stop");
  await signer.locator("#verified").waitFor({ timeout: 5000 });
  await other.locator("#deviceStopped").waitFor({ timeout: 5000 });
  for (const page of pages.values()) await page.locator("#stoppedReview .resolution").waitFor({ timeout: 5000 });
  const reviewMs = Math.ceil(performance.now() - start);
  assert.ok(reviewMs < 5000);
  if (reverse) for (const page of [host, owner, peer]) {
    if (await page.getAttribute("html", "lang") !== "zh") await page.click("#language");
  }
  const folder = mkdtempSync(join(tmpdir(), "egen-claim-"));
  const saved = await browser.newPage({ viewport: { width: reverse ? 320 : 1280, height: 840 } });
  try {
    const download = host.waitForEvent("download");
    await host.click("#playback");
    const path = join(folder, "review.html");
    await (await download).saveAs(path);
    await saved.context().setOffline(true);
    await saved.goto(pathToFileURL(path).href);
    await afterSave?.();
    const expected = await saved.locator(".savedWork .decision").textContent({ timeout: 5000 });
    const first = state === "first";
    if (first) assert.doesNotMatch(expected!, /run\/42/);
    else assert.match(expected!, /run\/42/);
    assert.doesNotMatch(expected!, /run\/43|v2|Awaiting owner approval|等待所有者批准|Waiting for a signed reply|等待签名回复/);
    for (const page of [host, owner, peer, saved]) {
      const view = page.locator((page === host ? "#main" : page === saved ? ".savedWork" : "#stoppedReview") + " .decision");
      assert.equal(await view.textContent(), expected);
      assert.equal(await view.locator('[data-step="draft"]').getAttribute("data-member"), writer);
      assert.equal(await view.locator('[data-step="clean"]').getAttribute("data-member"), checker);
      if (first) assert.equal(await view.locator('[data-step="challenge"]').count(), 0);
      else assert.equal(await view.locator('[data-step="challenge"]').getAttribute("data-member"), checker);
      assert.equal(await view.locator('[data-step="claim"]').count(), Number(!first && !open && !launched));
      assert.equal(await view.locator("[data-unclaimed]").count(), Number(open));
      assert.equal(await view.locator('[data-step="workaround"]').count(), Number(launched));
      if (first) {
        assert.equal(await view.locator(".resolution > b").innerText(),
          reverse ? "首次启动结果未确认" : "First launch result unknown");
      } else if (open) assert.match(expected!, /No one claimed the retest/);
      else if (launched) {
        assert.equal(await view.locator(".resolution > b").innerText(),
          reverse ? "设置后复测结果未确认" : "Retest result unknown");
        const step = view.locator('[data-step="workaround"]');
        assert.equal(await step.getAttribute("data-member"), state === "writer" ? writer : checker);
        assert.match(await step.innerText(), reverse ? /发起设置后复测.*尚未确认结果/s : /Started the retest.*No confirmed result/s);
      } else {
        assert.equal(await view.locator('[data-step="claim"]').getAttribute("data-member"), state === "approval" ? checker : writer);
        assert.match(expected!, reverse ? /认领复测.*没有启动/s : /Claimed the retest.*before this check started/s);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    if ((state === "checker" || first || state === "approval") && process.env.EGEN_TEST_INSTALLED_DEVICES === "1"
      && process.env.EGEN_SAVE_STOPPED_REVIEW === "1") {
      mkdirSync(".local", { recursive: true });
      const directory = mkdtempSync(".local/stopped-review-");
      if (expiredReview) {
        const prior = join(directory, writer + "-expired.html");
        writeFileSync(prior, expiredReview, { mode: 0o600, flag: "wx" });
        console.log("Saved local rehearsal", prior);
      }
      const suffix = expiredReview ? "withdrawn" : first ? "first-result" : state === "approval" ? "second-reply" : "draft";
      const file = join(directory, writer + "-" + suffix + ".html");
      writeFileSync(file, readFileSync(path), { mode: 0o600, flag: "wx" });
      console.log("Saved local rehearsal", file);
    }
  } finally {
    await saved.close();
    rmSync(folder, { recursive: true, force: true });
  }
  return reviewMs;
}
