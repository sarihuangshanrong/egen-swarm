import { accessSync, constants, realpathSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import type { Runtime } from "./local-runtime.ts";

export const coreExtensions = ["speech", "memory", "image-generation", "media-understanding", "video-generation"];
export type Installation = "found" | "missing" | "unusable" | "layout" | "sandbox";

export function clientPath(runtime: Runtime) {
  return realpathSync(runtime === "openclaw"
    ? process.env.OPENCLAW_CLI ?? "/opt/homebrew/bin/openclaw"
    : process.env.HERMES_CLI ?? join(homedir(), ".local/bin/hermes"));
}

export function hermesRoots(cli: string) {
  const code = dirname(dirname(dirname(cli)));
  if (dirname(cli) !== join(code, "venv/bin") || !code.endsWith("/hermes-agent") || code === homedir()) {
    throw new Error("Unsupported Hermes layout");
  }
  const interpreter = realpathSync(join(dirname(cli), "python3"));
  const python = dirname(dirname(interpreter));
  if (python === homedir() || python === "/") throw new Error("Unsupported Python layout");
  return { code, python, interpreter };
}

function file(path: string, execute: boolean) {
  const stat = statSync(path);
  if (!stat.isFile() || !stat.size) throw new Error("Missing client file");
  accessSync(path, constants.R_OK | (execute ? constants.X_OK : 0));
}

function directory(path: string) {
  if (!statSync(path).isDirectory()) throw new Error("Missing client directory");
  accessSync(path, constants.R_OK | constants.X_OK);
}

// No child process, configuration read or provider probe. Only fixed
// statuses leave this process. The selected member never needs its peer.
export function inspectInstallation(runtime: Runtime): Installation {
  let cli: string;
  try { cli = clientPath(runtime); }
  catch (cause) { return (cause as NodeJS.ErrnoException).code === "ENOENT" ? "missing" : "unusable"; }
  try { file(cli, runtime === "hermes"); } // OpenClaw is read by Node.
  catch { return "unusable"; }
  try {
    if (runtime === "openclaw") {
      const root = dirname(cli);
      directory(join(root, "node_modules"));
      for (const extension of coreExtensions) directory(join(root, "dist/extensions", extension + "-core"));
      // The restricted process cannot read an OpenClaw package inside
      // the owner's private home or the general temporary directory.
      for (const base of [homedir(), tmpdir()]) {
        const path = relative(realpathSync(base), cli);
        if (path !== ".." && !path.startsWith(".." + sep)) return "sandbox";
      }
    } else {
      file(hermesRoots(cli).interpreter, true);
    }
  } catch { return "layout"; }
  try { file("/usr/bin/sandbox-exec", true); }
  catch { return "sandbox"; }
  return "found";
}
