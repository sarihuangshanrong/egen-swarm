import { claimChoice } from "../src/claim-choice.ts";
import { once } from "node:events";
import { generateKeyPairSync, randomUUID, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { DispatchJournal } from "../src/dispatch-journal.ts";
import { AgentMemory } from "../src/memory.ts";
import { releaseProposal } from "../src/peer.ts";
import type { Command, View } from "../src/space.ts";

// Synthetic local fixture. The parent gives this process access to one notebook.
const [name, owner, own, other, version, mode, space, thread, deadline] = process.argv.slice(2);
if (!name || !owner || !own || !other || !space || !thread || !process.send || !process.permission) {
  throw new Error("Missing restricted client");
}
const binding = { owner, agent: name, space, membership: "m1" };
const notebook = new AgentMemory(own, binding);
const journal = mode === "journal" ? new DispatchJournal(own, {
  ...binding, thread, version: Number(version),
}) : undefined;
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
  let requested: string | undefined;
  let last: { type: "send"; id: string; command: Command } | undefined;
  const pair = mode === "membership" || mode === "runtime" ? generateKeyPairSync("ed25519") : undefined;
  const pin = pair?.publicKey.export({ type: "spki", format: "der" }).toString("base64");
  process.send({ type: "ready", deniedReads, pin });
  while (process.connected) {
    const [request] = await once(process, "message");
    if (request.type === "close") break;
    if (request.type === "connect") {
      const challenge = ticket ?? request.ticket;
      if (!/^[a-f0-9]{64}$/.test(challenge)) throw new Error("Unexpected member challenge");
      const bytes = Buffer.from("Egen Swarm local member v1/" + challenge);
      process.send(pair ? { challenge, proof: sign(null, bytes, pair.privateKey).toString("hex") } : challenge);
    } else if (request.type === "bound") {
      ticket = request.ticket;
      process.send({ type: "read" });
    } else if (request.type === "retry") {
      process.send(last ?? { type: "wait" });
    } else if (request.type === "recover") {
      const { scope, generation } = request;
      const id = last?.command.type === "dispatch" && last.command.scope === scope
        && last.command.generation === generation ? last.id : journal?.pending(scope, generation);
      requested = id;
      process.send(id ? { type: "receipt", id } : { type: "wait" });
    } else if (request.type === "acknowledged") {
      const { scope, generation, id, event } = request;
      if (!requested || id !== requested || event?.type !== "sandbox.dispatched" || event.actor !== name
        || event.scope !== scope) throw new Error("Unexpected dispatch acknowledgment");
      requested = undefined;
      if (journal && !journal.clear(scope, generation, id)) throw new Error("Stale acknowledgment");
      if (last?.id === id) last = undefined;
      process.send({ type: "cleared", event: event.id });
    } else if (request.type === "view") {
      const view: View = request.view;
      for (const event of view.events) {
        if (event.type === "sandbox.observed") {
          notebook.rememberEvent(thread, event, "offline");
        }
      }
      const command = await releaseProposal(name, view, view.events.some(e => e.type === "goal.opened"),
        async () => view.events[0]?.sources?.includes("run/41") === true);
      if (command?.type === "claim" && mode === "runtime") {
        const choice = claimChoice(command, deadline === "60000" ? 60_000 : 20_000);
        process.send(choice.input);
        const [reply] = await once(process, "message");
        const decision = choice.settle(reply);
        if (!decision) {
          last = undefined;
          process.send({ type: "refused" });
          continue;
        }
        if (decision === "wait") {
          last = undefined;
          process.send({ type: "wait" });
          continue;
        }
      }
      // Only a retry of the same dispatch may keep the ID across processes.
      const id = command?.type === "dispatch" ? journal?.prepare(command.scope, command.generation) : undefined;
      last = command ? { type: "send", id: id ?? randomUUID(), command } : undefined;
      process.send(last ?? { type: "wait" });
    } else throw new Error("Unknown message");
  }
} finally {
  journal?.close();
  notebook.close();
  if (process.connected) process.disconnect();
}
