import assert from "node:assert/strict";
import type { DurableRoom } from "../src/durable-room.ts";
import { approvalAdapter } from "../src/local-adapter.ts";
import { privatePipe, restrictedClient } from "./restricted-client.ts";

type Pending = ReturnType<ReturnType<DurableRoom["approvals"]>["pending"]>[number];

// A trusted harness binds the private pipe once. No owner identity travels in commands.
export function privateApproval(room: DurableRoom, member: string, principal: string,
  root: string, deny: boolean, signal: AbortSignal, replacement = false) {
  const adapter = approvalAdapter(room, member, principal);
  const child = restrictedClient(import.meta.dirname, root,
    [deny ? "deny" : "allow-once", replacement ? "replacement" : "initial"], true);
  const pipe = privatePipe(child, signal);
  let session: NonNullable<ReturnType<typeof adapter.connect>>;
  let expected: Pending | undefined;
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
    async start(resume?: Pending) {
      assert.deepEqual(await pipe.ready, { type: "ready" });
      const queue = await bind(true);
      assert.deepEqual(queue.requests, resume ? [resume] : []);
      expected = resume;
    },
    checkEmpty() {
      assert.deepEqual(session.request(pending), { type: "pending", requests: [] });
    },
    async prepare() {
      const before = session.request(pending);
      assert.equal(before.type, "pending");
      assert.equal(before.requests.length, 1);
      if (expected) assert.deepEqual(before.requests, [expected]);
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
