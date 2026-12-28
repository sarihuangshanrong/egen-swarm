import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn, type ChildProcess } from "node:child_process";
import { realpathSync } from "node:fs";
import { resolve } from "node:path";

// macOS-only local acceptance harness. Paths are profile parameters, never profile source.
const profile = `
(version 1)
(allow default)
(deny network* process-fork)
(deny file-read* file-write* (subpath (param "PEER")) (subpath (param "SECOND")) (subpath (param "HOST")))
`;

export function restrictedClient(folder: string, peer: string, args: string[],
  kind: "member" | "approval" | "inspection" | "inspection-owner" | "private-owner" = "member", second = peer, host = peer) {
  if (process.platform !== "darwin") throw new Error("The restricted client fixture requires macOS");
  const approval = kind === "approval" || kind === "inspection-owner";
  const entry = { member: "owner-client.ts", approval: "decision-client.ts",
    inspection: "inspection-client.ts", "private-owner": "inspection-owner.ts", "inspection-owner": "inspection-owner.ts" }[kind];
  const paths = {
    PEER: realpathSync(peer), NODE: realpathSync(process.execPath), PRIVATE: realpathSync(folder),
    ENTRY: resolve(import.meta.dirname, entry),
    SOURCE: resolve(import.meta.dirname, "../src"),
    MANIFEST: resolve(import.meta.dirname, "../package.json"),
  };
  const modules = kind === "private-owner" ? ["memory", "database", "private-retry", "response-window", "inspection-peer", "check-evidence", "methods"]
    : kind === "inspection" ? ["private-retry", "memory", "database", "response-window", "inspection-peer", "history-peer", "check-evidence", "methods"]
    : ["space", "sandbox", "security", "peer", "memory", "database", "dispatch-journal", "claim-choice"];
  const reads = approval ? [paths.ENTRY, paths.MANIFEST] : [paths.PRIVATE, paths.ENTRY, paths.MANIFEST, ...modules
    .map(mod => resolve(paths.SOURCE, mod + ".ts"))];
  return spawn("/usr/bin/sandbox-exec", ["-D", "PEER=" + paths.PEER, "-D", "SECOND=" + realpathSync(second),
    "-D", "HOST=" + realpathSync(host), "-p", profile, paths.NODE,
    "--permission", ...reads.map(path => "--allow-fs-read=" + path), ...(approval ? [] : ["--allow-fs-write=" + paths.PRIVATE]),
    paths.ENTRY, ...args], {
    cwd: paths.PRIVATE, env: {}, stdio: ["ignore", "ignore", "inherit", "ipc"],
  });
}

export function privatePipe(child: ChildProcess, signal: AbortSignal) {
  function stopChild() {
    if (child.exitCode === null && !child.signalCode) child.kill("SIGKILL");
  }
  signal.addEventListener("abort", stopChild, { once: true });
  const exited = once(child, "exit").finally(() => signal.removeEventListener("abort", stopChild));
  const receive = async (): Promise<unknown> => {
    const [message] = await Promise.race([once(child, "message", { signal }), exited.then(([status, reason]) => {
      throw new Error("Client exited before replying " + (reason ?? status));
    })]);
    return message;
  };
  const ready = receive();
  function ask(message: object) {
    const response = receive();
    child.send(message);
    return response;
  }
  return { ask, ready, exited,
    async close() {
      if (child.connected) child.send({ type: "close" });
      assert.deepEqual(await exited, [0, null]);
    },
    async stop() {
      stopChild();
      return exited;
    },
  };
}
