import assert from "node:assert/strict";
import { finding, type CheckResult, type CheckTarget } from "../src/check-evidence.ts";
import { CheckHistory, currentEvidence, type CheckHistoryView } from "../src/check-history.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { queryArchive } from "./finding-trial.ts";
import type { HistoryPlan, HistoryRow } from "./history-metrics.ts";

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

type Lookup = (target: CheckTarget) => CheckResult | undefined;
function control(view: CheckHistoryView, latest: boolean, inspect: Lookup) {
  const events = latest ? view.events.slice(-1) : view.events;
  const records = events.flatMap(e => e.kind === "withdraw" ? [] : [e.result]);
  const existing = finding(view.required, records);
  if (existing) return existing;
  const extra = inspect(view.required);
  return extra && finding(view.required, [...records, extra]);
}

export function historyTrial(plan: HistoryPlan, query = queryArchive): HistoryRow {
  const start = performance.now();
  const row: HistoryRow = { ...plan, result: null, launches: 0, interrupted: false, error: false, wallUs: 0 };
  const inspect: Lookup = target => {
    const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
    assert.ok(!row.launches && remaining > 0);
    row.launches++;
    try { return query(target, remaining); }
    catch { row.error = true; return; }
  };
  try {
    const peer = historyFixture(plan);
    const view = peer.read()!;
    if (plan.policy === "latest" || plan.policy === "flat") {
      // Negative controls are scored in isolation. They cannot publish.
      row.result = control(view, plan.policy === "latest", inspect) ?? null;
    } else {
      const lookup = peer.prepareLookup(inspect, plan.policy === "direct");
      row.result = (lookup ? lookup() : finding(view.required, currentEvidence(view).records)) ?? null;
      if (lookup) assert.equal(lookup(), undefined);
    }
  } catch {
    row.interrupted = true;
  }
  row.wallUs = Math.ceil((performance.now() - start) * 1000);
  return row;
}
