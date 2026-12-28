import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright-core";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { startDesk } from "../../scripts/desk.ts";

for (const width of [1280, 390]) {
  test("Local desk / " + width + "px / " + (width === 390 ? "Chinese sample" : "two MCP processes"),
    { timeout: 30_000 }, async t => {
      const desk = await startDesk(0, true);
      const browser = await chromium.launch(process.env.EGEN_CHROME_PATH
        ? { executablePath: process.env.EGEN_CHROME_PATH } : { channel: "chrome" });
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
      await page.locator("#jev").filter({ hasText: "Jev" }).waitFor();
      const fill = (name: string) => page.fill("#name", name);
      await fill("unsafe/name");
      assert.ok(await page.isDisabled("#copy"));
      await fill("Mira");
      for (const [format, marker] of [["codex", "[mcp_servers.egen-mira]"], ["hermes", "mcp_servers:"],
        ["openclaw", '"servers"'], ["json", '"mcpServers"']] as const) {
        await page.selectOption("#client", format);
        assert.ok((await page.innerText("#code")).includes(marker));
      }
      const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
      assert.ok(await fits());
      if (width === 390) {
        assert.match(await page.innerText("h1"), /智能体/);
        await page.click("#example");
        await page.locator(".slot.held").waitFor();
        assert.equal(await page.innerText(".holder"), "Pip");
        await page.click(".remove");
        await page.locator(".held").waitFor({ state: "detached" });
        await page.click("#language");
        await page.getByRole("heading", { name: "Connect your agents" }).waitFor();
        assert.ok(await fits());
      } else {
        const connect = async (name: string, mode: "read" | "volunteer") => {
          await fill(name);
          const config = JSON.parse(await page.innerText("#code")).mcpServers["egen-" + name.toLowerCase()];
          assert.deepEqual(Object.keys(config), ["command", "args"]);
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
        await a.row.locator(".remove").click();
        await a.row.waitFor({ state: "detached" });
        assert.equal((await a.call("read", {}, true)).type, "disconnected");
        assert.equal((await b.call("read")).view.work.clean.phase, "open");
        const c = await connect("Mira", "volunteer");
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
