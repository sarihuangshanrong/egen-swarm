import assert from "node:assert/strict";
import { gradeObservation, type ObservationRow } from "./review-observation-metrics.ts";

export const publicationMs = 750;
const routes = ["local", "cli"] as const;
const schedules = ["wait", "independent", "defer"] as const;
const variants = routes.flatMap(route => schedules.map(schedule => ({ route, schedule })));
const scenarios = ["held", "competing", "revoked", "open", "withheld"] as const;
export const deadlinePlan = (["109", "110"] as const).flatMap((snapshot, i) =>
  scenarios.flatMap((scenario, j) => [false, true].flatMap(reverse => variants.map((_, k) => ({
    snapshot, scenario, reverse, ...variants[(i + j + Number(reverse) + k) % variants.length]!,
  })))));

export function reviewTiming(schedule: typeof schedules[number]) {
  return { schedule, deferUs: 0, checkUs: 0, replyUs: 0, settleUs: 0, offerUs: 0, startUs: 0, postUs: 0 };
}
export type ReviewTiming = ReturnType<typeof reviewTiming>;
export type DeadlineRow = ObservationRow & { timing: ReviewTiming };

export function deadlineResults(rows: DeadlineRow[]) {
  assert.ok(rows.length && rows.length <= deadlinePlan.length);
  const limit = publicationMs * 1000;
  const checked = rows.map(({ timing, ...row }, index) => {
    const { schedule, ...plan } = deadlinePlan[index]!;
    assert.equal(timing.schedule, schedule);
    assert.deepEqual(Object.keys(timing).sort(), Object.keys(reviewTiming(schedule)).sort());
    const { deferUs, checkUs, replyUs, settleUs, offerUs, startUs, postUs } = timing;
    for (const us of [deferUs, checkUs, replyUs, settleUs, offerUs, startUs, postUs]) {
      assert.ok(Number.isSafeInteger(us) && us >= 0 && us <= row.wallUs);
    }
    if (row.interrupted) assert.equal(index, rows.length - 1);
    const peer = plan.scenario !== "open" && plan.scenario !== "withheld";
    const deferred = schedule === "defer";
    const skipped = deferred && peer && (plan.scenario !== "competing" || offerUs <= checkUs);
    const timingValid = (deferred ? deferUs > 0 && deferUs + 25_000 <= checkUs && checkUs <= settleUs
      : deferUs === 0 && checkUs === 0)
      && (skipped ? replyUs === 0 : replyUs > checkUs && replyUs <= settleUs)
      && offerUs > 0 && offerUs <= startUs
      && (row.result === null ? postUs === 0 : postUs > startUs)
      && (peer ? offerUs <= settleUs : settleUs <= offerUs)
      && (schedule !== "wait" || settleUs <= startUs);
    const grade = gradeObservation(row, plan, {
      deferred, skipped, heldChanged: plan.scenario === "held" && startUs < (checkUs || settleUs),
      openDecline: plan.scenario === "open",
    });
    const eventual = timingValid && grade.verified;
    const timely = eventual && postUs <= limit;
    return { ...grade, schedule, skipped, postUs, eventual, timely, timelyPeer: peer && timely,
      missed: row.scenario !== "withheld" && !timely, withheld: row.scenario === "withheld" && grade.reproduced,
      latePost: postUs > limit, lateReply: replyUs > limit, beforeReply: eventual && postUs < replyUs,
      reproduced: timingValid && grade.reproduced };
  });
  const summary = Object.fromEntries(variants.map(({ route, schedule }) => {
    const group = checked.filter(t => t.route === route && t.schedule === schedule);
    const sum = (key: "skipped" | "timely" | "eventual" | "timelyPeer" | "missed" | "withheld" | "unsupported" | "interrupted"
      | "latePost" | "lateReply" | "beforeReply" | "launches" | "processes" | "wallUs" | "requests" | "late") =>
      group.reduce((total, row) => total + Number(row[key]), 0);
    const timely = sum("timely"), launches = sum("launches"), wallUs = sum("wallUs");
    const posts = group.filter(t => t.eventual).map(t => t.postUs).sort((a, b) => a - b);
    const percentile = (p: number) => posts.length ? posts[Math.ceil(posts.length * p) - 1]! / 1000 : null;
    return [route + "-" + schedule, {
      attempted: group.length, timely, timelyPeer: sum("timelyPeer"), eventual: sum("eventual"),
      missed: sum("missed"), withheld: sum("withheld"), latePosts: sum("latePost"), lateReplies: sum("lateReply"),
      postsBeforeReply: sum("beforeReply"), unsupported: sum("unsupported"), interrupted: sum("interrupted"),
      overruns: sum("late"), requests: sum("requests"), skipped: sum("skipped"), processes: sum("processes"), launches, wallUs,
      medianPostMs: percentile(.5), p95PostMs: percentile(.95),
      launchesPerTimely: timely ? launches / timely : null, msPerTimely: timely ? wallUs / timely / 1000 : null,
    }];
  }));
  return { complete: rows.length === deadlinePlan.length && checked.every(t => t.reproduced), summary };
}
