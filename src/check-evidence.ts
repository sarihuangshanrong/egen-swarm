import type { Decision } from "./inner-world.ts";
import { inspectLocally } from "./methods.ts";

export interface CheckTarget {
  snapshot: string;
  operation: string;
  revision: string;
  target: string;
}

export interface CheckResult extends CheckTarget {
  status: "passed" | "failed";
  source: string;
}

export interface CheckPacket {
  required: CheckTarget;
  records: CheckResult[];
}

function fields(snapshot: string, value: string): CheckTarget | undefined {
  const parts = value.split(" / ");
  if (parts.length !== 3 || parts.some(s => !s.trim() || s !== s.trim() || /[\p{Cc}\p{Cf}/]/u.test(s))) return;
  return { snapshot, operation: parts[0]!, revision: parts[1]!, target: parts[2]! };
}

/** Narrow wire format for the two public passes in the mixed attention exercise. */
export function parseCheckPacket(excerpt: string, snapshot: string): CheckPacket | undefined {
  if (typeof snapshot !== "string" || !/^[A-Za-z0-9._-]{1,64}$/.test(snapshot)) return;
  const header = "Required check (operation / revision / target): ";
  const [request, ...lines] = excerpt.split("\n");
  if (!request?.startsWith(header) || lines.length !== 2) return;
  const required = fields(snapshot, request.slice(header.length));
  if (!required) return;
  const records: CheckResult[] = [];
  for (const line of lines) {
    if (!line.startsWith("Passed: ")) return;
    const scope = fields(snapshot, line.slice("Passed: ".length));
    if (!scope) return;
    records.push({ ...scope, source: "public-" + (records.length + 1), status: "passed" });
  }
  return { required, records };
}

export function sameCheck(a: CheckTarget, b: CheckTarget) {
  return !!a.snapshot && a.snapshot === b.snapshot && a.operation === b.operation && a.revision === b.revision && a.target === b.target;
}

function valid(result: CheckResult) {
  return (result.status === "passed" || result.status === "failed")
    && typeof result.source === "string" && /^[A-Za-z0-9._-]{1,64}$/.test(result.source);
}

/** Return a scoped citation only when the available evidence agrees. */
export function finding(required: CheckTarget, records: readonly CheckResult[]): CheckResult | undefined {
  const current = records.filter(row => row.snapshot === required.snapshot);
  const hits = current.filter(row => sameCheck(required, row));
  const first = hits[0];
  if (!first || hits.some(row => !valid(row) || row.status !== first.status)
    || new Set(current.map(r => r.source)).size !== current.length) return;
  const { snapshot, operation, revision, target } = required;
  return { snapshot, operation, revision, target, status: first.status, source: first.source };
}

/**
 * Prepare one member's voluntary read. The caller supplies already scoped evidence,
 * a trusted local method and a live permission check. An observation grants no authority.
 */
export function prepareInspection(options: {
  decision: Decision;
  initial: CheckPacket;
  read: () => CheckPacket;
  allowed: () => boolean;
  inspect: (scope: CheckTarget) => CheckResult | undefined;
}) {
  const { decision, initial, read, allowed, inspect } = options;
  const required = { ...initial.required };
  const known = new Set(initial.records.filter(r => r.snapshot === required.snapshot).map(r => r.source));
  let attempted = false;
  return (): CheckResult | undefined => {
    if (attempted || decision !== "wake") return;
    attempted = true;
    if (!allowed()) return;
    const current = read();
    if (!sameCheck(required, current.required)) return;
    if (finding(required, current.records)
      && current.records.some(r => !known.has(r.source) && sameCheck(required, r))) return;
    const result = inspectLocally({
      methods: ["archive"], allowed, inspect: () => inspect({ ...required }),
    })?.finding;
    if (!result || !sameCheck(required, result) || !valid(result)) return;
    const latest = read();
    if (!sameCheck(required, latest.required) || !allowed()
      || latest.records.some(r => r.snapshot === result.snapshot && r.source === result.source)) return;
    // An equivalent result may arrive during the read. Still allow a contradiction.
    if (latest.records.some(r => !known.has(r.source) && valid(r) && sameCheck(required, r)
      && r.status === result.status)) return;
    // Project only the public fields. Inspection metadata stays with the member.
    return finding(required, [result]);
  };
}
