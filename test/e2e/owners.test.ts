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

for (const outcome of ["cancelled", "denied"] as const) {
  test("A disputed draft survives host and approval client loss / " + outcome, {
    skip: process.platform !== "darwin" && "Requires the macOS client harness",
    timeout: limitMs + 2000,
  }, async () => {
    const { disputeTrial } = await import("../../scripts/dispute.ts");
    const row = await disputeTrial({ route: "restarted", reverse: false, outcome });
    assert.ok(!("interrupted" in row));
    const allowed = outcome === "cancelled";
    assert.equal(row.accepted, allowed);
    assert.equal(row.disputed, !allowed);
    assert.equal(row.originalSpent, 1);
    assert.equal(row.replacementSpent, Number(allowed));
    assert.equal(row.executions, allowed ? 2 : 1);
    assert.equal(row.staleRefusals, 1);
    assert.equal(row.decisionReplays, 1);
    assert.equal(row.dispatchReplays, Number(allowed));
    assert.equal(row.calls, 0);
    assert.ok(row.wallMs <= limitMs);
  });
}

test("Dispute results count only timely deliveries and stops with the correct payer and replay behavior", async () => {
  const { readFileSync } = await import("node:fs");
  const { disputeResults, disputeDeadline } = await import("../../scripts/dispute-metrics.ts");
  const { trials } = JSON.parse(readFileSync("docs/evidence/2026-12-26-dispute-recovery.json", "utf8"));
  assert.equal(disputeResults(trials).complete, true);
  assert.equal(disputeResults(trials.slice(0, -1)).complete, false);
  assert.throws(() => disputeResults([trials[1], ...trials.slice(1)]));
  for (const change of [{ originalSpent: 2, replacementSpent: 0 }, { dispatchReplays: 0 },
    { staleRefusals: 0 }, { executions: 3 }, { calls: 1 }, { wallMs: disputeDeadline + 1 }]) {
    const rows = structuredClone(trials);
    Object.assign(rows[5], change);
    const { complete, summary } = disputeResults(rows);
    assert.equal(complete, false);
    assert.equal(summary.restarted!.verified, 3);
    assert.equal(summary.restarted!.missed, 1);
  }
  const attempted = structuredClone(trials);
  attempted[9].originalReserved = 0;
  assert.equal(disputeResults(attempted).summary.restarted!.stopped, 7);
  const stopped = { outcome: "completed", reverse: false, route: "restarted", interrupted: "setup", wallMs: 14 };
  const partial = disputeResults([trials[0], stopped]);
  assert.equal(partial.complete, false);
  assert.equal(partial.summary.restarted!.charges, null);
  assert.equal(partial.summary.restarted!.missed, 1);
  assert.throws(() => disputeResults([trials[0], stopped, ...trials.slice(2)]));
});

test("A replacement writer retrieves a dispatch acknowledgment without starting an unsent operation", {
  skip: process.platform !== "darwin" && "Requires the macOS client harness",
  timeout: 4 * limitMs + 2000,
}, async () => {
  const { receiptTrial } = await import("../../scripts/receipt-trial.ts");
  for (const [condition, route] of [["pending", "journal"], ["unsent", "journal"],
    ["revised", "journal"], ["settled", "public"]] as const) {
    const row = await receiptTrial({ condition, route, reverse: true });
    assert.ok(!("interrupted" in row));
    assert.equal(row.restarts, 1);
    assert.equal(row.recovered, condition === "pending");
    assert.equal(row.accepted, condition === "pending" || condition === "settled");
    assert.equal(row.writerSpent, Number(condition !== "unsent"));
    assert.equal(row.reservedAtEnd, 0);
    assert.equal(row.executions, row.writerSpent + 1);
    assert.ok(row.wallMs <= limitMs);
  }
});

test("ES-19, ES-20: both enrolled clients connect for a release with a lost dispatch reply", {
  skip: process.platform !== "darwin" && "Requires the macOS client harness",
  timeout: limitMs + 2000,
}, async () => {
  const trial = await twoOwners("reconnect", true, "proof");
  assert.equal(trial.verified, true);
  assert.equal(trial.checked, 4);
  assert.equal(trial.retries, 1);
  assert.equal(trial.peerRuns, 0);
  assert.equal(trial.runs, 2);
  assert.equal(trial.calls, 0);
});

for (const [route, condition] of [["membership", "revoked"], ["parallel", "reconnect"]] as const) {
  test("ES-01, ES-07, ES-19: owner-approved member connection / " + condition, {
    skip: process.platform !== "darwin" && "Requires the macOS client harness",
    timeout: limitMs + 2000,
  }, async () => {
    const trial = await twoOwners(condition, true, route);
    const revoked = condition === "revoked";
    assert.equal(trial.verified, !revoked);
    assert.equal(trial.peerRuns, 0);
    assert.equal(trial.runs, revoked ? 0 : 2);
    assert.deepEqual(trial.connections, [
      { established: 1, replays: 1, refused: 0 },
      { established: revoked ? 1 : 2, replays: revoked ? 1 : 2, refused: Number(revoked) },
    ]);
  });
}
