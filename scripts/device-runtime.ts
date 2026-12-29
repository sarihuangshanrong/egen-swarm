import { createPublicKey, randomBytes, verify } from "node:crypto";
import { deviceStatement, parseInvitation, type DeviceMode } from "../src/owner-device.ts";
import { runtimes, type Member } from "./owner-choices.ts";
import type { NativeOptions } from "./native-listener.ts";
import type { deskUsage } from "./desk-usage.ts";
import type { Installation } from "./client-installation.ts";

export type Device = {
  name: Member; mode: DeviceMode; choose: NativeOptions["choose"];
  confirm: (message: string) => Promise<boolean>;
  installation?: () => Installation;
  bindRehearsal?: (name: Member, invite: string) => AbortSignal | undefined;
  usage?: Pick<ReturnType<typeof deskUsage>, "state" | "refresh" | "breakdown">;
};
function verifies(pin: string, statement: string, proof: unknown) {
  const key = createPublicKey({ key: Buffer.from(pin, "base64"), format: "der", type: "spki" });
  return key.asymmetricKeyType === "ed25519" && typeof proof === "string" && /^[a-f0-9]{128}$/.test(proof)
    && verify(null, Buffer.from(statement), key, Buffer.from(proof, "hex"));
}

// A standalone owner service is single-use. Only the in-process scripted
// launcher has a binding to a local room. No browser command can reset it.
export function ownerAgent(device: Device, now = Date.now) {
  const bind = device.bindRehearsal;
  if (!bind) return singleAdmission(device, now);
  if (device.mode !== "rehearsal" || device.usage) throw new Error("Expected a scripted device");
  let current = singleAdmission(device, now);
  let room: AbortSignal | undefined;
  let closed = false;
  function retire() {
    current.stop();
    room = undefined;
    current = singleAdmission(device, now);
  }
  return {
    async handle(action: string, input: unknown, authorization?: string) {
      if (closed) return;
      if (action === "enable") {
        if (!Array.isArray(input) || typeof input[0] !== "string") return;
        const signal = bind(device.name, input[0]);
        if (!signal || signal.aborted || (room && room !== signal)) return;
        if (!room) {
          room = signal;
          signal.addEventListener("abort", retire, { once: true });
        }
      }
      const active = current;
      const result = await active.handle(action, input, authorization);
      // A cancelled client can finish after the next owner has signed.
      if (!closed && current === active) return result;
    },
    stop() {
      closed = true;
      room?.removeEventListener("abort", retire);
      current.stop();
    },
  };
}

// One fresh capability, turn budget and cancellation signal per consent.
function singleAdmission(device: Device, now: () => number) {
  const { name, mode } = device;
  const runtime = runtimes[name];
  const lifetime = new AbortController();
  const used = new Set<string>();
  const token = randomBytes(32).toString("hex");
  const usage = mode === "zcode" ? device.usage : undefined;
  const readToken = usage && randomBytes(32).toString("hex");
  let readUntil = 0, turns = 0;
  let admission: ReturnType<typeof parseInvitation> | undefined;
  let confirming = false, busy = false;
  const stop = () => lifetime.abort();
  const valid = (deadline: number, ms: number) =>
    !lifetime.signal.aborted && Number.isSafeInteger(deadline) && deadline > now() && deadline <= now() + ms;
  async function handle(action: string, input: unknown, authorization?: string) {
    if (action === "installation" && input === null && !authorization && !admission && device.installation) {
      return { installation: device.installation() };
    }
    if (action === "enable") {
      if (confirming || admission || !Array.isArray(input) || input.length !== 4) return;
      const [raw, pin, proof, zh] = input;
      if (typeof raw !== "string" || typeof pin !== "string" || typeof zh !== "boolean") return;
      const invite = parseInvitation(raw, name, pin, mode);
      if (invite.raw !== raw || !valid(invite.deadline, 600_000)
        || !verifies(pin, JSON.stringify(["Egen Swarm invitation consent v1", raw]), proof)) return;
      confirming = true;
      try {
        if (device.installation && device.installation() !== "found") return;
        const message = name + " / " + runtime + " · Magpie zcode/GLM-5.3-Flash\n" + (zh
          ? "允许使用本机账户发送公开任务类型和轮次？本次授权最多 3 次付费调用。"
          : "Send public scope and generation using this Mac's account? Up to 3 paid calls for this room.");
        if (mode === "zcode" && !await device.confirm(message)) return;
        if (mode === "zcode" && device.installation && device.installation() !== "found") return;
        if (!valid(invite.deadline, 600_000)) return;
        admission = invite;
        readUntil = now() + 3_600_000;
        return { token, ...(readToken && { readToken }) };
      } finally { confirming = false; }
    }
    if (!admission) return;
    // A delayed charge may outlive withdrawal. This credential has no
    // decision authority and the reader never accepts a supplied ID.
    if (action === "usage") {
      if (!usage || input !== null || authorization !== "Bearer " + readToken || now() >= readUntil) return;
      const before = turns;
      const checked = !busy && await usage.refresh();
      if (now() >= readUntil) return;
      const { attempts, matched, usd, refreshing } = usage.state();
      const current = checked && !busy && !refreshing && before === turns;
      const prices = current ? usage.breakdown() : undefined;
      const breakdown = prices && Object.keys(prices).every(scope => used.has(scope)) ? prices : undefined;
      const complete = breakdown && Object.keys(breakdown).length === turns
        && attempts > 0 && attempts === turns && matched === attempts
        && usd !== null && Number.isFinite(usd) && usd > 0;
      return { turns, attempts, matched: current ? matched : null, usd: complete ? usd : null, checked: current,
        ...(breakdown && { breakdown }) };
    }
    if (authorization !== "Bearer " + token) return;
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
    turns++;
    const signal = AbortSignal.any([lifetime.signal, AbortSignal.timeout(Math.max(0, deadline - now()))]);
    busy = true;
    const before = usage?.state().attempts;
    let count = 0;
    try {
      // Consume the signed opening even if the installation disappeared.
      // Only the local page receives the reason. Its vote stays "failed".
      if (device.installation && device.installation() !== "found") {
        return { choice: "failed", clientUnavailable: true };
      }
      const result = await device.choose(runtime, { type: "egen.claim.v1", turn, scope, generation: 0 }, signal, () => count++);
      if (!signal.aborted && now() < deadline && count === 1 && result && typeof result === "object"
        && Object.keys(result).length === 2 && "turn" in result && result.turn === turn && "choice" in result
        && (result.choice === "offer" || result.choice === "wait")) return { choice: result.choice };
    } catch { /* A failed turn stays spent. Do not return provider output. */ }
    finally { busy = false; }
    // The process has only one active decision. Its usage delta belongs
    // to this opening. A count cannot tell us whether a charge settled.
    return { choice: "failed", ...(usage && before !== undefined
      ? { modelAttempted: usage.state().attempts > before } : {}) };
  }
  return { handle, stop };
}
