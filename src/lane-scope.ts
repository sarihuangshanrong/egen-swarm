import type { Note } from "./memory.ts";

export interface LaneScope {
  id: string;
  lane: string;
  revision: number;
  clean: boolean;
}

type Receipt = Pick<LaneScope, "lane" | "revision">;
const key = (r: Receipt) => JSON.stringify([r.lane, r.revision]);

/** One already authorized snapshot. Never carry its contents into another membership. */
export class LaneCatalog {
  readonly #byId = new Map<string, Readonly<LaneScope>>();
  readonly #byRevision = new Map<string, Readonly<LaneScope>>();

  constructor(records: readonly LaneScope[]) {
    for (const { id, lane, revision, clean } of records) {
      const record = Object.freeze({ id, lane, revision, clean });
      if (!id.trim() || !lane.trim() || !Number.isSafeInteger(revision) || revision < 1
        || typeof clean !== "boolean" || this.#byId.has(id) || this.#byRevision.has(key(record))) {
        throw new Error("Invalid or ambiguous lane definition");
      }
      this.#byId.set(id, record);
      this.#byRevision.set(key(record), record);
    }
  }

  /** Only public records supply coverage. A remembered ID is a hint, never authority. */
  resolve(receipt: Receipt, notes: readonly Note[] = []) {
    let outdated = false;
    for (const note of notes) {
      if (note.kind !== "method" || note.topic !== receipt.lane) continue;
      const candidate = this.#byId.get(note.id);
      if (candidate && candidate.lane === receipt.lane && candidate.revision === receipt.revision) {
        return { scope: candidate, reference: "matched" } as const;
      }
      outdated = true;
    }
    const scope = this.#byRevision.get(key(receipt));
    if (!scope) return;
    return { scope, reference: outdated ? "outdated" : "absent" } as const;
  }
}
