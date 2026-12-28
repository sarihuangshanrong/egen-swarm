import assert from "node:assert/strict";
import { createPublicKey, generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { DurableRoom } from "../src/durable-room.ts";
import { approvalAdapter, localAdapter, memberAdmission, signedApprovalAdapter } from "../src/local-adapter.ts";
import { scriptedProfiles } from "../scripts/local-runtime.ts";
import { notebook, ownerClient, principal, type RuntimeChoice } from "../scripts/two-owners.ts";

const identity = { space: "release", thread: "offline", requester: "Ada" };
const grant = { actions: ["claim"], runs: 0, modelCalls: 0, backends: [] } as const;
const keys = () => generateKeyPairSync("ed25519");
const signed = (key: KeyObject, value: string) => sign(null, Buffer.from(value), key).toString("hex");
const temp = () => mkdtempSync(join(realpathSync(tmpdir()), "egen-roster-"));

test("ES-01, ES-19: a reopened room preserves the original set of distinct owner keys", t => {
  const root = temp();
  const file = join(root, "room.db");
  const a = keys(), b = keys();
  const ownerKeys = new Map([["A", a.publicKey], ["B", b.publicKey]]);
  const open = (pins?: Map<string, KeyObject>) => new DurableRoom(file, { ...identity, ownerKeys: pins });
  t.after(() => rmSync(root, { recursive: true, force: true }));
  assert.throws(() => open(new Map()), /Invalid owner roster/);
  assert.throws(() => open(new Map([["A", a.privateKey]])), /Invalid owner key/);
  assert.throws(() => open(new Map([["A", a.publicKey], ["B", a.publicKey]])), /Invalid owner roster/);
  const initial = open(ownerKeys);
  assert.throws(() => initial.join("Mira", "unknown", grant), /Unknown room owner/);
  initial.join("Mira", "A", grant);
  initial.close();
  open(new Map([...ownerKeys].reverse())).close();
  assert.throws(() => open(new Map([["A", b.publicKey]])), /Owner roster differs/);
  const room = open();
  assert.throws(() => localAdapter(room.member("Mira")), /Owner key required/);
  assert.throws(() => approvalAdapter(room, "Mira", "A"), /Owner key required/);
  assert.throws(() => signedApprovalAdapter(room, "Mira", "A", b.publicKey), /Owner key required/);
  const adapter = signedApprovalAdapter(room, "Mira", "A", a.publicKey);
  const challenge = "Egen Swarm local approval v1/" + adapter.ticket;
  assert.equal(adapter.connect(adapter.ticket, signed(b.privateKey, challenge)), undefined);
  const queue = adapter.connect(adapter.ticket, signed(a.privateKey, challenge))!;
  assert.deepEqual(queue.request({ type: "pending" }), { type: "pending", requests: [] });
  for (const key of ownerKeys.values()) {
    assert.ok(!JSON.stringify(room.view()).includes(key.export({ type: "spki", format: "der" }).toString("base64")));
  }
  const db = new DatabaseSync(file);
  db.exec("UPDATE rooms SET checkpoint=json_remove(checkpoint,'$.ownerKeys')");
  db.close();
  assert.throws(() => room.view(), /Owner roster changed/);
  room.close();
  assert.throws(() => open(), /Invalid owner roster/);
  const legacy = { ...identity, thread: "legacy" };
  new DurableRoom(file, legacy).close();
  assert.throws(() => new DurableRoom(file, { ...legacy, ownerKeys }), /Owner roster differs/);
});

for (const change of ["substitute", "invalid", "replace", "revise", "revoke"]) for (const reverse of [false, true]) {
  const [name, peer] = reverse ? ["Jules", "Mira"] as const : ["Mira", "Jules"] as const;
  test("ES-07, ES-19, ES-20: second host " + change + " during a choice by " + name,
    { skip: process.platform !== "darwin", timeout: 10_000 }, async t => {
      const root = temp(), file = join(root, "room.db");
      const owner = keys(), other = keys(), wrong = keys();
      const id = principal(name);
      const ownerKeys = new Map([[id, owner.publicKey], [principal(peer), other.publicKey]]);
      const room = new DurableRoom(file, { ...identity, ownerKeys });
      const second = new DurableRoom(file, identity);
      const clients: ReturnType<typeof ownerClient>[] = [];
      const deadline = AbortSignal.timeout(9_000);
      t.after(async () => {
        await Promise.allSettled(clients.map(c => c.stop()));
        second.close();
        room.close();
        rmSync(root, { recursive: true, force: true });
      });
      for (const who of [name, peer]) room.join(who, principal(who), grant);
      const bindings: AbortSignal[] = [];
      const installed = process.env.EGEN_TEST_CANDIDATE_CLI === "1" && ["replace", "revise"].includes(change);
      const profiles = scriptedProfiles();
      t.after(() => profiles.close());
      let requests = 0;
      const history: boolean[] = [];
      const runtime: RuntimeChoice = async (_, q, turn, binding) => {
        const { session, resumed } = profiles.forConnection(binding, reverse ? "hermes" : "openclaw");
        history.push(resumed);
        return session.turn(q, history.length === 1 ? "wait" : "offer", turn, () => requests++);
      };
      async function start(host: DurableRoom, who: string, path: string, choose: RuntimeChoice) {
        const opposite = who === name ? peer : name;
        mkdirSync(join(path, who), { recursive: true });
        mkdirSync(join(path, opposite), { recursive: true });
        const db = notebook(who, join(path, who, "private.db"));
        db.remember({ id: "seed", kind: "method", topic: "private", text: path === root ? "first" : "fresh" });
        db.close();
        const client = ownerClient(host, path, who, opposite, deadline, false, true, choose);
        clients.push(client);
        const { pin } = await client.enrollment();
        const key = createPublicKey({ key: Buffer.from(pin, "base64"), type: "spki", format: "der" });
        const signer = who === name ? owner : other;
        await client.start({ async admit() {
          const entry = memberAdmission(host, who, principal(who), signer.publicKey, key, Date.now() + 10_000);
          return entry.approve(signed(signer.privateKey, entry.statement))!;
        } });
        return client;
      }
      const offer: RuntimeChoice = async (who, q, turn, binding) => {
        assert.ok(!turn.aborted);
        bindings.push(binding);
        if (installed && who === name) return runtime(name, q, turn, binding);
        return { turn: q.turn, choice: "offer" };
      };
      const interrupted = ["replace", "revise", "revoke"].includes(change);
      let next: Awaited<ReturnType<typeof start>> | undefined;
      let cancelled = false;
      const first = await start(room, name, root, async (_, q, turn, binding) => {
        bindings.push(binding);
        const answer = installed ? await runtime(name, q, turn, binding) : { turn: q.turn, choice: "offer" };
        if (installed && history.length === 1) return answer;
        const entry = (key: KeyObject) => memberAdmission(second, name, id, key, keys().publicKey, Date.now() + 10_000);
        if (change === "substitute") assert.throws(() => entry(wrong.publicKey), /Owner key required/);
        if (change === "invalid") {
          const request = entry(owner.publicKey);
          assert.equal(request.approve(signed(wrong.privateKey, request.statement)), undefined);
        }
        if (change === "revise") second.owner(name, id).revise(grant);
        if (change === "revoke") second.owner(name, id).revoke();
        if (change === "replace") next = await start(second, name, join(root, "new"), offer);
        if (interrupted && !turn.aborted) await once(turn, "abort", { signal: deadline });
        cancelled = turn.aborted;
        // A late answer can still arrive after the host asks for cancellation.
        return answer;
      });
      const unaffected = await start(room, peer, root, offer);
      if (installed) assert.equal((await first.propose()).type, "wait");
      const proposal = await first.propose();
      assert.equal(cancelled, interrupted);
      assert.equal(proposal.type, interrupted ? "wait" : "send");
      if (interrupted) {
        assert.equal(first.send({ type: "send", id: "late", command: {
          type: "claim", scope: "draft", generation: 0 } }).type, "refused");
        await assert.rejects(first.propose(), /Inactive member connection/);
        assert.equal(await first.reconnect(), false);
        assert.equal((await first.retry()).type, "refused");
        if (change === "revise") next = await start(second, name, join(root, "new"), offer);
        if (next) {
          assert.equal((await next.propose()).type, "send");
          assert.notEqual(bindings[0], bindings.at(-1));
          if (installed) {
            assert.deepEqual(history, [false, true, false]);
            assert.equal(requests, 3);
          }
        }
      }
      assert.equal(unaffected.send(await unaffected.propose()).type, "recorded");
      assert.equal(first.send(proposal).type, "refused");
      assert.equal(room.view().work.draft.holder, peer);
      assert.equal(room.executions, 0);
    });
}
