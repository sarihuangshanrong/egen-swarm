import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { AgentMemory, eventNoteId } from "../src/memory.ts";
import { questionTiming, rememberWindow } from "../src/response-window.ts";
import { windowResults, type WindowRow } from "../scripts/window-metrics.ts";
import { windowBatch } from "../scripts/window-trial.ts";

const ref = { thread: "hours", event: "e1" };
const identity = { owner: "Ada", agent: "Ren", space: "checks", membership: "m1" };
const current = () => ref;

test("ES-02, ES-17: the exact notice survives noise but cannot return after selective forgetting", t => {
  const memory = new AgentMemory(":memory:", identity);
  t.after(() => memory.close());
  const notice = { ...ref, until: 10 };
  assert.ok(rememberWindow(memory, notice));
  for (let n = 2; n <= 24; n++) {
    assert.ok(rememberWindow(memory, { ...ref, event: "e" + n, until: 99 }));
  }
  assert.ok(rememberWindow(memory, { ...ref, thread: "other", until: 73 }));
  const options = { retain: memory, current, read: () => assert.fail("unexpected public read") };
  assert.equal(questionTiming({ ...options, turn: 8 }), "delayed");
  assert.equal(questionTiming({ ...options, turn: 9 }), "immediate");
  assert.equal(memory.snapshot("team-response-window", 1200, "inspection"), "[]");
  assert.ok(memory.forget(eventNoteId(ref.thread, ref.event)));
  assert.equal(rememberWindow(memory, notice), false);
  assert.equal(questionTiming({ ...options, turn: 8, read: () => undefined }), "immediate");
  assert.equal(memory.recallEvent("other", "e1", "team-response-window"), "73");
  assert.equal(memory.recallEvent("hours", "e1", "team-response-window"), undefined);
});

test("ES-04, ES-19: changed access or revision during lookup cannot create a usable memory", t => {
  const memory = new AgentMemory(":memory:", identity);
  t.after(() => memory.close());
  for (const next of [undefined, { ...ref, event: "e2" }]) {
    let active: typeof ref | undefined = ref;
    const answer = questionTiming({ current: () => active, turn: 9, retain: memory,
      read: () => { active = next; return { ...ref, until: 11 }; } });
    assert.equal(answer, undefined);
    assert.deepEqual(memory.recall("team-response-window"), []);
  }
  assert.equal(questionTiming({ current, turn: 9, retain: memory,
    read: () => ({ ...ref, thread: "other", until: 11 }) }), "immediate");
  assert.deepEqual(memory.recall("team-response-window"), []);
  assert.equal(questionTiming({ current, turn: 9, priorOutcome: "unanswered",
    read: () => ({ ...ref, until: 11 }) }), "immediate");
  assert.equal(questionTiming({ current: () => undefined, turn: 9, read: () => assert.fail() }), undefined);
});

test("ES-08, ES-13: an observed miss helps on a second early departure but adds a question after recovery", () => {
  for (const condition of ["steady", "early"] as const) {
    const batch = { condition, history: "unanswered", reverse: true } as const;
    const direct = windowBatch({ ...batch, policy: "turn" });
    const adapted = windowBatch({ ...batch, policy: "feedback" });
    assert.equal(adapted[0]?.earlier?.scope, null);
    assert.ok(adapted.every(row => !row.interrupted && row.result && row.launches === 1));
    assert.equal(direct.filter(row => row.result).length, condition === "steady" ? 3 : 1);
    assert.equal(direct[0]!.posts, 0);
    assert.equal(adapted[0]!.posts, 1);
    assert.equal(adapted[1]!.lookups, 0);
  }
});

test("Window evidence retains costs, missed opportunities and the prior observation", () => {
  const load = (name: string): WindowRow[] =>
    JSON.parse(readFileSync("docs/evidence/2026-12-27-" + name + ".json", "utf8")).trials;
  const rows = load("response-windows");
  const { complete, summary } = windowResults(rows);
  assert.ok(complete);
  assert.deepEqual(Object.values(summary).map(s => [s.qualified, s.missed, s.seed + s.lookups]),
    [[32, 0, 0], [20, 12, 24], [32, 0, 24], [28, 4, 72], [28, 4, 32]]);
  assert.equal(windowResults(rows.slice(0, -1)).complete, false);
  assert.throws(() => windowResults(rows.slice(1)));
  for (const edit of [{ wallUs: 5000001 }, { result: null }, { result: { ...rows[0]!.result, status: "passed" } },
    { launches: 2 }, { posts: 2 }]) {
    const copy = structuredClone(rows);
    Object.assign(copy[0]!, edit);
    const score = windowResults(copy);
    assert.equal(score.complete, false);
    assert.equal(score.summary.fresh!.qualified, 31);
    assert.equal(score.summary.fresh!.unitsPerQualified, ("launches" in edit ? 33 : 32) / 31);
  }
  const later = load("window-feedback");
  const audit = windowResults(later, true);
  assert.ok(audit.complete);
  assert.deepEqual(Object.values(audit.summary).map(s => [s.qualified, s.missed, s.unitsPerQualified]),
    [[24, 0, 28 / 24], [16, 8, 20 / 16], [20, 4, 24 / 20]]);
  const first = later[0]!;
  first.earlier!.launches = 0;
  assert.throws(() => windowResults(later, true));
  delete first.earlier;
  assert.throws(() => windowResults(later, true));
});

test("An interrupted prior request stays in the cost ledger and stops the batch", () => {
  const path = "docs/evidence/2026-12-27-window-feedback.json";
  const rows: WindowRow[] = JSON.parse(readFileSync(path, "utf8")).trials;
  const index = rows.findIndex(r => r.policy === "fresh" && r.earlier && r.condition === "early");
  assert.ok(index > 0);
  const prefix = rows.slice(0, index + 1);
  const interrupted = prefix.at(-1)!;
  Object.assign(interrupted, { timing: "interrupted", posts: 0, sends: 0, launches: 0, release: null,
    result: null, interrupted: true });
  Object.assign(interrupted.earlier!, { result: null, interrupted: true });
  const { summary, complete } = windowResults(prefix, true);
  assert.equal(complete, false);
  const s = summary.fresh!;
  assert.equal(s.unitsPerQualified, prefix.filter(r => r.policy === "fresh")
    .reduce((total, r) => total + r.launches + (r.earlier?.launches ?? 0), 0) / s.qualified);
  assert.throws(() => windowResults(rows, true));
});
