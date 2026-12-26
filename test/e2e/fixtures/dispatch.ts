import assert from "node:assert/strict";
import { once } from "node:events";
import type { Reply } from "../../../src/member-channel.ts";

// Both processes know the same synthetic operation ID and generation.
const [ticket] = await once(process, "message");
const ready = once(process, "message");
process.send!(ticket);
assert.equal((await ready)[0], "connected");
const result = once(process, "message");
process.send!({ type: "send", id: "run", command: { type: "dispatch", scope: "clean", generation: 1 } });
const [reply] = await result as [Reply];
assert.equal(reply.type, "recorded");
assert.equal(reply.event.type, "sandbox.dispatched");
process.disconnect();
