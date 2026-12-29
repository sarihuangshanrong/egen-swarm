import { zcodeModel } from "../src/magpie.ts";
import type { DurableRoom } from "../src/durable-room.ts";
import type { RuntimeChoice } from "./two-owners.ts";
import type { zcodeEngine } from "./desk-model.ts";

export const runtimes = { Mira: "openclaw", Jules: "hermes" } as const;
export type Member = keyof typeof runtimes;
export type OwnerModels = { members: Member[]; engine: ReturnType<typeof zcodeEngine> };

// Restrict the host to one exchange per opening. A waiting peer watches
// for new work without paying to reconsider the same question each round.
export function ownerChoices(room: DurableRoom, models: OwnerModels | undefined, current: () => void) {
  const asked = new Set<string>();
  const failed = new Set<string>();
  let cancelled = 0, elapsedMs = 0;
  function route(name: Member) {
    if (models?.members.includes(name)) return [runtimes[name], zcodeModel, "public-scope-generation", 3];
  }
  function choice(name: Member): RuntimeChoice | undefined {
    if (!models || !route(name)) return;
    const { engine } = models;
    const binding = room.member(name, 1);
    const choose: RuntimeChoice = async (actor, question, signal) => {
      current();
      signal.throwIfAborted();
      if (actor !== name || question.generation !== 0 || !["draft", "clean", "workaround"].includes(question.scope)) {
        throw new Error("Unexpected candidate");
      }
      const id = name + "/" + question.scope;
      const wait = { turn: question.turn, choice: "wait" };
      if (asked.has(id)) return wait;
      if (!binding.reserveAttention("remote")) throw new Error("No model grant");
      asked.add(id);
      let requests = 0;
      const start = performance.now();
      const cancel = () => { cancelled++; };
      signal.addEventListener("abort", cancel, { once: true });
      const limit = AbortSignal.any([signal, AbortSignal.timeout(60_000)]);
      let stop!: () => void;
      const aborted = new Promise<never>((_, reject) => {
        stop = () => reject(limit.reason);
        limit.addEventListener("abort", stop, { once: true });
      });
      try {
        // A stalled adapter must not hold another member's offer. The
        // race also observes a late rejection after this turn has ended.
        const reply = await Promise.race([
          aborted, engine.choose(runtimes[name], question, limit, () => requests++),
        ]);
        limit.throwIfAborted();
        current();
        if (requests !== 1 || typeof reply !== "object" || !reply || Object.keys(reply).length !== 2
          || !("turn" in reply) || reply.turn !== question.turn || !("choice" in reply)
          || (reply.choice !== "wait" && reply.choice !== "offer")) throw new Error("Invalid candidate");
        return reply;
      } catch {
        if (!signal.aborted) failed.add(id);
        return wait;
      } finally {
        limit.removeEventListener("abort", stop);
        signal.removeEventListener("abort", cancel);
        elapsedMs += Math.ceil(performance.now() - start);
      }
    };
    // A host timeout and a client refusal can describe the same turn.
    choose.onRefused = question => { failed.add(name + "/" + question.scope); };
    return choose;
  }
  return {
    choice, route,
    state() {
      if (!models) return;
      const usage = models.engine.usage.state();
      // A complete request ledger can still cover only part of the room.
      return { members: models.members, turns: asked.size, failed: failed.size, cancelled, elapsedMs,
        usage: { ...usage, usd: usage.attempts === asked.size ? usage.usd : null } };
    },
    refresh: () => models?.engine.usage.refresh(),
  };
}
