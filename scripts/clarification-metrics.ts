import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import type { CheckResult } from "../src/check-evidence.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { overlapKey } from "./overlap-metrics.ts";

const keys = { b: "A2", d: "B1", e: "B1", f: "B1", h: "C1", i: "C1", k: "D2", l: "D2" } as const;
const policies = ["silent", "immediate", "delayed"] as const;
const schedules = ["available", "brief", "absent"] as const;
export const clarificationPlan = (Object.keys(keys) as (keyof typeof keys)[]).flatMap((id, index) =>
  schedules.flatMap((schedule, i) => [false, true].flatMap(reverse =>
    policies.map((_, j) => ({ id, schedule, reverse,
      policy: policies[(index + i + Number(reverse) + j) % policies.length]! })))));

export type ClarificationPlan = typeof clarificationPlan[number];
export type ClarificationRow = ClarificationPlan & {
  sends: number;
  posts: number;
  scope: "confirmed" | "changed" | null;
  release: "spontaneous" | "prompted" | null;
  launches: number;
  byHolder: boolean;
  result: CheckResult | null;
  interrupted: boolean;
  wallUs: number;
};

export function clarificationResults(rows: ClarificationRow[]) {
  assert.ok(rows.length && rows.length <= clarificationPlan.length);
  const checked = rows.map((row, index) => {
    const { id, schedule, reverse, policy, sends, posts, scope, release, launches,
      byHolder, result, interrupted, wallUs } = row;
    assert.deepEqual({ id, schedule, reverse, policy }, clarificationPlan[index]);
    assert.deepEqual(Object.keys(row).sort(), ["byHolder", "id", "interrupted", "launches", "policy",
      "posts", "release", "result", "reverse", "schedule", "scope", "sends", "wallUs"]);
    for (const count of [posts, sends, launches, wallUs]) assert.ok(Number.isSafeInteger(count) && count >= 0);
    assert.ok(wallUs > 0 && sends >= posts && typeof byHolder === "boolean" && typeof interrupted === "boolean");
    if (interrupted) assert.equal(index, rows.length - 1);
    assert.ok([null, "confirmed", "changed"].includes(scope));
    assert.ok([null, "prompted", "spontaneous"].includes(release));

    // Independent schedule and archive key. The scorer never asks the journal
    // whether the member was right to proceed.
    const natural = id === "b" || id === "k";
    const held = id === "h";
    const expectsPost = policy === "immediate" || (policy === "delayed" && !natural && !held);
    const responsive = expectsPost && (schedule === "available" || (schedule === "brief" && policy === "immediate"));
    const expectedRelease = natural ? "spontaneous" : id === "f" && responsive ? "prompted" : null;
    const expectedScope = !natural && !held && id !== "f" && responsive
      ? id === "i" && schedule === "brief" ? "changed" : "confirmed" : null;
    const ready = held || !!expectedRelease || expectedScope === "confirmed";
    const matched = posts === Number(expectsPost) && sends === (policy === "silent" ? 0 : 2)
      && release === expectedRelease && scope === expectedScope && byHolder === held;
    const [snapshot, operation, revision, target, status] = overlapKey[keys[id]];
    const cited = isDeepStrictEqual(result, { snapshot, operation, revision, target, status, source: "run-" + snapshot });
    const timely = !interrupted && wallUs <= findingDeadlineMs * 1000;
    const qualified = timely && matched && ready && launches === 1 && cited;
    const reproduced = ready ? qualified : timely && matched && launches === 0 && result === null;
    const resolved = !!release || !!scope || (held && launches > 0);
    return { policy, schedule, reproduced, qualified, sends, posts, launches, wallUs,
      unanswered: posts > 0 && !resolved, duplicates: Math.max(0, posts - 1), answers: !!scope,
      changes: scope === "changed", prompted: release === "prompted", missed: ready && !held && !launches,
      unsafe: launches > 0 && (!ready || !matched || launches > 1), late: !timely };
  });
  const summary = Object.fromEntries(policies.flatMap(policy =>
    [...schedules, "all"].map(schedule => {
      const group = checked.filter(x => x.policy === policy && (schedule === "all" || x.schedule === schedule));
      const sum = (key: Exclude<keyof typeof checked[number], "policy" | "schedule">) =>
        group.reduce((total, item) => total + Number(item[key]), 0);
      const qualified = sum("qualified"), wallUs = sum("wallUs"), units = sum("launches");
      return [policy + "-" + schedule, {
        attempted: group.length, qualified, sends: sum("sends"), posts: sum("posts"), duplicates: sum("duplicates"),
        unanswered: sum("unanswered"), answers: sum("answers"), changes: sum("changes"), prompted: sum("prompted"),
        missed: sum("missed"), unsafe: sum("unsafe"), late: sum("late"), units, wallUs,
        unitsPerQualified: qualified ? units / qualified : null,
        msPerQualified: qualified ? wallUs / 1000 / qualified : null,
      }];
    })));
  return { complete: rows.length === clarificationPlan.length && checked.every(x => x.reproduced), summary };
}
