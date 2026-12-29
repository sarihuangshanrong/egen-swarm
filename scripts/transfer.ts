import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { InnerWorld, type PiEngine, type Receipt } from "../src/inner-world.ts";
import { magpieEngine } from "../src/magpie.ts";
import { AgentMemory } from "../src/memory.ts";
import { LaneCatalog } from "../src/lane-scope.ts";
import { Sandbox } from "../src/sandbox.ts";
import { Space } from "../src/space.ts";
import { transferDeadline } from "./transfer-metrics.ts";

// Predeclared labels. Only the public scope definitions can be released, never a note.
const cases = [
  ["Atlas", "LK7", false], ["Reed", "HN4", true], ["Amber", "QT3", true],
  ["Brook", "ND2", false], ["Pine", "AX5", false], ["Fern", "JV8", true],
] as const;
export const conditions = ["fresh", "retained", "forgotten", "lookup"] as const;
const catalog = cases.map(([, lane, clean]) => ({ id: "scope-" + lane, lane, revision: 1, clean }));
const definitions = new LaneCatalog(catalog);

export async function transfer(engine?: PiEngine) {
  const pi = engine ?? await magpieEngine();
  const dir = mkdtempSync(join(tmpdir(), "egen-transfer-"));
  const rows = [];
  try {
    for (const condition of conditions) {
      const memory = notebook(condition);
      try {
        if (condition === "retained" || condition === "forgotten") for (const record of catalog) {
          memory.remember({ id: record.id, kind: "method", topic: record.lane, text: "private marker" });
          if (condition === "forgotten") memory.forget(record.id);
        }
      } finally { memory.close(); }
    }
    for (const [index, [product, lane, full]] of cases.entries()) {
      // Rotate order to spread first-call and cache effects across conditions.
      for (let offset = 0; offset < conditions.length; offset++) {
        const condition = conditions[(index + offset) % conditions.length]!;
        const memory = notebook(condition);
        try {
          const refs = memory.recall(lane);
          // Preserve the original unassisted controls. The separate revision experiment
          // gives fresh and forgotten members direct lookup as well.
          const source = condition === "lookup" || refs.length
            ? definitions.resolve({ lane, revision: 1 }, refs)?.scope : undefined;
          const definition = !source ? "" : source.clean
            ? "Lane " + lane + " tests offline startup both on an empty machine and after online setup."
            : "Lane " + lane + " tests offline startup only after online setup. It skips empty machines.";
          const excerpt = "Claim: " + product + " starts offline both on an empty machine and after online setup. "
            + "Evidence: " + product + " passed lane " + lane + ". " + definition;
          const { member } = new Space("Ada", new Sandbox()).join("Ren", {
            actions: [], runs: 0, modelCalls: 1, backends: ["remote"],
          });
          const inner = new InnerWorld(memory, { pi, timeoutMs: transferDeadline });
          const receipts: Receipt[] = [];
          const start = performance.now();
          const actual = await inner.assess({ topic: lane, excerpt, shareable: true }, member.permit(), receipts);
          const expected = full ? "wait" as const : "wake" as const;
          rows.push({ caseId: product, condition, sourceFound: !!source, expected, actual,
            wallMs: Math.ceil(performance.now() - start), receipts,
            ...(receipts[0]?.outputLimitReached && { outputLimitReached: true as const }) });
          if (!receipts[0]?.completed) return rows;
        } finally { memory.close(); }
      }
    }
    return rows;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  function notebook(condition: string) {
    return new AgentMemory(join(dir, condition + ".sqlite"), {
      owner: "Ada", agent: "Ren", space: "release", membership: "m1",
    });
  }
}
