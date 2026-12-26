import { randomBytes, timingSafeEqual } from "node:crypto";
import type { DurableRoom } from "./durable-room.ts";
import { memberChannel, type Reply } from "./member-channel.ts";

// One instance per admitted local adapter. Only the trusted host holds this object.
// Send the initial ticket privately. Never accept a name or grant from a reconnect.
export function localAdapter(port: ReturnType<DurableRoom["member"]>) {
  port.read();
  const next = () => randomBytes(32).toString("hex");
  let pending = next();
  let active: symbol | undefined;
  const handle = memberChannel(port);

  function connect(ticket: unknown) {
    if (typeof ticket !== "string" || ticket.length !== 64 || !/^[0-9a-f]+$/.test(ticket)
      || !timingSafeEqual(Buffer.from(ticket), Buffer.from(pending))) return;
    // Recheck the original version even if the room now has a newer valid grant.
    try { port.read(); } catch { return; }
    const session = Symbol();
    pending = next();
    active = session;
    return {
      ticket: pending,
      request: (message: unknown): Reply => active === session ? handle(message) : { type: "refused" },
      close: () => { if (active === session) active = undefined; },
    };
  }
  return { ticket: pending, connect };
}
