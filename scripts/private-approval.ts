import assert from "node:assert/strict";
import type { DurableRoom } from "../src/durable-room.ts";
import { approvalAdapter } from "../src/local-adapter.ts";
import { privatePipe, restrictedClient } from "./restricted-client.ts";

// A trusted harness binds the private pipe once. No owner identity travels in commands.
export function privateApproval(room: DurableRoom, member: string, principal: string,
  root: string, deny: boolean, signal: AbortSignal) {
  const adapter = approvalAdapter(room, member, principal);
  const child = restrictedClient(import.meta.dirname, root, [deny ? "deny" : "allow-once"], true);
  const pipe = privatePipe(child, signal);
  let session: NonNullable<ReturnType<typeof adapter.connect>>;
  const pending = { type: "pending" };

  async function bind(initial: boolean) {
    const ticket = await pipe.ask(initial ? { type: "connect", ticket: adapter.ticket } : { type: "connect" });
    const next = adapter.connect(ticket);
    assert.ok(next);
    if (!initial) assert.equal(session.request(pending).type, "refused");
    session = next;
    const queue = next.request(await pipe.ask({ type: "bound", ticket: next.ticket }));
    assert.equal(queue.type, "pending");
    return queue;
  }

  return {
    async start() {
      assert.deepEqual(await pipe.ready, { type: "ready" });
      assert.deepEqual((await bind(true)).requests, []);
    },
    checkEmpty() {
      assert.deepEqual(session.request(pending), { type: "pending", requests: [] });
    },
    async prepare() {
      const before = session.request(pending);
      assert.equal(before.type, "pending");
      assert.equal(before.requests.length, 1);
      assert.deepEqual(await pipe.ask(before), { type: "reconnect" });
      const after = await bind(false);
      assert.deepEqual(after, before);
      const decision = await pipe.ask(after);
      const request = before.requests[0]!;
      assert.deepEqual(decision, { type: "decide", id: request.id, answer: deny ? "deny" : "allow-once" });
      const bound = session;
      return { request, submit: () => bound.request(decision).type === "decided" };
    },
    close: pipe.close, stop: pipe.stop,
  };
}
