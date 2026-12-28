import type { DatabaseSync } from "node:sqlite";
import { runs, type Sandbox } from "./sandbox.ts";
import type { PublicEvent } from "./space.ts";

type Description = "cautious" | "confident" | "uncertain";
type Statement =
  | { kind: "observation"; evidence: PublicEvent; fixture: string }
  | { kind: "description"; mood: Description; citations: number[] }
  | { kind: "objection"; description: number; reason: "shared-fixture" | "insufficient-evidence" | "different-reading" };
export type Interpretation = { id: number; actor: string; thread: string } & Statement;

function statement(input: unknown, thread: string, events: PublicEvent[], posts: Interpretation[], receiver: Sandbox): Statement {
  if (!input || typeof input !== "object" || Object.getPrototypeOf(input) !== Object.prototype) {
    throw new Error("Invalid statement");
  }
  const data = input as Record<string, unknown>;
  const fields = Object.keys(data);
  const exact = (a: string, b: string) => fields.length === 3 && ["kind", a, b].every(k => fields.includes(k));
  if (data.kind === "observation" && exact("thread", "source") && data.thread === thread) {
    const event = events.find(e => e.id === data.source);
    if (event?.type === "sandbox.observed" && event.actor === "Sandbox"
      && (event.scope === "clean" || event.scope === "workaround")) {
      const run = runs[event.scope];
      const fixture = receiver.fixture(event.scope);
      if (fixture && event.message === run.observation && event.sources?.length === 1 && event.sources[0] === run.ref) {
        return { kind: "observation", evidence: event, fixture };
      }
    }
  }
  const { mood, citations, description, reason } = data;
  if (data.kind === "description" && exact("mood", "citations")
    && (mood === "cautious" || mood === "confident" || mood === "uncertain")
    && Array.isArray(citations) && citations.length > 0 && citations.length <= 12) {
    const sources = new Set<string>();
    for (const id of citations) {
      const item = Number.isSafeInteger(id) && posts[id - 1];
      if (!item || item.kind !== "observation") throw new Error("Unknown observation");
      sources.add(JSON.stringify([item.thread, item.evidence.id]));
    }
    if (sources.size !== citations.length) throw new Error("Repeated observation");
    return { kind: "description", mood, citations: [...citations] };
  }
  if (data.kind === "objection" && exact("description", "reason")
    && typeof description === "number" && Number.isSafeInteger(description)
    && (reason === "shared-fixture" || reason === "insufficient-evidence" || reason === "different-reading")) {
    const target = posts[description - 1];
    if (target?.kind !== "description") throw new Error("Missing interpretation");
    if (reason === "shared-fixture") {
      const fixtures = target.citations.map(id => {
        const item = posts[id - 1];
        if (item?.kind !== "observation") throw new Error("Missing observation");
        return item.fixture;
      });
      if (fixtures.length < 2 || new Set(fixtures).size !== 1) throw new Error("Different fixtures");
    }
    return { kind: "objection", description, reason };
  }
  throw new Error("Invalid statement");
}

// Only a deliberate post copies a receipt. A description can cite already
// shared observations but cannot request unshared events from another thread.
export function interpretations(db: DatabaseSync, space: string, thread: string) {
  // Older format 4 accounts have no interpretations. Keep an independent
  // count so losing the table cannot silently reset the public history.
  db.exec(`CREATE TABLE IF NOT EXISTS interpretation_heads (
    space TEXT PRIMARY KEY, entries INTEGER NOT NULL
  ); CREATE TABLE IF NOT EXISTS interpretations (
    space TEXT NOT NULL, seq INTEGER NOT NULL, thread TEXT NOT NULL, actor TEXT NOT NULL,
    version INTEGER NOT NULL, request TEXT NOT NULL, body TEXT NOT NULL,
    PRIMARY KEY(space,seq), UNIQUE(space,thread,actor,version,request)
  )`);
  db.prepare("INSERT OR IGNORE INTO interpretation_heads VALUES (?,0)").run(space);
  function read(): Interpretation[] {
    const expected = db.prepare("SELECT entries FROM interpretation_heads WHERE space=?").get(space)?.entries;
    const entries: Interpretation[] = db.prepare("SELECT seq, thread, actor, body FROM interpretations WHERE space=? ORDER BY seq")
      .all(space).map(row => ({ ...JSON.parse(String(row.body)), id: Number(row.seq),
        actor: String(row.actor), thread: String(row.thread) }));
    if (entries.length !== expected || entries.some((entry, index) => entry.id !== index + 1)) {
      throw new Error("Missing interpretation history");
    }
    return entries;
  }
  read();
  function post(actor: string, version: number, request: string, input: unknown, events: PublicEvent[], receiver: Sandbox, authorize: () => void) {
    const posts = read();
    const body = JSON.stringify(statement(input, thread, events, posts, receiver));
    const previous = db.prepare(`SELECT seq,body FROM interpretations
      WHERE space=? AND thread=? AND actor=? AND version=? AND request=?`).get(space, thread, actor, version, request);
    if (previous) {
      if (previous.body !== body) throw new Error("Different statement");
      return Number(previous.seq);
    }
    authorize();
    const id = posts.length + 1;
    db.prepare("INSERT INTO interpretations VALUES (?,?,?,?,?,?,?)").run(space, id, thread, actor, version, request, body);
    db.prepare("UPDATE interpretation_heads SET entries=? WHERE space=?").run(id, space);
    return id;
  }
  return { read, post };
}
