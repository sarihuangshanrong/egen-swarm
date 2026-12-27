import type { AgentMemory } from "./memory.ts";

// A space-wide notice, with a fresh event ID for each edit. The host provides
// the current reference, permission check and a clock shared across sessions.
export interface WindowRef {
  thread: string;
  event: string;
}

export interface ResponseWindow extends WindowRef {
  until: number;
}

type Notebook = Pick<AgentMemory, "rememberEvent" | "recallEvent">;
const topic = "team-response-window";

function validEnd(end: unknown): end is number {
  return typeof end === "number" && Number.isSafeInteger(end) && end > 0;
}

export function rememberWindow(book: Notebook, notice: ResponseWindow) {
  if (!validEnd(notice.until)) return false;
  return book.rememberEvent(notice.thread, { id: notice.event, message: String(notice.until) }, topic);
}

// A private timing hint only for a member already willing to ask a nonurgent
// question. Recheck permission and the public opening separately before sending.
export function questionTiming(options: {
  current: () => WindowRef | undefined;
  turn: number;
  read: (reference: WindowRef) => ResponseWindow | undefined;
  retain?: Notebook;
  priorOutcome?: "answered" | "unanswered";
}) {
  const { current, turn, read, retain } = options;
  const ref = current();
  if (!ref || !Number.isSafeInteger(turn) || turn < 0) return;
  const { thread, event } = ref;
  const matches = (r?: WindowRef) => r?.thread === thread && r.event === event;
  const cached = retain?.recallEvent(thread, event, topic);
  let until = Number(cached);
  if (!validEnd(until) || String(until) !== cached) {
    const notice = read({ thread, event });
    if (!matches(current())) return;
    if (!notice || !matches(notice) || !validEnd(notice.until)) return "immediate";
    until = notice.until;
    if (retain) rememberWindow(retain, notice);
  }
  if (!matches(current())) return;
  return turn + 1 < until && options.priorOutcome !== "unanswered" ? "delayed" : "immediate";
}
