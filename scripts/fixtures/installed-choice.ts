import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scriptedTurn } from "../local-runtime.ts";

// One disposable CLI turn with a local scripted provider. A copied
// installation receives no room, other owner, command or grant.
const runtime = process.argv[2];
if (runtime !== "openclaw" && runtime !== "hermes") process.exit(2);
const input = JSON.parse(readFileSync(0, "utf8"));
if (!input || Object.keys(input).sort().join() !== "generation,scope,turn,type"
  || input.type !== "egen.claim.v1" || !["draft", "clean", "workaround"].includes(input.scope)
  || input.generation !== 0 || typeof input.turn !== "string" || !/^[a-f0-9-]{36}$/.test(input.turn)) process.exit(3);
let requests = 0;
const reply = await scriptedTurn(runtime, input, "offer", AbortSignal.timeout(19_500), () => requests++);
assert.equal(requests, 1);
assert.deepEqual(reply, { choice: "offer", turn: input.turn });
console.log(JSON.stringify(reply));
