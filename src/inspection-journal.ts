import { confirmedExit, exitReference, receiverPin } from "./review-exit.ts";
import { randomUUID, type KeyObject } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { finding, sameCheck, type CheckPacket, type CheckResult, type CheckTarget } from "./check-evidence.ts";
import { openStore } from "./database.ts";
import { checkMember, publicPacket } from "./inspection-thread.ts";

interface Grant {
  payer: string;
  version: string;
  ask?: boolean;
  answerScope?: boolean;
  review?: "share" | "withhold";
  localObserver?: boolean;
}

interface ReplyLink {
  revision: number;
  generation: number;
  position: "open" | "offered";
}

interface PublicQuestion extends ReplyLink {
  askedBy: string;
  answer?: { by: string; scope: "confirmed" | "changed" };
}

interface Commitment extends Grant {
  member: string;
  id: string;
  reviewAt: number;
  state: "offered" | "pending";
  afterReply?: number;
  privateRead?: true;
  admission?: string;
  expiresAt?: number;
  exited?: true;
  receiver?: string;
}

interface State {
  generation: number;
  held: Commitment | null;
  reserved: string[];
  result: CheckResult | null;
  author?: string;
  reply?: ReplyLink;
  questions?: PublicQuestion[];
  reopened?: true;
}

// Only an unstarted, conditional offer can carry the existing clarification
// into another opening. Keep the original reply and question immutable.
function dropOffer(s: State) {
  const offer = s.held;
  if (offer?.state !== "offered") return;
  if (offer.afterReply !== undefined && offer.afterReply === s.reply?.revision) s.reopened = true;
  s.held = null;
}

// The current public check takes precedence over any prior private response.
// This observation neither commits the reader nor reserves its allowance.
export function inspectionAttention(view: (CheckPacket & { commitment: unknown }) | undefined) {
  if (!view) return "uncertain";
  return view.commitment || finding(view.required, view.records) ? "wait" : "wake";
}

export type InspectionView = CheckPacket & {
  generation: number;
  author?: string;
  reopened?: true;
  commitment: { holder: string; state: Commitment["state"]; reviewAt: number; generation: number } | null;
  reply?: ReplyLink & { question?: PublicQuestion };
};

// A question about an offer never releases it. A scope answer applies only
// to that opening. Members still decide separately whether to volunteer.
export function clarificationAttention(view: InspectionView | undefined, revision: number) {
  if (!view || !view.reply || view.reply.revision !== revision) return "uncertain";
  const { generation, position, question } = view.reply;
  if (question?.answer?.scope === "changed") return "uncertain";
  if (view.commitment?.state === "pending" || finding(view.required, view.records)) return "wait";
  if (generation !== view.generation) return view.commitment ? "wait" : view.reopened ? "wake" : "uncertain";
  if (position !== (view.commitment?.state ?? "open")) return inspectionAttention(view);
  return question?.answer?.scope === "confirmed" ? "wake" : "uncertain";
}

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

function current(s: State, link: ReplyLink) {
  return !s.result && s.generation === link.generation && (s.held?.state ?? "open") === link.position;
}

// Trusted local host, one journal file per space and immutable inspection.
// The authority supplies a stable payer and a fresh version on every rejoin or
// change of grant. Never expose this store or its completion port to members.
export class InspectionJournal {
  readonly #db: DatabaseSync;
  readonly #space: string;
  readonly #packet: CheckPacket;
  readonly #grant: (member: string) => Grant | undefined;
  readonly #receiver: string | undefined;
  readonly #pendingAtOpen: string | undefined;
  readonly #now: () => number;

  constructor(file: string, space: string, packet: CheckPacket,
    grant: (member: string) => Grant | undefined, now = Date.now, receiver?: KeyObject) {
    this.#receiver = receiver && receiverPin(receiver);
    if (!space.trim()) throw new Error("Missing space");
    this.#space = space;
    this.#packet = publicPacket(packet);
    this.#grant = grant;
    // An expiry observed by a peer must also fence the old connection
    // if the local wall clock moves backwards. Sessions die with this host.
    let last = Number.MIN_SAFE_INTEGER;
    this.#now = () => {
      const time = now();
      last = Number.isSafeInteger(time) ? Math.max(time, last) : Number.MAX_SAFE_INTEGER;
      return last;
    };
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
      const initial = this.#db.prepare("SELECT scope, state FROM inspection WHERE id=1").get();
      if (initial?.scope !== scope) throw new Error("Inspection scope changed");
      // Recovery cannot displace a live delivery on this journal instance.
      // The supervisor still has to stop the earlier host before reopening.
      const { held } = JSON.parse(String(initial.state)) as State;
      if (held?.privateRead && held.state === "pending") this.#pendingAtOpen = held.id;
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
      if (held) {
        const time = this.#now();
        const expired = held.expiresAt !== undefined && (!Number.isSafeInteger(time) || time >= held.expiresAt);
        const invalid = expired || !same(held, this.#grant(held.member));
        if (held.state === "offered" && (time >= held.reviewAt || invalid)) dropOffer(s);
        // A departing reviewer cannot strand a confirmed receipt. Unknown
        // exits retain the slot regardless of the membership deadline.
        if (held.privateRead && held.exited && invalid) s.held = null;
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

  // Trusted host only. Sequence numbers come from the public thread, never
  // from a member's private judgment. Store neither prose nor a model answer.
  linkReply(revision: number, generation: number, position: ReplyLink["position"]) {
    return this.#change(s => {
      const link = { revision, generation, position };
      if (s.held?.privateRead || !Number.isSafeInteger(revision) || revision <= (s.reply?.revision ?? 0)
        || (position !== "open" && position !== "offered") || !current(s, link)
        || finding(this.#packet.required, this.#packet.records)) return false;
      s.reply = link;
      delete s.reopened;
      return true;
    });
  }

  // The receiver has separate authority from a member or enrollment signer.
  isReceiver(key: KeyObject) {
    return this.#receiver !== undefined && this.#receiver === receiverPin(key);
  }

  // Trusted enrollment channel only. Bind a replacement to the actual grant
  // and immutable target without exposing the account in the public view.
  enrollmentScope(member: string) {
    checkMember(member);
    const grant = this.#grant(member);
    if (!grant?.payer.trim() || !grant.version.trim()) throw new Error("No active grant");
    return { space: this.#space, required: { ...this.#packet.required }, member,
      payer: grant.payer, version: grant.version, ask: grant.ask === true, answerScope: grant.answerScope === true,
      ...(grant.review !== undefined && { review: grant.review }), ...(grant.localObserver === true && { localObserver: true }) };
  }

  bind(member: string, expiresAt?: number) {
    const { payer, version, review, localObserver } = this.enrollmentScope(member);
    if (expiresAt !== undefined && (!Number.isSafeInteger(expiresAt) || !review)) throw new Error("Invalid review deadline");
    const admission = expiresAt === undefined ? undefined : randomUUID();
    let expired = false;
    const live = () => {
      if (expiresAt !== undefined) {
        const now = this.#now();
        if (!Number.isSafeInteger(now) || now >= expiresAt) expired = true;
      }
      const grant = this.#grant(member);
      return !expired && same({ payer, version }, grant) && grant?.review === review;
    };
    const owns = (h: Commitment | null, id: string) =>
      h?.member === member && h.id === id && h.admission === admission
        && h.state === "offered" && same(h, { payer, version }) && live();
    const { required, records } = this.#packet;
    const view = ({ held, result, generation, reply, questions, reopened, author }: State): InspectionView => {
      const question = questions?.at(-1);
      return {
        required, records: result ? [...records, result] : records, generation,
        ...(reopened && { reopened }),
        ...(author && { author }),
        commitment: held && { holder: held.member, reviewAt: held.reviewAt, state: held.state, generation },
        ...(reply && { reply: { ...reply, ...(question?.revision === reply.revision && { question }) } }),
      };
    };
    // An independent volunteer does not need a question. A volunteer relying
    // on a specific clarification must still have that opening at commit.
    const offer = (reviewMs: number, afterReply?: number, generation?: number, privateRead = false) => this.#change(s => {
      const mode = this.#grant(member)?.review;
      if (privateRead) {
        if ((mode !== "share" && mode !== "withhold") || records.length || s.reply || !Number.isSafeInteger(generation)) return;
      } else if (mode !== undefined) return;
      const reviewAt = this.#now() + reviewMs;
      if (!Number.isSafeInteger(reviewMs) || reviewMs <= 0 || !Number.isSafeInteger(reviewAt)
        || !live() || s.held || s.result || s.reserved.includes(payer) || finding(required, records)) return;
      if (generation !== undefined && generation !== s.generation) return;
      if (afterReply !== undefined) {
        if (s.reopened && generation !== s.generation) return;
        if (clarificationAttention(view(s), afterReply) !== "wake") return;
      }
      delete s.reopened;
      s.generation++;
      s.held = { member, payer, version, reviewAt, state: "offered", id: randomUUID(), afterReply,
        ...(privateRead && { privateRead: true }), ...(admission && { admission, expiresAt }) };
      return s.held.id;
    });
    // Only this transition authorizes a launch. A lost reply remains pending.
    const launch = (id: string, privateRead: boolean) => this.#change(s => {
      if (!s.held || !!s.held.privateRead !== privateRead || !owns(s.held, id)) return;
      const mode = this.#grant(member)?.review;
      if (privateRead ? mode !== "share" && mode !== "withhold" : mode !== undefined) return;
      if (s.held.afterReply !== undefined && s.held.afterReply !== s.reply?.revision) return;
      s.held.state = "pending";
      if (privateRead && this.#receiver) s.held.receiver = this.#receiver;
      s.reserved.push(payer);
      return { ...required };
    });
    const finish = (id: string, receipt: CheckResult) => {
      const result = finding(required, [receipt]);
      // A receipt for another snapshot cannot prove this operation exited.
      if (!result) return;
      const confirmed = this.#change(s => {
        if (!s.held?.privateRead || s.held.id !== id || s.held.state !== "pending") return false;
        if (!live()) {
          s.held = null;
          return false;
        }
        s.held.exited = true;
        return true;
      });
      if (!confirmed) return;
      // Never store the private receipt or let a client replace it. A share
      // writes attribution, citation and terminal state in one transaction.
      return {
        result: { ...result },
        current: () => this.#change(s => s.held?.id === id && s.held.exited === true && live()),
        decide: (choice: "share" | "withhold") => this.#change(s => {
          const held = s.held;
          if (!held?.privateRead || !held.exited || held.id !== id || held.state !== "pending" || held.member !== member) return false;
          s.held = null;
          const active = this.#grant(member);
          if (choice !== "share" || !live() || !same(held, active) || active?.review !== "share") return false;
          s.author = member;
          s.result = result;
          return true;
        }),
      };
    };
    return {
      read: () => this.#change(s => live() ? structuredClone(view(s)) : undefined),
      // Local observation needs its own opt-in. Project the view before
      // crossing the process boundary. Ordinary reads never enable export.
      observation: () => this.#change(s => live() && review && localObserver && this.#grant(member)?.localObserver === true
        ? structuredClone(view(s)) : undefined),
      // Per-member hint only. The decision still checks the live grant.
      reviewBrief: () => this.#change(s => live() && review
        ? { view: structuredClone(view(s)), canShare: review === "share" } : undefined),
      // Host only. A fresh public volunteer needs a usable allowance.
      // Return the reference only for the inherited operation, never a
      // later read or a receipt awaiting a live member's decision.
      recoveryReference: (generation: number) => this.#change(s => {
        const h = s.held;
        if (!live() || review !== "share" || s.reserved.includes(payer) || s.generation !== generation
          || s.reply || s.result || records.length || !h?.privateRead || h.id !== this.#pendingAtOpen
          || h.state !== "pending" || !h.receiver || h.exited) return;
        return exitReference(this.#space, required, generation, h);
      }),
      questions: () => this.#change(s => live() ? structuredClone(s.questions ?? []) : undefined),
      ask: (revision: number) => this.#change(s => {
        const link = s.reply;
        const active = this.#grant(member);
        if (!same({ payer, version }, active) || active?.ask !== true
          || !link || link.revision !== revision || !current(s, link)
          || s.questions?.at(-1)?.revision === revision) return false;
        (s.questions ??= []).push({ ...link, askedBy: member });
        return true;
      }),
      answerScope: (revision: number, scope: "confirmed" | "changed") => this.#change(s => {
        const q = s.questions?.at(-1);
        const active = this.#grant(member);
        if (!same({ payer, version }, active) || active?.answerScope !== true
          || (scope !== "confirmed" && scope !== "changed") || !q || q.position !== "open"
          || q.revision !== revision || s.reply?.revision !== revision || q.answer || !current(s, q)) return false;
        q.answer = { by: member, scope };
        return true;
      }),
      volunteer: (reviewMs: number, afterReply?: number, generation?: number) => offer(reviewMs, afterReply, generation),
      release: (id: string) => this.#change(s => {
        if (!owns(s.held, id)) return false;
        dropOffer(s);
        return true;
      }),
      start: (id: string) => launch(id, false),
      // This port handles one immutable check without a linked clarification.
      // The trusted reader returns only after confirmed exit. No receipt leaves
      // the reservation unresolved, even on an exception or a host restart.
      reviewOffer: (reviewMs: number, generation: number) => offer(reviewMs, undefined, generation, true),
      inspectPrivately: (id: string, inspect: (target: CheckTarget) => CheckResult | undefined) => {
        const target = launch(id, true);
        if (!target) return;
        const receipt = inspect(target);
        if (!receipt) return;
        const review = finish(id, receipt);
        if (review) return { result: review.result, decide: review.decide };
      },
      inspectLater: (id: string, inspect: (target: CheckTarget) => Promise<CheckResult | undefined>) => {
        const target = launch(id, true);
        if (!target) return;
        // The reservation is committed before starting I/O. Never hold a
        // database transaction across the await or infer exit from failure.
        return inspect(target).then(receipt => receipt && finish(id, receipt));
      },
    };
  }

  // Recovery supervisor only, after the previous host has stopped. No
  // timeout or client disconnect can prove that an unknown read has exited.
  discardExitedReview(generation: number) {
    return this.#change(s => {
      if (s.generation !== generation || s.held?.state !== "pending"
        || s.held.id !== this.#pendingAtOpen || !s.held.privateRead || !s.held.exited) return false;
      s.held = null;
      return true;
    });
  }

  // Trusted host only. A receiver can look up a previously launched
  // operation by its opaque reference. Never expose this on a member port.
  pendingReview() {
    return this.#change(({ held, generation }) => {
      if (!held?.privateRead || held.state !== "pending" || held.exited || !held.receiver) return;
      return exitReference(this.#space, this.#packet.required, generation, held);
    });
  }

  // Recovery after stopping the original host. Recompute the exact binding
  // inside the same write transaction that releases the unknown operation.
  acknowledgeReview(proof: unknown) {
    return this.#change(s => {
      const h = s.held;
      if (!h?.privateRead || h.id !== this.#pendingAtOpen || !h.receiver || h.state !== "pending" || h.exited) return false;
      const ref = exitReference(this.#space, this.#packet.required, s.generation, h);
      if (!confirmedExit(h.receiver, ref, proof)) return false;
      s.held = null;
      return true;
    });
  }

  // Public inspections only. Private reviews require their own exit path.
  settle(id: string, result?: CheckResult) {
    return this.#change(s => {
      const h = s.held;
      if (!h || h.id !== id || h.state !== "pending" || h.privateRead) return false;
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
