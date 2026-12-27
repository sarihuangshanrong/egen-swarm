import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore } from "../src/database.ts";
import { AgentMemory, eventNoteId } from "../src/memory.ts";
import { questionTiming, rememberWindow, type ResponseWindow, type WindowRef } from "../src/response-window.ts";
import { clarificationTrial } from "./clarification-trial.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import type { WindowBatch, WindowRow } from "./window-metrics.ts";

// The first two columns are public end turns. Only the responder sees the
// third column. An unchanged announcement need not predict actual behavior.
const windows = {
  steady: [11, 11, "available"], closing: [10, 10, "brief"],
  shortened: [11, 10, "brief"], extended: [9, 11, "available"],
  early: [11, 11, "brief"], absent: [11, 11, "absent"],
} as const;

const tasks = [
  ["b", "109", "Captions", "Quartz 2", "Italian"],
  ["f", "110", "Restore", "Vale 4", "encrypted backup"],
  ["d", "111", "Sync", "Wren 9", "two devices"],
] as const;

export function windowBatch(plan: WindowBatch): WindowRow[] {
  const { condition, policy, reverse } = plan;
  const earlier = "history" in plan ? clarificationTrial({ id: "d", reverse, policy: "delayed",
    schedule: plan.history === "answered" ? "available" : "brief" }) : undefined;
  let start = performance.now();
  const [previous, now, schedule] = windows[condition];
  const dir = mkdtempSync(join(tmpdir(), "egen-calendar-"));
  const calendar = openStore(":memory:");
  const rows: WindowRow[] = [];
  const people = reverse ? ["Ren", "Mira"] : ["Mira", "Ren"];
  const prior = { thread: "hours", event: "e1" };
  const current = { ...prior, event: previous === now ? "e1" : "e2" };
  const book = (agent: string) => new AgentMemory(join(dir, agent + ".sqlite"), {
    agent, owner: agent === "Mira" ? "Ada" : "Bo", membership: "m1", space: "checks",
  });
  const counts = () => ({ seed: 0, lookups: 0, recalls: 0, writes: 0, erased: 0 });
  let cost = counts();
  try {
    if (earlier?.interrupted || (earlier?.wallUs ?? 0) > findingDeadlineMs * 1000) {
      throw new Error("Prior question did not finish on time");
    }
    calendar.exec("CREATE TABLE hours(event TEXT PRIMARY KEY, until INTEGER) STRICT");
    const publish = calendar.prepare("INSERT INTO hours VALUES (?, ?)");
    const select = calendar.prepare("SELECT until FROM hours WHERE event=?");
    publish.run(prior.event, previous);
    function readNotice(ref: WindowRef) {
      assert.equal(ref.thread, prior.thread);
      return { ...ref, until: Number(select.get(ref.event)!.until) };
    }
    function meter(memory: AgentMemory) {
      return {
        recallEvent(...args: Parameters<AgentMemory["recallEvent"]>) {
          cost.recalls++;
          return memory.recallEvent(...args);
        },
        rememberEvent(...args: Parameters<AgentMemory["rememberEvent"]>) {
          cost.writes++;
          return memory.rememberEvent(...args);
        },
      };
    }
    if (policy !== "fresh" && policy !== "direct" && policy !== "turn") for (const person of people) {
      const memory = book(person);
      try {
        if (earlier) {
          assert.ok(!earlier.interrupted && earlier.posts === 1);
          assert.ok(meter(memory).rememberEvent("cedar", {
            id: "e1", message: earlier.scope ? "answered" : "unanswered",
          }, "question-outcome"));
          continue;
        }
        cost.seed++;
        assert.ok(rememberWindow(meter(memory), readNotice(prior)));
        if (policy === "forgotten") {
          assert.ok(memory.forget(eventNoteId(prior.thread, prior.event)));
          cost.erased++;
        }
      } finally { memory.close(); }
    }
    if (previous !== now) publish.run(current.event, now);
    const thisTurn = new Map<string, ResponseWindow>();
    for (const [id, snapshot, operation, revision, target] of tasks) {
      const timings = people.map(person => {
        if (policy === "fresh") return "immediate";
        const memory = policy === "direct" || policy === "turn" ? undefined : book(person);
        try {
          const blind = policy === "blind";
          const priorOutcome = policy === "feedback"
            ? meter(memory!).recallEvent("cedar", "e1", "question-outcome") : undefined;
          assert.ok(priorOutcome === undefined || priorOutcome === "answered" || priorOutcome === "unanswered");
          return questionTiming({
            current: () => blind ? prior : current, turn: blind ? 8 : 9,
            retain: memory && !earlier ? meter(memory) : undefined, priorOutcome,
            read: ref => {
              if (policy === "forgotten" || blind) return;
              const seen = thisTurn.get(person);
              if (seen && seen.thread === ref.thread && seen.event === ref.event) return seen;
              cost.lookups++;
              const notice = readNotice(ref);
              if (earlier) thisTurn.set(person, notice);
              return notice;
            },
          });
        } finally { memory?.close(); }
      });
      const timing = timings[0];
      assert.ok(timing && timing === timings[1]);
      const attempt = clarificationTrial({ id, schedule, reverse, policy: timing },
        { required: { snapshot, operation, revision, target }, records: [] }, start);
      const { sends, posts, release, scope, launches, byHolder, result, wallUs, interrupted } = attempt;
      rows.push({ ...plan, ...(earlier && !rows.length && { earlier }), snapshot, timing, ...cost, sends, posts, release, scope, launches,
        byHolder, result, wallUs, interrupted });
      if (interrupted) break;
      cost = counts();
      start = performance.now();
    }
    return rows;
  } catch {
    // Keep completed work and costs even if the notebook or setup fails.
    rows.push({ ...plan, ...(earlier && !rows.length && { earlier }), snapshot: tasks[rows.length]![1],
      timing: "interrupted", ...cost, sends: 0, posts: 0, release: null, scope: null, launches: 0,
      byHolder: false, result: null, wallUs: Math.ceil((performance.now() - start) * 1000), interrupted: true });
    return rows;
  } finally {
    calendar.close();
    rmSync(dir, { recursive: true, force: true });
  }
}
