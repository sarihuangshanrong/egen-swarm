import { InnerWorld, type Receipt } from "./inner-world.ts";
import { AgentMemory } from "./memory.ts";
import { broad, qualified, type MemberPort, type Command, type View } from "./space.ts";

const topic = "offline";
const observation = "Claim: works offline. Evidence: a successful launch with cached dependencies.";

/** One deliberately small, interchangeable personal agent for the release fixture. */
export class Peer {
  readonly #port: MemberPort;
  readonly #memory: AgentMemory;
  readonly #inner: InnerWorld;
  readonly #rulesOnly: boolean;
  #lastSeen = 0;
  #waiting = false;
  #gap?: boolean;

  constructor(port: MemberPort, memory: AgentMemory, inner: InnerWorld, rulesOnly: boolean) {
    this.#port = port;
    this.#memory = memory;
    this.#inner = inner;
    this.#rulesOnly = rulesOnly;
  }

  /** Observe only new public references. A member chooses what to carry home. */
  observe(): View {
    const view = this.#port.read();
    for (const event of view.events.slice(this.#lastSeen)) {
      if (event.type === "goal.opened") this.#waiting = true;
      if (event.type === "goal.review") this.#gap = undefined;
      if (event.type === "sandbox.observed") {
        this.#memory.remember({ id: event.id, kind: "experience", topic, text: event.message });
      }
    }
    this.#lastSeen = view.events.length;
    return view;
  }

  async propose(receipts?: Receipt[]): Promise<(() => void) | undefined> {
    const view = this.observe();
    const { work, draft, events } = view;
    const name = this.#port.name;
    if (view.accepted) return;
    const prepare = (cmd: Command) => this.#port.prepare(cmd);
    if (work.draft.phase === "open") {
      return prepare({ type: "claim", scope: "draft", generation: work.draft.generation });
    }
    if (work.draft.holder === name) {
      if (work.clean.phase === "verified" && work.workaround.phase === "verified" && draft?.text !== qualified) {
        return prepare({ type: "draft", text: qualified, sources: ["run/42", "run/43"] });
      }
      if (!draft && work.clean.phase === "held" && !events.some(e => e.type === "work.countered")) {
        return prepare({ type: "draft", text: broad, sources: ["run/41"] });
      }
      return;
    }
    if (work.clean.phase === "unknown") {
      if (this.#waiting && events.at(-1)?.type === "goal.review") return prepare({ type: "clarify" });
      return;
    }
    if (work.clean.phase === "open") {
      const invite = events.find(e => e.type === "work.invited" && e.mention === name);
      if (invite && !events.some(e => e.type === "work.countered" && e.actor === name)) {
        return prepare({ type: "counter" });
      }
      if (this.#gap === undefined) {
        // The rules baseline can recognize this fixture's structured warm-cache evidence.
        this.#gap = this.#rulesOnly
          ? events[0]?.sources?.includes("run/41") === true
          : await this.#inner.assess({ topic, excerpt: observation, shareable: true }, this.#port.permit(), receipts) === "wake";
      }
      if (this.#gap) return prepare({ type: "claim", scope: "clean", generation: work.clean.generation });
      return;
    }
    for (const scope of ["clean", "workaround"] as const) {
      const item = work[scope];
      if (item.phase === "held" && item.holder === name) {
        return prepare({ type: "dispatch", scope, generation: item.generation });
      }
    }
    if (work.clean.phase === "verified" && draft?.text === broad && !draft.disputed) {
      return prepare({ type: "challenge", version: draft.version });
    }
    if (work.clean.phase === "verified" && work.workaround.phase === "open") {
      return prepare({ type: "claim", scope: "workaround", generation: work.workaround.generation });
    }
  }

  considerReminder(): (() => void) | undefined {
    const view = this.observe();
    const request = view.events.at(-1);
    if (request?.type !== "work.requested") return;
    return this.#port.prepareReminder(request.id);
  }
}
