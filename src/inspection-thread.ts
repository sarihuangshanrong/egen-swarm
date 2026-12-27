import { finding, type CheckPacket, type CheckResult, type CheckTarget } from "./check-evidence.ts";

function publicTarget({ snapshot, operation, revision, target }: CheckTarget): CheckTarget {
  if (![snapshot, operation, revision, target].every(field => typeof field === "string" && field.trim())) {
    throw new Error("Invalid inspection target");
  }
  return { snapshot, operation, revision, target };
}

export function publicPacket(packet: CheckPacket): CheckPacket {
  // Copy only the evidence schema. A private assessment may have extra fields
  // even when the caller supplies a structurally compatible TypeScript value.
  const required = publicTarget(packet.required);
  const records = packet.records.map(row => {
    const record = finding(publicTarget(row), [row]);
    if (!record) throw new Error("Invalid inspection record");
    return record;
  });
  return { required, records };
}

export function checkMember(name: string) {
  if (typeof name !== "string" || !/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,47}$/u.test(name)) {
    throw new Error("Invalid member");
  }
}

interface Offer {
  member: string;
  reviewAt: number;
  running: boolean;
  valid: () => boolean;
}

interface Binding {
  name: string;
  active: () => boolean;
  allowed: () => boolean;
  inspect: (scope: CheckTarget) => Promise<CheckResult | undefined>;
}

/**
 * One trusted local thread for one immutable archive target. The host supplies
 * version-bound membership checks and the owner's budgeted read. A member
 * chooses whether to offer, start or withdraw. Nobody is queued as successor.
 */
export class InspectionThread {
  readonly #packet: CheckPacket;
  readonly #now: () => number;
  readonly #reviewMs: number;
  #offer?: Offer;

  constructor(packet: CheckPacket, reviewMs: number, now = () => performance.now()) {
    if (!Number.isSafeInteger(reviewMs) || reviewMs <= 0) throw new Error("Invalid review interval");
    this.#packet = publicPacket(packet);
    this.#now = now;
    this.#reviewMs = reviewMs;
  }

  #current() {
    const offer = this.#offer;
    // Withdrawal or review can reopen an unstarted offer. Once started,
    // await the local reader's terminal outcome even if authority has ended.
    if (offer && !offer.running && (!offer.valid() || this.#now() >= offer.reviewAt)) this.#offer = undefined;
    return this.#offer;
  }

  view() {
    const offer = this.#current();
    return {
      ...structuredClone(this.#packet),
      commitment: offer ? { holder: offer.member, reviewAt: offer.reviewAt,
        state: offer.running ? "reading" : "offered" } : null,
    };
  }

  // Host-only binding. No caller-supplied identity on offer or execution.
  bind({ name, active, allowed, inspect }: Binding) {
    checkMember(name);
    let left = false;
    const live = () => !left && active();
    const valid = () => live() && allowed();
    return {
      read: () => live() ? this.view() : undefined,
      leave: () => { left = true; },
      volunteer: () => {
        const { required, records } = this.#packet;
        if (!valid() || this.#current() || finding(required, records)) return;
        const offer: Offer = { member: name, reviewAt: this.#now() + this.#reviewMs, running: false, valid };
        this.#offer = offer;
        return {
          release: () => {
            if (this.#current() !== offer || offer.running) return false;
            this.#offer = undefined;
            return true;
          },
          start: async () => {
            if (this.#current() !== offer || offer.running) return false;
            offer.running = true;
            try {
              const result = await inspect({ ...required });
              if (!result || !valid()) return false;
              const citation = finding(required, [result]);
              if (!citation || records.some(r => r.snapshot === citation.snapshot && r.source === citation.source)) return false;
              records.push(citation);
              return true;
            } finally {
              if (this.#offer === offer) this.#offer = undefined;
            }
          },
        };
      },
    };
  }
}
