import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readerCases, readerCriteria } from "../web/reader-criteria.ts";
import { summarizeReaders } from "../scripts/reader-observations.ts";

const { criteria } = readerCriteria(en => en);
function packet(count: number, language = "zh") {
  const observations = readerCases.slice(0, count).map((name, i) => ({
    case: name, width: 390, height: 810, elapsedMs: 10234, end: "done", prompted: false, firstError: null as string | null,
    observations: Object.fromEntries(criteria(i).map(([key]) => [key, "correct"])),
  }));
  const slot = language === "zh" ? "12345678-1234-4234-8234-123456789012" : "abcdefff-1234-4234-b234-123456789012";
  return { format: "egen.reader-observations.v1", language, slot, observations };
}

test("Compatible cumulative exports preserve first mistakes and interruptions exactly once", () => {
  const full = packet(9);
  const first = full.observations[0]!;
  Object.assign(first.observations, { task: "missing", author: "incorrect", review: "incorrect" });
  Object.assign(first, { firstError: "review", elapsedMs: 30002, end: "timeout" });
  Object.assign(full.observations[1]!, { prompted: true, end: "hidden" });
  const partial = packet(1, "en");
  const early = structuredClone(full);
  early.observations.length = 1;
  early.observations[0]!.observations = Object.fromEntries(Object.entries(first.observations).reverse());
  const files = [early, { ...full, observations: full.observations.slice(0, 2) }, full, full, partial];
  const report = summarizeReaders(files);
  assert.deepEqual(report, summarizeReaders(files.reverse()));
  const { groups, ...totals } = report;
  assert.deepEqual(totals, { files: 5, slots: 2, attempts: 10, partial: 1, unrecorded: 8,
    incorrect: 2, missing: 1, prompted: 1, interrupted: 1 });
  const zh = groups.filter(g => g.language === "zh");
  assert.equal(zh.length, 9);
  assert.equal(zh[0]!.over30s, 1);
  assert.equal(zh[0]!.timeouts, 1);
  assert.equal(zh[0]!.points.find(p => p.id === "review")!.firstInSession, 1);
  assert.equal(zh[0]!.points.find(p => p.id === "author")!.firstInExample, 0);
  assert.equal(zh[1]!.prompted, 1);
  assert.equal(zh[1]!.earlierHint, 0);
  assert.equal(zh[8]!.earlierHint, 1);
  assert.doesNotMatch(JSON.stringify(report), /slot"|12345678|abcdefff|passed|verified/);
});

test("Reader reports keep different viewports, hints, silence and later misconceptions distinct", () => {
  const one = packet(3);
  const two = packet(3);
  two.slot = "eeeeeeee-aaaa-4bbb-bbbb-abcdefabcdef";
  const [first, second, third] = one.observations;
  for (const key of Object.keys(first!.observations)) first!.observations[key] = "missing";
  second!.width = 1280;
  for (const row of [second!, third!]) {
    row.firstError = "publication";
    row.observations.publication = "incorrect";
  }
  const report = summarizeReaders([one, two]);
  assert.equal(report.groups.length, 4);
  assert.equal(report.groups.find(g => g.case === "mira")!.allOmitted, 1);
  assert.equal(report.groups.find(g => g.width === 1280)!.attempts, 1);
  const point = report.groups.find(g => g.case === "missing-opinion")!.points.find(p => p.id === "publication")!;
  assert.deepEqual(point, { id: "publication", correct: 1, incorrect: 1, firstInExample: 1, firstInSession: 0, missing: 0 });
});

test("Only first examples without hints or interruptions within 30 seconds contribute to first reading", () => {
  const first = packet(2);
  Object.assign(first.observations[0]!, { elapsedMs: 30000, end: "timeout", firstError: "review" });
  Object.assign(first.observations[0]!.observations, { review: "incorrect", task: "missing" });
  const others = [{ prompted: true }, { end: "hidden" }, { elapsedMs: 30001, end: "timeout" }].map((flags, i) => {
    const item = packet(1);
    item.slot = (i + 5) + item.slot.slice(1);
    Object.assign(item.observations[0]!, flags);
    return item;
  });
  const early = { ...first, observations: first.observations.slice(0, 1) };
  const { groups } = summarizeReaders([early, ...others, first]);
  const [one, two] = groups;
  assert.equal(one!.attempts, 4);
  assert.equal(one!.points.find(p => p.id === "review")!.correct, 3);
  assert.equal(one!.firstReading!.attempts, 1);
  assert.deepEqual(one!.firstReading!.points.find(p => p.id === "review"),
    { id: "review", correct: 0, missing: 0, incorrect: 1 });
  assert.equal(one!.firstReading!.points.find(p => p.id === "task")!.missing, 1);
  assert.equal(two!.firstReading, undefined);
  assert.equal(summarizeReaders(others).groups[0]!.firstReading!.attempts, 0);
});

test("Contradictory histories cannot be replaced by the longest or latest export", () => {
  const full = packet(9);
  const early = packet(1);
  for (const edit of [{ end: "hidden" }, { elapsedMs: 5 }, { width: 890 }, { prompted: true },
    { observations: { ...early.observations[0]!.observations, decision: "missing" } }]) {
    const changed = { ...early, observations: [{ ...early.observations[0], ...edit }] };
    for (const inputs of [[full, changed], [changed, full]]) assert.throws(() => summarizeReaders(inputs), /Conflicting/);
  }
  assert.throws(() => summarizeReaders([full, { ...early, language: "en" }]), /Conflicting/);
});

test("Reader inputs reject unexpected fields, invalid dimensions and inconsistent answers", () => {
  const good = packet(1);
  const first = good.observations[0]!;
  assert.throws(() => summarizeReaders([]));
  for (const edit of [{ name: "private" }, { passed: true }, { language: "fr" }, { slot: "name" }, { format: "unknown" },
    { observations: [] }, { observations: packet(9).observations.reverse() }]) {
    assert.throws(() => summarizeReaders([{ ...good, ...edit }]), /Invalid/);
  }
  for (const edit of [{ note: "private" }, { width: 0 }, { height: 1.1 }, { elapsedMs: -5 }, { end: "timeout" },
    { end: "aborted" }, { prompted: "yes" }, { case: "jules" }, { firstError: "publication" },
    { observations: { ...first.observations, author: "wrong" } }, { observations: { ...first.observations, review: "incorrect" } },
    { observations: { ...first.observations, author: "incorrect" }, firstError: "decision" },
    { observations: { ...first.observations, note: "private" } }, { observations: {} }]) {
    assert.throws(() => summarizeReaders([{ ...good, observations: [{ ...first, ...edit }] }]), /Invalid/);
  }
});

test("The reader CLI exposes no raw paths or observations after a rejected import", t => {
  const dir = mkdtempSync(join(tmpdir(), "egen-observer-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = () => spawnSync(process.execPath, ["scripts/review-readers.ts", dir], { encoding: "utf8" });
  writeFileSync(join(dir, "a.json"), JSON.stringify(packet(1)));
  writeFileSync(join(dir, "b.json"), JSON.stringify(packet(2)));
  const ok = run();
  assert.equal(ok.status, 0);
  assert.equal(JSON.parse(ok.stdout).attempts, 2);
  const unwanted = join(dir, "private-path.json");
  for (const data of ["not-json", JSON.stringify({ ...packet(2), name: "private-value" }), " ".repeat(16385), null]) {
    if (data === null) symlinkSync(join(dir, "b.json"), unwanted);
    else writeFileSync(unwanted, data);
    const rejected = run();
    assert.equal(rejected.status, 1);
    assert.equal(rejected.stdout, "");
    assert.ok(!rejected.stderr.includes(dir));
    assert.doesNotMatch(rejected.stderr, /private-|12345678/);
    rmSync(unwanted);
  }
});

test("Single timed examples stay independent from each other and the original nine", () => {
  const { standard, samples } = readerCriteria(en => en);
  assert.equal(standard.length, 9);
  assert.deepEqual(samples, ["paused", "retested", "unclaimed", "no-retest-claim", "awaiting-approval",
    "claim-stopped", "reverse-stopped", "launch-unresolved", "expiry-pair", "reverse-expiry-pair"]);
  const singles = samples.map((name, i) => {
    const item = packet(1);
    item.format = "egen.reader-sample.v1";
    item.slot = (i + 3).toString(16) + item.slot.slice(1);
    const row = item.observations[0]!;
    row.case = name;
    row.observations = Object.fromEntries(criteria(readerCases.indexOf(name)).map(([id]) => [id, "correct"]));
    return item;
  });
  const [pause, retest, open] = singles.map(item => item.observations[0]!);
  pause!.observations.pause = "incorrect";
  pause!.firstError = "pause";
  retest!.prompted = true;
  open!.end = "hidden";
  const list = [packet(1), packet(9), ...singles, ...singles];
  const report = summarizeReaders(list);
  assert.deepEqual(report, summarizeReaders(list.reverse()));
  assert.deepEqual([report.slots, report.partial, report.attempts, report.unrecorded], [11, 0, 19, 0]);
  const groups = report.groups.slice(9);
  assert.deepEqual(groups.map(g => g.firstReading!.attempts), [1, 0, 0, 1, 1, 1, 1, 1, 1, 1]);
  for (const input of singles.slice(8)) {
    const row = input.observations[0]!;
    const { evidence, ...other } = row.observations;
    assert.equal(evidence, "correct");
    for (const change of [{ observations: other }, { case: "expiry" }, { firstError: "evidence" }]) {
      assert.throws(() => summarizeReaders([{ ...input, observations: [{ ...row, ...change }] }]), /Invalid/);
    }
    const errors = { ...row.observations, evidence: "incorrect", expiry: "incorrect", withdrawal: "missing" };
    const changed = { ...input, observations: [{ ...row, observations: errors, firstError: "expiry" }] };
    const counts = summarizeReaders([changed, changed]);
    assert.deepEqual([counts.attempts, counts.incorrect, counts.missing], [1, 2, 1]);
    assert.equal(counts.groups[0]!.points.find(p => p.id === "expiry")!.firstInSession, 1);
    assert.throws(() => summarizeReaders([input, changed]), /Conflicting/);
  }
  assert.equal(groups[0]!.firstReading!.points.find(p => p.id === "pause")!.incorrect, 1);
  assert.equal(groups[0]!.points.find(p => p.id === "pause")!.firstInSession, 1);
  assert.equal(summarizeReaders([packet(2), ...singles]).unrecorded, 7);
  const waiting = singles[4]!;
  const { reply, ...unchanged } = waiting.observations[0]!.observations;
  assert.equal(reply, "correct");
  const legacy = { ...waiting.observations[0], observations: { ...unchanged, approval: reply } };
  assert.throws(() => summarizeReaders([{ ...waiting, observations: [legacy] }]), /Invalid/);
  const stale = { ...waiting.observations[0], case: "claim-stopped" };
  assert.throws(() => summarizeReaders([{ ...waiting, observations: [stale] }]), /Invalid/);
  const one = singles[0]!;
  for (const bad of [[pause, open], [packet(1).observations[0]], [{ ...pause, case: "unclaimed" }],
    [{ ...pause, observations: { ...pause!.observations, note: "private" } }]]) {
    assert.throws(() => summarizeReaders([{ ...one, observations: bad }]), /Invalid/);
  }
  assert.throws(() => summarizeReaders([{ ...one, format: packet(1).format }]), /Invalid/);
  assert.throws(() => summarizeReaders([packet(1), { ...one, slot: packet(1).slot }]), /Conflicting/);
  assert.throws(() => summarizeReaders([one, { ...one, observations: [open] }]), /Conflicting/);
});

test("First readings retain each combination of interruptions, hints and excess time once", () => {
  const records = Array.from({ length: 8 }, (_, i) => {
    const input = packet(1);
    input.slot = i + input.slot.slice(1);
    const row = input.observations[0]!;
    row.prompted = !!(i & 1);
    row.end = i & 2 ? "hidden" : "timeout";
    row.elapsedMs = i & 4 ? 30_001 : 30_000;
    return input;
  });
  const extra = structuredClone(records.at(-1)!);
  extra.slot = crypto.randomUUID();
  const copies = [...records, ...records, extra];
  const report = summarizeReaders(copies);
  assert.deepEqual(report, summarizeReaders(copies.reverse()));
  const group = report.groups[0]!;
  const first = group.firstReading!;
  assert.deepEqual([group.attempts, group.interrupted, group.prompted, group.over30s], [9, 5, 5, 5]);
  assert.equal(first.attempts, 1);
  assert.equal(first.excluded.length, 7);
  assert.equal(first.excluded.reduce((n, entry) => n + entry.attempts, first.attempts), 9);
  assert.deepEqual(first.excluded.find(entry => entry.reasons.length === 3),
    { reasons: ["interrupted", "prompted", "over30s"], attempts: 2 });
});
