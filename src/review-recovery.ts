import type { InspectionJournal } from "./inspection-journal.ts";
import type { reviewAdapter } from "./local-adapter.ts";

type Session = NonNullable<ReturnType<ReturnType<typeof reviewAdapter>["connect"]>>;
type Turn = NonNullable<ReturnType<Session["prepareRecovery"]>>;

// One instance per trusted receiver connection. No result, request handle,
// volunteer identity or decision is forwarded to any other member.
export function reviewRecovery(lookup: (reference: string) => Promise<unknown>) {
  const pending = new Map<string, Promise<unknown>>();
  return async function recover(journal: InspectionJournal, turn: Turn, choice: unknown) {
    const reference = turn.dispatch(choice);
    if (!reference || journal.pendingReview() !== reference) return false;
    let request = pending.get(reference);
    if (!request) {
      request = lookup(reference).finally(() => pending.delete(reference));
      pending.set(reference, request);
    }
    const proof = await request;
    // Another caller may already have settled the inherited operation.
    // Keep the journal as the only authority for releasing a reservation.
    return journal.acknowledgeReview(proof);
  };
}
