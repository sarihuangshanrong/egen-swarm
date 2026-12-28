import assert from "node:assert/strict";
import test from "node:test";
import { progress } from "../scripts/progress.ts";

const row = (id: number, state: string) => `| ${id} · Step | ${state} | One claim | Run the race |`;
const review = (id: number) => `## Stage ${id} · Review
Question Can two commitments stand?
Observed [Race](test/) held one slot.
Gap No restart coverage yet.
Decision Exercise another process.
Retest Both orders passed.
Next Restart after the claim.`;
const reviews = [review(1), review(2)].join("\n");
const plan = (first: string, second: string) => [row(1, first), row(2, second)].join("\n");

test("A stage handoff keeps the next experiment visible and catches missing reflections", () => {
  assert.equal(progress(plan("Active", "Queued"), reviews).current?.number, 1);
  assert.equal(progress(plan("Verified", "Active"), reviews).current?.number, 2);
  assert.throws(() => progress(plan("Verified", "Queued"), reviews), /Activate/);
  assert.throws(() => progress(plan("Active", "Active"), reviews), /Activate/);
  for (const key of ["Question", "Observed", "Gap", "Decision", "Retest", "Next"]) {
    assert.throws(() => progress(plan("Verified", "Active"), reviews.replace(key, "Removed")));
  }
  assert.throws(() => progress(plan("Verified", "Active"), review(1)), /missing review/);
});

test("A blocker stays visible while independent work continues and cannot count as completion", () => {
  const result = progress(plan("Blocked", "Active"), reviews);
  assert.equal(result.current?.number, 2);
  assert.deepEqual(result.blocked.map(s => s.number), [1]);
  assert.equal(progress(plan("Blocked", "Verified"), reviews).blocked.length, 1);
  assert.equal(progress(plan("Verified", "Verified"), reviews).current, undefined);
});

test("A later finding supersedes an earlier gap in the active handoff", () => {
  const updated = reviews.replace("Next Restart after the claim.",
    "Gap Restart passed. Live pricing is still missing.\nNext Compare the same outcomes.");
  const current = progress(plan("Active", "Queued"), updated).current!;
  assert.equal(current.gap, "Restart passed. Live pricing is still missing.");
  assert.equal(current.next, "Compare the same outcomes.");
});
