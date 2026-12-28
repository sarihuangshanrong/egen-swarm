import type { ReviewReply } from "./practice-review.ts";
import type { GatheringReply } from "./gathering.ts";
import type { Account } from "./shared-account.ts";
import type { DurableRoom } from "./durable-room.ts";
import { validCommand } from "./security.ts";
import type { Command, PublicEvent, View } from "./space.ts";

type Port = Pick<ReturnType<DurableRoom["member"]>, "read" | "send" | "receipt" | "account" | "share" | "discuss" | "consider" | "interpret" | "coverage" | "disclose">;

export type Reply =
  | { type: "coverage"; coverage: ReturnType<Port["coverage"]> }
  | { type: "account"; account: Account }
  | { type: "interpreted"; id: number }
  | GatheringReply
  | ReviewReply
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
      if (fields.length === 1 && fields.includes("type") && request.type === "coverage") {
        return { type: "coverage", coverage: port.coverage() };
      }
      if (fields.length === 3 && ["type", "revision", "clean"].every(k => fields.includes(k))
        && request.type === "disclose" && typeof request.revision === "number" && typeof request.clean === "number") {
        return { type: "coverage", coverage: port.disclose(request.revision, request.clean) };
      }
      if (fields.length === 2 && fields.includes("type") && fields.includes("action")) {
        if (request.type === "practice") return port.consider(request.action);
        if (request.type === "gathering") return port.discuss(request.action);
      }
      if (fields.length === 1 && fields.includes("type") && request.type === "account") {
        return { type: "account", account: port.account() };
      }
      if (fields.length === 3 && ["type", "id", "statement"].every(k => fields.includes(k))
        && request.type === "interpret" && typeof request.id === "string") {
        return { type: "interpreted", id: port.interpret(request.id, request.statement) };
      }
      if (fields.length === 3 && fields.includes("type") && fields.includes("id") && fields.includes("contribution")
        && request.type === "share" && typeof request.id === "string") {
        return { type: "shared", id: port.share(request.id, request.contribution) };
      }
      if (fields.length === 1 && fields.includes("type") && request.type === "read") {
        return { type: "view", view: port.read() };
      }
      if (fields.length === 3 && ["type", "id", "command"].every(k => fields.includes(k))
        && typeof request.id === "string") {
        const command = request.command as Command;
        if (!validCommand(command)) return refused;
        if (request.type === "receipt" && command.type === "dispatch") {
          return { type: "recorded", event: port.receipt(request.id, command) };
        }
        if (request.type === "send") return { type: "recorded", event: port.send(request.id, command) };
      }
    } catch {
      // Transport responses never include owner decisions, storage paths or private reasons.
    }
    return refused;
  };
}
