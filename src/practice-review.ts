import type { DatabaseSync } from "node:sqlite";
import type { Account } from "./shared-account.ts";
import { canExport } from "./security.ts";

interface Voice { thread: string; actor: string }
interface Member extends Voice {
  principal: string;
  version: number;
  active: "joined" | "paused" | "left";
}
interface Question {
  kind: "retire" | "restore";
  practice: number;
  basis: number;
  previous: number;
  text: string;
}
export interface PracticeReview extends Question {
  id: number;
  status: "pending" | "withdrawn" | "stale" | "agreed";
  assents: Voice[];
}
export type ReviewReply = { type: "review"; review: PracticeReview };

function question(input: Record<string, unknown>): Question {
  const { kind, practice, basis, previous, text } = input;
  const positive = (value: unknown): value is number =>
    typeof value === "number" && Number.isSafeInteger(value) && value > 0;
  if ((kind !== "retire" && kind !== "restore") || !positive(practice) || !positive(basis)
    || !(previous === 0 || positive(previous)) || typeof text !== "string" || !text.trim()
    || text.length > 480 || !canExport(text)) throw new Error("Invalid review");
  return { kind, practice, basis, previous, text };
}

function sameVoice(a: Voice, b: Voice) {
  return a.actor === b.actor && a.thread === b.thread;
}

export function practiceReviewsSchema(db: DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS practice_reviews (
    space TEXT NOT NULL, seq INTEGER NOT NULL, thread TEXT NOT NULL, actor TEXT NOT NULL,
    version INTEGER NOT NULL, request TEXT NOT NULL, question TEXT NOT NULL, audience TEXT NOT NULL,
    assents TEXT NOT NULL, status TEXT NOT NULL, PRIMARY KEY(space,seq),
    UNIQUE(space,thread,actor,version,request)
  )`);
}

// Thread membership and signing authority are private. A member who joined
// several goals has one voice. Pausing cannot turn absence into agreement.
export function practiceReviews(db: DatabaseSync, space: string, thread: string, members: () => Member[]) {

  function inspect(history: Account["history"]) {
    const rows = db.prepare("SELECT * FROM practice_reviews WHERE space=? ORDER BY seq").all(space);
    const basis = new Map<number, number>();
    for (const { id, contribution: item } of history) basis.set(item.kind === "practice" ? id : item.practice, id);
    const last = new Map<number, PracticeReview>();
    let snapshot: string | undefined;
    const audience = () => snapshot ??= JSON.stringify(members());
    const reviews: PracticeReview[] = rows.map(row => {
      const q = question(JSON.parse(String(row.question)));
      const review: PracticeReview = { ...q, id: Number(row.seq), status: row.status as PracticeReview["status"],
        assents: JSON.parse(String(row.assents)) };
      if (review.status === "agreed") last.set(q.practice, review);
      return review;
    });
    function current(q: Question) {
      const decision = last.get(q.practice);
      return q.basis === basis.get(q.practice) && q.previous === (decision?.id ?? 0)
        && (q.kind === "restore") === (decision?.kind === "retire");
    }
    for (const [index, review] of reviews.entries()) {
      if (review.status === "pending" && (!current(review) || rows[index]!.audience !== audience())) {
        review.status = "stale";
      }
    }
    return { reviews, last, current, audience, rows };
  }

  function act(actor: string, version: number, input: unknown, history: Account["history"], authorize: () => void): ReviewReply {
    if (!input || typeof input !== "object" || Object.getPrototypeOf(input) !== Object.prototype) {
      throw new Error("Invalid review request");
    }
    const action = input as Record<string, unknown>;
    const { reviews, current, audience, rows } = inspect(history);
    const voice = { actor, thread };
    const fields = Object.keys(action);
    const exact = (...keys: string[]) => fields.length === keys.length && keys.every(key => fields.includes(key));
    if (exact("kind", "practice", "basis", "previous", "text", "id") && typeof action.id === "string"
      && /^[a-zA-Z0-9_-]{1,96}$/.test(action.id)) {
      const q = question(action);
      const encoded = JSON.stringify(q);
      const index = rows.findIndex(r => r.thread === thread && r.actor === actor && r.version === version && r.request === action.id);
      if (index >= 0) {
        if (rows[index]!.question !== encoded) throw new Error("Different review");
        return { type: "review", review: reviews[index]! };
      }
      if (!current(q)) throw new Error("Obsolete review");
      const id = reviews.length + 1;
      const assents = [voice];
      authorize();
      db.prepare("INSERT INTO practice_reviews VALUES (?,?,?,?,?,?,?,?,?,?)")
        .run(space, id, thread, actor, version, action.id, encoded, audience(), JSON.stringify(assents), "pending");
      return { type: "review", review: { ...q, id, status: "pending", assents } };
    }
    if (typeof action.review !== "number" || !Number.isSafeInteger(action.review)) throw new Error("Missing review");
    const review = reviews[action.review - 1];
    if (!review) throw new Error("Missing review");
    if (action.kind === "withdraw" && exact("kind", "review") && sameVoice(review.assents[0]!, voice)
      && rows[action.review - 1]!.version === version && ["pending", "withdrawn"].includes(review.status)) {
      review.status = "withdrawn";
    } else if (action.kind === "agree" && exact("kind", "review", "text", "basis", "practice", "decision", "previous")
      && review.text === action.text && review.basis === action.basis && review.practice === action.practice
      && review.previous === action.previous && review.kind === action.decision) {
      if (review.assents.some(v => sameVoice(v, voice))) return { type: "review", review };
      if (review.status !== "pending") throw new Error("Closed review");
      const all: Member[] = JSON.parse(audience());
      const key = (m: Member) => JSON.stringify([m.principal, m.actor]);
      const participant = all.find(m => sameVoice(m, voice) && m.version === version && m.active === "joined");
      const heard = new Set(all.filter(m => review.assents.some(v => sameVoice(m, v))).map(key));
      if (!participant || heard.has(key(participant))) throw new Error("Duplicate or inactive member");
      authorize();
      review.assents.push(voice);
      heard.add(key(participant));
      if (all.every(m => m.active === "left" || heard.has(key(m)))) review.status = "agreed";
    } else throw new Error("Invalid review decision");
    db.prepare("UPDATE practice_reviews SET assents=?, status=? WHERE space=? AND seq=?")
      .run(JSON.stringify(review.assents), review.status, space, review.id);
    return { type: "review", review };
  }
  return { act, inspect };
}
