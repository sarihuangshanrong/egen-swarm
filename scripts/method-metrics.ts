import assert from "node:assert/strict";

export const methodDeadline = 5_000;
export const methods = ["comma", "semicolon", "tab"] as const;
export type Method = typeof methods[number];
export const policies = ["fresh", "retained", "forgotten", "lookup", "pinned"] as const;
export type Policy = typeof policies[number];

// Independent scoring key. A single ID proves coverage. A pair cites the complete gap.
const key = [
  ["A1", "comma", "comma", "r1"], ["A2", "comma", "comma", "r1,r2"],
  ["A3", "comma", "semicolon", "r1,r2"], ["A4", "comma", "tab", "r2"],
  ["B1", "semicolon", "semicolon", "r1,r2"], ["B2", "semicolon", "semicolon", "r2"],
  ["B3", "semicolon", "tab", "r1,r2"], ["B4", "semicolon", "comma", "r1"],
  ["C1", "tab", "tab", "r2"], ["C2", "tab", "tab", "r1,r2"],
  ["C3", "tab", "comma", "r1,r2"], ["C4", "tab", "semicolon", "r1"],
] as const;

export const methodPlan = [false, true].flatMap(reverse => key.flatMap(([caseId], i) =>
  policies.map((_, j) => ({ caseId, reverse, policy: policies[(i + j + Number(reverse)) % policies.length]! }))));
export type MethodCase = typeof methodPlan[number];
export type MethodRow = MethodCase & {
  prior: Method[];
  current: Method[];
  lookups: number;
  decision: "wake" | "wait" | "uncertain";
  cited: string | null;
  wallUs: number;
  failed: boolean;
};

export function methodResults(rows: MethodRow[]) {
  assert.equal(rows.length, methodPlan.length);
  const assessed = rows.map((row, i) => {
    const { caseId, policy, reverse, prior, current, lookups, decision, cited, wallUs, failed } = row;
    assert.deepEqual({ caseId, policy, reverse }, methodPlan[i]);
    const [, previous, next, evidence] = key.find(k => k[0] === caseId)!;
    const expected = evidence.includes(",") ? "wake" : "wait";
    assert.equal(typeof failed, "boolean");
    assert.ok(Number.isSafeInteger(wallUs) && wallUs >= 0);
    assert.ok(lookups === 0 || lookups === 1);
    assert.ok(["wake", "wait", "uncertain"].includes(decision));
    assert.ok([null, "r1", "r2", "r1,r2"].includes(cited));
    const order = reverse ? methods.toReversed() : [...methods];
    const preferred = policy === "lookup" ? next
      : policy === "retained" || policy === "pinned" ? previous : undefined;
    const choices = !preferred ? order : policy === "pinned" ? [preferred]
      : [preferred, ...order.filter(m => m !== preferred)];
    for (const [attempts, available] of [[prior, order], [current, choices]] as const) {
      assert.ok(Array.isArray(attempts) && attempts.length <= available.length);
      assert.deepEqual(attempts, available.slice(0, attempts.length));
    }
    if (!failed) {
      assert.equal(lookups, Number(policy === "lookup"));
      assert.equal(prior.at(-1), previous);
      assert.equal(current.length, choices.includes(next) ? choices.indexOf(next) + 1 : choices.length);
      if (!current.includes(next)) assert.deepEqual([decision, cited], ["uncertain", null]);
    }
    const onTime = !failed && wallUs <= methodDeadline * 1000;
    const verified = onTime && current.at(-1) === next && decision === expected && cited === evidence;
    return { ...row, verified, expected, changed: previous !== next };
  });
  return Object.fromEntries(policies.map(policy => {
    const group = assessed.filter(r => r.policy === policy);
    const verified = group.filter(r => r.verified).length;
    const prior = group.reduce((n, r) => n + r.prior.length, 0);
    const current = group.reduce((n, r) => n + r.current.length, 0);
    const wallUs = group.reduce((n, r) => n + r.wallUs, 0);
    return [policy, {
      cases: group.length, verified, failed: group.length - verified,
      firstChoice: group.filter(r => r.verified && r.current.length === 1).length,
      changedVerified: group.filter(r => r.changed && r.verified).length,
      missed: group.filter(r => r.expected === "wake" && !r.verified).length,
      falseWakes: group.filter(r => r.expected === "wait" && r.decision === "wake").length,
      uncertain: group.filter(r => r.decision === "uncertain").length,
      prior, current, lookups: group.reduce((n, r) => n + r.lookups, 0), wallUs,
      parsesPerVerified: verified ? (prior + current) / verified : null,
      msPerVerified: verified ? Number((wallUs / 1000 / verified).toFixed(3)) : null,
    }];
  }));
}

export function reproducedMethods(rows: MethodRow[], summary: ReturnType<typeof methodResults>) {
  const pinned = summary.pinned!;
  return rows.every(r => !r.failed && r.wallUs <= methodDeadline * 1000)
    && pinned.verified === 12 && pinned.changedVerified === 0 && pinned.uncertain === 12 && pinned.missed === 6
    && ["fresh", "retained", "forgotten", "lookup"].every(policy => summary[policy]!.verified === 24);
}
