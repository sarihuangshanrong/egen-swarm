import type { AttentionPermit } from "./inner-world.ts";
import { Sandbox, runs, type Check } from "./sandbox.ts";
import { MemberSecurity, validateGrant, validatePolicy, validCommand, type Grant, type SecurityState, type SpacePolicy } from "./security.ts";

export type { Grant } from "./security.ts";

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

// A clarification expires with the draft commitment or the check opening.
// Cite only an observation already visible to both members.
export function evidenceGap({ work, draft, events, accepted }: View) {
  if (accepted || work.draft.phase !== "held") return;
  const scope = !draft && work.clean.phase === "open" ? "clean"
    : draft?.disputed && work.clean.phase === "verified" && work.workaround.phase === "open" ? "workaround" : undefined;
  if (!scope) return;
  const latest = events.findLast(e => e.id === work.draft.claim || (e.scope === scope
    && (e.type === "work.open" || e.type === "goal.evidence")));
  return { scope, after: events.at(-1)!.id, requested: latest?.type === "goal.evidence" } as const;
}

export type Command =
  | { type: "claim"; scope: Scope; generation: number }
  | { type: "release"; scope: Scope; generation: number }
  | { type: "dispatch"; scope: Check; generation: number }
  | { type: "invite"; peer: string }
  | { type: "counter" | "decline" | "clarify" }
  | { type: "request"; scope: Scope }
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
  security: MemberSecurity;
  disclosedClean?: number;
  disclosureRevision?: number;
}

/** Trusted host state only. Public events are kept separately in sequence order. */
export interface RoomState {
  projection: Omit<View, "events">;
  members: (Omit<Binding, "security"> & { security: SecurityState })[];
  pending: { operation: string; check: Check; payer: string }[];
  minute: number;
}

const open = (generation = 0): Work => ({ phase: "open", generation });
const expected = {
  draft: "draft one sentence",
  clean: "check first use with an empty cache",
  workaround: "check offline use after online setup",
};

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
  readonly #policy: SpacePolicy;
  #minute = 0;

  constructor(requester: string, sandbox: Sandbox, policy: SpacePolicy = {}) {
    this.#policy = validatePolicy(policy);
    this.#requester = requester;
    this.#sandbox = sandbox;
    this.#record(requester, "goal.opened", goal, { sources: ["run/41"] });
  }

  checkpoint(): RoomState {
    const { work, draft, accepted } = this.#state;
    return structuredClone({
      projection: { work, draft, accepted }, minute: this.#minute,
      members: [...this.#members.values()].map(b => ({ ...b, security: b.security.checkpoint() })),
      pending: [...this.#pending].map(([operation, task]) => ({
        operation, check: task.check, payer: task.payer.name,
      })),
    });
  }

  static recover(requester: string, receiver: Sandbox, policy: SpacePolicy, saved: RoomState, events: PublicEvent[]) {
    const room = new Space(requester, receiver, policy);
    Object.assign(room.#state, structuredClone(saved.projection), { events: structuredClone(events) });
    room.#minute = saved.minute;
    for (const entry of saved.members) {
      room.#members.set(entry.name, { ...entry, grant: validateGrant(entry.grant),
        security: new MemberSecurity(policy, entry.security) });
    }
    for (const { operation, check, payer } of saved.pending) {
      const binding = room.#members.get(payer);
      if (!binding || binding.reserved < 1 || room.#state.work[check].operation !== operation) {
        throw new Error("Inconsistent reservation");
      }
      room.#pending.set(operation, { check, payer: binding });
    }
    return room;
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
    if (!/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,47}$/u.test(name)
      || [this.#requester, "Journal", "Timer", "Sandbox", ...this.#members.keys()]
        .some(id => id.normalize("NFKC").toLowerCase() === name.normalize("NFKC").toLowerCase())) {
      throw new Error("Invalid or duplicate member");
    }
    const security = new MemberSecurity(this.#policy);
    const binding: Binding = {
      name, active: "joined", version: 1, grant: validateGrant(grant), spent: 0, reserved: 0, calls: 0, security,
    };
    this.#members.set(name, binding);
    return this.handles(name);
  }

  /** Only the trusted host can reissue handles after restoring a binding. */
  handles(name: string) {
    const binding = this.#members.get(name);
    if (!binding) throw new Error("Unknown membership");
    const { security } = binding;
    const valid = (version: number) => binding.active === "joined" && binding.version === version;
    const requireLive = (version: number) => {
      if (!valid(version)) {
        security.record(this.#minute, "binding", "stale_binding");
        throw new Error("Inactive or stale membership");
      }
    };
    const clearDisclosure = () => {
      delete binding.disclosedClean;
      binding.disclosureRevision = (binding.disclosureRevision ?? 0) + 1;
    };
    const suspend = (state: "paused" | "left") => {
      if (binding.active === "left") throw new Error("Membership ended");
      clearDisclosure();
      binding.active = state;
      binding.version++;
      security.invalidate(this.#minute);
      for (const scope of Object.keys(this.#state.work) as Scope[]) {
        if (this.#state.work[scope].holder === name) this.#release(scope);
      }
    };

    const prepare = (command: Command) => {
      const version = binding.version;
      requireLive(version);
      const copy = structuredClone(command);
      if (!validCommand(copy)) security.block(this.#minute, "input", "malformed");
      let result: PublicEvent | undefined;
      return () => {
        requireLive(version);
        if (!result) {
          security.authorize(copy.type, binding.grant, this.#minute);
          result = this.#apply(binding, copy);
          security.posted(copy.type);
        }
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
          security.authorize("remind", binding.grant, this.#minute);
          const rule = binding.grant.reminder;
          const held = this.#state.work[check];
          if (!rule || rule.check !== check || !(rule.until > this.#minute)) throw new Error("Reminder denied");
          if (!claim || claim !== held.claim || held.phase !== "held"
            || Number(claim.slice(1)) >= Number(id.slice(1))) throw new Error("Conflict expired");
          if (this.#state.events.some(e => e.type === "thread.reminded"
            && e.sources?.[0] === id && e.sources[1] === claim)) throw new Error("Already reminded");
          security.posted("remind");
          return this.#record(name, "thread.reminded",
            `${held.holder} already holds the ${check} check. Review at minute ${held.due}.`,
            { scope: check, sources: [id, claim], automatic: true });
        };
      },
      permit: () => {
        const version = binding.version;
        return {
          valid: () => valid(version),
          blocked: () => security.record(this.#minute, "model", "disclosure_blocked"),
          reserve: backend => {
            if (!valid(version) || !security.backendAllowed(backend, binding.grant)) {
              security.record(this.#minute, "model", "backend_denied");
              return false;
            }
            if (binding.calls >= binding.grant.modelCalls) {
              security.record(this.#minute, "model", "budget_denied");
              return false;
            }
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
      grant: () => structuredClone(binding.grant),
      revise: (next: Grant) => {
        if (binding.active === "left") throw new Error("Membership ended");
        binding.grant = validateGrant(next);
        clearDisclosure();
        security.invalidate(this.#minute);
        binding.version++;
      },
      revoke: () => suspend("left"),
      pending: () => security.pending(this.#minute),
      decide: (id: string, answer: "allow-once" | "deny") => security.decide(id, answer, this.#minute),
      audit: () => security.audit(),
      usage: () => ({ spent: binding.spent, reserved: binding.reserved, calls: binding.calls }),
    };
    const authorizeShare = (action: "share" | "gather" = "share") => {
      requireLive(binding.version);
      security.authorize(action, binding.grant, this.#minute);
      security.posted(action);
    };
    const coverage = () => {
      requireLive(binding.version);
      const { work, accepted } = this.#state;
      const disclosed = [...this.#members.values()].flatMap(m => m.active === "joined" && m.disclosedClean
        ? [{ actor: m.name, clean: m.disclosedClean }] : []);
      return { minute: this.#minute, self: name, revision: binding.disclosureRevision ?? 0,
        clean: work.clean.phase, draft: work.draft.phase, accepted: !!accepted, disclosed };
    };
    const disclose = (revision: number, clean: number) => {
      requireLive(binding.version);
      if (revision !== (binding.disclosureRevision ?? 0) || !Number.isSafeInteger(clean) || clean < 0) {
        throw new Error("Invalid disclosure");
      }
      // Withdrawal must remain available even at the posting limit.
      if (!clean) {
        if (!binding.disclosedClean) throw new Error("No disclosure");
        clearDisclosure();
      } else {
        security.authorize("disclose", binding.grant, this.#minute);
        if (clean > (binding.grant.cleanEnvironments ?? 0)) security.block(this.#minute, "disclose", "policy_denied");
        clearDisclosure();
        binding.disclosedClean = clean;
        security.posted("disclose");
      }
      return coverage();
    };
    return { member, owner, version: binding.version, authorizeShare, coverage, disclose };
  }

  #release(scope: Scope) {
    const work = this.#state.work[scope];
    if (scope !== "draft" && work.holder) {
      this.#members.get(work.holder)?.security.invalidate(this.#minute, scope);
    }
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
        if (member.spent + member.reserved >= member.grant.runs) {
          member.security.record(this.#minute, "dispatch", "budget_denied");
          throw new Error("Run limit");
        }
        const check = cmd.scope;
        if (member.grant.execution !== "allow") {
          member.security.checkDispatch(check, item.generation, member.version, this.#minute, item.due!);
        }
        const id = (check === "clean" ? "c" : "w") + item.generation;
        this.#sandbox.dispatch(id, check);
        member.security.consumed(check, this.#minute);
        this.#pending.set(id, { check, payer: member });
        member.reserved++;
        item.operation = id;
        item.phase = "in-flight";
        return this.#record(actor, "sandbox.dispatched", `Requested ${id}.`, { scope, sources: [item.claim!] });
      }
      case "request":
        if (cmd.scope === "draft" && (draft || work.draft.phase !== "open"
          || work.clean.phase !== "verified" || work.workaround.phase !== "verified")) throw new Error("Draft unavailable");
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

  requestEvidence(requester: string, after: string) {
    const gap = evidenceGap(this.#state);
    if (requester !== this.#requester || !gap || gap.requested || gap.after !== after) {
      throw new Error("No current evidence gap");
    }
    const first = gap.scope === "clean";
    this.#record(requester, "goal.evidence", first
      ? "Run/41 used cached files. Can anyone check first launch with an empty cache?"
      : "Run/42 only covers first launch. Can anyone check offline use after online setup?",
      { scope: gap.scope, sources: [first ? "run/41" : "run/42"] });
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
