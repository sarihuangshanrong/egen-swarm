import { randomBytes, timingSafeEqual, verify, type KeyObject } from "node:crypto";
import type { CheckHistory, HistoryHead } from "./check-history.ts";
import type { CheckResult, CheckTarget } from "./check-evidence.ts";
import type { DurableRoom } from "./durable-room.ts";
import type { ReviewOwners } from "./review-owners.ts";
import type { InspectionJournal } from "./inspection-journal.ts";
import { memberChannel } from "./member-channel.ts";

// One instance per admitted local adapter. Only the trusted host holds this object.
// Send the initial ticket privately. Never accept a name or grant from a reconnect.
function connection<T>(check: () => unknown, handle: (message: unknown) => T, onClose?: () => void) {
  const next = () => randomBytes(32).toString("hex");
  let pending = next();
  let active: symbol | undefined;

  function connect(ticket: unknown) {
    if (typeof ticket !== "string" || ticket.length !== 64 || !/^[0-9a-f]+$/.test(ticket)
      || !timingSafeEqual(Buffer.from(ticket), Buffer.from(pending))) return;
    // Recheck the original version even if the room now has a newer valid grant.
    try { check(); } catch { return; }
    const session = Symbol();
    pending = next();
    if (active) onClose?.();
    active = session;
    return {
      ticket: pending,
      request: (message: unknown): T | { type: "refused" } => active === session ? handle(message) : { type: "refused" },
      close: () => {
        if (active !== session) return;
        active = undefined;
        onClose?.();
      },
    };
  }
  return { ticket: pending, connect };
}

export function localAdapter(port: ReturnType<DurableRoom["member"]>) {
  const client = port.client();
  return connection(client.connect, memberChannel(client));
}

type ApprovalPort = ReturnType<DurableRoom["approvals"]>;
type ApprovalReply =
  | { type: "pending"; requests: ReturnType<ApprovalPort["pending"]> }
  | { type: "decided" }
  | { type: "refused" };

export function approvalAdapter(room: DurableRoom, member: string, principal: string) {
  return approvalConnection(room.approvals(member, principal));
}

// In a roster-bound room a ticket-only adapter cannot be constructed.
// Require proof on every connection, including replacement and reconnect.
export function signedApprovalAdapter(room: DurableRoom, member: string, principal: string, key: KeyObject) {
  return requireProof(approvalConnection(room.approvals(member, principal, key)), key, "approval");
}

function approvalConnection(port: ApprovalPort) {
  return connection(port.connect, (message): ApprovalReply => {
    const refused = { type: "refused" } as const;
    if (!message || typeof message !== "object" || Object.getPrototypeOf(message) !== Object.prototype) return refused;
    const fields = Object.keys(message);
    const request = message as Record<string, unknown>;
    try {
      if (fields.length === 1 && fields.includes("type") && request.type === "pending") {
        return { type: "pending", requests: port.pending() };
      }
      if (fields.length === 3 && ["type", "id", "answer"].every(k => fields.includes(k))
        && request.type === "decide" && typeof request.id === "string"
        && (request.answer === "allow-once" || request.answer === "deny")) {
        port.decide(request.id, request.answer);
        return { type: "decided" };
      }
    } catch {
      // An invalid, expired or unrelated request discloses no approval state.
    }
    return refused;
  });
}

function publicKey(key: KeyObject) {
  if (key.type !== "public" || key.asymmetricKeyType !== "ed25519") throw new Error("Invalid public key");
  return key.export({ type: "spki", format: "der" }).toString("base64");
}

function signed(key: KeyObject, value: string, signature: unknown) {
  return typeof signature === "string" && /^[a-f0-9]{128}$/.test(signature)
    && verify(null, Buffer.from(value), key, Buffer.from(signature, "hex"));
}

function requireProof<T>(adapter: { ticket: string; connect: (ticket: unknown) => T },
  key: KeyObject, purpose: "member" | "approval" | "inspection" | "history" | "review") {
  publicKey(key);
  return {
    ticket: adapter.ticket,
    connect(ticket: unknown, signature: unknown) {
      if (typeof ticket !== "string" || !/^[a-f0-9]{64}$/.test(ticket)
        || !signed(key, "Egen Swarm local " + purpose + " v1/" + ticket, signature)) return;
      return adapter.connect(ticket);
    },
  };
}

// Local IPC only. The host pairs each admitted inspection binding with a key
// from its own enrollment channel. No member can link replies or settle reads.
export function inspectionAdapter(port: ReturnType<InspectionJournal["bind"]>, key: KeyObject, reviewMs: number) {
  const refused = { type: "refused" } as const;
  const adapter = connection(() => {
    if (!port.read()) throw new Error("Inactive inspection");
  }, (message: unknown) => {
    if (!message || typeof message !== "object" || Object.getPrototypeOf(message) !== Object.prototype) return refused;
    const req = message as Record<string, unknown>;
    const keys = Object.keys(req);
    if (!keys.includes("type")) return refused;
    if (req.type === "read" && keys.length === 1) {
      const view = port.read();
      return view ? { type: "view", view } as const : refused;
    }
    if (req.type === "volunteer" && keys.length === 3 && keys.includes("generation")
      && keys.includes("revision") && typeof req.revision === "number" && Number.isSafeInteger(req.revision)
      && typeof req.generation === "number" && Number.isSafeInteger(req.generation)) {
      const id = port.volunteer(reviewMs, req.revision, req.generation);
      return id ? { type: "offered", id } as const : refused;
    }
    if (keys.length !== 2) return refused;
    if (keys.includes("revision") && typeof req.revision === "number" && Number.isSafeInteger(req.revision)) {
      if (req.type === "ask" && port.ask(req.revision)) return { type: "posted" } as const;
      if (req.type === "volunteer") {
        const id = port.volunteer(reviewMs, req.revision);
        if (id) return { type: "offered", id } as const;
      }
    }
    if (keys.includes("id") && typeof req.id === "string") {
      if (req.type === "release" && port.release(req.id)) return { type: "released" } as const;
      if (req.type === "start") {
        const target = port.start(req.id);
        if (target) return { type: "launch", target } as const;
      }
    }
    return refused;
  });
  return requireProof(adapter, key, "inspection");
}

// The trusted enrollment channel provides the owner's approval key.
export function pinApproval(adapter: ReturnType<typeof approvalAdapter>, key: KeyObject) {
  return requireProof(adapter, key, "approval");
}

// The owner signs a single, scoped enrollment. Only the member can then
// connect or reconnect. Operation approvals still use the separate owner port.
export function memberAdmission(room: DurableRoom, name: string, principal: string,
  approvalKey: KeyObject, memberKey: KeyObject, expiresAt: number, now = Date.now) {
  const pin = publicKey(memberKey);
  if (pin === publicKey(approvalKey)) throw new Error("Separate member and approval keys required");
  const scope = room.memberScope(name, principal);
  let expired = false;
  const check = () => {
    const time = now();
    if (expired || !Number.isSafeInteger(time) || !Number.isSafeInteger(expiresAt) || time >= expiresAt) {
      expired = true;
      throw new Error("Member admission expired");
    }
  };
  const client = room.member(name, scope.version).client(check, approvalKey);
  const adapter = connection(client.connect, memberChannel(client));
  // Bind the actual authority as well as the version. The owner checks this
  // private statement against its own policy before signing it.
  const g = scope.grant;
  const grant = { actions: g.actions, execution: g.execution ?? "ask", runs: g.runs,
    modelCalls: g.modelCalls, backends: g.backends, cleanEnvironments: g.cleanEnvironments ?? null,
    reminder: g.reminder ? { check: g.reminder.check, until: g.reminder.until } : null };
  const statement = JSON.stringify(["Egen Swarm local enrollment v2", scope.space, scope.thread,
    principal, name, scope.version, pin, expiresAt, adapter.ticket, grant]);
  let consumed = false;
  return {
    statement,
    approve(signature: unknown) {
      if (consumed || !signed(approvalKey, statement, signature)) return;
      check();
      consumed = true;
      return { ...requireProof(adapter, memberKey, "member"),
        get invalidated() { return client.invalidated; } };
    },
  };
}

// The trusted host pins both keys and supplies a synchronous compare-and-swap
// on its grant registry. The owner signs the replacement scope. The new member
// proves possession separately before the host invalidates the previous grant.
export function inspectionReentry(journal: InspectionJournal, member: string, options: {
  ownerKey: KeyObject;
  memberKey: KeyObject;
  reviewMs: number;
  expiresAt: number;
  policy: "immediate" | "idle";
  rotate: (expectedVersion: string, nextVersion: string) => boolean;
  now?: () => number;
}) {
  const { ownerKey, memberKey, reviewMs, expiresAt, policy, rotate, now = Date.now } = options;
  const pin = publicKey(memberKey);
  if (pin === publicKey(ownerKey) || !Number.isSafeInteger(reviewMs) || reviewMs <= 0
    || !Number.isSafeInteger(expiresAt) || (policy !== "immediate" && policy !== "idle")) {
    throw new Error("Invalid inspection enrollment");
  }
  const scope = journal.enrollmentScope(member);
  if (scope.review !== undefined) throw new Error("Use review admission for private inspections");
  const original = journal.bind(member);
  const next = randomBytes(32).toString("hex");
  const statement = JSON.stringify(["Egen Swarm inspection replacement v1", scope, pin, next, policy, reviewMs, expiresAt]);
  let consumed = false;
  return {
    statement, next,
    admit(ownerSignature: unknown, memberSignature: unknown) {
      if (consumed || !signed(ownerKey, statement, ownerSignature)
        || !signed(memberKey, "Egen Swarm inspection key v1/" + next, memberSignature)) return;
      consumed = true;
      const time = now();
      if (!Number.isSafeInteger(time) || time >= expiresAt) return;
      const current = original.read();
      if (!current || JSON.stringify(scope) !== JSON.stringify(journal.enrollmentScope(member))) return;
      if (policy === "idle" && current.commitment?.holder === member && current.commitment.state === "pending") return;
      if (!rotate(scope.version, next)) return;
      if (JSON.stringify({ ...scope, version: next }) !== JSON.stringify(journal.enrollmentScope(member))) {
        throw new Error("Unexpected replacement grant");
      }
      return inspectionAdapter(journal.bind(member), memberKey, reviewMs);
    },
  };
}

// One trusted local binding per member, log and proposed source. The host
// supplies a budgeted synchronous reader. A reconnect loses any unshared
// result but cannot reset the launch allowance for that revision.
export function historyAdapter(port: ReturnType<CheckHistory["bind"]>, key: KeyObject, source: string,
  inspect: (target: CheckTarget) => CheckResult | undefined) {
  if (typeof source !== "string" || !/^[A-Za-z0-9._-]{1,64}$/.test(source)) throw new Error("Invalid source");
  const refused = { type: "refused" } as const;
  let attempted: number | undefined;
  let pending: { head: HistoryHead; result: CheckResult } | undefined;
  let generation = 0;
  const adapter = connection(() => {
    if (!port.head()) throw new Error("Inactive reader");
  }, message => {
    const started = generation;
    if (!message || typeof message !== "object" || Object.getPrototypeOf(message) !== Object.prototype) return refused;
    const request = message as Record<string, unknown>;
    const keys = Object.keys(request);
    if (!keys.includes("type")) return refused;
    if (request.type === "head" && keys.length === 1) {
      const head = port.head();
      return head ? { type: "request", request: { ...head, source } } as const : refused;
    }
    if (request.type === "evidence" && keys.length === 1) {
      const view = port.evidence(source);
      return view ? { type: "facts", view } as const : refused;
    }
    if (keys.length !== 3 || !keys.includes("history") || !keys.includes("sequence")) return refused;
    const head = port.head();
    if (!head || started !== generation || request.history !== head.history || request.sequence !== head.sequence) return refused;
    if (request.type === "inspect" && attempted !== head.sequence && (!head.sequence || port.evidence(source)?.retired === false)) {
      const run = port.prepareLookup(inspect, false, head);
      if (!run || started !== generation) return refused;
      attempted = head.sequence;
      pending = undefined;
      // The host reader can disconnect or replace this client before
      // returning. Keep the spend but never transfer the pending result.
      let result: CheckResult | undefined;
      try { result = run(); }
      catch { return refused; }
      if (started !== generation || !result || result.source !== source) return refused;
      pending = { head, result };
      return { type: "private", result: { ...result } } as const;
    }
    if (request.type === "share" && pending && pending.head.sequence === head.sequence) {
      const saved = pending;
      pending = undefined;
      if (port.report(saved.result, undefined, saved.head)) return { type: "posted" } as const;
    }
    return refused;
  }, () => {
    generation++;
    pending = undefined;
  });
  return requireProof(adapter, key, "history");
}

type ReviewPort = Pick<ReturnType<InspectionJournal["bind"]>, "read" | "observation" | "reviewBrief" | "recoveryReference" | "reviewOffer" | "release" | "inspectPrivately" | "inspectLater">;
type ReviewReader = ((target: CheckTarget) => CheckResult | undefined)
  | { read: (target: CheckTarget) => Promise<CheckResult | undefined> };

// A voluntary public offer covers only the read. After confirmed exit,
// a separate one-use choice on this session controls publication.
export function reviewAdapter(port: ReviewPort, key: KeyObject, reviewMs: number,
  inspect: ReviewReader) {
  const refused = { type: "refused" } as const;
  let pending: { token: string; decide: (choice: "share" | "withhold") => boolean } | undefined;
  let generation = 0;
  const discard = () => {
    generation++;
    pending?.decide("withhold");
    pending = undefined;
  };
  const adapter = connection(() => {
    if (!port.read()) throw new Error("Inactive reviewer");
  }, message => {
    if (!message || typeof message !== "object" || Object.getPrototypeOf(message) !== Object.prototype) return refused;
    const req = message as Record<string, unknown>;
    const keys = Object.keys(req);
    if (!keys.includes("type")) return refused;
    if (keys.length === 1 && req.type === "observe") {
      const view = port.observation();
      return view ? { type: "observation", view } as const : refused;
    }
    if (keys.length === 1 && req.type === "brief") {
      const brief = port.reviewBrief();
      return brief ? { type: "brief", ...brief } as const : refused;
    }
    if (keys.length === 1 && req.type === "read") {
      const view = port.read();
      return view ? { type: "view", view } as const : refused;
    }
    if (keys.length !== 2) return refused;
    if (req.type === "offer" && keys.includes("generation") && typeof req.generation === "number"
      && Number.isSafeInteger(req.generation)) {
      const id = port.reviewOffer(reviewMs, req.generation);
      return id ? { type: "offered", id } as const : refused;
    }
    if (keys.includes("id") && typeof req.id === "string") {
      if (req.type === "release" && port.release(req.id)) return { type: "released" } as const;
      if (req.type === "start" && !pending) {
        if (typeof inspect !== "function") {
          const original = generation;
          const work = port.inspectLater(req.id, inspect.read);
          if (!work) return refused;
          // Host-local handle. Only the one-use response from take() may
          // cross the private pipe, never this handle or a buffered result.
          let collect = (): { type: "review"; token: string; result: CheckResult } | typeof refused => refused;
          const ready = work.then(receipt => {
            if (!receipt) return;
            if (original !== generation) {
              receipt.decide("withhold");
              return;
            }
            const token = randomBytes(32).toString("hex");
            pending = { token, decide: receipt.decide };
            collect = () => {
              if (original !== generation || pending?.token !== token) return refused;
              if (!receipt.current()) {
                discard();
                return refused;
              }
              return { type: "review", token, result: receipt.result };
            };
          });
          return { type: "reading", ready, take() {
            const deliver = collect;
            collect = () => refused;
            return deliver();
          } } as const;
        }
        const receipt = port.inspectPrivately(req.id, inspect);
        if (!receipt) return refused;
        const token = randomBytes(32).toString("hex");
        pending = { token, decide: receipt.decide };
        return { type: "review", token, result: receipt.result } as const;
      }
    }
    if (pending && keys.includes("token") && req.token === pending.token
      && (req.type === "share" || req.type === "withhold")) {
      const { decide } = pending;
      pending = undefined;
      if (decide(req.type)) return { type: "posted" } as const;
      if (req.type === "withhold") return { type: "withheld" } as const;
    }
    return refused;
  }, discard);
  const authenticated = requireProof(adapter, key, "review");
  return {
    ticket: authenticated.ticket,
    connect(ticket: unknown, signature: unknown) {
      const session = authenticated.connect(ticket, signature);
      if (!session) return;
      // Keep this closure on the authenticated host. Only its input and
      // the member's one-turn choice cross the private member channel.
      let latest: string | undefined;
      const prepareRecovery = () => {
        latest = undefined;
        const brief = session.request({ type: "brief" });
        if (brief.type !== "brief" || brief.view.commitment?.state !== "pending") return;
        const generation = brief.view.generation;
        const turn = randomBytes(32).toString("hex");
        const input = { ...brief, type: "recovery-interest", turn } as const;
        latest = turn;
        const dispatch = (choice: unknown) => {
          if (latest !== turn) return;
          latest = undefined;
          if (!choice || typeof choice !== "object" || Object.getPrototypeOf(choice) !== Object.prototype) return;
          const value = choice as Record<string, unknown>;
          if (Object.keys(value).length !== 2 || !Object.hasOwn(value, "turn") || !Object.hasOwn(value, "type")
            || value.turn !== turn || value.type !== "lookup") return;
          const current = session.request({ type: "brief" });
          if (current.type !== "brief" || !current.canShare || current.view.generation !== generation) return;
          return port.recoveryReference(generation);
        };
        return { input, dispatch };
      };
      return { ...session, prepareRecovery };
    },
  };
}

// The host obtains the owner's verification key from its trusted enrollment
// registry. The signed scope is fixed before the member proves possession.
// The first session ticket makes a statement unusable on another admission.
export function reviewAdmission(journal: InspectionJournal, member: string, options: (
  { ownerKey: KeyObject; owners?: never } | { owners: ReviewOwners; ownerKey?: never }
) & {
  memberKey: KeyObject;
  reviewMs: number;
  expiresAt: number;
  inspect: ReviewReader;
}) {
  const { memberKey, reviewMs, expiresAt, inspect } = options;
  const pin = publicKey(memberKey);
  const scope = journal.enrollmentScope(member);
  if ("owners" in options && "ownerKey" in options) throw new Error("Ambiguous review owner");
  const ownerKey = "owners" in options ? options.owners?.resolve(scope) : options.ownerKey;
  if (!ownerKey) throw new Error("No registered review owner");
  if (publicKey(ownerKey) === pin || journal.isReceiver(ownerKey) || journal.isReceiver(memberKey)
    || !Number.isSafeInteger(reviewMs) || reviewMs <= 0
    || (scope.review !== "share" && scope.review !== "withhold") || !Number.isSafeInteger(expiresAt)) {
    throw new Error("Invalid review admission");
  }
  const port = journal.bind(member, expiresAt);
  const adapter = reviewAdapter(port, memberKey, reviewMs, inspect);
  const statement = JSON.stringify(["Egen Swarm review admission v1", scope, pin, reviewMs, expiresAt, adapter.ticket]);
  let consumed = false;
  return {
    statement,
    approve(signature: unknown) {
      if (consumed || !signed(ownerKey, statement, signature)) return;
      consumed = true;
      if (!port.read() || JSON.stringify(scope) !== JSON.stringify(journal.enrollmentScope(member))) return;
      return adapter;
    },
  };
}
