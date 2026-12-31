import { randomUUID } from "node:crypto";
import { zcodeCompletion } from "../src/magpie.ts";
import { canExport } from "../src/security.ts";
import { inspectInstallation } from "./client-installation.ts";
import { syntheticTurn, type Runtime } from "./local-runtime.ts";

type Turn = (client: Runtime, question: string, signal: AbortSignal) => Promise<string>;
export type PersonalOptions = { available?: (client: Runtime) => boolean; turn?: Turn };

export function travelTurn(tracking?: { begin(): (id: string) => void }): Turn {
  return (client, question, signal) => syntheticTurn(client, question, signal, (prompt, active) => {
    if (!canExport(prompt)) throw new Error("Blocked outbound question");
    return zcodeCompletion(prompt, active, undefined, undefined, tracking, "none");
  });
}

function question(finish: string) {
  return "Fictional rehearsal ends at " + finish + ". Walk exactly 10 minutes to the station. "
    + "Today's only trains leave at 18:55 and 19:20. Arrival exactly at departure is allowed. "
    + "Return station arrival and earliest catchable train in 24-hour time, separated by a single |. "
    + "If neither train is possible use NONE for the train. Reply only HH:MM|HH:MM or HH:MM|NONE.";
}

// No fallback answer. A displayed itinerary requires a matching client reply.
function verify(finish: string, reply: string) {
  const minutes = Number(finish.slice(0, 2)) * 60 + Number(finish.slice(3)) + 10;
  const arrival = Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0");
  const train = ["18:55", "19:20"].find(time => time >= arrival) ?? null;
  return reply.trim() === arrival + "|" + (train ?? "NONE") ? { finish, arrival, train } : null;
}

type Trip = NonNullable<ReturnType<typeof verify>>;
type Status = "empty" | "ready" | "pending" | "answered" | "declined" | "revoked" | "failed" | "invalid" | "timeout";

export function personalWorkspace({
  available = client => process.platform === "darwin" && inspectInstallation(client) === "found",
  turn = travelTurn(),
}: PersonalOptions = {}) {
  let version = randomUUID();
  let grant: string | null = null;
  let status: Status = "empty";
  let client: Runtime | null = null;
  let finish = "18:40";
  let previous: Trip | null = null, trip: Trip | null = null;
  let pending: AbortController | undefined;
  let elapsed: number | null = null;
  const clients = { hermes: available("hermes"), openclaw: available("openclaw") };

  function change(next: Status) {
    version = randomUUID();
    status = next;
  }

  function revoke() {
    const active = pending;
    pending = undefined;
    grant = null;
    client = null;
    previous = trip = null;
    finish = "18:40";
    elapsed = null;
    change("revoked");
    active?.abort();
  }

  function ask(runtime: Runtime, input: string) {
    const active = pending = new AbortController();
    const start = performance.now();
    if (trip) previous = trip;
    trip = null;
    finish = input;
    elapsed = null;
    change("pending");
    function complete(next: Status, result: Trip | null = null) {
      // Revocation, expiry or another grant always wins over a late reply.
      if (pending !== active) return;
      clearTimeout(timer);
      pending = undefined;
      elapsed = Math.round(performance.now() - start);
      const expired = elapsed >= 30_000 || next === "timeout";
      trip = expired ? null : result;
      change(expired ? "timeout" : next);
      if (expired) active.abort();
    }
    const timer = setTimeout(() => complete("timeout"), 30_000);
    active.signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
    void (async () => {
      try {
        const result = verify(input, await turn(runtime, question(input), active.signal));
        complete(result ? "answered" : "invalid", result);
      } catch { complete("failed"); }
    })();
  }

  function apply(payload: Record<string, unknown>) {
    const { action, client: selected, finish: input } = payload;
    const size = Object.keys(payload).length;
    if (action === "state" && size === 1) return true;
    if (action === "revoke" && size === 2 && grant && payload.grant === grant) {
      revoke();
      return true;
    }
    if (version !== payload.version) return false;
    if (action === "connect" && size === 3 && !client
      && (selected === "hermes" || selected === "openclaw") && clients[selected]) {
      grant = randomUUID();
      client = selected;
      change("ready");
    } else if (action === "ask" && size === 3 && client && !pending
      && typeof input === "string" && /^1[89]:[0-5]\d$/.test(input)) {
      ask(client, input);
    } else if (action === "decline" && size === 2 && status === "answered") {
      change("declined");
    } else return false;
    return true;
  }
  return { apply, close: revoke, state: () => ({ version, grant, clients, status, client, finish, trip, previous, elapsed }) };
}

export type PersonalState = ReturnType<ReturnType<typeof personalWorkspace>["state"]>;
