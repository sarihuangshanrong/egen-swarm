import { accessSync, constants, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright-core";

// On macOS a detached Chrome updater can inherit the browser's output
// pipes. Playwright waits for both pipes to close even after Chrome exits.
// Redirect only those descriptors before exec. Keep the normal control
// pipe, process lifetime, fresh profile and Playwright cleanup intact.
export async function launchChrome(timeout = 30_000) {
  const env = { PATH: process.env.PATH, TMPDIR: process.env.TMPDIR, LANG: "en_US.UTF-8" };
  const configured = process.env.EGEN_CHROME_PATH;
  if (process.platform !== "darwin") {
    return chromium.launch({ timeout, env, ...(configured ? { executablePath: configured } : { channel: "chrome" }) });
  }
  const binary = resolve(configured || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome");
  accessSync(binary, constants.X_OK);
  const dir = mkdtempSync(join(tmpdir(), "egen-chrome-"));
  try {
    const executablePath = join(dir, "launch");
    writeFileSync(executablePath, '#!/bin/sh\nexec "$EGEN_BROWSER_BINARY" "$@" >/dev/null 2>&1\n',
      { mode: 0o700, flag: "wx" });
    return await chromium.launch({ timeout, executablePath, env: { ...env, EGEN_BROWSER_BINARY: binary } });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
