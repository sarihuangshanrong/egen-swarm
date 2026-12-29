import { createModels, fauxAssistantMessage, fauxProvider } from "@earendil-works/pi-ai";
import { InnerWorld, jevClassifier, type PiEngine, type Receipt } from "./inner-world.ts";
import type { MagpieProvider } from "./magpie-routes.ts";
import { magpieEngine, MagpieError } from "./magpie.ts";
import { AgentMemory } from "./memory.ts";
import { Peer, type GapCounts } from "./peer.ts";
import { Sandbox } from "./sandbox.ts";
import { actions } from "./security.ts";
import { Space, type Grant } from "./space.ts";

export const scenarios = ["single", "open", "reminders", "cancelled", "completed", "unknown"] as const;
export type Scenario = typeof scenarios[number];

export function offlineEngine(answer: "wake" | "wait" = "wake"): PiEngine {
  const models = createModels();
  const faux = fauxProvider({ tokensPerSecond: 100_000 });
  models.setProvider(faux.provider);
  return {
    location: "local",
    model: faux.getModel(),
    streamFn: (model, context, options) => {
      faux.appendResponses([fauxAssistantMessage(answer)]);
      return models.streamSimple(model, context, options);
    },
  };
}

export interface Options {
  scenario: Scenario;
  jevKey?: string;
  provider?: MagpieProvider;
  maxOutputTokens?: 128 | 1024;
  reasoningEffort?: "none" | "low";
  mode?: "pi" | "rules" | "magpie" | "jev";
  receipts?: Receipt[];
  attention?: GapCounts;
  /** Inject missed wakes only into the local scripted Pi fixture. */
  scriptedWait?: "first" | "all";
  /** Delivery order is controlled by the test fixture, never by the platform. */
  order?: string[];
}

export async function simulate({ scenario, mode = "pi", order = ["Kai", "Mira", "Jules", "Ren", "Sol"],
  receipts, attention, scriptedWait, provider, maxOutputTokens, reasoningEffort,
  jevKey = mode === "jev" ? process.env.TYPESAFE_API_KEY : undefined }: Options) {
  if (scriptedWait && mode !== "pi") throw new Error("Scripted waits require the offline Pi fixture");
  if (order.length !== 5 || new Set(order).size !== 5) throw new Error("Expected five peers");
  const twoOwners = scenario === "cancelled" || scenario === "completed" || scenario === "unknown";
  if ((mode === "magpie" || mode === "jev") && twoOwners) {
    throw new MagpieError("Bo permits local inference only. Use live models with single, open or reminders.");
  }
  if (mode === "jev" && !jevKey?.trim()) {
    throw new MagpieError("Jev requires TYPESAFE_API_KEY. No live calls were made.");
  }
  const calls: Receipt[] = [];
  const jev = mode === "jev" ? jevClassifier(jevKey!) : undefined;
  const live = mode === "magpie" || jev ? await magpieEngine(undefined, undefined, provider, maxOutputTokens, reasoningEffort) : undefined;
  // Only the host experiment stops as a group. Keep every request already
  // started in this round. A pending sibling has no completion flag yet.
  const allowEscalation = () => !calls.some(r => r.completed === false);
  const interrupted = () => live && calls.some(r => !r.completed);
  const bench = new Sandbox();
  const space = new Space("Ada", bench);
  const grant: Grant = { actions, execution: "allow", runs: 2, modelCalls: 4,
    backends: jev ? ["jev", "remote"] : [live ? "remote" : "local"] };
  const slots = order.map((name, index) => {
    const ownerId = twoOwners && index === 1 ? "Bo" : "Ada";
    const { member, owner } = space.join(name, { ...grant, runs: ownerId === "Bo" ? 1 : 2 });
    const memory = new AgentMemory(":memory:", { owner: ownerId, agent: name, space: "release", membership: name });
    const wait = scriptedWait === "all" || (scriptedWait === "first" && index === 1);
    const inner = new InnerWorld(memory, live ? { pi: live, jev, timeoutMs: 15_000, allowEscalation }
      : mode === "pi" ? { pi: offlineEngine(wait ? "wait" : "wake") } : {});
    return { member, owner, memory, peer: new Peer(member, memory, inner, mode === "rules"), active: true };
  });
  let conflicts = 0;
  const advance = async (ready: typeof slots) => {
    if (interrupted()) return;
    // All members in this delivery batch see the same snapshot before any offer arrives.
    const proposals = await Promise.all(ready.filter(s => s.active).map(s => s.peer.propose(calls, attention)));
    if (interrupted()) return;
    for (const send of proposals) {
      try {
        send?.();
      } catch (error) {
        if (!(error instanceof Error) || !["Occupied or stale", "No new contradiction", "Already asked"].includes(error.message)) {
          throw error;
        }
        conflicts++;
      }
    }
  };

  try {
    for (const { peer } of slots) peer.observe();
    if (scenario === "open") {
      // Everyone sees the same state before any proposal is committed in each round.
      await advance(slots);
      await advance(slots);
    } else {
      await advance(slots.slice(0, 1));
      const second = slots[1]!;
      if (twoOwners) {
        // A public invitation neither reserves the slot nor selects who may respond.
        slots[0]!.member.send({ type: "invite", peer: second.member.name });
        await advance([second]);
        await advance([second]);
      } else {
        await advance(slots.slice(1, 3));
      }
    }

    if (scenario === "reminders" && space.view().work.clean.phase === "held") {
      const idle = [slots[2]!, slots[4]!];
      for (const { owner } of idle) owner.revise({ ...grant, reminder: { check: "clean", until: 5 } });
      slots[0]!.member.send({ type: "request", scope: "clean" });
      for (const send of idle.map(s => s.peer.considerReminder())) {
        try {
          send?.();
        } catch (error) {
          if (!(error instanceof Error) || error.message !== "Already reminded") throw error;
          conflicts++;
        }
      }
    }

    // The harness controls transport faults, receipt delivery and requester review only.
    let faultInjected = false;
    for (let turn = 0; turn < 12; turn++) {
      const cursor = space.view().events.length;
      const offset = turn % slots.length;
      await advance([...slots.slice(offset), ...slots.slice(0, offset)]);
      if (interrupted()) break;
      const { work, draft } = space.view();
      if (draft && work.clean.phase === "verified" && work.workaround.phase === "verified"
        && !draft.disputed && draft.sources.includes("run/43")) {
        space.accept("Ada", draft.version);
        break;
      }
      for (const check of ["clean", "workaround"] as const) {
        const item = work[check];
        const id = item.operation;
        if (!id || item.phase !== "in-flight") continue;
        if (twoOwners && !faultInjected) {
          faultInjected = true;
          if (scenario === "completed") bench.resolve(id, "completed");
          const departing = slots.find(s => s.member.name === item.holder)!;
          departing.owner.revoke();
          departing.active = false;
          space.review(5);
          await advance([...slots].reverse());
          if (scenario === "cancelled") bench.resolve(id, "cancelled");
        } else {
          bench.resolve(id, "completed");
        }
        space.reconcile(id);
      }
      if (cursor === space.view().events.length) break;
    }
    for (const slot of slots) if (slot.active) slot.peer.observe();
    const view = space.view();
    return {
      scenario, mode, events: view.events, accepted: view.accepted ?? null,
      status: view.accepted ? "accepted" : workStatus(view.work.clean.phase),
      executions: bench.executions, conflicts,
      piCalls: calls.filter(c => c.backend !== "jev").length,
      jevCalls: calls.filter(c => c.backend === "jev").length,
      incompleteCalls: calls.filter(c => !c.completed).length,
    };
  } finally {
    receipts?.push(...calls);
    for (const { memory } of slots) memory.close();
  }
}

export type SimulationReport = Awaited<ReturnType<typeof simulate>>;

function workStatus(phase: string) {
  return phase === "unknown" ? "blocked" : "open";
}
