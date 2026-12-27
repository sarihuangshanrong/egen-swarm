import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { overlapKey } from "./overlap-metrics.ts";

const points = ["offered", "running", "published", "withdrawn", "unknown"] as const;
const routes = ["continuous", "restart"] as const;
export type InspectionPlan = {
  caseId: keyof typeof overlapKey;
  point: typeof points[number];
  route: typeof routes[number];
  reverse: boolean;
};

export function inspectionPlan(): InspectionPlan[] {
  return (Object.keys(overlapKey) as InspectionPlan["caseId"][]).flatMap((caseId, i) =>
    [false, true].flatMap(reverse => points.flatMap((point, j) =>
      routes.map((_, k) => ({ caseId, point, reverse, route: routes[(i + j + Number(reverse) + k) % 2]! })))));
}

export type InspectionRow = InspectionPlan & {
  launches: [number, number];
  reserved: [boolean, boolean];
  killed: boolean;
  observed: "offered" | "pending" | "published" | null;
  waiting: boolean;
  blocked: boolean;
  discarded: number;
  additions: number;
  pending: boolean;
  result: CheckResult | null;
  interrupted: boolean;
  wallUs: number;
};

export function inspectionResults(rows: InspectionRow[]) {
  const plan = inspectionPlan();
  assert.ok(rows.length && rows.length <= plan.length);
  const checked = rows.map((row, index) => {
    const { route, reverse, caseId, point, launches, reserved, result } = row;
    assert.deepEqual({ route, reverse, caseId, point }, plan[index]);
    assert.equal(launches.length, 2);
    assert.equal(reserved.length, 2);
    for (const n of [...launches, row.discarded, row.additions, row.wallUs]) {
      assert.ok(Number.isSafeInteger(n) && n >= 0);
    }
    for (const flag of [...reserved, row.killed, row.waiting, row.blocked, row.pending, row.interrupted]) {
      assert.equal(typeof flag, "boolean");
    }
    if (row.interrupted) assert.equal(index, rows.length - 1);
    const [snapshot, operation, revision, target, status] = overlapKey[caseId];
    const expected = { snapshot, operation, revision, target, status, source: "run-" + snapshot };
    const units = launches[0] + launches[1];
    const timely = !row.interrupted && row.wallUs > 0 && row.wallUs <= findingDeadlineMs * 1000;
    const verified = timely && !row.pending && row.additions === 1 && isDeepStrictEqual(result, expected);
    const lost = point === "unknown", revoked = point === "withdrawn";
    const first = reverse ? 1 : 0, second = reverse ? 0 : 1;
    const matched = timely && row.killed === (route === "restart") && row.blocked
      && row.waiting === (point === "running" || revoked)
      && row.observed === (point === "offered" || point === "published" ? point : "pending")
      && launches[first] === Number(!lost) && launches[second] === Number(revoked)
      && reserved[first] && reserved[second] === revoked && row.discarded === Number(revoked)
      && (lost ? row.pending && row.additions === 0 && result === null : verified);
    return { ...row, verified, matched, units };
  });
  const summary = Object.fromEntries(routes.flatMap(route => [...points, "all"].map(point => {
    const group = checked.filter(r => r.route === route && (point === "all" || r.point === point));
    const total = (fn: (r: typeof checked[number]) => number) => group.reduce((a, r) => a + fn(r), 0);
    const verified = total(r => Number(r.verified)), units = total(r => r.units), wallUs = total(r => r.wallUs);
    return [route + "-" + point, {
      attempted: group.length, verified, unresolved: group.length - verified, pending: total(r => Number(r.pending)),
      discarded: total(r => r.discarded), reservations: total(r => r.reserved.filter(Boolean).length),
      interrupted: total(r => Number(r.interrupted)), units, unitsPerVerified: verified ? units / verified : null,
      wallUs, msPerVerified: verified ? wallUs / (1000 * verified) : null,
    }];
  })));
  return { summary, complete: checked.length === plan.length && checked.every(r => r.matched) };
}
