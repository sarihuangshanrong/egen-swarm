import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { compareObservations, preparePacket, summarizeOutcomes } from "./owner-observations.ts";
export { ownerCosts } from "./owner-observations.ts";

function digest(trials: unknown[]) {
  return createHash("sha256").update(JSON.stringify(trials)).digest("hex");
}

export function ownerField(inputs: unknown[]) {
  const outcomes = summarizeOutcomes(inputs);
  return { experiment: "owner-field", basis: digest(outcomes.trials), ...outcomes };
}

function validatePacket(value: unknown) {
  const packet = preparePacket(value);
  return packet.verify(digest(packet.trials), isDeepStrictEqual);
}

export function reviewedField(value: unknown) {
  const { reviewed, result } = validatePacket(value);
  return { reviewed, summary: result.summary };
}

export function compareOwners(packets: unknown[]) {
  if (packets.length < 2) throw new Error("Expected two or more owner packets");
  return compareObservations(packets.map(validatePacket));
}
