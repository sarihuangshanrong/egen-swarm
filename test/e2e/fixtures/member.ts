import { once } from "node:events";
import assert from "node:assert/strict";
import type { Reply } from "../../../src/member-channel.ts";

async function ask(request: unknown): Promise<Reply> {
  const response = once(process, "message");
  process.send!(request);
  const [reply] = await response;
  return reply;
}

const first = await ask({ type: "read" });
assert.equal(first.type, "view");
const command = { type: "claim", scope: "clean", generation: first.view.work.clean.generation };
const offer = { type: "send", id: "first", command };
const other = process.argv[2];
await ask({ ...offer, member: other });
await ask({ ...offer, command: { ...command, actor: other } });
await ask({ type: "pending", member: other });
await ask(offer);
await ask(offer);
await ask({ type: "read" });
process.disconnect();
