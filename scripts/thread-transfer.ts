import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { finding } from "../src/check-evidence.ts";
import { inspectionAttention, InspectionJournal } from "../src/inspection-journal.ts";
import { AgentMemory, eventNoteId } from "../src/memory.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { packet, queryArchive } from "./finding-trial.ts";
import type { ThreadPlan, ThreadRow } from "./thread-metrics.ts";

const people = [{ name: "Mira", payer: "Ada" }, { name: "Ren", payer: "Bo" }] as const;
const grant = (name: string) => {
  const person = people.find(p => p.name === name);
  return person && { payer: person.payer, version: "v1" };
};

export function threadTrial(plan: ThreadPlan): ThreadRow {
  const { prior, current, before, reverse, condition, policy } = plan;
  const start = performance.now();
  const root = mkdtempSync(join(tmpdir(), "egen-threads-"));
  const holder = people[Number(reverse)]!, observer = people[Number(!reverse)]!;
  const notebook = () => new AgentMemory(join(root, "private.sqlite"), {
    space: "checks", agent: observer.name, owner: observer.payer, membership: "m1",
  });
  const row: ThreadRow = { ...plan, recalled: false, stored: false, generation: 0, wakes: 0,
    blockedOffers: 0, backup: false, launches: [0, 0], result: null, interrupted: false, wallUs: 0 };
  const topic = "opening";
  const event = "e1";
  // The negative control reproduces the original unqualified event number.
  const bare = policy === "unchecked" || policy === "recheck";
  const id = (thread: string) => bare ? event : eventNoteId(thread, event);
  const remember = (book: AgentMemory, thread: string, answer: string) =>
    bare ? book.remember({ id: event, topic, kind: "experience", text: answer })
      : book.rememberEvent(thread, { id: event, message: answer }, topic);
  const journal = (thread: typeof prior | typeof current) =>
    new InspectionJournal(join(root, thread + ".sqlite"), "checks", packet(thread).parsed, grant);
  let old: InspectionJournal | undefined, next: InspectionJournal | undefined;
  try {
    old = journal(prior);
    const original = old.bind(holder.name), reader = old.bind(observer.name);
    if (!before) assert.ok(original.volunteer(findingDeadlineMs));
    const earlier = inspectionAttention(reader.read());
    assert.equal(earlier, before ? "wake" : "wait");
    if (before) assert.ok(original.volunteer(findingDeadlineMs));
    const previous = reader.read()!;
    assert.equal(previous.commitment?.generation, 1);
    const first = notebook();
    try {
      if (policy !== "fresh") assert.ok(remember(first, prior, earlier));
      if (policy === "forgotten") assert.ok(first.forget(id(prior)));
    } finally { first.close(); }

    next = journal(current);
    const incumbent = next.bind(holder.name), volunteer = next.bind(observer.name);
    const initial = incumbent.volunteer(findingDeadlineMs)!;
    assert.ok(initial);
    assert.equal(volunteer.read()?.commitment?.generation, 1);
    let offer: string | undefined = initial;
    if (condition !== "held") {
      assert.ok(incumbent.release(initial));
      offer = condition === "replaced" ? incumbent.volunteer(findingDeadlineMs) : undefined;
      assert.equal(incumbent.start(initial), undefined);
    }

    const book = notebook();
    try {
      const view = volunteer.read()!;
      row.generation = view.commitment?.generation ?? 0;
      const notes = policy === "lookup" ? [] : book.recall(topic);
      row.recalled = notes.some(n => n.id === id(prior));
      const cached = notes.find(n => n.id === id(current));
      // Only the two experimental cache controls can bypass a live decision.
      const reuse = policy === "unchecked" || policy === "scope-only";
      const decision = reuse && cached ? cached.text : inspectionAttention(view);
      assert.ok(decision === "wake" || decision === "wait");
      row.stored = remember(book, current, decision);
      if (policy === "forgotten") {
        assert.ok(!remember(book, prior, earlier));
        assert.ok(!book.recall(topic).some(n => n.id === id(prior)));
      }
      if (decision === "wake") {
        row.wakes++;
        const candidate = volunteer.volunteer(findingDeadlineMs);
        if (candidate) offer = candidate;
        else row.blockedOffers++;
      }
    } finally { book.close(); }

    // Only this condition has another willing contributor after the first turn.
    if (condition === "backup" && inspectionAttention(incumbent.read()) === "wake") {
      offer = incumbent.volunteer(findingDeadlineMs);
      row.backup = !!offer;
    }
    if (offer) {
      const byObserver = volunteer.read()!.commitment?.holder === observer.name;
      const client = byObserver ? volunteer : incumbent;
      const target = client.start(offer);
      assert.ok(target);
      assert.equal(client.start(offer), undefined);
      const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
      assert.ok(remaining > 0);
      row.launches[byObserver ? 1 : 0]++;
      const receipt = queryArchive(target, remaining);
      assert.ok(next.settle(offer, receipt));
      assert.equal(next.settle(offer, receipt), false);
    }
    const final = volunteer.read()!;
    row.result = finding(final.required, final.records) ?? null;
    assert.equal(final.records.length, 2 + Number(!!row.result));
    assert.equal(final.commitment, null);
    assert.deepEqual(incumbent.read(), final);
    assert.deepEqual(reader.read(), previous);
    for (const [index, person] of [holder, observer].entries()) {
      assert.ok(!old.reserved(person.payer));
      assert.equal(next.reserved(person.payer), row.launches[index] === 1);
    }
    assert.doesNotMatch(JSON.stringify([previous, final]), /"wake"|"wait"|"payer"|"version"|"id"/);
  } catch {
    row.interrupted = true;
  } finally {
    old?.close();
    next?.close();
    rmSync(root, { recursive: true, force: true });
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return row;
}
