import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { InspectionView } from "../src/inspection-journal.ts";
import { retryInterest, retryObservation } from "../src/inspection-peer.ts";
import { AgentMemory, eventNoteId } from "../src/memory.ts";
import { retryResults, type RetryRow } from "../scripts/retry-transfer-metrics.ts";

const pending: InspectionView = {
  required: { snapshot: "116", operation: "Transcode", revision: "Lark 8", target: "Opus" },
  records: [], generation: 1, commitment: { generation: 1, state: "pending", holder: "Original", reviewAt: 100 },
};
const reopened = { ...pending, commitment: null };

test("ES-04, ES-06: a retry observation requires the same unresolved operation before both turns", () => {
  assert.equal(retryObservation(pending, pending, reopened), "reopened");
  assert.equal(retryObservation(pending, pending, pending), "pending");
  assert.equal(retryObservation(pending, reopened, reopened), undefined);
  assert.equal(retryObservation(reopened, pending, reopened), undefined);
  for (const changed of [
    { ...pending, generation: 2 },
    { ...pending, required: { ...pending.required, snapshot: "118" } },
    { ...pending, commitment: { ...pending.commitment!, holder: "Ren" } },
    { ...pending, commitment: { ...pending.commitment!, reviewAt: 200 } },
    { ...pending, records: [{ ...pending.required, status: "failed" as const, source: "run-116" }] },
  ]) {
    assert.equal(retryObservation(pending, changed, reopened), undefined);
    assert.equal(retryObservation(pending, pending, changed), undefined);
  }
});

test("ES-02, ES-13, ES-17: a private outcome persists without authority or replay after selective forgetting", t => {
  const root = mkdtempSync(join(tmpdir(), "egen-retry-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, "own.db");
  const identity = { space: "archive-0", membership: "m1", agent: "Mira", owner: "Ada" };
  const first = new AgentMemory(file, identity);
  const event = { id: "e1", message: retryObservation(pending, pending, reopened)! };
  const topic = "retry-outcome";
  assert.ok(first.rememberEvent("prior-review", event, topic));
  assert.ok(first.rememberEvent("other", { ...event, message: "pending" }, topic));
  first.close();
  for (const change of [{ space: "elsewhere" }, { owner: "Bo" }, { membership: "m2" }, { agent: "Ren" }]) {
    const peer = new AgentMemory(file, { ...identity, ...change });
    try { assert.equal(peer.recallEvent("prior-review", event.id, topic), undefined); }
    finally { peer.close(); }
  }
  const current = new AgentMemory(file, identity);
  t.after(() => current.close());
  const prior = current.recallEvent("prior-review", event.id, topic);
  assert.equal(prior, "reopened");
  assert.doesNotMatch(current.snapshot(topic), /Original|Opus|116|run-/);
  const input = { turn: "new", view: pending, canShare: false };
  assert.deepEqual(retryInterest(pending, input, true, "experience", prior), { turn: "new", type: "wait" });
  assert.ok(current.forget(eventNoteId("prior-review", event.id)));
  assert.equal(current.rememberEvent("prior-review", event, topic), false);
  assert.equal(current.recallEvent("prior-review", event.id, topic), undefined);
  assert.equal(current.recallEvent("other", event.id, topic), "pending");
});

test("ES-04, ES-08: a private hint cannot revive a changed opening or force a retry", () => {
  const input = { view: pending, turn: "new", canShare: true };
  assert.equal(retryInterest(pending, input, true, "experience", "reopened").type, "lookup");
  for (const previous of [undefined, "pending", "reopened before", "share"]) {
    assert.equal(retryInterest(pending, input, true, "experience", previous).type, "wait");
    assert.equal(retryInterest(pending, input, true, "direct", previous).type, "lookup");
  }
  for (const policy of ["direct", "experience"] as const) {
    assert.equal(retryInterest(pending, input, false, policy, "reopened").type, "wait");
    for (const view of [reopened, { ...pending, generation: 2 },
      { ...pending, required: { ...pending.required, target: "FLAC" } }]) {
      assert.deepEqual(retryInterest(pending, { ...input, view }, true, policy, "reopened"),
        { turn: "new", type: "wait" });
    }
  }
});

test("ES-09: incomplete trials, unpaid reads and substituted outcomes receive no credit", () => {
  const data = JSON.parse(readFileSync("docs/evidence/2026-12-27-retry-transfer.json", "utf8"));
  const rows: RetryRow[] = data.trials;
  assert.deepEqual(retryResults(rows), { complete: true, summary: data.summary });
  assert.equal(retryResults(rows.slice(0, -1)).complete, false);
  const change = (edit: (r: RetryRow) => void) => {
    const copy = structuredClone(rows);
    edit(copy.find(r => r.route === "retained" && r.scenario === "delayed" && r.history === "mixed")!);
    return retryResults(copy);
  };
  const edits: ((r: RetryRow) => void)[] = [
    r => r.priorLookups--, r => r.priorLaunches--, r => r.priorMisses--, r => r.priorReopened++,
    r => r.admissions--, r => r.denied--, r => r.waits--, r => r.lookups--, r => r.retried--,
    r => r.questions[0]!.reserved[2] = true, r => r.questions[0]!.authorIndex = 1,
    r => r.questions[0]!.launches++, r => r.questions[0]!.released++, r => r.wallUs = 5000001,
  ];
  for (const edit of edits) assert.equal(change(edit).complete, false);
  assert.equal(change(r => r.questions[0]!.result!.snapshot = "116").summary.retained!.unsupported, 1);
  const late = change(r => {
    r.wallUs = r.acquisitionUs + 750001;
    r.questions[0]!.postUs = 750001;
  });
  assert.equal(late.summary.retained!.late, 1);
  assert.throws(() => change(r => Object.assign(r, { privateNote: "extra" })));
  assert.throws(() => retryResults(rows.toReversed()));
});
