import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { createPublicKey } from "node:crypto";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { CheckResult, CheckTarget } from "../src/check-evidence.ts";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { reviewAdmission } from "../src/local-adapter.ts";
import { reviewRecovery } from "../src/review-recovery.ts";
import { observationCounts, type PendingPlan, type PendingRow } from "./pending-observer-metrics.ts";
import type { Survival } from "./survival-metrics.ts";
import { pendingObserver, type PendingChoice } from "./pending-observer.ts";
import { privateTransfer } from "./private-transfer.ts";
import { acquisition, privateCounts, type PrivatePlan, type PrivateRow, type RetryPlan, type RetryRow } from "./retry-transfer-metrics.ts";
import { concurrentRow, question, type ConcurrentRow, type ConcurrentPlan } from "./concurrent-metrics.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { privatePipe, restrictedClient } from "./restricted-client.ts";

const key = (pin: string) => createPublicKey({ key: Buffer.from(pin, "base64"), type: "spki", format: "der" });
const clean = (value: object) => assert.doesNotMatch(JSON.stringify(value), /account-|receiver|token|reference|run-|signature/);

export function concurrentTrial(plan: ConcurrentPlan): Promise<ConcurrentRow>;
export function concurrentTrial(plan: RetryPlan): Promise<RetryRow>;
export function concurrentTrial(plan: PrivatePlan): Promise<PrivateRow>;
export function concurrentTrial(plan: PendingPlan, version: (version: string) => void, survival?: Survival): Promise<PendingRow>;
export async function concurrentTrial(plan: ConcurrentPlan | RetryPlan | PrivatePlan | PendingPlan,
  version?: (version: string) => void, survival?: Survival) {
  const pending = plan.snapshot === "124" || plan.snapshot === "125" ? plan : undefined;
  const observed = observationCounts();
  const isolated = plan.snapshot === "122" || plan.snapshot === "123";
  const counts = privateCounts();
  let custody: Awaited<ReturnType<typeof privateTransfer>> | undefined;
  const transfer = "history" in plan ? plan : undefined;
  const earlier = acquisition();
  const { snapshot, scenario, route, reverse } = plan;
  const row = concurrentRow(plan);
  const start = performance.now(), deadline = Date.now() + findingDeadlineMs;
  const signal = AbortSignal.timeout(findingDeadlineMs);
  let currentStart = start;
  const priorTarget = (snapshot: string) => snapshot === "116" ? { snapshot, operation: "Transcode", revision: "Lark 8", target: "Opus" }
    : { snapshot, operation: "Restore", revision: "Pine 2", target: "incremental" };
  const currentTarget = snapshot === "118" ? { snapshot, operation: "Sync", revision: "Finch 9", target: "offline changes" }
    : snapshot === "119" ? { snapshot, operation: "Export", revision: "Aster 3", target: "Markdown" }
    : snapshot === "122" ? { snapshot, operation: "Compress", revision: "Jade 7", target: "lossless" }
    : snapshot === "123" ? { snapshot, operation: "Restore", revision: "Maple 5", target: "annotations" }
    : snapshot === "124" ? { snapshot, operation: "Export", revision: "Rowan 6", target: "footnotes" }
    : snapshot === "125" ? { snapshot, operation: "Render", revision: "Sable 3", target: "diagrams" }
    : priorTarget(snapshot);
  const root = realpathSync(mkdtempSync(join(tmpdir(), "egen-concurrent-")));
  const names = reverse ? ["Ren", "Mira"] : ["Mira", "Ren"];
  const payer = (name: string) => "account-" + name;
  const observerGrant = (name: string) => pending && name === names[0] ? { localObserver: true } : {};
  const members = join(root, "members"), host = isolated || pending ? join(root, "host") : root;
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
  const hideOnce = new Set<string>();
  const lookup = (reference: string) => new Promise<unknown>((resolve, reject) => {
    const sequence = ++row.lookups;
    replies.set(sequence, resolve);
    const hide = hideOnce.delete(reference)
      || (sequence === 1 && (scenario === "transient" || scenario === "late" || scenario === "solo"));
    child.send({ type: "lookup", reference, sequence, hide });
    receiver.exited.then(() => reject(new Error("Status pipe closed")), reject);
  });
  const shared = reviewRecovery(lookup);

  async function seed(index: number, prior?: { target: CheckTarget; clears: boolean }) {
    const q = prior ? question() : row.questions[index]!;
    const target = prior?.target ?? currentTarget;
    const space = prior ? "archive-0" : "archive-" + index;
    const receiverKey = key((await receiver.ready as { pin: string }).pin);
    let initial = true;
    const open = () => {
      const journal = new InspectionJournal(join(host, index + ".db"), space, { required: target, records: [] }, member => {
        if (member === "Original" && !initial || member === names[0] && row.revoked) return;
        return { payer: payer(member), version: "1", review: "share", ...observerGrant(member) };
      }, Date.now, receiverKey);
      stores.add(journal);
      return journal;
    };
    async function launch(journal: InspectionJournal, lose: boolean) {
      const reference = journal.pendingReview();
      assert.ok(reference);
      if (lose && (prior || scenario === "delayed" || scenario === "withdraw-retry")) hideOnce.add(reference);
      const unknown = prior ? !prior.clears : scenario === "unknown" || scenario === "withdraw" || scenario === "absent";
      const payload = { type: "launch", target, reference, deadline, lose, recorded: lose && unknown ? null : reference };
      q.launches++;
      if (prior) earlier.priorLaunches++;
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
    return { space, journal, reader, before, q, launch, target, prior, open };
  }

  async function enroll(index: number, room: Awaited<ReturnType<typeof seed>>) {
    const { journal, space, launch, target, prior } = room;
    const name = names[index]!, own = join(members, name), other = join(members, names[1 - index]!);
    const policy = pending ? (index ? scenario === "backup" || scenario === "revoked-first" ? "public" : "decline"
      : route === "cli-gate" ? "pending-gate" : scenario === "withdraw-retry" ? "single-lookup" : "public")
      : transfer ? "retry-" + (route === "cold" ? "direct" : route)
      : scenario === "withdraw" ? "single-lookup" : index ? "public"
      : scenario === "solo" || scenario === "decline" ? "decline" : scenario === "withhold" ? "withhold" : "public";
    const file = !prior && (route === "fresh" || route === "direct") ? "fresh.db" : "own.db";
    const phase = transfer ? prior ? "acquire" : "apply" : "answered";
    const person = custody?.people[index];
    const client = person?.worker(!!prior) ?? track(restrictedClient(own, other, [name, payer(name), join(own, file),
      join(other, file), policy, phase], "inspection", pending ? host : other));
    const dir = join(root, phase + "-signer-" + index);
    if (!person) mkdirSync(dir);
    const scope = { space, required: target, member: name, payer: payer(name), version: "1",
      ask: false, answerScope: false, review: "share", ...observerGrant(name) };
    const signer = person?.signer ?? track(restrictedClient(dir, members, [JSON.stringify(scope), "review",
      String(findingDeadlineMs), String(deadline)], "inspection-owner", pending ? host : members));
    const ready = await client.ready as { pin: string; denied: number };
    assert.equal(ready.denied, person ? 8 : 2);
    row.denied += ready.denied;
    const trust = custody ? { owners: custody.registry } : { ownerKey: key((await signer.ready as { pin: string }).pin) };
    assert.deepEqual(await signer.ask({ type: "setup", pin: ready.pin }), { type: "configured" });
    const admission = reviewAdmission(journal, name, { memberKey: key(ready.pin), ...trust,
      reviewMs: findingDeadlineMs, expiresAt: deadline, inspect: { async read(scope) {
        assert.deepEqual(scope, target);
        return launch(journal, false);
      } } });
    const stale = await person?.challenge(admission, ready.pin, room.before);
    const signature = await signer.ask({ type: "admit", statement: admission.statement });
    const adapter = admission.approve(signature)!;
    if (stale) {
      assert.deepEqual(await signer.ask(stale), { type: "refused" });
      counts.blockedStale++;
    }
    const proof = await client.ask({ type: "review-connect", ticket: adapter.ticket });
    const session = adapter.connect(adapter.ticket, proof);
    assert.ok(session);
    row.admissions++;
    const consult = person?.bind(client, proof, () => {
      const brief = session.request({ type: "brief" });
      return brief.type === "brief" ? brief : undefined;
    });
    const views: typeof room.before[] = [];
    return { index, client, signer, session, room, consult, views };
  }
  type Peer = Awaited<ReturnType<typeof enroll>>;

  async function wave(peers: Peer[], observedTurn?: PendingChoice, attention?: "wake" | "wait") {
    if (observedTurn) assert.equal(peers.length, 1);
    const prepared = await Promise.all(peers.map(async ({ session, client, room, consult, views }) => {
      const turn = observedTurn ?? session.prepareRecovery()!;
      clean(turn.input);
      assert.deepEqual(turn.input.view, room.before);
      row.turns++;
      let advice: { retry: boolean } | undefined;
      if (consult && !room.prior && views.length) {
        const reply = await consult({ type: "advise", first: views[0]!, input: turn.input }) as { retry: boolean };
        assert.deepEqual(reply, { type: "suggestion", retry: reply.retry });
        assert.equal(typeof reply.retry, "boolean");
        counts.suggestions++;
        counts.recommended += Number(reply.retry);
        advice = { retry: reply.retry };
        assert.equal(session.request({ type: "brief" }).type, "brief");
      }
      if (consult) views.push(turn.input.view);
      const choice = await client.ask({ ...turn.input, ...advice, ...(attention && { attention }) }) as { type: string };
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
      if (outcome.type === "posted") q.postUs = Math.ceil((performance.now() - currentStart) * 1000);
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

  async function acquire(history: Exclude<RetryPlan["history"], "none">) {
    // Use two independent prior tasks in the same space. The client
    // observes its own opening and never receives the fault schedule.
    const prior: Peer[] = [];
    for (const [index, name] of names.entries()) {
      const clears = history === "both" || (history === "mixed" && name === "Mira");
      const room = await seed(index + 2, { target: priorTarget(name === "Mira" ? "116" : "117"), clears });
      prior.push(await enroll(index, room));
    }
    const next = await wave(prior);
    assert.equal(next.length, 2);
    await wave(next);
    for (const { session, client, signer, room, consult, views } of prior) {
      const current = session.request({ type: "read" });
      assert.equal(current.type, "view");
      clean(current.view);
      assert.equal(current.view.records.length, 0);
      assert.equal(room.q.launches, 1);
      assert.ok(room.journal.reserved(payer("Original")));
      for (const name of names) assert.ok(!room.journal.reserved(payer(name)));
      earlier.priorReopened += room.q.released;
      if (consult) {
        assert.deepEqual(await consult({ type: "observe", first: views[0]!, next: views[1]!, after: current.view }), { type: "done" });
        counts.saved++;
      } else assert.deepEqual(await client.ask({ type: "observe-retry", view: current.view }), { type: "done" });
      session.close();
      await Promise.all(consult ? [client.close()] : [client.close(), signer.close()]);
      pipes.delete(client);
      if (!consult) pipes.delete(signer);
      room.journal.close();
      stores.delete(room.journal);
    }
    earlier.priorLookups = row.lookups;
    earlier.priorMisses = row.misses;
    currentStart = performance.now();
    earlier.acquisitionUs = Math.floor((currentStart - start) * 1000);
  }

  try {
    mkdirSync(members);
    for (const name of names) {
      mkdirSync(join(members, name));
      writeFileSync(join(members, name, "own.db"), "", { flag: "wx" });
      if (isolated || route === "fresh" || route === "direct") writeFileSync(join(members, name, "fresh.db"), "", { flag: "wx" });
    }
    if (isolated || pending) mkdirSync(host);
    if (isolated) {
      custody = await privateTransfer(root, names, names.map(name => priorTarget(name === "Mira" ? "116" : "117")),
        currentTarget, route, deadline, track, counts);
    }
    if (transfer && transfer.history !== "none") await acquire(transfer.history);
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
    if (pending && version) {
      await pendingObserver({ root, start, signal, plan: pending, counts: observed, version, survival,
        first: first.session, second: second.session,
        request: () => first.client.ask({ type: "review-attention" }),
        async peer() {
          if (scenario === "revoked-first") {
            row.revoked = true;
            assert.equal(first.session.request({ type: "brief" }).type, "refused");
          }
          await wave([second]);
          if (!a.q.released) return false;
          await compete(a, [second]);
          return true;
        },
        async member(turn, attention) {
          const interested = await wave([first], turn, attention);
          if (interested.length) {
            row.retried++;
            await wave(interested);
          }
          await compete(a, [first]);
        },
      });
    } else {
      const interested = await wave(peers);
      if ((transfer || route === "reconsider" || route === "separate-retry") && interested.length) {
        row.retried++;
        await wave(interested);
      }
      for (const room of new Set([a, b])) {
        await compete(room, peers.filter(p => p.room === room && !(row.revoked && !p.index)));
      }
    }
    for (const peer of peers) peer.session.close();
    assert.deepEqual(await receiver.ask({ type: "counts" }), {
      launches: row.questions.reduce((n, q) => n + q.launches, earlier.priorLaunches), queries: row.lookups,
    });
    if (survival) {
      assert.ok(pending && route === "cli-parallel" && a === b);
      const view = a.reader.read()!;
      const reference = a.journal.pendingReview();
      a.journal.close();
      stores.delete(a.journal);
      const reopened = a.open();
      assert.deepEqual(reopened.bind("Requester").read(), view);
      assert.equal(reopened.pendingReview(), reference);
      assert.equal(!!reference, a.q.pending);
      survival.reservations = ["Original", ...names].map(name => reopened.reserved(payer(name)));
      survival.reopened = true;
    }
    await Promise.all([...pipes].map(p => p.close()));
  } catch (error) {
    row.interrupted = true;
    console.error("Interrupted concurrent trial", plan, error instanceof Error
      ? error.stack?.split("\n").filter(l => l.includes(" at ")).slice(0, 3) : "unknown");
    await Promise.allSettled([...pipes].map(p => p.stop()));
  } finally {
    custody?.registry.close();
    for (const store of stores) store.close();
    rmSync(root, { recursive: true, force: true });
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return pending ? { ...row, ...observed } : isolated ? { ...row, ...earlier, ...counts } : transfer ? { ...row, ...earlier } : row;
}
