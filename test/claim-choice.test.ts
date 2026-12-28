import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { claimChoice } from "../src/claim-choice.ts";
import { runtimeResults, type RuntimeRow } from "../scripts/runtime-metrics.ts";
import { twoOwners } from "../scripts/two-owners.ts";

const command = { type: "claim", generation: 0, scope: "clean" } as const;
test("ES-04, ES-19: a candidate accepts one bounded answer only on its own turn", async () => {
  const first = claimChoice(command, 1000);
  const second = claimChoice(command, 1000);
  assert.deepEqual(Object.keys(first.input).sort(), ["generation", "scope", "turn", "type"]);
  const reply = { turn: first.input.turn, choice: "offer" };
  assert.equal(second.settle(reply), undefined);
  assert.equal(second.settle({ ...reply, turn: second.input.turn }), undefined);
  assert.equal(first.settle(reply), "offer");
  assert.equal(first.settle(reply), undefined);
  for (const change of [{ tool: "dispatch" }, { scope: "draft" }, { member: "peer" }, { choice: "approve" }]) {
    const turn = claimChoice(command, 1000);
    assert.equal(turn.settle({ ...reply, turn: turn.input.turn, ...change }), undefined);
  }
  const expired = claimChoice(command, 1);
  await wait(5);
  assert.equal(expired.settle({ ...reply, turn: expired.input.turn }), undefined);
});

test("ES-01, ES-06: two signed members can decline the draft in either order", { skip: process.platform !== "darwin" }, async () => {
  for (const reverse of [false, true]) {
    const first = reverse ? "Jules" : "Mira";
    const row = await twoOwners("control", reverse, "membership", async (name, question) =>
      ({ turn: question.turn, choice: name === first && question.scope === "draft" ? "wait" : "offer" }));
    assert.notEqual(row.draftHolder, first);
    assert.ok(row.verified);
    assert.equal(row.peerRuns, 2);
  }
});

test("ES-19: a crossed or expanded reply cannot reach the member channel", { skip: process.platform !== "darwin" }, async () => {
  await assert.rejects(twoOwners("control", false, "membership", async (_, q) => ({
    turn: q.turn, choice: "offer", extra: "authority",
  })), /Rejected runtime reply/);
});

test("ES-09: a runtime result needs an exact delivery, both tools, both sessions and the right payer", () => {
  const data = JSON.parse(readFileSync("docs/evidence/2026-12-28-runtimes.json", "utf8"));
  const rows: RuntimeRow[] = data.trials;
  assert.deepEqual(runtimeResults(rows), { complete: true, summary: data.summary });
  assert.equal(data.summary.cli.verified, 4);
  assert.equal(data.summary.cli.blocked, 2);
  assert.equal(data.summary.cli.requests, 22);
  for (const mutate of [
    (row: RuntimeRow) => row.outcome!.peerRuns++,
    (row: RuntimeRow) => row.outcome!.connections![0]!.replays--,
    (row: RuntimeRow) => row.outcome!.executions++,
    (row: RuntimeRow) => row.outcome!.verified = false,
    (row: RuntimeRow) => row.requests--,
    (row: RuntimeRow) => row.hermes++,
    (row: RuntimeRow) => row.wallMs = 30_001,
    (row: RuntimeRow) => row.outcome = null,
  ]) {
    const copy = structuredClone(rows);
    mutate(copy.find(r => r.route === "cli" && r.scenario === "pass")!);
    const scores = runtimeResults(copy);
    assert.equal(scores.complete, false);
    assert.equal(scores.summary.cli!.verified, 3);
  }
  assert.equal(runtimeResults(rows.slice(0, -1)).complete, false);
  assert.throws(() => runtimeResults(rows.toReversed()));
});

test("ES-02, ES-04: a signed client cannot reuse its draft offer to volunteer for a check",
  { skip: process.platform !== "darwin" }, async () => {
    const earlier = new Map<string, string>();
    let stale = 0;
    await assert.rejects(twoOwners("control", false, "membership", async (name, q) => {
      const previous = earlier.get(name);
      if (previous) {
        assert.equal(q.scope, "clean");
        stale++;
      }
      earlier.set(name, q.turn);
      return { turn: previous ?? q.turn, choice: "offer" };
    }), /Rejected runtime reply/);
    assert.equal(stale, 1);
    assert.equal(earlier.size, 2);
  });
