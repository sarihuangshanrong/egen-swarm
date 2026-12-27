import { finding } from "./check-evidence.ts";
import { currentEvidence, historyExcerpt, type CheckHistoryView } from "./check-history.ts";
import type { AttentionPermit, Decision, InnerWorld, Receipt } from "./inner-world.ts";
import { canExport } from "./security.ts";

export function historyAttention(view: CheckHistoryView): Decision {
  const { records } = currentEvidence(view);
  if (!records.length) return "wake";
  return finding(view.required, records) ? "wait" : "uncertain";
}

// Export consent is separate from membership and permission to read a check.
// The histories are append-only, so any edit changes the ordered excerpt.
export async function reviewHistory(read: () => CheckHistoryView | undefined, approved: (excerpt: string) => boolean,
  inner: InnerWorld, permit: AttentionPermit, receipts: Receipt[]): Promise<Decision> {
  const view = read();
  if (!view || !permit.valid()) return "uncertain";
  const excerpt = historyExcerpt(view);
  const { operation, revision, target, snapshot } = view.required;
  if (![operation, revision, target, snapshot, excerpt].every(canExport) || !approved(excerpt)) {
    permit.blocked();
    return "uncertain";
  }
  const valid = () => {
    const current = read();
    return !!current && current.history === view.history && permit.valid()
      && historyExcerpt(current) === excerpt && approved(excerpt);
  };
  return inner.assess({ topic: "history", excerpt, shareable: true },
    { valid, reserve: backend => valid() && permit.reserve(backend), blocked: () => permit.blocked() },
    receipts, "history");
}
