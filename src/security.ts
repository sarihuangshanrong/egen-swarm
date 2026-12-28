import { randomUUID } from "node:crypto";
import type { Backend } from "./inner-world.ts";
import type { Check } from "./sandbox.ts";
import type { Command } from "./space.ts";

export const actions = [
  "claim", "release", "dispatch", "invite", "counter", "decline", "clarify",
  "request", "challenge", "draft", "remind",
] as const satisfies readonly (Command["type"] | "remind")[];
Object.freeze(actions);
// An existing work-thread grant must never opt a member into sharing across goals.
export type Action = typeof actions[number] | "share" | "gather" | "disclose";
const isAction = (value: Action) => value === "share" || value === "gather" || value === "disclose" || actions.includes(value);

export interface SpacePolicy {
  deny?: readonly Action[];
  denyBackends?: readonly Backend[];
  postsPerMinute?: number;
}

const isBackend = (value: unknown) => value === "local" || value === "remote" || value === "jev";

export function validatePolicy(input: SpacePolicy): SpacePolicy {
  const policy = structuredClone(input);
  if (!policy || Object.keys(policy).some(k => !["deny", "denyBackends", "postsPerMinute"].includes(k))
    || (policy.deny !== undefined && (!Array.isArray(policy.deny) || !policy.deny.every(isAction)))
    || (policy.denyBackends !== undefined && (!Array.isArray(policy.denyBackends) || !policy.denyBackends.every(isBackend)))
    || (policy.postsPerMinute !== undefined && (!Number.isSafeInteger(policy.postsPerMinute) || policy.postsPerMinute < 0))) {
    throw new Error("Invalid space policy");
  }
  return policy;
}

export interface Grant {
  actions: readonly Action[];
  /** If omitted, dispatch requires a one-time owner decision. */
  execution?: "ask" | "allow";
  runs: number;
  modelCalls: number;
  backends: readonly Backend[];
  /** Maximum public count of cache-free environments. No private examples. */
  cleanEnvironments?: number;
  reminder?: { check: Check; until: number };
}

const isCheck = (value: unknown): value is Check => value === "clean" || value === "workaround";

export function validateGrant(input: Grant): Grant {
  const g = structuredClone(input);
  if (!g || Object.keys(g).some(k => !["actions", "execution", "runs", "modelCalls", "backends", "reminder", "cleanEnvironments"].includes(k))
    || ![g.runs, g.modelCalls].every(n => Number.isSafeInteger(n) && n >= 0)
    || !Array.isArray(g.actions) || !g.actions.every(isAction)
    || !Array.isArray(g.backends) || !g.backends.every(isBackend)
    || (g.cleanEnvironments !== undefined && (!Number.isSafeInteger(g.cleanEnvironments)
      || g.cleanEnvironments < 0 || g.cleanEnvironments > 1000))
    || (g.execution !== undefined && g.execution !== "ask" && g.execution !== "allow")
    || (g.reminder !== undefined && (!isCheck(g.reminder?.check) || !Number.isSafeInteger(g.reminder.until)
      || Object.keys(g.reminder).some(k => !["check", "until"].includes(k))))) {
    throw new Error("Invalid grant");
  }
  return g;
}

/** The wire surface is smaller than the host's API. Extra authority fields are never accepted. */
export function validCommand(c: Command): boolean {
  if (!c || typeof c !== "object" || Object.getPrototypeOf(c) !== Object.prototype) return false;
  const keys = (...fields: string[]) => Object.keys(c).length === fields.length + 1
    && ["type", ...fields].every(key => Object.hasOwn(c, key));
  switch (c.type) {
    case "dispatch":
    case "claim":
    case "release":
      return keys("scope", "generation") && Number.isSafeInteger(c.generation) && c.generation >= 0
        && (isCheck(c.scope) || (c.type !== "dispatch" && c.scope === "draft"));
    case "invite": return keys("peer") && typeof c.peer === "string";
    case "request": return keys("scope") && (isCheck(c.scope) || c.scope === "draft");
    case "challenge": return keys("version") && Number.isSafeInteger(c.version) && c.version > 0;
    case "draft": return keys("text", "sources") && typeof c.text === "string"
      && Array.isArray(c.sources) && c.sources.length <= 2 && c.sources.every(v => typeof v === "string");
    case "decline":
    case "clarify":
    case "counter": return keys();
    default: return false;
  }
}

/** Defense in depth for a few high-signal credential shapes. Explicit authorization is still required. */
export function canExport(text: string): boolean {
  const normalized = text.normalize("NFKC");
  return !/\p{Cf}|\p{Cc}/u.test(normalized.replace(/[\n\r\t]/g, ""))
    && !/(?:\bbearer\s+\S+|-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:api[ _-]?key|password|secret|token)\b["']?\s*[:=]\s*\S|\b(?:gh[pousr]_|github_pat_|sk-)[\w-]{12,})/i.test(normalized);
}

export type SecurityReason = "policy_denied" | "malformed" | "rate_limited" | "approval_required"
  | "approved_once" | "owner_declined" | "approval_denied" | "approval_expired" | "consumed" | "invalidated"
  | "backend_denied" | "budget_denied" | "disclosure_blocked" | "stale_binding";

export class SecurityError extends Error {
  readonly reason: SecurityReason;
  constructor(reason: SecurityReason) {
    super(reason);
    this.reason = reason;
  }
}

interface Request {
  id: string;
  check: Check;
  generation: number;
  bindingVersion: number;
  expiresAt: number;
  state: "pending" | "approved" | "denied";
}

interface Audit {
  minute: number;
  action: Action | "model" | "binding" | "input";
  reason: SecurityReason;
}

export interface SecurityState {
  requests: Request[];
  audit: Audit[];
  minute: number;
  posts: number;
}

/** One instance per binding. It cannot select a worker, edit a grant or call a tool. */
export class MemberSecurity {
  readonly #policy: SpacePolicy;
  readonly #requests = new Map<Check, Request>();
  readonly #audit: Audit[] = [];
  #minute = -1;
  #posts = 0;

  constructor(policy: SpacePolicy, saved?: SecurityState) {
    this.#policy = validatePolicy(policy);
    if (!saved) return;
    for (const request of saved.requests) this.#requests.set(request.check, { ...request });
    this.#audit.push(...structuredClone(saved.audit));
    this.#minute = saved.minute;
    this.#posts = saved.posts;
  }

  checkpoint(): SecurityState {
    return structuredClone({
      requests: [...this.#requests.values()], audit: this.#audit, minute: this.#minute, posts: this.#posts,
    });
  }

  audit(): Audit[] {
    return structuredClone(this.#audit);
  }

  record(minute: number, action: Audit["action"], reason: SecurityReason) {
    if (this.#audit.length === 64) this.#audit.shift();
    this.#audit.push({ minute, action, reason });
  }

  block(minute: number, action: Audit["action"], reason: SecurityReason): never {
    this.record(minute, action, reason);
    throw new SecurityError(reason);
  }

  backendAllowed(backend: Backend, grant: Grant) {
    return grant.backends.includes(backend) && !this.#policy.denyBackends?.includes(backend);
  }

  authorize(action: Action, grant: Grant, minute: number) {
    if (!grant.actions.includes(action) || this.#policy.deny?.includes(action)) {
      this.block(minute, action, "policy_denied");
    }
    if (minute !== this.#minute) {
      this.#minute = minute;
      this.#posts = 0;
    }
    if (action !== "release" && action !== "dispatch" && this.#posts >= (this.#policy.postsPerMinute ?? 8)) {
      this.block(minute, action, "rate_limited");
    }
  }

  posted(action: Action) {
    if (action !== "release" && action !== "dispatch") this.#posts++;
  }

  pending(minute: number) {
    return structuredClone([...this.#requests.values()].filter(r => r.state === "pending" && minute < r.expiresAt));
  }

  decide(id: string, answer: "allow-once" | "deny", minute: number) {
    const request = [...this.#requests.values()].find(r => r.id === id);
    if (!request || request.state !== "pending" || minute >= request.expiresAt) {
      this.block(minute, "dispatch", "approval_expired");
    }
    request.state = answer === "allow-once" ? "approved" : "denied";
    this.record(minute, "dispatch", request.state === "approved" ? "approved_once" : "owner_declined");
  }

  checkDispatch(check: Check, generation: number, bindingVersion: number, minute: number, due: number) {
    const old = this.#requests.get(check);
    if (!old || old.bindingVersion !== bindingVersion || old.generation !== generation) {
      this.#requests.set(check, {
        id: randomUUID(), check, generation, bindingVersion, state: "pending", expiresAt: Math.min(minute + 2, due),
      });
      this.block(minute, "dispatch", "approval_required");
    }
    if (minute >= old.expiresAt) this.block(minute, "dispatch", "approval_expired");
    if (old.state !== "approved") {
      this.block(minute, "dispatch", old.state === "denied" ? "approval_denied" : "approval_required");
    }
  }

  consumed(check: Check, minute: number) {
    if (this.#requests.delete(check)) this.record(minute, "dispatch", "consumed");
  }

  invalidate(minute: number, scope?: Check) {
    for (const key of this.#requests.keys()) {
      if (scope && key !== scope) continue;
      this.#requests.delete(key);
      this.record(minute, "dispatch", "invalidated");
    }
  }
}
