import assert from "node:assert/strict";
import type { Decision } from "../src/inner-world.ts";

export const observerDeadline = 30_000;
export const events = ["open", "competing", "held", "reopened", "held-again", "revoked"] as const;
const expected = ["wake", "discard", "wait", "wake", "wait", "discard"] as const;
export const observerPlan = [
  { pair: 1, mode: "fresh" }, { pair: 1, mode: "reuse" },
  { pair: 2, mode: "reuse" }, { pair: 2, mode: "fresh" },
] as const;

export interface Sequence {
  pair: number;
  mode: "fresh" | "reuse";
  processes: number;
  elapsedMs: number;
  closedOnRevoke: boolean;
  interrupted: boolean;
  turns: { event: typeof events[number]; actual: Decision | "discard"; wallMs: number }[];
}

const mean = (total: number, n: number) => n ? Number((total / n).toFixed(3)) : null;
const duration = (ms: number) => Number.isFinite(ms) && ms >= 0;

export function observerResults(rows: Sequence[]) {
  assert.ok(rows.length && rows.length <= observerPlan.length);
  rows.forEach(({ pair, mode, elapsedMs, processes, turns, interrupted, closedOnRevoke }, i) => {
    assert.deepEqual({ pair, mode }, observerPlan[i]);
    assert.ok(duration(elapsedMs) && Number.isSafeInteger(processes) && processes >= 0);
    assert.ok(typeof interrupted === "boolean" && typeof closedOnRevoke === "boolean");
    assert.ok(turns.length <= events.length && (!interrupted || i === rows.length - 1));
    assert.ok(turns.reduce((n, t) => n + t.wallMs, 0) <= elapsedMs + 0.01);
    turns.forEach(({ event, actual, wallMs }, j) => {
      assert.equal(event, events[j]);
      assert.ok(duration(wallMs) && ["wake", "wait", "uncertain", "discard"].includes(actual));
    });
  });
  function summarize(mode: Sequence["mode"]) {
    const sequences = rows.filter(row => row.mode === mode);
    let usable = 0, discarded = 0, missed = 0, falseWakes = 0, firstMs = 0, laterMs = 0, later = 0, first = 0;
    for (const row of sequences) row.turns.forEach(({ actual, wallMs }, i) => {
      const correct = actual === expected[i] && wallMs <= observerDeadline;
      if (expected[i] === "wake" && !correct) missed++;
      if (expected[i] !== "wake" && actual === "wake") falseWakes++;
      if (!correct) return;
      if (actual === "discard") { discarded++; return; }
      usable++;
      if (i === 0) { firstMs += wallMs; first++; }
      else { laterMs += wallMs; later++; }
    });
    const processes = sequences.reduce((n, s) => n + s.processes, 0);
    const totalMs = Number(sequences.reduce((n, s) => n + s.elapsedMs, 0).toFixed(3));
    const complete = sequences.length === 2 && usable === 8 && discarded === 4 &&
      sequences.every(s => !s.interrupted && s.closedOnRevoke && s.processes === (mode === "fresh" ? 6 : 1));
    return { complete, processes, usable, discarded, missed, falseWakes, totalMs,
      firstMeanMs: mean(firstMs, first), laterMeanMs: mean(laterMs, later),
      msPerUsable: complete ? mean(totalMs, usable) : null };
  }
  const fresh = summarize("fresh"), reuse = summarize("reuse");
  return { complete: fresh.complete && reuse.complete, fresh, reuse };
}
