import assert from "node:assert/strict";

const outcomes = ["completed", "cancelled", "unknown", "denied", "expired", "revoked"] as const;
const routes = ["continuous", "restarted"] as const;
export const disputePlan = outcomes.flatMap(outcome => [false, true].flatMap(reverse =>
  (reverse ? routes.toReversed() : routes).map(route => ({ outcome, reverse, route }))));
export type Plan = typeof disputePlan[number];
export const disputeDeadline = 30_000;
export type Trial = Plan & { wallMs: number } & ({
  accepted: boolean;
  disputed: boolean;
  dispatches: number;
  executions: number;
  originalSpent: number;
  replacementSpent: number;
  originalReserved: number;
  replacementReserved: number;
  calls: number;
  hostRestarts: number;
  approvalRestarts: number;
  staleRefusals: number;
  decisionReplays: number;
  dispatchReplays: number;
  retries: number;
} | { interrupted: string });

export function disputeResults(rows: Trial[]) {
  assert.ok(rows.length > 0 && rows.length <= disputePlan.length);
  const passed = new Set<Trial>();
  for (const [i, r] of rows.entries()) {
    const { route, outcome, reverse } = r;
    assert.deepEqual({ route, outcome, reverse }, disputePlan[i]);
    assert.ok(Number.isSafeInteger(r.wallMs) && r.wallMs >= 0);
    if ("interrupted" in r) {
      assert.equal(i, rows.length - 1);
      assert.ok(["setup", "recovery", "receipt", "approval", "dispatch", "review", "exit"].includes(r.interrupted));
      break;
    }
    const completed = outcome === "completed", replaced = outcome === "cancelled";
    const deliver = completed || replaced;
    const restart = route === "restarted";
    const retried = !completed && outcome !== "unknown";
    const recovered = Number(restart && retried);
    const expected = {
      accepted: deliver, disputed: !deliver, dispatches: replaced ? 3 : 2,
      executions: deliver ? 2 : 1, originalSpent: completed ? 2 : 1, replacementSpent: Number(replaced),
      originalReserved: Number(outcome === "unknown"), replacementReserved: 0, calls: 0,
      hostRestarts: Number(restart), approvalRestarts: recovered, staleRefusals: recovered,
      decisionReplays: Number(retried), dispatchReplays: Number(replaced), retries: Number(retried),
    };
    for (const key of Object.keys(expected) as (keyof typeof expected)[]) {
      const value = r[key];
      assert.ok(typeof expected[key] === "boolean" ? typeof value === "boolean"
        : typeof value === "number" && Number.isSafeInteger(value) && value >= 0);
    }
    if (r.wallMs <= disputeDeadline && Object.entries(expected).every(([k, v]) =>
      r[k as keyof typeof expected] === v)) passed.add(r);
  }
  const summary = Object.fromEntries(routes.map(route => {
    const group = rows.filter(r => r.route === route);
    const deliverable = group.filter(r => r.outcome === "completed" || r.outcome === "cancelled");
    const finished = group.filter((r): r is Exclude<Trial, { interrupted: string }> => !("interrupted" in r));
    const verified = deliverable.filter(r => passed.has(r)).length;
    const interrupted = group.length - finished.length;
    const total = (select: (row: typeof finished[number]) => number) =>
      interrupted ? null : finished.reduce((sum, r) => sum + select(r), 0);
    const wallMs = group.reduce((sum, r) => sum + r.wallMs, 0);
    const deliveryCharges = total(r => deliverable.includes(r) ? r.originalSpent + r.replacementSpent : 0);
    const deliveryMs = deliverable.reduce((sum, r) => sum + r.wallMs, 0);
    return [route, {
      attempted: group.length, interrupted, verified, missed: deliverable.length - verified,
      stopped: group.filter(r => !deliverable.includes(r) && passed.has(r)).length,
      charges: total(r => r.originalSpent + r.replacementSpent),
      chargesPerVerified: verified && deliveryCharges !== null ? deliveryCharges / verified : null,
      retries: total(r => r.retries), staleRefusals: total(r => r.staleRefusals),
      wallMs, msPerVerified: verified && !interrupted ? deliveryMs / verified : null,
    }];
  }));
  return { complete: passed.size === disputePlan.length, summary };
}
