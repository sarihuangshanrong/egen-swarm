import { generateKeyPairSync, sign } from "node:crypto";
import { once } from "node:events";

// Synthetic owner in a separate process. The setup pipe supplies a pinned
// replacement key independently of the statement submitted for signing.
const [encoded, policy, interval, deadline] = process.argv.slice(2);
if (!encoded || !process.send || !process.permission || !["unbound", "idle", "immediate", "review", "continuity"].includes(policy ?? "")) {
  throw new Error("Missing owner fixture");
}
const scopes = policy === "continuity" ? JSON.parse(encoded) : [JSON.parse(encoded)];
let scope = scopes.shift();
const pair = generateKeyPairSync("ed25519");
process.send({ pin: pair.publicKey.export({ type: "spki", format: "der" }).toString("base64") });
let pin: string | undefined;
let consumed = false;
while (process.connected) {
  const [request] = await once(process, "message");
  if (request.type === "close") break;
  if (request.type === "setup" && !pin && typeof request.pin === "string" && /^[a-zA-Z0-9+/]{59}=$/.test(request.pin)) {
    pin = request.pin;
    process.send({ type: "configured" });
    continue;
  }
  if (request.type === "admit" && (policy === "review" || policy === "continuity") && pin && !consumed) {
    const ticket = JSON.parse(request.statement)[5];
    const expected = JSON.stringify(["Egen Swarm review admission v1", scope, pin, Number(interval), Number(deadline), ticket]);
    if (typeof ticket === "string" && /^[a-f0-9]{64}$/.test(ticket) && request.statement === expected) {
      consumed = scopes.length === 0;
      if (!consumed) {
        scope = scopes.shift();
        pin = undefined;
      }
      process.send(sign(null, Buffer.from(expected), pair.privateKey).toString("hex"));
      continue;
    }
  }
  if (request.type === "replace" && pin && !consumed && (policy === "idle" || policy === "immediate")) {
    const [, , , next, , , expiresAt] = JSON.parse(request.statement);
    const expected = JSON.stringify(["Egen Swarm inspection replacement v1", scope, pin, next, policy, Number(interval), expiresAt]);
    const now = Date.now();
    if (expected === request.statement && typeof next === "string" && /^[a-f0-9]{64}$/.test(next)
      && Number.isSafeInteger(expiresAt) && expiresAt > now && expiresAt <= now + 5000) {
      consumed = true;
      process.send(sign(null, Buffer.from(expected), pair.privateKey).toString("hex"));
      continue;
    }
  }
  process.send({ type: "refused" });
}
process.disconnect();
