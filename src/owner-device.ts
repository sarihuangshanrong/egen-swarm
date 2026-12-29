// Shared by the signing page, local device and requester. Only the fixed
// public opening crosses the boundary. The rest of the turn stays local.
// Bump when installation, consent or submission accounting changes.
// This identifies the expected behavior, not the identity of a peer.
export const deviceProtocol = "egen.owner.device.v2";
export class DeviceVersionError extends Error {}
export type DeviceMode = "rehearsal" | "zcode";
export type DeviceScope = "draft" | "clean" | "workaround";
export function deviceRoute(member: string, mode: DeviceMode) {
  return [member === "Mira" ? "openclaw" : "hermes", "owner-device", mode,
    mode === "zcode" ? "zcode/GLM-5.3-Flash" : "scripted-offer", "public-scope-generation", 3, deviceProtocol];
}
export function stoppedStatement(invite: string) {
  return JSON.stringify(["Egen Swarm device stopped v1", invite]);
}
export function deviceStatement(invite: string, turn: string, scope: DeviceScope, deadline: number) {
  return JSON.stringify(["Egen Swarm device question v1", invite, turn, scope, 0, deadline]);
}
export function answerStatement(invite: string, request: string, choice: string) {
  return JSON.stringify(["Egen Swarm device answer v1", invite, request, choice]);
}

// A signer must recognize the complete grant, including the location of
// the runtime. A route selected by the requester cannot upgrade a device.
export function parseInvitation(raw: string, name: string, pin: string, mode?: DeviceMode) {
  const input = JSON.parse(raw);
  const challenge = (v: unknown) => typeof v === "string" && /^[0-9a-f]{64}$/.test(v);
  const publicKey = (v: unknown) => typeof v === "string" && /^MCowBQYDK2VwAyEA[A-Za-z0-9+/]{43}=$/.test(v);
  if (!Array.isArray(input) || input.length !== 6 || input[0] !== "join" || input[1] !== pin
    || !publicKey(pin) || !challenge(input[3]) || !["Mira", "Jules"].includes(name)) throw new Error();
  const runtime = input[4] !== null ? (name === "Mira" ? "openclaw" : "hermes") : undefined;
  const specific = !mode && input[4]?.[4] === "specific";
  const route = mode ? deviceRoute(name, mode)
    : runtime ? [runtime, "zcode/GLM-5.3-Flash", "public-scope-generation", 3, ...(specific ? ["specific"] : [])] : null;
  if (mode && Array.isArray(input[4]) && input[4][1] === "owner-device"
    && input[4][6] !== deviceProtocol) throw new DeviceVersionError();
  if (JSON.stringify(input[4]) !== JSON.stringify(route)) throw new Error();
  const paid = mode ? mode === "zcode" : !!runtime;
  const statement = input[2];
  const data = JSON.parse(statement);
  const member = data[6], deadline = data[7], id = data[8], hostPin = input[5];
  const expected = JSON.stringify(["Egen Swarm local enrollment v2", "release", "offline",
    name === "Mira" ? "Owner-A" : "Owner-B", name, 1, member, deadline, id,
    { actions: ["claim", "dispatch", "challenge", "draft"], execution: "ask", runs: 2, modelCalls: paid ? 3 : 0,
      backends: paid ? ["remote"] : [], cleanEnvironments: null, reminder: null }]);
  if (statement !== expected || !challenge(id) || !publicKey(member) || member === pin
    || !publicKey(hostPin) || hostPin === pin || hostPin === member || !Number.isSafeInteger(deadline)) throw new Error();
  return { raw: JSON.stringify(input), deadline, runtime, ...(specific && { specific: true }), statement, ticket: input[3], id, hostPin };
}
