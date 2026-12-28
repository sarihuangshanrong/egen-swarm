import assert from "node:assert/strict";
import { generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import test from "node:test";
import { DurableRoom } from "../src/durable-room.ts";
import { approvalAdapter, localAdapter, memberAdmission, pinApproval } from "../src/local-adapter.ts";

const grant = { actions: ["claim", "dispatch"], runs: 1, modelCalls: 0, backends: [] } as const;
const read = { type: "read" };
const claim = { type: "send", id: "one", command: { type: "claim", scope: "clean", generation: 0 } };
const keys = () => generateKeyPairSync("ed25519");
const signed = (key: KeyObject, value: string) => sign(null, Buffer.from(value), key).toString("hex");
const proof = (key: KeyObject, ticket: string, purpose = "member") =>
  signed(key, "Egen Swarm local " + purpose + " v1/" + ticket);

function setup() {
  const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
  room.join("Mira", "Bo", grant);
  room.join("Jules", "Ada", grant);
  return { room, owner: keys(), member: keys(), peer: keys() };
}

test("ES-01, ES-19: signed approvals leave the ordinary member ticket transferable", t => {
  const { room, owner } = setup();
  t.after(() => room.close());
  const port = pinApproval(approvalAdapter(room, "Mira", "Bo"), owner.publicKey);
  assert.ok(port.connect(port.ticket, proof(owner.privateKey, port.ticket, "approval")));
  const member = localAdapter(room.member("Mira"));
  assert.equal(member.connect(member.ticket)?.request(read).type, "view");
});

test("ES-01, ES-19, ES-20: scoped consent cannot be reused for another key, ticket, grant or purpose", t => {
  const { room, owner, member, peer } = setup();
  t.after(() => room.close());
  const enroll = (key = member.publicKey, principal = "Bo") =>
    memberAdmission(room, "Mira", principal, owner.publicKey, key, 1000, () => 1);
  assert.throws(() => enroll(owner.publicKey), /Separate/);
  assert.throws(() => enroll(member.publicKey, "Ada"), /Wrong owner/);
  const entry = enroll();
  const consent = signed(owner.privateKey, entry.statement);
  assert.equal(enroll(peer.publicKey).approve(consent), undefined);
  assert.equal(enroll().approve(consent), undefined);
  assert.equal(entry.approve(signed(peer.privateKey, entry.statement)), undefined);
  const altered = JSON.parse(entry.statement);
  assert.equal(altered[0], "Egen Swarm local enrollment v2");
  assert.deepEqual(altered[9], { ...grant, execution: "ask", cleanEnvironments: null, reminder: null });
  const legacy = altered.slice(0, 9);
  legacy[0] = "Egen Swarm local enrollment v1";
  assert.equal(entry.approve(signed(owner.privateKey, JSON.stringify(legacy))), undefined);
  for (const index of altered.keys()) {
    const changed = [...altered];
    changed[index] = "other";
    assert.equal(entry.approve(signed(owner.privateKey, JSON.stringify(changed))), undefined);
  }
  const port = entry.approve(consent)!;
  assert.equal(entry.approve(consent), undefined);
  assert.equal(port.connect(port.ticket, undefined), undefined);
  assert.equal(port.connect(port.ticket, consent), undefined);
  const first = port.connect(port.ticket, proof(member.privateKey, port.ticket))!;
  const before = room.view();
  for (const key of [peer.privateKey, owner.privateKey, member.privateKey]) {
    const purpose = key === member.privateKey ? "approval" : "member";
    assert.equal(port.connect(first.ticket, proof(key, first.ticket, purpose)), undefined);
    assert.equal(first.request(read).type, "view");
  }
  assert.deepEqual(room.view(), before);
  const next = port.connect(first.ticket, proof(member.privateKey, first.ticket))!;
  assert.equal(port.connect(first.ticket, proof(member.privateKey, first.ticket)), undefined);
  assert.equal(first.request(claim).type, "refused");
  assert.equal(next.request({ type: "pending" }).type, "refused");
  assert.equal(next.request(claim).type, "recorded");
  assert.equal(next.request({ type: "send", id: "two", command: { type: "dispatch", scope: "clean", generation: 1 } }).type, "refused");
  assert.equal(room.owner("Mira", "Bo").pending().length, 1);
  assert.equal(room.executions, 0);
  assert.doesNotMatch(JSON.stringify(room.view()), /ticket|signature|enrollment|Owner-|BEGIN PUBLIC/);
});

for (const reason of ["expiry", "revision", "revocation"] as const) {
  test("ES-07, ES-19: admission stops on " + reason + " even with valid signatures", t => {
    const { room, owner, member } = setup();
    t.after(() => room.close());
    let now = 10;
    const entry = memberAdmission(room, "Mira", "Bo", owner.publicKey, member.publicKey, 20, () => now);
    const port = entry.approve(signed(owner.privateKey, entry.statement))!;
    const active = port.connect(port.ticket, proof(member.privateKey, port.ticket))!;
    assert.equal(active.request(read).type, "view");
    if (reason === "expiry") now = 20;
    else if (reason === "revision") room.owner("Mira", "Bo").revise(grant);
    else room.owner("Mira", "Bo").revoke();
    assert.equal(active.request(read).type, "refused");
    now = 10;
    assert.equal(active.request(claim).type, "refused");
    assert.equal(port.connect(active.ticket, proof(member.privateKey, active.ticket)), undefined);
    assert.equal(room.executions, 0);
    assert.ok(room.member("Jules").read());
  });
}

test("A missing connection check removes delivery credit and retains all attempts and charges", async () => {
  const { readFileSync } = await import("node:fs");
  const { ownerResults } = await import("../scripts/two-owners.ts");
  for (const mode of ["membership", "parallel"] as const) {
    const { trials } = JSON.parse(readFileSync("docs/evidence/2026-12-27-" + mode + ".json", "utf8"));
    const baseline = ownerResults(trials, mode);
    assert.ok(baseline.complete && "summary" in baseline);
    for (const edit of [{ replays: 0 }, { established: 0 }, { refused: 1 }]) {
      const changed = structuredClone(trials);
      Object.assign(changed[1].connections[0], edit);
      const report = ownerResults(changed, mode);
      assert.ok(!report.complete && "summary" in report);
      const scored = report.summary[mode]!;
      assert.equal(scored.verified, 3);
      assert.equal(scored.unitsPerVerified, 8 / 3);
      assert.equal(scored.msPerVerified, baseline.summary[mode]!.wallMs / 3);
      assert.equal(scored.stops, 6);
    }
    const revoked = trials.find((r: { route: string; condition: string }) => r.route === mode && r.condition === "revoked");
    revoked.connections[1].refused = 0;
    const result = ownerResults(trials, mode);
    assert.ok(!result.complete && "summary" in result);
    assert.equal(result.summary[mode]?.stops, 5);
  }
});
