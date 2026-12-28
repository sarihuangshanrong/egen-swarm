import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { DurableRoom } from "../src/durable-room.ts";
import { memberAdmission, signedApprovalAdapter } from "../src/local-adapter.ts";
import { actions, type Grant } from "../src/security.ts";
import { provisionOwner, ownerPublicKey } from "../scripts/private-approval.ts";

const grant = { actions, runs: 2, modelCalls: 0, backends: [] };
const changes: Grant[] = [
  { ...grant, execution: "allow" },
  { ...grant, actions: [...actions, "share"] },
  { ...grant, backends: ["remote"] },
  { ...grant, runs: 3 },
  { ...grant, modelCalls: 1 },
  { ...grant, reminder: { check: "clean", until: 10 } },
  { ...grant, cleanEnvironments: 3 },
];
for (const reverse of [false, true]) {
  test("ES-01, ES-19, ES-20: reject a different grant at version one for " + (reverse ? "B" : "A"),
    { skip: process.platform !== "darwin", timeout: 10_000 }, async t => {
      const root = mkdtempSync(join(realpathSync(tmpdir()), "egen-owner-scope-"));
      const signal = AbortSignal.timeout(9_000);
      const names = reverse ? ["Jules", "Mira"] : ["Mira", "Jules"];
      const signers = names.map(name => provisionOwner(name, name + "-owner", root, false, signal));
      t.after(async () => {
        await Promise.allSettled(signers.map(s => s.stop()));
        rmSync(root, { recursive: true, force: true });
      });
      const ownerKeys = new Map(await Promise.all(signers.map(async (signer, i) =>
        [names[i] + "-owner", await ownerPublicKey(signer)] as const)));
      const members = names.map(() => generateKeyPairSync("ed25519"));
      for (const [i, signer] of signers.entries()) {
        const pin = members[i]!.publicKey.export({ type: "spki", format: "der" }).toString("base64");
        assert.deepEqual(await signer.ask({ type: "bootstrap", pin }), { type: "configured" });
      }
      const open = (first: Grant) => {
        const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada", ownerKeys });
        t.after(() => room.close());
        names.forEach((name, i) => room.join(name, name + "-owner", i === 0 ? first : grant));
        return room;
      };
      async function request(room: DurableRoom, i: number) {
        const name = names[i]!, owner = name + "-owner";
        const entry = memberAdmission(room, name, owner, ownerKeys.get(owner)!, members[i]!.publicKey, Date.now() + 10_000);
        const reply = await signers[i]!.ask({ type: "enroll", statement: entry.statement });
        const adapter = entry.approve(reply);
        assert.equal(room.executions, 0);
        assert.doesNotMatch(JSON.stringify(room.view()), /modelCalls|cleanEnvironments|backends|enrollment/);
        if (!adapter) {
          assert.deepEqual(reply, { type: "refused" });
          return;
        }
        const proof = sign(null, Buffer.from("Egen Swarm local member v1/" + adapter.ticket), members[i]!.privateKey);
        const session = adapter.connect(adapter.ticket, proof.toString("hex"));
        assert.ok(session);
        return session;
      }
      const normal = open(grant);
      for (const [i, signer] of signers.entries()) {
        const name = names[i]!, owner = name + "-owner";
        const adapter = signedApprovalAdapter(normal, name, owner, ownerKeys.get(owner)!);
        const reply = await signer.ask({ type: "connect", ticket: adapter.ticket }) as { challenge: string; proof: string };
        const approval = adapter.connect(reply.challenge, reply.proof)!;
        assert.deepEqual(approval.request(await signer.ask({ type: "bound", ticket: approval.ticket })),
          { type: "pending", requests: [] });
      }
      const peer = await request(normal, 1);
      for (const change of changes) {
        assert.equal(await request(open(change), 0), undefined);
        assert.equal(peer?.request({ type: "read" }).type, "view");
      }
      assert.equal((await request(normal, 0))?.request({ type: "read" }).type, "view");
    });
}
