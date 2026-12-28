import { createPublicKey, generateKeyPairSync, sign } from "node:crypto";
import assert from "node:assert/strict";
import type { DurableRoom } from "../src/durable-room.ts";
import { approvalAdapter, memberAdmission, signedApprovalAdapter } from "../src/local-adapter.ts";
import { privatePipe, restrictedClient } from "./restricted-client.ts";

type Pending = ReturnType<ReturnType<DurableRoom["approvals"]>["pending"]>[number];

// For a new room, collect public keys before the host creates any membership.
// Only the isolated owner process ever holds the corresponding private key.
export function provisionOwner(member: string, principal: string, root: string, deny: boolean, signal: AbortSignal) {
  const child = restrictedClient(import.meta.dirname, root,
    [deny ? "deny" : "allow-once", "initial", "proof", member, principal, "1", "bootstrap"], "approval");
  return privatePipe(child, signal);
}

export async function ownerPublicKey(pipe: ReturnType<typeof privatePipe>) {
  const { type, pin } = await pipe.ready as { type: string; pin: string };
  assert.equal(type, "ready");
  assert.equal(typeof pin, "string");
  return createPublicKey(pin);
}

// A trusted harness binds the private pipe once. No owner identity travels in commands.
export function privateApproval(room: DurableRoom, member: string, principal: string,
  root: string, deny: boolean, signal: AbortSignal, replacement = false, proof = false,
  setup?: { pin: string; version: number; profile?: "claim" } | "bootstrap", prepared?: ReturnType<typeof provisionOwner>) {
  let enrollment = setup === "bootstrap" ? undefined : setup;
  const adapter = proof ? undefined : approvalAdapter(room, member, principal);
  let pinned: ReturnType<typeof signedApprovalAdapter> | undefined;
  let approvalKey: ReturnType<typeof createPublicKey> | undefined;
  const unrelated = proof ? generateKeyPairSync("ed25519").privateKey : undefined;
  let checked = 0;
  const pipe = prepared ?? privatePipe(restrictedClient(import.meta.dirname, root,
    [deny ? "deny" : "allow-once", replacement ? "replacement" : "initial", proof ? "proof" : "plain",
      ...(setup ? [member, principal, String(enrollment?.version ?? room.memberScope(member, principal).version),
        enrollment?.pin ?? "bootstrap", enrollment?.profile ?? "release"] : [])], "approval"), signal);
  let session: NonNullable<ReturnType<ReturnType<typeof approvalAdapter>["connect"]>>;
  let expected: Pending | undefined;
  const pending = { type: "pending" };

  async function bind(initial: boolean) {
    const port = pinned ?? adapter;
    assert.ok(port);
    const reply = await pipe.ask(initial ? { type: "connect", ticket: port.ticket } : { type: "connect" });
    let next;
    if (pinned) {
      const { challenge, proof } = reply as { challenge: string; proof: string };
      const bytes = Buffer.from("Egen Swarm local approval v1/" + challenge);
      assert.ok(!pinned.connect(challenge, sign(null, bytes, unrelated!).toString("hex")));
      next = pinned.connect(challenge, proof);
      assert.ok(!pinned.connect(challenge, proof));
      checked++;
    } else {
      assert.ok(!proof && adapter);
      next = adapter.connect(reply);
    }
    assert.ok(next);
    if (!initial) assert.equal(session.request(pending).type, "refused");
    session = next;
    const queue = next.request(await pipe.ask({ type: "bound", ticket: next.ticket }));
    assert.equal(queue.type, "pending");
    return queue;
  }

  return {
    async start(resume?: Pending, initial?: { pin: string; version: number }) {
      if (proof) {
        approvalKey = await ownerPublicKey(pipe);
        pinned = signedApprovalAdapter(room, member, principal, approvalKey);
        if (setup === "bootstrap") {
          assert.ok(initial);
          enrollment = initial;
          assert.deepEqual(await pipe.ask({ type: "bootstrap", pin: initial.pin }), { type: "configured" });
        }
      } else assert.deepEqual(await pipe.ready, { type: "ready" });
      const queue = await bind(true);
      assert.deepEqual(queue.requests, resume ? [resume] : []);
      expected = resume;
    },
    get checked() { return checked; },
    async admit() {
      assert.ok(enrollment && approvalKey && pinned);
      const key = createPublicKey({ key: Buffer.from(enrollment.pin, "base64"), format: "der", type: "spki" });
      const entry = memberAdmission(room, member, principal, approvalKey, key, Date.now() + 30_000);
      const consent = await pipe.ask({ type: "enroll", statement: entry.statement });
      const port = entry.approve(consent);
      assert.ok(port && !entry.approve(consent));
      return port;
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
