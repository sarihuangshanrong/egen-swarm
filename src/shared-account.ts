import type { DatabaseSync } from "node:sqlite";
import { practiceReviews, practiceReviewsSchema, type PracticeReview } from "./practice-review.ts";
import { interpretations, type Interpretation } from "./interpretations.ts";
import { gathering, gatheringSchema } from "./gathering.ts";
import { canExport } from "./security.ts";
import type { PublicEvent } from "./space.ts";

export type Contribution =
  | { kind: "practice"; text: string; thread: string; source: string }
  | { kind: "reservation" | "use"; text: string; thread: string; source: string; practice: number };

interface Entry {
  id: number;
  thread: string;
  actor: string;
  coauthor?: { actor: string; thread: string };
  contribution: Contribution;
  evidence: PublicEvent;
}

export interface Account {
  purpose: string;
  history: Entry[];
  reviews: PracticeReview[];
  interpretations: Interpretation[];
  practices: { id: number; retiredBy?: number; reservations: number[]; goalsSinceUse: number }[];
}

function publicText(text: unknown): text is string {
  return typeof text === "string" && text.length <= 480 && !!text.trim() && canExport(text);
}

function contribution(input: unknown, thread: string): Contribution {
  if (!input || typeof input !== "object" || Object.getPrototypeOf(input) !== Object.prototype) {
    throw new Error("Invalid contribution");
  }
  const { kind, text, source, practice, thread: origin } = input as Record<string, unknown>;
  const size = Object.keys(input).length;
  if (origin === thread && publicText(text) && typeof source === "string" && /^e[1-9][0-9]*$/.test(source)) {
    if (kind === "practice" && size === 4) return { kind, text, thread, source };
    if ((kind === "reservation" || kind === "use") && size === 5
      && typeof practice === "number" && Number.isSafeInteger(practice) && practice > 0) {
      return { kind, text, thread, source, practice };
    }
  }
  throw new Error("Invalid contribution");
}

// A stopped version 3 store predates practice reviews. Bring its schema
// forward only on a separate upgrade copy. Never reset a missing live table.
export function initializeDiscussions(db: DatabaseSync) {
  practiceReviewsSchema(db);
  gatheringSchema(db);
}

export function checkAccountSchema(db: DatabaseSync) {
  const exists = db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?");
  for (const table of ["organizations", "organization_goals", "contributions", "gathering_statements", "practice_reviews"]) {
    if (!exists.get(table)) throw new Error("Missing room data");
  }
}

// All methods run inside the caller's room transaction. The organization
// has no clock, grant, scheduler or power to carry a member into a new goal.
export function sharedAccount(db: DatabaseSync, space: string, thread: string,
  purpose: string, roster: string, creating: boolean, members: Parameters<typeof practiceReviews>[3]) {
  if (!publicText(purpose)) throw new Error("Invalid purpose");
  if (!creating || db.prepare("SELECT 1 FROM rooms WHERE json_extract(checkpoint,'$.format')=4 LIMIT 1").get()) {
    checkAccountSchema(db);
  } else initializeDiscussions(db);
  db.exec(`
    CREATE TABLE IF NOT EXISTS organizations (
      space TEXT PRIMARY KEY, purpose TEXT NOT NULL, roster TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS organization_goals (
      seq INTEGER PRIMARY KEY, space TEXT NOT NULL, thread TEXT NOT NULL, UNIQUE(space, thread)
    );
    CREATE TABLE IF NOT EXISTS contributions (
      space TEXT NOT NULL, seq INTEGER NOT NULL, thread TEXT NOT NULL, actor TEXT NOT NULL,
      version INTEGER NOT NULL, request TEXT NOT NULL, body TEXT NOT NULL, evidence TEXT NOT NULL,
      PRIMARY KEY(space, seq), UNIQUE(space, thread, actor, version, request)
    );
  `);
  if (creating) {
    db.prepare("INSERT OR IGNORE INTO organizations VALUES (?,?,?)").run(space, purpose, roster);
    db.prepare("INSERT INTO organization_goals(space,thread) VALUES (?,?)").run(space, thread);
  }
  const registered = db.prepare(`SELECT purpose, roster FROM organizations
    JOIN organization_goals USING(space) WHERE space=? AND thread=?`).get(space, thread);
  if (registered?.purpose !== purpose || registered.roster !== roster) throw new Error("Different organization");

  const statements = interpretations(db, space, thread);
  const review = practiceReviews(db, space, thread, members);
  function read(): Account {
    const goals = db.prepare("SELECT thread FROM organization_goals WHERE space=? ORDER BY seq")
      .all(space).map(row => String(row.thread));
    const history: Entry[] = db.prepare(`SELECT seq, thread, actor, body, evidence FROM contributions
      WHERE space=? ORDER BY seq`).all(space).map(row => {
        const { coauthor, ...contribution } = JSON.parse(String(row.body));
        return { id: Number(row.seq), thread: String(row.thread), actor: String(row.actor),
          ...(coauthor && { coauthor }), contribution, evidence: JSON.parse(String(row.evidence)) };
      });
    const ages = new Map(goals.map((goal, i) => [goal, goals.length - i - 1]));
    const practices = new Map<number, Account["practices"][number]>();
    for (const { id, thread, contribution: item } of history) {
      const age = ages.get(thread)!;
      if (item.kind === "practice") practices.set(id, { id, reservations: [], goalsSinceUse: age });
      else {
        const practice = practices.get(item.practice)!;
        if (item.kind === "reservation") practice.reservations.push(id);
        else practice.goalsSinceUse = Math.min(practice.goalsSinceUse, age);
      }
    }
    const { reviews, last } = review.inspect(history);
    for (const [id, decision] of last) {
      if (decision.kind === "retire") practices.get(id)!.retiredBy = decision.id;
    }
    return { purpose, history, reviews, interpretations: statements.read(), practices: [...practices.values()].sort((a, b) =>
      Number(!!a.retiredBy) - Number(!!b.retiredBy) || a.goalsSinceUse - b.goalsSinceUse) };
  }

  function share(actor: string, version: number, request: string, input: unknown,
    events: PublicEvent[], authorize: () => void, original?: Entry, coauthor?: Entry["coauthor"]) {
    const item = contribution(input, original?.thread ?? thread);
    const body = JSON.stringify({ ...item, coauthor });
    const previous = db.prepare(`SELECT seq, body FROM contributions
      WHERE space=? AND thread=? AND actor=? AND version=? AND request=?`).get(space, thread, actor, version, request);
    if (previous) {
      if (previous.body !== body) throw new Error("Different contribution");
      return Number(previous.seq);
    }
    const evidence = original?.evidence ?? events.find(event => event.id === item.source);
    if (!evidence || !canExport(evidence.message)) throw new Error("Missing public evidence");
    const { history, practices } = read();
    if (item.kind === "use" && practices.find(p => p.id === item.practice)?.retiredBy) {
      throw new Error("Retired practice");
    }
    if (item.kind !== "practice" && history[item.practice - 1]?.contribution.kind !== "practice") {
      throw new Error("Unknown practice");
    }
    authorize();
    const id = history.length + 1;
    db.prepare("INSERT INTO contributions VALUES (?,?,?,?,?,?,?,?)")
      .run(space, id, thread, actor, version, request, body, JSON.stringify(evidence));
    return id;
  }
  const discuss = gathering(db, space, thread, read);
  // A joint reservation refers to the practice's original public citation.
  // The discussion and the authorizing thread are separate from that source.
  function publish(actor: string, version: number, proposal: { id: number; actor: string; thread: string; text: string },
    practice: number, authorize: () => void) {
    const original = read().history[practice - 1]!;
    return share(actor, version, "@" + proposal.id, {
      kind: "reservation", thread: original.thread, practice, text: proposal.text, source: original.evidence.id,
    }, [], authorize, original, { actor: proposal.actor, thread: proposal.thread });
  }
  const consider = (actor: string, version: number, input: unknown, authorize: () => void) =>
    review.act(actor, version, input, read().history, authorize);
  return { read, share, discuss, publish, consider, interpret: statements.post };
}
