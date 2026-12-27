import { finding, sameCheck, type CheckResult, type CheckTarget } from "./check-evidence.ts";
import { checkMember, publicPacket } from "./inspection-thread.ts";

type Entry =
  | { author: string; kind: "report"; result: CheckResult }
  | { author: string; kind: "correct"; previous: string; result: CheckResult }
  | { author: string; kind: "withdraw"; previous: string };

export interface CheckHistoryView {
  required: CheckTarget;
  events: Entry[];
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
  readonly #required: CheckTarget;
  readonly #access: (member: string) => Access | undefined;
  readonly #events: Entry[] = [];
  readonly #active = new Map<string, { member: string; version: string }>();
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
    const read = (): CheckHistoryView | undefined => live()
      ? structuredClone({ required: this.#required, events: this.#events }) : undefined;
    return {
      read,
      report: (record: CheckResult, previous?: string) => {
        const result = finding(this.#required, [record]);
        if (!result || !live()?.mayCite({ ...result }) || this.#used.has(result.source)) return false;
        if (previous !== undefined) {
          if (!owns(previous) || !live()?.mayWithdraw) return false;
          this.#active.delete(previous);
          this.#events.push({ author: member, kind: "correct", previous, result });
        } else this.#events.push({ author: member, kind: "report", result });
        this.#active.set(result.source, { member, version });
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
      prepareLookup: (inspect: (target: CheckTarget) => CheckResult | undefined, always = false) => {
        const initial = read();
        if (!initial || !live()?.mayInspect) return;
        const { records, retired } = currentEvidence(initial);
        if (!always && records.length) return;
        const valid = () => live()?.mayInspect && initial.events.length === this.#events.length;
        let used = false;
        return () => {
          if (used || !valid()) return;
          used = true;
          const result = inspect({ ...initial.required });
          if (!valid() || !result || !sameCheck(initial.required, result) || retired.has(result.source)) return;
          const existing = records.find(record => record.source === result.source);
          if (existing && existing.status !== result.status) return;
          return finding(initial.required, existing ? records : [...records, result]);
        };
      },
    };
  }
}
