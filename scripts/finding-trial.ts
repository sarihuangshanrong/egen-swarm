import assert from "node:assert/strict";
import { promisify } from "node:util";
import { execFile, spawnSync } from "node:child_process";
import { join } from "node:path";
import { finding, parseCheckPacket, prepareInspection, type CheckTarget, type CheckResult } from "../src/check-evidence.ts";
import { cases, controlDecision } from "./mixed.ts";
import { findingDeadlineMs, type FindingPlan, type FindingRow } from "./finding-metrics.ts";

const snapshots = { A1: "101", A2: "102", B1: "103", B2: "104", C1: "105", C2: "106", D1: "107", D2: "108" };

export function archiveArgs(required: CheckTarget) {
  const entry = join(import.meta.dirname, "fixtures/check-archive.ts");
  const data = join(import.meta.dirname, "fixtures/check-archive.tsv");
  return ["--permission", "--allow-fs-read=" + entry,
    "--allow-fs-read=" + data, entry, required.snapshot, required.operation, required.revision, required.target];
}

const run = promisify(execFile);

export async function readArchive(required: CheckTarget, timeout: number, slow = false): Promise<CheckResult> {
  const args = archiveArgs(required);
  if (slow) args.push("--slow");
  const { stdout } = await run(process.execPath, args, {
    timeout, maxBuffer: 4096, encoding: "utf8", env: { SYSTEMROOT: process.env.SYSTEMROOT },
  });
  return JSON.parse(stdout);
}

export function queryArchive(required: CheckTarget, timeout: number, slow = false): CheckResult {
  const args = archiveArgs(required);
  if (slow) args.push("--slow");
  const result = spawnSync(process.execPath, args, {
    timeout, maxBuffer: 4096, encoding: "utf8", env: { SYSTEMROOT: process.env.SYSTEMROOT },
  });
  if (result.error || result.status !== 0) throw new Error("Archive query failed");
  return JSON.parse(result.stdout);
}

export function packet(caseId: FindingPlan["caseId"]) {
  const { excerpt } = cases.find(c => c.caseId === caseId)!;
  const parsed = parseCheckPacket(excerpt, snapshots[caseId]);
  assert.ok(parsed);
  return { excerpt, parsed };
}

export function findingTrial(plan: FindingPlan): FindingRow {
  const start = performance.now();
  const { caseId, policy, reverse } = plan;
  const { excerpt, parsed: initial } = packet(caseId);
  const shared = structuredClone(initial);
  const row: FindingRow = { ...plan, decisions: ["uncertain", "uncertain"], reads: [0, 0],
    additions: [], result: null, errors: 0, wallUs: 0 };
  const members = [{ name: "Mira", principal: "Ada" }, { name: "Ren", principal: "Bo" }];
  const grants = new Map(members.map(m => [m.principal, { member: m.name, active: true, spent: 0 }]));
  if (reverse) members.reverse();
  // Each member decides privately before either gets a turn. Only the negative
  // control hides intervening public evidence from the second member.
  const turns = members.map(({ name, principal }, i) => {
    const grant = grants.get(principal)!;
    const decision = controlDecision(excerpt, policy === "stale" ? "rules" : policy);
    row.decisions[i] = decision;
    return prepareInspection({
      initial, decision, read: () => policy === "stale" ? initial : shared,
      allowed: () => grant.active && grant.member === name,
      inspect: scope => {
        const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
        if (remaining < 1 || grant.spent) return;
        grant.spent++;
        row.reads[i] = grant.spent;
        try { return queryArchive(scope, remaining); }
        catch { row.errors++; return; }
      },
    });
  });
  for (const turn of turns) {
    const result = turn();
    if (!result || shared.records.some(r => r.source === result.source)) continue;
    shared.records.push(result);
    row.additions.push(result.source);
  }
  const result = finding(shared.required, shared.records);
  if (result) {
    // Each report row already identifies its fixed snapshot via caseId.
    assert.equal(result.snapshot, snapshots[caseId]);
    const { operation, revision, target, status, source } = result;
    row.result = { operation, revision, target, status, source };
  }
  row.wallUs = Math.ceil((performance.now() - start) * 1_000);
  return row;
}
