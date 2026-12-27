import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import type { reviewAdapter } from "./local-adapter.ts";

type Session = NonNullable<ReturnType<ReturnType<typeof reviewAdapter>["connect"]>>;
export type ReviewObservation = Readonly<{
  type: "egen.review.v1";
  turn: string;
  phase: "open" | "held" | "pending" | "closed";
}>;

// A local observer gets only the projection. Keep the session, original
// view and the single-use reply check in the trusted host.
export function observeReview(session: Pick<Session, "request">, timeoutMs: number) {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) throw new Error("Invalid observation deadline");
  const deadline = performance.now() + timeoutMs;
  const read = () => session.request({ type: "observe" });
  const first = read();
  if (first.type !== "observation") return;
  const { view } = first;
  const phase = view.commitment?.state === "pending" ? "pending" : view.commitment ? "held"
    : view.reply || view.records.length ? "closed" : "open";
  const input: ReviewObservation = Object.freeze({ type: "egen.review.v1", turn: randomUUID(), phase });
  let used = false;
  function settle(value: unknown): "wake" | "wait" | "changed" | "inactive" | undefined {
    if (used) return;
    used = true;
    if (!value || typeof value !== "object" || Object.getPrototypeOf(value) !== Object.prototype) return;
    const reply = value as Record<string, unknown>;
    if (Object.keys(reply).length !== 2 || !Object.hasOwn(reply, "turn") || !Object.hasOwn(reply, "attention")
      || reply.turn !== input.turn || (reply.attention !== "wake" && reply.attention !== "wait")) return;
    const current = read();
    if (performance.now() >= deadline) return;
    if (current.type !== "observation") return "inactive";
    // Release alone need not increment generation. Conversely, an offer
    // followed by a release can leave the public phase unchanged.
    if (!isDeepStrictEqual(view, current.view)) return "changed";
    return reply.attention;
  }
  return { input, settle };
}
