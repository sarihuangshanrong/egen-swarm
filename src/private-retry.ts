import { isDeepStrictEqual } from "node:util";
import { verify, type KeyObject } from "node:crypto";
import { sameCheck, type CheckTarget } from "./check-evidence.ts";
import type { InspectionView } from "./inspection-journal.ts";
import { retryInterest, retryObservation } from "./inspection-peer.ts";
import { eventNoteId, type AgentMemory } from "./memory.ts";

type Interest = Parameters<typeof retryInterest>[1];
type Policy = "fresh" | "retained" | "forgotten" | "direct";
export type RetryAction = { type: "observe"; first: InspectionView; next: InspectionView; after: InspectionView }
  | { type: "advise"; first: InspectionView; input: Interest };

// Distinct from the login statement. Both ends use the exact IPC payload.
export function retryStatement(ticket: string, event: string, policy: Policy, action: RetryAction) {
  return Buffer.from(JSON.stringify(["Egen Swarm private retry v1", ticket, event, policy, action]));
}

// One owner-local decision for an explicitly opted-in admission. The trusted
// adapter supplies the exact key, ticket and target it just approved. It must
// check the live session before forwarding an action and again at dispatch.
export function privateRetry(options: {
  memberKey: KeyObject;
  ticket: string;
  target: CheckTarget;
  active: () => boolean;
  notebook: AgentMemory;
  event: string;
  policy: Policy;
  phase: "acquire" | "apply";
}) {
  const { memberKey, ticket, notebook, policy, phase, event } = options;
  const target = { ...options.target };
  if (memberKey.type !== "public" || memberKey.asymmetricKeyType !== "ed25519"
    || !/^[a-f0-9]{64}$/.test(ticket)) throw new Error("Invalid private retry admission");
  const thread = "prior-review", topic = "retry-outcome";
  const id = eventNoteId(thread, event);
  let spent = false;
  return (proof: unknown, action: RetryAction) => {
    const refused = { type: "refused" } as const;
    if (spent || typeof proof !== "string" || !/^[a-f0-9]{128}$/.test(proof)
      || !verify(null, retryStatement(ticket, event, policy, action), memberKey, Buffer.from(proof, "hex"))
      || !options.active() || !sameCheck(target, action.first.required)) return refused;
    spent = true;
    if (phase === "acquire" && action.type === "observe") {
      const outcome = retryObservation(action.first, action.next, action.after);
      if (!outcome || !notebook.rememberEvent(thread, { id: event, message: outcome }, topic)) return refused;
      if (policy === "forgotten" && !notebook.forget(id)) return refused;
      return { type: "done" } as const;
    }
    if (phase !== "apply" || action.type !== "advise"
      || !action.input.canShare || retryObservation(action.first, action.input.view, action.input.view) !== "pending") return refused;
    const prior = policy === "retained" || policy === "forgotten"
      ? notebook.recallEvent(thread, event, topic) : undefined;
    if (policy === "forgotten" && prior !== undefined) return refused;
    // Return a suggestion for this opening only. It cannot dispatch a lookup.
    const suggestion = retryInterest(action.first, action.input, true, policy === "direct" ? "direct" : "experience", prior);
    return { type: "suggestion", retry: suggestion.type === "lookup" } as const;
  };
}

// Host side of one private exchange. A valid proof cannot extend the
// grant across either wait. Discarding a reply does not undo a prior write.
export async function requestPrivateRetry<T>(action: RetryAction, options: {
  brief: () => { view: InspectionView; canShare: boolean } | undefined;
  approve: (request: RetryAction) => Promise<unknown>;
  consult: (request: RetryAction, proof: string) => Promise<T>;
}) {
  const request = structuredClone(action);
  const expected = request.type === "advise" ? request.input.view : request.after;
  function live() {
    const brief = options.brief();
    return brief?.canShare && isDeepStrictEqual(expected, brief.view);
  }
  if (!live()) return;
  const proof = await options.approve(structuredClone(request));
  if (typeof proof !== "string" || !live()) return;
  const response = await options.consult(structuredClone(request), proof);
  if (live()) return response;
}
