import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { createPublicKey } from "node:crypto";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { CheckResult } from "../src/check-evidence.ts";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { reviewAdmission } from "../src/local-adapter.ts";
import { reviewRecovery } from "../src/review-recovery.ts";
import { concurrentRow, type ConcurrentPlan } from "./concurrent-metrics.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { privatePipe, restrictedClient } from "./restricted-client.ts";

const key = (pin: string) => createPublicKey({ key: Buffer.from(pin, "base64"), type: "spki", format: "der" });
const clean = (value: object) => assert.doesNotMatch(JSON.stringify(value), /account-|receiver|token|reference|run-|signature/);

export async function concurrentTrial(plan: ConcurrentPlan) {
  const { snapshot, scenario, route, reverse } = plan;
  const row = concurrentRow(plan);
  const start = performance.now(), deadline = Date.now() + findingDeadlineMs;
  const signal = AbortSignal.timeout(findingDeadlineMs);
  const target = snapshot === "116" ? { snapshot, operation: "Transcode", revision: "Lark 8", target: "Opus" }
    : { snapshot, operation: "Restore", revision: "Pine 2", target: "incremental" };
  const root = realpathSync(mkdtempSync(join(tmpdir(), "egen-concurrent-")));
  const names = reverse ? ["Ren", "Mira"] : ["Mira", "Ren"];
  const payer = (name: string) => "account-" + name;
  const members = join(root, "members");
  const pipes = new Set<ReturnType<typeof privatePipe>>();
  const stores = new Set<InspectionJournal>();
  function track(child: ReturnType<typeof fork>) {
    const pipe = privatePipe(child, signal);
    pipes.add(pipe);
    return pipe;
  }
  const child = fork(join(import.meta.dirname, "fixtures/exit-receiver.ts"), [],
    { env: {}, execArgv: [], stdio: ["ignore", "ignore", "inherit", "ipc"] });
  const receiver = track(child);

  // Only status requests overlap. Match each reply on the private pipe.
  const replies = new Map<number, (proof: unknown) => void>();
  child.on("message", (message: { sequence?: number; proof?: unknown }) => {
    if (message.sequence === undefined) return;
    const resolve = replies.get(message.sequence);
    assert.ok(resolve);
    replies.delete(message.sequence);
    if (message.proof === null) row.misses++;
    resolve(message.proof);
  });
  const lookup = (reference: string) => new Promise<unknown>((resolve, reject) => {
    const sequence = ++row.lookups;
    replies.set(sequence, resolve);
    const hide = sequence === 1 && (scenario === "transient" || scenario === "late" || scenario === "solo");
    child.send({ type: "lookup", reference, sequence, hide });
    receiver.exited.then(() => reject(new Error("Status pipe closed")), reject);
  });
  const shared = reviewRecovery(lookup);

  async function seed(index: number) {
    const q = row.questions[index]!;
    const space = "archive-" + index;
    const receiverKey = key((await receiver.ready as { pin: string }).pin);
    let initial = true;
    const open = () => {
      const journal = new InspectionJournal(join(root, index + ".db"), space, { required: target, records: [] }, member => {
        if (member === "Original" && !initial || member === names[0] && row.revoked) return;
        return { payer: payer(member), version: "1", review: "share" };
      }, Date.now, receiverKey);
      stores.add(journal);
      return journal;
    };
    async function launch(journal: InspectionJournal, lose: boolean) {
      const reference = journal.pendingReview();
      assert.ok(reference);
      const payload = { type: "launch", target, reference, deadline, lose,
        recorded: lose && (scenario === "unknown" || scenario === "withdraw") ? null : reference };
      q.launches++;
      const reply = await receiver.ask(payload) as { type: string; result: CheckResult };
      assert.deepEqual(await receiver.ask(payload), { type: "duplicate" });
      if (lose) {
        assert.deepEqual(reply, { type: "lost" });
        return;
      }
      assert.equal(reply.type, "receipt");
      return reply.result;
    }
    const old = open();
    const holder = old.bind("Original");
    await holder.inspectLater(holder.reviewOffer(findingDeadlineMs, 0)!, () => launch(old, true));
    assert.ok(old.pendingReview());
    old.close();
    stores.delete(old);
    initial = false;
    const journal = open();
    const reader = journal.bind("Requester");
    const before = reader.read()!;
    assert.equal(before.commitment?.state, "pending");
    clean(before);
    return { space, journal, reader, before, q, launch };
  }

  async function enroll(index: number, room: Awaited<ReturnType<typeof seed>>) {
    const { journal, space, launch } = room;
    const name = names[index]!, own = join(members, name), other = join(members, names[1 - index]!);
    const policy = scenario === "withdraw" ? "single-lookup" : index ? "public"
      : scenario === "solo" || scenario === "decline" ? "decline" : scenario === "withhold" ? "withhold" : "public";
    const client = track(restrictedClient(own, other, [name, payer(name), join(own, "own.db"),
      join(other, "own.db"), policy, "answered"], "inspection"));
    const dir = join(root, "signer-" + index);
    mkdirSync(dir);
    const scope = { space, required: target, member: name, payer: payer(name), version: "1",
      ask: false, answerScope: false, review: "share" };
    const signer = track(restrictedClient(dir, members, [JSON.stringify(scope), "review",
      String(findingDeadlineMs), String(deadline)], "inspection-owner"));
    const ready = await client.ready as { pin: string; denied: number };
    assert.equal(ready.denied, 2);
    row.denied += ready.denied;
    const ownerKey = key((await signer.ready as { pin: string }).pin);
    assert.deepEqual(await signer.ask({ type: "setup", pin: ready.pin }), { type: "configured" });
    const admission = reviewAdmission(journal, name, { memberKey: key(ready.pin), ownerKey,
      reviewMs: findingDeadlineMs, expiresAt: deadline, inspect: { async read(scope) {
        assert.deepEqual(scope, target);
        return launch(journal, false);
      } } });
    const signature = await signer.ask({ type: "admit", statement: admission.statement });
    const adapter = admission.approve(signature)!;
    const proof = await client.ask({ type: "review-connect", ticket: adapter.ticket });
    const session = adapter.connect(adapter.ticket, proof);
    assert.ok(session);
    row.admissions++;
    return { index, client, session, room };
  }
  type Peer = Awaited<ReturnType<typeof enroll>>;

  async function wave(peers: Peer[]) {
    const prepared = await Promise.all(peers.map(async ({ session, client, room }) => {
      const turn = session.prepareRecovery()!;
      clean(turn.input);
      assert.deepEqual(turn.input.view, room.before);
      row.turns++;
      const choice = await client.ask(turn.input) as { type: string };
      if (choice.type === "wait") row.waits++;
      else assert.equal(choice.type, "lookup");
      return { turn, choice, room };
    }));
    const work = prepared.map(({ turn, choice, room }) => {
      const recover = route === "independent" || route === "separate-retry" ? reviewRecovery(lookup) : shared;
      const promise = recover(room.journal, turn, choice);
      assert.equal(turn.dispatch(choice), undefined);
      return promise.then(released => { if (released) room.q.released++; });
    });
    if (scenario === "revoked") {
      row.revoked = true;
      assert.equal(peers[0]!.session.request({ type: "brief" }).type, "refused");
    }
    await Promise.all(work);
    assert.equal(replies.size, 0);
    return peers.filter((peer, i) => prepared[i]!.choice.type === "lookup"
      && peer.session.request({ type: "read" }).type === "view" && peer.room.reader.read()?.commitment?.state === "pending");
  }

  async function compete(room: Peer["room"], peers: Peer[]) {
    const { reader, q, before, journal } = room;
    const current = reader.read()!;
    if (!q.released) assert.deepEqual(current, before);
    else {
      assert.deepEqual(current, { ...before, commitment: null });
      const choices = await Promise.all(peers.map(async peer => {
        const brief = peer.session.request({ type: "brief" });
        assert.equal(brief.type, "brief");
        clean(brief);
        row.offers++;
        const choice = await peer.client.ask(brief) as { type: string };
        return { peer, choice };
      }));
      // Freeze both voluntary offers before delivering either command.
      const winners = choices.flatMap(({ peer, choice }) => {
        if (choice.type === "wait") return [];
        const offered = peer.session.request(choice);
        if (offered.type === "refused") { row.conflicts++; return []; }
        assert.equal(offered.type, "offered");
        return [{ peer, offered }];
      });
      assert.equal(winners.length, 1);
      const { peer, offered } = winners[0]!;
      const action = await peer.client.ask(offered);
      const work = peer.session.request(action);
      assert.equal(work.type, "reading");
      assert.equal(peer.session.request(action).type, "refused");
      await work.ready;
      const receipt = work.take();
      assert.equal(receipt.type, "review");
      assert.equal(work.take().type, "refused");
      row.publications++;
      const decision = await peer.client.ask(receipt);
      const outcome = peer.session.request(decision);
      if (outcome.type === "posted") q.postUs = Math.ceil((performance.now() - start) * 1000);
      else { assert.equal(outcome.type, "withheld"); row.withheld++; }
      assert.equal(peer.session.request(decision).type, "refused");
    }
    const view = reader.read()!;
    assert.ok(view.records.length <= 1 && view.commitment?.state !== "offered");
    q.result = view.records[0] ?? null;
    q.authorIndex = view.author ? names.indexOf(view.author) : -1;
    q.pending = view.commitment?.state === "pending";
    q.reserved = ["Original", ...names].map(name => journal.reserved(payer(name)));
  }

  try {
    mkdirSync(members);
    for (const name of names) {
      mkdirSync(join(members, name));
      writeFileSync(join(members, name, "own.db"), "", { flag: "wx" });
    }
    const a = await seed(0);
    const b = scenario === "split" ? await seed(1) : a;
    const first = await enroll(0, a);
    if (scenario === "late") {
      await wave([first]);
      assert.deepEqual(a.reader.read(), a.before);
      first.session.close();
    }
    const second = await enroll(1, b);
    const peers = scenario === "late" ? [second] : [first, second];
    const interested = await wave(peers);
    if ((route === "reconsider" || route === "separate-retry") && interested.length) {
      row.retried++;
      await wave(interested);
    }
    for (const room of new Set([a, b])) {
      await compete(room, peers.filter(p => p.room === room && !(row.revoked && !p.index)));
    }
    for (const peer of peers) peer.session.close();
    assert.deepEqual(await receiver.ask({ type: "counts" }), {
      launches: row.questions.reduce((n, q) => n + q.launches, 0), queries: row.lookups,
    });
    await Promise.all([...pipes].map(p => p.close()));
  } catch (error) {
    row.interrupted = true;
    console.error("Interrupted concurrent trial", plan, error instanceof Error
      ? error.stack?.split("\n").filter(l => l.includes(" at ")).slice(0, 3) : "unknown");
    await Promise.allSettled([...pipes].map(p => p.stop()));
  } finally {
    for (const store of stores) store.close();
    rmSync(root, { recursive: true, force: true });
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return row;
}
