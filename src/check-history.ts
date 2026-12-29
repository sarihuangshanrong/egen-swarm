import { randomUUID } from "node:crypto";
import { finding, sameCheck, type CheckResult, type CheckTarget } from "./check-evidence.ts";
import { checkMember, publicPacket } from "./inspection-thread.ts";

type Entry =
  | { author: string; kind: "report"; result: CheckResult }
  | { author: string; kind: "correct"; previous: string; result: CheckResult }
  | { author: string; kind: "withdraw"; previous: string };

export interface CheckHistoryView {
  history: string;
  required: CheckTarget;
  events: Entry[];
}

export interface HistoryHead {
  history: string;
  sequence: number;
  required: CheckTarget;
}

interface Access {
  version: string;
  mayCite: (result: CheckResult) => boolean;
  mayWithdraw: boolean;
  mayInspect: boolean;
}

// Only the host constructs this ordered history. Each correction replaces one
// active citation. Removing the correction never reactivates its predecessor.
export function currentEvidence(view: CheckHistoryView) {
  const active = new Map<string, CheckResult>();
  const retired = new Set<string>();
  for (const event of view.events) {
    if (event.kind !== "report") {
      active.delete(event.previous);
      retired.add(event.previous);
    }
    if (event.kind !== "withdraw") active.set(event.result.source, event.result);
  }
  return { records: [...active.values()], retired };
}

// A public projection for an optional private assessment. The caller must still
// check export permission. Never send local grant versions or the review key.
export function historyExcerpt(view: CheckHistoryView) {
  const { snapshot, operation, revision, target } = view.required;
  const aliases = new Map<string, number>();
  const events = view.events.map(event => {
    const { kind } = event;
    if (!aliases.has(event.author)) aliases.set(event.author, aliases.size);
    const author = aliases.get(event.author)!;
    if (kind === "withdraw") return { author, kind, previous: event.previous };
    const { source, status } = event.result;
    return { author, kind, ...(kind === "correct" && { previous: event.previous }), source, status };
  });
  return JSON.stringify({ snapshot, operation, revision, target, events });
}

// One immutable target on a trusted local host. The authority verifies source
// provenance and changes the version on departure, rejoin or grant revision.
export class CheckHistory {
  // A rebuilt log must not inherit a withdrawal from another log of equal length.
  readonly #history = randomUUID();
  readonly #required: CheckTarget;
  readonly #access: (member: string) => Access | undefined;
  readonly #events: Entry[] = [];
  readonly #active = new Map<string, { member: string; version: string; result: CheckResult }>();
  readonly #used = new Set<string>();

  constructor(required: CheckTarget, access: (member: string) => Access | undefined) {
    this.#required = publicPacket({ required, records: [] }).required;
    this.#access = access;
  }

  bind(member: string) {
    checkMember(member);
    const version = this.#access(member)?.version;
    if (!version?.trim()) throw new Error("No active grant");
    const live = () => {
      const grant = this.#access(member);
      return grant?.version === version ? grant : undefined;
    };
    const owns = (source: string) => {
      const holder = this.#active.get(source);
      return holder?.member === member && holder.version === version;
    };
    const header = (): HistoryHead => ({ history: this.#history, sequence: this.#events.length, required: { ...this.#required } });
    const matches = (head: HistoryHead) => head.history === this.#history && head.sequence === this.#events.length
      && sameCheck(head.required, this.#required);
    const active = () => Array.from(this.#active.values(), item => ({ ...item.result }));
    const retired = (source: string) => this.#used.has(source) && !this.#active.has(source);
    const read = (): CheckHistoryView | undefined => live()
      ? structuredClone({ history: this.#history, required: this.#required, events: this.#events }) : undefined;
    return {
      read,
      head: () => live() ? header() : undefined,
      // Same facts for every current member. Include both sides of a dispute.
      evidence: (source: string) => live() && typeof source === "string" && /^[A-Za-z0-9._-]{1,64}$/.test(source)
        ? { ...header(), records: active(), retired: retired(source) } : undefined,
      report: (record: CheckResult, previous?: string, expected?: HistoryHead) => {
        const result = finding(this.#required, [record]);
        const grant = live();
        if (!result || !grant || (expected && !matches(expected)) || !grant.mayCite({ ...result })
          || !live() || (expected && !matches(expected)) || this.#used.has(result.source)) return false;
        if (previous !== undefined) {
          if (!owns(previous) || !live()?.mayWithdraw) return false;
          this.#active.delete(previous);
          this.#events.push({ author: member, kind: "correct", previous, result });
        } else this.#events.push({ author: member, kind: "report", result });
        this.#active.set(result.source, { member, version, result });
        this.#used.add(result.source);
        return true;
      },
      withdraw: (previous: string) => {
        if (!live()?.mayWithdraw || !owns(previous)) return false;
        this.#active.delete(previous);
        this.#events.push({ author: member, kind: "withdraw", previous });
        return true;
      },
      // A member explicitly opts into a read. The result is private and grants
      // no right to publish. A later edit invalidates both delay and delivery.
      prepareLookup: (inspect: (target: CheckTarget) => CheckResult | undefined, always = false, expected?: HistoryHead,
        onRetired?: () => void) => {
        if (!live()?.mayInspect) return;
        const initial = header();
        if (expected && !matches(expected)) return;
        const records = active();
        if (!always && records.length) return;
        const valid = () => live()?.mayInspect && initial.sequence === this.#events.length;
        let used = false;
        return () => {
          if (used || !valid()) return;
          used = true;
          const result = inspect({ ...initial.required });
          if (!valid() || !result || !sameCheck(initial.required, result)) return;
          if (retired(result.source)) {
            // Only this caller observes the refusal, after the post-read grant and scope checks.
            onRetired?.();
            return;
          }
          const existing = records.find(record => record.source === result.source);
          if (existing && existing.status !== result.status) return;
          return finding(initial.required, existing ? records : [...records, result]);
        };
      },
    };
  }
}

// Decide locally from the public request. Only the holder of the bound port
// can prepare an inspection, and preparation alone never launches it.
export function reviewSource(port: Pick<ReturnType<CheckHistory["bind"]>, "evidence" | "prepareLookup">,
  request: HistoryHead, source: string, inspect: (target: CheckTarget) => CheckResult | undefined,
  skipEmpty = true) {
  if (typeof source !== "string" || !/^[A-Za-z0-9._-]{1,64}$/.test(source)) return;
  if (!skipEmpty || request.sequence !== 0) {
    const view = port.evidence(source);
    if (!view || view.history !== request.history || view.sequence !== request.sequence
      || !sameCheck(view.required, request.required)) return;
    if (view.records.length) {
      const result = finding(view.required, view.records);
      return result ? { kind: "cite", result } as const : { kind: "disputed" } as const;
    }
    if (view.retired) return { kind: "retired" } as const;
  }
  const run = port.prepareLookup(inspect, false, request);
  if (run) return { kind: "inspect", run } as const;
}
