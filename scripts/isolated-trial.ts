import assert from "node:assert/strict";
import { createPublicKey } from "node:crypto";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { finding } from "../src/check-evidence.ts";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { inspectionAdapter } from "../src/local-adapter.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { queryArchive } from "./finding-trial.ts";
import type { IsolatedPlan, IsolatedRow } from "./isolated-metrics.ts";
import { privatePipe, restrictedClient } from "./restricted-client.ts";

// The fixture controls enrollment. A reconnect reuses the same client key
// and rotates the session ticket without issuing another member binding.
export async function inspectionPair(
  root: string, names: string[], policy: string, withdraw: string, journal: InspectionJournal,
  requester: ReturnType<InspectionJournal["bind"]>, reviewMs: number, signal: AbortSignal,
  pipes: ReturnType<typeof privatePipe>[], row: Pick<IsolatedRow, "proofs" | "refusedReplays" | "denied">,
) {
  const payer = (name: string) => "account-" + name;
  for (const name of names) {
    mkdirSync(join(root, name));
    // The peer file must exist even if its process has not started yet.
    writeFileSync(join(root, name, "own.db"), "", { flag: "wx" });
  }
  for (const [i, name] of names.entries()) {
    const folder = join(root, name), peer = join(root, names[1 - i]!);
    const child = restrictedClient(folder, peer, [name, payer(name), join(folder, "own.db"), join(peer, "own.db"),
      policy === "decline" && name === withdraw ? "expiry" : policy, name === withdraw ? "unanswered" : "answered"], "inspection");
    pipes.push(privatePipe(child, signal));
  }
  return Promise.all(pipes.map(async (pipe, i) => {
    const name = names[i]!;
    const ready = await pipe.ready as { denied: number; pin: string };
    assert.deepEqual(ready, { denied: 2, pin: ready.pin });
    row.denied += ready.denied;
    const key = createPublicKey({ key: Buffer.from(ready.pin, "base64"), type: "spki", format: "der" });
    const adapter = inspectionAdapter(journal.bind(name), key, reviewMs);
    async function connect(ticket: string) {
      const signature = await pipe.ask({ type: "connect", ticket });
      const connected = adapter.connect(ticket, signature);
      if (!connected) return;
      void pipe.exited.then(connected.close, connected.close);
      row.proofs++;
      assert.ok(!adapter.connect(ticket, signature));
      row.refusedReplays++;
      return connected;
    }
    const session = await connect(adapter.ticket);
    assert.ok(session);
    const read = () => {
      const response = session.request({ type: "read" });
      assert.equal(response.type, "view");
      assert.deepEqual(response.view, requester.read());
      return response.view;
    };
    return { name, session, pipe, read, connect, adapter };
  }));
}

export async function isolatedTrial(plan: IsolatedPlan, shortenNotice = false): Promise<IsolatedRow> {
  const start = performance.now();
  const { scenario, policy, swap, reverse, revoked } = plan;
  const row: IsolatedRow = { ...plan, denied: 0, proofs: 0, refusedReplays: 0, refusedStale: 0, attempts: 0,
    first: 0, posts: 0, postRetries: 0, offers: 0, startRetries: 0, confirmed: false, reservations: 0,
    launches: 0, result: null, interrupted: false, wallUs: 0 };
  const root = realpathSync(mkdtempSync(join(tmpdir(), "egen-pair-")));
  const signal = AbortSignal.timeout(findingDeadlineMs);
  const names = reverse ? ["Ren", "Mira"] : ["Mira", "Ren"];
  const withdraw = swap ? "Ren" : "Mira";
  const active = new Set([...names, "Requester", "Jules"]);
  const payer = (name: string) => "account-" + name;
  const released = scenario === "released";
  const required = released ? { snapshot: "109", operation: "Captions", revision: "Quartz 2", target: "Italian" }
    : { snapshot: "111", operation: "Sync", revision: "Wren 9", target: "two devices" };
  const journal = new InspectionJournal(":memory:", "checks", { required, records: [] }, name =>
    active.has(name) ? { payer: payer(name), version: "1", ask: names.includes(name), answerScope: name === "Requester" } : undefined);
  const pipes: ReturnType<typeof privatePipe>[] = [];
  try {
    const requester = journal.bind("Requester"), holder = journal.bind("Jules");
    const offer = released ? holder.volunteer(findingDeadlineMs) : undefined;
    assert.ok(journal.linkReply(1, released ? 1 : 0, released ? "offered" : "open"));
    const members = await inspectionPair(root, names, policy, withdraw, journal, requester, findingDeadlineMs, signal, pipes, row);
    const present = () => members.filter(m => active.has(m.name));
    let notice = { thread: "hours", event: "e1", until: 11 };
    async function observe(turn: number, remove = false) {
      const drafts = await Promise.all(present().map(async member => ({
        member, command: await member.pipe.ask({ type: "observe", public: { view: member.read(),
          members: [...active], thread: "checks/" + required.snapshot, turn,
          notice } }),
      })));
      if (remove) active.delete(withdraw);
      for (const { member, command } of drafts) {
        if (!active.has(member.name)) assert.deepEqual(member.session.request({ type: "read" }), { type: "refused" });
        if ((command as { type: string }).type === "wait") {
          assert.deepEqual(command, { type: "wait" });
          continue;
        }
        assert.deepEqual(command, { type: "ask", revision: 1 });
        row.attempts++;
        const response = member.session.request(command);
        if (!active.has(member.name)) {
          assert.equal(response.type, "refused");
          row.refusedStale++;
        }
        if (response.type === "posted") {
          assert.equal(requester.questions()!.at(-1)?.askedBy, member.name);
          row.postRetries++;
          assert.equal(member.session.request(command).type, "refused");
        }
      }
      row.posts = requester.questions()!.length;
      assert.ok(row.posts <= 1);
      if (turn === 9) row.first = row.posts;
    }
    await observe(9, revoked);
    // A public membership change is visible before the original turn closes.
    if (shortenNotice) notice = { ...notice, event: "e2", until: 10 };
    if (revoked || shortenNotice) await observe(9);
    if (row.first && (scenario === "staying" || scenario === "leaving")) {
      row.confirmed = requester.answerScope(1, "confirmed");
      assert.ok(row.confirmed);
    }
    if (released) assert.ok(holder.release(offer!));
    await observe(10);
    if (!row.first && row.posts && scenario === "staying") {
      row.confirmed = requester.answerScope(1, "confirmed");
      assert.ok(row.confirmed);
    }
    const drafts = await Promise.all(present().map(async member => ({
      member, command: await member.pipe.ask({ type: "opening", view: member.read() }),
    })));
    for (const { member, command } of drafts) {
      if ((command as { type: string }).type === "wait") {
        assert.deepEqual(command, { type: "wait" });
        continue;
      }
      assert.deepEqual(command, { type: "volunteer", revision: 1 });
      row.offers++;
      const response = member.session.request(command);
      if (response.type === "refused") continue;
      assert.equal(response.type, "offered");
      const launch = await member.pipe.ask(response);
      assert.deepEqual(launch, { type: "start", id: response.id });
      const authorized = member.session.request(launch);
      assert.equal(authorized.type, "launch");
      row.startRetries++;
      assert.equal(member.session.request(launch).type, "refused");
      assert.ok(journal.reserved(payer(member.name)));
      const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
      assert.ok(remaining > 0 && !row.launches);
      row.launches++;
      assert.ok(journal.settle(response.id, queryArchive(authorized.target, remaining)));
    }
    for (const member of present()) member.read();
    const view = requester.read()!;
    row.result = finding(view.required, view.records) ?? null;
    if (revoked) assert.ok(!journal.reserved(payer(withdraw)));
    assert.doesNotMatch(JSON.stringify(view), /account-|unanswered|answered|private|ticket|proof|handle/);
    await Promise.all(pipes.map(pipe => pipe.close()));
  } catch {
    row.interrupted = true;
    await Promise.allSettled(pipes.map(pipe => pipe.stop()));
  } finally {
    row.reservations = names.filter(n => journal.reserved(payer(n))).length;
    journal.close();
    rmSync(root, { recursive: true, force: true });
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return row;
}
