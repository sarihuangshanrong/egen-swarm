import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { once } from "node:events";
import { finding } from "../../src/check-evidence.ts";
import { exitStatement, receiverPin } from "../../src/review-exit.ts";
import { queryArchive } from "../finding-trial.ts";

// Synthetic local receiver. Only the trusted supervisor has this pipe.
// The key and terminal records outlive the first review host.
const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const outcomes = new Map<string, string | undefined>();
let queries = 0;
process.send!({ pin: receiverPin(publicKey) });
while (process.connected) {
  const [msg] = await once(process, "message");
  if (msg.type === "close") break;
  if (msg.type === "launch") {
    if (outcomes.has(msg.reference)) {
      process.send!({ type: "duplicate" });
      continue;
    }
    const remaining = msg.deadline - Date.now();
    assert.ok(remaining > 0);
    outcomes.set(msg.reference, undefined);
    const result = queryArchive(msg.target, remaining);
    assert.ok(finding(msg.target, [result]));
    // Fault injection may store another signed operation under the lookup
    // key. The host must verify the actual binding even on a local hit.
    if (msg.recorded) {
      outcomes.set(msg.reference, sign(null, exitStatement(msg.recorded), privateKey).toString("hex"));
    }
    process.send!(msg.lose ? { type: "lost" } : { type: "receipt", result });
  } else if (msg.type === "lookup") {
    queries++;
    const proof = outcomes.get(msg.reference) ?? null;
    // Correlate concurrent synthetic probes without exposing a launch key.
    if (Number.isSafeInteger(msg.sequence)) {
      process.send!({ sequence: msg.sequence, proof: msg.hide ? null : proof });
    } else process.send!({ proof });
  } else if (msg.type === "counts") {
    process.send!({ launches: outcomes.size, queries });
  } else throw new Error("Unknown receiver control");
}
if (process.connected) process.disconnect();
