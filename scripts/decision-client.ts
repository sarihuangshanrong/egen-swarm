import { generateKeyPairSync, sign } from "node:crypto";
import { once } from "node:events";

// A separate synthetic owner. This process only receives its own private requests.
// Its fixture policy is fixed at launch and cannot be changed over the member channel.
const policy = process.argv[2];
const route = process.argv[3];
if (!process.send || !process.permission || !["deny", "allow-once"].includes(policy ?? "")
  || !["initial", "replacement"].includes(route ?? "")) {
  throw new Error("Missing private approval policy");
}
let ticket: string | undefined;
let pending: string | undefined;
const key = process.argv[4] === "proof" ? generateKeyPairSync("ed25519") : undefined;
// Only the synthetic setup channel supplies the expected binding. It never
// changes in response to a proposal, reconnect or enrollment request.
const [name, principal, version, startup, profile] = process.argv.slice(5);
// Independently specify the only grants this synthetic owner accepts.
// Do not copy the proposed grant or automatically accept new actions.
const expectedGrant = {
  actions: profile === "claim" ? ["claim"] : ["claim", "release", "dispatch", "invite", "counter",
    "decline", "clarify", "request", "challenge", "draft", "remind"],
  execution: "ask", runs: profile === "claim" ? 0 : 2, modelCalls: 0, backends: [],
  cleanEnvironments: null, reminder: null,
};
let expectedPin = startup;
let enrolled = false;
process.send(key ? { type: "ready", pin: key.publicKey.export({ type: "spki", format: "pem" }) } : { type: "ready" });
while (process.connected) {
  const [request] = await once(process, "message");
  if (request.type === "close") break;
  if (expectedPin === "bootstrap") {
    if (request.type !== "bootstrap" || !key || ticket || typeof request.pin !== "string"
      || !/^[a-zA-Z0-9+/]{59}=$/.test(request.pin)) throw new Error("Missing setup pin");
    expectedPin = request.pin;
    process.send({ type: "configured" });
  } else if (request.type === "enroll" && key && ticket && !enrolled && expectedPin) {
    const statement = JSON.parse(request.statement);
    const expiresAt = statement[7], challenge = statement[8];
    const now = Date.now();
    const expected = JSON.stringify(["Egen Swarm local enrollment v2", "release", "offline", principal,
      name, Number(version), expectedPin, expiresAt, challenge, expectedGrant]);
    if (request.statement !== expected || !Number.isSafeInteger(expiresAt) || expiresAt <= now
      || expiresAt > now + 30_000 || typeof challenge !== "string" || !/^[a-f0-9]{64}$/.test(challenge)) {
      process.send({ type: "refused" });
      continue;
    }
    enrolled = true;
    process.send(sign(null, Buffer.from(expected), key.privateKey).toString("hex"));
  } else if (request.type === "connect") {
    const challenge = ticket ?? request.ticket;
    if (!/^[a-f0-9]{64}$/.test(challenge)) throw new Error("Unexpected approval challenge");
    const bytes = Buffer.from("Egen Swarm local approval v1/" + challenge);
    process.send(key ? { challenge, proof: sign(null, bytes, key.privateKey).toString("hex") } : challenge);
  } else if (request.type === "bound") {
    ticket = request.ticket;
    process.send({ type: "pending" });
  } else if (request.type === "pending" && request.requests.length === 1) {
    const [item] = request.requests;
    const permitted = route === "replacement" ? item.check === "workaround" && item.generation === 2
      : ["clean", "workaround"].includes(item.check) && item.generation === 1;
    if (item.state !== "pending" || !permitted || typeof item.id !== "string" || (pending && item.id !== pending)) {
      throw new Error("Unexpected private request");
    }
    if (!pending) {
      pending = item.id;
      process.send({ type: "reconnect" });
    } else {
      process.send({ type: "decide", id: pending, answer: policy });
      pending = undefined;
    }
  } else throw new Error("Unexpected message");
}
process.disconnect();
