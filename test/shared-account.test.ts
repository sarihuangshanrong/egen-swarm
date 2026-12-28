import assert from "node:assert/strict";
import { generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test, { type TestContext } from "node:test";
import { DurableRoom } from "../src/durable-room.ts";
import { memberAdmission } from "../src/local-adapter.ts";
import { actions } from "../src/security.ts";
import { qualified } from "../src/space.ts";

const purpose = "Help people understand what works offline.";
const grant = { actions: ["claim", "dispatch", "draft", "share"], runs: 3,
  execution: "allow", modelCalls: 0, backends: [] } as const;
const readOnly = { actions: [], runs: 0, modelCalls: 0, backends: [] } as const;
const keys = () => generateKeyPairSync("ed25519");
const signText = (key: KeyObject, text: string) => sign(null, Buffer.from(text), key).toString("hex");
const account = { type: "account" };
const refused = { type: "refused" };
const practice = { kind: "practice", thread: "first", source: "e1", text: "Report configured use for patches." };

function setup(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), "egen-account-"));
  const file = join(root, "store.db");
  const owners = { Ada: keys(), Bo: keys() };
  const ownerKeys = new Map(Object.entries(owners).map(([id, key]) => [id, key.publicKey]));
  const first = { space: "release", thread: "first", requester: "Editor" };
  const rooms = new Set<DurableRoom>();
  t.after(() => {
    for (const room of rooms) room.close();
    rmSync(root, { recursive: true, force: true });
  });
  function open(identity: ConstructorParameters<typeof DurableRoom>[1]) {
    const room = new DurableRoom(file, identity);
    rooms.add(room);
    return room;
  }
  function connect(room: DurableRoom, name: string, id: keyof typeof owners) {
    const member = keys();
    const entry = memberAdmission(room, name, id, owners[id].publicKey, member.publicKey, Date.now() + 10_000);
    const adapter = entry.approve(signText(owners[id].privateKey, entry.statement))!;
    return adapter.connect(adapter.ticket, signText(member.privateKey, "Egen Swarm local member v1/" + adapter.ticket))!;
  }
  function close(room: DurableRoom) { rooms.delete(room); room.close(); }
  return { open, close, connect, first, ownerKeys, file };
}

for (const reverse of [false, true]) {
  test("ES-07, ES-11, ES-18: founding purpose and dissent survive departure / reverse " + reverse,
    { timeout: 10_000 }, t => {
      const { open, close, connect, first, ownerKeys } = setup(t);
      const room = open({ ...first, ownerKeys, purpose });
      const [founder, peer] = reverse ? ["Jules", "Mira"] as const : ["Mira", "Jules"] as const;
      const order = [[founder, "Ada"], [peer, "Bo"]] as const;
      for (const [name, id] of reverse ? order.toReversed() : order) room.join(name, id, grant);
      const original = connect(room, founder, "Ada");
      const colleague = connect(room, peer, "Bo");
      const send = (id: string, command: object) =>
        assert.equal(original.request({ type: "send", id, command }).type, "recorded");
      for (const scope of ["clean", "workaround"] as const) {
        send(scope, { type: "claim", scope, generation: 0 });
        send("run-" + scope, { type: "dispatch", scope, generation: 1 });
        const op = room.view().work[scope].operation!;
        room.resolve(op, "completed");
        room.reconcile(op);
      }
      send("volunteer", { type: "claim", scope: "draft", generation: 0 });
      send("text", { type: "draft", text: qualified, sources: ["run/42", "run/43"] });
      room.accept(first.requester, 1);
      const before = room.view();
      const request = { type: "share", id: "a", contribution: practice };
      assert.deepEqual(original.request(request), { type: "shared", id: 1 });
      assert.deepEqual(original.request(request), { type: "shared", id: 1 });
      const clean = before.events.find(e => e.type === "sandbox.observed" && e.scope === "clean")!;
      const reservation = { kind: "reservation", practice: 1, text: "First use still fails.",
        source: clean.id, thread: first.thread };
      assert.deepEqual(colleague.request({ ...request, contribution: reservation }), { type: "shared", id: 2 });
      assert.deepEqual(room.view(), before);
      const saved = room.member(peer).account();
      assert.equal(saved.purpose, purpose);
      assert.equal(saved.history.length, 2);
      assert.deepEqual(saved.history[1]!.evidence, clean);
      assert.deepEqual(saved.practices, [{ id: 1, reservations: [2], goalsSinceUse: 0 }]);
      const admin = open(first);
      admin.owner(founder, "Ada").revoke();
      admin.member(peer).pause();
      assert.deepEqual(original.request(account), refused);
      assert.deepEqual(original.request(request), refused);
      assert.deepEqual(colleague.request(account), refused);
      assert.equal(admin.owner(founder, "Ada").usage().spent, 2);
      close(admin);
      close(room);
      const restored = open(first);
      assert.equal(restored.view().accepted, 1);
      assert.throws(() => restored.member(peer).account(), /Inactive/);
      restored.member(peer).resume();
      assert.deepEqual(restored.member(peer).account(), saved);
      assert.throws(() => connect(restored, founder, "Ada"), /Inactive/);
      const next = open({ ...first, requester: "Reader", thread: "next", ownerKeys, purpose });
      assert.throws(() => next.member(founder), /Unknown membership/);
      next.join(peer, "Bo", readOnly);
      const reader = connect(next, peer, "Bo");
      const result = reader.request(account);
      assert.equal(result.type, "account");
      assert.equal(result.account.practices[0]!.goalsSinceUse, 1);
      assert.deepEqual(result.account.history, saved.history);
      assert.equal(result.account.history[0]!.evidence.actor, first.requester);
      assert.equal(next.view().events[0]!.id, "e1");
      assert.equal(next.view().events[0]!.actor, "Reader");
      const offer = { type: "send", id: "offer", command: { type: "claim", scope: "draft", generation: 0 } };
      const reuse = { ...request, contribution: { ...reservation, thread: "next", source: "e1" } };
      assert.deepEqual(reader.request(offer), refused);
      assert.deepEqual(reader.request(reuse), refused);
      assert.equal(next.view().events.length, 1);
      next.owner(peer, "Bo").revise({ ...readOnly, actions: ["claim", "share"] });
      assert.deepEqual(reader.request(account), refused);
      const volunteer = connect(next, peer, "Bo");
      assert.deepEqual(volunteer.request(request), refused);
      assert.deepEqual(volunteer.request(reuse), { type: "shared", id: 3 });
      assert.equal(volunteer.request(offer).type, "recorded");
      assert.equal(next.view().work.draft.holder, peer);
      assert.deepEqual(next.owner(peer, "Bo").usage(), { spent: 0, reserved: 0, calls: 0 });
      assert.equal(next.executions, 0);
      assert.equal(restored.executions, 2);
      assert.deepEqual(restored.member(peer).account().practices[0]!.reservations, [2, 3]);
    });
}

test("ES-11, ES-19: a different audience, malformed citation or silent peer cannot change the account", t => {
  const { first, ownerKeys, open } = setup(t);
  assert.throws(() => open({ ...first, purpose }), /Owner roster required/);
  const room = open({ ...first, ownerKeys, purpose });
  room.join("Mira", "Ada", grant);
  const member = room.member("Mira");
  assert.equal(member.share("one", practice), 1);
  assert.throws(() => member.share("one", { ...practice, text: "Another practice" }), /Different contribution/);
  for (const change of [{ source: "e9" }, { kind: "reservation", practice: 9 }, { actor: "Jules" },
    { belief: 0.5 }, { text: "token=private" }, { kind: "consensus" }]) {
    assert.throws(() => member.share("bad", { ...practice, ...change }));
  }
  const other = { ...first, thread: "second", purpose, ownerKeys };
  assert.throws(() => open({ ...other, purpose: "Changed" }), /Different organization/);
  assert.throws(() => open({ ...other, ownerKeys: new Map([["Ada", keys().publicKey]]) }), /Different organization/);
  const unrelated = open({ ...other, space: "other", thread: first.thread });
  unrelated.join("Mira", "Ada", grant);
  assert.deepEqual(unrelated.member("Mira").account().history, []);
  const second = open(other);
  second.join("Jules", "Bo", grant);
  const peer = second.member("Jules");
  peer.share("also", { ...practice, thread: "second", text: "Ask about first use." });
  assert.deepEqual(peer.account().practices.map(p => p.id), [2, 1]);
  peer.share("use", { ...practice, thread: "second", kind: "use", practice: 1 });
  assert.deepEqual(member.account().practices.map(p => p.goalsSinceUse), [0, 0]);
  assert.deepEqual(member.account().practices[0]!.reservations, []);
  assert.equal(room.view().events.length, 1);
});

test("ES-18, ES-19: a shared room requires a compatible reader and explicit posting permission", t => {
  const { open, close, file, first, ownerKeys } = setup(t);
  const room = open({ ...first, ownerKeys, purpose });
  room.join("Mira", "Ada", { ...readOnly, actions });
  assert.throws(() => room.member("Mira").share("one", practice), /policy_denied/);
  const restricted = open({ ...first, thread: "other", ownerKeys, purpose, policy: { deny: ["share"] } });
  restricted.join("Ren", "Bo", grant);
  assert.throws(() => restricted.member("Ren").share("one", { ...practice, thread: "other" }), /policy_denied/);
  assert.deepEqual(room.member("Mira").account().history, []);
  close(room);
  close(restricted);
  const db = new DatabaseSync(file);
  const formats = db.prepare("SELECT json_extract(checkpoint,'$.format') AS format FROM rooms").all();
  assert.deepEqual(formats.map(row => row.format), [3, 3]);
  db.exec("UPDATE rooms SET checkpoint=json_remove(checkpoint,'$.purpose')");
  db.close();
  assert.throws(() => open(first), /Incompatible room/);
});
