import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { LaneCatalog } from "../src/lane-scope.ts";
import { AgentMemory } from "../src/memory.ts";
import { revisionTrial } from "../scripts/revision.ts";
import { reproducedRevisions, revisionDeadline, revisionResults, type Trial } from "../scripts/revision-metrics.ts";
import { reviewTransfer, transferDeadline, type Observation } from "../scripts/transfer-metrics.ts";

const prior = { lane: "X", revision: 1, id: "first", clean: true };
const changed = { ...prior, revision: 2, id: "second", clean: false };
const note = { id: "first", kind: "method", topic: "X", text: "Private marker" } as const;

test("Removing a whole difficult case cannot turn an incomplete live comparison into evidence", () => {
  const file = new URL("../docs/evidence/2026-12-26-growth.json", import.meta.url);
  const report = JSON.parse(readFileSync(file, "utf8"));
  const rows: Observation[] = report.trials;
  const original = reviewTransfer(rows);
  assert.equal(original.complete, false);
  assert.deepEqual(original.summary, report.summary);
  assert.throws(() => reviewTransfer(rows.filter(row => row.caseId !== "Atlas")), /Incomplete/);
  assert.throws(() => reviewTransfer(rows.toReversed()));
  const late = rows.find(row => row.condition === "retained" && row.expected === "wake")!;
  late.wallMs = transferDeadline + 1;
  const updated = reviewTransfer(rows).summary.retained!;
  assert.equal(updated.correct, 5);
  assert.equal(updated.missed, 1);
  assert.equal(updated.estimatedModelUsd, original.summary.retained!.estimatedModelUsd);
  late.sourceFound = false;
  assert.throws(() => reviewTransfer(rows));
});

test("ES-09, ES-11: a receipt keeps its definition regardless of order or a later revision", () => {
  for (const records of [[prior, changed], [changed, prior]]) {
    const catalog = new LaneCatalog(records);
    assert.deepEqual(catalog.resolve(prior, [note]), { scope: prior, reference: "matched" });
    assert.deepEqual(catalog.resolve(changed, [note]), { scope: changed, reference: "outdated" });
    assert.deepEqual(catalog.resolve(changed), { scope: changed, reference: "absent" });
    assert.equal(catalog.resolve({ ...prior, revision: 3 }, [note]), undefined);
    assert.equal(catalog.resolve({ ...prior, lane: "other" }, [note]), undefined);
    assert.equal(catalog.resolve(prior, [{ ...note, kind: "business" }])?.reference, "absent");
    assert.doesNotMatch(JSON.stringify(catalog.resolve(changed, [note])), /Private marker/);
  }
  assert.throws(() => new LaneCatalog([prior, { ...changed, id: prior.id }]), /ambiguous/);
  assert.throws(() => new LaneCatalog([prior, { ...changed, revision: prior.revision }]), /ambiguous/);
});

test("ES-02, ES-17: identical permissions leave owners free to forget independently", () => {
  const catalog = new LaneCatalog([prior, changed]);
  const books = ["Ada", "Bo"].map(owner => new AgentMemory(":memory:", {
    agent: "Ren", owner, space: "release", membership: "first",
  }));
  try {
    for (const memory of books) memory.remember(note);
    books[0]!.forget(note.id);
    const decisions = books.map(memory => catalog.resolve(changed, memory.recall("X")));
    assert.deepEqual(decisions.map(d => d?.reference), ["absent", "outdated"]);
    assert.deepEqual(decisions.map(d => d?.scope), [changed, changed]);
    assert.equal(books[0]!.remember(note), false);
    assert.equal(books[1]!.recall("X").length, 1);
  } finally { for (const memory of books) memory.close(); }
});

test("A missing resource needs setup, while a missing receipt alone proves neither outcome", () => {
  const elm = revisionTrial({ caseId: "Elm", policy: "retained" });
  const grove = revisionTrial({ caseId: "Grove", policy: "forgotten" });
  const unchecked = revisionTrial({ caseId: "Elm", policy: "unchecked" });
  for (const row of [elm, grove, unchecked]) assert.equal(row.failed, false);
  assert.deepEqual([elm.firstUse, grove.firstUse, unchecked.firstUse], ["needs-setup", "ready", null]);
  assert.equal(unchecked.finding, "ready");
  assert.equal(elm.extraLaunches, 1);
  assert.equal(grove.extraLaunches, 1);
});

test("Receipt revision controls keep failures, extra checks and the first session in the denominator", () => {
  const file = new URL("../docs/evidence/2026-12-26-revisions.json", import.meta.url);
  const rows: Trial[] = JSON.parse(readFileSync(file, "utf8")).trials;
  const summary = revisionResults(rows);
  assert.ok(reproducedRevisions(rows, summary));
  const control = rows.find(r => r.caseId === "Elm" && r.policy === "unchecked")!;
  control.failed = true;
  assert.equal(reproducedRevisions(rows, revisionResults(rows)), false);
  control.failed = false;
  assert.equal(summary.retained!.verified, 8);
  assert.equal(summary.retained!.outdated, 4);
  assert.equal(summary.unchecked!.supported, 6);
  assert.equal(summary.unchecked!.verified, 4);
  assert.equal(summary.unchecked!.missed, 2);
  assert.equal(summary.unchecked!.redundant, 2);
  assert.equal(summary.lookup!.launchesPerVerified, 3.5);
  assert.throws(() => revisionResults(rows.slice(1)));
  assert.throws(() => revisionResults(rows.toReversed()));
  const first = rows[0]!;
  first.selectedRevision = 2;
  assert.throws(() => revisionResults(rows));
  first.selectedRevision = 1;
  first.wallMs = revisionDeadline + 1;
  assert.equal(revisionResults(rows).fresh!.launchesPerVerified, 28 / 7);
  for (const row of rows) if (row.policy === "fresh") row.failed = true;
  const failed = revisionResults(rows).fresh!;
  assert.equal(failed.verified, 0);
  assert.equal(failed.launchesPerVerified, null);
  assert.equal(failed.msPerVerified, null);
});

test("A complete-looking offline transfer matrix cannot qualify the live comparison", async t => {
  const { evidence } = await import("../scripts/evidence.ts");
  const { copyFileSync, mkdtempSync, rmSync, writeFileSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  t.mock.method(console, "log", () => {});
  const root = mkdtempSync(join(tmpdir(), "egen-transfer-control-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  copyFileSync("docs/evidence/2026-12-26-revisions-retest.json", join(root, "revisions.json"));
  const report = JSON.parse(readFileSync("docs/evidence/2026-12-26-growth.json", "utf8"));
  // This disposable control supplies synthetic observations with the same
  // case labels. Never alter the historical report or send any request.
  const rows: Observation[] = report.trials.map((r: Observation) => ({ ...r, actual: r.expected,
    incomplete: 0, piTokens: 10, wallMs: 20, piEstimatesUsd: [0.001], estimatedModelUsd: 0.001 }));
  const check = (model: string | null, trials: Observation[], inference = "live") => {
    const synthetic = { ...report, model, inference, scope: "Temporary audit control", deadlineMs: transferDeadline,
      trials, ...reviewTransfer(trials) };
    writeFileSync(join(root, "control.json"), JSON.stringify(synthetic));
    evidence(root, "| 7 · Continuity · M2 | Verified |");
  };
  assert.equal(reviewTransfer(rows).complete, true);
  assert.throws(() => check(report.model, rows, "none"), /transfer controls/);
  assert.throws(() => check(null, rows), /transfer controls/);
  assert.throws(() => check("unmatched", rows), /transfer controls/);
  for (const change of [{ piEstimatesUsd: [] }, { piEstimatesUsd: [0.002] }, { piTokens: null }]) {
    const candidate = rows.map((r, i) => i ? r : { ...r, ...change });
    assert.equal(reviewTransfer(candidate).complete, false);
    assert.throws(() => check(report.model, candidate), /transfer controls/);
  }
  assert.doesNotThrow(() => check(report.model, rows));
});
