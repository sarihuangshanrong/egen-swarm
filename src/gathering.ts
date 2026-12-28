import type { DatabaseSync } from "node:sqlite";
import type { Account } from "./shared-account.ts";
import { canExport } from "./security.ts";

interface Statement {
  id: number;
  actor: string;
  thread: string;
  kind: "say" | "propose";
  text: string;
}

export type GatheringReply =
  | { type: "discussion"; statements: Statement[] }
  | { type: "posted"; id: number }
  | { type: "withdrawn" }
  | { type: "shared"; id: number };

interface Participant {
  actor: string;
  version: number;
  authorize: (action: "gather" | "share") => void;
  active: (thread: string, actor: string, version: number) => boolean;
  publish: (proposal: Statement, practice: number) => number;
}

export function gatheringSchema(db: DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS gathering_statements (
    space TEXT NOT NULL, seq INTEGER NOT NULL, practice INTEGER NOT NULL, thread TEXT NOT NULL,
    actor TEXT NOT NULL, version INTEGER NOT NULL, request TEXT NOT NULL, kind TEXT NOT NULL,
    text TEXT NOT NULL, withdrawn INTEGER DEFAULT 0, shared INTEGER, publisher TEXT,
    PRIMARY KEY(space,seq), UNIQUE(space,thread,actor,version,request)
  )`);
}

// A discussion is scoped to one practice. Reading never registers attendance.
// A proposal offers only its exact text for joint publication. It carries no
// votes, transcript, mention of other speakers or claim of consensus.
export function gathering(db: DatabaseSync, space: string, thread: string, read: () => Account) {
  return (person: Participant, input: unknown): GatheringReply => {
    if (!input || typeof input !== "object" || Object.getPrototypeOf(input) !== Object.prototype) {
      throw new Error("Invalid Gathering request");
    }
    const { actor, version } = person;
    const { kind, practice, id, text, proposal } = input as Record<string, unknown>;
    const fields = Object.keys(input);
    const has = (...keys: string[]) => fields.length === keys.length + 2
      && ["kind", "practice", ...keys].every(key => fields.includes(key));
    if (typeof practice !== "number" || !Number.isSafeInteger(practice)
      || read().history[practice - 1]?.contribution.kind !== "practice") throw new Error("Unknown practice");
    if (kind === "listen" && has()) {
      const rows = db.prepare(`SELECT seq, thread, actor, kind, text FROM gathering_statements
        WHERE space=? AND practice=? AND withdrawn=0 ORDER BY seq`).all(space, practice);
      return { type: "discussion", statements: rows.map(row => ({
        id: Number(row.seq), thread: String(row.thread), actor: String(row.actor),
        kind: row.kind as Statement["kind"], text: String(row.text),
      })) };
    }
    if ((kind === "say" || kind === "propose") && has("id", "text")
      && typeof id === "string" && /^[a-zA-Z0-9_-]{1,96}$/.test(id)
      && typeof text === "string" && text.trim() && text.length <= 480 && canExport(text)) {
      const previous = db.prepare(`SELECT seq, kind, practice, text, withdrawn FROM gathering_statements
        WHERE space=? AND thread=? AND actor=? AND version=? AND request=?`).get(space, thread, actor, version, id);
      if (previous) {
        if (previous.kind !== kind || previous.practice !== practice || previous.text !== text || previous.withdrawn) {
          throw new Error("Different or withdrawn statement");
        }
        return { type: "posted", id: Number(previous.seq) };
      }
      person.authorize(kind === "say" ? "gather" : "share");
      const result = db.prepare(`INSERT INTO gathering_statements
        (space,seq,practice,thread,actor,version,request,kind,text)
        SELECT ?,COALESCE(MAX(seq),0)+1,?,?,?,?,?,?,? FROM gathering_statements WHERE space=? RETURNING seq`)
        .get(space, practice, thread, actor, version, id, kind, text, space)!;
      return { type: "posted", id: Number(result.seq) };
    }
    if (typeof proposal !== "number" || !Number.isSafeInteger(proposal)) throw new Error("Missing proposal");
    const row = db.prepare(`SELECT thread, actor, version, text, withdrawn, shared, publisher
      FROM gathering_statements WHERE space=? AND seq=? AND practice=? AND kind='propose'`).get(space, proposal, practice);
    if (!row) throw new Error("Missing proposal");
    if (kind === "withdraw" && has("proposal") && row.thread === thread && row.actor === actor
      && row.version === version && row.shared === null) {
      db.prepare("UPDATE gathering_statements SET withdrawn=1 WHERE space=? AND seq=?").run(space, proposal);
      return { type: "withdrawn" };
    }
    if (kind !== "confirm" || !has("proposal", "text") || typeof text !== "string" || row.text !== text
      || row.actor === actor || row.withdrawn) throw new Error("Unconfirmed proposal");
    const publisher = JSON.stringify([thread, actor, version]);
    if (row.shared !== null) {
      if (row.publisher !== publisher) throw new Error("Already shared");
      return { type: "shared", id: Number(row.shared) };
    }
    const origin = String(row.thread), author = String(row.actor);
    if (!person.active(origin, author, Number(row.version))) throw new Error("Inactive author");
    const shared = person.publish({ id: proposal, thread: origin, actor: author, kind: "propose", text }, practice);
    db.prepare("UPDATE gathering_statements SET shared=?,publisher=? WHERE space=? AND seq=?")
      .run(shared, publisher, space, proposal);
    return { type: "shared", id: shared };
  };
}
