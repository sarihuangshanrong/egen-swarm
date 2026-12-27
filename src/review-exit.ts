import { createHash, createPublicKey, verify, type KeyObject } from "node:crypto";
import type { CheckTarget } from "./check-evidence.ts";

// Use only the trusted receiver key provisioned before launch. Store the
// public pin with that reservation so restart cannot select another signer.
export function receiverPin(key: KeyObject) {
  if (key.type !== "public" || key.asymmetricKeyType !== "ed25519") throw new Error("Expected receiver public key");
  return key.export({ type: "spki", format: "der" }).toString("base64");
}

export function exitReference(space: string, target: CheckTarget, generation: number,
  held: { id: string; member: string; payer: string; version: string }) {
  const scope = [space, target.snapshot, target.operation, target.revision, target.target,
    generation, held.id, held.member, held.payer, held.version];
  return createHash("sha256").update(JSON.stringify(scope)).digest("hex");
}

// The receiver signs only after it has confirmed termination for this
// reference. This statement conveys neither a finding nor permission to act.
export function exitStatement(reference: string) {
  if (!/^[0-9a-f]{64}$/.test(reference)) throw new Error("Invalid review reference");
  return Buffer.from("Egen Swarm private review exited v1/" + reference);
}

export function confirmedExit(pin: string, reference: string, proof: unknown) {
  if (typeof proof !== "string" || !/^[0-9a-f]{128}$/.test(proof)) return false;
  const key = createPublicKey({ key: Buffer.from(pin, "base64"), type: "spki", format: "der" });
  return key.asymmetricKeyType === "ed25519" && verify(null, exitStatement(reference), key, Buffer.from(proof, "hex"));
}
