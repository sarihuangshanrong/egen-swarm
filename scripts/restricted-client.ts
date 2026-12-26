import { spawn } from "node:child_process";
import { realpathSync } from "node:fs";
import { resolve } from "node:path";

// macOS-only local acceptance harness. Paths are profile parameters, never profile source.
const profile = `
(version 1)
(allow default)
(deny network* process-fork)
(deny file-read* file-write* (subpath (param "PEER")))
`;

export function restrictedClient(folder: string, peer: string, args: string[]) {
  if (process.platform !== "darwin") throw new Error("The restricted client fixture requires macOS");
  const paths = {
    PEER: realpathSync(peer), NODE: realpathSync(process.execPath), PRIVATE: realpathSync(folder),
    ENTRY: resolve(import.meta.dirname, "owner-client.ts"),
    SOURCE: resolve(import.meta.dirname, "../src"),
    MANIFEST: resolve(import.meta.dirname, "../package.json"),
  };
  const reads = [paths.PRIVATE, paths.ENTRY, paths.MANIFEST, ...["space", "sandbox", "security", "peer", "memory", "database"]
    .map(mod => resolve(paths.SOURCE, mod + ".ts"))];
  return spawn("/usr/bin/sandbox-exec", ["-D", "PEER=" + paths.PEER, "-p", profile, paths.NODE,
    "--permission", ...reads.map(path => "--allow-fs-read=" + path), "--allow-fs-write=" + paths.PRIVATE,
    paths.ENTRY, ...args], {
    cwd: paths.PRIVATE, env: {}, stdio: ["ignore", "ignore", "inherit", "ipc"],
  });
}
