import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import type { ownerReport } from "./owner-report.ts";

// This packet contains only the public shape of local outcome downloads.
// No review is inferred from the origin, the number of keys or the votes.
type Outcome = ReturnType<typeof ownerReport>;
type Rule = (value: unknown) => boolean;
type Shape = { [key: string]: Rule };
const one = (...values: unknown[]): Rule => value => values.includes(value);
const count = (max: number): Rule => value => typeof value === "number"
  && Number.isSafeInteger(value) && value >= 0 && value <= max;
const dollars: Rule = value => value === null || (typeof value === "number" && Number.isFinite(value) && value >= 0);
const flag = one(true, false);
function fields(required: Shape, optional: Shape = {}): Rule {
  return value => {
    if (!value || typeof value !== "object" || Object.getPrototypeOf(value) !== Object.prototype) return false;
    const data = value as Record<string, unknown>;
    return Object.keys(data).every(key => Object.hasOwn(required, key) || Object.hasOwn(optional, key))
      && Object.entries(required).every(([key, valid]) => Object.hasOwn(data, key) && valid(data[key]))
      && Object.entries(optional).every(([key, valid]) => !Object.hasOwn(data, key) || valid(data[key]));
  };
}
const check = (ref: string) => fields({ started: count(2), observed: one(ref, null), unresolved: flag });
const scope = one(null, "clean", "workaround");
const exported = fields({
  format: one("egen.owner-room.v1"), task: one("synthetic-offline-release"),
  origin: one("local", "scripted", "automated-gateway"), independentOwners: one("unverified"),
  phase: one("enroll", "check", "review", "accepted", "stopped", "idle", "failed"),
  elapsedMs: count(600_000), enrolled: count(2), withdrawals: count(2),
  exercise: fields({ order: one(null, "forward", "reverse"), statusAfterClean: flag, expiredCheck: scope, withdrawnCheck: scope },
    { otherStatusReads: count(Number.MAX_SAFE_INTEGER) }),
  checks: fields({ clean: check("run/42"), workaround: check("run/43"), missing: count(2) }),
  draft: fields({ version: one(null, 1, 2), challenged: flag, supported: flag, accepted: flag }),
  verifiedDeliveries: count(1),
  decisions: fields({ configuredClients: count(2), turns: count(6), failed: count(6), cancelled: count(6) }),
  inference: fields({ attempts: v => v === null || count(6)(v), matched: count(6), pricing: one("rules", "fixture", "gateway-estimate", "owner-unknown", "device-fixture"),
    usd: dollars, usdPerVerifiedDelivery: dollars }),
}, {
  devices: fields({}, { Mira: one("rehearsal", "zcode"), Jules: one("rehearsal", "zcode") }),
  deniedCheck: one("clean", "workaround"), reviews: fields({ confirmed: count(2), disputed: count(2) }),
  failure: one("check-expired", "unexpected-observation", "check-interrupted", "member-interrupted", "room-error"),
});
const conditions = ["accepted", "recovered", "expired", "withdrawn", "denied"];
const expected = ["forward", "reverse"].flatMap(order => conditions.map(c => order + "/" + c));

function valid(value: unknown): value is Outcome {
  if (!exported(value)) return false;
  const r = value as Outcome;
  const { clean, workaround, missing } = r.checks;
  const d = r.decisions, i = r.inference;
  if (missing !== Number(!clean.observed) + Number(!workaround.observed)
    || [clean, workaround].some(c => (c.observed && c.started !== 1) || c.unresolved !== (!!c.started && !c.observed))
    || (workaround.started && !clean.observed) || (r.exercise!.order !== null) !== (r.enrolled === 2)
    || (r.exercise!.statusAfterClean && !clean.observed)
    || (r.reviews && (r.reviews.confirmed + r.reviews.disputed > 2 || !r.verifiedDeliveries))) return false;
  const delivered = r.phase === "accepted" && r.enrolled === 2 && !r.withdrawals && !r.deniedCheck && !r.failure
    && !missing && r.draft.version === 2 && r.draft.accepted && r.draft.challenged && r.draft.supported;
  if (r.verifiedDeliveries !== Number(delivered) || i.usdPerVerifiedDelivery !== (delivered ? i.usd : null)
    || d.turns > d.configuredClients * 3
    || d.cancelled + d.failed > d.turns) return false;
  if (r.devices) {
    const routes = Object.values(r.devices);
    if (!routes.length || routes.length !== d.configuredClients || i.matched !== 0
      || (routes.includes("rehearsal") && r.origin !== "scripted")) return false;
    return routes.includes("zcode") ? i.pricing === "owner-unknown" && i.attempts === null && i.usd === null
      : i.pricing === "device-fixture" && i.attempts === 0 && i.usd === 0;
  }
  if (i.attempts === null || i.matched > i.attempts || i.attempts > d.turns) return false;
  if (!d.configuredClients) return i.pricing === "rules" && i.usd === 0;
  return i.pricing === (r.origin === "scripted" ? "fixture" : "gateway-estimate")
    && (i.usd === null || (i.usd > 0 && i.matched === d.turns && d.turns > 0));
}

function classify(r: Outcome) {
  const trial = r.exercise!;
  if (!trial.order || r.decisions.cancelled || r.decisions.failed || !r.elapsedMs) return;
  if (r.verifiedDeliveries && !trial.expiredCheck && !trial.withdrawnCheck) {
    if (trial.otherStatusReads) return;
    return trial.statusAfterClean ? "recovered" : "accepted";
  }
  if (r.phase === "accepted" || r.draft.version !== 1 || r.draft.accepted || r.draft.challenged || r.draft.supported
    || r.checks.clean.started || r.checks.workaround.started || trial.statusAfterClean) return;
  if (trial.expiredCheck === "clean" && !trial.withdrawnCheck && !r.deniedCheck && !r.withdrawals
    && r.elapsedMs >= 120_000 && ((r.phase === "check" && !r.failure)
      || (r.phase === "failed" && r.failure === "check-expired"))) return "expired";
  if (r.phase !== "stopped" || trial.expiredCheck || r.failure) return;
  if (trial.withdrawnCheck === "clean" && r.withdrawals === 1 && !r.deniedCheck) return "withdrawn";
  if (!trial.withdrawnCheck && r.deniedCheck === "clean" && !r.withdrawals) return "denied";
}

export function ownerField(inputs: unknown[]) {
  if (!inputs.length || !inputs.every(valid)) throw new Error("Invalid owner outcome set");
  const cases = inputs.map(r => {
    const kind = classify(r);
    return kind && r.exercise!.order + "/" + kind;
  });
  const missing = expected.filter(id => !cases.includes(id));
  const repeated = expected.filter(id => cases.filter(c => c === id).length > 1);
  const invalid = cases.filter(c => !c).length;
  const sum = (metric: (r: Outcome) => number) => inputs.reduce((n, r) => n + metric(r), 0);
  const verified = sum(r => r.verifiedDeliveries);
  const usd = inputs.every(r => r.inference.usd !== null) ? sum(r => r.inference.usd!) : null;
  if (usd !== null && !Number.isFinite(usd)) throw new Error("Invalid inference total");
  const summary = {
    attempts: inputs.length, verified, missingChecks: sum(r => r.checks.missing),
    launches: sum(r => r.checks.clean.started + r.checks.workaround.started),
    elapsedMs: sum(r => r.elapsedMs), disputed: sum(r => r.reviews?.disputed ?? 0),
    confirmed: sum(r => r.reviews?.confirmed ?? 0), usd, usdPerVerifiedDelivery: verified && usd !== null ? usd / verified : null,
    automated: sum(r => Number(r.origin !== "local")),
    twoClientDeliveries: sum(r => Number(r.origin === "local" && r.decisions.configuredClients === 2
      && r.decisions.turns >= 4 && r.verifiedDeliveries === 1)),
    missing, repeated, invalid,
  };
  const complete = !missing.length && !repeated.length && !invalid;
  const basis = createHash("sha256").update(JSON.stringify(inputs)).digest("hex");
  return { experiment: "owner-field", basis, trials: inputs, complete, summary };
}

// A mixed packet can be useful for operator review. Its pooled denominator
// cannot price an individual route. Keep these diagnostics outside the
// persisted packet so historical reviews and their basis stay unchanged.
export function ownerCosts(report: ReturnType<typeof ownerField>) {
  const groups = new Map<string, Outcome[]>();
  for (const trial of report.trials) {
    const key = JSON.stringify([trial.origin, trial.inference.pricing, trial.decisions.configuredClients,
      trial.devices?.Mira, trial.devices?.Jules]);
    const group = groups.get(key) ?? [];
    group.push(trial);
    groups.set(key, group);
  }
  return [...groups.values()].map(trials => {
    const { origin, inference, decisions, devices } = trials[0]!;
    const { attempts, verified, missingChecks, launches, elapsedMs, usd, usdPerVerifiedDelivery } = ownerField(trials).summary;
    return {
      origin, pricing: inference.pricing, clients: decisions.configuredClients, devices,
      rooms: attempts, verified, missingChecks, launches, elapsedMs,
      failedDecisions: trials.reduce((n, r) => n + r.decisions.failed, 0),
      cancelledDecisions: trials.reduce((n, r) => n + r.decisions.cancelled, 0),
      unpricedRooms: trials.filter(r => r.inference.usd === null).length, usd, usdPerVerifiedDelivery,
    };
  });
}

// The maintainer records the out-of-band review separately, tied to the
// exact observations. This checks consistency, never human identity.
export function reviewedField(value: unknown) {
  const packet = value as ReturnType<typeof ownerField> & { started: string; review?: unknown };
  if (!packet || !Array.isArray(packet.trials) || typeof packet.started !== "string"
    || !Number.isFinite(Date.parse(packet.started)) || new Date(packet.started).toISOString() !== packet.started) {
    throw new Error("Invalid owner field record");
  }
  const { started, review, ...record } = packet;
  const result = ownerField(record.trials);
  if (!isDeepStrictEqual(record, result)) throw new Error("Owner field summary mismatch");
  const { summary, complete, basis } = result;
  const reviewed = complete && !summary.automated && summary.usd !== null && summary.twoClientDeliveries > 0
    && result.trials.every(r => !r.verifiedDeliveries || r.exercise?.otherStatusReads === 0)
    && isDeepStrictEqual(review, {
      basis, authenticatedOwners: 2, independentlyProvisioned: true, isolatedRuntimes: true,
      unscriptedChoices: true, unrelatedSignerRefused: true, lostReplyChecked: true,
      noDisclosure: true, disputes: summary.disputed ? "resolved" : "none",
    });
  if (review !== undefined && !reviewed) throw new Error("Unsubstantiated independent owner review");
  return { reviewed, summary };
}
