import assert from "node:assert/strict";
import { checkBrowser } from "./desk-browser.ts";
import { twoOwners } from "./two-owners.ts";

// Test both signed approval paths on the same browser fixture as the
// desk. The volunteer answers and requester here are deliberately scripted.
for (const reverse of [false, true]) {
  for (const condition of ["control", "reconnect", "denied", "expired", "revoked"] as const) {
    const start = performance.now();
    const checks: string[] = [];
    const positive = condition === "control" || condition === "reconnect";
    try {
      const result = await twoOwners(condition, reverse, "membership",
        async (_, question) => ({ turn: question.turn, choice: "offer" }),
        async (check, signal) => {
          checks.push(check);
          return checkBrowser(check, signal);
        });
      assert.equal(result.verified, positive);
      assert.equal(result.blocked, !positive);
      assert.equal(result.calls, 0);
      assert.equal(result.deniedReads, 4);
      assert.equal(result.runs, positive ? 2 : 0);
      assert.equal(result.retries, Number(condition === "reconnect"));
      assert.deepEqual(checks, positive ? ["clean", "workaround"] : []);
      console.log(JSON.stringify({ condition, reverse, checks, verified: result.verified, blocked: result.blocked,
        retries: result.retries, wallMs: result.wallMs }));
    } catch {
      process.exitCode = 1;
      console.log(JSON.stringify({ condition, reverse, checks, failed: true, wallMs: Math.ceil(performance.now() - start) }));
    }
  }
}
