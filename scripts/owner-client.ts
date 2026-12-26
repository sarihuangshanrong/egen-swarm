import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { AgentMemory } from "../src/memory.ts";
import { releaseProposal } from "../src/peer.ts";
import type { View } from "../src/space.ts";

// Synthetic local fixture. The parent gives this process access to one notebook.
const [name, owner, own, other] = process.argv.slice(2);
if (!name || !owner || !own || !other || !process.send || !process.permission) throw new Error("Missing restricted client");
const notebook = new AgentMemory(own, { owner, agent: name, space: "release", membership: "m1" });
try {
  if (!notebook.recall("private")[0]?.text) throw new Error("Missing local marker");
  let deniedReads = 0;
  for (const read of [() => readFileSync(other), () => new DatabaseSync(other, { readOnly: true }).close()]) {
    try {
      read();
      throw new Error("Unexpected access");
    } catch (error) {
      const failure = error as NodeJS.ErrnoException;
      if (failure.code !== "ERR_ACCESS_DENIED" &&
        !(failure.code === "ERR_SQLITE_ERROR" && failure.message === "unable to open database file")) throw error;
      deniedReads++;
    }
  }

  let ticket: string | undefined;
  let last: unknown;
  process.send({ type: "ready", deniedReads });
  while (process.connected) {
    const [request] = await once(process, "message");
    if (request.type === "close") break;
    if (request.type === "connect") {
      process.send(ticket ?? request.ticket);
    } else if (request.type === "bound") {
      ticket = request.ticket;
      process.send({ type: "read" });
    } else if (request.type === "retry") {
      process.send(last);
    } else if (request.type === "view") {
      const view: View = request.view;
      for (const event of view.events) {
        if (event.type === "sandbox.observed") {
          notebook.remember({ id: event.id, kind: "experience", topic: "offline", text: event.message });
        }
      }
      const command = await releaseProposal(name, view, view.events.some(e => e.type === "goal.opened"),
        async () => view.events[0]?.sources?.includes("run/41") === true);
      // New processes must not reuse earlier command IDs. Retries resend the original message.
      last = command ? { type: "send", id: randomUUID(), command } : { type: "wait" };
      process.send(last);
    } else throw new Error("Unknown message");
  }
} finally {
  notebook.close();
  if (process.connected) process.disconnect();
}
