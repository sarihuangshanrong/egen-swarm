import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "csv-parse/sync";
import { AgentMemory } from "../src/memory.ts";
import { inspectLocally } from "../src/methods.ts";
import { methods, type Method, type MethodCase, type MethodRow } from "./method-metrics.ts";

const separators = { comma: ",", semicolon: ";", tab: "\t" };
const topic = "release-export-parser";
const oldColumns = ["check", "version", "device", "run"];
const newColumns = ["job", "build", "runtime", "receipt"];
type Export = { text: string; columns: string[]; request: [string, string, string] };
type Finding = { decision: "wait" | "wake"; cited: string };

// Each pair of columns contains the same revision and target values in aggregate.
// A field-by-field search could incorrectly combine two unrelated records.
const files = {
  A1: [",", ",", "render", "11", "mobile", "11", "mobile", "10", "desktop"],
  A2: [",", ",", "render", "11", "mobile", "10", "mobile", "11", "desktop"],
  A3: [",", ";", "archive", "14", "linux", "14", "mac", "13", "linux"],
  A4: [",", "\t", "archive", "14", "linux", "13", "mac", "14", "linux"],
  B1: [";", ";", "restore", "27", "east", "27", "west", "26", "east"],
  B2: [";", ";", "restore", "27", "east", "26", "west", "27", "east"],
  B3: [";", "\t", "sync", "3", "local", "2", "local", "3", "cloud"],
  B4: [";", ",", "sync", "3", "local", "3", "local", "2", "cloud"],
  C1: ["\t", "\t", "print", "19", "A4", "18", "letter", "19", "A4"],
  C2: ["\t", "\t", "print", "19", "A4", "19", "letter", "18", "A4"],
  C3: ["\t", ",", "search", "6", "beta", "5", "beta", "6", "stable"],
  C4: ["\t", ";", "search", "6", "beta", "6", "beta", "5", "stable"],
} as const;

function exportsFor(id: MethodCase["caseId"], quotedHeader: boolean): [Export, Export] {
  const [earlier, current, job, build, runtime, a, x, b, y] = files[id];
  function encode(columns: string[], separator: string, rows: string[][], quote = false) {
    const quoted = (row: string[]) => row.map(v => '"' + v + '"').join(separator);
    return [quote ? quoted(columns) : columns.join(separator), ...rows.map(quoted)].join("\r\n");
  }
  return [
    { columns: oldColumns, request: ["install", "1", "arm"], text: encode(oldColumns, earlier,
      [["install", "1", "arm", "first"], ["install", "2", "x86", "second"]]) },
    { columns: newColumns, request: [job, build, runtime], text: encode(newColumns, current,
      [[job, a, x, "r1"], [job, b, y, "r2"]], quotedHeader) },
  ];
}

// The fixture contract is a two-receipt export of successful checks with a known schema.
export function inspectExport(file: Export, method: Method): Finding | undefined {
  let rows: string[][];
  try {
    rows = parse(file.text, { delimiter: separators[method], max_record_size: 2048 });
  } catch { return; }
  const columns = rows.shift();
  if (columns?.length !== 4 || !columns.every((name, i) => name === file.columns[i])
    || rows.length !== 2 || rows.some(row => row.length !== 4 || row.some(field => !field.trim()))
    || rows[0]![3] === rows[1]![3]) return;
  const hit = rows.find(row => file.request.every((field, i) => row[i] === field));
  return hit ? { decision: "wait", cited: hit[3]! }
    : { decision: "wake", cited: rows.map(row => row[3]).join(",") };
}

// Both header encodings in this fixture have known names. A hint never skips a full parse.
export function headerMethod(file: Export) {
  const header = file.text.split(/\r?\n/, 1)[0];
  return methods.find(m => header === file.columns.join(separators[m])
    || header === file.columns.map(column => '"' + column + '"').join(separators[m]));
}

export function methodTrial(plan: MethodCase, quotedHeader: boolean): MethodRow {
  const [earlier, current] = exportsFor(plan.caseId, quotedHeader);
  const start = performance.now();
  const row: MethodRow = { ...plan, prior: [], current: [], lookups: 0, decision: "uncertain", cited: null,
    wallUs: 0, failed: false };
  const dir = mkdtempSync(join(tmpdir(), "egen-method-"));
  const identity = plan.reverse ? { agent: "Ren", owner: "Bo" } : { agent: "Mira", owner: "Ada" };
  const notebook = () => new AgentMemory(join(dir, "notes.sqlite"), { ...identity, space: "release", membership: "m1" });
  const order = plan.reverse ? methods.toReversed() : [...methods];
  const allowed = (method: Method) => order.includes(method);
  try {
    const first = notebook();
    try {
      const result = inspectLocally({ methods: order, allowed, inspect(method) {
        row.prior.push(method);
        return inspectExport(earlier, method);
      } });
      assert.ok(result && result.finding.decision === "wait" && result.finding.cited === "first");
      if (plan.policy !== "fresh" && plan.policy !== "lookup") {
        const note = { id: "earlier-run", kind: "method", topic, text: result.method } as const;
        assert.ok(first.remember(note));
        if (plan.policy === "forgotten") assert.ok(first.forget(note.id));
      }
    } finally { first.close(); }
    const second = notebook();
    try {
      let choices = order;
      if (plan.policy === "lookup") {
        row.lookups++;
        const detected = headerMethod(current);
        if (detected) choices = [detected, ...order.filter(m => m !== detected)];
      }
      if (plan.policy === "forgotten") assert.deepEqual(second.recall(topic), []);
      const result = inspectLocally({
        methods: choices, history: plan.policy === "lookup" ? undefined : { memory: second, topic },
        allowed, maxAttempts: plan.policy === "pinned" ? 1 : 3,
        inspect(method) {
          row.current.push(method);
          return inspectExport(current, method);
        },
      });
      if (result) Object.assign(row, result.finding);
    } finally { second.close(); }
  } catch { row.failed = true; }
  finally {
    rmSync(dir, { recursive: true, force: true });
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return row;
}
