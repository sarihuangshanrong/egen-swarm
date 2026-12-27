import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import test from "node:test";
import { DurableRoom } from "../src/durable-room.ts";
import { approvalAdapter, pinApproval } from "../src/local-adapter.ts";

const grant = { actions: ["claim", "dispatch"], runs: 1, modelCalls: 0, backends: [] } as const;

test("ES-19, ES-20: a ticket alone suffices on the control but cannot open the pinned approval port", t => {
  const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
  t.after(() => room.close());
  room.join("Mira", "Bo", grant);
  room.join("Jules", "Ada", grant);
  const control = approvalAdapter(room, "Mira", "Bo");
  const pending = { type: "pending" };
  const empty = { type: "pending", requests: [] };
  assert.deepEqual(control.connect(control.ticket)?.request(pending), empty);
  const a = generateKeyPairSync("ed25519"), b = generateKeyPairSync("ed25519");
  const proof = (ticket: string, key = a.privateKey) =>
    sign(null, Buffer.from("Egen Swarm local approval v1/" + ticket), key).toString("hex");
  const port = pinApproval(approvalAdapter(room, "Mira", "Bo"), a.publicKey);
  const other = pinApproval(approvalAdapter(room, "Jules", "Ada"), b.publicKey);
  assert.equal(port.connect(port.ticket, undefined), undefined);
  assert.equal(port.connect(port.ticket, proof(port.ticket, b.privateKey)), undefined);
  assert.equal(other.connect(other.ticket, proof(other.ticket)), undefined);
  const first = port.connect(port.ticket, proof(port.ticket))!;
  assert.equal(port.connect(port.ticket, proof(port.ticket)), undefined);
  assert.equal(port.connect(first.ticket, proof(port.ticket)), undefined);
  assert.deepEqual(first.request(pending), empty);
  const second = port.connect(first.ticket, proof(first.ticket))!;
  assert.equal(first.request(pending).type, "refused");
  const delayed = approvalAdapter(room, "Mira", "Bo");
  room.owner("Mira", "Bo").revise(grant);
  assert.equal(second.request(pending).type, "refused");
  assert.equal(port.connect(second.ticket, proof(second.ticket)), undefined);
  assert.equal(pinApproval(delayed, a.publicKey).connect(delayed.ticket, proof(delayed.ticket)), undefined);
  assert.ok(other.connect(other.ticket, proof(other.ticket, b.privateKey)));
  assert.doesNotMatch(JSON.stringify(room.view()), /PUBLIC KEY|signature|ticket|proof/);
});

test("Paired proof reports require all connections including reconnects and the original payer", async () => {
  const { readFileSync } = await import("node:fs");
  const { ownerResults } = await import("../scripts/two-owners.ts");
  const { trials } = JSON.parse(readFileSync("docs/evidence/2026-12-27-approval-proof.json", "utf8"));
  assert.ok(ownerResults(trials, "proof").complete);
  assert.ok(!ownerResults(trials.slice(0, -1), "proof").complete);
  for (const patch of [{ checked: 2 }, { peerRuns: 1 }, { wallMs: 30001 }, { calls: 1 }, { retries: 1 }]) {
    const changed = structuredClone(trials);
    Object.assign(changed[1], patch);
    assert.ok(!ownerResults(changed, "proof").complete);
  }
});
