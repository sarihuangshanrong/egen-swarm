import { zcodeModel } from "../src/magpie.ts";
import { evidenceGap, type Scope } from "../src/space.ts";
import type { DurableRoom } from "../src/durable-room.ts";
import type { RuntimeChoice } from "./two-owners.ts";
import { untilAbort } from "./until-abort.ts";
import { DecisionFailure, type zcodeEngine } from "./desk-model.ts";

export const runtimes = { Mira: "openclaw", Jules: "hermes" } as const;
export type Member = keyof typeof runtimes;
export type OwnerModels = { members: Member[]; engine: ReturnType<typeof zcodeEngine>; retestOnRequest?: true };

// Restrict the host to one exchange per opening. A waiting peer watches
// for new work without paying to reconsider the same question each round.
export function ownerChoices(room: DurableRoom, models: OwnerModels | undefined, current: () => void) {
  if (models?.retestOnRequest && (!models.members.includes("Mira") || !models.members.includes("Jules"))) {
    throw new Error("A retest pause requires both hosted clients");
  }
  if (models?.engine.invitation && (!models.members.length || new Set(models.members).size !== models.members.length
    || models.members.some(member => !Object.hasOwn(runtimes, member)))) throw new Error("Expected distinct hosted clients");
  const asked = new Set<string>();
  const failed = new Set<string>();
  type Stage = DecisionFailure["stage"] | "handoff" | "timeout" | "unknown";
  const issues: { scope: Scope; stage: Stage; count: number }[] = [];
  function record(name: Member, scope: Scope, stage: Stage) {
    const id = name + "/" + scope;
    if (failed.has(id)) return;
    failed.add(id);
    const issue = issues.find(row => row.scope === scope && row.stage === stage);
    if (issue) issue.count++;
    else issues.push({ scope, stage, count: 1 });
  }
  let cancelled = 0, elapsedMs = 0;
  function route(name: Member) {
    if (models?.members.includes(name)) return [runtimes[name], zcodeModel, "public-scope-generation", 3,
      ...(models.engine.invitation ? [models.engine.invitation] : [])];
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
      // A host pause consumes neither a member's one opportunity nor a
      // grant. Only a current public request opens the retest to inference.
      if (models.retestOnRequest && question.scope === "workaround") {
        const gap = evidenceGap(room.view());
        if (gap?.scope !== "workaround" || !gap.requested) return wait;
      }
      if (!binding.reserveAttention("remote")) throw new Error("No model grant");
      asked.add(id);
      let requests = 0;
      const start = performance.now();
      const cancel = () => { cancelled++; };
      signal.addEventListener("abort", cancel, { once: true });
      const limit = AbortSignal.any([signal, AbortSignal.timeout(60_000)]);
      try {
        const reply = await untilAbort(limit, () => engine.choose(runtimes[name], question, limit, () => requests++));
        limit.throwIfAborted();
        current();
        if (requests !== 1 || typeof reply !== "object" || !reply || Object.keys(reply).length !== 2
          || !("turn" in reply) || reply.turn !== question.turn || !("choice" in reply)
          || (reply.choice !== "wait" && reply.choice !== "offer")) {
          record(name, question.scope, "handoff");
          return wait;
        }
        return reply;
      } catch (error) {
        if (!signal.aborted) record(name, question.scope, limit.aborted ? "timeout"
          : error instanceof DecisionFailure ? error.stage : "unknown");
        return wait;
      } finally {
        signal.removeEventListener("abort", cancel);
        elapsedMs += Math.ceil(performance.now() - start);
      }
    };
    // A host timeout and a client refusal can describe the same turn.
    choose.onRefused = question => { record(name, question.scope, "handoff"); };
    return choose;
  }
  return {
    choice, route,
    state() {
      if (!models) return;
      const usage = models.engine.usage.state();
      // A complete request ledger can still cover only part of the room.
      return { members: models.members, ...(models.engine.invitation && { invitation: models.engine.invitation }),
        ...(models.retestOnRequest && { retestOnRequest: true as const }), turns: asked.size, failed: failed.size,
        ...(failed.size > 0 && { issues: structuredClone(issues) }), cancelled, elapsedMs,
        usage: { ...usage, usd: usage.attempts === asked.size ? usage.usd : null } };
    },
    refresh: () => models?.engine.usage.refresh(),
  };
}
