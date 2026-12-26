import { randomUUID } from "node:crypto";
import type { DurableRoom } from "./durable-room.ts";
import type { Decision } from "./inner-world.ts";

type ReadPort = Pick<ReturnType<DurableRoom["member"]>, "read" | "version">;

// A single synthetic question. The observer gets a value, never a member handle.
// A fresh turn is required even if the thread changes back to the original phase.
export function observeCleanCheck(port: ReadPort, timeoutMs = 30_000) {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) throw new Error("Invalid observation timeout");
  const view = port.read();
  const sequence = view.events.length;
  const expires = performance.now() + timeoutMs;
  const turn = randomUUID();
  const input = Object.freeze({
    type: "egen.clean.v1", turn, phase: view.work.clean.phase,
    cachedLaunch: view.events[0]?.sources?.includes("run/41") === true,
  });
  let finished = false;
  function settle(value: unknown): Decision | undefined {
    if (finished) return;
    finished = true;
    try {
      if (!value || typeof value !== "object" || Object.getPrototypeOf(value) !== Object.prototype) return;
      const reply = value as Record<string, unknown>;
      if (Object.keys(reply).length !== 2 || !Object.hasOwn(reply, "turn") || !Object.hasOwn(reply, "attention")
        || reply.turn !== turn) return;
      const answer = reply.attention;
      if (answer !== "wake" && answer !== "wait" && answer !== "uncertain") return;
      if (port.read().events.length !== sequence || performance.now() >= expires) return;
      return answer;
    } catch {
      // Paused, revoked, revised or disconnected. No answer is actionable.
      return;
    }
  }
  return { input, settle };
}

export type CleanObservation = ReturnType<typeof observeCleanCheck>["input"];
