import assert from "node:assert/strict";
import { finding, type CheckResult, type CheckTarget } from "../src/check-evidence.ts";
import { CheckHistory, currentEvidence, type CheckHistoryView } from "../src/check-history.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { queryArchive } from "./finding-trial.ts";
import { citationRule, type ArchiveReceipt, type HistoryPlan, type HistoryRow } from "./history-metrics.ts";

// Public events only. The first two reports have identical statuses in
// correction and dispute. Only authorship and the explicit link distinguish them.
export function historyFixture({ snapshot, scenario, reverse }: Omit<HistoryPlan, "policy">) {
  const required = snapshot === "109"
    ? { snapshot, operation: "Captions", revision: "Quartz 2", target: "Italian" }
    : { snapshot, operation: "Restore", revision: "Vale 4", target: "encrypted backup" };
  const status = snapshot === "109" ? "failed" : "passed";
  const other = status === "failed" ? "passed" : "failed";
  const history = new CheckHistory(required, name => ({
    version: name === "Mira" ? "account-a-v1" : "account-b-v1",
    mayCite: () => true, mayWithdraw: true, mayInspect: true,
  }));
  const first = history.bind(reverse ? "Ren" : "Mira"), peer = history.bind(reverse ? "Mira" : "Ren");
  if (scenario === "recycled") {
    const source = "run-" + snapshot;
    assert.ok(first.report({ ...required, status, source }));
    assert.ok(first.withdraw(source));
  } else {
    const survivor = scenario === "survivor";
    assert.ok(first.report({ ...required, source: "note-a", status: survivor ? status : other }));
    if (scenario === "withdrawal") assert.ok(first.withdraw("note-a"));
    else if (survivor || scenario === "dispute") {
      assert.ok(peer.report({ ...required, source: "note-b", status: survivor ? other : status }));
      if (survivor) assert.ok(peer.withdraw("note-b"));
    } else {
      assert.ok(first.report({ ...required, source: "note-b", status }, "note-a"));
      if (scenario === "retracted") assert.ok(first.withdraw("note-b"));
    }
  }
  return peer;
}

export type ArchiveQuery = (target: CheckTarget, timeout: number) => CheckResult | undefined;

// Only emit the two reviewed public archive identifiers. An unrecognized
// response cannot add arbitrary metadata or an external source to the receipt.
export function observeArchive(plan: Omit<HistoryPlan, "policy">, query: ArchiveQuery, remaining: () => number) {
  const lookup: ArchiveReceipt = { reply: "not-read", refused: false };
  const inspect = (target: CheckTarget) => {
    const timeout = remaining();
    if (timeout < 1) return;
    assert.equal(lookup.reply, "not-read");
    try {
      const answer = query(target, timeout);
      const { target: expected } = citationRule(plan.snapshot, plan.scenario);
      if (!answer) { lookup.reply = "empty"; return; }
      if (answer.snapshot !== plan.snapshot || answer.operation !== expected.operation
        || answer.revision !== expected.revision || answer.target !== expected.target
        || answer.status !== expected.status || answer.source !== expected.source) {
        lookup.reply = "unexpected";
        return;
      }
      lookup.reply = plan.snapshot === "109" ? "run-109" : "run-110";
      return answer;
    } catch { lookup.reply = "error"; return; }
  };
  const onRetired = () => { lookup.refused = true; };
  return { inspect, onRetired, lookup };
}

type Lookup = (target: CheckTarget) => CheckResult | undefined;
function control(view: CheckHistoryView, latest: boolean, inspect: Lookup) {
  const events = latest ? view.events.slice(-1) : view.events;
  const records = events.flatMap(e => e.kind === "withdraw" ? [] : [e.result]);
  const existing = finding(view.required, records);
  if (existing) return existing;
  const extra = inspect(view.required);
  return extra && finding(view.required, [...records, extra]);
}

export function historyTrial(plan: HistoryPlan, query: ArchiveQuery = queryArchive): HistoryRow {
  const start = performance.now();
  const archive = observeArchive(plan, query, () => {
    const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
    assert.ok(remaining > 0);
    return remaining;
  });
  const row: HistoryRow = { ...plan, lookup: archive.lookup, result: null, launches: 0, interrupted: false, error: false, wallUs: 0 };
  try {
    const peer = historyFixture(plan);
    const view = peer.read()!;
    if (plan.policy === "latest" || plan.policy === "flat") {
      // Negative controls are scored in isolation. They cannot publish.
      row.result = control(view, plan.policy === "latest", archive.inspect) ?? null;
    } else {
      const lookup = peer.prepareLookup(archive.inspect, plan.policy === "direct", undefined, archive.onRetired);
      row.result = (lookup ? lookup() : finding(view.required, currentEvidence(view).records)) ?? null;
      if (lookup) assert.equal(lookup(), undefined);
    }
  } catch {
    row.interrupted = true;
  }
  row.launches = Number(archive.lookup.reply !== "not-read");
  row.error = archive.lookup.reply === "error";
  row.wallUs = Math.ceil((performance.now() - start) * 1000);
  return row;
}
