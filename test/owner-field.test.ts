import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import type { ownerReport } from "../scripts/owner-report.ts";
import { compareOwners, ownerCosts, ownerField, reviewedField } from "../scripts/owner-field.ts";
import { fieldTrials } from "./fixtures/owner-field.ts";

test("Owner field review keeps automated observations separate from the human assessment",
  { skip: process.platform !== "darwin", timeout: 30_000 }, async t => {
    const trials: ReturnType<typeof ownerReport>[] = [];
    for await (const { data } of fieldTrials(async scope => scope === "clean" ? "empty-offline" : "cached-offline")) {
      trials.push(data);
    }
    for (const offset of [0, 5]) {
      const expired = trials[offset + 2]!;
      const older = structuredClone(expired);
      delete older.checkClaim;
      assert.equal(ownerField([older]).summary.invalid, 0);
      for (const original of [trials[offset]!, trials[offset + 3]!, trials[offset + 4]!]) {
        for (const scope of ["clean", "workaround"]) {
          const changed = { ...original, exercise: { ...original.exercise, expiredCheck: scope } };
          assert.throws(() => ownerField([changed]), /Invalid owner/);
          delete changed.checkClaim;
          assert.throws(() => ownerField([older, changed]), /Invalid owner/);
        }
      }
      const accepted = trials[offset]!, stopped = trials[offset + 3]!, denied = trials[offset + 4]!;
      for (const conflict of [
        ...["clean", "workaround"].map(withdrawnCheck => ({ ...accepted, exercise: { ...accepted.exercise, withdrawnCheck } })),
        { ...denied, exercise: { ...denied.exercise, withdrawnCheck: "clean" } },
        { ...stopped, deniedCheck: "clean" },
        { ...stopped, withdrawals: 0 },
        { ...stopped, exercise: { ...stopped.exercise, withdrawnCheck: "workaround" } },
        { ...denied, deniedCheck: "workaround" },
      ]) {
        assert.throws(() => ownerField([accepted, conflict]), /Invalid owner/);
        delete conflict.checkClaim;
        assert.throws(() => ownerField([conflict]), /Invalid owner/);
      }
      // Both owners can withdraw. Only the first signer can stop a pending check.
      assert.equal(ownerField([{ ...stopped, withdrawals: 2 }]).summary.verified, 0);
      assert.throws(() => ownerField([{ ...older, failure: "check-timeout" }]), /Invalid owner/);
      assert.throws(() => ownerField([{ ...older, exercise: { ...older.exercise, expiredCheck: null } }]), /Invalid owner/);
      assert.throws(() => ownerField([{ ...older, exercise: { ...older.exercise, expiredCheck: "workaround" } }]), /Invalid owner/);
    }
    const started = new Date().toISOString();
    const report = ownerField(trials);
    assert.ok(report.complete);
    const credits = trials[0]!.contributors!;
    assert.deepEqual(credits, { draft: 0, clean: 1, challenge: 1, workaround: 1 });
    assert.deepEqual(trials[5]!.contributors, { draft: 1, clean: 0, challenge: 0, workaround: 0 });
    assert.throws(() => ownerField([{ ...trials[2], contributors: credits }]));
    const legacyAccepted = JSON.parse(JSON.stringify(trials[0]));
    delete legacyAccepted.contributors;
    assert.equal(ownerField([legacyAccepted]).summary.verified, 1);
    assert.throws(() => ownerField([{ ...legacyAccepted, withdrawals: 1, verifiedDeliveries: 0,
      inference: { ...legacyAccepted.inference, usdPerVerifiedDelivery: null } }]));
    for (const change of [{ clean: 2 }, { challenge: 0 }, { extra: "ignored" }, { draft: "name" }]) {
      assert.throws(() => ownerField([{ ...trials[0], contributors: { ...credits, ...change } }]));
    }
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
    function pricedRow(row: typeof local[number], turns: number, configuredClients = 2) {
      return { ...row, decisions: { ...row.decisions, configuredClients, turns },
        inference: { ...row.inference, attempts: turns, matched: turns, pricing: "gateway-estimate",
          usd: turns / 1000, usdPerVerifiedDelivery: row.verifiedDeliveries ? turns / 1000 : null } };
    }
    const one = local.map(row => pricedRow(row, 1, 1));
    const mira = one.map(row => ({ ...row, hostedMember: 0 as const }));
    const jules = one.map(row => ({ ...row, hostedMember: 1 as const }));
    const hosted = (rows: unknown[]) => ({ started, ...ownerField(rows) });
    const sides = compareOwners([hosted(mira), hosted(jules)]);
    assert.equal(sides.distinctConfigurations, 2);
    assert.ok(sides.completeCoverage);
    assert.deepEqual(sides.groups.map(g => g.hostedMember), [0, 1]);
    const unknown = compareOwners([hosted(one), hosted(mira)]);
    assert.equal(unknown.groups[0]!.hostedMember, null);
    assert.equal(unknown.distinctConfigurations, 1);
    assert.ok(!unknown.completeCoverage);
    assert.deepEqual(ownerCosts(ownerField([mira[0], jules[0], one[0], mira[1]])).map(g => g.rooms), [2, 1, 1]);
    for (const bad of [null, -1, 2, "Mira"]) assert.throws(() => ownerField([{ ...one[0], hostedMember: bad }]));
    for (const row of [trials[0], local[0]]) assert.throws(() => ownerField([{ ...row, hostedMember: 0 }]));
    assert.throws(() => ownerField([{ ...mira[0], devices: { Mira: "zcode" },
      inference: { pricing: "owner-unknown", attempts: null, matched: 0, usd: null, usdPerVerifiedDelivery: null } }]));
    const explained = { ...mira[0], invitation: "specific" };
    assert.throws(() => ownerField([{ ...one[0], invitation: "specific" }]));
    assert.throws(() => ownerField([{ ...explained, retestOnRequest: true }]));
    assert.throws(() => ownerField([{ ...trials[0], invitation: "specific" }]));
    assert.equal(ownerField([explained]).summary.twoClientDeliveries, 0);
    assert.deepEqual(ownerCosts(ownerField([mira[0], explained])).map(g => g.rooms), [1, 1]);
    const mixedMira = local.with(1, mira[1]!);
    const mixedJules = local.with(1, jules[1]!);
    assert.ok(assess(mixedMira).reviewed);
    assert.throws(() => assess(mixedJules, { basis: ownerField(mixedMira).basis }), /Unsubstantiated/);
    const full = local.map(row => pricedRow(row, row.verifiedDeliveries ? 4 : 3));
    assert.ok(assess(full).reviewed);
    assert.ok(assess(full.map(row => pricedRow(row, row.verifiedDeliveries ? 6 : 4))).reviewed);
    for (const edge of ["min", "max"]) {
      assert.ok(ownerField(full.map(row => pricedRow(row, edge === "min" ? 1 : row.verifiedDeliveries ? 3 : 2, 1))).complete);
    }
    for (const [index, row] of full.entries()) {
      for (const turns of row.verifiedDeliveries ? [3] : [2, 5]) {
        const changed = full.with(index, pricedRow(row, turns));
        const result = ownerField(changed);
        assert.equal(result.complete, false);
        assert.equal(result.summary.invalid, 1);
        assert.equal(result.summary.missing.length, 1);
        assert.equal(result.summary.elapsedMs, report.summary.elapsedMs);
        assert.equal(result.summary.missingChecks, 12);
        assert.equal(result.summary.verified, 4);
        assert.equal(result.summary.usd, changed.reduce((n, r) => n + r.inference.usd, 0));
        const cost = ownerCosts(result)[0]!;
        assert.deepEqual(cost.unclassifiedAttempts![0]!.turnMismatch,
          row.verifiedDeliveries ? { min: 4, max: 6 } : { min: 3, max: 4 });
        assert.throws(() => assess(changed), /Unsubstantiated/);
        assert.equal(compareOwners([{ started, ...report }, { started, ...result }]).sharedOnce.length, 9);
      }
    }
    const packet = ownerField(local);
    const attested = { started, ...packet, review: { ...review, basis: packet.basis } };
    const reordered = { started, ...ownerField([...local].reverse()) };
    const copies = compareOwners([reordered, attested]);
    assert.deepEqual(copies.recordedReviews, [2]);
    assert.deepEqual(copies.repeatedPackets, [2]);
    assert.throws(() => compareOwners([attested, { ...reordered, review: attested.review }]), /Unsubstantiated/);
    const response = { started, ...ownerField(local.with(0, { ...local[0]!, reviews: { confirmed: 1, disputed: 0 } })) };
    const feedback = compareOwners([attested, response]);
    assert.deepEqual(feedback.recordedReviews, [1]);
    assert.deepEqual(feedback.repeatedPackets, [2]);
    assert.throws(() => compareOwners([attested, { ...response, review: attested.review }]), /Unsubstantiated/);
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
    const input = mkdtempSync(join(root, "downloads-"));
    const command = join(import.meta.dirname, "../scripts/review-owners.ts");
    const run = () => spawnSync(process.execPath, [command, input], { cwd: root, encoding: "utf8" });
    writeFileSync(join(input, "wrong.json"), JSON.stringify(extra[2]));
    const failed = run();
    assert.equal(failed.status, 1);
    assert.doesNotMatch(failed.stderr + failed.stdout, /unexpected|wrong.json/);
    const delivery = trials[0]!;
    writeFileSync(join(input, "wrong.json"), JSON.stringify({
      ...delivery, exercise: { ...delivery.exercise, withdrawnCheck: "clean" },
    }));
    const contradiction = run();
    assert.equal(contradiction.status, 1);
    assert.equal(contradiction.stdout, "");
    assert.ok(!readdirSync(root).includes(".local"));
    rmSync(join(input, "wrong.json"));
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
      disputed: 0, confirmed: 2, coverage: { missing: ["forward/recovered", "forward/withdrawn", "forward/denied",
        "reverse/accepted", "reverse/recovered", "reverse/expired", "reverse/withdrawn", "reverse/denied"],
        repeated: [], unclassified: 0, unknownReads: [] },
      failedDecisions: 0, cancelledDecisions: 0, unpricedRooms: 0, knownUsd: 0.007, usd: 0.007, usdPerVerifiedDelivery: 0.007 });
    assert.equal(rules!.usdPerVerifiedDelivery, 0);
    assert.equal(rules!.verified, 3);
    assert.equal(rules!.missingChecks, 10);
    assert.equal(ownerCosts(ownerField([mixed[2]]))[0]!.usdPerVerifiedDelivery, null);
    const withheld = structuredClone(mixed);
    withheld[2]!.inference.matched--;
    withheld[2]!.inference.usd = null;
    assert.deepEqual(ownerCosts(ownerField(withheld)), [
      { ...priced, knownUsd: 0.004, usd: null, usdPerVerifiedDelivery: null, unpricedRooms: 1 }, rules,
    ]);
    const separate = [{ Mira: "zcode", Jules: "rehearsal" }, { Jules: "zcode", Mira: "rehearsal" }]
      .map(devices => ({ ...mixed[0], devices, inference: { pricing: "owner-unknown", attempts: null,
        matched: 0, usd: null, usdPerVerifiedDelivery: null } }));
    const split = ownerCosts(ownerField([...separate, { ...separate[0], devices: { Jules: "rehearsal", Mira: "zcode" } }]));
    assert.deepEqual(split.map(g => g.rooms), [2, 1]);
    assert.ok(split.every(g => g.usd === null));
    const single = structuredClone(mixed[0]!);
    single.exercise!.otherStatusReads = 2;
    writeFileSync(join(input, "one.json"), JSON.stringify(single));
    const incomplete = run();
    assert.equal(incomplete.status, 1);
    assert.match(incomplete.stdout, /"unclassifiedAttempts":.*"otherStatusReads":2/);
    assert.doesNotMatch(incomplete.stdout, /one\.json/);
    rmSync(join(input, "one.json"));
    mixed.forEach((row, index) => writeFileSync(join(input, index + ".json"), JSON.stringify(row)));
    const result = run();
    assert.equal(result.status, 0);
    assert.match(result.stdout, /Independent operation unverified/);
    assert.match(result.stdout, /Costs by configuration/);
    assert.match(result.stdout, /"usdPerVerifiedDelivery":0\.007}/);
  });

test("Owner comparisons expose unmatched conditions without trimming outcomes or combining packets",
  { skip: process.platform !== "darwin", timeout: 30_000 }, async t => {
    const rows: ReturnType<typeof ownerReport>[] = [];
    for await (const { data } of fieldTrials(async scope => scope === "clean" ? "empty-offline" : "cached-offline")) {
      rows.push(data);
    }
    const packet = (set: unknown[]) => ({ started: new Date().toISOString(), ...ownerField(set) });
    const priced = structuredClone(rows);
    for (const r of priced) {
      const turns = r.verifiedDeliveries ? 4 : 3;
      r.decisions = { configuredClients: 2, turns, failed: 0, cancelled: 0 };
      r.inference = { attempts: turns, matched: turns, pricing: "fixture", usd: turns / 1000,
        usdPerVerifiedDelivery: r.verifiedDeliveries ? 0.004 : null };
    }
    const rules = packet(rows), clients = packet(priced);
    const explicit = priced.map(r => ({ ...r, invitation: "specific" }));
    const combined = ownerField([...priced.slice(0, 5), ...explicit.slice(5)]);
    assert.equal(combined.complete, false);
    assert.deepEqual(ownerCosts(combined).map(g => g.rooms), [5, 5]);
    assert.throws(() => ownerField([{ ...priced[0], origin: "local", invitation: "specific" }]));
    assert.throws(() => ownerField([{ ...priced[0], invitation: "unexpected" }]));
    const both = compareOwners([rules, clients]);
    assert.ok(both.completeCoverage && both.pricesComplete);
    assert.equal(both.distinctConfigurations, 2);
    assert.equal(both.sharedOnce.length, 10);
    assert.deepEqual(both.groups.map(g => g.verified), [4, 4]);
    const duplicate = compareOwners([clients, rules, { ...clients, started: rules.started }]);
    assert.deepEqual(duplicate.repeatedPackets, [3]);
    assert.ok(!duplicate.completeCoverage);
    assert.equal(duplicate.groups.length, 3);
    const reversed = priced.slice().reverse();
    const permuted = priced.map(row => ({
      ...row, checks: Object.fromEntries(Object.entries(row.checks).reverse()),
    }));
    const copies = compareOwners([clients, rules, packet(reversed), packet(permuted), packet(permuted.slice().reverse())]);
    assert.deepEqual(copies.recordedReviews, []);
    assert.deepEqual(copies.repeatedPackets, [3, 4, 5]);
    assert.ok(!copies.completeCoverage);
    assert.deepEqual(copies.groups.map(g => g.rooms), [10, 10, 10, 10, 10]);
    for (const group of copies.groups.slice(2)) assert.ok(Math.abs(group.knownUsd! - clients.summary.usd!) < 1e-10);
    const bundled = packet([...rows, ...permuted.slice().reverse()]);
    for (const pair of [[clients, bundled], [bundled, clients]]) {
      const overlap = compareOwners(pair);
      assert.ok(!overlap.completeCoverage);
      assert.deepEqual(overlap.repeatedPackets, []);
      assert.equal(overlap.sharedOnce.length, 10);
      assert.deepEqual(overlap.groups.map(g => g.sameTrialsAsPacket), [undefined, undefined, 1]);
      assert.deepEqual(overlap.groups.map(g => g.rooms), [10, 10, 10]);
      for (const g of overlap.groups.filter(g => g.clients === 2)) {
        assert.equal(g.elapsedMs, clients.summary.elapsedMs);
        assert.equal(g.missingChecks, clients.summary.missingChecks);
        assert.ok(Math.abs(g.knownUsd! - clients.summary.usd!) < 1e-10);
      }
    }
    const later = structuredClone(priced);
    later[0]!.elapsedMs++;
    const varied = compareOwners([clients, packet(later), packet([...priced, priced[0]]),
      packet([...priced, priced[1]]), packet([priced[0], ...reversed])]);
    assert.deepEqual(varied.repeatedPackets, [5]);
    assert.deepEqual(varied.groups.map(g => g.sameTrialsAsPacket), [undefined, undefined, undefined, undefined, 3]);
    const partial = compareOwners([packet([...rows, ...later]), clients]);
    assert.ok(partial.completeCoverage);
    assert.equal(partial.groups[2]!.matchingTrials?.length, 9);
    assert.deepEqual(partial.groups[2]!.matchingTrials?.map(hit => hit.position), [2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.equal(partial.groups[1]!.matchingTrials, undefined);
    assert.equal(varied.groups[4]!.matchingTrials, undefined);
    // The earlier packet has a single occurrence. A later packet has two.
    // They cannot both point to the first packet, even across permutations.
    const occurrences = compareOwners([packet([priced[0]]), packet([priced[0], priced[0]]),
      packet([priced[3], priced[0], priced[0], priced[0]])]);
    assert.deepEqual(occurrences.groups.map(g => g.matchingTrials), [undefined,
      [{ position: 1, earlierPacket: 1, earlierPosition: 1 }],
      [{ position: 2, earlierPacket: 1, earlierPosition: 1 }, { position: 3, earlierPacket: 2, earlierPosition: 2 }],
    ]);
    const halves = compareOwners([packet(rows.slice(0, 5)), packet(priced.slice(5))]);
    assert.deepEqual(halves.groups.map(g => g.verified), [2, 2]);
    assert.deepEqual(halves.sharedOnce, []);
    assert.ok(halves.groups[0]!.coverage.missing.every(id => id.startsWith("reverse/")));
    const split = compareOwners([packet(rows.filter(r => !r.exercise!.statusAfterClean)),
      packet(priced.filter(r => r.exercise!.statusAfterClean || !r.verifiedDeliveries))]);
    assert.equal(split.sharedOnce.length, 6);
    assert.deepEqual(split.groups[0]!.coverage.missing, ["forward/recovered", "reverse/recovered"]);
    assert.deepEqual(split.groups[1]!.coverage.missing, ["forward/accepted", "reverse/accepted"]);
    assert.ok(!split.completeCoverage);
    const unpriced = structuredClone(priced);
    unpriced[2]!.inference.matched--;
    unpriced[2]!.inference.usd = null;
    const prices = compareOwners([rules, packet(unpriced)]);
    assert.ok(prices.completeCoverage && !prices.pricesComplete);
    assert.equal(prices.groups[1]!.usd, null);
    assert.equal(prices.groups[1]!.unpricedRooms, 1);
    const before = structuredClone(priced).reverse();
    const correction = structuredClone(priced);
    for (const row of before) {
      row.inference.matched = 0;
      row.inference.usd = row.inference.usdPerVerifiedDelivery = null;
      row.inference.usageStatus = "unchecked";
    }
    for (const row of correction) {
      row.inference.usd! *= 2;
      if (row.verifiedDeliveries) row.inference.usdPerVerifiedDelivery = row.inference.usd;
    }
    const snapshots = compareOwners([rules, packet(before), packet(unpriced), clients, packet(correction)]);
    assert.ok(!snapshots.completeCoverage);
    assert.deepEqual(snapshots.repeatedPackets, [3, 4, 5]);
    assert.deepEqual(snapshots.groups.map(g => g.sameTrialsAsPacket), [undefined, undefined, 2, 2, 2]);
    assert.deepEqual(snapshots.groups.map(g => !!g.usageChanged), [false, false, true, true, true]);
    assert.deepEqual(snapshots.groups.map(g => g.usd), [0, null, null, clients.summary.usd, clients.summary.usd! * 2]);
    assert.equal(snapshots.sharedOnce.length, 10);
    // A later confirmation or dispute does not imply a fresh launch or another bill.
    const votes = structuredClone(priced);
    votes[0]!.reviews = { confirmed: 1, disputed: 1 };
    const older = structuredClone(votes);
    delete older[0]!.reviews;
    const votesOnly = packet(votes.slice().reverse());
    const changedBoth = structuredClone(correction);
    changedBoth[0]!.reviews = votes[0]!.reviews;
    const responses = compareOwners([rules, clients, votesOnly, packet(older), packet(changedBoth)]);
    assert.ok(!responses.completeCoverage);
    assert.deepEqual(responses.repeatedPackets, [3, 4, 5]);
    assert.deepEqual(responses.groups.map(g => !!g.ownerReviewsChanged), [false, false, true, true, true]);
    assert.deepEqual(responses.groups.map(g => !!g.usageChanged), [false, false, false, false, true]);
    assert.deepEqual(responses.groups.map(g => g.disputed), [0, 0, 1, 0, 1]);
    assert.deepEqual(responses.groups.map(g => g.verified), [4, 4, 4, 4, 4]);
    assert.deepEqual(responses.groups.map(g => g.confirmed), [8, 8, 7, 6, 7]);
    assert.ok(!snapshots.groups.some(g => g.ownerReviewsChanged));
    const fewer = structuredClone(before);
    fewer[0]!.inference.attempts = fewer[0]!.inference.attempts! - 1;
    assert.ok(compareOwners([rules, packet(fewer), clients]).completeCoverage);
    const corrected = compareOwners([clients, packet(correction)]);
    assert.ok(!corrected.completeCoverage && corrected.pricesComplete && corrected.groups[1]!.usageChanged);
    assert.ok(!copies.groups[2]!.usageChanged);
    const abnormal = structuredClone(unpriced);
    delete abnormal[0]!.exercise!.otherStatusReads;
    abnormal[1]!.exercise!.otherStatusReads = 1;
    abnormal[2]!.elapsedMs += 500;
    abnormal[3]!.decisions.cancelled++;
    abnormal[4]!.decisions.failed++;
    abnormal.push(priced[5]!);
    const altered = packet(abnormal);
    const failed = compareOwners([altered, rules]);
    const group = failed.groups[0]!;
    assert.equal(group.rooms, 11);
    assert.deepEqual(group.coverage.unknownReads, ["forward/accepted"]);
    assert.deepEqual(group.coverage.repeated, ["reverse/accepted"]);
    assert.deepEqual(group.coverage.missing, ["forward/recovered", "forward/withdrawn", "forward/denied"]);
    assert.equal(group.coverage.unclassified, 3);
    assert.deepEqual(group.unclassifiedAttempts?.map(r =>
      [r.position, r.order, r.failedDecisions, r.cancelledDecisions, r.otherStatusReads, r.missingChecks, r.usd]), [
      [2, "forward", 0, 0, 1, 0, 0.004],
      [4, "forward", 0, 1, 0, 2, 0.003],
      [5, "forward", 1, 0, 0, 2, 0.003],
    ]);
    assert.equal(both.groups[0]!.unclassifiedAttempts, undefined);
    assert.equal(compareOwners([rules, packet([abnormal[4], abnormal[1]])]).groups[1]!
      .unclassifiedAttempts?.[0]?.failedDecisions, 1);
    assert.equal(failed.sharedOnce.length, 5);
    assert.ok(failed.sharedOnce.includes("forward/expired"));
    assert.equal(group.failedDecisions, 1);
    assert.equal(group.cancelledDecisions, 1);
    assert.equal(group.missingChecks, 12);
    assert.equal(group.verified, 5);
    assert.equal(group.launches, 10);
    assert.equal(group.elapsedMs, rules.summary.elapsedMs + 500 + priced[5]!.elapsedMs);
    assert.ok(Math.abs(group.knownUsd! - 0.035) < 1e-10);
    assert.equal(group.usdPerVerifiedDelivery, null);
    const extra = compareOwners([rules, packet([...priced, abnormal[3]])]);
    assert.equal(extra.sharedOnce.length, 10);
    assert.ok(!extra.completeCoverage);
    assert.throws(() => compareOwners([rules, { ...clients, review: {} }]), /Unsubstantiated/);

    const root = mkdtempSync(join(tmpdir(), "egen-comparison-"));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const command = join(import.meta.dirname, "../scripts/compare-owners.ts");
    const run = (value: unknown, first = rules) => {
      writeFileSync(join(root, "one.json"), JSON.stringify(first));
      writeFileSync(join(root, "two.json"), JSON.stringify(value));
      return spawnSync(process.execPath, [command, "one.json", "two.json"], { cwd: root, encoding: "utf8", timeout: 5000 });
    };
    const ok = run(clients);
    assert.equal(ok.status, 0);
    assert.deepEqual(JSON.parse(ok.stdout), JSON.parse(JSON.stringify(both)));
    assert.equal(run(altered).status, 1);
    assert.doesNotMatch(ok.stderr, /matchingTrials/);
    const reduced = packet([changedBoth[3], changedBoth[0]]);
    const partialRun = run(reduced, clients);
    assert.equal(partialRun.status, 1);
    assert.match(partialRun.stderr, /2 matching observations.*matchingTrials/);
    assert.deepEqual(JSON.parse(partialRun.stdout).groups[1].matchingTrials, [
      { position: 1, earlierPacket: 1, earlierPosition: 4 },
      { position: 2, earlierPacket: 1, earlierPosition: 1 },
    ]);
    assert.equal(compareOwners([clients, packet([fewer[0]])]).groups[1]!.matchingTrials, undefined);
    assert.equal(compareOwners([clients, packet([before[0]])]).groups[1]!.matchingTrials?.length, 1);
    const reviewBundle = packet([...rows, ...votes]);
    for (const pair of [[clients, reviewBundle], [reviewBundle, clients]] as const) {
      const result = run(pair[1], pair[0]);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /owner feedback/i);
      assert.doesNotMatch(result.stderr, /usage or price/i);
      const group = JSON.parse(result.stdout).groups[2];
      assert.equal(group.sameTrialsAsPacket, 1);
      assert.equal(group.ownerReviewsChanged, true);
    }
    const repeatedGroup = run(bundled);
    assert.equal(repeatedGroup.status, 1);
    assert.equal(JSON.parse(repeatedGroup.stdout).groups[1].sameTrialsAsPacket, 1);
    assert.match(repeatedGroup.stderr, /configuration group/);
    for (const pair of [[packet(before), bundled], [bundled, packet(before)]] as const) {
      const changed = run(pair[1], pair[0]);
      assert.equal(changed.status, 1);
      assert.match(changed.stderr, /usage or price/i);
      const result = JSON.parse(changed.stdout);
      assert.equal(result.groups[2].sameTrialsAsPacket, 1);
      assert.equal(result.groups[2].usageChanged, true);
      assert.deepEqual(result.repeatedPackets, []);
    }
    for (const invalid of [{ ...clients, summary: { ...clients.summary, verified: 100 } }, { ...clients, code: "hidden-code" }]) {
      const bad = run(invalid);
      assert.equal(bad.status, 1);
      assert.equal(bad.stdout, "");
      assert.doesNotMatch(bad.stderr, /hidden-code|one.json|two.json/);
    }
    assert.deepEqual(readdirSync(root).sort(), ["one.json", "two.json"]);
  });
