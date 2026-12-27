import type { InspectionView } from "./inspection-journal.ts";
import { finding, sameCheck } from "./check-evidence.ts";
import { questionTiming, type ResponseWindow } from "./response-window.ts";

export interface PublicTurn {
  thread: string;
  view: InspectionView;
  members: string[];
  turn: number;
  notice: ResponseWindow;
}

// One member, one revision. The caller opts into asking and volunteering
// separately. The timing decision stays in this process, even when it waits.
export function prepareQuestion(initial: PublicTurn, options: {
  willing: boolean;
  useNotice: boolean;
  priorOutcome?: "answered" | "unanswered";
  reconsider?: boolean;
}) {
  const link = initial.view.reply;
  if (!options.willing || !link || link.question || initial.view.generation !== link.generation
    || (initial.view.commitment?.state ?? "open") !== link.position) return;
  const { revision, generation, position } = link;
  const { turn, thread } = initial;
  const notice = { ...initial.notice };
  const required = { ...initial.view.required };
  if (!thread.trim() || finding(required, initial.view.records)) return;
  const members = [...initial.members];
  const decide = (window: ResponseWindow) => questionTiming({ current: () => window,
    read: () => window, turn, priorOutcome: options.priorOutcome });
  const timing = options.useNotice ? decide(notice) : "immediate";
  let spent = false;
  return (next: PublicTurn) => {
    const { view } = next;
    if (spent || !timing || next.thread !== thread || !sameCheck(required, view.required)
      || finding(required, view.records) || view.reply?.revision !== revision || view.reply.question
      || view.generation !== generation || (view.commitment?.state ?? "open") !== position
      || !Number.isSafeInteger(next.turn) || next.turn < turn || next.turn > turn + 1) return;
    const departure = options.reconsider && members.some(name => !next.members.includes(name));
    if (timing === "delayed" && next.turn === turn && !departure) {
      if (next.notice.thread !== notice.thread || next.notice.event === notice.event
        || decide(next.notice) !== "immediate") return;
    }
    spent = true;
    return { type: "ask", revision } as const;
  };
}

// The journal verifies the same facts in the transaction that creates the
// offer. An unanswered question about a continuing commitment cannot transfer it.
export function proposeInspection(view: InspectionView, willing: boolean) {
  const link = view.reply;
  if (!willing || !link || view.commitment || (!view.reopened && view.generation !== link.generation)
    || finding(view.required, view.records)) return;
  if (link.position === "open" && link.question?.answer?.scope !== "confirmed") return;
  return { type: "volunteer", revision: link.revision,
    ...(view.reopened && { generation: view.generation }) } as const;
}

// Keep the handle in this process only. A returning client can decline its
// own unstarted offer after a fresh read. Silence leaves normal expiry intact.
export function prepareOfferRelease(member: string, id: string, initial: InspectionView) {
  const held = initial.commitment;
  if (!id || !held || held.holder !== member || held.state !== "offered") return;
  const { generation } = held;
  const required = { ...initial.required };
  return (view: InspectionView, willing: boolean) => {
    const current = view.commitment;
    if (willing && current?.state === "offered" && current.holder === member
      && current.generation === generation && sameCheck(required, view.required)) {
      return { type: "release", id } as const;
    }
  };
}

// No invitation or standing role is required. This decision concerns one
// immutable check only. The private result needs a separate decision.
export function offerReview(view: InspectionView, willing: boolean,
  intent?: { publicResultOnly: boolean; canShare: boolean }) {
  if (intent?.publicResultOnly && !intent.canShare) return;
  if (!willing || view.reply || view.commitment || view.records.length) return;
  return { type: "offer", generation: view.generation } as const;
}

// A private request to check terminal status carries no duty to read or post.
export function recoveryInterest(input: { view: InspectionView; canShare: boolean; turn: string }, willing: boolean) {
  const { view, turn } = input;
  const lookup = willing && input.canShare && view.commitment?.state === "pending"
    && !view.reply && !view.records.length;
  return { turn, type: lookup ? "lookup" : "wait" } as const;
}

// Keep only a private observation. A slot reopening after another request
// does not establish who caused it or predict the next receiver response.
export function retryObservation(first: InspectionView, next: InspectionView, after: InspectionView) {
  const held = first.commitment;
  if (held?.state !== "pending" || held.generation !== first.generation || !Number.isSafeInteger(first.generation)) return;
  for (const view of [first, next, after]) {
    const current = view.commitment;
    if (view.generation !== first.generation || !sameCheck(first.required, view.required)
      || view.records.length || view.reply || view.author) return;
    if (current !== null && (current?.state !== "pending" || current.holder !== held.holder
      || current.reviewAt !== held.reviewAt || current.generation !== first.generation)) return;
  }
  if (!next.commitment) return;
  return after.commitment ? "pending" : "reopened";
}

// A second turn must still describe the original pending check. This hint
// affects interest only. Dispatch will check the live grant and operation.
export function retryInterest(first: InspectionView, input: Parameters<typeof recoveryInterest>[0],
  willing: boolean, policy: "direct" | "experience", prior?: string) {
  const same = retryObservation(first, input.view, input.view) === "pending";
  return recoveryInterest(input, willing && same && (policy === "direct" || prior === "reopened"));
}
