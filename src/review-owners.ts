import { createPublicKey, type KeyObject } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { openStore } from "./database.ts";
import { checkMember } from "./inspection-thread.ts";

interface OwnerScope {
  space: string;
  member: string;
  payer: string;
}

function validate({ space, member, payer }: OwnerScope) {
  checkMember(member);
  if (!space.trim() || !payer.trim() || space.includes("\0") || payer.includes("\0")) {
    throw new Error("Invalid owner scope");
  }
}

// Host-only trust store. Registration uses a separately provisioned key.
// A connection, a new goal and an owner signature cannot rewrite a pin.
export class ReviewOwners {
  readonly #db: DatabaseSync;

  constructor(file: string) {
    this.#db = openStore(file);
    try {
      this.#db.exec(`
        PRAGMA busy_timeout = 2000;
        PRAGMA synchronous = FULL;
        CREATE TABLE IF NOT EXISTS review_owners (
          space TEXT NOT NULL, member TEXT NOT NULL, payer TEXT NOT NULL,
          public_key BLOB NOT NULL, PRIMARY KEY(space, member)
        ) STRICT;
      `);
    } catch (error) {
      this.#db.close();
      throw error;
    }
  }

  register(scope: OwnerScope, key: KeyObject) {
    validate(scope);
    if (key.type !== "public" || key.asymmetricKeyType !== "ed25519") throw new Error("Invalid review owner key");
    const encoded = key.export({ type: "spki", format: "der" });
    this.#db.prepare(`INSERT INTO review_owners(space, member, payer, public_key)
      VALUES (?, ?, ?, ?) ON CONFLICT(space, member) DO NOTHING`)
      .run(scope.space, scope.member, scope.payer, encoded);
    return this.resolve(scope)?.equals(key) === true;
  }

  resolve(scope: OwnerScope) {
    validate(scope);
    const row = this.#db.prepare(`SELECT public_key FROM review_owners
      WHERE space=? AND member=? AND payer=?`).get(scope.space, scope.member, scope.payer);
    if (!row) return;
    if (!(row.public_key instanceof Uint8Array)) throw new Error("Invalid stored owner key");
    return createPublicKey({ key: Buffer.from(row.public_key), type: "spki", format: "der" });
  }

  close() { this.#db.close(); }
}
