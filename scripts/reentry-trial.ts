import assert from "node:assert/strict";
import { createPublicKey } from "node:crypto";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { finding } from "../src/check-evidence.ts";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { inspectionReentry } from "../src/local-adapter.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { queryArchive } from "./finding-trial.ts";
import { inspectionPair } from "./isolated-trial.ts";
import { privatePipe, restrictedClient } from "./restricted-client.ts";
import { emptyRow, reentryReviewMs as reviewMs, type ReentryPlan } from "./reentry-metrics.ts";

const key = (pin: string) => createPublicKey({ key: Buffer.from(pin, "base64"), type: "spki", format: "der" });

export async function reentryTrial(plan: ReentryPlan) {
  const start = performance.now(), expiresAt = Date.now() + findingDeadlineMs;
  const signal = AbortSignal.timeout(findingDeadlineMs);
  const row = emptyRow(plan);
  const { policy, point, snapshot, reverse } = plan;
  const started = point === "delayed" || point === "missing";
  const name = reverse ? "Ren" : "Mira", other = reverse ? "Mira" : "Ren";
  const payer = "account-" + name;
  const required = snapshot === "109" ? { snapshot, operation: "Captions", revision: "Quartz 2", target: "Italian" }
    : { snapshot, operation: "Sync", revision: "Wren 9", target: "two devices" };
  const root = realpathSync(mkdtempSync(join(tmpdir(), "egen-reentry-")));
  const members = join(root, "members"), fresh = join(root, "fresh"), owner = join(root, "owner");
  const pipes: ReturnType<typeof privatePipe>[] = [];
  let version = "1";
  const journal = new InspectionJournal(":memory:", "checks", { required, records: [] }, member =>
    [name, other, "Requester"].includes(member) ? { payer: "account-" + member, version: member === name ? version : "1",
      ask: member !== "Requester", answerScope: member === "Requester" } : undefined);
  try {
    for (const dir of [members, fresh, owner]) mkdirSync(dir);
    const requester = journal.bind("Requester");
    assert.ok(journal.linkReply(1, 0, "open"));
    const clients = await inspectionPair(members, [name, other], point, name, journal, requester, reviewMs, signal, pipes, row);
    const first = clients[0]!, peer = clients[1]!;
    const scope = { space: "checks", required, member: name, payer, version: "1", ask: true, answerScope: false };
    const signer = privatePipe(restrictedClient(owner, members, [JSON.stringify(scope), policy, String(reviewMs)],
      "inspection-owner"), signal);
    pipes.push(signer);
    const ownerKey = key((await signer.ready as { pin: string }).pin);
    const question = await first.pipe.ask({ type: "observe", public: { thread: "checks/" + snapshot, view: first.read(),
      members: [name, other, "Requester"], turn: 9, notice: { thread: "hours", event: "e1", until: 11 } } });
    assert.equal(first.session.request(question).type, "posted");
    assert.ok(requester.answerScope(1, "confirmed"));
    const draft = await first.pipe.ask({ type: "opening", view: first.read() });
    const original = first.session.request(draft);
    assert.equal(original.type, "offered");
    const until = first.read().commitment!.reviewAt;
    assert.deepEqual(await first.pipe.ask({ type: "accepted", id: original.id, view: first.read() }), { type: "received" });

    function refused(session: typeof first.session, cmd: unknown) {
      assert.equal(session.request(cmd).type, "refused");
      row.staleRefusals++;
    }
    async function launch(pipe: typeof first.pipe, session: typeof first.session, offer: typeof original) {
      const cmd = await pipe.ask(offer);
      const permission = session.request(cmd);
      assert.equal(permission.type, "launch");
      refused(session, cmd);
      const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
      assert.ok(!row.launches && remaining > 0);
      row.launches++;
      return queryArchive(permission.target, remaining);
    }
    const receipt = started ? await launch(first.pipe, first.session, original) : undefined;
    assert.deepEqual(await first.pipe.stop(), [null, "SIGKILL"]);
    row.exited = true;
    refused(first.session, { type: "read" });
    const stale = [{ type: "start", id: original.id }, { type: "release", id: original.id }];
    for (const cmd of stale) refused(first.session, cmd);
    const replacement = privatePipe(restrictedClient(fresh, members, [name, payer, join(fresh, "own.db"),
      join(members, other, "own.db"), "replacement", "unanswered", join(members, name, "own.db")], "inspection"), signal);
    pipes.push(replacement);
    const ready = await replacement.ready as { denied: number; pin: string };
    assert.equal(ready.denied, 4);
    row.denied += ready.denied;
    const ticket = first.session.ticket;
    assert.equal(first.adapter.connect(ticket, await replacement.ask({ type: "connect", ticket })), undefined);
    row.refusedTicket = true;
    assert.deepEqual(await signer.ask({ type: "setup", pin: ready.pin }), { type: "configured" });
    const admission = inspectionReentry(journal, name, { ownerKey, memberKey: key(ready.pin), reviewMs,
      policy: policy === "unbound" ? "immediate" : policy, expiresAt,
      rotate(previous, next) {
        if (previous !== version) return false;
        version = next;
        return true;
      } });
    const signature = await signer.ask({ type: "replace", statement: admission.statement });
    const proof = await replacement.ask({ type: "key", next: admission.next });
    row.signed = typeof signature === "string";
    const adapter = admission.admit(signature, proof);
    assert.equal(admission.admit(signature, proof), undefined);
    let session: typeof first.session | undefined;
    if (adapter) {
      const response = await replacement.ask({ type: "connect", ticket: adapter.ticket });
      session = adapter.connect(adapter.ticket, response);
      assert.ok(session);
      void replacement.exited.then(session.close, session.close);
      row.admitted = true;
      row.proofs++;
      assert.equal(adapter.connect(adapter.ticket, response), undefined);
      row.refusedReplays++;
      for (const cmd of stale) refused(session, cmd);
    }
    assert.equal(version === admission.next, row.admitted);
    if (!session || started) {
      assert.equal(peer.read().commitment?.state, started ? "pending" : "offered");
      while (Date.now() < until) await wait(until - Date.now(), undefined, { signal });
    }
    const view = peer.read();
    const offers = [await peer.pipe.ask({ type: "opening", view })];
    if (session) {
      const current = session.request({ type: "read" });
      assert.equal(current.type, "view");
      assert.deepEqual(current.view, view);
      offers.push(await replacement.ask({ type: "opening", view: current.view }));
    }
    if (point === "decline") assert.deepEqual(offers[0], { type: "wait" });
    if (started) {
      assert.equal(view.commitment?.state, "pending");
      for (const cmd of offers) assert.deepEqual(cmd, { type: "wait" });
      if (receipt && point === "delayed") {
        row.discarded = !journal.settle(original.id, receipt);
        assert.equal(journal.settle(original.id, receipt), false);
      }
    } else {
      assert.ok(view.reopened && !view.commitment);
      for (const [i, cmd] of offers.entries()) {
        if (!i && point === "decline") continue;
        assert.deepEqual(cmd, { type: "volunteer", revision: 1, generation: view.generation });
        const actor = i ? session! : peer.session;
        const offer = actor.request(cmd);
        if (offer.type === "refused") {
          assert.equal(row.launches, 1);
          continue;
        }
        assert.equal(offer.type, "offered");
        assert.notEqual(offer.id, original.id);
        const answer = await launch(i ? replacement : peer.pipe, actor, offer);
        assert.ok(journal.settle(offer.id, answer));
        assert.equal(journal.settle(offer.id, answer), false);
      }
    }
    const final = peer.read();
    row.pending = final.commitment?.state === "pending";
    row.result = finding(final.required, final.records) ?? null;
    assert.equal(requester.questions()?.length, 1);
    assert.doesNotMatch(JSON.stringify(final), /account-|ticket|proof|handle|afterReply/);
    assert.ok(![original.id, ready.pin, admission.next].some(value => JSON.stringify(final).includes(value)));
    await Promise.all(pipes.filter(p => p !== first.pipe).map(p => p.close()));
  } catch (error) {
    row.interrupted = true;
    console.error("Interrupted client replacement", plan, error instanceof Error ? error.name : "unknown");
    await Promise.allSettled(pipes.map(p => p.stop()));
  } finally {
    row.originalPayer = journal.reserved(payer);
    row.reservations = Number(row.originalPayer) + Number(journal.reserved("account-" + other));
    journal.close();
    rmSync(root, { recursive: true, force: true });
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return row;
}
