import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { finding, sameCheck, type CheckPacket, type CheckResult } from "./check-evidence.ts";
import { openStore } from "./database.ts";
import { checkMember, publicPacket } from "./inspection-thread.ts";

interface Grant {
  payer: string;
  version: string;
}

interface Commitment extends Grant {
  member: string;
  id: string;
  reviewAt: number;
  state: "offered" | "pending";
}

interface State {
  generation: number;
  held: Commitment | null;
  reserved: string[];
  result: CheckResult | null;
}

// The current public check takes precedence over any prior private response.
// This observation neither commits the reader nor reserves its allowance.
export function inspectionAttention(view: (CheckPacket & { commitment: unknown }) | undefined) {
  if (!view) return "uncertain";
  return view.commitment || finding(view.required, view.records) ? "wait" : "wake";
}

export type InspectionView = CheckPacket & {
  generation: number;
  commitment: { holder: string; state: Commitment["state"]; reviewAt: number; generation: number } | null;
};

// The host links a free-form reply to its public parent in this same journal.
// The member can defer locally without copying message text or changing the offer.
export function replyAttention(view: InspectionView | undefined, parent: InspectionView) {
  if (!view) return "uncertain";
  if (!sameCheck(view.required, parent.required)) return "uncertain";
  if (view.commitment?.state === "pending" || finding(view.required, view.records)) return "wait";
  if (parent.generation < view.generation ||
      (parent.generation === view.generation && parent.commitment && !view.commitment)) {
    return inspectionAttention(view);
  }
  return "uncertain";
}

function same(a: Grant | undefined, b: Grant | undefined) {
  return !!a && !!b && a.payer === b.payer && a.version === b.version;
}

// Trusted local host, one journal file per space and immutable inspection.
// The authority supplies a stable payer and a fresh version on every rejoin or
// change of grant. Never expose this store or its completion port to members.
export class InspectionJournal {
  readonly #db: DatabaseSync;
  readonly #packet: CheckPacket;
  readonly #grant: (member: string) => Grant | undefined;
  readonly #now: () => number;

  constructor(file: string, space: string, packet: CheckPacket,
    grant: (member: string) => Grant | undefined, now = Date.now) {
    if (!space.trim()) throw new Error("Missing space");
    this.#packet = publicPacket(packet);
    this.#grant = grant;
    this.#now = now;
    this.#db = openStore(file);
    try {
      this.#db.exec(`
        PRAGMA busy_timeout = 2000;
        PRAGMA synchronous = FULL;
        CREATE TABLE IF NOT EXISTS inspection (
          id INTEGER PRIMARY KEY CHECK(id = 1), scope TEXT NOT NULL, state TEXT NOT NULL
        ) STRICT;
      `);
      const scope = JSON.stringify([space, this.#packet]);
      this.#db.prepare("INSERT OR IGNORE INTO inspection VALUES(1, ?, ?)").run(scope,
        JSON.stringify({ generation: 0, held: null, reserved: [], result: null }));
      if (this.#db.prepare("SELECT scope FROM inspection").get()?.scope !== scope) {
        throw new Error("Inspection scope changed");
      }
    } catch (error) {
      this.close();
      throw error;
    }
  }

  #change<T>(apply: (s: State) => T) {
    this.#db.exec("BEGIN IMMEDIATE");
    try {
      const raw = String(this.#db.prepare("SELECT state FROM inspection").get()!.state);
      const s: State = JSON.parse(raw);
      // Older journals exposed no generation. Count any surviving offer as
      // the first visible generation, without resetting an unresolved read.
      if (s.generation === undefined) s.generation = s.held ? 1 : 0;
      const held = s.held;
      if (held?.state === "offered" && (this.#now() >= held.reviewAt || !same(held, this.#grant(held.member)))) {
        s.held = null;
      }
      const result = apply(s);
      const updated = JSON.stringify(s);
      if (raw !== updated) this.#db.prepare("UPDATE inspection SET state=? WHERE id=1").run(updated);
      this.#db.exec("COMMIT");
      return result;
    } catch (error) {
      this.#db.exec("ROLLBACK");
      throw error;
    }
  }

  bind(member: string) {
    checkMember(member);
    const grant = this.#grant(member);
    if (!grant?.payer.trim() || !grant.version.trim()) throw new Error("No active grant");
    const { payer, version } = grant;
    const live = () => same({ payer, version }, this.#grant(member));
    const owns = (h: Commitment | null, id: string) =>
      h?.member === member && h.id === id && h.state === "offered" && same(h, { payer, version }) && live();
    const { required, records } = this.#packet;
    return {
      read: (): InspectionView | undefined => this.#change(({ held, result, generation }) => live() ? structuredClone({
        required, records: result ? [...records, result] : records, generation,
        commitment: held && { holder: held.member, reviewAt: held.reviewAt, state: held.state, generation },
      }) : undefined),
      volunteer: (reviewMs: number) => this.#change(s => {
        const reviewAt = this.#now() + reviewMs;
        if (!Number.isSafeInteger(reviewMs) || reviewMs <= 0 || !Number.isSafeInteger(reviewAt)
          || !live() || s.held || s.result || s.reserved.includes(payer) || finding(required, records)) return;
        s.generation++;
        s.held = { member, payer, version, reviewAt, state: "offered", id: randomUUID() };
        return s.held.id;
      }),
      release: (id: string) => this.#change(s => {
        if (!owns(s.held, id)) return false;
        s.held = null;
        return true;
      }),
      // Only this transition authorizes a launch. A lost reply remains pending.
      start: (id: string) => this.#change(s => {
        if (!s.held || !owns(s.held, id)) return;
        s.held.state = "pending";
        s.reserved.push(payer);
        return { ...required };
      }),
    };
  }

  // Trusted receiver only. Call after confirmed exit, including on failure.
  settle(id: string, result?: CheckResult) {
    return this.#change(s => {
      const h = s.held;
      if (!h || h.id !== id || h.state !== "pending") return false;
      s.held = null;
      const { required, records } = this.#packet;
      const citation = result && finding(required, [result]);
      if (!same(h, this.#grant(h.member)) || !citation
        || records.some(r => r.snapshot === required.snapshot && r.source === citation.source)) return false;
      s.result = citation;
      return true;
    });
  }

  reserved(payer: string) { return this.#change(s => s.reserved.includes(payer)); }
  close() { this.#db.close(); }
}
