import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import type { ownerReport } from "../scripts/owner-report.ts";
import { ownerCosts, ownerField, reviewedField } from "../scripts/owner-field.ts";
import { fieldTrials } from "./fixtures/owner-field.ts";

test("Owner field review keeps automated observations separate from the human assessment",
  { skip: process.platform !== "darwin", timeout: 30_000 }, async t => {
    const trials: ReturnType<typeof ownerReport>[] = [];
    for await (const { data } of fieldTrials(async scope => scope === "clean" ? "empty-offline" : "cached-offline")) {
      trials.push(data);
    }
    const started = new Date().toISOString();
    const report = ownerField(trials);
    assert.ok(report.complete);
    assert.deepEqual(report.summary, {
      attempts: 10, verified: 4, missingChecks: 12, launches: 8, elapsedMs: report.summary.elapsedMs,
      disputed: 0, confirmed: 8, usd: 0, usdPerVerifiedDelivery: 0, automated: 10, twoClientDeliveries: 0,
      missing: [], repeated: [], invalid: 0,
    });
    assert.equal(reviewedField({ started, ...report }).reviewed, false);
    assert.deepEqual(ownerField(trials.slice(1)).summary.missing, ["forward/accepted"]);
    assert.deepEqual(ownerField([...trials, trials[0]]).summary.repeated, ["forward/accepted"]);
    const extraReads = structuredClone(trials);
    for (const trial of extraReads.slice(0, 2)) trial.exercise!.otherStatusReads = 1;
    const unmatched = ownerField(extraReads);
    assert.deepEqual(unmatched.summary.missing, ["forward/accepted", "forward/recovered"]);
    assert.equal(unmatched.summary.invalid, 2);
    assert.equal(unmatched.summary.verified, 4);
    assert.equal(unmatched.summary.elapsedMs, report.summary.elapsedMs);
    extraReads[0]!.exercise!.otherStatusReads = -1;
    assert.throws(() => ownerField(extraReads), /Invalid owner/);
    const swapped = structuredClone(trials);
    swapped[1]!.exercise!.order = "reverse";
    assert.ok(!ownerField(swapped).complete);
    const other = structuredClone(trials);
    other[3]!.exercise!.withdrawnCheck = null;
    assert.deepEqual(ownerField(other).summary.missing, ["forward/withdrawn"]);
    const early = structuredClone(trials);
    early[2]!.elapsedMs = 50;
    assert.equal(ownerField(early).summary.invalid, 1);
    const extra = structuredClone(trials);
    Object.assign(extra[2]!.exercise!, { extra: "unexpected" });
    assert.throws(() => ownerField(extra), /Invalid owner/);
    assert.throws(() => ownerField([{ ...trials[1], independentOwners: "verified" }]));
    assert.throws(() => ownerField([{ ...trials[0], checks: trials[2]!.checks }]));
    assert.throws(() => ownerField([{ ...trials[0], reviews: { confirmed: 2, disputed: 1 } }]));
    assert.throws(() => reviewedField({ started, ...report, summary: { ...report.summary, automated: 0 } }));
    // A schema exercise only. Never export these invented observations.
    const review = { basis: report.basis, authenticatedOwners: 2, independentlyProvisioned: true,
      isolatedRuntimes: true, unscriptedChoices: true, unrelatedSignerRefused: true, lostReplyChecked: true,
      noDisclosure: true, disputes: "none" };
    const assess = (rows: unknown[], fields = {}) => {
      const packet = ownerField(rows);
      return reviewedField({ started, ...packet, review: { ...review, basis: packet.basis, ...fields } });
    };
    assert.throws(() => assess(trials), /Unsubstantiated/);
    const local = trials.map(row => ({ ...row, origin: "local" }));
    assert.throws(() => assess(local), /Unsubstantiated/);
    local[0]!.decisions = { configuredClients: 2, turns: 4, failed: 0, cancelled: 0 };
    local[0]!.inference = { attempts: 4, matched: 4, pricing: "gateway-estimate", usd: 0.004, usdPerVerifiedDelivery: 0.004 };
    assert.ok(assess(local).reviewed);
    const legacy = structuredClone(local);
    delete legacy[0]!.exercise!.otherStatusReads;
    assert.ok(ownerField(legacy).complete);
    assert.throws(() => assess(legacy), /Unsubstantiated/);
    for (const field of Object.keys(review)) assert.throws(() => assess(local, { [field]: false }));
    assert.throws(() => assess(local, { basis: report.basis }));
    assert.throws(() => assess(local.slice(1)));
    const partial = structuredClone(local);
    partial[0]!.inference.matched--;
    assert.throws(() => ownerField(partial));
    partial[0]!.inference.usd = partial[0]!.inference.usdPerVerifiedDelivery = null;
    assert.equal(ownerField(partial).summary.usdPerVerifiedDelivery, null);
    assert.throws(() => assess(partial));
    local[1]!.reviews = { confirmed: 1, disputed: 1 };
    assert.throws(() => assess(local));
    assert.equal(assess(local, { disputes: "resolved" }).summary.disputed, 1);

    const root = mkdtempSync(join(tmpdir(), "egen-field-"));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const command = join(import.meta.dirname, "../scripts/review-owners.ts");
    const run = () => spawnSync(process.execPath, [command, root], { cwd: root, encoding: "utf8" });
    writeFileSync(join(root, "wrong.json"), JSON.stringify(extra[2]));
    const failed = run();
    assert.equal(failed.status, 1);
    assert.doesNotMatch(failed.stderr + failed.stdout, /unexpected|wrong.json/);
    rmSync(join(root, "wrong.json"));
    // The same four deliveries include three rules-only cases. Attribute
    // the expired room's cost only to its own two-client configuration.
    const mixed = structuredClone(trials);
    for (const [index, turns] of [[0, 4], [2, 3]] as const) {
      const row = mixed[index]!;
      row.decisions = { configuredClients: 2, turns, failed: 0, cancelled: 0 };
      row.inference = { attempts: turns, matched: turns, pricing: "fixture", usd: turns / 1000,
        usdPerVerifiedDelivery: row.verifiedDeliveries ? turns / 1000 : null };
    }
    const combined = ownerField(mixed);
    assert.equal(combined.summary.usdPerVerifiedDelivery, 0.00175);
    const [priced, rules] = ownerCosts(combined);
    assert.deepEqual(priced, { origin: "scripted", pricing: "fixture", clients: 2, devices: undefined,
      rooms: 2, verified: 1, missingChecks: 2, launches: 2, elapsedMs: mixed[0]!.elapsedMs + mixed[2]!.elapsedMs,
      failedDecisions: 0, cancelledDecisions: 0, unpricedRooms: 0, usd: 0.007, usdPerVerifiedDelivery: 0.007 });
    assert.equal(rules!.usdPerVerifiedDelivery, 0);
    assert.equal(rules!.verified, 3);
    assert.equal(rules!.missingChecks, 10);
    assert.equal(ownerCosts(ownerField([mixed[2]]))[0]!.usdPerVerifiedDelivery, null);
    const withheld = structuredClone(mixed);
    withheld[2]!.inference.matched--;
    withheld[2]!.inference.usd = null;
    assert.deepEqual(ownerCosts(ownerField(withheld)), [
      { ...priced, usd: null, usdPerVerifiedDelivery: null, unpricedRooms: 1 }, rules,
    ]);
    const separate = [{ Mira: "zcode", Jules: "rehearsal" }, { Jules: "zcode", Mira: "rehearsal" }]
      .map(devices => ({ ...mixed[0], devices, inference: { pricing: "owner-unknown", attempts: null,
        matched: 0, usd: null, usdPerVerifiedDelivery: null } }));
    const split = ownerCosts(ownerField([...separate, { ...separate[0], devices: { Jules: "rehearsal", Mira: "zcode" } }]));
    assert.deepEqual(split.map(g => g.rooms), [2, 1]);
    assert.ok(split.every(g => g.usd === null));
    mixed.forEach((row, index) => writeFileSync(join(root, index + ".json"), JSON.stringify(row)));
    const result = run();
    assert.equal(result.status, 0);
    assert.match(result.stdout, /Independent operation unverified/);
    assert.match(result.stdout, /Costs by configuration/);
    assert.match(result.stdout, /"usdPerVerifiedDelivery":0\.007}/);
  });
