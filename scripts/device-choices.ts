import { sign, verify, type KeyObject } from "node:crypto";
import { answerStatement, deviceStatement, type DeviceMode, type DeviceScope } from "../src/owner-device.ts";
import type { DurableRoom } from "../src/durable-room.ts";
import type { Member } from "./owner-choices.ts";
import type { RuntimeChoice } from "./two-owners.ts";

export type Devices = Partial<Record<Member, DeviceMode>>;
type Pending = {
  name: Member; scope: DeviceScope; request: string; deadline: number;
  settle: (choice: "offer" | "wait" | "failed") => boolean;
};

export function deviceChoices(room: DurableRoom, routes: Devices, host: KeyObject, until: number, now: () => number) {
  const peers = new Map<Member, { key: KeyObject; invite: string }>();
  const pending = new Map<Member, Pending>();
  const asked = new Set<string>();
  let failed = 0, cancelled = 0;
  function choice(name: Member): RuntimeChoice {
    const binding = room.member(name, 1);
    return async (actor, question, signal) => {
      const peer = peers.get(name);
      const { turn, scope, generation } = question;
      signal.throwIfAborted();
      if (!peer || actor !== name || pending.has(name) || generation !== 0
        || !["draft", "clean", "workaround"].includes(scope)) throw new Error("Unexpected opening");
      const id = name + "/" + scope;
      if (asked.has(id)) return { turn, choice: "wait" };
      const deadline = Math.min(until, now() + 50_000);
      const ms = deadline - now();
      if (ms <= 0 || (routes[name] === "zcode" && !binding.reserveAttention("remote"))) throw new Error("No grant");
      asked.add(id);
      const statement = deviceStatement(peer.invite, turn, scope, deadline);
      const request = JSON.stringify([turn, scope, deadline, sign(null, Buffer.from(statement), host).toString("hex")]);
      return new Promise(resolve => {
        const timer = setTimeout(() => settle("failed"), ms);
        const abort = () => settle("failed");
        function settle(value: "offer" | "wait" | "failed") {
          if (pending.get(name)?.request !== request) return false;
          clearTimeout(timer);
          pending.delete(name);
          signal.removeEventListener("abort", abort);
          const current = !signal.aborted && now() < deadline;
          if (signal.aborted) cancelled++;
          else if (!current || value === "failed") failed++;
          resolve({ turn, choice: current && value === "offer" ? "offer" : "wait" });
          return current;
        }
        pending.set(name, { name, scope, request, deadline, settle });
        signal.addEventListener("abort", abort, { once: true });
      });
    };
  }
  return {
    choice,
    bind(name: Member, key: KeyObject, invite: string) { peers.set(name, { key, invite }); },
    questions() {
      return [...pending.values()].filter(q => now() < q.deadline).map(({ name, scope, request, deadline }) =>
        ({ name, scope, request, deadline }));
    },
    answer(raw: string) {
      if (typeof raw !== "string" || raw.length > 300) return false;
      const input = JSON.parse(raw);
      if (!Array.isArray(input) || input.length !== 4) return false;
      const [name, scope, value, proof] = input;
      const question = pending.get(name), peer = peers.get(name);
      if (!question || !peer || scope !== question.scope || !["offer", "wait", "failed"].includes(value)
        || typeof proof !== "string" || !/^[a-f0-9]{128}$/.test(proof)
        || !verify(null, Buffer.from(answerStatement(peer.invite, question.request, value)), peer.key, Buffer.from(proof, "hex"))) return false;
      return question.settle(value);
    },
    state: () => ({ routes: { ...routes }, turns: asked.size, failed, cancelled }),
  };
}
