import type { InnerWorld, Receipt } from "./inner-world.ts";
import type { AgentMemory } from "./memory.ts";
import { broad, evidenceGap, qualified, type MemberPort, type Command, type View } from "./space.ts";

const topic = "offline";
const observation = "Claim: works offline. Evidence: a successful launch with cached dependencies.";

// Optional experiment totals for the clean-install gap. Never attach these
// to a proposal, event, member profile or personal memory.
export interface GapCounts {
  assessed: number;
  missed: number;
  uncertain: number;
}

/** One deliberately small, interchangeable personal agent for the release fixture. */
export class Peer {
  readonly #port: MemberPort;
  readonly #memory: AgentMemory;
  readonly #inner: InnerWorld;
  readonly #rulesOnly: boolean;
  readonly #thread: string;
  #lastSeen = 0;
  #waiting = false;
  #gap?: { generation: number; valid: () => boolean; wake?: boolean };

  constructor(port: MemberPort, memory: AgentMemory, inner: InnerWorld, rulesOnly: boolean, thread = "offline") {
    this.#port = port;
    this.#memory = memory;
    this.#inner = inner;
    this.#rulesOnly = rulesOnly;
    this.#thread = thread;
  }

  /** Observe only new public references. A member chooses what to carry home. */
  observe(): View {
    const view = this.#port.read();
    for (const event of view.events.slice(this.#lastSeen)) {
      if (event.type === "goal.opened") this.#waiting = true;
      if (event.type === "goal.review") this.#gap = undefined;
      if (event.type === "sandbox.observed") {
        this.#memory.rememberEvent(this.#thread, event, topic);
      }
    }
    this.#lastSeen = view.events.length;
    return view;
  }

  async propose(receipts?: Receipt[], counts?: GapCounts): Promise<(() => void) | undefined> {
    const view = this.observe();
    const permit = this.#port.permit();
    const proposal = await releaseProposal(this.#port.name, view, this.#waiting, async () => {
      const generation = view.work.clean.generation;
      if (this.#gap?.generation === generation && this.#gap.valid()) {
        // Another read while the same decision is pending stays quiet.
        return this.#gap.wake ?? false;
      }
      const pending = { generation, valid: () => permit.valid() };
      this.#gap = pending;
      const judgment = this.#rulesOnly
        ? (view.events[0]?.sources?.includes("run/41") ? "wake" : "wait")
        : await this.#inner.assess({ topic, thread: this.#thread, excerpt: observation, shareable: true }, permit, receipts);
      const wake = judgment === "wake";
      if (counts) {
        counts.assessed++;
        if (!wake) counts.missed++;
        if (judgment === "uncertain") counts.uncertain++;
      }
      if (this.#gap !== pending || !permit.valid()) return false;
      this.#gap.wake = wake;
      return wake;
    });
    if (!permit.valid()) return;
    if (proposal?.type === "claim" && proposal.scope === "clean") {
      const current = this.observe().work.clean;
      if (current.phase !== "open" || current.generation !== proposal.generation || !this.#gap?.wake) return;
    }
    if (proposal) return this.#port.prepare(proposal);
  }

  considerReminder(): (() => void) | undefined {
    const view = this.observe();
    const request = view.events.at(-1);
    if (request?.type !== "work.requested" || request.scope === "draft") return;
    return this.#port.prepareReminder(request.id);
  }
}

/** Decide locally from a single public snapshot. The room still checks every submitted command. */
export async function releaseProposal(name: string, view: View, waiting: boolean,
  gap: () => Promise<boolean>): Promise<Command | undefined> {
  const { work, draft, events } = view;
  if (view.accepted) return;
  if (work.draft.phase === "open") {
    return { type: "claim", scope: "draft", generation: work.draft.generation };
  }
  if (work.draft.holder === name) {
    if (work.clean.phase === "verified" && work.workaround.phase === "verified" && draft?.text !== qualified) {
      return { type: "draft", text: qualified, sources: ["run/42", "run/43"] };
    }
    if (!draft && work.clean.phase === "held" && !events.some(e => e.type === "work.countered")) {
      return { type: "draft", text: broad, sources: ["run/41"] };
    }
    // The writer can also volunteer. A review applies to the current opening
    // even if further discussion arrives before the member reads it.
    const reconsider = waiting && draft?.disputed && work.workaround.phase === "open"
      && events.findLast(e => e.type === "goal.review" || e.type === "draft.challenged"
        || (e.type === "work.open" && e.scope === "workaround"))?.type === "goal.review";
    const checking = work.clean.phase === "verified"
      ? work.workaround.phase === "held" && work.workaround.holder === name
      : work.clean.phase === "held" && work.clean.holder === name;
    if (!checking && !reconsider && !(waiting && evidenceGap(view)?.requested)) return;
  }
  if (work.clean.phase === "unknown") {
    if (waiting && events.at(-1)?.type === "goal.review") return { type: "clarify" };
    return;
  }
  if (work.clean.phase === "open") {
    const invite = events.find(e => e.type === "work.invited" && e.mention === name);
    if (invite && !events.some(e => e.type === "work.countered" && e.actor === name)) {
      return { type: "counter" };
    }
    if (await gap()) return { type: "claim", scope: "clean", generation: work.clean.generation };
    return;
  }
  for (const scope of ["clean", "workaround"] as const) {
    const item = work[scope];
    if (item.phase === "held" && item.holder === name) {
      return { type: "dispatch", scope, generation: item.generation };
    }
  }
  if (work.clean.phase === "verified" && draft?.text === broad && !draft.disputed) {
    return { type: "challenge", version: draft.version };
  }
  if (work.clean.phase === "verified" && work.workaround.phase === "open") {
    return { type: "claim", scope: "workaround", generation: work.workaround.generation };
  }
}
