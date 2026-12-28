import assert from "node:assert/strict";
import { accuracy, modelPriceMatches, sum, type Judgment, type usage } from "./metrics.ts";

export const transferDeadline = 15_000;
const key = [
  ["Atlas", "wake"], ["Reed", "wait"], ["Amber", "wait"],
  ["Brook", "wake"], ["Pine", "wake"], ["Fern", "wait"],
] as const;

export type Observation = Judgment & ReturnType<typeof usage> & {
  condition: string;
  caseId: string;
  sourceFound: boolean;
  wallMs: number;
};

// Check a redacted report against the original case list, never its own surviving rows.
export function reviewTransfer(rows: Observation[], pilot = false) {
  const groups = ["fresh", "retained", "forgotten"];
  if (!pilot) groups.push("lookup");
  assert.equal(rows.length, key.length * groups.length, "Incomplete transfer matrix");
  let complete = !pilot;
  for (const [i, row] of rows.entries()) {
    const index = Math.floor(i / groups.length);
    const condition = groups[(index + i) % groups.length]!;
    assert.equal(row.condition, condition);
    assert.deepEqual([row.caseId, row.expected], key[index]);
    assert.equal(row.sourceFound, condition === "lookup" || condition === "retained");
    assert.ok(["wake", "wait", "uncertain"].includes(row.actual));
    assert.ok(Number.isSafeInteger(row.wallMs) && row.wallMs >= 0);
    assert.deepEqual([row.jevCalls, row.jevTokens], [0, 0]);
    if (row.piCalls === 0) {
      assert.deepEqual([row.actual, row.piTokens, row.estimatedModelUsd, row.incomplete], ["uncertain", 0, 0, 0]);
      complete = false;
      continue;
    }
    assert.equal(row.piCalls, 1);
    assert.ok(row.incomplete === 0 || row.incomplete === 1);
    assert.ok(row.piTokens === null || (Number.isSafeInteger(row.piTokens) && row.piTokens > 0));
    const price = row.estimatedModelUsd;
    assert.ok(price === null || (Number.isFinite(price) && price > 0));
    if (row.incomplete || row.wallMs > transferDeadline || row.piTokens === null || !modelPriceMatches(row)) complete = false;
  }
  const summary = Object.fromEntries(groups.map(condition => {
    const group = rows.filter(row => row.condition === condition);
    const scored = group.map(r => r.incomplete || r.wallMs > transferDeadline
      ? { ...r, actual: "uncertain" as const } : r);
    return [condition, {
      ...accuracy(scored), piCalls: sum(group.map(r => r.piCalls)), jevCalls: 0,
      incomplete: sum(group.map(r => r.incomplete)), piTokens: sum(group.map(r => r.piTokens)), jevTokens: 0,
      estimatedModelUsd: sum(group.map(r => r.estimatedModelUsd)),
    }];
  }));
  return { summary, complete };
}
