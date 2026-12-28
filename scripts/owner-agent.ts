import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { desktopOptions } from "./desk-install.ts";
import { inspectInstallation } from "./client-installation.ts";
import { zcodeEngine } from "./desk-model.ts";
import { scriptedTurn } from "./local-runtime.ts";
import type { Device } from "./device-runtime.ts";
import { runtimes, type Member } from "./owner-choices.ts";
import { startOwners } from "./owners.ts";

export function startOwnerAgent(name: Member, mode: Device["mode"], bindRehearsal?: Device["bindRehearsal"]) {
  const mac = desktopOptions();
  if (!mac) throw new Error("Owner devices require macOS");
  const engine = mode === "zcode" ? zcodeEngine("opening") : undefined;
  const device: Device = { name, mode, bindRehearsal, confirm: mac.confirm,
    installation: () => inspectInstallation(runtimes[name]),
    usage: engine?.usage, choose: engine?.choose ??
      ((runtime, input, signal, count) => scriptedTurn(runtime, input, "offer", signal, count)) };
  return startOwners(0, undefined, undefined, "local", device);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [name, option] = process.argv.slice(2);
  if (process.argv.length !== 4 || (name !== "Mira" && name !== "Jules")
    || (option !== "--rehearsal" && option !== "--zcode")) {
    throw new Error("Use npm run owner-agent -- Mira|Jules --rehearsal|--zcode");
  }
  const mode = option === "--zcode" ? "zcode" : "rehearsal";
  const app = await startOwnerAgent(name, mode);
  console.log("Egen Swarm · " + name + " / " + runtimes[name] + " · " + mode + " · " + app.url);
  process.once("SIGINT", () => void app.close());
  process.once("SIGTERM", () => void app.close());
}
