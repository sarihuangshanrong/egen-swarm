import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { DurableRoom } from "../src/durable-room.ts";
import { scriptedSession } from "../scripts/local-runtime.ts";
import { localAdapter } from "../src/local-adapter.ts";
import { privateApproval } from "../scripts/private-approval.ts";
import { ownerClient, notebook, principal } from "../scripts/two-owners.ts";

const cli = process.env.EGEN_TEST_CANDIDATE_CLI === "1";
for (const change of ["control", "revoke", "replace"]) for (const reverse of [false, true]) {
  test("ES-07, ES-19: " + change + " during a signed candidate turn / " + (reverse ? "Jules" : "Mira"),
    { skip: process.platform !== "darwin", timeout: 12_000 }, async t => {
      const root = mkdtempSync(join(realpathSync(tmpdir()), "egen-candidate-"));
      const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
      const signal = AbortSignal.timeout(10_000);
      const clients: ReturnType<typeof ownerClient>[] = [];
      const signers: ReturnType<typeof privateApproval>[] = [];
      t.after(async () => {
        await Promise.allSettled([...signers, ...clients].map(c => c.stop()));
        room.close();
        rmSync(root, { recursive: true, force: true });
      });
      const names = reverse ? ["Jules", "Mira"] : ["Mira", "Jules"];
      for (const name of names) {
        room.join(name, principal(name), { actions: ["claim"], runs: 0, modelCalls: 0, backends: [] });
        mkdirSync(join(root, name));
        const db = notebook(name, join(root, name, "private.db"));
        db.remember({ id: "seed", kind: "method", topic: "private", text: "synthetic" });
        db.close();
      }
      const profile = cli ? scriptedSession(reverse ? "hermes" : "openclaw") : undefined;
      t.after(() => profile?.close());
      let cancelled = false, requests = 0;
      const questions = [0, 0];
      for (const [i, name] of names.entries()) {
        const client = ownerClient(room, root, name, names[1 - i]!, signal, false, true, async (_, q, turn) => {
          questions[i]!++;
          if (!i) {
            const interrupt = () => {
              if (change === "revoke") room.owner(name, principal(name)).revoke();
              if (change === "replace") {
                const next = localAdapter(room.member(name));
                assert.ok(next.connect(next.ticket));
              }
              cancelled = turn.aborted;
            };
            if (profile) return profile.turn(q, "offer", turn, () => {
              requests++;
              interrupt();
            });
            interrupt();
          } else assert.ok(!turn.aborted);
          // Simulate a transport that delivers a late offer despite cancellation.
          return { turn: q.turn, choice: "offer" };
        });
        clients.push(client);
        const owner = privateApproval(room, name, principal(name), root, false, signal, false, true,
          { ...await client.enrollment(), profile: "claim" });
        signers.push(owner);
        await owner.start();
        await client.start(owner);
      }
      const [first, peer] = clients;
      const proposal = await first!.propose();
      assert.equal(proposal.type, change === "control" ? "send" : "wait");
      assert.equal(cancelled, change !== "control");
      assert.equal(requests, Number(cli));
      if (change !== "control") await assert.rejects(first!.propose(), /Inactive member connection/);
      assert.equal(peer!.send(await peer!.propose()).type, "recorded");
      assert.equal(room.view().work.draft.holder, names[1]);
      assert.equal(first!.send(proposal).type, "refused");
      assert.deepEqual(questions, [1, 1]);
      assert.equal(room.executions, 0);
    });
}


test("A failed replacement cannot cancel a live client or affect an unrelated peer", t => {
  const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
  t.after(() => room.close());
  const grant = { actions: ["claim"], runs: 0, modelCalls: 0, backends: [] } as const;
  room.join("Mira", "A", grant);
  room.join("Jules", "B", grant);
  const member = room.member("Mira");
  const old = member.client();
  const live = member.client();
  const peer = room.member("Jules").client();
  live.connect();
  peer.connect();
  const first = live.invalidated!;
  assert.throws(old.connect, /Stale client/);
  assert.equal(first.aborted, false);
  live.connect();
  assert.ok(first.aborted);
  assert.equal(live.invalidated!.aborted, false);
  room.owner("Mira", "A").revise(grant);
  assert.ok(live.invalidated!.aborted);
  assert.equal(peer.invalidated!.aborted, false);
});
