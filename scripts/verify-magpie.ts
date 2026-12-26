import assert from "node:assert/strict";
import test from "node:test";
import { simulate } from "../src/simulation.ts";

test("Opt-in live Pi / Magpie / glm-5.3-flash intervention with synthetic evidence", async () => {
  const report = await simulate({ scenario: "single", mode: "magpie" });
  assert.equal(report.mode, "magpie");
  assert.equal(report.status, "accepted", "Expected an intervention. Check the Magpie route and model response.");
  assert.equal(report.accepted, 2);
  assert.equal(report.piCalls, 2);
  assert.equal(report.executions, 2);
  assert.equal(report.events.filter(e => e.type === "draft.challenged").length, 1);
  assert.deepEqual(report.events.at(-1)?.sources, ["run/42", "run/43"]);
});
