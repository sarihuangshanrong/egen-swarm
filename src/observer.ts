import { randomUUID } from "node:crypto";
import { ObserverReplaced, type DurableRoom } from "./durable-room.ts";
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

interface Transport {
  exchange(input: CleanObservation): Promise<unknown>;
  close(): void;
}

const claimed = new WeakSet<Transport>();

/** Bind one transport for its lifetime. Neither the caller nor the process can choose another member. */
export function observerSession(member: Pick<ReturnType<DurableRoom["member"]>, "connectObserver">,
  transport: Transport, timeoutMs = 30_000,
  idleMs = 30_000) {
  if (claimed.has(transport)) throw new Error("Observer transport already bound");
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30_000) throw new Error("Invalid timeout");
  if (!Number.isSafeInteger(idleMs) || idleMs < 1 || idleMs > 30_000) throw new Error("Invalid idle limit");
  claimed.add(transport);
  const port = member.connectObserver();
  let closed = false;
  let busy = false;
  let requests = 0;
  let idle = setTimeout(close, idleMs);
  idle.unref();
  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(idle);
    port.invalidated.removeEventListener("abort", close);
    transport.close();
  }
  if (port.invalidated.aborted) close();
  else port.invalidated.addEventListener("abort", close, { once: true });

  async function ask(): Promise<Decision | undefined> {
    if (closed || busy) throw new Error("Observer unavailable");
    busy = true;
    clearTimeout(idle);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const observation = observeCleanCheck(port, timeoutMs);
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Observer timeout")), timeoutMs);
      });
      requests++;
      const reply = await Promise.race([transport.exchange(observation.input), timeout]);
      if (closed) return;
      const decision = observation.settle(reply);
      if (decision === undefined) {
        // A competing claim invalidates a turn. A stale grant invalidates the process.
        try { port.read(); } catch { close(); }
      }
      return decision;
    } catch (error) {
      close();
      if (error instanceof ObserverReplaced && timer === undefined) return;
      throw new Error("Observation failed");
    } finally {
      clearTimeout(timer);
      busy = false;
      if (!closed) {
        idle = setTimeout(close, idleMs);
        idle.unref();
      }
    }
  }

  return { ask, close, get closed() { return closed; }, get requests() { return requests; } };
}
