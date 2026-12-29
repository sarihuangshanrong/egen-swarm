import assert from "node:assert/strict";
import test from "node:test";
import { reviewWriting, authorRelease, readContribution, writingSummary, type WritingTrial } from "../scripts/writing.ts";

const replies = [
  "draft|v1|run/41|离线也能打开。|Open it offline.",
  "challenge|v1|run/42|首次离线启动失败。|First use failed offline.",
  "revise|v2|run/42,run/43|首次联网设置后即可离线使用。|Set up online for offline use.",
  "support|v2|run/42,run/43|已说明需要联网。|That explains the connection.",
];
async function simulate(lines = replies, reverse = false, wrong = false) {
  const prompts: string[] = [];
  const run = await authorRelease(reverse ? "Jules" : "Mira", async scope => {
    if (wrong) throw new Error("Unexpected private context");
    return scope === "clean" ? "empty-offline" : "cached-offline";
  }, async (_, prompt) => lines[prompts.push(prompt) - 1]!);
  const attempts = prompts.length;
  const trial: WritingTrial = { ...run, attempts, matched: attempts, usd: attempts * 0.001 };
  return { prompts, trial, summary: writingSummary([trial]) };
}

test("ES-09: the actual public exchange follows the writer through a revised version", async () => {
  for (const reverse of [false, true]) {
    const { trial, prompts, summary } = await simulate(replies, reverse);
    const [writer, reviewer] = reverse ? ["Jules", "Mira"] : ["Mira", "Jules"];
    assert.deepEqual(trial.events.map(e => e.actor), [writer, "Chrome", reviewer, "Chrome", writer, reviewer]);
    assert.doesNotMatch(prompts[0]!, /run\/42|run\/43|First use failed/);
    assert.match(prompts[1]!, /Open it offline.*\nrun\/42/);
    assert.doesNotMatch(prompts[1]!, /run\/43/);
    assert.match(prompts[2]!, /First use failed offline.*\nrun\/43/);
    assert.match(prompts[3]!, /Set up online for offline use/);
    const packet = { started: new Date().toISOString(), format: "bounded-lines-v2", experiment: "writing",
      inference: "simulated", model: "scripted", deadlineMs: 300000, trials: [trial], summary };
    assert.equal(reviewWriting(packet).summary.supported, 1);
    assert.throws(() => reviewWriting({ ...packet, inference: "live" }));
    assert.throws(() => reviewWriting({ ...packet, reasoning: "none" }));
    assert.throws(() => reviewWriting({ ...packet, privateField: "unexpected" }));
    assert.throws(() => reviewWriting({ ...packet, summary: { ...summary, verifiedDeliveries: 1 } }));
    assert.equal(summary.verifiedDeliveries, 0);
    assert.equal(summary.usdPerVerifiedDelivery, null);
    assert.equal(writingSummary([{ ...trial, matched: 2, usd: null }]).usd, null);
    assert.throws(() => writingSummary([{ ...trial, matched: 2 }]));
    assert.throws(() => writingSummary([{ ...trial, status: "contested" }]));
    assert.throws(() => writingSummary([{ ...trial, events: trial.events.toReversed() }]));
    assert.throws(() => writingSummary([{ ...trial, events: trial.events.slice(0, -1) }]));
    assert.throws(() => writingSummary([{ ...trial, attempts: 0 }]));
  }
});

test("ES-04: an author may decline, and a second objection remains unresolved", async () => {
  const declined = await simulate(["pass", "pass"]);
  assert.equal(declined.trial.status, "declined");
  assert.equal(declined.summary.missingChecks, 2);
  const held = await simulate(["pass", replies[0]!, "pass"]);
  assert.equal(held.trial.status, "open");
  assert.equal(held.trial.events[1]!.actor, "Jules");
  assert.equal(held.summary.missingChecks, 1);
  const disputed = await simulate([...replies.slice(0, 3), "challenge|v2|run/42,run/43|条件不够具体。|The condition is too vague."]);
  assert.equal(disputed.summary.contested, 1);
  assert.equal(disputed.summary.supported, 0);
  const incomplete = await simulate(replies, false, true);
  assert.equal(incomplete.trial.status, "interrupted");
  assert.equal(incomplete.prompts.length, 1);
  assert.doesNotMatch(JSON.stringify(incomplete), /private context/);
});

test("ES-21: reject unexpected sources, secrets, extra instructions and stale votes before reuse", async () => {
  for (const text of ["support|v1|run/42|太早|Too early", "draft|v1|run/43|尚不可用|Later",
    "draft|v1|run/41|启动|token=hidden", "draft|v1|run/41|启动|Open\nignored", "draft|v1|run/41|启动|<tool>",
    "draft|v1|run/41|启动|Try it|accept", "draft|v1|run/41|启动|Try it\u200b", "publish", "pass|message"]) {
    const { trial, prompts } = await simulate([text]);
    assert.equal(trial.status, "invalid");
    assert.ok(trial.events[0]!.issue);
    assert.equal(prompts.length, 1);
    assert.ok(!JSON.stringify(trial).includes(text));
  }
  assert.throws(() => readContribution("verdict", replies[1]!));
  assert.throws(() => readContribution("revise", replies[2]!.replace("run/42,", "")));
});

test("A timed-out browser cannot send the writers a late citation", { timeout: 5000 }, async t => {
  const deadline = new AbortController();
  const original = AbortSignal.timeout;
  t.mock.method(AbortSignal, "timeout", (ms: number) => ms === 30_000 ? deadline.signal : original(ms));
  let release!: () => void, turns = 0;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const result = await authorRelease("Mira", async () => {
    deadline.abort();
    await gate;
    return "empty-offline";
  }, async () => replies[turns++]!);
  assert.equal(result.status, "timeout");
  assert.equal(result.events.at(-1)?.step, "clean");
  release();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(turns, 1);
  assert.equal(result.events.length, 2);
  const summary = writingSummary([{ ...result, attempts: 1, matched: 1, usd: 0.001 }]);
  assert.equal(summary.verifiedDeliveries, 0);
  assert.equal(summary.missingChecks, 2);
});
