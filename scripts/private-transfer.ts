import assert from "node:assert/strict";
import { createPublicKey, generateKeyPairSync, sign } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { CheckTarget } from "../src/check-evidence.ts";
import type { InspectionView } from "../src/inspection-journal.ts";
import type { reviewAdmission } from "../src/local-adapter.ts";
import { requestPrivateRetry, type RetryAction } from "../src/private-retry.ts";
import { ReviewOwners } from "../src/review-owners.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { restrictedClient, type privatePipe } from "./restricted-client.ts";
import type { privateCounts } from "./retry-transfer-metrics.ts";

type Pipe = ReturnType<typeof privatePipe>;
type Admission = ReturnType<typeof reviewAdmission>;
const refused = { type: "refused" };

// One trusted provisioning step. Only the owner's adapter holds both the
// long-lived signing key and its private notebook. Workers never open it.
export async function privateTransfer(root: string, names: string[], targets: CheckTarget[], current: CheckTarget,
  route: string, deadline: number, track: (child: ReturnType<typeof restrictedClient>) => Pipe,
  counts: ReturnType<typeof privateCounts>) {
  const members = join(root, "members"), host = join(root, "host"), owners = join(root, "owners");
  const store = join(host, "owners.db");
  mkdirSync(owners);
  for (const name of names) {
    mkdirSync(join(owners, name));
    writeFileSync(join(owners, name, "private.db"), "", { flag: "wx" });
  }
  const registry = new ReviewOwners(store);
  try {
    const people = names.map((member, index) => {
      const payer = "account-" + member;
      const scope = (required: CheckTarget) => ({ space: "archive-0", required, member, payer,
        version: "1", ask: false, answerScope: false, review: "share" });
      const peer = names[1 - index]!;
      const signer = track(restrictedClient(join(owners, member), join(owners, peer),
        [JSON.stringify([scope(targets[index]!), scope(current)]), "continuity", String(findingDeadlineMs),
          String(deadline), route === "veto" ? "retained" : route], "private-owner", members, host));
      let lastProof: string | undefined, lastPin: string | undefined;
      const worker = (prior: boolean) => {
        const own = join(members, member), other = join(members, peer);
        const policy = route === "veto" ? "retry-veto" : "retry-private-" + route;
        const file = prior ? "own.db" : "fresh.db";
        return track(restrictedClient(own, other, [member, payer, join(own, file), join(other, file), policy,
          prior ? "acquire" : "apply", join(owners, member, "private.db"), join(owners, peer, "private.db"), store],
        "inspection", owners, host));
      };
      async function challenge(admission: Admission, pin: string, before: InspectionView) {
        assert.notEqual(pin, lastPin);
        lastPin = pin;
        if (!lastProof) return;
        const alternate = generateKeyPairSync("ed25519");
        const wrong = sign(null, Buffer.from(admission.statement), alternate.privateKey).toString("hex");
        assert.equal(admission.approve(wrong), undefined);
        counts.blockedSigners++;
        // A complete request on the previous connection must fail both
        // before and after approval of the new member key.
        const probe = { type: "private", proof: lastProof, action: { type: "advise", first: before,
          input: { turn: "probe", view: before, canShare: true } } };
        assert.deepEqual(await signer.ask(probe), refused);
        counts.blockedEarly++;
        return probe;
      }
      function bind(client: Pipe, login: unknown, brief: Parameters<typeof requestPrivateRetry>[1]["brief"]) {
        return (action: RetryAction) => requestPrivateRetry(action, {
          brief,
          async approve(request) {
            assert.deepEqual(await signer.ask({ type: "private", proof: login, action: request }), refused);
            counts.blockedLogins++;
            return client.ask({ type: "approve-private", action: request });
          },
          async consult(request, proof) {
            lastProof = proof;
            const message = { type: "private", proof, action: request };
            const response = await signer.ask(message);
            assert.deepEqual(await signer.ask(message), refused);
            counts.blockedReplays++;
            return response;
          },
        });
      }
      return { signer, scope, worker, challenge, bind };
    });
    for (const person of people) {
      const { pin } = await person.signer.ready as { pin: string };
      const key = createPublicKey({ key: Buffer.from(pin, "base64"), type: "spki", format: "der" });
      assert.ok(registry.register(person.scope(current), key));
    }
    return { registry, people };
  } catch (error) {
    registry.close();
    throw error;
  }
}
