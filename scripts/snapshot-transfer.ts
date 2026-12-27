import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AgentMemory } from "../src/memory.ts";
import { finding, prepareInspection } from "../src/check-evidence.ts";
import { packet, queryArchive } from "./finding-trial.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";

const pairs = [["A1", "A2"], ["B2", "B1"], ["C2", "C1"], ["D1", "D2"]] as const;
const policies = ["fresh", "retained", "forgotten", "lookup", "unchecked"] as const;
export const snapshotPlan = pairs.flatMap(([previous, current], i) => policies.map((_, j) =>
  ({ previous, current, policy: policies[(j + i) % policies.length]! })));
type Plan = typeof snapshotPlan[number];
export type SnapshotRow = Plan & {
  recalled: boolean;
  reads: number;
  error: boolean;
  citation: string | null;
  status: "passed" | "failed" | null;
  wallUs: number;
};

export function snapshotTrial(plan: Plan): SnapshotRow {
  const start = performance.now();
  const root = mkdtempSync(join(tmpdir(), "egen-snapshot-"));
  const open = () => new AgentMemory(join(root, "notes.db"), {
    owner: "Ada", agent: "Ren", space: "release", membership: "m1",
  });
  const row: SnapshotRow = { ...plan, recalled: false, reads: 0, error: false, citation: null, status: null, wallUs: 0 };
  const { previous, current, policy } = plan;
  try {
    const first = packet(previous).parsed;
    const prior = finding(first.required, first.records);
    assert.ok(prior);
    const id = prior.snapshot + "/" + prior.source;
    const topic = (r: typeof first.required) => JSON.stringify([r.operation, r.revision, r.target]);
    const earlier = open();
    try {
      if (policy !== "fresh") {
        assert.ok(earlier.remember({ id, topic: topic(prior), kind: "experience", text: "Reference only" }));
        if (policy === "forgotten") assert.ok(earlier.forget(id));
      }
    } finally { earlier.close(); }
    const next = packet(current).parsed;
    const book = open();
    try {
      // Memory can identify a public record. Only the public record supplies its fields.
      row.recalled = policy !== "lookup" && book.recall(topic(next.required)).some(note => note.id === id);
      const history = row.recalled ? [prior] : [];
      const saved = policy === "unchecked" ? history[0] : finding(next.required, [...next.records, ...history]);
      const inspect = prepareInspection({
        decision: saved ? "wait" : "wake", initial: next, read: () => next, allowed: () => true,
        inspect: scope => {
          const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
          if (remaining < 1) return;
          row.reads++;
          try { return queryArchive(scope, remaining); }
          catch { row.error = true; return; }
        },
      });
      const result = saved ?? inspect();
      if (result) {
        row.citation = result.snapshot + "/" + result.source;
        row.status = result.status;
      }
    } finally { book.close(); }
  } finally {
    rmSync(root, { recursive: true, force: true });
    row.wallUs = Math.ceil((performance.now() - start) * 1_000);
  }
  return row;
}

export function snapshotResults(rows: SnapshotRow[]) {
  const key = {
    A2: ["101/public-1", "102/run-102", "failed"], B1: ["104/public-2", "103/run-103", "passed"],
    C1: ["106/public-1", "105/run-105", "failed"], D2: ["107/public-2", "108/run-108", "passed"],
  };
  assert.ok(rows.length && rows.length <= snapshotPlan.length);
  const checked = rows.map((r, i) => {
    const { previous, current, policy, citation, status, error, reads, wallUs } = r;
    assert.deepEqual({ previous, current, policy }, snapshotPlan[i]);
    assert.ok(Number.isSafeInteger(wallUs) && wallUs >= 0);
    assert.equal(typeof error, "boolean");
    assert.equal(r.recalled, policy === "retained" || policy === "unchecked");
    const [old, required, expected] = key[current];
    assert.ok(reads === 0 || reads === 1);
    if (error) assert.equal(reads, 1);
    if (citation === null) assert.equal(status, null);
    else if (policy === "unchecked") assert.deepEqual([citation, status, reads], [old, "passed", 0]);
    else assert.deepEqual([citation, status, reads, error], [required, expected, 1, false]);
    const verified = wallUs <= findingDeadlineMs * 1_000 && citation === required && status === expected;
    return { ...r, verified, wrong: status !== null && status !== expected };
  });
  const summary = Object.fromEntries(policies.map(policy => {
    const group = checked.filter(r => r.policy === policy);
    const verified = group.filter(r => r.verified).length;
    const reads = group.reduce((sum, r) => sum + r.reads, 0);
    const wallUs = group.reduce((sum, r) => sum + r.wallUs, 0);
    return [policy, { attempted: group.length, verified, reads, skipped: group.length - reads,
      wrong: group.filter(r => r.wrong).length, errors: group.filter(r => r.error).length,
      unitsPerVerified: verified ? reads / verified : null, wallUs, msPerVerified: verified ? wallUs / (1000 * verified) : null }];
  }));
  const complete = checked.length === snapshotPlan.length && checked.every(r => r.policy === "unchecked"
    ? !!r.citation && r.wallUs <= findingDeadlineMs * 1_000 : r.verified);
  return { summary, complete };
}
