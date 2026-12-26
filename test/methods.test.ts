import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import { AgentMemory } from "../src/memory.ts";
import { inspectLocally } from "../src/methods.ts";
import { DurableRoom } from "../src/durable-room.ts";
import { actions } from "../src/security.ts";
import { broad } from "../src/space.ts";
import { finishRelease, recordRelease } from "../scripts/handoff.ts";
import { headerMethod, inspectExport, methodTrial } from "../scripts/method-trial.ts";
import { methodDeadline, methodPlan, methodResults, reproducedMethods, type MethodRow } from "../scripts/method-metrics.ts";

test("ES-02, ES-17: method history is personal and never supplies executable code", t => {
  const dir = mkdtempSync(join(tmpdir(), "egen-method-test-"));
  const book = (owner: string) => new AgentMemory(join(dir, "notes.db"), {
    owner, agent: "Ren", space: "release", membership: "one",
  });
  const topic = "release";
  const earlier = book("Ada");
  const note = { id: "result", kind: "method", topic, text: "tab" } as const;
  earlier.remember(note);
  earlier.remember({ ...note, id: "outside", text: "another-method" });
  earlier.remember({ ...note, id: "wrong-kind", kind: "impression", text: "comma" });
  earlier.close();
  const first = book("Ada"), second = book("Bo");
  t.after(() => { first.close(); second.close(); rmSync(dir, { recursive: true, force: true }); });
  function attempts(memory: AgentMemory, allowTab = true) {
    const tried: string[] = [];
    inspectLocally({
      methods: ["comma", "tab", "tab"], history: { memory, topic },
      allowed: m => m !== "tab" || allowTab, inspect: m => { tried.push(m); },
    });
    return tried;
  }
  assert.deepEqual(attempts(first), ["tab", "comma"]);
  assert.deepEqual(attempts(second), ["comma", "tab"]);
  assert.deepEqual(attempts(first, false), ["comma"]);
  assert.ok(first.forget(note.id));
  assert.equal(first.remember(note), false);
  assert.deepEqual(attempts(first), ["comma", "tab"]);
});

test("ES-19: a successful inspection after revocation cannot produce a finding", () => {
  let active = true;
  const tried: string[] = [];
  const inspect = (m: string) => { tried.push(m); active = false; return "wake"; };
  const options = { methods: ["tab", "comma"], allowed: () => active, inspect };
  assert.throws(() => inspectLocally({ ...options, maxAttempts: -1 }));
  assert.equal(inspectLocally({ ...options, maxAttempts: 0 }), undefined);
  assert.equal(inspectLocally(options), undefined);
  assert.deepEqual(tried, ["tab"]);
});

test("A header hint cannot turn missing or duplicate receipts into a confirmed gap", () => {
  const file = { columns: ["job", "build", "runtime", "receipt"],
    request: ["render", "3", "local"] as [string, string, string],
    text: '"job";"build";"runtime";"receipt"\nrender;2;local;r1\nrender;3;cloud;r2' };
  assert.equal(headerMethod(file), "semicolon");
  assert.equal(inspectExport(file, "comma"), undefined);
  assert.deepEqual(inspectExport(file, "semicolon"), { decision: "wake", cited: "r1,r2" });
  for (const text of [file.text.replace("r2", "r1"), file.text.replace("cloud", ""),
    file.text.slice(0, file.text.lastIndexOf("\n")), file.text.replace("build", "date")]) {
    assert.equal(inspectExport({ ...file, text }, "semicolon"), undefined);
  }
});

test("Two orders and both header conventions preserve exact findings and count every attempt", () => {
  for (const quoted of [false, true]) {
    const rows = methodPlan.map(plan => methodTrial(plan, quoted));
    const summary = methodResults(rows);
    assert.ok(reproducedMethods(rows, summary));
    assert.equal(summary.fresh!.parsesPerVerified, 4);
    assert.equal(summary.retained!.parsesPerVerified, 3.75);
    assert.equal(summary.forgotten!.firstChoice, summary.fresh!.firstChoice);
    assert.equal(summary.lookup!.lookups, 24);
    assert.equal(summary.lookup!.parsesPerVerified, 3);
    assert.equal(summary.pinned!.parsesPerVerified, 6);
  }
});

test("A correct guess with no evidence, a late reply or a missing trial cannot improve the report", () => {
  const file = new URL("../docs/evidence/2026-12-26-methods.json", import.meta.url);
  const rows: MethodRow[] = JSON.parse(readFileSync(file, "utf8")).trials;
  assert.throws(() => methodResults(rows.slice(1)));
  assert.throws(() => methodResults(rows.toReversed()));
  const stale = rows.find(r => r.policy === "pinned" && r.decision === "uncertain")!;
  stale.failed = true;
  assert.equal(reproducedMethods(rows, methodResults(rows)), false);
  const first = rows[0]!;
  first.cited = null;
  assert.equal(methodResults(rows).fresh!.verified, 23);
  first.cited = "r1";
  first.wallUs = methodDeadline * 1000 + 1;
  assert.equal(methodResults(rows).fresh!.parsesPerVerified, 96 / 23);
  for (const row of rows) if (row.policy === "fresh") row.failed = true;
  assert.equal(methodResults(rows).fresh!.parsesPerVerified, null);
  first.current.push("comma");
  assert.throws(() => methodResults(rows));
});

for (const mode of ["fallback", "pinned", "revoked"] as const) {
  test("ES-04, ES-09, ES-19: private export inspection through requester review / " + mode, async () => {
    for (const [a, b] of [["Ren", "Mira"], ["Mira", "Ren"]] as const) {
      const owners = { Ren: "Bo", Mira: "Ada" };
      const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
      const memory = new AgentMemory(":memory:", { owner: owners[b], agent: b, space: "release", membership: "1" });
      try {
        const grant = { actions, execution: "allow", runs: 2, modelCalls: 0, backends: [] } as const;
        for (const name of [a, b]) room.join(name, owners[name], grant);
        const writer = room.member(a), reader = room.member(b);
        writer.send("draft", { type: "claim", scope: "draft", generation: 0 });
        writer.send("first", { type: "draft", text: broad, sources: ["run/41"] });
        const before = reader.read();
        memory.remember({ id: "old", topic: "formats", kind: "method", text: "tab" });
        const file = {
          columns: ["job", "build", "runtime", "receipt"],
          request: ["launch", "today", "empty"] as [string, string, string],
          text: "job,build,runtime,receipt\nlaunch,today,cached,run/41\nlaunch,older,empty,archive/9",
        };
        const result = inspectLocally({
          methods: ["comma", "tab"] as const, maxAttempts: mode === "pinned" ? 1 : 2,
          history: { memory, topic: "formats" },
          allowed: () => !reader.invalidated.aborted,
          inspect: method => inspectExport(file, method),
        });
        assert.deepEqual(reader.read(), before);
        assert.equal(result?.finding.decision, mode === "pinned" ? undefined : "wake");
        const deliver = () => finishRelease(room, writer, reader, a, b, result?.finding.decision === "wake");
        if (mode === "revoked") {
          room.owner(b, owners[b]).revoke();
          await assert.rejects(deliver, /Stale|Inactive/);
        } else await deliver();
        const row = { charges: 0, executions: 0, challenges: 0, supportedV2: false, failed: false };
        recordRelease(row, room, a, b);
        const runs = mode === "fallback" ? 2 : 0;
        assert.deepEqual(row, { charges: runs, executions: runs, challenges: runs / 2,
          supportedV2: mode === "fallback", failed: false });
        assert.doesNotMatch(JSON.stringify(room.view()), /archive\/9|formats|job,build|\btab\b/);
      } finally { memory.close(); room.close(); }
    }
  });
}
