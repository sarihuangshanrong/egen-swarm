import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { exitRow, summarizeExits, validateExitRow } from "./exit-metrics.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { publicationMs } from "./review-deadline-metrics.ts";

const routes = ["immediate", "once", "refresh"] as const;
const cases = ["willing", "decline", "restricted", "reconsider", "arrival", "revoked", "unknown", "withhold"] as const;
export const interestPlan = (["114", "115"] as const).flatMap((snapshot, i) =>
  cases.flatMap((scenario, j) => [false, true].flatMap(reverse => routes.map((_, k) => ({
    snapshot, scenario, reverse, route: routes[(i + j + Number(reverse) + k) % routes.length]!,
  })))));
export type InterestPlan = typeof interestPlan[number];
export type InterestRow = ReturnType<typeof exitRow<InterestPlan>> & {
  turns: number; requested: number; offers: number; publications: number; revoked: boolean; refreshed: boolean;
};

export function interestResults(rows: InterestRow[]) {
  assert.ok(rows.length > 0 && rows.length <= interestPlan.length);
  const checked = rows.map((row, i) => {
    const { snapshot, scenario, reverse, route, result, postUs, wallUs } = row;
    const plan = interestPlan[i]!;
    assert.deepEqual({ snapshot, scenario, reverse, route }, plan);
    const shape = { ...exitRow(plan), turns: 0, requested: 0, offers: 0, publications: 0, revoked: false, refreshed: false };
    const arrival = scenario === "arrival", change = scenario === "reconsider", immediate = route === "immediate";
    const members = arrival ? 3 : 2;
    validateExitRow(row, shape, members, i === rows.length - 1);
    const revoked = scenario === "revoked", withheld = scenario === "withhold";
    const deliver = scenario === "willing" || arrival || (change && route !== "once");
    const query = immediate || deliver || withheld || scenario === "unknown";
    const accepted = query && scenario !== "unknown";
    const retry = deliver || withheld;
    const offers = immediate ? Number(accepted && !revoked) + Number(change || arrival) : Number(retry);
    const citation = snapshot === "114"
      ? { snapshot, operation: "Export", revision: "Marigold 6", target: "EPUB", status: "failed", source: "run-114" }
      : { snapshot, operation: "Backup", revision: "Linden 3", target: "remote", status: "passed", source: "run-115" };
    const overrun = wallUs > findingDeadlineMs * 1000;
    const sound = !overrun && !row.interrupted && row.killed && row.denied === members * (members - 1) * 2
      && row.admissions === members && row.probes === 1 && row.revoked === revoked && row.refreshed === change
      && row.offers === 1 + offers && row.publications === Number(retry)
      && row.turns === (immediate ? 0 : 1 + Number(arrival || (change && route === "refresh")))
      && row.requested === Number(!immediate && (query || revoked))
      && row.lookups === Number(query) && row.accepted === accepted && row.pending === !accepted
      && row.duplicatesBlocked === 1 + Number(retry) && row.retriesBlocked === 2 + 2 * Number(retry)
      && row.declined === (change || arrival || scenario === "decline" || scenario === "restricted")
      && row.withheld === withheld && isDeepStrictEqual(row.launched, arrival ? [1, 0, 1] : [1, Number(retry)])
      && isDeepStrictEqual(row.reserved, arrival ? [true, false, true] : [true, retry]);
    const exact = deliver && isDeepStrictEqual(result, citation) && row.authorIndex === members - 1;
    const verified = sound && exact && postUs > 0;
    return { ...row, verified, timely: verified && postUs <= publicationMs * 1000,
      unsupported: result !== null && !exact, overrun, launches: row.launched.reduce((a, b) => a + b, 0),
      valid: deliver ? verified : sound && result === null && postUs === 0 && row.authorIndex === -1 };
  });
  const summary = Object.fromEntries(routes.map(route => {
    const group = checked.filter(r => r.route === route);
    return [route, { ...summarizeExits(group), turns: group.reduce((n, r) => n + r.turns, 0),
      requested: group.reduce((n, r) => n + r.requested, 0), offers: group.reduce((n, r) => n + r.offers, 0),
      publications: group.reduce((n, r) => n + r.publications, 0) }];
  }));
  return { complete: rows.length === interestPlan.length && checked.every(r => r.valid), summary };
}

// Compare matched deliveries only. This describes the cost trade if all
// decision types have the same price and pending slots have no cost.
export function interestTradeoff(report: ReturnType<typeof interestResults>) {
  const { immediate, refresh } = report.summary;
  if (!report.complete || !immediate?.verified || !refresh || immediate.verified !== refresh.verified
    || immediate.timely !== refresh.timely || immediate.launches !== refresh.launches
    || immediate.lookups <= refresh.lookups) return null;
  const saved = immediate.lookups - refresh.lookups;
  const decisions = (r: typeof immediate) => r.turns + r.offers + r.publications;
  const added = decisions(refresh) - decisions(immediate);
  return { saved, added, extraPending: refresh.pending - immediate.pending, decisionsPerSavedLookup: added / saved };
}
