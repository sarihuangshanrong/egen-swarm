import assert from "node:assert/strict";
import test from "node:test";
import { conditions, limitMs, ownerResults, owners, twoOwners } from "../../scripts/two-owners.ts";

for (const condition of conditions) for (const reverse of [false, true]) {
  test("Two private notebooks / " + condition + (reverse ? " reversed" : " forward"), {
    skip: process.platform !== "darwin" && "Requires the macOS client harness",
    timeout: limitMs + 2000,
  }, async () => {
    const trial = await twoOwners(condition, reverse);
    const blocked = condition === "expired" || condition === "revoked";
    const checks = blocked ? 0 : 2;
    assert.equal(trial.verified, !blocked);
    assert.equal(trial.blocked, blocked);
    assert.ok(trial.wallMs <= limitMs);
    assert.equal(trial.deniedReads, 4);
    assert.equal(trial.calls, 0);
    assert.equal(trial.retries, condition === "reconnect" ? 1 : 0);
    assert.deepEqual([trial.approvals, trial.dispatches, trial.executions, trial.runs],
      [checks, checks, checks, checks]);
  });
}

test("Incomplete, late or duplicate trials cannot certify a two-owner run", () => {
  const trials = conditions.flatMap(condition => [false, true].map(reverse => {
    const blocked = condition === "expired" || condition === "revoked";
    const runs = blocked ? 0 : 2;
    return { condition, reverse, verified: !blocked, blocked, approvals: runs, dispatches: runs,
      runs, executions: runs, calls: 0, deniedReads: 4, retries: Number(condition === "reconnect"), wallMs: 50 };
  }));
  assert.equal(ownerResults(trials).complete, true);
  assert.equal(ownerResults(trials.slice(0, 4)).complete, false);
  assert.throws(() => ownerResults([...trials.slice(0, 7), trials[0]!]));
  for (const edit of [{ runs: 3 }, { deniedReads: 3 }, { calls: 1 }, { wallMs: limitMs + 1 }, { verified: false }]) {
    assert.equal(ownerResults([{ ...trials[0]!, ...edit }, ...trials.slice(1)]).complete, false);
  }
  const failure = { condition: "control", reverse: false, interrupted: true, wallMs: 1 } as const;
  assert.equal(ownerResults([failure]).complete, false);
  assert.throws(() => ownerResults([failure, ...trials.slice(1)]));
});

test("Private approval clients preserve outcomes and charges in all ten matched pairs", {
  skip: process.platform !== "darwin" && "Requires the macOS client harness",
  timeout: 20 * limitMs + 2000,
}, async () => {
  const report = await owners(true);
  assert.equal(report.complete, true);
  assert.equal(report.verified, 8);
  assert.equal(report.stopped, 12);
  assert.equal(report.trials.length, 20);
  for (let i = 0; i < report.trials.length; i += 2) {
    const pair = report.trials.slice(i, i + 2);
    const [host, client] = ["host", "client"].map(route => pair.find(row => row.route === route));
    assert.ok(host && client && !("interrupted" in client) && !("interrupted" in host));
    assert.equal(client.runs, host.runs);
    assert.equal(client.verified, host.verified);
    assert.equal(client.blocked, host.blocked);
    assert.equal(client.privateDecisions, client.blocked ? 1 : 2);
    assert.equal(client.peerRuns, 0);
    assert.equal(client.replayRefusals, client.privateDecisions);
  }
});

test("The paired report rejects an unexercised client, wrong payer or a missing replay", async () => {
  const { readFileSync } = await import("node:fs");
  const { trials } = JSON.parse(readFileSync("docs/evidence/2026-12-26-approvals.json", "utf8"));
  assert.equal(ownerResults(trials, true).complete, true);
  assert.equal(ownerResults(trials.slice(0, -1), true).complete, false);
  for (const change of [{ privateDecisions: 0 }, { replayRefusals: 0 }, { peerRuns: 1 }, { calls: 1 }]) {
    const rows = structuredClone(trials);
    Object.assign(rows[1], change);
    assert.equal(ownerResults(rows, true).complete, false);
  }
  assert.throws(() => ownerResults([trials[1], ...trials.slice(1)], true));
});
