import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { packet } from "../scripts/finding-trial.ts";
import { threadResults, type ThreadRow } from "../scripts/thread-metrics.ts";
import { threadTrial } from "../scripts/thread-transfer.ts";
import { inspectionAttention, InspectionJournal } from "../src/inspection-journal.ts";
import { AgentMemory, eventNoteId } from "../src/memory.ts";
import { openStore } from "../src/database.ts";

const identity = { space: "checks", membership: "m1", agent: "Ren", owner: "Bo" };

test("ES-02, ES-17: a deletion marker blocks only the original thread, including after restart", t => {
  const root = mkdtempSync(join(tmpdir(), "egen-forget-"));
  const file = join(root, "notes.db");
  t.after(() => rmSync(root, { recursive: true }));
  const old = new AgentMemory(file, identity);
  const event = { id: "e1", message: "wait" };
  assert.ok(old.remember({ id: "e1", topic: "check", text: "wait", kind: "experience" }));
  assert.ok(old.forget("e1"));
  old.close();
  const book = new AgentMemory(file, identity);
  const peer = new AgentMemory(file, { ...identity, owner: "Ada" });
  try {
    assert.equal(book.rememberEvent("offline", event, "check"), false);
    assert.ok(book.rememberEvent("restore", event, "check"));
    assert.ok(book.rememberEvent("export", event, "check"));
    assert.deepEqual(peer.recall("check"), []);
    assert.ok(book.forget(eventNoteId("restore", "e1")));
    assert.ok(!book.rememberEvent("restore", event, "check"));
    assert.deepEqual(book.recall("check").map(n => n.id), [eventNoteId("export", "e1")]);
    assert.throws(() => eventNoteId("a/b", "e1"), /Invalid/);
    assert.throws(() => eventNoteId("a", "b/e1"), /Invalid/);
    assert.ok(book.rememberEvent("𐐀".repeat(96), event, "check"));
  } finally { peer.close(); book.close(); }
});

test("ES-04, ES-06, ES-07: a scoped wait alone misses release and an identical-looking replacement", t => {
  let active = true;
  const host = new InspectionJournal(":memory:", "room", packet("B1").parsed, name =>
    active || name === "Mira" ? { payer: name, version: "1" } : undefined, () => 0);
  const memory = new AgentMemory(":memory:", identity);
  t.after(() => { host.close(); memory.close(); });
  const reader = host.bind("Ren"), holder = host.bind("Mira");
  const offer = holder.volunteer(10)!;
  const first = reader.read()!;
  assert.equal(first.commitment?.generation, 1);
  memory.rememberEvent("restore", { id: "e1", message: inspectionAttention(first) }, "opening");
  assert.ok(holder.release(offer));
  assert.equal(memory.recall("opening")[0]?.text, "wait");
  assert.equal(inspectionAttention(reader.read()), "wake");
  assert.ok(holder.volunteer(10));
  assert.deepEqual(reader.read()?.commitment, { ...first.commitment, generation: 2 });
  assert.equal(holder.start(offer), undefined);
  assert.equal(inspectionAttention(reader.read()), "wait");
  active = false;
  assert.equal(inspectionAttention(reader.read()), "uncertain");
  assert.equal(reader.volunteer(10), undefined);
  assert.equal(host.reserved("Ren"), false);
});

test("ES-06, ES-19: opening a legacy journal cannot relaunch a pending lookup", t => {
  const dir = mkdtempSync(join(tmpdir(), "egen-journal-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const path = join(dir, "room.db");
  const open = () => new InspectionJournal(path, "room", packet("B1").parsed,
    name => ({ payer: name, version: "1" }), () => 0);
  const first = open();
  const client = first.bind("Ren");
  const offer = client.volunteer(10)!;
  assert.ok(client.start(offer));
  first.close();
  const legacy = openStore(path);
  legacy.exec("UPDATE inspection SET state = json_remove(state, '$.generation')");
  legacy.close();
  const next = open();
  try {
    const other = next.bind("Mira");
    assert.deepEqual(other.read()?.commitment, { holder: "Ren", generation: 1, reviewAt: 10, state: "pending" });
    assert.equal(next.bind("Ren").start(offer), undefined);
    assert.equal(other.volunteer(10), undefined);
    assert.equal(next.settle(offer), false);
    assert.ok(other.volunteer(10));
    assert.equal(other.read()?.commitment?.generation, 2);
    assert.ok(next.reserved("Ren"));
  } finally { next.close(); }
});

test("ES-09: a voluntary backup can supply the receipt after a missed handoff", () => {
  const plan = { prior: "A2", current: "B1", before: false, condition: "backup", reverse: true } as const;
  const blind = threadTrial({ ...plan, policy: "unchecked" });
  const checked = threadTrial({ ...plan, policy: "retained" });
  assert.ok(!blind.interrupted && !checked.interrupted);
  assert.deepEqual([blind.wakes, blind.backup, blind.launches, blind.result?.source], [0, true, [1, 0], "run-103"]);
  assert.deepEqual([checked.wakes, checked.backup, checked.launches, checked.result], [1, false, [0, 1], blind.result]);
});

test("Thread metrics keep failed work, reject missing evidence and distinguish delivery from attention", () => {
  const load = (name: string): ThreadRow[] =>
    JSON.parse(readFileSync("docs/evidence/2026-12-27-thread-" + name + ".json", "utf8")).trials;
  const rows = load("transfer");
  const { complete, summary } = threadResults(rows);
  assert.ok(complete && threadResults(load("controls"), true).complete);
  const blind = summary.unchecked!;
  assert.deepEqual([blind.cited, blind.correct, blind.missed, blind.recovered, blind.extra], [28, 16, 8, 4, 8]);
  assert.equal(blind.unitsPerCorrect, 28 / 16);
  assert.equal(blind.msPerCorrect, blind.wallUs / 16000);
  assert.equal(threadResults(rows.slice(0, -1)).complete, false);
  for (const edit of [{ recalled: true }, { generation: 2 }, { launches: [0, 1] }, { result: null },
    { wallUs: 5000001 }, { wakes: 1 }, { stored: false }, { result: { ...rows[0]?.result, snapshot: "102" } }]) {
    const copy = structuredClone(rows);
    Object.assign(copy[0]!, edit);
    assert.equal(threadResults(copy).complete, false);
  }
  const duplicate = structuredClone(rows);
  duplicate[0]!.launches = [1, 1];
  const rescored = threadResults(duplicate).summary.fresh!;
  assert.deepEqual([rescored.cited, rescored.units, rescored.unitsPerCited], [31, 33, 33 / 31]);
});

test("ES-02: filter unrelated events before the local Pi snapshot limit", async () => {
  const { contextPlan, contextTrial, contextResults } = await import("../scripts/context-selection.ts");
  const rows: Awaited<ReturnType<typeof contextTrial>>[] = [];
  for (const plan of contextPlan) rows.push(await contextTrial(plan));
  const { complete, summary } = contextResults(rows);
  assert.ok(complete);
  assert.deepEqual([summary.topic.clean, summary.topic.missing, summary.topic.unrelated], [2, 4, 66]);
  assert.deepEqual([summary.thread.clean, summary.thread.missing, summary.thread.unrelated], [8, 0, 0]);
  const late = structuredClone(rows);
  late[0]!.wallUs = 2000001;
  assert.equal(contextResults(late).complete, false);
  const leak = structuredClone(rows);
  leak[0]!.inputs[1]!.unrelated++;
  assert.equal(contextResults(leak).complete, false);
  assert.throws(() => contextResults(rows.slice(1)));
});
