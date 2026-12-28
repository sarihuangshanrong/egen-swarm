import { desktopOptions } from "./desk-install.ts";
import { inspectInstallation } from "./client-installation.ts";
import { zcodeEngine } from "./desk-model.ts";
import { scriptedTurn } from "./local-runtime.ts";
import type { Device } from "./device-runtime.ts";
import { runtimes } from "./owner-choices.ts";
import { startOwners } from "./owners.ts";

const [name, option] = process.argv.slice(2);
const mac = desktopOptions();
if (process.argv.length !== 4 || !mac || (name !== "Mira" && name !== "Jules")
  || (option !== "--rehearsal" && option !== "--zcode")) {
  throw new Error("On macOS use npm run owner-agent -- Mira|Jules --rehearsal|--zcode");
}
const engine = option === "--zcode" ? zcodeEngine("opening") : undefined;
const device: Device = { name, mode: engine ? "zcode" : "rehearsal", confirm: mac.confirm,
  installation: () => inspectInstallation(runtimes[name]),
  usage: engine?.usage, choose: engine?.choose ??
    ((runtime, input, signal, count) => scriptedTurn(runtime, input, "offer", signal, count)) };
const app = await startOwners(0, undefined, undefined, "local", device);
console.log("Egen Swarm · " + name + " / " + runtimes[name] + " · " + device.mode + " · " + app.url);
process.once("SIGINT", () => void app.close());
process.once("SIGTERM", () => void app.close());
