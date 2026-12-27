import assert from "node:assert/strict";
import { InnerWorld, type Receipt } from "../src/inner-world.ts";
import { AgentMemory } from "../src/memory.ts";
import { Sandbox } from "../src/sandbox.ts";
import { offlineEngine } from "../src/simulation.ts";
import { Space } from "../src/space.ts";

export const contextDeadlineMs = 2_000;
const topic = "check";
const excerpt = "Current opening";
const modes = ["topic", "thread"] as const;
const current = { kind: "experience", text: "current" } as const;
const method = { kind: "method", text: "archive" } as const;
const earlier = { kind: "experience", text: "earlier" } as const;
const prompt = (memories: unknown[]) => JSON.stringify({ observation: excerpt, memories });
export const contextPlan = [0, 1, 16, 32].flatMap((noise, i) => [false, true].map(reverse =>
  ({ noise, reverse, scopedFirst: (i + Number(reverse)) % 2 === 1 })));
type Plan = typeof contextPlan[number];
type Input = {
  mode: typeof modes[number]; calls: number; completed: boolean;
  characters: number; event: boolean; method: boolean; unrelated: number;
};
export type ContextRow = Plan & { inputs: Input[]; wallUs: number };

export async function contextTrial(plan: Plan): Promise<ContextRow> {
  const start = performance.now();
  const room = new Space("Ada", new Sandbox());
  const { member } = room.join("Mira", { actions: [], runs: 0, modelCalls: 2, backends: ["local"] });
  const memory = new AgentMemory(":memory:", { agent: "Mira", owner: "Ada", space: "checks", membership: "m1" });
  const inputs: Input[] = [];
  const thread = plan.reverse ? "offline" : "restore";
  const other = plan.reverse ? "restore" : "offline";
  try {
    memory.remember({ ...method, topic, id: "method" });
    memory.rememberEvent(thread, { id: "e1", message: current.text }, topic);
    for (let i = 1; i <= plan.noise; i++) memory.rememberEvent(other, { id: "e" + i, message: earlier.text }, topic);
    for (const mode of plan.scopedFirst ? modes.toReversed() : modes) {
      const engine = offlineEngine();
      const receipts: Receipt[] = [];
      const row: Input = { mode, calls: 0, completed: false, characters: 0, event: false, method: false, unrelated: 0 };
      const inner = new InnerWorld(memory, { pi: { ...engine, streamFn: (...args) => {
        const message = args[1].messages.at(-1);
        assert.ok(message?.role === "user" && Array.isArray(message.content));
        const part = message.content[0];
        assert.ok(part?.type === "text");
        const notes: { kind: string; text: string }[] = JSON.parse(part.text).memories;
        assert.equal(part.text, prompt(notes));
        row.characters = part.text.length;
        row.event = notes.some(n => n.kind === current.kind && n.text === current.text);
        row.method = notes.some(n => n.kind === method.kind && n.text === method.text);
        row.unrelated = notes.filter(n => n.text === earlier.text).length;
        return engine.streamFn(...args);
      } } });
      await inner.assess({ topic, excerpt, shareable: false, thread: mode === "thread" ? thread : undefined },
        member.permit(), receipts);
      row.calls = receipts.length;
      row.completed = receipts.length === 1 && receipts[0]?.backend === "local" && receipts[0].completed === true;
      inputs.push(row);
    }
    assert.equal(room.view().events.length, 1);
  } finally { memory.close(); }
  return { ...plan, inputs, wallUs: Math.ceil((performance.now() - start) * 1000) };
}

export function contextResults(rows: ContextRow[]) {
  assert.equal(rows.length, contextPlan.length);
  let complete = true;
  const summary = { topic: { calls: 0, clean: 0, missing: 0, unrelated: 0, characters: 0 },
    thread: { calls: 0, clean: 0, missing: 0, unrelated: 0, characters: 0 } };
  for (const [i, { noise, reverse, scopedFirst, wallUs, inputs }] of rows.entries()) {
    assert.deepEqual({ noise, reverse, scopedFirst }, contextPlan[i]);
    assert.deepEqual(inputs.map(r => r.mode), scopedFirst ? modes.toReversed() : modes);
    assert.ok(Number.isSafeInteger(wallUs) && wallUs > 0);
    for (const r of inputs) {
      const n = r.mode === "thread" ? 0 : Math.min(16, noise);
      const expected = [...Array(n).fill(earlier), current, method].slice(0, 16);
      const timely = wallUs <= contextDeadlineMs * 1000 && r.calls === 1 && r.completed === true;
      if (!timely || r.unrelated !== n || r.event !== (n < 16) || r.method !== (n < 16)
        || r.characters !== prompt(expected).length) complete = false;
      const group = summary[r.mode];
      group.calls += r.calls;
      group.clean += Number(timely && r.event && r.method && !r.unrelated);
      group.missing += Number(!r.event || !r.method);
      group.unrelated += r.unrelated;
      group.characters += r.characters;
    }
  }
  return { complete, summary };
}
