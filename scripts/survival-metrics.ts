import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { gradePending, pendingPlan, type PendingRow } from "./pending-observer-metrics.ts";

const modes = ["clean", "kill", "missing"] as const;
export const survivalPlan = pendingPlan.filter(p => p.route === "cli-parallel")
  .flatMap((plan, i) => modes.map((_, j) => ({ plan, fault: modes[(i + j) % modes.length]! })));

export type Survival = {
  fault: typeof modes[number];
  exit: typeof modes[number] | "none" | "failed";
  reopened: boolean;
  reservations: boolean[];
};
export type SurvivalRow = PendingRow & { observer: Survival };

export function survivalResults(rows: SurvivalRow[]) {
  assert.ok(rows.length > 0 && rows.length <= survivalPlan.length);
  const checked = rows.map(({ observer, ...row }, i) => {
    const { plan, fault } = survivalPlan[i]!;
    assert.deepEqual(Object.keys(observer).sort(), ["exit", "fault", "reopened", "reservations"]);
    assert.equal(observer.fault, fault);
    assert.ok(["clean", "kill", "missing", "none", "failed"].includes(observer.exit));
    assert.equal(typeof observer.reopened, "boolean");
    assert.ok(Array.isArray(observer.reservations) && observer.reservations.every(x => typeof x === "boolean"));
    const grade = gradePending(row, plan, fault === "clean" ? undefined : fault);
    const durable = observer.reopened && isDeepStrictEqual(row.questions[0]!.reserved, observer.reservations);
    const verified = durable && grade.verified;
    return { ...grade, verified, fault, exit: observer.exit, durable, timely: verified && grade.timely,
      valid: durable && grade.valid && observer.exit === fault };
  });
  const summary = Object.fromEntries(modes.map(mode => {
    const group = checked.filter(row => row.fault === mode);
    const count = (key: "verified" | "timely" | "valid" | "durable" | "lookups" | "processes" | "launches" | "interrupted" | "wallUs") =>
      group.reduce((total, row) => total + Number(row[key]), 0);
    const verified = count("verified"), launches = count("launches"), wallUs = count("wallUs");
    const times = group.filter(row => row.verified).map(row => row.postUs).sort((a, b) => a - b);
    return [mode, { attempts: group.length, verified, timely: count("timely"), durable: count("durable"),
      invalid: group.length - count("valid"), interrupted: count("interrupted"), starts: count("processes"),
      missed: group.filter(row => row.missed || (row.verified === false && row.postUs > 0)).length,
      killed: group.filter(row => row.exit === "kill").length, failedStarts: group.filter(row => row.exit === "missing").length,
      queries: count("lookups"), launches, wallUs, p95PostMs: times.length ? times[Math.ceil(.95 * times.length) - 1]! / 1000 : null,
      msPerVerified: verified ? wallUs / verified / 1000 : null, launchesPerVerified: verified ? launches / verified : null }];
  }));
  return { complete: rows.length === survivalPlan.length && checked.every(row => row.valid), summary };
}
