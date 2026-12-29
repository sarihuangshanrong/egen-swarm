import assert from "node:assert/strict";
import test from "node:test";
import { createModels, fauxAssistantMessage, fauxProvider } from "@earendil-works/pi-ai";
import { InnerWorld, jevClassifier, type Backend, type PiEngine, type Receipt } from "../src/inner-world.ts";
import { AgentMemory, eventNoteId } from "../src/memory.ts";
import { Sandbox } from "../src/sandbox.ts";
import { Space } from "../src/space.ts";

const input = { topic: "offline", excerpt: "Cached install succeeded.", shareable: true };

function fixture(backends: Backend[], response = "wake") {
  const space = new Space("Ada", new Sandbox());
  const { owner, member } = space.join("Ren", { actions: [], runs: 1, modelCalls: 2, backends });
  const memory = new AgentMemory(":memory:", { owner: "Bo", agent: "Ren", space: "release", membership: "m1" });
  memory.remember({ id: "1", topic: "offline", kind: "method", text: "PRIVATE-XYZ" });
  const models = createModels();
  const faux = fauxProvider({ tokensPerSecond: 100000 });
  const sent: string[] = [];
  models.setProvider(faux.provider);
  const pi: PiEngine = {
    model: faux.getModel(), location: "local",
    streamFn: (model, context, options) => {
      sent.push(JSON.stringify(context));
      faux.appendResponses([fauxAssistantMessage(response)]);
      return models.streamSimple(model, context, options);
    },
  };
  return { member, memory, owner, pi, sent, space };
}

test("Pi Agent receives only the local private snapshot and cannot act on model output", async t => {
  const { memory, member, pi, sent, space } = fixture(["local"], "work.claim");
  t.after(() => memory.close());
  const inner = new InnerWorld(memory, { pi });
  assert.equal(await inner.assess(input, member.permit()), "uncertain");
  assert.match(sent[0]!, /PRIVATE-XYZ/);
  assert.equal(space.view().events.length, 1);
  assert.equal(space.view().work.clean.phase, "open");
});

test("ES-03: an invalid Pi answer cannot impersonate explicit uncertainty after a normal stop", async t => {
  for (const escalate of [false, true]) for (const text of ["uncertain", "uncertain because", "  "]) {
    const { memory, member, pi } = fixture(["remote", "jev"], text);
    t.after(() => memory.close());
    const receipts: Receipt[] = [];
    const inner = new InnerWorld(memory, { pi: { ...pi, location: "remote" },
      jev: escalate ? async (_excerpt, _signal, receipt) => {
        receipt!.completed = true;
        return "uncertain";
      } : undefined });
    assert.equal(await inner.assess(input, member.permit(), receipts, "history"), "uncertain");
    assert.deepEqual(receipts.map(r => r.completed), [...(escalate ? [true] : []), text === "uncertain"]);
  }
});

test("ES-03: remote Pi receives an approved excerpt only, never the notebook or earlier turns", async t => {
  const { memory, member, pi, sent, owner } = fixture(["remote"]);
  t.after(() => memory.close());
  const inner = new InnerWorld(memory, { pi: { ...pi, location: "remote" } });
  assert.equal(await inner.assess({ ...input, shareable: false }, member.permit()), "uncertain");
  assert.equal(sent.length, 0);
  assert.equal(await inner.assess(input, member.permit()), "wake");
  assert.equal(await inner.assess({ ...input, excerpt: "Later event" }, member.permit()), "wake");
  assert.equal(await inner.assess(input, member.permit()), "uncertain");
  assert.equal(owner.usage().calls, 2);
  assert.equal(sent.length, 2);
  assert.match(sent[0]!, /Cached install/);
  assert.doesNotMatch(sent[1]!, /Cached install/);
  assert.doesNotMatch(sent.join(""), /PRIVATE-XYZ/);
});

test("ES-03: local-only processing skips Jev and uses the permitted Pi model", async t => {
  const { member, owner, memory, pi } = fixture(["local"]);
  t.after(() => memory.close());
  let calls = 0;
  const inner = new InnerWorld(memory, { pi, jev: async () => { calls++; return "wait"; } });
  assert.equal(await inner.assess(input, member.permit()), "wake");
  assert.equal(calls, 0);
  assert.equal(owner.usage().calls, 1);
});

test("The Pi TypeSafe connector asks one typed question with a stubbed HTTP response", async t => {
  const { member, memory, pi, sent } = fixture(["jev", "local"]);
  t.after(() => memory.close());
  const requests: string[] = [];
  t.mock.method(globalThis, "fetch", async (_url: string, options: RequestInit) => {
    requests.push(String(options.body));
    return Response.json({ answers: { attention: {
      type: "choice", choice: "wait", probabilities: { wait: 1, wake: 0, uncertain: 0 }, confidence: 1,
    } } });
  });
  const inner = new InnerWorld(memory, { pi, jev: jevClassifier("offline-test") });
  assert.equal(await inner.assess(input, member.permit()), "wait");
  assert.equal(sent.length, 0);
  assert.equal(requests.length, 1);
  assert.deepEqual(JSON.parse(requests[0]!).state, { observation: input.excerpt });
  assert.doesNotMatch(requests[0]!, /PRIVATE-XYZ/);
});

test("Uncertain classification can escalate to Pi within both permissions", async t => {
  const { member, owner, memory, pi } = fixture(["jev", "local"]);
  t.after(() => memory.close());
  const inner = new InnerWorld(memory, { pi, jev: async () => "uncertain" });
  assert.equal(await inner.assess(input, member.permit()), "wake");
  assert.equal(owner.usage().calls, 2);
});

test("Revocation during inference invalidates a late wake", async t => {
  const { member, memory, owner, pi } = fixture(["local"]);
  t.after(() => memory.close());
  const inner = new InnerWorld(memory, { pi: { ...pi, streamFn: (...args) => {
    owner.revoke();
    return pi.streamFn(...args);
  } } });
  assert.equal(await inner.assess(input, member.permit()), "uncertain");
  assert.throws(() => member.read(), /Inactive/);
});

test("Forgetting while Pi is reading the snapshot invalidates the result", async t => {
  const { member, memory, pi } = fixture(["local"]);
  t.after(() => memory.close());
  const inner = new InnerWorld(memory, { pi: { ...pi, streamFn: (...args) => {
    memory.forget("1");
    return pi.streamFn(...args);
  } } });
  assert.equal(await inner.assess(input, member.permit()), "uncertain");
});

test("A deadline bounds a stalled classifier and suppresses delayed escalation", async t => {
  const { member, memory, pi, sent } = fixture(["jev", "local"]);
  t.after(() => memory.close());
  const inner = new InnerWorld(memory, { pi, jev: async () => new Promise(() => {}), timeoutMs: 10 });
  assert.equal(await inner.assess(input, member.permit()), "uncertain");
  assert.equal(sent.length, 0);
});

for (const forgotten of ["restore", "offline"]) {
  test("ES-02, ES-17: local attention rechecks the selected event after forgetting in " + forgotten, async t => {
    const { member, memory, pi, sent } = fixture(["local"]);
    t.after(() => memory.close());
    memory.rememberEvent("restore", { id: "e1", message: "current evidence" }, "offline");
    memory.rememberEvent("offline", { id: "e1", message: "other evidence" }, "offline");
    memory.remember({ id: "e1-personal", kind: "experience", topic: "offline", text: "personal note" });
    const inner = new InnerWorld(memory, { pi: { ...pi, streamFn: (...args) => {
      memory.forget(eventNoteId(forgotten, "e1"));
      return pi.streamFn(...args);
    } } });
    const result = await inner.assess({ ...input, thread: "restore" }, member.permit());
    assert.equal(result, forgotten === "restore" ? "uncertain" : "wake");
    assert.match(sent[0]!, /current evidence/);
    assert.match(sent[0]!, /personal note/);
    assert.match(sent[0]!, /PRIVATE-XYZ/);
    assert.doesNotMatch(sent[0]!, /other evidence|restore|event\//);
  });
}

test("ES-02: an explicit thread cannot give remote inference notebook access", async t => {
  const { member, memory, pi, sent } = fixture(["remote"]);
  t.after(() => memory.close());
  memory.rememberEvent("restore", { id: "e1", message: "private receipt" }, "offline");
  const inner = new InnerWorld(memory, { pi: { ...pi, location: "remote" } });
  await inner.assess({ ...input, thread: "restore" }, member.permit());
  assert.equal(sent.length, 1);
  assert.doesNotMatch(sent[0]!, /restore|private receipt|PRIVATE-XYZ/);
});
