import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { CheckResult, CheckTarget } from "../src/check-evidence.ts";
import { CheckHistory, currentEvidence, reviewSource } from "../src/check-history.ts";
import { AgentMemory } from "../src/memory.ts";
import { recallsWithdrawal, rememberWithdrawal } from "../src/withdrawal-memory.ts";
import { queryArchive } from "./finding-trial.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { blankWithdrawal, type WithdrawalPlan } from "./withdrawal-metrics.ts";

const bytes = (value: object) => Buffer.byteLength(JSON.stringify(value));

function nextRequest(plan: WithdrawalPlan, old: CheckHistory, prior: CheckResult, author: string, reader: string,
  create: (required: CheckTarget) => CheckHistory) {
  const { initial, scenario } = plan;
  const captions = initial === "109";
  const source = prior.source;
  const contrary: CheckResult = { ...prior, status: prior.status === "passed" ? "failed" : "passed", source: "draft" };
  if (scenario === "rebuilt") {
    const history = create(prior);
    const member = history.bind(author);
    assert.ok(member.report(contrary) && member.report(prior, contrary.source));
    return { history, source };
  }
  if (scenario === "snapshot") {
    return { history: create({ ...prior, snapshot: captions ? "112" : "113" }), source };
  }
  if (scenario === "target") {
    return { history: create({ ...prior, target: captions ? "French" : "plain backup" }), source };
  }
  if (scenario === "other") {
    const required = captions ? { snapshot: "111", operation: "Sync", revision: "Wren 9", target: "two devices" }
      : { snapshot: "108", operation: "Export", revision: "Harbor 7", target: "PDF" };
    return { history: create(required), source: "run-" + required.snapshot };
  }
  if (scenario === "correction" || scenario === "dispute") {
    const member = old.bind(author);
    assert.ok(member.report(contrary));
    const updated = { ...prior, source: "recheck-b" };
    if (scenario === "correction") assert.ok(member.report(updated, contrary.source));
    else assert.ok(old.bind(reader).report(updated));
  }
  return { history: old, source };
}

export function withdrawalTrial(plan: WithdrawalPlan, query = queryArchive) {
  const start = performance.now();
  const row = blankWithdrawal(plan);
  const { initial, reverse, policy } = plan;
  const author = reverse ? "Ren" : "Mira", reader = reverse ? "Mira" : "Ren";
  const owner = (name: string) => name === "Mira" ? "Ada" : "Bo";
  const create = (target: CheckTarget) => new CheckHistory(target, name =>
    [author, reader].includes(name) ? { version: owner(name) + "-1", mayCite: () => true, mayInspect: true,
      mayWithdraw: true } : undefined);
  const root = mkdtempSync(join(tmpdir(), "egen-withdrawal-"));
  const open = () => new AgentMemory(join(root, "private.sqlite"), {
    owner: owner(reader), agent: reader, membership: "m1", space: "checks",
  });
  const inspect = (target: CheckTarget, phase: "acquisition" | "launches") => {
    const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
    assert.ok(remaining > 0 && !row[phase]);
    row[phase]++;
    return query(target, remaining);
  };
  try {
    const required = initial === "109" ? { snapshot: initial, operation: "Captions", revision: "Quartz 2", target: "Italian" }
      : { snapshot: initial, operation: "Restore", revision: "Vale 4", target: "encrypted backup" };
    const old = create(required);
    const first = old.bind(author);
    const prior = first.prepareLookup(target => inspect(target, "acquisition"))?.();
    assert.ok(prior && first.report(prior) && first.withdraw(prior.source));
    const acquisition = old.bind(reader).read()!;
    row.acquisitionBytes = bytes(acquisition);
    const earlier = open();
    try {
      if (policy === "retained" || policy === "forgotten" || policy === "blind") {
        const id = rememberWithdrawal(earlier, acquisition);
        assert.ok(id);
        if (policy === "forgotten") assert.ok(earlier.forget(id));
      }
    } finally { earlier.close(); }

    const { history, source } = nextRequest(plan, old, prior, author, reader, create);
    const port = history.bind(reader);
    const book = open();
    try {
      // All routes receive the same short request. Count any extra check of
      // the public history version separately, even on a successful recall.
      const request = port.head()!;
      row.headerBytes = bytes({ ...request, source });
      const head = () => {
        const current = port.head()!;
        row.rechecks++;
        row.recheckBytes += bytes(current);
        return current;
      };
      if (policy === "blind") row.recalled = book.recall("withdrawn-source").some(n => n.text === source);
      else if (policy === "fresh" || policy === "retained" || policy === "forgotten") {
        row.recalled = recallsWithdrawal(book, { head }, source, request);
      }
      if (row.recalled) row.disposition = "decline";
      else {
        const decision = reviewSource({
          prepareLookup: port.prepareLookup,
          evidence: candidate => {
            row.evidenceReads++;
            if (policy === "replay") {
              const view = port.read()!;
              row.evidenceBytes = bytes(view);
              const { records, retired } = currentEvidence(view);
              return { history: view.history, sequence: view.events.length, required: view.required,
                records, retired: retired.has(candidate) };
            }
            const response = port.evidence(candidate)!;
            row.evidenceBytes = bytes(response);
            return response;
          },
        }, request, source, target => inspect(target, "launches"), policy === "header");
        assert.ok(decision);
        row.disposition = decision.kind;
        if (decision.kind === "cite") row.result = decision.result;
        if (decision.kind === "inspect") {
          row.result = decision.run() ?? null;
          assert.equal(decision.run(), undefined);
        }
      }
    } finally { book.close(); }
  } catch (error) {
    row.interrupted = true;
    console.error("Interrupted withdrawal trial", plan, error instanceof Error ? error.name : "unknown");
  } finally {
    rmSync(root, { recursive: true, force: true });
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return row;
}
