import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import type { ownerReport } from "../scripts/owner-report.ts";
import { ownerField, reviewedField } from "../scripts/owner-field.ts";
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
    trials.forEach((row, index) => writeFileSync(join(root, index + ".json"), JSON.stringify(row)));
    const result = run();
    assert.equal(result.status, 0);
    assert.match(result.stdout, /Independent operation unverified/);
  });
