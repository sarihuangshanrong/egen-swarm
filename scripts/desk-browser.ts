import { once } from "node:events";
import { createServer } from "node:http";
import { chromium } from "playwright-core";
import type { Check } from "../src/sandbox.ts";

export type BrowserResult = "empty-offline" | "cached-offline";
export type BrowserCheck = (check: Check, signal: AbortSignal) => Promise<BrowserResult>;

// Only this fixed demo app is tested. Each launch uses an ephemeral origin
// and a fresh browser. A network failure alone is never proof of an empty cache.
export const checkBrowser: BrowserCheck = async (check, signal) => {
  signal.throwIfAborted();
  const server = createServer((req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (req.url === "/") res.writeHead(200, { "content-type": "text/html" }).end("<title>Offline fixture</title>");
    else if (req.url === "/bundle") res.end("demo-v1");
    else res.writeHead(404).end();
  });
  server.listen(0, "127.0.0.1");
  try {
    await once(server, "listening", { signal });
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("No fixture origin");
    const browser = await chromium.launch({
      ...(process.env.EGEN_CHROME_PATH ? { executablePath: process.env.EGEN_CHROME_PATH } : { channel: "chrome" }),
      timeout: 12_000,
      env: { PATH: process.env.PATH, TMPDIR: process.env.TMPDIR, LANG: "en_US.UTF-8" },
    });
    const stop = () => { void browser.close().catch(() => {}); };
    signal.addEventListener("abort", stop, { once: true });
    try {
      signal.throwIfAborted();
      const context = await browser.newContext({ serviceWorkers: "block" });
      const page = await context.newPage();
      page.setDefaultTimeout(6000);
      await page.goto("http://127.0.0.1:" + address.port);
      await page.evaluate(async setup => {
        const cache = await caches.open("app");
        if (await cache.match("/bundle")) throw new Error("Nonempty new profile");
        const response = await fetch("/bundle");
        if (await response.clone().text() !== "demo-v1") throw new Error("Failed online control");
        if (setup) await cache.put("/bundle", response);
      }, check === "workaround");
      await context.setOffline(true);
      const result = await page.evaluate(async () => {
        if (navigator.onLine) throw new Error("Offline control failed");
        const load = async () => {
          try { return await fetch("/bundle"); }
          catch (error) { if (!(error instanceof TypeError)) throw error; }
        };
        if (await load()) throw new Error("Unexpected network access");
        const bundle = await (await caches.open("app")).match("/bundle") ?? await load();
        if (!bundle) return "empty-offline" as const;
        if (await bundle.text() !== "demo-v1") throw new Error("Unexpected bundle");
        return "cached-offline" as const;
      });
      await context.setOffline(false);
      if (!await page.evaluate(async () => (await (await fetch("/bundle")).text()) === "demo-v1")) {
        throw new Error("Origin did not recover");
      }
      signal.throwIfAborted();
      return result;
    } finally {
      signal.removeEventListener("abort", stop);
      await browser.close();
    }
  } finally {
    server.close();
    server.closeAllConnections();
  }
};
