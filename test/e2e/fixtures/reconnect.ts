import { once } from "node:events";
import assert from "node:assert/strict";
import type { Reply } from "../../../src/member-channel.ts";

// The test host gives the synthetic agent a ticket over its inherited private pipe.
const [initial] = await once(process, "message");
async function exchange(message: unknown) {
  const response = once(process, "message");
  process.send!(message);
  return (await response)[0];
}
const current = await exchange(initial);
const before: Reply = await exchange({ type: "read" });
assert.equal(before.type, "view");
const offer = { type: "send", id: "try-1", command: {
  type: "claim", scope: "clean", generation: before.view.work.clean.generation,
} };
assert.equal(await exchange(offer), "disconnected");
const replacement = await exchange(current);
const event: Reply = await exchange(offer);
assert.equal(event.type, "recorded");
assert.deepEqual(await exchange(offer), { type: "refused" });
assert.equal(await exchange(replacement), "refused");
process.disconnect();
