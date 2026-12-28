import { createHash } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { openStore } from "./database.ts";

export const kinds = [
  "skill", "method", "relationship", "impression", "consensus", "experience", "business",
] as const;

export type Belief = "support" | "skeptical" | "undecided";

export interface Note {
  /** Stable, opaque identity of this observation within one membership. */
  id: string;
  kind: typeof kinds[number];
  topic: string;
  text: string;
}

// Event numbers are local to a thread. Preserve the original offline fixture's
// IDs so replay still encounters its existing notes and deletion markers.
function eventPrefix(thread: string) {
  if (typeof thread !== "string" || !/^[\p{L}\p{N}_.-]{1,96}$/u.test(thread)) throw new Error("Invalid thread");
  // Keep the opaque ID bounded even for long Unicode thread names.
  return thread === "offline" ? "" : "event/" + createHash("sha256").update(thread).digest("hex") + "/";
}

export function eventNoteId(thread: string, event: string) {
  if (typeof event !== "string" || !/^e[1-9]\d{0,15}$/.test(event)) throw new Error("Invalid event reference");
  return eventPrefix(thread) + event;
}

/** An agent-side notebook. Give a member only its own bound instance. */
export class AgentMemory {
  readonly #db: DatabaseSync;
  readonly #partition: string;

  constructor(file: string, identity: { owner: string; agent: string; space: string; membership: string }) {
    const parts = [identity.owner, identity.agent, identity.space, identity.membership];
    if (parts.some(p => !p?.trim())) throw new Error("Incomplete memory identity");
    this.#partition = JSON.stringify(parts);
    this.#db = openStore(file);
    this.#db.exec(`
      PRAGMA busy_timeout = 2000;
      CREATE TABLE IF NOT EXISTS notes (
        seq INTEGER PRIMARY KEY, partition TEXT NOT NULL, id TEXT NOT NULL,
        kind TEXT, topic TEXT, body TEXT, UNIQUE(partition, id)
      );
      CREATE INDEX IF NOT EXISTS recall ON notes(partition, topic, seq);
      CREATE TABLE IF NOT EXISTS private_beliefs (
        partition TEXT NOT NULL, practice INTEGER NOT NULL, view TEXT NOT NULL,
        PRIMARY KEY(partition, practice)
      );
      CREATE TABLE IF NOT EXISTS exploration_windows (
        partition TEXT NOT NULL, window TEXT NOT NULL, spent INTEGER NOT NULL,
        PRIMARY KEY(partition, window)
      );
    `);
  }

  remember({ id, kind, topic, text }: Note): boolean {
    if (!kinds.includes(kind) || !id.trim() || !topic.trim() || !text.trim()
      || id.length > 160 || topic.length > 128 || text.length > 2048) {
      throw new Error("Invalid memory entry");
    }
    // Replaying an old event must never restore an explicitly forgotten memory.
    return this.#db.prepare(`
      INSERT INTO notes(partition, id, kind, topic, body) VALUES (?,?,?,?,?)
      ON CONFLICT(partition, id) DO NOTHING
    `).run(this.#partition, id, kind, topic, text).changes === 1;
  }

  rememberEvent(thread: string, event: { id: string; message: string }, topic: string) {
    return this.remember({ id: eventNoteId(thread, event.id), kind: "experience", topic, text: event.message });
  }

  /** Explicit recall of one public reference, independent of the recent-note limit. */
  recallEvent(thread: string, event: string, topic: string): string | undefined {
    const row = this.#db.prepare(`
      SELECT body FROM notes WHERE partition=? AND id=? AND topic=? AND kind='experience'
    `).get(this.#partition, eventNoteId(thread, event), topic);
    return typeof row?.body === "string" ? row.body : undefined;
  }

  forget(id: string): boolean {
    return this.#db.prepare(`
      UPDATE notes SET kind=NULL, topic=NULL, body=NULL
      WHERE partition=? AND id=? AND body IS NOT NULL
    `).run(this.#partition, id).changes === 1;
  }

  recall(topic: string, contains = "", limit = 16, thread?: string): Note[] {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error("Invalid recall limit");
    // Restrict automatic event references before limiting results. An agent
    // can still recall across threads explicitly and carry methods forward.
    const pattern = thread === undefined ? null : eventPrefix(thread) + "e[1-9]*";
    return this.#db.prepare(`
      SELECT id, kind, topic, body AS text FROM notes
      WHERE partition=? AND topic=? AND instr(lower(body),lower(?))>0
        AND (? IS NULL OR kind <> 'experience' OR id GLOB ?
          OR (id NOT GLOB 'event/*' AND (id NOT GLOB 'e[1-9]*'
            OR substr(id, 2) GLOB '*[^0-9]*' OR length(id) > 17)))
      ORDER BY seq DESC LIMIT ?
    `).all(this.#partition, topic, contains, pattern, pattern, limit).map(row => ({
      id: String(row.id), kind: row.kind as Note["kind"], topic: String(row.topic), text: String(row.text),
    }));
  }

  /** Freeze a bounded projection for a single private turn. Omission never deletes a note. */
  snapshot(topic: string, budget = 1200, thread?: string): string {
    if (!Number.isInteger(budget) || budget < 2 || budget > 8192) throw new Error("Invalid context budget");
    const entries: Pick<Note, "kind" | "text">[] = [];
    for (const { kind, text } of this.recall(topic, "", 16, thread)) {
      const next = { kind, text };
      if (JSON.stringify([...entries, next]).length <= budget) entries.push(next);
    }
    return JSON.stringify(entries);
  }

  // These entries never enter automatic memory recall or a provider snapshot.
  belief(practice: number): Belief | undefined {
    if (!Number.isSafeInteger(practice) || practice < 1) throw new Error("Invalid practice");
    return this.#db.prepare("SELECT view FROM private_beliefs WHERE partition=? AND practice=?")
      .get(this.#partition, practice)?.view as Belief | undefined;
  }

  reviseBelief(practice: number, view: Belief | undefined) {
    if (!Number.isSafeInteger(practice) || practice < 1) throw new Error("Invalid practice");
    if (view === undefined) {
      this.#db.prepare("DELETE FROM private_beliefs WHERE partition=? AND practice=?").run(this.#partition, practice);
      return;
    }
    if (!["support", "skeptical", "undecided"].includes(view)) throw new Error("Invalid belief");
    this.#db.prepare(`INSERT INTO private_beliefs VALUES (?,?,?)
      ON CONFLICT(partition,practice) DO UPDATE SET view=excluded.view`).run(this.#partition, practice, view);
  }

  // Only the owner-side adapter supplies the window identity and ceiling.
  // Reserve before invoking a local exercise, including one that later fails.
  reserveExploration(window: string, limit: number) {
    if (!window.trim() || window.length > 128 || !Number.isSafeInteger(limit) || limit < 0) {
      throw new Error("Invalid exploration budget");
    }
    return limit > 0 && this.#db.prepare(`INSERT INTO exploration_windows VALUES (?,?,1)
      ON CONFLICT(partition,window) DO UPDATE SET spent=spent+1 WHERE spent<?`)
      .run(this.#partition, window, limit).changes === 1;
  }

  close(): void {
    this.#db.close();
  }
}
