import type { AgentMemory } from "./memory.ts";

export interface Inspection<M extends string, T> {
  method: M;
  finding: T;
}

/** Try bounded, read-only local inspections. Only the caller supplies executable methods. */
export function inspectLocally<M extends string, T>(options: {
  methods: readonly M[];
  maxAttempts?: number;
  history?: { memory: AgentMemory; topic: string };
  allowed: (method: M) => boolean;
  inspect: (method: M) => T | undefined;
}): Inspection<M, T> | undefined {
  const { methods, history, allowed, inspect } = options;
  const limit = options.maxAttempts ?? methods.length;
  if (!Number.isSafeInteger(limit) || limit < 0) throw new Error("Invalid inspection limit");
  if (!limit) return;
  const order = new Set<M>();
  if (history) {
    const notes = history.memory.recall(history.topic);
    for (const note of notes) {
      if (note.kind !== "method") continue;
      const match = methods.find(m => m === note.text);
      if (match !== undefined) {
        order.add(match);
        break;
      }
    }
  }
  for (const method of methods) order.add(method);
  let attempts = 0;
  for (const method of order) {
    if (attempts === limit) return;
    if (!allowed(method)) continue;
    attempts++;
    const finding = inspect(method);
    if (finding !== undefined) {
      if (!allowed(method)) return;
      return { method, finding };
    }
  }
}
