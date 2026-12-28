import { randomUUID } from "node:crypto";
import type { Command } from "./space.ts";

type Claim = Extract<Command, { type: "claim" }>;
export type ClaimQuestion = Readonly<{ type: "egen.claim.v1"; turn: string; scope: Claim["scope"]; generation: number }>;

// Keep the proposal and member identity in the originating client. The
// runtime can decline or confirm this one proposal, never supply a command.
export function claimChoice(command: Claim, timeoutMs: number) {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) throw new Error("Invalid choice deadline");
  const expires = performance.now() + timeoutMs;
  const input: ClaimQuestion = Object.freeze({ type: "egen.claim.v1", turn: randomUUID(),
    scope: command.scope, generation: command.generation });
  let used = false;
  return { input, settle(reply: unknown) {
    if (used) return;
    used = true;
    if (performance.now() >= expires || !reply || typeof reply !== "object"
      || Object.getPrototypeOf(reply) !== Object.prototype) return;
    const fields = reply as Record<string, unknown>;
    if (Object.keys(fields).length !== 2 || !Object.hasOwn(fields, "turn") || !Object.hasOwn(fields, "choice")
      || fields.turn !== input.turn || (fields.choice !== "offer" && fields.choice !== "wait")) return;
    return fields.choice;
  } };
}
