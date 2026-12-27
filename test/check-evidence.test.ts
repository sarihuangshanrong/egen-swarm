import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { finding, parseCheckPacket, prepareInspection, type CheckResult } from "../src/check-evidence.ts";
import { cases, controlDecision } from "../scripts/mixed.ts";
import { findingDeadlineMs, findingResults, type FindingRow } from "../scripts/finding-metrics.ts";
import { findingTrial } from "../scripts/finding-trial.ts";

const missing = () => parseCheckPacket(cases.find(c => c.caseId === "A2")!.excerpt, "102")!;

test("ES-03: pending, malformed and extended records cannot silently establish coverage", () => {
  for (const { excerpt, expected } of cases) assert.equal(controlDecision(excerpt, "rules"), expected);
  const original = cases[0]!.excerpt;
  for (const input of [original.replace("Passed:", "Pending:"), original.replace("Passed:", "Failed:"),
    original.replace("ARM\nPassed:", "ARM / older\nPassed:"), original.replace("Atlas 8", " "),
    original.replace("Required check", "Stale request"), original + "\nPassed: extra"]) {
    assert.equal(controlDecision(input, "rules"), "uncertain");
  }
  const d1 = parseCheckPacket(cases.find(c => c.caseId === "D1")!.excerpt, "107")!;
  assert.equal(finding(d1.required, d1.records)?.source, "public-2");
  assert.equal(d1.records[0]!.target, "CSV");
});

test("ES-04, ES-09: suppress equivalent evidence during inspection but preserve dissent", () => {
  for (const status of ["passed", "failed"] as const) {
    const snapshot = missing();
    const current = structuredClone(snapshot);
    let calls = 0;
    const consider = prepareInspection({
      initial: snapshot, decision: "wake", read: () => current, allowed: () => true,
      inspect(scope) {
        calls++;
        current.records.push({ ...scope, source: "other", status: "passed" });
        return { ...scope, status, source: "local", internal: "private marker" };
      },
    });
    const result = consider();
    if (status === "passed") assert.equal(result, undefined);
    else {
      assert.deepEqual(result, { ...snapshot.required, status: "failed", source: "local" });
      assert.equal(finding(snapshot.required, [...current.records, result]), undefined);
    }
    assert.equal(consider(), undefined);
    assert.equal(calls, 1);
  }
});

test("ES-04, ES-19: a denied or failed inspection leaves another owner free to check", () => {
  for (const change of ["decline", "unrelated", "revoked", "during", "failed", "wrong-target", "stale"] as const) {
    const initial = missing();
    const thread = structuredClone(initial);
    const reads = [0, 0];
    const turns = [0, 1].map(i => {
      let active = i === 1 || change !== "revoked";
      return prepareInspection({
        initial, read: () => thread, allowed: () => active,
        decision: !i && (change === "decline" || change === "unrelated") ? "wait" : "wake",
        inspect(scope) {
          reads[i]!++;
          if (!i && change === "failed") return;
          if (!i && change === "during") active = false;
          if (!i && change === "wrong-target") scope.target = "x86";
          return { ...scope, source: "archive", status: "failed" };
        },
      });
    });
    if (change === "stale") thread.required.revision = "Atlas 9";
    assert.equal(turns[0]!(), undefined);
    if (change === "unrelated") thread.records.push({ ...thread.records[0]!, source: "new" });
    const next = turns[1]!();
    assert.equal(next?.status, change === "stale" ? undefined : "failed");
    assert.deepEqual(reads, [Number(["during", "failed", "wrong-target"].includes(change)), Number(change !== "stale")]);
  }
});

test("ES-09: a local query can prove a failed check. Reversing member order preserves the citation", () => {
  for (const reverse of [false, true]) {
    const plan = { caseId: "A2", reverse } as const;
    const result = findingTrial({ ...plan, policy: "rules" });
    assert.deepEqual(result.result, { operation: "Offline launch", revision: "Atlas 8", target: "ARM", status: "failed", source: "run-102" });
    assert.deepEqual(result.reads, [1, 0]);
    const stale = findingTrial({ ...plan, policy: "stale" });
    assert.deepEqual(stale.reads, [1, 1]);
    assert.deepEqual(stale.additions, ["run-102"]);
    assert.deepEqual(stale.result, result.result);
    assert.equal(findingTrial({ ...plan, policy: "fields" }).result, null);
  }
});

test("Review rejects mismatched evidence and counts timed out or failed work in the cost", () => {
  const rows: FindingRow[] = JSON.parse(readFileSync("docs/evidence/2026-12-27-findings-regraded.json", "utf8")).trials;
  const score = findingResults(rows);
  assert.equal(score.complete, true);
  assert.equal(score.summary.rules!.unitsPerVerified, 0.5);
  assert.equal(score.summary.fields!.unresolved, 8);
  assert.equal(score.summary.stale!.repeated, 8);
  assert.equal(score.summary["wake-all"]!.unnecessary, 8);
  assert.equal(findingResults(rows.slice(0, -1)).complete, false);
  assert.throws(() => findingResults([rows[1]!, ...rows.slice(1)]));
  const get = (input: FindingRow[]) => input.find(r => r.caseId === "A2" && r.policy === "rules")!;
  for (const change of [{ source: "public-1" }, { status: "passed" }, { target: "x86" }, { revision: "Atlas 7" }]) {
    const altered = structuredClone(rows);
    Object.assign(get(altered).result as CheckResult, change);
    assert.throws(() => findingResults(altered));
  }
  for (const failure of [{ wallUs: findingDeadlineMs * 1_000 + 1 }, { errors: 1, additions: [], result: null }]) {
    const altered = structuredClone(rows);
    Object.assign(get(altered), failure);
    const report = findingResults(altered);
    assert.equal(report.complete, false);
    assert.equal(report.summary.rules!.unitsPerVerified, 8 / 15);
  }
});

test("ES-09, ES-17: an older snapshot cannot answer the same request or suppress a pending inspection", () => {
  const previous = parseCheckPacket(cases[0]!.excerpt, "101")!;
  const current = missing();
  const shared = structuredClone(current);
  const check = prepareInspection({ initial: current, decision: "wake", read: () => shared, allowed: () => true,
    inspect: scope => ({ ...scope, source: "run-102", status: "failed" }),
  });
  shared.records.push({ ...previous.records[0]!, source: "reposted-101" });
  assert.equal(finding(shared.required, shared.records), undefined);
  assert.deepEqual(check(), { ...current.required, status: "failed", source: "run-102" });
  const stale = prepareInspection({ initial: current, decision: "wake", read: () => current,
    allowed: () => true, inspect: () => previous.records[0],
  });
  assert.equal(stale(), undefined);
});

test("A current citation is mandatory even when the prior pass predicts the new status", async () => {
  const { snapshotPlan, snapshotResults, snapshotTrial } = await import("../scripts/snapshot-transfer.ts");
  const trials = snapshotPlan.map(snapshotTrial);
  const report = snapshotResults(trials);
  assert.ok(report.complete);
  assert.equal(report.summary.unchecked!.wrong, 2);
  assert.equal(report.summary.unchecked!.unitsPerVerified, null);
  for (const policy of ["fresh", "retained", "lookup", "forgotten"]) {
    assert.equal(report.summary[policy]!.verified, 4);
    assert.equal(report.summary[policy]!.reads, 4);
  }
  assert.equal(snapshotResults(trials.slice(0, -1)).complete, false);
  const copy = structuredClone(trials);
  const current = copy.find(r => r.current === "B1" && r.policy === "retained")!;
  assert.equal(current.status, "passed");
  current.citation = "104/public-2";
  assert.throws(() => snapshotResults(copy));
  const forgotten = trials.find(r => r.policy === "forgotten")!;
  forgotten.recalled = true;
  assert.throws(() => snapshotResults(trials));
});
