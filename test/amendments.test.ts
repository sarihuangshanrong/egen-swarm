import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { InspectionJournal, replyAttention } from "../src/inspection-journal.ts";
import { packet } from "../scripts/finding-trial.ts";
import { amendmentResults, amendmentTrial, type AmendmentRow } from "../scripts/amendments.ts";

test("ES-04, ES-06: a reply cannot transfer the offer or outlive a release and replacement", t => {
  let version = "1";
  const h = new InspectionJournal(":memory:", "s", packet("D2").parsed, payer => ({ payer, version }));
  t.after(() => h.close());
  const a = h.bind("Mira"), b = h.bind("Ren");
  const old = a.volunteer(5000)!;
  const parent = b.read()!;
  assert.equal(replyAttention(b.read(), parent), "uncertain");
  assert.equal(b.release(old), false);
  assert.equal(b.volunteer(5000), undefined);
  assert.ok(a.release(old));
  const gap = b.read()!;
  assert.equal(replyAttention(gap, parent), "wake");
  assert.equal(replyAttention(gap, gap), "uncertain");
  const next = a.volunteer(5000)!;
  assert.equal(replyAttention(b.read(), parent), "wait");
  assert.ok(a.release(next));
  assert.equal(replyAttention(b.read(), gap), "wake");
  const latest = a.volunteer(5000)!;
  const fresh = b.read()!;
  assert.ok(a.start(latest));
  assert.equal(replyAttention(b.read(), fresh), "wait");
  version = "2";
  assert.equal(replyAttention(b.read(), fresh), "uncertain");
  assert.equal(h.bind("Ren").volunteer(5000), undefined);
  assert.equal(h.reserved("Ren"), false);
});

test("ES-03: a late formal release can recover a deferral, while a harmless aside can cost a finding", () => {
  const trial = (id: AmendmentRow["id"]) => amendmentTrial({ id, route: "defer", reverse: true });
  const released = trial("b"), harmless = trial("e"), unresolved = trial("d");
  assert.deepEqual([released.first, released.after, released.result?.source], ["uncertain", "wake", "run-102"]);
  for (const row of [harmless, unresolved]) {
    assert.deepEqual([row.interrupted, row.first, row.result, row.launches], [false, "uncertain", null, [0, 0]]);
  }
});

test("ES-09: count premature reads and failures even when a citation matches", () => {
  const rows: AmendmentRow[] = JSON.parse(readFileSync("docs/evidence/2026-12-27-amendments.json", "utf8")).trials;
  const { complete, summary } = amendmentResults(rows);
  assert.ok(complete);
  const a = summary.journal!, b = summary.defer!;
  assert.deepEqual([a.cited, a.qualified, a.falseWakes, a.ignored], [22, 14, 4, 10]);
  assert.deepEqual([b.cited, b.qualified, b.missed, b.deferred, b.unnecessary], [14, 12, 4, 16, 6]);
  assert.equal(amendmentResults(rows.slice(0, -1)).complete, false);
  assert.throws(() => amendmentResults(rows.slice(1)));
  for (const change of [{ wallUs: 5000001 }, { result: null }, { first: "uncertain" },
    { result: { ...rows[0]!.result, source: "run-103" } }, { launches: [1, 1] }]) {
    const copy = structuredClone(rows);
    Object.assign(copy[0]!, change);
    const scored = amendmentResults(copy);
    assert.equal(scored.complete, false);
    assert.equal(scored.summary.journal!.qualified, 13);
    assert.equal(scored.summary.journal!.unitsPerQualified, ("launches" in change ? 23 : 22) / 13);
  }
  Object.assign(rows[0]!, { interrupted: true });
  assert.equal(amendmentResults(rows.slice(0, 1)).summary.journal!.unitsPerQualified, null);
  assert.throws(() => amendmentResults(rows));
});
