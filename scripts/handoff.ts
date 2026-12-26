import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assess } from "../adapters/openclaw/index.ts";
import { DurableRoom } from "../src/durable-room.ts";
import { AgentMemory } from "../src/memory.ts";
import { observeCleanCheck, type observerSession } from "../src/observer.ts";
import { releaseProposal } from "../src/peer.ts";
import { actions } from "../src/security.ts";
import { broad, qualified } from "../src/space.ts";
import type { Handoff } from "./handoff-metrics.ts";

type Port = ReturnType<DurableRoom["member"]>;
type Observer = { session: ReturnType<typeof observerSession>; exited: Promise<boolean> };
const grant = { actions, execution: "allow", runs: 2, modelCalls: 0, backends: [] } as const;
const owners = { Mira: "Ada", Ren: "Bo" };
type Name = keyof typeof owners;
const topic = "clean-coverage";

export async function handoffTrial(plan: Pick<Handoff, "ending" | "route">, connect: (port: Port) => Observer) {
  const start = performance.now();
  const row: Handoff = { ...plan, decisions: [], requests: 0, wallMs: 0, executions: 0,
    charges: 0, challenges: 0, supportedV2: false, failed: false };
  const identity = { space: "release", thread: "offline", requester: "Ada" };
  const room = new DurableRoom(":memory:", identity);
  const dir = mkdtempSync(join(tmpdir(), "egen-handoff-"));
  const [a, b] = plan.ending === "release" ? ["Ren", "Mira"] as const : ["Mira", "Ren"] as const;
  const notebook = () => new AgentMemory(join(dir, "private.sqlite"), {
    owner: owners[b], agent: b, space: identity.space, membership: "first",
  });
  let memory = notebook();
  let child: Observer | undefined;
  try {
    room.join(a, owners[a], grant);
    room.join(b, owners[b], grant);
    const writer = room.member(a), reader = room.member(b);
    writer.send("draft", { type: "claim", scope: "draft", generation: 0 });
    writer.send("clean", { type: "claim", scope: "clean", generation: 0 });
    writer.send("first", { type: "draft", text: broad, sources: ["run/41"] });

    async function observe() {
      const { route } = plan;
      const { work: { clean } } = reader.read();
      if (route === "rules") {
        const observation = observeCleanCheck(reader);
        return observation.settle(assess(observation.input))!;
      }
      if (route === "lookup" && clean.phase === "held") return "wait";
      // This experiment has a single bound thread and one private partition per trial.
      const id = JSON.stringify([identity.thread, reader.version, clean.generation, clean.claim, clean.holder]);
      const usesMemory = route === "retained" || route === "forgotten" || route === "unchecked";
      if (usesMemory) {
        const notes = memory.recall(topic);
        // Deliberately wrong negative control, never used by a production peer.
        if (route === "unchecked" && notes.length) return "wait";
        if (clean.phase === "held" && notes.some(note => note.id === id)) return "wait";
      }
      child ??= connect(reader);
      row.requests++;
      const decision = await child.session.ask();
      if (!decision) throw new Error("Invalidated observation");
      if (usesMemory && decision === "wait" && clean.phase === "held") {
        memory.remember({ id, kind: "experience", topic, text: "Private wait for this claim" });
      }
      return decision;
    }

    row.decisions.push(await observe());
    if (plan.route === "forgotten") {
      for (const note of memory.recall(topic)) assert.ok(memory.forget(note.id));
    }
    memory.close();
    memory = notebook();
    row.decisions.push(await observe());
    writer.send("drop", { type: "release", scope: "clean", generation: 1 });
    writer.send("again", { type: "claim", scope: "clean", generation: 1 });
    row.decisions.push(await observe());
    if (plan.ending === "expiry") room.review(5);
    else writer.send("handoff", { type: "release", scope: "clean", generation: 2 });
    assert.equal(reader.read().work.clean.phase, "open");
    row.decisions.push(await observe());

    await finishRelease(room, writer, reader, a, b, row.decisions[3] === "wake");
  } catch {
    row.failed = true;
  } finally {
    child?.session.close();
    if (child && !await child.exited) row.failed = true;
    recordRelease(row, room, a, b);
    memory.close();
    room.close();
    rmSync(dir, { recursive: true, force: true });
    row.wallMs = Math.ceil(performance.now() - start);
  }
  return row;
}

export async function finishRelease(room: DurableRoom, writer: Port, reader: Port, a: Name, b: Name, wake: boolean) {
  for (let i = 0; i < 8; i++) {
    const cmd = await releaseProposal(b, reader.read(), true, async () => wake);
    if (!cmd) break;
    reader.send("offer-" + i, cmd);
    if (cmd.type === "dispatch") {
      const operation = reader.read().work[cmd.scope].operation!;
      room.resolve(operation, "completed");
      room.reconcile(operation);
    }
  }
  const revision = await releaseProposal(a, writer.read(), true, async () => false);
  if (revision?.type === "draft") {
    writer.send("revision", revision);
    room.accept("Ada", 2);
  }
}

export function recordRelease(row: Pick<Handoff, "executions" | "charges" | "challenges" | "supportedV2" | "failed">,
  room: DurableRoom, a: Name, b: Name) {
  const view = room.view();
  const payer = room.owner(b, owners[b]).usage();
  const other = room.owner(a, owners[a]).usage();
  row.executions = room.executions;
  row.charges = payer.spent + other.spent;
  row.challenges = view.events.filter(e => e.type === "draft.challenged").length;
  row.supportedV2 = view.accepted === 2 && view.draft?.version === 2 && view.draft.text === qualified
    && view.draft.sources.join(",") === "run/42,run/43" && payer.spent === 2 && other.spent === 0
    && view.events.filter(e => e.type === "sandbox.dispatched").length === 2;
  if (payer.calls || other.calls || payer.reserved || other.reserved
    || JSON.stringify(view).includes("Private wait")) row.failed = true;
}
