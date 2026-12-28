import { answerStatement } from "../../src/owner-device.ts";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { ownerRoom } from "../../scripts/owner-room.ts";
import type { BrowserCheck } from "../../scripts/desk-browser.ts";

export function owner(name: string) {
  const pair = generateKeyPairSync("ed25519");
  const signature = (text: string) => sign(null, Buffer.from(text), pair.privateKey).toString("hex");
  return {
    name, pin: pair.publicKey.export({ format: "der", type: "spki" }).toString("base64"),
    vote(invite: string, request: string, choice = "offer") {
      return JSON.stringify([name, JSON.parse(request)[1], choice, signature(answerStatement(invite, request, choice))]);
    },
    enroll(invite: string, bad = false) {
      const [, , statement, ticket] = JSON.parse(invite);
      const proof = [signature(statement), signature("Egen Swarm local approval v1/" + (bad ? "0" : ticket))];
      proof.push(signature(JSON.stringify(["Egen Swarm invitation consent v1", invite])));
      return JSON.stringify([name, "join", proof]);
    },
    review(invite: string, code: string, verdict: string) {
      const text = JSON.stringify(["Egen Swarm outcome review v1", invite, code, verdict]);
      return JSON.stringify([name, verdict, signature(text)]);
    },
    stop(invitation: string) {
      return JSON.stringify([name, "stop", signature(JSON.stringify(["Egen Swarm owner reply v1", invitation, "stop"]))]);
    },
    allow(request: string, action = "allow-once") {
      return JSON.stringify([name, action, signature(JSON.stringify(["Egen Swarm owner reply v1", request, action]))]);
    },
  };
}

export async function* fieldTrials(check: BrowserCheck) {
  for (const reverse of [false, true]) {
    for (const kind of ["accepted", "recovered", "expired", "withdrawn", "denied"]) {
      const start = performance.now();
      const a = owner("Mira"), b = owner("Jules");
      const writer = reverse ? b : a, checker = reverse ? a : b;
      const launches: string[] = [];
      let offset = 0;
      const room = await ownerRoom([a.pin, b.pin], async (scope, signal) => {
        launches.push(scope);
        return check(scope, signal);
      }, () => Date.now() + offset);
      try {
        const { invitations } = room.state();
        const invite = (s: typeof a) => invitations.find(v => v.name === s.name)!.request;
        for (const s of [writer, checker]) assert.ok(await room.respond(s.enroll(invite(s))));
        const first = room.state().pending!;
        assert.equal(first.name, checker.name);
        assert.equal(await room.respond(writer.allow(first.request)), undefined);
        assert.equal(await room.respond(checker.allow(first.request).replace(checker.name, writer.name)), undefined);
        assert.equal(launches.length, 0);
        if (kind === "expired") {
          offset = 120_000;
          assert.equal(room.report()!.exercise!.expiredCheck, "clean");
          await assert.rejects(room.respond(checker.allow(first.request)), /Expired/);
        } else if (kind === "withdrawn") {
          assert.ok(await room.respond(checker.stop(invite(checker))));
          assert.equal(await room.respond(checker.allow(first.request)), undefined);
        } else if (kind === "denied") {
          assert.ok(await room.respond(checker.allow(first.request, "deny")));
          assert.equal(await room.respond(checker.allow(first.request)), undefined);
        } else {
          // Ignore the first response on the recovery arm and read state once.
          const result = await room.respond(checker.allow(first.request));
          const second = (kind === "recovered" ? room.snapshot() : result)!.pending!;
          assert.equal(await room.respond(checker.allow(first.request)), undefined);
          assert.ok(await room.respond(checker.allow(second.request)));
          const accepted = room.accept(2)!;
          for (const s of [a, b]) {
            const code = accepted.outcomes.find(o => o.name === s.name)!.code;
            assert.ok(room.review(s.review(invite(s), code, "confirmed")));
          }
        }
        const data = JSON.parse(JSON.stringify(room.report()));
        const wallMs = Math.ceil(performance.now() - start);
        assert.ok(wallMs < 30_000);
        assert.deepEqual(launches, ["accepted", "recovered"].includes(kind) ? ["clean", "workaround"] : []);
        yield { kind, reverse, wallMs, launches, data };
      } finally { await room.close(); }
    }
  }
}
