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
  outputLimitReached?: true;
  wallMs: number;
};

// Check a redacted report against the original case list, never its own surviving rows.
export function reviewTransfer(rows: Observation[], format: "full" | "pilot" | "interrupted" = "full") {
  const groups = ["fresh", "retained", "forgotten"];
  if (format !== "pilot") groups.push("lookup");
  const required = key.length * groups.length;
  if (format === "interrupted") {
    assert.ok(rows.length > 0 && rows.length <= required, "Invalid transfer prefix");
    assert.ok(rows.slice(0, -1).every(row => row.piCalls === 1 && row.incomplete === 0));
    const last = rows.at(-1)!;
    assert.equal(last.actual, "uncertain");
    assert.ok(last.incomplete === 1 || last.piCalls === 0, "Missing terminal failure");
  } else {
    assert.equal(rows.length, required, "Incomplete transfer matrix");
  }
  let complete = format === "full";
  for (const [i, row] of rows.entries()) {
    const index = Math.floor(i / groups.length);
    const condition = groups[(index + i) % groups.length]!;
    assert.equal(row.condition, condition);
    assert.deepEqual([row.caseId, row.expected], key[index]);
    assert.equal(row.sourceFound, condition === "lookup" || condition === "retained");
    assert.ok(["wake", "wait", "uncertain"].includes(row.actual));
    assert.ok(Number.isSafeInteger(row.wallMs) && row.wallMs >= 0);
    assert.deepEqual([row.jevCalls, row.jevTokens], [0, 0]);
    if (row.outputLimitReached !== undefined) {
      assert.equal(row.outputLimitReached, true);
      assert.deepEqual([row.piCalls, row.incomplete, row.actual], [1, 1, "uncertain"]);
    }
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
