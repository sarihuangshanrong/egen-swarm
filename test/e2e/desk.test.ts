import assert from "node:assert/strict";
import test from "node:test";
import { launchChrome } from "../../scripts/chrome.ts";
import { testBrowser } from "./fixtures/test-browser.ts";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { startDesk } from "../../scripts/desk.ts";

for (const width of [1280, 390]) {
  test("Local desk / " + width + "px / " + (width === 390 ? "Chinese sample" : "two MCP processes"),
    { timeout: 30_000 }, async t => {
      const desk = await startDesk(0, true);
      const browser = await launchChrome();
      const clients: Client[] = [];
      t.after(async () => {
        await Promise.allSettled(clients.map(c => c.close()));
        desk.close();
        await browser.close();
      });
      const page = await browser.newPage({ viewport: { width, height: 844 }, locale: width === 390 ? "zh-CN" : "en-US" });
      page.setDefaultTimeout(6000);
      const errors: string[] = [];
      page.on("request", req => { if (new URL(req.url()).origin !== desk.url) errors.push("offsite"); });
      page.on("pageerror", err => errors.push(err.message));
      await page.goto(desk.url);
      await page.locator("#discover .beacon").first().waitFor();
      assert.equal(await page.innerText("#count"), "0");
      for (const size of [320, 581, 781, 820, 901, width]) {
        await page.setViewportSize({ width: size, height: 844 });
        assert.ok(await page.locator("#shortcuts button").evaluateAll(buttons =>
          buttons.every(b => b.scrollWidth <= b.clientWidth + 1)), "Client shortcuts at " + size);
      }
      const mutations: string[] = [];
      page.on("request", req => {
        if (req.url() === desk.url + "/desk" && req.postDataJSON().action !== "state") mutations.push(req.postDataJSON().action);
      });
      for (const id of ["openclaw", "hermes", "codex", "json"]) {
        const selector = ["codex", "json"].includes(id) ? "#shortcuts" : "#discover";
        const entry = page.locator(selector + ' [data-client="' + id + '"]');
        await entry.press("Enter");
        assert.equal(await page.inputValue("#client"), id);
        assert.equal(await page.inputValue("#access"), "read");
        await page.keyboard.press("Escape");
        assert.ok(await entry.evaluate(el => document.activeElement === el));
      }
      await page.click("#pairSetup");
      await page.locator("#joinPanel").waitFor();
      await page.keyboard.press("Escape");
      assert.deepEqual(mutations, []);
      await page.click("#engine");
      await page.locator("#jev").filter({ hasText: "Jev" }).waitFor();
      await page.keyboard.press("Escape");
      assert.equal(await page.locator(".orbit").count(), 0);
      await page.click("#connect");
      await page.locator("#model strong").waitFor();
      assert.doesNotMatch(await page.innerText("#model"), /Qwen3|GLM/);
      assert.ok(await page.isDisabled("#native"));
      const fill = (name: string) => page.fill("#name", name);
      await fill("unsafe/name");
      assert.ok(await page.isDisabled("#copy"));
      await fill("Mira");
      for (const [format, marker] of [["codex", "[mcp_servers.egen-mira]"], ["hermes", "mcp_servers:"],
        ["openclaw", '"servers"'], ["json", '"mcpServers"']] as const) {
        await page.selectOption("#client", format);
        assert.ok((await page.innerText("#code")).includes(marker));
      }
      await page.keyboard.press("Escape");
      const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
      assert.ok(await fits());
      if (width === 390) {
        assert.match(await page.innerText("h1"), /智能体/);
        await page.click("#example");
        await page.locator(".slot.held").waitFor();
        assert.equal(await page.innerText(".holder"), "Pip");
        const before = mutations.slice();
        await page.locator(".holder").press("Enter");
        assert.ok(await page.isVisible('.orbit[aria-pressed=true]:focus'));
        assert.deepEqual(mutations, before);
        assert.ok(await fits());
        assert.match(await page.innerText("#focus"), /Pip/);
        assert.deepEqual(await page.locator("#recent strong").allTextContents(), ["Pip"]);
        await page.click("#unfollow");
        assert.ok((await page.innerText("#recent")).includes("Ada"));
        await page.click("#recent .actor");
        assert.ok(await page.isVisible("#focus"));
        await page.click("#motion");
        assert.ok(await page.locator("#motion.still").isVisible());
        await page.click("#expand");
        assert.ok(await page.locator("body.wide").isVisible());
        await page.click("#expand");
        await page.click("#more");
        assert.match(await page.innerText("#events"), /Pip/);
        await page.keyboard.press("Escape");
        await page.click(".remove");
        await page.locator(".held").waitFor({ state: "detached" });
        await page.click("#language");
        await page.getByRole("heading", { name: "Agent constellation" }).waitFor();
        await page.click("#connect");
        await page.getByRole("heading", { name: "Connect your agents" }).waitFor();
        assert.ok(await fits());
      } else {
        const connect = async (name: string, mode: "read" | "volunteer") => {
          await page.click("#connect");
          await fill(name);
          const config = JSON.parse(await page.innerText("#code")).mcpServers["egen-" + name.toLowerCase()];
          assert.deepEqual(Object.keys(config), ["command", "args"]);
          await page.keyboard.press("Escape");
          const client = new Client({ name: "egen-test", version: "1" });
          clients.push(client);
          await client.connect(new StdioClientTransport({ ...config, env: {} }));
          assert.deepEqual((await client.listTools()).tools.map(x => x.name).sort(),
            ["egen_claim", "egen_read", "egen_release", "egen_status"]);
          const call = async (tool: string, args = {}, refused = false) => {
            const result = await client.callTool({ name: "egen_" + tool, arguments: args });
            assert.equal(!!result.isError, refused);
            const data = (result.content as { text: string }[])[0]!.text;
            assert.doesNotMatch(data, /ticket|signature|authorization|api_key|privateKey/i);
            return JSON.parse(data);
          };
          const row = page.locator(".peer").filter({ hasText: name });
          const code = (await row.locator(".pair").innerText()).replaceAll(" ", "");
          assert.equal((await call("status")).code, code);
          assert.equal((await call("read", {}, true)).type, "pending");
          await row.locator(mode === "read" ? ".primary" : ".secondary").click();
          await row.locator(".state." + mode).waitFor();
          assert.equal((await call("status")).mode, mode);
          assert.equal((await call("read")).type, "view");
          return { call, row, client };
        };
        const a = await connect("Mira", "volunteer");
        const b = await connect("Jules", "read");
        const claim = { scope: "clean", generation: 0 };
        assert.equal((await b.call("claim", claim, true)).type, "refused");
        assert.equal((await a.call("claim", claim)).event.actor, "Mira");
        assert.equal((await a.call("claim", claim, true)).type, "refused");
        assert.equal((await b.call("read")).view.work.clean.holder, "Mira");
        await page.locator(".holder").waitFor();
        const mira = page.locator(".orbit").filter({ hasText: "Mira" });
        const before = mutations.slice();
        await page.click(".holder");
        assert.ok(await mira.evaluate(el => el === document.activeElement));
        assert.equal(await mira.getAttribute("aria-pressed"), "true");
        assert.deepEqual(mutations, before);
        assert.equal((await b.call("read")).view.work.clean.holder, "Mira");
        assert.equal(await page.innerText("#focus p:first-of-type"), "MCP · Volunteer");
        assert.equal(await mira.locator("small").innerText(), "Task claimed");
        assert.equal(await page.locator(".orbit").filter({ hasText: "Jules" }).locator("small").innerText(), "Read only");
        assert.deepEqual(await page.locator("#recent strong").allTextContents(), ["Mira"]);
        await b.row.locator(".agent").click();
        assert.match(await page.innerText("#feedTitle"), /Jules/);
        assert.doesNotMatch(await page.innerText("#recent"), /Mira|claim/i);
        await mira.click();
        await a.row.locator(".remove").click();
        await page.locator("#focus").waitFor({ state: "hidden" });
        await a.row.waitFor({ state: "detached" });
        assert.ok((await page.innerText("#recent")).includes("Ada"));
        assert.equal((await a.call("read", {}, true)).type, "disconnected");
        assert.equal((await b.call("read")).view.work.clean.phase, "open");
        const c = await connect("Mira", "volunteer");
        assert.ok(await page.isHidden("#focus"));
        assert.equal(await page.locator(".holder").count(), 0);
        await c.row.locator(".agent").click();
        assert.match(await page.innerText("#feedTitle"), /Mira-2/);
        assert.equal(await page.locator("#recent strong").count(), 0);
        assert.equal((await c.call("claim", claim, true)).type, "refused");
        assert.equal((await c.call("claim", { ...claim, generation: 1 })).event.actor, "Mira-2");
        assert.equal((await c.call("release", { ...claim, generation: 2 })).type, "recorded");
        await c.client.close();
        await c.row.waitFor({ state: "detached" });
        assert.equal(await page.innerText("#count"), "1");
      }
      assert.deepEqual(errors, []);
    });
}

test("Local desk installs one confirmed MCP entry, pairs once, and removes it without reading a personal profile",
  { timeout: 30_000 }, async t => {
    const { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const { parse } = await import("smol-toml");
    const home = mkdtempSync(join(tmpdir(), "egen-setup-"));
    const path = join(home, ".codex/config.toml");
    const original = '# untouched\n[mcp_servers.sample]\ncommand = "existing"\n';
    mkdirSync(join(home, ".codex"));
    writeFileSync(path, original);
    const prompts: string[] = [];
    const desk = await startDesk(0, false, { home, confirm: async message => { prompts.push(message); return true; } });
    const clients: Client[] = [];
    const browser = await launchChrome();
    t.after(async () => {
      await Promise.allSettled(clients.map(c => c.close()));
      desk.close();
      await browser.close();
      rmSync(home, { recursive: true, force: true });
    });
    const page = await browser.newPage({ locale: "zh-CN", viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(6000);
    await page.goto(desk.url);
    await page.click("#connect");
    await page.locator("#install").waitFor();
    assert.equal(await page.inputValue("#client"), "codex");
    assert.equal(await page.inputValue("#access"), "read");
    assert.equal(await page.evaluate(async () => (await fetch("/desk", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "install", client: "codex", mode: "read", name: "Mira", command: "unrelated" }),
    })).status), 400);
    assert.equal(prompts.length, 0);
    await page.click("#install");
    await page.locator(".change").waitFor();
    assert.match(prompts[0]!, /只读/);
    assert.doesNotMatch(await page.innerText("body"), /EGEN_FIRST_PAIR|untouched|[a-f0-9]{64}/);
    const table = parse(readFileSync(path, "utf8")).mcp_servers as Record<string, { command: string; args: string[]; env: Record<string, string> }>;
    const connect = async () => {
      const c = new Client({ name: "auto-test", version: "1" });
      clients.push(c);
      await c.connect(new StdioClientTransport(table["egen-mira"]!));
      return c;
    };
    await page.keyboard.press("Escape");
    const first = await connect();
    await page.locator(".state.read").waitFor();
    assert.equal(!!(await first.callTool({ name: "egen_read", arguments: {} })).isError, false);
    assert.ok((await first.callTool({ name: "egen_claim", arguments: { scope: "clean", generation: 0 } })).isError);
    const second = await connect();
    await page.locator(".state.pending").waitFor();
    assert.ok((await second.callTool({ name: "egen_read", arguments: {} })).isError);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await page.click("#connect");
    await page.click(".change .remove");
    await page.locator(".change").waitFor({ state: "detached" });
    await page.locator(".state.read").waitFor({ state: "detached" });
    assert.equal(readFileSync(path, "utf8"), original);
    assert.ok((await first.callTool({ name: "egen_read", arguments: {} })).isError);
    assert.equal(prompts.length, 2);
  });

test("Desk keeps listening after a browser closes and shows the next request on mobile",
  { timeout: 25_000 }, async t => {
    let resume!: () => void;
    const afterClose = new Promise<void>(resolve => { resume = resolve; });
    const desk = await startDesk(0, false, undefined, { native: {
      async choose(runtime, { turn, scope }, _signal, count) {
        count();
        if (scope === "workaround") await afterClose;
        return { turn, choice: runtime === "openclaw" ? "offer" : "wait" };
      },
    } });
    t.after(() => { resume(); desk.close(); });
    const browser = await testBrowser(t, 10_000);
    const context = await browser.newContext({ locale: "zh-CN", viewport: { width: 390, height: 844 } });
    context.setDefaultTimeout(5000);
    const page = await context.newPage();
    await page.goto(desk.url);
    await page.click("#connect");
    await page.click("#native");
    await page.locator(".holder").filter({ hasText: "OpenClaw" }).waitFor();
    assert.equal(await page.isVisible("#paid"), false);
    const requested = page.waitForResponse(res => res.url() === desk.url + "/desk"
      && res.request().postDataJSON()?.action === "ask");
    await page.getByRole("button", { name: "发出请求" }).click();
    assert.equal((await requested).status(), 200);
    await page.close();
    assert.equal(context.pages().length, 0);
    resume();
    const second = await context.newPage();
    await second.goto(desk.url);
    await second.click("#log");
    await second.locator("#responses li").nth(3).waitFor({ timeout: 5000 });
    assert.equal(await second.locator(".holder").count(), 2);
    assert.ok(await second.isDisabled("#native"));
    assert.ok(await second.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  });

test("MCP started before the desk pairs once, receives event IDs, and stops on removal",
  { timeout: 20_000 }, async t => {
    const { fileURLToPath } = await import("node:url");
    const { setTimeout: sleep } = await import("node:timers/promises");
    const initial = await startDesk(0, false);
    const port = new URL(initial.url).port;
    initial.close();
    const client = new Client({ name: "early", version: "1" });
    t.after(() => client.close());
    await client.connect(new StdioClientTransport({ command: process.execPath,
      args: [fileURLToPath(new URL("../../adapters/mcp/stdio.ts", import.meta.url)), "Robin", port], env: {} }));
    const status = async () => {
      const result = await client.callTool({ name: "egen_status", arguments: {} });
      return JSON.parse((result.content as { text: string }[])[0]!.text);
    };
    async function until(key: string, value: string) {
      for (let i = 0; i < 70; i++) {
        if ((await status())[key] === value) return;
        await sleep(75);
      }
      assert.equal((await status())[key], value);
    }
    await until("type", "disconnected");
    const desk = await startDesk(+port, false);
    t.after(() => desk.close());
    const post = async (action: string, id?: string) => {
      const headers = { origin: desk.url, "sec-fetch-site": "same-origin", "content-type": "application/json" };
      const result = await fetch(desk.url + "/desk", { method: "POST", headers,
        body: JSON.stringify({ action, id, mode: "read" }) });
      assert.equal(result.status, 200);
      return result.json();
    };
    await until("type", "pending");
    const [peer] = (await post("state")).peers;
    assert.equal((await status()).code, peer.code);
    await post("approve", peer.id);
    await until("latestEvent", "e1");
    await post("example");
    await until("latestEvent", "e2");
    await post("remove", peer.id);
    await until("type", "disconnected");
    await sleep(750);
    assert.deepEqual((await post("state")).peers.map((p: { name: string }) => p.name), ["Pip"]);
  });

test("Desk checks a real empty and configured browser cache before requester review",
  { timeout: 60_000 }, async t => {
    const { checkBrowser } = await import("../../scripts/desk-browser.ts");
    let resume!: () => void;
    const desk = await startDesk(0, false, undefined, {
      native: { async choose(_, input, _signal, count) { count(); return { turn: input.turn, choice: "offer" }; } },
      async check(scope, signal) {
        await new Promise<void>(resolve => { resume = resolve; });
        return checkBrowser(scope, signal);
      },
    });
    const browser = await launchChrome();
    t.after(async () => { desk.close(); resume?.(); await browser.close(); });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: "zh-CN" });
    page.setDefaultTimeout(15_000);
    await page.goto(desk.url);
    await page.click("#connect");
    await page.click("#native");
    for (const ref of ["run/42", "run/43"]) {
      if (ref === "run/43") await page.getByRole("button", { name: "发出请求" }).click();
      await page.click(".review");
      await page.locator(".allow").waitFor();
      assert.match(await page.innerText("#checks"), /两分钟内有效。检查启动后最多等待 30 秒/);
      assert.equal(await page.locator("#draft .accept").count(), 0);
      const approval = await page.innerText("#checks .check .row strong");
      const [task, member] = approval.split(" · ");
      assert.ok(task && member);
      await page.click(".allow");
      const checking = page.locator("#work .slot").filter({ hasText: "检查中" });
      await checking.waitFor();
      assert.equal(await checking.locator("span").innerText(), member + " · " + task);
      assert.match(await page.innerText("#checks"), /正在等 Chrome 返回结果。.*30 秒/);
      assert.deepEqual(await page.locator(".verified code").allTextContents(), ref === "run/42" ? [] : ["run/42"]);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      resume();
      const receipt = page.locator(".verified").filter({ hasText: ref });
      await receipt.locator("code").waitFor();
      assert.ok((await receipt.locator("span").innerText()).startsWith(member + " · "));
    }
    await page.locator(".accept").waitFor();
    assert.match(await page.innerText("#draft"), /After the initial online setup/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.click(".accept");
    await page.locator("#draft").filter({ hasText: "已在本机验收" }).waitFor();
    await page.reload();
    await page.locator("#draft").filter({ hasText: "未发布" }).waitFor();
    assert.equal(await page.locator("#draft .accept").count(), 0);
  });

test("Agent connections show the route, pending owner confirmation and each remaining member",
  { timeout: 30_000 }, async t => {
    const { mkdtempSync, rmSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const { zcodeModel } = await import("../../src/magpie.ts");
    const browser = await testBrowser(t);
    for (const width of [1280, 390]) {
      const start = performance.now();
      const home = mkdtempSync(join(tmpdir(), "egen-pair-"));
      let cancel!: (ok: boolean) => void;
      let choice = new Promise<boolean>(resolve => { cancel = resolve; });
      const prompts: string[] = [];
      let classifications = 0;
      const decisions: string[] = [];
      const desk = await startDesk(0, true, { home, confirm: async message => { prompts.push(message); return choice; } }, {
        native: {
          remoteModel: zcodeModel,
          async jev() { classifications++; return "wait"; },
          async choose(runtime, input, _signal, count) {
            decisions.push(runtime);
            count();
            return { turn: input.turn, choice: "wait" };
          },
        },
      });
      t.after(() => { cancel(false); desk.close(); rmSync(home, { recursive: true, force: true }); });
      const context = await browser.newContext({ locale: width === 390 ? "zh-CN" : "en-US", viewport: { width, height: 844 } });
      context.setDefaultTimeout(6000);
      const page = await context.newPage();
      await page.goto(desk.url);
      await page.click("#connect");
      await page.locator("#paid").waitFor();
      assert.ok((await page.innerText("#model")).includes(zcodeModel));
      assert.match(await page.innerText("#model"), /charges|费用/);
      assert.equal(await page.locator("#nativePair .joined").count(), 0);
      const fits = () => page.locator("#joinPanel").evaluate(el => el.scrollWidth <= el.clientWidth
        && document.documentElement.scrollWidth <= window.innerWidth);
      assert.ok(await fits());
      await page.check("#gate");
      await page.click("#native");
      await page.locator("#joining").filter({ hasText: /macOS/ }).waitFor();
      assert.ok(await page.isDisabled("#native") && await page.isDisabled("#gate"));
      assert.equal(await page.locator(".orbit").count(), 0);
      cancel(false);
      await page.locator("#joining").filter({ hasText: /Cancelled|已取消/ }).waitFor();
      assert.ok(!await page.isChecked("#gate"));
      assert.equal(await page.locator(".orbit").count(), 0);
      assert.equal(decisions.length, 0);
      await page.click("#native");
      await page.locator(".orbit").nth(1).waitFor();
      const first = page.locator(".orbit").first();
      await first.press("Enter");
      assert.ok(await first.evaluate(el => el === document.activeElement));
      await page.keyboard.press("Escape");
      assert.ok(await first.evaluate(el => el === document.activeElement));
      await first.press("Enter");
      if (width === 1280) {
        await page.setViewportSize({ width: 820, height: 700 });
        await page.locator("#rail #focus").waitFor();
        await page.locator("#focus .budget .used").first().waitFor();
        assert.equal(await page.locator("#focus .budget .used").count(), 1);
        assert.ok(await page.locator("#focus").evaluate(card => {
          const left = card.getBoundingClientRect().left;
          return [...document.querySelectorAll(".orbit,.caption")].every(el => el.getBoundingClientRect().right <= left);
        }));
        await page.setViewportSize({ width, height: 844 });
      }
      await page.locator("#focus button").press("Enter");
      assert.ok(await first.evaluate(el => el === document.activeElement));
      if (width === 390) {
        await first.click();
        for (const target of ["Hermes", "OpenClaw"]) {
          if (target === "OpenClaw") await page.click("#expand");
          await page.locator(".orbit").filter({ hasText: target }).click();
          await page.locator("#focus").filter({ hasText: target }).waitFor();
          assert.ok(await page.locator("#focus").evaluate(card => {
            const top = card.getBoundingClientRect().top;
            return [...document.querySelectorAll(".orbit,.caption")].every(el => el.getBoundingClientRect().bottom <= top);
          }));
        }
        await page.click("#expand");
        await page.keyboard.press("Escape");
      }
      await page.click("#connect");
      assert.equal(await page.locator("#nativePair .joined").count(), 2);
      assert.ok(await page.isDisabled("#native"));
      assert.ok(await fits());
      await page.keyboard.press("Escape");
      await page.locator(".peer").filter({ hasText: "OpenClaw" }).locator(".remove").click();
      await page.locator(".orbit").nth(1).waitFor({ state: "detached" });
      assert.equal(await page.locator(".agent:focus strong").textContent(), "Hermes");
      await page.click("#connect");
      assert.deepEqual(await page.locator("#nativePair .joined b").allTextContents(), ["Hermes"]);
      assert.ok(await page.isEnabled("#native"));
      assert.ok(await fits());
      assert.equal(prompts.length, 1);
      assert.equal(classifications, 0);
      assert.deepEqual(decisions.sort(), ["hermes", "openclaw"]);

      // Stable replacement starts only the missing client.
      await page.click("#native");
      await page.locator(".orbit").nth(1).waitFor();
      await page.locator(".peer").filter({ hasText: "OpenClaw" }).locator(".remove").click();
      await page.locator(".orbit").nth(1).waitFor({ state: "detached" });
      assert.deepEqual(decisions.sort(), ["hermes", "openclaw", "openclaw"]);
      const other = await context.newPage();
      await other.goto(desk.url);
      await other.locator(".orbit").waitFor();
      choice = new Promise<boolean>(resolve => { cancel = resolve; });
      await page.click("#connect");
      await page.check("#gate");
      await page.click("#native");
      await page.locator("#joining").filter({ hasText: /macOS/ }).waitFor();
      await other.locator(".remove").click();
      await other.locator(".orbit").waitFor({ state: "detached" });
      assert.match(prompts[1]!, /4 in total|合计最多 4 次/);
      cancel(true);
      await page.locator("#joining").filter({ hasText: /members changed|成员已变化/ }).waitFor();
      await page.locator("#nativePair .joined").waitFor({ state: "detached" });
      assert.equal(await page.locator(".orbit").count(), 0);
      assert.ok(await other.isVisible("#pairSetup:focus"));
      assert.equal(await page.isChecked("#gate"), false);
      assert.equal(decisions.length, 3);
      assert.equal(classifications, 0);
      t.diagnostic(JSON.stringify({ width, prompts: prompts.length, classifications, decisions,
        elapsedMs: Math.ceil(performance.now() - start) }));
      await context.close();
    }
  });

test("Desk distinguishes an unread ledger, no matches and an unavailable export", { timeout: 30_000 }, async t => {
  const { deskUsage } = await import("../../scripts/desk-usage.ts");
  const { zcodeModel } = await import("../../src/magpie.ts");
  const header = "response_id,requested_model,provider,served_model,swapped,status,cost_usd\n";
  const charge = "local-only," + zcodeModel + ",zcode,GLM-5.3-Flash,false,200,0.00123\n";
  let reads = 0, calls = 0;
  const usage = deskUsage(async () => {
    reads++;
    if (reads === 3) throw new Error("private-account");
    return reads === 1 ? header : header + charge;
  });
  usage.begin()("local-only");
  const desk = await startDesk(0, false, undefined, {
    native: { usage, remoteModel: zcodeModel, async choose() { calls++; } },
  });
  t.after(() => desk.close());
  const browser = await testBrowser(t);
  const page = await browser.newPage({ locale: "en-US" });
  page.setDefaultTimeout(5000);
  await page.goto(desk.url);
  await page.click("#engine");
  await page.locator("#meter").waitFor();
  assert.match(await page.innerText("#estimate"), /Not checked/);
  assert.equal(reads, 0);
  const check = async (expected: string) => {
    await page.click("#usage");
    await page.locator("#estimate").filter({ hasText: expected }).waitFor();
  };
  await check("0/1 matched");
  await check("USD 0.00123");
  await check("Usage unavailable");
  await page.reload();
  await page.click("#engine");
  await page.locator("#meter").waitFor();
  const message = await page.innerText("#estimate");
  assert.match(message, /Usage unavailable/);
  assert.doesNotMatch(message, /matched|USD|private-account|local-only/);
  await check("USD 0.00123");
  assert.equal(reads, 4);
  assert.equal(calls, 0);
});

for (const width of [1280, 320]) {
  test("Follow an agent in the isolated public replay / " + width, { timeout: 30_000 }, async t => {
    const begin = performance.now();
    let calls = 0;
    const desk = await startDesk(0, true, undefined, { native: { async choose() { calls++; } } });
    t.after(() => desk.close());
    const browser = await testBrowser(t);
    const phone = width === 320;
    const page = await browser.newPage({ viewport: { width, height: phone ? 680 : 844 },
      reducedMotion: phone ? "reduce" : "no-preference", locale: phone ? "zh-CN" : "en-US" });
    page.setDefaultTimeout(5000);
    const errors: string[] = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("request", r => {
      if (new URL(r.url()).origin !== desk.url) errors.push("offsite");
      if (r.method() === "POST" && r.postDataJSON().action !== "state") errors.push("mutation");
    });
    await page.goto(desk.url);
    const opened = page.waitForEvent("popup");
    await page.locator("#recordedRoom").press("Enter");
    const recording = await opened;
    await recording.waitForSelector("#story .decision", { timeout: 5000 });
    assert.match(await recording.innerText("h1"), phone ? /离线/ : /offline/);
    assert.equal(await recording.evaluate(() => window.opener === null), true);
    await recording.close();
    await page.locator("#watch").press("Enter");
    const stage = page.locator("#theater");
    const step = page.locator("#storyStep");
    const fits = async () => assert.ok(await stage.evaluate(d => d.scrollWidth <= d.clientWidth
      && d.getBoundingClientRect().right <= innerWidth && document.documentElement.scrollWidth <= innerWidth));
    await fits();
    assert.match(await stage.innerText(), /LOCAL SIMULATION|本机模拟/);
    assert.equal(await page.locator("#cast button").count(), 5);
    assert.equal(await page.innerText("#speaker"), "Ada");
    if (!phone) {
      await page.waitForFunction(() => document.getElementById("speaker")?.textContent === "Kai");
      await page.click("#playStory");
    } else assert.equal(await page.getAttribute("#playStory", "aria-label"), "播放回放");
    await step.press("Home");
    for (let i = 0; i < 6; i++) await step.press("ArrowRight");
    assert.equal(await page.innerText("#cast .speaking"), "Mira");
    assert.match(await page.innerText("#verdict"), /Challenged|初稿被质疑/);
    const quote = page.locator("#priorAction");
    const link = page.locator("#exchange");
    assert.ok(await link.isVisible());
    assert.match(await quote.textContent() ?? "", /Kai.*v1/);
    await fits();
    const inspect = (name: string) => page.locator("#cast button").filter({ hasText: name }).press("Enter");
    await inspect("Kai");
    assert.match(await page.innerText("#line"), /^v1/);
    assert.ok(await quote.isHidden() && await link.isHidden());
    await inspect("Ren");
    assert.ok(await quote.isHidden() && await link.isHidden());
    assert.match(await page.innerText("#line"), /No public action|暂无公开动作/);
    assert.equal(await page.locator("#cast .speaking").count(), 0);
    await step.press("End");
    assert.match(await page.innerText("#verdict"), /Accepted|已接受/);
    await page.click("#backBeat");
    assert.match(await page.innerText("#line"), /^v2/);
    assert.match(await quote.textContent() ?? "", /Mira.*(connection|联网)/);
    assert.ok(await link.isVisible());
    await inspect("Mira");
    assert.match(await quote.textContent() ?? "", /Kai.*v1/);
    assert.doesNotMatch(await quote.textContent() ?? "", /v2/);
    await step.press("Home");
    for (let i = 0; i < 3; i++) await page.click("#nextBeat");
    assert.doesNotMatch(await stage.innerText(), /v2|Challenged|初稿被质疑/);
    await inspect("Jules");
    assert.match(await page.innerText("#line"), /No public action|暂无公开动作/);
    await step.press("End");
    await page.click("#alternate");
    assert.equal(await page.innerText("#elapsed"), "1 / 9");
    assert.ok(await quote.isHidden() && await link.isHidden());
    for (let i = 0; i < 3; i++) await step.press("ArrowRight");
    assert.match(await quote.textContent() ?? "", /Kai.*@Mira/);
    assert.ok(await link.isVisible());
    await fits();
    await step.press("End");
    assert.ok(await quote.isHidden() && await link.isHidden());
    assert.equal(await page.innerText("#speaker"), "Sol");
    assert.match(await page.innerText("#verdict"), /Unresolved|回执待核实/);
    assert.doesNotMatch(await stage.innerText(), /Accepted|已接受|v2/);
    await fits();
    await page.keyboard.press("Escape");
    assert.ok(await page.isVisible("#watch:focus"));
    await page.click("#missing");
    assert.equal(await page.innerText("#elapsed"), "1 / 9");
    await page.click("#exitStory");
    await page.click("#challenge");
    assert.equal(await page.innerText("#elapsed"), "7 / 12");
    assert.match(await page.getAttribute("#playStory", "aria-label") ?? "", /Play|播放/);
    await quote.press("Enter");
    assert.equal(await page.innerText("#elapsed"), "4 / 12");
    assert.equal(await page.innerText("#cast .speaking"), "Kai");
    assert.ok(await step.evaluate(s => s === document.activeElement));
    assert.ok(await quote.isHidden() && await link.isHidden());
    assert.doesNotMatch(await stage.innerText(), /v2|Challenged|初稿被质疑/);
    await page.click("#theater .close");
    assert.equal(await page.innerText("#count"), "0");
    assert.deepEqual(await page.locator("#recent strong").allTextContents(), ["Ada"]);
    await page.click("#connect");
    assert.ok(await page.isVisible("#joinPanel"));
    assert.equal(calls, 0);
    assert.deepEqual(errors, []);
    t.diagnostic(JSON.stringify({ width, ms: Math.ceil(performance.now() - begin), calls }));
  });
}

test("The desk distinguishes a Jev timeout, a voluntary wait and a missed decision in both languages",
  { timeout: 45_000 }, async t => {
    const { mkdtempSync, rmSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const browser = await testBrowser(t);
    for (const zh of [false, true]) {
      const home = mkdtempSync(join(tmpdir(), "egen-timeout-"));
      let release!: () => void, ready!: () => void;
      const held = new Promise<void>(resolve => { release = resolve; });
      const started = new Promise<void>(resolve => { ready = resolve; });
      const filter = new AbortController(), turn = new AbortController();
      let filters = 0, decisions = 0;
      const desk = await startDesk(0, true, { home, confirm: async () => true }, {
        native: {
          async jev() {
            if (++filters === 2) ready();
            await held;
            return "wait";
          },
          async choose(runtime, { turn }, _signal, count) {
            decisions++;
            count();
            if (runtime === "openclaw") await held;
            return { turn, choice: runtime === "openclaw" ? "offer" : "wait" };
          },
        },
      });
      const page = await browser.newPage({ locale: zh ? "zh-CN" : "en-US", viewport: { width: zh ? 390 : 1280, height: 844 } });
      page.setDefaultTimeout(7000);
      try {
        await page.goto(desk.url);
        await page.click("#connect");
        await page.check("#gate");
        const timeout = AbortSignal.timeout;
        t.mock.method(AbortSignal, "timeout", (ms: number) =>
          ms === 5000 ? filter.signal : ms === 60_000 ? turn.signal : timeout(ms));
        await page.click("#native");
        await started;
        t.mock.restoreAll();
        filter.abort();
        await page.click("#log");
        const rows = page.locator("#responses li");
        const wait = rows.filter({ hasText: "Hermes" });
        await wait.waitFor();
        assert.match(await wait.innerText(), zh ? /选择等待.*Jev 筛选超时/ : /Wait.*Jev timed out/);
        turn.abort();
        const late = rows.filter({ hasText: "OpenClaw" });
        await late.waitFor();
        assert.match(await late.innerText(), zh ? /决策超时.*Jev 筛选超时/ : /Decision timed out.*Jev timed out/);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        release();
        await page.reload();
        await page.click("#log");
        await late.waitFor();
        assert.equal(await rows.count(), 2);
        assert.equal(await page.locator(".holder").count(), 0);
        assert.equal(filters, 2);
        assert.equal(decisions, 2);
      } finally {
        t.mock.restoreAll();
        release();
        desk.close();
        await page.close();
        rmSync(home, { recursive: true, force: true });
      }
    }
  });

for (const width of [1280, 320]) {
  test("Public retest replay / " + width + "px", { timeout: 30_000 }, async t => {
    let calls = 0;
    const desk = await startDesk(0, true, undefined, { native: { async choose() { calls++; } } });
    t.after(() => desk.close());
    const browser = await testBrowser(t);
    const zh = width === 320;
    const context = await browser.newContext({ viewport: { width, height: 800 },
      locale: zh ? "zh-CN" : "en-US", reducedMotion: zh ? "reduce" : "no-preference" });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors: string[] = [];
    page.context().on("weberror", e => errors.push(e.error().message));
    await page.goto(desk.url);
    const opened = page.waitForEvent("popup");
    await page.locator("#checkClaims").press("Enter");
    const replay = await opened;
    replay.setDefaultTimeout(5000);
    const rooms = replay.locator("[data-claim-room]");
    await rooms.first().waitFor();
    assert.equal(await rooms.count(), 4);
    assert.equal(await replay.evaluate(() => window.opener === null), true);
    assert.match(await replay.innerText("h1"), zh ? /复测停在/ : /retest stop/);
    await page.close();
    replay.on("request", () => errors.push("network request"));
    await replay.context().setOffline(true);
    const moments = replay.locator(".claimMoments button");
    const claim = replay.locator('[data-step="claim"]');
    const status = replay.locator(".claimStatus");
    const fits = () => replay.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert.ok(await fits());
    assert.equal(await replay.locator('[data-unclaimed="workaround"]').count(), 1);
    assert.equal(await claim.count(), 0);
    await rooms.nth(1).press("Enter");
    assert.equal(await claim.getAttribute("data-member"), "Mira");
    assert.match(await status.innerText(), zh ? /无需继续等/ : /no approval to wait/);
    await moments.first().press("Space");
    assert.match(await status.innerText(), zh ? /当时在等.*签名回复/ : /was awaiting a signed reply/);
    assert.ok(await fits());
    await replay.click("#language");
    assert.match(await status.innerText(), zh ? /was awaiting a signed reply/ : /当时在等.*签名回复/);
    assert.equal(await moments.first().getAttribute("aria-pressed"), "true");
    await moments.last().click();
    assert.match(await status.innerText(), zh ? /no approval to wait/ : /无需继续等/);
    await moments.first().click();
    await rooms.nth(2).click();
    assert.equal(await moments.first().isVisible(), false);
    assert.equal(await claim.getAttribute("data-member"), "Jules");
    assert.match(await replay.innerText(".claimProof"), /Mira.*Jules.*run\/42/);
    assert.equal(await replay.locator('[data-step="challenge"]').getAttribute("data-member"), "Mira");
    assert.ok(await fits());
    await rooms.last().click();
    assert.equal(await claim.count(), 0);
    assert.equal(await replay.locator('[data-step="workaround"]').getAttribute("data-member"), "Mira");
    assert.match(await status.innerText(), zh ? /original receipt/ : /原回执/);
    assert.ok(await fits());
    await replay.click("#writing");
    await replay.click("#claims");
    assert.equal(await rooms.first().getAttribute("aria-pressed"), "true");
    await replay.click("#clear");
    assert.equal(await rooms.count(), 0);
    assert.equal(calls, 0);
    assert.deepEqual(errors, []);
  });
}
