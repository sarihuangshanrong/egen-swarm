import assert from "node:assert/strict";

const routes = ["connected", "journal", "public"] as const;
const cases = ["pending", "settled", "unsent", "revised"] as const;
export const receiptDeadline = 30_000;
export const receiptPlan = cases.flatMap((condition, i) => [false, true].flatMap(reverse =>
  routes.map((_, j) => ({ condition, reverse, route: routes[(j + 2 * i + Number(reverse)) % routes.length]! }))));
export type ReceiptPlan = typeof receiptPlan[number];
export type ReceiptTrial = ReceiptPlan & { wallMs: number } & ({
  accepted: boolean;
  disputed: boolean;
  recovered: boolean;
  lookups: number;
  restarts: number;
  deniedReads: number;
  dispatches: number;
  executions: number;
  reviewerSpent: number;
  writerSpent: number;
  reservedAtLookup: number;
  reservedAtEnd: number;
  calls: number;
} | { interrupted: string });

const deliverable = (r: ReceiptPlan) => r.condition === "pending" || r.condition === "settled";

export function receiptResults(rows: ReceiptTrial[]) {
  assert.ok(rows.length > 0 && rows.length <= receiptPlan.length);
  const passed = new Set<ReceiptTrial>();
  let correlation = true;
  for (const [index, row] of rows.entries()) {
    const { condition, route, reverse } = row;
    assert.deepEqual({ condition, route, reverse }, receiptPlan[index]);
    assert.ok(Number.isSafeInteger(row.wallMs) && row.wallMs >= 0);
    if ("interrupted" in row) {
      assert.equal(index, rows.length - 1);
      assert.ok(["setup", "approval", "dispatch", "recovery", "settlement", "review", "exit"].includes(row.interrupted));
      break;
    }
    const positive = deliverable(row);
    const sent = condition !== "unsent";
    const restart = Number(route !== "connected");
    const expected = {
      accepted: positive, disputed: !positive, recovered: positive && route !== "public",
      lookups: Number(route === "connected" || (route === "journal" && condition !== "revised")),
      restarts: restart, deniedReads: 2 + 2 * restart,
      dispatches: 2 + Number(sent), executions: 1 + Number(sent),
      reviewerSpent: 1, writerSpent: Number(sent), reservedAtEnd: 0, calls: 0,
      reservedAtLookup: Number(sent && condition !== "settled"),
    };
    for (const key of Object.keys(expected) as (keyof typeof expected)[]) {
      const value = row[key];
      assert.ok(typeof expected[key] === "boolean" ? typeof value === "boolean"
        : typeof value === "number" && Number.isSafeInteger(value) && value >= 0);
    }
    // Delivery and exact request correlation are distinct outcomes.
    if (row.recovered !== expected.recovered || row.lookups !== expected.lookups) correlation = false;
    if (row.wallMs <= receiptDeadline && Object.entries(expected).every(([k, v]) =>
      k === "recovered" || k === "lookups" || row[k as keyof typeof expected] === v)) passed.add(row);
  }
  const summary = Object.fromEntries(routes.map(route => {
    const group = rows.filter(r => r.route === route);
    const deliveries = group.filter(deliverable);
    const finished = group.filter((r): r is Exclude<ReceiptTrial, { interrupted: string }> => !("interrupted" in r));
    const interrupted = group.length - finished.length;
    const verified = deliveries.filter(r => passed.has(r)).length;
    const total = (select: (r: typeof finished[number]) => number) =>
      interrupted ? null : finished.reduce((sum, r) => sum + select(r), 0);
    const charges = (r: typeof finished[number]) => r.reviewerSpent + r.writerSpent;
    const deliveryCharges = total(r => deliverable(r) ? charges(r) : 0);
    return [route, {
      attempted: group.length, interrupted, verified, missed: deliveries.length - verified,
      stopped: group.filter(r => !deliverable(r) && passed.has(r)).length,
      exact: total(r => Number(r.recovered)), lookups: total(r => r.lookups), charges: total(charges),
      chargesPerVerified: verified && deliveryCharges !== null ? deliveryCharges / verified : null,
      wallMs: group.reduce((sum, r) => sum + r.wallMs, 0),
      msPerVerified: verified && !interrupted ? deliveries.reduce((sum, r) => sum + r.wallMs, 0) / verified : null,
    }];
  }));
  return { complete: correlation && passed.size === receiptPlan.length, summary };
}
