import type { DatabaseSync } from "node:sqlite";
import { openStore } from "./database.ts";

export const kinds = [
  "skill", "method", "relationship", "impression", "consensus", "experience", "business",
] as const;

export interface Note {
  /** Stable, opaque identity of this observation within one membership. */
  id: string;
  kind: typeof kinds[number];
  topic: string;
  text: string;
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

  forget(id: string): boolean {
    return this.#db.prepare(`
      UPDATE notes SET kind=NULL, topic=NULL, body=NULL
      WHERE partition=? AND id=? AND body IS NOT NULL
    `).run(this.#partition, id).changes === 1;
  }

  recall(topic: string, contains = "", limit = 16): Note[] {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error("Invalid recall limit");
    return this.#db.prepare(`
      SELECT id, kind, topic, body AS text FROM notes
      WHERE partition=? AND topic=? AND instr(lower(body),lower(?))>0
      ORDER BY seq DESC LIMIT ?
    `).all(this.#partition, topic, contains, limit).map(row => ({
      id: String(row.id), kind: row.kind as Note["kind"], topic: String(row.topic), text: String(row.text),
    }));
  }

  /** Freeze a bounded projection for a single private turn. Omission never deletes a note. */
  snapshot(topic: string, budget = 1200): string {
    if (!Number.isInteger(budget) || budget < 2 || budget > 8192) throw new Error("Invalid context budget");
    const entries: Pick<Note, "kind" | "text">[] = [];
    for (const { kind, text } of this.recall(topic)) {
      const next = { kind, text };
      if (JSON.stringify([...entries, next]).length <= budget) entries.push(next);
    }
    return JSON.stringify(entries);
  }

  close(): void {
    this.#db.close();
  }
}
