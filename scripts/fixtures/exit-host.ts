import assert from "node:assert/strict";
import { createPublicKey } from "node:crypto";
import { once } from "node:events";
import type { CheckResult, CheckTarget } from "../../src/check-evidence.ts";
import { InspectionJournal } from "../../src/inspection-journal.ts";
import { reviewAdmission } from "../../src/local-adapter.ts";
import { findingDeadlineMs } from "../finding-metrics.ts";

// The supervisor relays private messages. Only the trusted receiver side
// can address the launch, receipt, probe and recovery controls.
const [file, encoded] = process.argv.slice(2);
const { names, index, review, memberPin, ownerPin, receiverPin, target, deadline } = JSON.parse(encoded!) as {
  names: string[]; review: "share" | "withhold"; index: number; memberPin: string; ownerPin: string; receiverPin: string;
  target: CheckTarget; deadline: number;
};
const key = (pin: string) => createPublicKey({ key: Buffer.from(pin, "base64"), type: "spki", format: "der" });
const member = names[index]!;
let active = true;
const journal = new InspectionJournal(file!, "archive", { required: target, records: [] }, name =>
  (name === member && active) || name === "Requester" ? { payer: "account-" + name, version: "1", review } : undefined,
  Date.now, key(receiverPin));
const reader = journal.bind("Requester");
let complete: ((value: CheckResult) => void) | undefined;
const proposal = reviewAdmission(journal, member, {
  memberKey: key(memberPin), ownerKey: key(ownerPin), expiresAt: deadline, reviewMs: findingDeadlineMs,
  inspect: { read(scope) {
    assert.deepEqual(scope, target);
    assert.ok(!complete);
    return new Promise<CheckResult>(resolve => { complete = resolve; });
  } },
});
let adapter: ReturnType<typeof proposal.approve>;
type Session = NonNullable<ReturnType<NonNullable<typeof adapter>["connect"]>>;
let session: Session | undefined;
let interest: ReturnType<Session["prepareRecovery"]>;
let work: Extract<ReturnType<Session["request"]>, { type: "reading" }> | undefined;
process.send!({ statement: proposal.statement });
while (process.connected) {
  const [msg] = await once(process, "message");
  if (msg.type === "close") break;
  if (msg.type === "approve") {
    adapter = proposal.approve(msg.authorization);
    assert.ok(adapter && !proposal.approve(msg.authorization));
    process.send!(adapter.ticket);
  } else if (msg.type === "connect") {
    session = adapter!.connect(adapter!.ticket, msg.proof);
    assert.ok(session && !adapter!.connect(adapter!.ticket, msg.proof));
    process.send!(true);
  } else if (msg.type === "command") {
    const reply = session!.request(msg.payload);
    if (reply.type === "reading") {
      work = reply;
      assert.ok(complete);
      process.send!({ type: "launched", reference: journal.pendingReview() });
    } else process.send!(reply);
  } else if (msg.type === "prepare") {
    interest = session!.prepareRecovery();
    assert.ok(interest);
    process.send!(interest.input);
  } else if (msg.type === "revoke") {
    active = false;
    process.send!(true);
  } else if (msg.type === "dispatch") {
    assert.ok(interest);
    const reference = interest.dispatch(msg.choice);
    assert.equal(interest.dispatch(msg.choice), undefined);
    process.send!(reference ?? null);
  } else if (msg.type === "receipt") {
    assert.ok(work && complete);
    complete(msg.result);
    await work.ready;
    const receipt = work.take();
    assert.equal(work.take().type, "refused");
    process.send!(receipt);
  } else if (msg.type === "state") {
    process.send!({ view: reader.read(), reserved: names.map(name => journal.reserved("account-" + name)) });
  } else if (msg.type === "probe") {
    assert.equal(journal.settle(msg.id), false);
    assert.equal(journal.discardExitedReview(1), false);
    process.send!(journal.pendingReview());
  } else if (msg.type === "acknowledge") {
    const accepted = journal.acknowledgeReview(msg.proof);
    assert.equal(journal.acknowledgeReview(msg.proof), false);
    process.send!(accepted);
  } else throw new Error("Unknown fixture control");
}
session?.close();
journal.close();
if (process.connected) process.disconnect();
