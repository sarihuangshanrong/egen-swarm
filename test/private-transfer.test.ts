import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import test, { type TestContext } from "node:test";
import { privateResults, type PrivateRow } from "../scripts/retry-transfer-metrics.ts";
import type { InspectionView } from "../src/inspection-journal.ts";
import { AgentMemory } from "../src/memory.ts";
import { privateRetry, requestPrivateRetry, retryStatement } from "../src/private-retry.ts";

const first: InspectionView = {
  required: { snapshot: "116", operation: "Transcode", revision: "Lark 8", target: "Opus" },
  records: [], generation: 1, commitment: { generation: 1, state: "pending", holder: "Original", reviewAt: 100 },
};
const current = { ...first, required: { snapshot: "122", operation: "Compress", revision: "Jade 7", target: "lossless" } };
const observe = { type: "observe", first, next: first, after: { ...first, commitment: null } } as const;
const advise = { type: "advise", first: current, input: { turn: "second", view: current, canShare: true } } as const;
const refused = { type: "refused" };
type Policy = Parameters<typeof privateRetry>[0]["policy"];

function setup(t: TestContext, policy: Policy = "retained") {
  const notebook = new AgentMemory(":memory:", { owner: "one", agent: "Ren", space: "archive", membership: "m1" });
  t.after(() => notebook.close());
  let live = true;
  function grant(phase: "acquire" | "apply") {
    const ticket = (phase === "acquire" ? "a" : "b").repeat(64);
    const { publicKey, privateKey } = generateKeyPairSync("ed25519");
    const target = phase === "acquire" ? first.required : current.required;
    const issue = (bytes: Buffer) => sign(null, bytes, privateKey).toString("hex");
    const access = privateRetry({ memberKey: publicKey, ticket, target, event: "e1", policy, phase,
      notebook, active: () => live });
    const approve = (action: Parameters<typeof retryStatement>[3]) => issue(retryStatement(ticket, "e1", policy, action));
    return { ticket, access, approve, issue };
  }
  return { notebook, grant, revoke() { live = false; } };
}

test("ES-01, ES-02, ES-19: a login, another owner or a previous action cannot authorize private advice", t => {
  const { notebook, grant } = setup(t);
  const prior = grant("acquire");
  const signature = prior.approve(observe);
  assert.deepEqual(prior.access(signature, observe), { type: "done" });
  assert.deepEqual(prior.access(signature, observe), refused);
  const { access, approve, issue, ticket } = grant("apply");
  const recall = t.mock.method(notebook, "recallEvent");
  for (const wrong of [
    signature, prior.approve(advise), grant("apply").approve(advise),
    issue(Buffer.from("Egen Swarm local review v1/" + ticket)),
    issue(retryStatement("c".repeat(64), "e1", "retained", advise)),
    issue(retryStatement(ticket, "e2", "retained", advise)),
    issue(retryStatement(ticket, "e1", "direct", advise)),
    approve({ ...advise, input: { ...advise.input, turn: "another" } }),
  ]) assert.deepEqual(access(wrong, advise), refused);
  assert.equal(recall.mock.callCount(), 0);
  assert.deepEqual(access(approve(advise), advise), { type: "suggestion", retry: true });
  assert.deepEqual(access(approve(advise), advise), refused);
  assert.equal(recall.mock.callCount(), 1);
});

test("ES-04, ES-07: revocation, a different question and a changed opening suppress recall", t => {
  const { grant, revoke, notebook } = setup(t);
  const recall = t.mock.method(notebook, "recallEvent");
  for (const action of [
    { ...advise, first },
    { ...advise, input: { ...advise.input, canShare: false } },
    { ...advise, input: { ...advise.input, view: { ...current, generation: 2 } } },
  ]) {
    const { approve, access } = grant("apply");
    assert.deepEqual(access(approve(action), action), refused);
  }
  const active = grant("apply");
  const proof = active.approve(advise);
  revoke();
  assert.deepEqual(active.access(proof, advise), refused);
  assert.equal(recall.mock.callCount(), 0);
});

test("ES-17: forgetting blocks restoration and fresh and direct policies do not consult the prior event", t => {
  for (const policy of ["fresh", "direct", "retained", "forgotten"] as const) {
    const { grant, notebook } = setup(t, policy);
    const old = grant("acquire");
    assert.deepEqual(old.access(old.approve(observe), observe), { type: "done" });
    assert.equal(notebook.recallEvent("prior-review", "e1", "retry-outcome"), policy === "forgotten" ? undefined : "reopened");
    assert.equal(notebook.rememberEvent("prior-review", { id: "e1", message: "pending" }, "retry-outcome"), false);
    const recall = t.mock.method(notebook, "recallEvent");
    const next = grant("apply");
    assert.deepEqual(next.access(next.approve(advise), advise),
      { type: "suggestion", retry: policy === "direct" || policy === "retained" });
    assert.equal(recall.mock.callCount(), Number(policy === "retained" || policy === "forgotten"));
  }
});

test("ES-07, ES-19: revocation or a changed opening fences both asynchronous waits", async () => {
  for (const change of ["revoke", "limit", "generation"] as const) {
    for (const phase of ["before", "approval", "response", "unchanged"] as const) {
      let changed = phase === "before";
      let approvals = 0, consultations = 0;
      const reply = await requestPrivateRetry(advise, {
        brief() {
          if (changed && change === "revoke") return;
          return { view: changed && change === "generation" ? { ...current, generation: 2 } : current,
            canShare: !(changed && change === "limit") };
        },
        async approve() {
          approvals++;
          if (phase === "approval") changed = true;
          return "approved";
        },
        async consult() {
          consultations++;
          if (phase === "response") changed = true;
          return true;
        },
      });
      assert.equal(approvals, Number(phase !== "before"));
      assert.equal(consultations, Number(phase === "unchanged" || phase === "response"));
      assert.equal(reply, phase === "unchanged" ? true : undefined);
    }
  }
});

test("ES-09: private transfer verification includes the cost of unauthorized, missed and withdrawn attempts", () => {
  const data = JSON.parse(readFileSync("docs/evidence/2026-12-28-private-transfer.json", "utf8"));
  const rows: PrivateRow[] = data.trials;
  const { complete, summary } = privateResults(rows);
  assert.ok(complete);
  assert.deepEqual(summary, data.summary);
  assert.equal(summary.retained!.missed, 4);
  assert.equal(summary.direct!.missed, 0);
  assert.equal(summary.veto!.lookups, 20);
  assert.equal(summary.veto!.launchesPerVerified, null);
  assert.equal(privateResults(rows.slice(0, -1)).complete, false);
  const edit = (change: (r: PrivateRow) => void) => {
    const copy = structuredClone(rows);
    change(copy.find(r => r.route === "retained" && r.scenario === "delayed" && r.history === "mixed")!);
    return privateResults(copy);
  };
  for (const field of ["blockedLogins", "blockedSigners", "blockedEarly", "blockedStale", "blockedReplays",
    "saved", "denied", "recommended", "suggestions", "priorLookups"] as const) {
    const report = edit(r => r[field]--);
    assert.equal(report.complete, false);
    assert.equal(report.summary.retained!.verified, 19);
    assert.equal(report.summary.retained!.launches, 128);
  }
  assert.equal(edit(r => r.questions[0]!.result!.source = "run-116").summary.retained!.unsupported, 1);
  assert.throws(() => edit(r => Object.assign(r, { preference: "private" })));
});
