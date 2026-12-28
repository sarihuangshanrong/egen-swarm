import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { clientNode } from "./client-node.ts";

const profile = `(version 1)
(allow default)
(deny network*)
(deny file-write* (subpath (param "RUNTIME")))
(deny file-read* file-write* (subpath (param "PRIVATE_ROOT")))
(deny file-read* file-write* (subpath (param "USER_HOME")))`;

// Synthetic CLI only. The launcher inherits no user configuration or provider credentials.
export function openClawProfile(privateRoot = homedir()) {
  if (process.platform !== "darwin") throw new Error("The OpenClaw acceptance harness requires macOS");
  const cli = realpathSync(process.env.OPENCLAW_CLI ?? "/opt/homebrew/bin/openclaw");
  const pkg = JSON.parse(readFileSync(join(dirname(cli), "package.json"), "utf8"));
  assert.equal(pkg.name, "openclaw");
  const dir = mkdtempSync(join(realpathSync(tmpdir()), "egen-openclaw-"));
  const remove = () => rmSync(dir, { recursive: true, force: true });
  try {
    const plugin = join(dir, "egen-observer");
    mkdirSync(plugin);
    for (const file of ["index.ts", "openclaw.plugin.json"]) {
      copyFileSync(resolve(import.meta.dirname, "../adapters/openclaw", file), join(plugin, file));
    }
    const config = join(dir, "openclaw.json");
    writeFileSync(config, JSON.stringify({
      plugins: { allow: ["egen-observer"], load: { paths: [plugin] }, slots: { memory: "none" },
        entries: { "egen-observer": { enabled: true } } },
      logging: { file: join(dir, "openclaw.log") },
    }));
    const home = realpathSync(homedir()), blocked = realpathSync(privateRoot);
    const node = clientNode(dir, process.execPath, [home, blocked]);
    const prefix = ["-D", "USER_HOME=" + home, "-D", "PRIVATE_ROOT=" + blocked,
      "-D", "RUNTIME=" + dirname(node.path), "-p", profile];
    const env = {
      HOME: dir, OPENCLAW_HOME: dir, OPENCLAW_CONFIG_PATH: config, OPENCLAW_STATE_DIR: join(dir, "state"),
      TMPDIR: dir, PATH: dirname(node.path) + ":/usr/bin:/bin", NO_COLOR: "1",
    };
    return {
      cliVersion: String(pkg.version), remove, command: "/usr/bin/sandbox-exec",
      prefix, args: [...prefix, node.path, cli, "egen-observe"],
      options: { cwd: dir, env },
    };
  } catch (error) {
    remove();
    throw error;
  }
}
