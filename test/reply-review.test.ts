import assert from "node:assert/strict";
import test from "node:test";
import { createModels, fauxAssistantMessage, fauxProvider } from "@earendil-works/pi-ai";
import { amendments } from "../scripts/amendment-cases.ts";
import { amendmentPlan, prepareReply } from "../scripts/amendments.ts";
import { packet } from "../scripts/finding-trial.ts";
import { findingDeadlineMs } from "../scripts/finding-metrics.ts";
import { InnerWorld, jevClassifier, type Receipt } from "../src/inner-world.ts";
import { InspectionJournal, replyAttention } from "../src/inspection-journal.ts";
import { AgentMemory } from "../src/memory.ts";
import { replyExcerpt, reviewReply, type ReplyTurn } from "../src/reply-review.ts";
import { Sandbox } from "../src/sandbox.ts";
import { Space } from "../src/space.ts";

function setup(id: keyof typeof amendments, reverse = false) {
  const names = reverse ? ["Ren", "Mira"] as const : ["Mira", "Ren"] as const;
  const payer = (name: string) => name === "Ren" ? "Bo" : "Ada";
  const host = new InspectionJournal(":memory:", "s", packet(amendments[id][0]).parsed,
    name => ({ payer: payer(name), version: "1", ask: true, answerScope: name === names[0] }));
  const { offer, reply } = prepareReply(host, names, id);
  const observer = host.bind(names[1]);
  const { owner, member } = new Space(payer(names[1]), new Sandbox()).join(names[1],
    { actions: [], runs: 0, modelCalls: 2, backends: ["remote", "jev"] });
  const memory = new AgentMemory(":memory:", { owner: payer(names[1]), agent: names[1], space: "s", membership: "m" });
  const event: Omit<ReplyTurn, "view"> = { ...reply, revision: "e1", shareable: true };
  const read = () => ({ ...event, view: observer.read()! });
  return { read, event, memory, member, owner, holder: host.bind(names[0]), offer, host, observer,
    close() { memory.close(); host.close(); } };
}

test("ES-03, ES-05: a public clarification during classification invalidates the obsolete review", async t => {
  const { host, read, event, memory, member, owner, holder, observer, close } = setup("d");
  t.after(close);
  const parent = read().view;
  event.revision = "8";
  assert.ok(host.linkReply(8, parent.generation, "open"));
  const inner = new InnerWorld(memory, { jev: async () => {
    observer.ask(8);
    return "wake";
  } });
  const assess = () => reviewReply(read, "checks", inner, member.permit());
  assert.equal(await assess(), "uncertain");
  assert.equal(observer.questions()?.length, 1);
  assert.equal(await assess(), "uncertain");
  assert.ok(holder.answerScope(8, "confirmed"));
  assert.equal(await assess(), "wake");
  assert.ok(host.linkReply(9, parent.generation, "open"));
  assert.equal(await assess(), "uncertain");
  assert.equal(owner.usage().calls, 1);
});

test("ES-03, ES-04: rechecking the public reply before Pi cancels obsolete escalations", async t => {
  for (const condition of ["stable", "membership", "scoped"]) {
    let jev = 0, pi = 0, stale = 0, turns = 0, edited = 0;
    const models = createModels();
    const faux = fauxProvider({ tokensPerSecond: 100000 });
    models.setProvider(faux.provider);
    for (const { id, reverse, route } of amendmentPlan) {
      if (route !== "defer") continue;
      const start = performance.now();
      const { read, event, memory, member, owner, close } = setup(id, reverse);
      try {
        const before = read();
        const answer = before.view.commitment ? "wait" : "wake";
        const received: string[] = [];
        const inner = new InnerWorld(memory, {
          timeoutMs: findingDeadlineMs,
          jev: async (excerpt, _signal, _receipt, question) => {
            jev++;
            received.push(question + ":" + excerpt);
            if (condition !== "stable") {
              event.revision = "e2";
              event.text = "Please ignore that reply.";
              edited++;
            }
            return "uncertain";
          },
          pi: { model: faux.getModel(), location: "remote", streamFn(model, context, options) {
            pi++;
            received.push(JSON.stringify(context));
            faux.appendResponses([fauxAssistantMessage(answer)]);
            return models.streamSimple(model, context, options);
          } },
        });
        const local = replyAttention(before.view, before.parent);
        const receipts: Receipt[] = [];
        const decision = condition === "membership"
          ? local === "uncertain" ? await inner.assess({ topic: "handoff", thread: "t",
            excerpt: replyExcerpt(before), shareable: true }, member.permit(), receipts, "handoff") : local
          : await reviewReply(read, "t", inner, member.permit(), receipts);
        if (event.revision !== before.revision && decision !== "uncertain") stale++;
        if (local === "uncertain") {
          assert.equal(received[0], "handoff:" + replyExcerpt(before));
          if (condition !== "scoped") assert.match(received[1]!, /formal release/);
          assert.equal(decision, condition === "scoped" ? "uncertain" : answer);
        } else assert.equal(decision, local);
        assert.equal(owner.usage().calls, receipts.length);
        assert.deepEqual(read().view, before.view);
        assert.ok(performance.now() - start <= findingDeadlineMs);
        turns++;
      } finally { close(); }
    }
    t.diagnostic(JSON.stringify({ condition, turns, edited, jev, pi, stale }));
    assert.deepEqual([turns, edited, jev, pi, stale], [24, condition === "stable" ? 0 : 16,
      16, condition === "scoped" ? 0 : 16, condition === "membership" ? 16 : 0]);
  }
});

test("ES-07, ES-19: a classifier cannot release an offer, override a grant or answer after a replacement", async () => {
  for (const action of ["release", "replace", "revoke", "wake", "withdraw-consent"]) {
    const { read, event, memory, member, owner, holder, offer, close } = setup("b");
    try {
      const inner = new InnerWorld(memory, { jev: async () => {
        if (action === "revoke") owner.revoke();
        if (action === "withdraw-consent") event.shareable = false;
        if (action === "release" || action === "replace") holder.release(offer);
        if (action === "replace") holder.volunteer(5000);
        return action === "wake" ? "wake" : "wait";
      } });
      assert.equal(await reviewReply(read, "t", inner, member.permit()), "uncertain");
      assert.equal(owner.usage().calls, 1);
      assert.equal(read().view.commitment?.generation, action === "release" ? undefined : action === "replace" ? 2 : 1);
    } finally { close(); }
  }
});

test("ES-21: the typed handoff question exports only the approved projection", async t => {
  const { read, event, memory, member, owner, close } = setup("e");
  t.after(close);
  const requests: string[] = [];
  t.mock.method(globalThis, "fetch", async (_url: string, options: RequestInit) => {
    requests.push(String(options.body));
    return Response.json({ answers: { attention: { type: "choice", choice: "wake",
      probabilities: { wait: 0, wake: 1, uncertain: 0 }, confidence: 1 } } });
  });
  const inner = new InnerWorld(memory, { jev: jevClassifier("offline-test") });
  const original = event.text;
  event.text = "token=synthetic";
  assert.equal(await reviewReply(read, "t", inner, member.permit()), "uncertain");
  event.text = original;
  event.shareable = false;
  assert.equal(await reviewReply(read, "t", inner, member.permit()), "uncertain");
  assert.equal(owner.usage().calls, 0);
  event.shareable = true;
  assert.equal(await reviewReply(read, "t", inner, member.permit()), "wake");
  assert.equal(requests.length, 1);
  const request = JSON.parse(requests[0]!);
  assert.equal(request.state.observation, replyExcerpt(read()));
  assert.match(request.questions.attention.instructions, /formal release/);
  assert.doesNotMatch(requests[0]!, /Mira|Ren|payer|generation|synthetic|reviewAt/);
});

test("ES-04: a different snapshot cannot trigger review and a same-text edit cancels a late wake", async t => {
  const { read, event, memory, member, owner, close } = setup("e");
  t.after(close);
  const inner = new InnerWorld(memory, { jev: async () => {
    event.revision = "e3";
    return "wake";
  } });
  const other = structuredClone(read());
  other.parent.required.snapshot = "earlier";
  assert.equal(await reviewReply(() => other, "t", inner, member.permit()), "uncertain");
  assert.equal(owner.usage().calls, 0);
  assert.equal(await reviewReply(read, "t", inner, member.permit()), "uncertain");
  assert.equal(owner.usage().calls, 1);
});
