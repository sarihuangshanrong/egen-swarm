import assert from "node:assert/strict";
import type { Decision } from "../src/inner-world.ts";

export const handoffDeadline = 30_000;
const routes = ["fresh", "retained", "forgotten", "unchecked", "lookup", "rules"] as const;
export const handoffPlan = [
  ...routes.map(route => ({ ending: "release", route } as const)),
  ...routes.toReversed().map(route => ({ ending: "expiry", route } as const)),
];

export type Handoff = typeof handoffPlan[number] & {
  decisions: Decision[];
  requests: number;
  wallMs: number;
  executions: number;
  charges: number;
  challenges: number;
  supportedV2: boolean;
  failed: boolean;
};

export function handoffResults(rows: Handoff[]) {
  assert.equal(rows.length, handoffPlan.length);
  for (const [i, row] of rows.entries()) {
    const { ending, route, decisions, requests, wallMs, executions, charges, challenges, supportedV2, failed } = row;
    assert.deepEqual({ ending, route }, handoffPlan[i]);
    assert.ok(decisions.length <= 4 && decisions.every(d => ["wait", "wake", "uncertain"].includes(d)));
    assert.ok([requests, wallMs, executions, charges, challenges].every(x => Number.isSafeInteger(x) && x >= 0));
    assert.equal(typeof supportedV2, "boolean");
    assert.equal(typeof failed, "boolean");
    if (!failed) {
      assert.equal(decisions.length, 4);
      const expected = { fresh: 4, retained: 3, forgotten: 4, unchecked: 1, lookup: 1, rules: 0 };
      if (decisions[0] === "wait") assert.equal(requests, expected[route]);
    }
  }
  return Object.fromEntries(routes.map(route => {
    const group = rows.filter(r => r.route === route);
    const verified = group.filter(r => !r.failed && r.wallMs <= handoffDeadline && r.supportedV2
      && r.executions === 2 && r.charges === 2 && r.challenges === 1 && r.decisions[3] === "wake"
      && r.decisions.slice(0, 3).every(d => d === "wait")).length;
    const total = (field: "requests" | "wallMs" | "charges") => group.reduce((sum, r) => sum + r[field], 0);
    return [route, {
      cases: group.length, verified, failed: group.length - verified,
      missed: group.filter(r => r.decisions[3] !== "wake").length,
      falseWakes: group.flatMap(r => r.decisions.slice(0, 3)).filter(d => d === "wake").length,
      requests: total("requests"), charges: total("charges"), wallMs: total("wallMs"),
      requestsPerVerified: verified ? total("requests") / verified : null,
      msPerVerified: verified ? total("wallMs") / verified : null,
    }];
  }));
}
