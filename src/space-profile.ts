import type { AgentMemory } from "./memory.ts";
import type { Reply } from "./member-channel.ts";

type Coverage = Extract<Reply, { type: "coverage" }>["coverage"];
interface Skills {
  clean: number;
  document: boolean;
}

interface ReflectionWindow {
  id: string;
  start: number;
  until: number;
  every: number;
  explorations: number;
}

function assess(snapshot: Coverage, skills: Skills) {
  const peers = snapshot.disclosed.filter(item => item.actor !== snapshot.self);
  const peerClean = peers.reduce((count, item) => count + item.clean, 0);
  const documentationOpen = !snapshot.accepted && snapshot.draft === "open";
  const testingOpen = !snapshot.accepted && snapshot.clean === "open";
  // A capability is neither a commitment nor verified evidence. Even when
  // three environments exist the unanswered question must remain visible.
  const options: ("check-first-use" | "explain-evidence")[] = [];
  if (testingOpen && skills.clean > 0) options.push("check-first-use");
  if (documentationOpen && skills.document) {
    if (peerClean > 0) options.unshift("explain-evidence");
    else options.push("explain-evidence");
  }
  return { minute: snapshot.minute, peerClean, testingOpen, documentationOpen, options };
}

// Created and held by the personal adapter. A call is an opportunity to
// refresh, never a scheduled obligation. The only room request reads facts.
export function spaceProfile(port: { request(message: unknown): Reply }, memory: AgentMemory,
  plan: ReflectionWindow, localSkills: () => Skills) {
  const { id, start, until, every, explorations } = plan;
  if (typeof id !== "string" || !id.trim() || id.length > 128
    || ![start, until, every, explorations].every(Number.isSafeInteger)
    || start < 0 || until <= start || every < 1 || explorations < 0) throw new Error("Invalid reflection window");
  let prior: { facts: string; assessment: ReturnType<typeof assess> } | undefined;
  function permitted() {
    const response = port.request({ type: "coverage" });
    if (response.type === "coverage" && response.coverage.minute >= start && response.coverage.minute < until) {
      return response.coverage;
    }
    prior = undefined;
  }
  function refresh() {
    if (!permitted()) return;
    const { clean, document } = localSkills();
    if (!Number.isSafeInteger(clean) || clean < 0 || typeof document !== "boolean") throw new Error("Invalid skills");
    // A private lookup can outlast the grant or a change in team coverage.
    const snapshot = permitted();
    if (!snapshot) return;
    const { minute, ...facts } = snapshot;
    const fingerprint = JSON.stringify([facts, clean, document]);
    if (!prior || prior.facts !== fingerprint || minute - prior.assessment.minute >= every) {
      prior = { facts: fingerprint, assessment: assess(snapshot, { clean, document }) };
    }
    return structuredClone(prior.assessment);
  }
  return {
    refresh,
    // No tool, model or work channel is passed to this private callback.
    // A billable action would still require its own independent permission.
    explore(exercise: (assessment: ReturnType<typeof assess>) => void) {
      const assessment = refresh();
      if (!assessment || !memory.reserveExploration(id, explorations)) return false;
      exercise(assessment);
      return true;
    },
  };
}
