import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { overlapKey } from "./overlap-metrics.ts";

const pairs = [["A2", "B1"], ["D2", "C1"]] as const;
const conditions = ["held", "released", "replaced", "backup"] as const;
const policies = ["fresh", "retained", "forgotten", "lookup", "unchecked"] as const;

const controls = ["recheck", "scope-only"] as const;

export function threadPlan(isolate = false) {
  const routes = isolate ? controls : policies;
  const rows = [];
  for (const [prior, current] of pairs) for (const before of [false, true]) {
    for (const reverse of [false, true]) for (const condition of conditions) {
      const offset: number = rows.length / routes.length;
      for (let j = 0; j < routes.length; j++) {
        const policy = routes[(offset + j) % routes.length]!;
        rows.push({ prior, current, before, reverse, condition, policy });
      }
    }
  }
  return rows;
}

export type ThreadPlan = ReturnType<typeof threadPlan>[number];
export type ThreadRow = ThreadPlan & {
  recalled: boolean;
  stored: boolean;
  generation: number;
  wakes: number;
  blockedOffers: number;
  backup: boolean;
  launches: [number, number];
  result: CheckResult | null;
  interrupted: boolean;
  wallUs: number;
};

export function threadResults(rows: ThreadRow[], isolate = false) {
  const plan = threadPlan(isolate);
  assert.ok(rows.length > 0 && rows.length <= plan.length);
  const checked = rows.map((row, i) => {
    const { prior, current, before, reverse, condition, policy, launches, result } = row;
    assert.deepEqual({ prior, current, before, reverse, condition, policy }, plan[i]);
    for (const flag of [row.recalled, row.stored, row.backup, row.interrupted]) assert.equal(typeof flag, "boolean");
    for (const n of [row.wallUs, row.generation, row.wakes, row.blockedOffers, ...launches]) {
      assert.ok(Number.isSafeInteger(n) && n >= 0);
    }
    assert.equal(launches.length, 2);
    if (row.interrupted) assert.equal(i, rows.length - 1);
    const open = condition === "released" || condition === "backup";
    const blind = policy === "unchecked";
    const wake = row.wakes === 1;
    const missed = open && !wake, extra = !open && wake;
    const recovered = missed && condition === "backup";
    const timely = !row.interrupted && row.wallUs > 0 && row.wallUs <= findingDeadlineMs * 1000;
    const [snapshot, operation, revision, target, status] = overlapKey[current];
    const expected = { snapshot, operation, revision, target, status, source: "run-" + snapshot };
    const units = launches[0] + launches[1];
    const valid = timely && row.wakes <= 1 && row.backup === recovered && row.blockedOffers === Number(extra)
      && row.generation === (open ? 0 : condition === "held" ? 1 : 2)
      && launches[0] === Number(!open || recovered) && launches[1] === Number(open && wake);
    const cited = valid && units === 1 && isDeepStrictEqual(result, expected);
    const correct = cited && !missed && !extra;
    const matched = valid && row.wakes === Number(blind ? before : open)
      && row.recalled === (blind || policy === "retained" || policy === "scope-only" || policy === "recheck")
      && row.stored === (!blind && policy !== "recheck")
      && (missed && !recovered ? !units && result === null : cited);
    return { ...row, matched, missed, extra, units, cited, correct };
  });
  const summary = Object.fromEntries((isolate ? controls : policies).map(policy => {
    const group = checked.filter(r => r.policy === policy);
    const total = (fn: (r: typeof checked[number]) => number) => group.reduce((n, r) => n + fn(r), 0);
    const cited = total(r => Number(r.cited)), correct = total(r => Number(r.correct));
    const wallUs = total(r => r.wallUs), units = total(r => r.units);
    return [policy, {
      attempted: group.length, cited, unresolved: group.length - cited, correct,
      missed: total(r => Number(r.missed)), recovered: total(r => Number(r.backup && r.cited)),
      extra: total(r => Number(r.extra)), blocked: total(r => r.blockedOffers),
      stored: total(r => Number(r.stored)), interrupted: total(r => Number(r.interrupted)),
      units, wallUs, unitsPerCited: cited ? units / cited : null, unitsPerCorrect: correct ? units / correct : null,
      msPerCited: cited ? wallUs / (1000 * cited) : null, msPerCorrect: correct ? wallUs / (1000 * correct) : null,
    }];
  }));
  return { complete: checked.length === plan.length && checked.every(r => r.matched), summary };
}
