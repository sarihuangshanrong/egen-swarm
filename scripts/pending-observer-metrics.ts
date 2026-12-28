import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { concurrentRow, validateRecoveryRow } from "./concurrent-metrics.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { publicationMs } from "./review-deadline-metrics.ts";

const routes = ["member", "cli-gate", "cli-advice", "local-advice"] as const;
const cases = ["ready", "delayed", "absent", "withdraw-retry", "backup", "revoked-first"] as const;
const initial = (["124", "125"] as const).flatMap((snapshot, i) =>
  cases.flatMap((scenario, j) => [false, true].flatMap(reverse => routes.map((_, k) => ({
    snapshot, scenario, reverse, route: routes[(i + j + Number(reverse) + k) % routes.length]!,
  })))));
const parallel = initial.filter(p => p.route === "member").map(p => ({ ...p, route: "cli-parallel" as const }));
export const pendingPlan = [...initial, ...parallel];
export type PendingPlan = typeof pendingPlan[number];
export function observationCounts() {
  return { requests: 0, processes: 0, replyUs: 0, settledUs: 0, blocked: 0,
    disposition: "none" as "none" | "wait" | "changed" | "inactive" };
}
export type PendingRow = ReturnType<typeof concurrentRow<PendingPlan>> & ReturnType<typeof observationCounts>;

export function pendingResults(rows: PendingRow[]) {
  assert.ok(rows.length && rows.length <= pendingPlan.length);
  const checked = rows.map((row, index) => {
    if (row.interrupted) assert.equal(index, rows.length - 1);
    return gradePending(row, pendingPlan[index]!);
  });
  const summary = Object.fromEntries([...routes, "cli-parallel"].map(route => {
    const group = checked.filter(row => row.route === route);
    const sum = (key: "verified" | "timely" | "missed" | "withdrawn" | "discarded" | "overrun" | "interrupted"
      | "launches" | "lookups" | "misses" | "useless" | "requests" | "processes" | "wallUs") =>
      group.reduce((n, row) => n + Number(row[key]), 0);
    const times = group.filter(r => r.verified).map(r => r.postUs).sort((a, b) => a - b);
    const percentile = (p: number) => times.length ? times[Math.ceil(times.length * p) - 1]! / 1000 : null;
    const verified = sum("verified"), timely = sum("timely"), wallUs = sum("wallUs"), launches = sum("launches");
    return [route, { attempts: group.length, verified, timely, late: verified - timely, missed: sum("missed"),
      withdrawn: sum("withdrawn"), discarded: sum("discarded"), interrupted: sum("interrupted"), overruns: sum("overrun"),
      launches, lookups: sum("lookups"), empty: sum("misses"), unavailableLookups: sum("useless"),
      requests: sum("requests"), processes: sum("processes"), wallUs, medianPostMs: percentile(.5), p95PostMs: percentile(.95),
      launchesPerVerified: verified ? launches / verified : null, msPerVerified: verified ? wallUs / verified / 1000 : null,
      msPerTimely: timely ? wallUs / timely / 1000 : null }];
  }));
  return { complete: rows.length === pendingPlan.length && checked.every(row => row.valid), summary };
}

export function gradePending(row: PendingRow, plan: PendingPlan, unavailable?: "kill" | "missing") {
  const { snapshot, reverse, scenario, route, wallUs } = row;
  assert.deepEqual({ snapshot, reverse, scenario, route }, plan);
  const shape = { ...concurrentRow(plan), ...observationCounts() };
  validateRecoveryRow(row, shape);
  assert.equal(row.questions.length, 1);
  const q = row.questions[0]!;
  validateRecoveryRow(q, shape.questions[0]!);
  assert.ok(wallUs > 0 && q.postUs <= wallUs && row.replyUs <= wallUs && row.settledUs <= wallUs);
  // A peer may fail after the observer replied but before the host
  // consumed it. Keep the partial attempt and every measured charge.
  assert.ok(row.replyUs <= row.settledUs || (row.interrupted && !row.settledUs));
  const revoked = scenario === "revoked-first", peer = revoked || scenario === "backup";
  const requested = route !== "member" && !unavailable, veto = !peer && route === "cli-gate";
  const withdraw = scenario === "withdraw-retry", absent = scenario === "absent";
  const retry = !veto && (withdraw || absent || scenario === "delayed");
  const deliver = !veto && !withdraw && !absent;
  const launched = 1 + Number(deliver);
  const citation = snapshot === "124"
    ? { snapshot, operation: "Export", revision: "Rowan 6", target: "footnotes", status: "failed", source: "run-124" }
    : { snapshot, operation: "Render", revision: "Sable 3", target: "diagrams", status: "passed", source: "run-125" };
  const overrun = wallUs > findingDeadlineMs * 1000;
  const concurrent = route === "cli-parallel";
  const disposition = !requested ? "none" : revoked ? "inactive" : peer || (concurrent && deliver) ? "changed" : "wait";
  const sound = !row.interrupted && !overrun && row.admissions === 2 && row.denied === 4
    && row.revoked === revoked && row.requests === Number(route !== "member") && row.blocked === Number(requested)
    && row.processes === Number(route.startsWith("cli-") && unavailable !== "missing") && row.disposition === disposition
    && (requested ? row.replyUs > 0 && (peer || concurrent ? q.postUs <= row.settledUs : !q.postUs || q.postUs >= row.settledUs)
      : row.settledUs === 0)
    && row.turns === (peer ? 1 : 2 + Number(retry)) && row.waits === Number(!peer) + Number(veto || (withdraw && retry))
    && row.retried === Number(retry) && row.lookups === (veto ? 0 : 1 + Number(retry && !withdraw))
    && row.misses === (retry ? absent ? 2 : 1 : 0) && row.offers === Number(deliver)
    && !row.conflicts && !row.withheld && row.publications === Number(deliver)
    && q.pending === !deliver && q.released === Number(deliver) && q.launches === launched
    && isDeepStrictEqual(q.reserved, [true, deliver && !peer, peer]);
  const exact = deliver && q.authorIndex === Number(peer) && isDeepStrictEqual(q.result, citation);
  const verified = sound && exact && q.postUs > 0;
  return { ...row, verified, timely: verified && q.postUs <= publicationMs * 1000,
    missed: !absent && !withdraw && !verified, withdrawn: withdraw && retry && row.waits === 2,
    discarded: row.disposition === "changed" || row.disposition === "inactive", overrun,
    postUs: q.postUs, launches: q.launches, useless: absent ? row.lookups : 0,
    valid: deliver ? verified : sound && q.authorIndex === -1 && q.result === null && q.postUs === 0 };
}
