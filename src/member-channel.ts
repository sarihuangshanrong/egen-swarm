import type { DurableRoom } from "./durable-room.ts";
import { validCommand } from "./security.ts";
import type { Command, PublicEvent, View } from "./space.ts";

type Port = Pick<ReturnType<DurableRoom["member"]>, "read" | "send">;

export type Reply =
  | { type: "view"; view: View }
  | { type: "recorded"; event: PublicEvent }
  | { type: "refused" };

/** Bind one trusted local connection once. The caller supplies no identity or owner handle. */
export function memberChannel(port: Port) {
  return (message: unknown): Reply => {
    const refused = { type: "refused" } as const;
    if (!message || typeof message !== "object" || Object.getPrototypeOf(message) !== Object.prototype) return refused;
    const request = message as Record<string, unknown>;
    const fields = Object.keys(request);
    try {
      if (fields.length === 1 && fields.includes("type") && request.type === "read") {
        return { type: "view", view: port.read() };
      }
      if (fields.length === 3 && ["type", "id", "command"].every(k => fields.includes(k))
        && request.type === "send" && typeof request.id === "string" && validCommand(request.command as Command)) {
        return { type: "recorded", event: port.send(request.id, request.command as Command) };
      }
    } catch {
      // Transport responses never include owner decisions, storage paths or private reasons.
    }
    return refused;
  };
}
