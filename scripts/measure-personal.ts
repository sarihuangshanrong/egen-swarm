import assert from "node:assert/strict";
import { startDesk } from "./desk.ts";
import { launchChrome } from "./chrome.ts";
import { deskUsage } from "./desk-usage.ts";
import { travelTurn } from "./personal.ts";

const [, , mode, client] = process.argv;
if (mode !== "--live" || (client !== "hermes" && client !== "openclaw") || process.argv.length !== 4) {
  throw new Error("Select --live hermes or --live openclaw. Each run can incur four ZCode charges.");
}

const usage = deskUsage();
const options = { turn: travelTurn(usage) };
const browser = await launchChrome();
let desk = await startDesk(0, false, undefined, {}, undefined, options);
let correct = 0;
try {
  const home = await browser.newPage({ locale: "zh-CN", viewport: { width: 1280, height: 860 } });
  await home.goto(desk.url + "/#zh");
  const [page] = await Promise.all([home.waitForEvent("popup"), home.click("#personal")]);
  page.setDefaultTimeout(5000);
  const status = (name: string) => page.locator('body[data-status="' + name + '"]').waitFor();
  await status("empty");
  await page.click("#" + client);
  await page.click("#connect");
  await status("ready");
  assert.equal(usage.state().attempts, 0);
  for (const [finish, arrival, train] of [
    ["18:40", "18:50", "18:55"], ["19:00", "19:10", "19:20"],
    ["19:10", "19:20", "19:20"], ["19:11", "19:21", "两班车都赶不上"],
  ] as const) {
    await page.fill("#finish", finish);
    const start = performance.now();
    await page.click("#ask");
    await status("pending");
    await page.locator('body:is([data-status="answered"],[data-status="failed"],[data-status="invalid"],[data-status="timeout"])')
      .waitFor({ timeout: 35_000 });
    const ms = Math.round(performance.now() - start);
    const result = await page.getAttribute("body", "data-status");
    const ok = result === "answered" && ms < 30_000
      && (await page.innerText("#why")).includes(arrival) && (await page.innerText("#answer")).includes(train)
      && (await page.innerText(".ticket")).includes("未改票")
      && (finish !== "19:00" || (await page.innerText("#change")).includes("18:55 → 19:20"));
    console.log({ client, finish, ms, result, ok });
    if (ok) correct++;
    if (finish === "19:00" && ok) {
      await page.click("#decline");
      await status("declined");
      await page.reload();
      await status("declined");
    }
  }
  await page.click("#revoke");
  await status("revoked");
  await page.reload();
  await status("revoked");
  assert.ok(await page.isDisabled("#ask"));
  await home.goto("about:blank");
  desk.close();
  desk = await startDesk(0, false, undefined, {}, undefined, options);
  const reopened = await browser.newPage();
  await reopened.goto(desk.url + "/personal#zh");
  await reopened.locator('body[data-status="empty"]').waitFor({ timeout: 5000 });
  assert.ok(await reopened.isDisabled("#ask"));
  assert.equal(usage.state().attempts, 4);
  assert.equal(correct, 4);
} finally {
  desk.close();
  await browser.close();
  await usage.refresh();
  console.log({ correct, ...usage.state() });
}
