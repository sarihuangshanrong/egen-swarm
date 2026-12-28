import { createPublicKey, randomBytes, verify } from "node:crypto";
import { deviceStatement, parseInvitation, type DeviceMode } from "../src/owner-device.ts";
import { runtimes, type Member } from "./owner-choices.ts";
import type { NativeOptions } from "./native-listener.ts";

export type Device = {
  name: Member; mode: DeviceMode; choose: NativeOptions["choose"];
  confirm: (message: string) => Promise<boolean>;
};
function verifies(pin: string, statement: string, proof: unknown) {
  const key = createPublicKey({ key: Buffer.from(pin, "base64"), format: "der", type: "spki" });
  return key.asymmetricKeyType === "ed25519" && typeof proof === "string" && /^[a-f0-9]{128}$/.test(proof)
    && verify(null, Buffer.from(statement), key, Buffer.from(proof, "hex"));
}

// One local process, one owner consent. No requester endpoint, provider URL,
// prompt, tool command or arbitrary model selection is accepted here.
export function ownerAgent(device: Device, now = Date.now) {
  const { name, mode } = device;
  const runtime = runtimes[name];
  const lifetime = new AbortController();
  const used = new Set<string>();
  const token = randomBytes(32).toString("hex");
  let admission: ReturnType<typeof parseInvitation> | undefined;
  let confirming = false, busy = false;
  const stop = () => lifetime.abort();
  const valid = (deadline: number, ms: number) =>
    !lifetime.signal.aborted && Number.isSafeInteger(deadline) && deadline > now() && deadline <= now() + ms;
  async function handle(action: string, input: unknown, authorization?: string) {
    if (action === "enable") {
      if (confirming || admission || !Array.isArray(input) || input.length !== 4) return;
      const [raw, pin, proof, zh] = input;
      if (typeof raw !== "string" || typeof pin !== "string" || typeof zh !== "boolean") return;
      const invite = parseInvitation(raw, name, pin, mode);
      if (invite.raw !== raw || !valid(invite.deadline, 600_000)
        || !verifies(pin, JSON.stringify(["Egen Swarm invitation consent v1", raw]), proof)) return;
      confirming = true;
      try {
        const message = name + " / " + runtime + " · Magpie zcode/GLM-5.3-Flash\n" + (zh
          ? "允许使用本机账户发送公开任务类型和轮次？本次授权最多 3 次付费调用。"
          : "Send public scope and generation using this Mac's account? Up to 3 paid calls for this room.");
        if (mode === "zcode" && !await device.confirm(message)) return;
        if (!valid(invite.deadline, 600_000)) return;
        admission = invite;
        return { token };
      } finally { confirming = false; }
    }
    if (!admission || authorization !== "Bearer " + token) return;
    if (action === "stop" && input === null) { stop(); return { stopped: true }; }
    if (action !== "choose" || busy || typeof input !== "string" || input.length > 350) return;
    const items = JSON.parse(input);
    if (!Array.isArray(items) || items.length !== 4 || JSON.stringify(items) !== input) return;
    const [turn, scope, deadline, proof] = items;
    if (typeof turn !== "string" || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(turn)
      || !["draft", "clean", "workaround"].includes(scope) || used.has(scope) || used.has(turn)
      || !valid(deadline, 50_000) || deadline > admission.deadline
      || !verifies(admission.hostPin, deviceStatement(admission.raw, turn, scope, deadline), proof)) return;
    used.add(scope);
    used.add(turn);
    const signal = AbortSignal.any([lifetime.signal, AbortSignal.timeout(Math.max(0, deadline - now()))]);
    busy = true;
    let count = 0;
    try {
      const result = await device.choose(runtime, { type: "egen.claim.v1", turn, scope, generation: 0 }, signal, () => count++);
      if (!signal.aborted && now() < deadline && count === 1 && result && typeof result === "object"
        && Object.keys(result).length === 2 && "turn" in result && result.turn === turn && "choice" in result
        && (result.choice === "offer" || result.choice === "wait")) return { choice: result.choice };
    } catch { /* A failed turn stays spent. Do not return provider output. */ }
    finally { busy = false; }
    return { choice: "failed" };
  }
  return { handle, stop };
}
