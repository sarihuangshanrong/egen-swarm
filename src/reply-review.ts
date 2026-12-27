import { sameCheck } from "./check-evidence.ts";
import type { AttentionPermit, Decision, InnerWorld, Receipt } from "./inner-world.ts";
import { clarificationAttention, replyAttention, type InspectionView } from "./inspection-journal.ts";
import { canExport } from "./security.ts";

// One trusted host read within a single inspection and member binding.
// A new public edit must receive a new event revision even if its text is unchanged.
export interface ReplyTurn {
  view: InspectionView;
  parent: InspectionView;
  revision: string;
  text: string;
  shareable: boolean;
}

export function replyExcerpt({ view, text }: ReplyTurn) {
  const { operation, revision, target } = view.required;
  return JSON.stringify({ operation, revision, target, position: view.commitment ? "held" : "open", reply: text });
}

// An optional private assessment, never an offer, release, public reply or command.
export async function reviewReply(read: () => ReplyTurn | undefined, thread: string, inner: InnerWorld,
  permit: AttentionPermit, receipts?: Receipt[]): Promise<Decision> {
  if (!permit.valid()) return "uncertain";
  const turn = read();
  if (!turn) return "uncertain";
  const { parent, revision, text, shareable } = turn;
  const view = structuredClone(turn.view);
  if (view.reply) {
    if (String(view.reply.revision) !== revision || !sameCheck(view.required, parent.required)) return "uncertain";
    if (view.reply.question) return clarificationAttention(view, view.reply.revision);
  }
  const local = replyAttention(view, parent);
  if (local !== "uncertain") return local;
  if (!thread.trim() || !revision.trim() || !text.trim() || !samePosition(view, parent)) return "uncertain";

  const excerpt = replyExcerpt(turn);
  const held = !!view.commitment;
  const valid = () => {
    if (!permit.valid()) return false;
    const current = read();
    return !!current && current.revision === revision && current.shareable === shareable
      && current.view.reply?.revision === view.reply?.revision && !current.view.reply?.question
      && samePosition(view, current.view) && samePosition(view, current.parent)
      && replyAttention(current.view, current.parent) === "uncertain" && replyExcerpt(current) === excerpt;
  };
  const { operation, revision: version, target } = view.required;
  const approved = shareable === true && [operation, version, target, text].every(canExport);
  const answer = await inner.assess({ thread, topic: "handoff", excerpt, shareable: approved },
    { valid, reserve: backend => valid() && permit.reserve(backend), blocked: () => permit.blocked() },
    receipts, "handoff");
  // An interpretation cannot close an open gap or displace a current holder.
  return valid() && answer === (held ? "wait" : "wake") ? answer : "uncertain";
}

function samePosition(a: InspectionView, b: InspectionView) {
  return a.generation === b.generation && a.commitment?.state === b.commitment?.state
    && sameCheck(a.required, b.required)
    && a.commitment?.holder === b.commitment?.holder;
}
