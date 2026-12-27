import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { openStore } from "./database.ts";
import type { Check } from "./sandbox.ts";

interface Binding {
  owner: string;
  agent: string;
  membership: string;
  space: string;
  thread: string;
  version: number;
}

// Client-side correlation only. No command body, grant, ticket or permission to send.
export class DispatchJournal {
  readonly #db: DatabaseSync;
  readonly #key: string;

  constructor(file: string, { owner, agent, membership, space, thread, version }: Binding) {
    const parts = [owner, agent, membership, space, thread];
    if (parts.some(p => !p?.trim()) || !Number.isSafeInteger(version) || version < 1) {
      throw new Error("Invalid dispatch binding");
    }
    this.#key = JSON.stringify([...parts, version]);
    this.#db = openStore(file);
    this.#db.exec(`
      PRAGMA busy_timeout = 2000;
      PRAGMA synchronous = FULL;
      CREATE TABLE IF NOT EXISTS dispatch_ids (
        binding TEXT NOT NULL, scope TEXT NOT NULL CHECK(scope IN ('clean','workaround')),
        generation INTEGER NOT NULL CHECK(generation > 0), id TEXT NOT NULL,
        PRIMARY KEY(binding, scope, generation)
      ) STRICT;
    `);
  }

  // Repeated proposals for the same held operation must use one identity.
  prepare(scope: Check, generation: number): string {
    if (!Number.isSafeInteger(generation) || generation < 1) throw new Error("Invalid dispatch generation");
    const row = this.#db.prepare(`INSERT INTO dispatch_ids(binding, scope, generation, id) VALUES (?,?,?,?)
      ON CONFLICT(binding,scope,generation) DO UPDATE SET id=dispatch_ids.id RETURNING id`)
      .get(this.#key, scope, generation, randomUUID());
    return String(row!.id);
  }

  pending(scope: Check, generation: number): string | undefined {
    const row = this.#db.prepare("SELECT id FROM dispatch_ids WHERE binding=? AND scope=? AND generation=?")
      .get(this.#key, scope, generation);
    return row && String(row.id);
  }

  clear(scope: Check, generation: number, id: string) {
    return this.#db.prepare("DELETE FROM dispatch_ids WHERE binding=? AND scope=? AND generation=? AND id=?")
      .run(this.#key, scope, generation, id).changes === 1;
  }

  close() { this.#db.close(); }
}
