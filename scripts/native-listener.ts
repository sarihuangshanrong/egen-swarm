import { claimChoice, type ClaimQuestion } from "../src/claim-choice.ts";
import type { Classifier, Receipt } from "../src/inner-world.ts";
import type { Scope, View } from "../src/space.ts";
import { untilAbort } from "./until-abort.ts";
import type { Runtime } from "./local-runtime.ts";

export type NativeOptions = {
  drafts?: boolean;
  usage?: ReturnType<typeof import("./desk-usage.ts").deskUsage>;
  remoteModel?: typeof import("../src/magpie.ts").zcodeModel;
  choose: (runtime: Runtime, input: ClaimQuestion, signal: AbortSignal, onRequest: () => void) => Promise<unknown>;
  jev?: Classifier;
};
export const turnLimit = 4;
type Outcome = "held" | "wait" | "stale" | "timeout" | "failed" | "cancelled" | "limit" | "filtered";
export type Observation = {
  runtime: Runtime; event: string; scope: Scope; generation: number;
  jevStatus?: number;
  attention: "rule" | "wake" | "wait" | "uncertain" | "timeout" | "cancelled" | "unavailable";
  outcome: Outcome; requests: number; elapsedMs: number;
};
type Port = {
  read: () => View | undefined;
  reserve: (backend: "local" | "remote" | "jev") => boolean;
  claim: (scope: Scope, generation: number) => boolean;
  record: (observation: Observation) => void;
};

// Each connection has an independent queue. Newer openings for the same
// scope supersede pending ones. Never retry an ambiguous model response.
export function nativeListener(runtime: Runtime, options: NativeOptions, port: Port) {
  const lifetime = new AbortController();
  const queue = new Map<Scope, { event: string; generation: number; direct: boolean }>();
  let running: Promise<void> | undefined;
  let turns = 0, jev = 0, last = 0, heard = 0;
  let phase = "listening";
  let suspended: number | undefined;
  let filterPending = false;
  function rememberRefusal(status?: number) {
    if (status && [401, 402, 403, 429, 451].includes(status)) suspended = status;
  }
  let latest: Observation | undefined;
  const available = (view: View, scope: Scope) => view.work[scope].phase === "open"
    && (scope !== "draft" || (options.drafts && !view.draft
      && view.work.clean.phase === "verified" && view.work.workaround.phase === "verified"));
  const valid = (scope: Scope, generation: number) => {
    if (lifetime.signal.aborted) return false;
    const view = port.read();
    return !!view && available(view, scope) && view.work[scope].generation === generation;
  };
  async function drain() {
    while (queue.size && !lifetime.signal.aborted) {
      const [scope, { event, generation, direct }] = queue.entries().next().value!;
      queue.delete(scope);
      const started = performance.now();
      const row: Observation = { runtime, event, scope, generation, requests: 0, attention: "rule",
        outcome: "failed", elapsedMs: 0 };
      const signal = AbortSignal.any([lifetime.signal, AbortSignal.timeout(60_000)]);
      const expired = () => signal.aborted || performance.now() - started >= 60_000;
      let requests = 0;
      try {
        if (!valid(scope, generation)) { row.outcome = "stale"; continue; }
        if (turns >= turnLimit) { row.outcome = "limit"; continue; }
        const filter = scope !== "draft" && !direct;
        if (filter && (suspended || filterPending)) {
          row.attention = "unavailable";
          row.jevStatus = suspended;
        } else if (options.jev && filter && jev < turnLimit && port.reserve("jev")) {
          phase = "attention";
          jev++;
          const receipt: Receipt = { backend: "jev" };
          const filterSignal = AbortSignal.any([signal, AbortSignal.timeout(5000)]);
          const filterStart = performance.now();
          const classify = options.jev;
          try {
            // Only a fixed public task label leaves this Mac. No member
            // identity, transcript or client system instructions.
            row.attention = await untilAbort(filterSignal, async () => {
              filterPending = true;
              try {
                return await classify("The " + scope + " check is open. No holder or evidence.",
                  filterSignal, receipt, "handoff");
              } finally {
                // A late refusal can stop future filtering on this connection.
                // It cannot revise a completed decision or a new connection.
                rememberRefusal(receipt.httpStatus);
                filterPending = false;
              }
            });
          } catch { row.attention = "unavailable"; }
          if (lifetime.signal.aborted) { row.attention = "cancelled"; continue; }
          if (filterSignal.aborted || performance.now() - filterStart >= 5000) row.attention = "timeout";
          if (receipt.completed === false || (receipt.httpStatus && receipt.httpStatus >= 400)) {
            if (row.attention !== "timeout") row.attention = "unavailable";
            row.jevStatus = receipt.httpStatus;
            rememberRefusal(receipt.httpStatus);
          }
          if (row.attention === "wait") { row.outcome = "filtered"; continue; }
        }
        if (!valid(scope, generation)) { row.outcome = "stale"; continue; }
        if (expired()) { row.outcome = "timeout"; continue; }
        if (!port.reserve(options.remoteModel ? "remote" : "local")) { row.outcome = "limit"; continue; }
        turns++;
        phase = "thinking";
        const request = claimChoice({ type: "claim", scope, generation }, 60_000);
        const reply = await untilAbort(signal, () => options.choose(runtime, request.input, signal, () => requests++));
        if (expired()) { row.outcome = "timeout"; continue; }
        const decision = request.settle(reply);
        if (!decision || requests !== 1) continue;
        if (decision === "wait") row.outcome = "wait";
        else row.outcome = valid(scope, generation) && port.claim(scope, generation) ? "held" : "stale";
      } catch { row.outcome = expired() ? "timeout" : "failed"; }
      finally {
        // Late callbacks cannot rewrite a completed observation.
        row.requests = requests;
        if (lifetime.signal.aborted) row.outcome = "cancelled";
        row.elapsedMs = Math.ceil(performance.now() - started);
        phase = turns >= turnLimit ? "limit" : "listening";
        latest = row;
        port.record(row);
      }
    }
  }
  return {
    state: () => ({ runtime, phase, heard, turns, jev, usesJev: !!options.jev && !suspended, suspended, limit: turnLimit, latest }),
    notify(view: View) {
      if (lifetime.signal.aborted || view.events.length <= last) return;
      // Admission observes only the current opening. Subsequent notifications
      // carry newly committed public events, never a browser polling tick.
      if (!last) {
        // A recent claim on another scope must not become the cause of a
        // new choice. Prefer the latest still-open request or reopening.
        const opening = view.events.findLast(e => e.scope && available(view, e.scope)
          && (e.type === "work.requested" || e.type === "work.open"));
        const scope = opening?.scope ?? (["clean", "workaround", "draft"] as const).find(s => available(view, s));
        const evidence = scope === "draft" ? view.events.findLast(e => e.type === "sandbox.observed") : undefined;
        if (scope) queue.set(scope, { event: (opening ?? evidence ?? view.events[0]!).id,
          generation: view.work[scope].generation, direct: opening?.type === "work.requested" });
        heard++;
      } else {
        for (const event of view.events.slice(last)) {
          heard++;
          const direct = event.type === "work.requested";
          const scope = event.type === "sandbox.observed" ? "draft"
            : direct || event.type === "work.open" ? event.scope : undefined;
          if (!scope || !available(view, scope)) continue;
          queue.set(scope, { event: event.id, generation: view.work[scope].generation, direct });
        }
      }
      last = view.events.length;
      if (!running && queue.size) running = Promise.resolve().then(drain).finally(() => { running = undefined; });
    },
    stop() { queue.clear(); lifetime.abort(); },
    idle: () => running,
  };
}
