import { randomUUID } from "node:crypto";
import type { DurableRoom } from "../src/durable-room.ts";
import type { Check } from "../src/sandbox.ts";
import type { View } from "../src/space.ts";
import { checkDeadlineMs, runBrowserCheck } from "./check-deadline.ts";
import type { BrowserCheck } from "./desk-browser.ts";

const scopes = ["clean", "workaround"] as const;
type Dispatch = { type: "dispatch"; scope: Check; generation: number };
type Volunteer = { dispatch: (id: string, command: Dispatch) => boolean };
type Plan = {
  claim: string; member: string; id: string; command: Dispatch; deadline: number;
  status: "pending" | "denied" | "expired" | "approved" | "running" | "failed";
};

// Only the exclusive desk host runs these disposable, read-only fixtures.
// A durable result survives lost delivery. A process that died before
// persisting a result cannot deliver it later, so cancel its reservation.
export function recoverChecks(room: DurableRoom) {
  for (const scope of scopes) {
    const id = room.view().work[scope].operation;
    if (!id) continue;
    room.reconcile(id);
    if (room.view().work[scope].operation === id) {
      room.resolve(id, "cancelled");
      room.reconcile(id);
    }
  }
}

export function deskChecks(room: DurableRoom, principal: string, run: BrowserCheck,
  volunteer: (name: string) => Volunteer | undefined, notify: () => void, now = () => performance.now()) {
  const plans = new Map<Check, Plan>();
  const lifetime = new AbortController();
  let running: Promise<void> | undefined;
  let failure: Check | undefined;
  const current = (plan: Plan, view: View) => {
    const item = view.work[plan.command.scope];
    return item.phase === "held" && item.holder === plan.member && item.claim === plan.claim
      && item.generation === plan.command.generation;
  };
  const expire = (plan: Plan) => {
    if (plan.status === "pending" && now() >= plan.deadline) plan.status = "expired";
  };
  function review(claim: string) {
    if (running || lifetime.signal.aborted) return false;
    const view = room.view();
    const scope = scopes.find(key => view.work[key].claim === claim);
    if (!scope) return false;
    const { holder, phase, generation } = view.work[scope];
    if (!holder || phase !== "held" || plans.get(scope)?.claim === claim) return false;
    const member = volunteer(holder);
    if (!member) return false;
    const command: Dispatch = { type: "dispatch", scope, generation };
    // This first attempt must create a pending security request. The
    // signed grant never includes standing execution permission.
    if (member.dispatch(randomUUID(), command)) throw new Error("Unexpected standing grant");
    const pending = room.owner(holder, principal).pending().find(r => r.check === scope && r.generation === generation);
    if (!pending) return false;
    plans.set(scope, { member: holder, command, id: pending.id, claim, deadline: now() + 120_000, status: "pending" });
    return true;
  }
  async function dispatch(plan: Plan) {
    const { command, member } = plan;
    const { scope } = command;
    if (lifetime.signal.aborted) return;
    if (now() >= plan.deadline || !current(plan, room.view())
      || !volunteer(member)?.dispatch(plan.id, command)) {
      plan.status = "failed";
      return;
    }
    const operation = room.view().work[scope].operation;
    if (!operation) throw new Error("Missing operation");
    plan.status = "running";
    failure = undefined;
    notify();
    const signal = AbortSignal.any([lifetime.signal, AbortSignal.timeout(checkDeadlineMs)]);
    let verified = false;
    try {
      const result = await runBrowserCheck(run, scope, signal);
      verified = !signal.aborted && result === (scope === "clean" ? "empty-offline" : "cached-offline");
    } catch { /* Never infer an offline result from a browser failure. */ }
    if (lifetime.signal.aborted) return;
    if (!verified) failure = scope;
    room.resolve(operation, verified ? "completed" : "cancelled");
    room.reconcile(operation);
    notify();
  }
  function decide(id: string, answer: "allow-once" | "deny") {
    const plan = [...plans.values()].find(p => p.id === id);
    if (!plan || lifetime.signal.aborted || (answer !== "allow-once" && answer !== "deny")) return false;
    expire(plan);
    if (plan.status !== "pending" || !current(plan, room.view()) || (answer === "allow-once" && running)) return false;
    room.owner(plan.member, principal).decide(id, answer);
    if (answer === "deny") { plan.status = "denied"; return true; }
    plan.status = "approved";
    // A separate member attempt rechecks the connection after the owner
    // decision. A lost response is never retried as a new operation.
    running = Promise.resolve().then(() => dispatch(plan)).catch(() => {
      plan.status = "failed";
      failure = plan.command.scope;
    }).finally(() => { running = undefined; });
    return true;
  }
  return {
    review, decide,
    state(view: View) {
      const requests = scopes.flatMap(scope => {
        const item = view.work[scope];
        if (item.phase !== "held" || !item.holder || !item.claim || !volunteer(item.holder)) return [];
        const plan = plans.get(scope);
        const match = plan && current(plan, view) ? plan : undefined;
        if (match) expire(match);
        return [{ scope, claim: item.claim, member: item.holder, generation: item.generation,
          status: match?.status ?? "ready", id: match?.status === "pending" ? match.id : undefined }];
      });
      return { requests, busy: !!running, failure };
    },
    idle: () => running,
    close: () => lifetime.abort(),
  };
}
