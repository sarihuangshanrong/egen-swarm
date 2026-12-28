import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import test from "node:test";
import type { Scenario, SimulationReport } from "../../src/simulation.ts";

// All runtime behavior crosses a process boundary. No imported fixture values supply expected answers.
function cli(entry: string, args: string[], status = 0): string {
  const child = spawnSync(process.execPath, [resolve(import.meta.dirname, "../../src", entry), ...args], {
    encoding: "utf8", timeout: 15_000,
    env: { EGEN_IGNORE_DOTENV: "1", PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT, NODE_NO_WARNINGS: "1" },
  });
  assert.ifError(child.error);
  assert.equal(child.status, status, child.stderr);
  return child.stdout;
}

const cases = ["single", "open", "reminders", "cancelled", "completed", "unknown"] as const;
const publicFields = new Set(["id", "minute", "type", "actor", "message", "sources", "mention", "scope", "automatic"]);
const sentence = "After the initial online setup, you can use the app offline.";

function inspect(scenario: Scenario, rules: boolean, reverse: boolean) {
  const args = [scenario, "--json"];
  if (rules) args.push("--rules");
  if (reverse) args.push("--reverse");
  const report: SimulationReport = JSON.parse(cli("demo.ts", args));
  const { events } = report;
  const select = (kind: string) => events.filter(e => e.type === kind);
  const exit = ["cancelled", "completed", "unknown"].includes(scenario);
  assert.equal(report.scenario, scenario);
  assert.equal(report.mode, rules ? "rules" : "pi");
  assert.equal(rules ? report.piCalls === 0 : report.piCalls > 0, true);
  assert.equal(events[0]?.type, "goal.opened");
  assert.equal(events[0]?.actor, "Ada");
  for (const [i, event] of events.entries()) {
    assert.equal(event.id, "e" + (i + 1));
    assert.ok(Object.keys(event).every(field => publicFields.has(field)));
    for (const source of event.sources ?? []) {
      if (source.startsWith("e")) assert.ok(events.slice(0, i).some(e => e.id === source));
    }
  }
  assert.doesNotMatch(JSON.stringify(events), /owner|approval|budget|grant|token|private|modelCalls|bindingVersion|published/i);
  const offers = select("work.claimed");
  assert.equal(offers.filter(e => e.scope === "draft").length, 1);
  const clean = offers.filter(e => e.scope === "clean");
  assert.equal(clean.length, scenario === "cancelled" ? 2 : 1);
  assert.deepEqual(select("sandbox.dispatched").filter(e => e.scope === "clean").map(e => e.actor),
    clean.map(e => e.actor));
  assert.equal(select("thread.reminded").length, scenario === "reminders" ? 1 : 0);
  if (scenario === "reminders") {
    const reminder = select("thread.reminded")[0]!;
    assert.equal(reminder.automatic, true);
    assert.deepEqual(reminder.sources, [select("work.requested")[0]!.id, clean[0]!.id]);
  }
  if (scenario === "open") {
    assert.ok(report.conflicts >= 7);
    assert.equal(report.piCalls, rules ? 0 : 4);
  }
  if (exit) {
    const missing = select("work.unknown")[0]!;
    assert.ok(events.indexOf(missing) > events.indexOf(select("sandbox.dispatched")[0]!));
    assert.equal(select("goal.question").length, 1);
    assert.ok(!events.slice(events.indexOf(missing)).some(e => e.actor === clean[0]!.actor));
    if (scenario === "cancelled") {
      assert.notEqual(clean[0]!.actor, clean[1]!.actor);
      const reopened = events.indexOf(select("work.open")[0]!);
      assert.ok(events.indexOf(missing) < reopened && reopened < events.indexOf(clean[1]!));
    } else assert.equal(select("work.open").length, 0);
  }
  if (scenario === "unknown") {
    assert.equal(report.status, "blocked");
    assert.equal(report.executions, 0);
    assert.equal(report.accepted, null);
    assert.equal(select("sandbox.observed").length + select("draft.accepted").length, 0);
  } else {
    assert.equal(report.status, "accepted");
    assert.equal(report.executions, 2);
    assert.equal(report.accepted, exit ? 1 : 2);
    const proof = select("sandbox.observed");
    assert.deepEqual(proof.map(e => e.sources), [["run/42"], ["run/43"]]);
    assert.equal(select("draft.challenged").length, exit ? 0 : 1);
    const draft = select("draft.submitted").at(-1)!;
    assert.ok(events.indexOf(proof[1]!) < events.indexOf(draft));
    assert.equal(draft.message, `v${report.accepted} — ${sentence}`);
    const accepted = events.at(-1)!;
    assert.equal(accepted.type, "draft.accepted");
    assert.equal(accepted.actor, "Ada");
    assert.deepEqual(accepted.sources, ["run/42", "run/43"]);
  }
  return report;
}

for (const name of cases) {
  test(`CLI / ${name} / two orders and two engines`, () => {
    const forward = inspect(name, false, false);
    const reverse = inspect(name, false, true);
    assert.notEqual(forward.events[1]!.actor, reverse.events[1]!.actor);
    assert.deepEqual(inspect(name, true, false).events, forward.events);
    assert.deepEqual(inspect(name, true, true).events, reverse.events);
  });
}

for (const [flag, runs, decision] of [
  ["--deny", 0, "owner_declined"], ["--expire", 0, "approval_expired"], ["--allow-once", 1, "consumed"],
] as const) {
  test(`Owner approval / ${flag}`, () => {
    const output = cli("security-demo.ts", [flag]);
    const [owner = "", room = ""] = output.split("Shared thread");
    assert.ok(owner.includes(decision));
    assert.ok(owner.includes("Completed runs " + runs));
    assert.ok(room.includes("Ada"));
    assert.doesNotMatch(room, /approval|audit|owner|grant|permit|consumed/i);
    assert.equal(room.includes("Requested c1."), runs === 1);
  });
}

test("Invalid command lines produce no trace or approval", () => {
  assert.equal(cli("demo.ts", ["absent", "--json"], 1), "");
  assert.equal(cli("demo.ts", ["single", "single"], 1), "");
  assert.equal(cli("demo.ts", ["--magpie", "--rules"], 1), "");
  assert.equal(cli("demo.ts", ["--jev", "--magpie"], 1), "");
  assert.equal(cli("demo.ts", ["--jev"], 1), "");
  assert.equal(cli("security-demo.ts", ["--always"], 1), "");
});
