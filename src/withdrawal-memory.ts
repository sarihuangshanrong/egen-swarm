import { sameCheck } from "./check-evidence.ts";
import { currentEvidence, type CheckHistory, type CheckHistoryView } from "./check-history.ts";
import { eventNoteId, type AgentMemory } from "./memory.ts";

const topic = "withdrawn-source";
const thread = (history: string) => "withdrawal-" + history;

// The caller chooses whether to retain a reference. No status, author,
// account, or grant is stored. Only the last event can certify this version.
export function rememberWithdrawal(book: AgentMemory, view: CheckHistoryView) {
  const last = view.events.at(-1);
  if (last?.kind !== "withdraw" || currentEvidence(view).records.length) return;
  const key = thread(view.history);
  const id = "e" + view.events.length;
  if (book.rememberEvent(key, { id, message: last.previous }, topic)) return eventNoteId(key, id);
}

// A hit permits a private decision to wait on this exact proposed source.
// It is never evidence for a public reply or permission to inspect anything.
export function recallsWithdrawal(book: AgentMemory, port: Pick<ReturnType<CheckHistory["bind"]>, "head">,
  proposed: string, head = port.head()) {
  if (!head?.sequence) return false;
  const remembered = book.recallEvent(thread(head.history), "e" + head.sequence, topic);
  if (!remembered || remembered !== proposed) return false;
  const current = port.head();
  return current?.history === head.history && current.sequence === head.sequence
    && sameCheck(current.required, head.required);
}
