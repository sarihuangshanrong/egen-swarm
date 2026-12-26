import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LaneCatalog, type LaneScope } from "../src/lane-scope.ts";
import { AgentMemory } from "../src/memory.ts";
import type { Policy, Trial } from "./revision-metrics.ts";

// Product packaging and historical coverage. The evaluator owns the separate answer key.
const products = {
  Acorn: ["UM4", 1, true, true], Birch: ["CA9", 1, false, false],
  Clover: ["ZP3", 1, true, true], Dune: ["BK8", 1, false, true],
  Elm: ["RE6", 2, true, false], Flint: ["FT2", 2, false, true],
  Grove: ["PS1", 2, true, true], Hazel: ["XM7", 2, false, true],
} as const;

function launch(dir: string, bundled: boolean, configured: boolean) {
  mkdirSync(dir);
  const messages = JSON.stringify({ welcome: "Welcome" });
  if (bundled) writeFileSync(join(dir, "bundle.json"), messages);
  if (configured) writeFileSync(join(dir, "cache.json"), messages);
  const cli = join(import.meta.dirname, "fixtures/offline-launch.ts");
  const result = spawnSync(process.execPath, ["--permission", "--allow-fs-read=" + cli,
    "--allow-fs-read=" + dir, cli], { cwd: dir, env: { SYSTEMROOT: process.env.SYSTEMROOT },
    encoding: "utf8", timeout: 2_000, maxBuffer: 4096 });
  if (!result.error && !result.signal) {
    if (result.status === 0 && result.stdout === "Welcome\n") return "ready";
    if (result.status === 3 && result.stderr.trim() === "Setup required") return "needs-setup";
  }
  throw new Error("Unexpected launch failure");
}

export function revisionTrial({ caseId, policy }: { caseId: keyof typeof products; policy: Policy }): Trial {
  const start = performance.now();
  const row: Trial = { caseId, policy, reference: "absent", selectedRevision: null, historyLaunches: 0,
    receiptLaunches: 0, extraLaunches: 0, decision: "uncertain", firstUse: null, finding: null, wallMs: 0, failed: false };
  const [lane, revision, priorClean, bundled] = products[caseId];
  const root = realpathSync(mkdtempSync(join(tmpdir(), "egen-scope-")));
  const book = () => new AgentMemory(join(root, "personal.sqlite"), {
    owner: "Ada", agent: "Ren", space: "release", membership: "first",
  });
  const initial = { lane, revision: 1, clean: priorClean, id: lane + "-one" };
  const changed = { lane, revision: 2, clean: !priorClean, id: lane + "-two" };
  const catalog: LaneScope[] = [initial, changed];
  if (Object.keys(products).indexOf(caseId) % 2) catalog.reverse();
  function run(stage: "historyLaunches" | "receiptLaunches" | "extraLaunches", configured: boolean) {
    const dir = join(root, stage + ++row[stage]);
    return launch(dir, stage === "historyLaunches" || bundled, configured);
  }
  try {
    const prior = book();
    try {
      assert.equal(run("historyLaunches", true), "ready");
      if (initial.clean) assert.equal(run("historyLaunches", false), "ready");
      if (policy !== "fresh" && policy !== "lookup") {
        const note = { kind: "method", id: initial.id, topic: lane, text: "Private reference" } as const;
        assert.ok(prior.remember(note));
        if (policy === "forgotten") assert.ok(prior.forget(note.id));
      }
    } finally { prior.close(); }

    const current = book();
    try {
      // Produce the actual passing receipt independently of the observer's selection.
      assert.equal(run("receiptLaunches", true), "ready");
      if ((revision === 1 ? initial : changed).clean) {
        row.firstUse = run("receiptLaunches", false);
        assert.equal(row.firstUse, "ready");
      }
      const notes = policy === "lookup" ? [] : current.recall(lane);
      let scope: LaneScope | undefined;
      if (policy === "unchecked") {
        // Negative control only. Reuse the old name even if the receipt cites a different revision.
        scope = catalog.find(s => s.lane === lane && notes.some(n => n.id === s.id));
        row.reference = "unchecked";
      } else {
        const selection = new LaneCatalog(catalog).resolve({ lane, revision }, notes);
        scope = selection?.scope;
        row.reference = selection?.reference ?? "absent";
      }
      if (!scope) throw new Error("Missing public definition");
      row.selectedRevision = scope.revision;
      row.decision = scope.clean ? "wait" : "wake";
      if (row.decision === "wake") row.firstUse = run("extraLaunches", false);
      // A passing lane that purports to cover first use implies a broad claim.
      row.finding = row.decision === "wait" ? "ready" : row.firstUse;
      if (policy === "forgotten") assert.deepEqual(current.recall(lane), []);
    } finally { current.close(); }
  } catch {
    row.failed = true;
  } finally {
    rmSync(root, { recursive: true, force: true });
    row.wallMs = Math.ceil(performance.now() - start);
  }
  return row;
}
