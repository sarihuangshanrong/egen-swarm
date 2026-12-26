import assert from "node:assert/strict";
import { once } from "node:events";

// A synthetic owner approves only one clean check. No member port or room handle.
const [ticket] = await once(process, "message");
const connected = once(process, "message");
process.send!(ticket);
const [replacement] = await connected;
const pending = once(process, "message");
process.send!({ type: "pending" });
const [result] = await pending;
assert.equal(result.type, "pending");
assert.equal(result.requests.length, 1);
const [request] = result.requests;
assert.equal(request.check, "clean");
const ready = once(process, "message");
process.send!(replacement);
await ready;
const done = once(process, "message");
process.send!({ type: "decide", id: request.id, answer: process.argv[2] });
const [reply] = await done;
assert.ok(["decided", "refused"].includes(reply.type));
process.disconnect();
