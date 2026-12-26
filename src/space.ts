import type { AttentionPermit, Backend } from "./inner-world.ts";
import { Sandbox, runs, type Check } from "./sandbox.ts";

export type Scope = "draft" | Check;
type Phase = "open" | "held" | "in-flight" | "unknown" | "verified";
interface Work {
  phase: Phase;
  generation: number;
  holder?: string;
  claim?: string;
  operation?: string;
  due?: number;
}

export const goal = "Can we say the app works offline? Draft one sentence. Don't publish it.";
export const qualified = "After the initial online setup, you can use the app offline.";
export const broad = "The app works offline.";

export interface Grant {
  runs: number;
  modelCalls: number;
  backends: readonly Backend[];
  reminder?: { check: Check; until: number };
}

export interface PublicEvent {
  id: string;
  type: string;
  actor: string;
  minute: number;
  message: string;
  mention?: string;
  scope?: Scope;
  sources?: string[];
  automatic?: boolean;
}

export interface View {
  events: PublicEvent[];
  work: Record<Scope, Work>;
  draft?: { version: number; text: string; sources: string[]; disputed: boolean };
  accepted?: number;
}

export type Command =
  | { type: "claim"; scope: Scope; generation: number }
  | { type: "release"; scope: Scope; generation: number }
  | { type: "dispatch"; scope: Check; generation: number }
  | { type: "invite"; peer: string }
  | { type: "counter" | "decline" | "clarify" }
  | { type: "request"; scope: Check }
  | { type: "challenge"; version: number }
  | { type: "draft"; text: typeof broad | typeof qualified; sources: string[] };

export interface MemberPort {
  name: string;
  read(): View;
  send(command: Command): PublicEvent;
  prepare(command: Command): () => PublicEvent;
  prepareReminder(requestId: string): () => PublicEvent;
  permit(): AttentionPermit;
  pause(): void;
  resume(): void;
  leave(): void;
}

interface Binding {
  name: string;
  active: "joined" | "paused" | "left";
  version: number;
  grant: Grant;
  spent: number;
  reserved: number;
  calls: number;
}

const open = (generation = 0): Work => ({ phase: "open", generation });
const expected = {
  draft: "draft one sentence",
  clean: "check first use with an empty cache",
  workaround: "check offline use after online setup",
};

function checkGrant(grant: Grant): Grant {
  if (![grant.runs, grant.modelCalls].every(n => Number.isSafeInteger(n) && n >= 0)) {
    throw new Error("Invalid limits");
  }
  return structuredClone(grant);
}

/**
 * Single writer for one synthetic goal. Transitions never await external calls.
 * The host retains this object. Members only receive their own bound port.
 */
export class Space {
  readonly #state: View = { events: [], work: { draft: open(), clean: open(), workaround: open() } };
  readonly #members = new Map<string, Binding>();
  readonly #pending = new Map<string, { check: Check; payer: Binding }>();
  readonly #sandbox: Sandbox;
  readonly #requester: string;
  #minute = 0;

  constructor(requester: string, sandbox: Sandbox) {
    this.#requester = requester;
    this.#sandbox = sandbox;
    this.#record(requester, "goal.opened", goal, { sources: ["run/41"] });
  }

  view(): View {
    return structuredClone(this.#state);
  }

  #record(actor: string, type: string, message: string, details: Partial<PublicEvent> = {}) {
    const event = { ...details, actor, type, message, minute: this.#minute, id: "e" + (this.#state.events.length + 1) };
    this.#state.events.push(event);
    return structuredClone(event);
  }

  join(name: string, grant: Grant) {
    if (!name.trim() || this.#members.has(name) || [this.#requester, "Journal", "Timer", "Sandbox"].includes(name)) {
      throw new Error("Invalid or duplicate member");
    }
    const binding: Binding = {
      name, active: "joined", version: 1, grant: checkGrant(grant), spent: 0, reserved: 0, calls: 0,
    };
    this.#members.set(name, binding);
    const valid = (version: number) => binding.active === "joined" && binding.version === version;
    const requireLive = (version: number) => {
      if (!valid(version)) throw new Error("Inactive or stale membership");
    };
    const suspend = (state: "paused" | "left") => {
      if (binding.active === "left") throw new Error("Membership ended");
      binding.active = state;
      binding.version++;
      for (const scope of Object.keys(this.#state.work) as Scope[]) {
        if (this.#state.work[scope].holder === name) this.#release(scope);
      }
    };

    const prepare = (command: Command) => {
      const version = binding.version;
      requireLive(version);
      const copy = structuredClone(command);
      let result: PublicEvent | undefined;
      return () => {
        requireLive(version);
        result ??= this.#apply(binding, copy);
        return structuredClone(result);
      };
    };
    const member: MemberPort = {
      name, prepare,
      read: () => { requireLive(binding.version); return this.view(); },
      send: command => prepare(command)(),
      prepareReminder: id => {
        const version = binding.version;
        requireLive(version);
        const request = this.#state.events.find(e => e.id === id && e.type === "work.requested");
        if (!request?.scope || request.scope === "draft") throw new Error("Missing request");
        const check = request.scope;
        const claim = this.#state.work[check].claim;
        return () => {
          requireLive(version);
          const rule = binding.grant.reminder;
          const held = this.#state.work[check];
          if (!rule || rule.check !== check || !(rule.until > this.#minute)) throw new Error("Reminder denied");
          if (!claim || claim !== held.claim || held.phase !== "held"
            || Number(claim.slice(1)) >= Number(id.slice(1))) throw new Error("Conflict expired");
          if (this.#state.events.some(e => e.type === "thread.reminded"
            && e.sources?.[0] === id && e.sources[1] === claim)) throw new Error("Already reminded");
          return this.#record(name, "thread.reminded",
            `${held.holder} already holds the ${check} check. Review at minute ${held.due}.`,
            { scope: check, sources: [id, claim], automatic: true });
        };
      },
      permit: () => {
        const version = binding.version;
        return {
          valid: () => valid(version),
          reserve: backend => {
            if (!valid(version) || !binding.grant.backends.includes(backend)
              || binding.calls >= binding.grant.modelCalls) return false;
            binding.calls++;
            return true;
          },
        };
      },
      pause: () => suspend("paused"),
      resume: () => {
        if (binding.active !== "paused") throw new Error("Cannot resume");
        binding.active = "joined";
        binding.version++;
      },
      leave: () => suspend("left"),
    };
    // The host hands out the two handles separately. They never enter a room event.
    const owner = {
      revise: (next: Grant) => {
        if (binding.active === "left") throw new Error("Membership ended");
        binding.grant = checkGrant(next);
        binding.version++;
      },
      revoke: () => suspend("left"),
      usage: () => ({ spent: binding.spent, reserved: binding.reserved, calls: binding.calls }),
    };
    return { member, owner };
  }

  #release(scope: Scope) {
    const work = this.#state.work[scope];
    if (work.operation) {
      work.phase = "unknown";
      delete work.holder;
      this.#record("Journal", "work.unknown", "Receipt missing. Hold the slot for reconciliation.", { scope });
    } else {
      this.#state.work[scope] = open(work.generation);
      this.#record("Journal", "work.open", `Open to volunteers to ${expected[scope]}.`, { scope });
    }
  }

  #apply(member: Binding, cmd: Command): PublicEvent {
    const actor = member.name;
    const { work, draft, events } = this.#state;
    switch (cmd.type) {
      case "claim": {
        const scope = cmd.scope;
        const item = work[scope];
        if (item.phase !== "open" || cmd.generation !== item.generation) throw new Error("Occupied or stale");
        const due = this.#minute + (scope === "draft" ? 10 : 5);
        const event = this.#record(actor, "work.claimed",
          `I will ${expected[scope]}. Review at minute ${due}.`, { scope });
        work[scope] = { phase: "held", generation: cmd.generation + 1, holder: actor, due, claim: event.id };
        return event;
      }
      case "release":
      case "dispatch": {
        const scope = cmd.scope;
        const item = work[scope];
        if (item.phase !== "held" || item.holder !== actor || item.generation !== cmd.generation) {
          throw new Error("Current holder required");
        }
        if (cmd.type === "release") {
          this.#release(scope);
          return structuredClone(events.at(-1)!);
        }
        if (member.spent + member.reserved >= member.grant.runs) throw new Error("Run limit");
        const check = cmd.scope;
        const id = (check === "clean" ? "c" : "w") + item.generation;
        this.#sandbox.dispatch(id, check);
        this.#pending.set(id, { check, payer: member });
        member.reserved++;
        item.operation = id;
        item.phase = "in-flight";
        return this.#record(actor, "sandbox.dispatched", `Requested ${id}.`, { scope, sources: [item.claim!] });
      }
      case "request":
        return this.#record(actor, "work.requested", `Can someone ${expected[cmd.scope]}?`, { scope: cmd.scope });
      case "invite":
        if (this.#members.get(cmd.peer)?.active !== "joined") throw new Error("Unknown peer");
        return this.#record(actor, "work.invited", `@${cmd.peer}, could you check first use and later use?`,
          { mention: cmd.peer });
      case "counter":
        return this.#record(actor, "work.countered", "I can check first use. Later use is still open.");
      case "decline":
        return this.#record(actor, "work.declined", "I will pass on this request.");
      case "clarify":
        if (events.some(e => e.type === "goal.question")) throw new Error("Already asked");
        return this.#record(actor, "goal.question", "Would a draft describing the uncertainty be useful?");
      case "challenge":
        if (!draft || draft.version !== cmd.version || draft.text !== broad || draft.disputed
          || work.clean.phase !== "verified") throw new Error("No new contradiction");
        draft.disputed = true;
        delete this.#state.accepted;
        return this.#record(actor, "draft.challenged", "First use needs a connection.", { sources: ["run/42"] });
      case "draft": {
        if (work.draft.holder !== actor) throw new Error("Draft holder required");
        const supported = cmd.text === qualified;
        const required = supported ? ["run/42", "run/43"] : ["run/41"];
        if ((!supported && cmd.text !== broad) || required.length !== cmd.sources.length
          || !required.every(ref => cmd.sources.includes(ref))
          || (supported && (work.clean.phase !== "verified" || work.workaround.phase !== "verified"))) {
          throw new Error("Unsupported source");
        }
        const version = (draft?.version ?? 0) + 1;
        this.#state.draft = { version, text: cmd.text, sources: required, disputed: !supported && work.clean.phase === "verified" };
        delete this.#state.accepted;
        return this.#record(actor, "draft.submitted", `v${version} — ${cmd.text}`, { sources: required });
      }
      default:
        throw new Error("Unknown command");
    }
  }

  review(minute: number) {
    if (!Number.isSafeInteger(minute) || minute <= this.#minute) throw new Error("Time must advance");
    this.#minute = minute;
    for (const scope of Object.keys(this.#state.work) as Scope[]) {
      const item = this.#state.work[scope];
      if (item.holder && item.due !== undefined && item.due <= minute) this.#release(scope);
    }
    const unknown = [...this.#pending.values()]
      .some(({ check }) => this.#state.work[check].phase === "unknown");
    if (!this.#state.accepted) this.#record("Timer", "goal.review",
      unknown ? "Receipt still missing." : `Goal still open after ${minute} minutes.`);
  }

  /** Only the independent sandbox can supply the result. Repeated lookups settle at most once. */
  reconcile(id: string): void {
    const pending = this.#pending.get(id);
    if (!pending) return;
    const { check, payer } = pending;
    const outcome = this.#sandbox.lookup(id, check);
    if (outcome === "pending") {
      if (this.#state.work[check].phase !== "unknown") this.#release(check);
      return;
    }
    this.#pending.delete(id);
    payer.reserved--;
    const item = this.#state.work[check];
    delete item.operation;
    if (outcome === "cancelled") {
      this.#release(check);
      return;
    }
    payer.spent++;
    this.#state.work[check] = { generation: item.generation, phase: "verified" };
    const run = runs[check];
    this.#record("Sandbox", "sandbox.observed", run.observation, { scope: check, sources: [run.ref] });
  }

  accept(requester: string, version: number): void {
    const { draft } = this.#state;
    if (requester !== this.#requester || !draft || version !== draft.version || draft.disputed
      || draft.text !== qualified || this.#state.accepted) throw new Error("Review failed");
    this.#state.accepted = version;
    this.#record(requester, "draft.accepted", `Accepted v${version}. No publication.`, { sources: draft.sources });
  }
}
