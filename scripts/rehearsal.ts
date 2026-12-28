import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { BrowserCheck } from "./desk-browser.ts";
import { startDesk } from "./desk.ts";
import { startOwnerAgent } from "./owner-agent.ts";
import { startOwners } from "./owners.ts";

// One operator, four origins. Keep the ordinary desk, its stored grants,
// model configuration and any service on the default ports untouched.
export async function startRehearsal(check?: BrowserCheck) {
  const services: { close(): void | Promise<void> }[] = [];
  async function close() {
    await Promise.all(services.splice(0).map(service => service.close()));
  }
  try {
    const requester = await startOwners(0, check);
    services.push(requester);
    const mira = await startOwnerAgent("Mira", "rehearsal", requester.bindRehearsal);
    services.push(mira);
    const jules = await startOwnerAgent("Jules", "rehearsal", requester.bindRehearsal);
    services.push(jules);
    const links = { requester: requester.url, Mira: mira.url, Jules: jules.url };
    const desk = await startDesk(0, false, undefined, {}, { ...links, status: requester.rehearsalStatus });
    services.push(desk);
    return { url: desk.url, links, close };
  } catch (error) {
    await close();
    throw error;
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  if (process.argv.length !== 2) throw new Error("Use npm run rehearsal without options");
  const app = await startRehearsal();
  console.log("Egen Swarm · Scripted rehearsal · " + app.url + " · Ctrl+C to stop");
  process.once("SIGINT", () => void app.close());
  process.once("SIGTERM", () => void app.close());
}
