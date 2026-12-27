import { randomBytes, timingSafeEqual, verify, type KeyObject } from "node:crypto";
import type { DurableRoom } from "./durable-room.ts";
import { memberChannel } from "./member-channel.ts";

// One instance per admitted local adapter. Only the trusted host holds this object.
// Send the initial ticket privately. Never accept a name or grant from a reconnect.
function connection<T>(check: () => unknown, handle: (message: unknown) => T) {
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
    active = session;
    return {
      ticket: pending,
      request: (message: unknown): T | { type: "refused" } => active === session ? handle(message) : { type: "refused" },
      close: () => { if (active === session) active = undefined; },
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
  const port = room.approvals(member, principal);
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

// Enrollment is a trusted, separate step. A new connection must prove possession
// of that exact approval key before it can consume the single-use challenge.
export function pinApproval(adapter: ReturnType<typeof approvalAdapter>, key: KeyObject) {
  if (key.type !== "public" || key.asymmetricKeyType !== "ed25519") throw new Error("Invalid approval key");
  return {
    ticket: adapter.ticket,
    connect(ticket: unknown, signature: unknown) {
      if (typeof ticket !== "string" || !/^[a-f0-9]{64}$/.test(ticket)
        || typeof signature !== "string" || !/^[a-f0-9]{128}$/.test(signature)) return;
      const bytes = Buffer.from("Egen Swarm local approval v1/" + ticket);
      if (!verify(null, bytes, key, Buffer.from(signature, "hex"))) return;
      return adapter.connect(ticket);
    },
  };
}
