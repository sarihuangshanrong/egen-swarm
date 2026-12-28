import { spawn } from "node:child_process";
import { once } from "node:events";
import { cpSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { Member } from "../../../scripts/owner-choices.ts";

// Copy only public application sources. Reuse installed dependencies,
// never the project environment, personal profiles or a paid route.
export async function installedDevice(name: Member, timeout = 65_000) {
  const cwd = mkdtempSync(join(realpathSync(tmpdir()), "egen-device-"));
  const root = resolve(import.meta.dirname, "../../..");
  mkdirSync(join(cwd, "docs/assets"), { recursive: true });
  for (const item of ["src", "scripts", "web", "package.json", "docs/assets/egen-swarm.png"]) {
    cpSync(join(root, item), join(cwd, item), { recursive: true });
  }
  symlinkSync(join(root, "node_modules"), join(cwd, "node_modules"));
  const child = spawn(process.execPath, ["scripts/owner-agent.ts", name, "--rehearsal"], {
    cwd, stdio: ["ignore", "pipe", "ignore"], timeout, env: {
      HOME: homedir(), PATH: "/opt/homebrew/bin:/usr/bin:/bin", TMPDIR: tmpdir(), LANG: "en_US.UTF-8",
      OPENCLAW_CLI: name === "Mira" ? process.env.OPENCLAW_CLI : join(cwd, "absent-peer"),
      HERMES_CLI: name === "Jules" ? process.env.HERMES_CLI : join(cwd, "absent-peer"),
    },
  });
  const exited = once(child, "close");
  const close = async () => {
    child.kill("SIGTERM");
    await exited;
    rmSync(cwd, { recursive: true, force: true });
  };
  try {
    const [data] = await once(child.stdout, "data", { signal: AbortSignal.timeout(5000) });
    const url = String(data).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
    if (!url) throw new Error("No owner agent");
    return { url, close };
  } catch (error) { await close(); throw error; }
}
