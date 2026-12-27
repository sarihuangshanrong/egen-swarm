import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { packet } from "../scripts/finding-trial.ts";
import { offerResults, type OfferRow } from "../scripts/offer-metrics.ts";
import { offerTrial } from "../scripts/offer-trial.ts";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { prepareOfferRelease, proposeInspection } from "../src/inspection-peer.ts";

const check = packet("B1").parsed;

function fixture(file = ":memory:") {
  const active = new Set(["Mira", "Ren", "Ada"]);
  let now = 0;
  const open = () => new InspectionJournal(file, "checks", check, name => active.has(name)
    ? { payer: "account-" + name, version: "1", ask: name !== "Ada", answerScope: name === "Ada" }
    : undefined, () => now);
  const journal = open();
  const mira = journal.bind("Mira"), ren = journal.bind("Ren");
  assert.ok(journal.linkReply(1, 0, "open"));
  assert.ok(mira.ask(1));
  assert.ok(journal.bind("Ada").answerScope(1, "confirmed"));
  const id = mira.volunteer(200, 1)!;
  assert.ok(id);
  return { active, open, journal, mira, ren, id, advance: () => { now += 200; } };
}

for (const point of ["release", "expiry", "revocation"]) {
  test("ES-06: a peer can reconsider after " + point + " but cannot replay a previous draft", t => {
    const { active, journal, mira, ren, id, advance } = fixture();
    t.after(() => journal.close());
    const held = mira.read()!;
    assert.equal(prepareOfferRelease("Ren", id, held), undefined);
    const release = prepareOfferRelease("Mira", id, held)!;
    assert.equal(release(held, false), undefined);
    assert.equal(release({ ...held, ...packet("A2").parsed }, true), undefined);
    assert.deepEqual(release(held, true), { type: "release", id });
    assert.equal(ren.release(id), false);
    assert.ok(!JSON.stringify(ren.read()).includes(id));
    if (point === "expiry") advance();
    else if (point === "revocation") active.delete("Mira");
    else assert.ok(mira.release(id));
    assert.equal(mira.start(id), undefined);
    assert.equal(mira.release(id), false);
    const fresh = ren.read()!;
    assert.deepEqual(fresh.reply, held.reply);
    assert.equal(ren.volunteer(200, 1), undefined);
    assert.equal(ren.volunteer(200, 1, 0), undefined);
    assert.equal(proposeInspection(fresh, false), undefined);
    assert.deepEqual(proposeInspection(fresh, true), { type: "volunteer", revision: 1, generation: 1 });
    const second = ren.volunteer(200, 1, 1)!;
    assert.ok(second && second !== id);
    assert.equal(release(ren.read()!, true), undefined);
    assert.ok(ren.release(second));
    assert.equal(ren.volunteer(200, 1, 1), undefined);
    assert.ok(ren.read()?.reopened);
    assert.ok(journal.linkReply(2, 2, "open"));
    assert.equal(ren.read()?.reopened, undefined);
    assert.equal(ren.volunteer(200, 1, 2), undefined);
    assert.equal(proposeInspection(ren.read()!, true), undefined);
    assert.equal(ren.questions()?.length, 1);
    assert.equal(journal.reserved("account-Mira"), false);
  });
}

test("ES-07: a host restart keeps a fresh opening distinct from an unresolved launch", t => {
  const dir = mkdtempSync(join(tmpdir(), "egen-reopen-"));
  const { open, journal, mira, id, advance } = fixture(join(dir, "host.db"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  assert.ok(mira.release(id));
  journal.close();
  const next = open();
  const ren = next.bind("Ren");
  assert.ok(ren.read()?.reopened);
  const second = ren.volunteer(200, 1, 1)!;
  const release = prepareOfferRelease("Ren", second, ren.read()!)!;
  assert.deepEqual(ren.start(second), check.required);
  next.close();
  advance();
  const final = open();
  try {
    const returning = final.bind("Ren");
    const view = returning.read()!;
    assert.equal(view.commitment?.state, "pending");
    assert.equal(release(view, true), undefined);
    assert.equal(returning.release(second), false);
    assert.equal(final.bind("Mira").volunteer(200), undefined);
    assert.equal(final.reserved("account-Ren"), true);
    const result = { ...check.required, source: "run-109", status: "failed" as const };
    assert.ok(final.settle(second, result));
    assert.equal(final.settle(second, result), false);
  } finally { final.close(); }
});

test("ES-09: unresolved reads, late citations and additional launches stay in the denominator", () => {
  const rows: OfferRow[] = JSON.parse(readFileSync("docs/evidence/2026-12-27-offer-recovery.json", "utf8")).trials;
  const { complete, summary } = offerResults(rows);
  assert.ok(complete);
  for (const policy of ["expiry", "return"]) {
    const all = summary[policy + "-all"]!;
    assert.deepEqual([all.verified, all.pending, all.unitsPerVerified], [16, 4, 1.25]);
    assert.equal(summary[policy + "-missing"]!.unitsPerVerified, null);
  }
  assert.equal(offerResults(rows.slice(0, -1)).complete, false);
  assert.throws(() => offerResults(rows.slice(1)));
  for (const edit of [{ launches: 2 }, { refusedReplays: 2 }, { denied: 3 }, { refusedCommands: 7 },
    { originalReserved: true }, { reservations: 0 }, { released: true }, { wallUs: 5000001 },
    { result: { ...rows[0]!.result, source: "other" } }]) {
    const copy = structuredClone(rows);
    Object.assign(copy[0]!, edit);
    const scored = offerResults(copy);
    assert.equal(scored.complete, false);
    assert.equal(scored.summary["expiry-all"]!.unitsPerVerified, ("launches" in edit ? 21 : 20) / 15);
  }
  rows.find(r => r.point === "missing")!.pending = false;
  assert.equal(offerResults(rows).complete, false);
});

test("ES-19: a reconnect can release only its own unstarted offer", {
  skip: process.platform !== "darwin" && "Requires macOS process confinement",
}, async () => {
  for (const point of ["retained", "missing"] as const) {
    const row = await offerTrial({ point, policy: "return", snapshot: "111", reverse: true });
    assert.equal(row.interrupted, false);
    assert.equal(row.released, point === "retained");
    assert.equal(row.pending, point === "missing");
    assert.equal(row.launches, 1);
    assert.equal(row.result?.source, point === "retained" ? "run-111" : undefined);
  }
});
