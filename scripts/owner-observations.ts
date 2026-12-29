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
const slot = one(0, 1, null);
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
    usd: dollars, usdPerVerifiedDelivery: dollars },
    { usageStatus: one("unchecked", "refreshing", "unavailable", "checked") }),
}, {
  invitation: one("specific"), hostedMember: one(0, 1),
  evidenceRequests: one("clean", "workaround", "both"), retestOnRequest: one(true),
  checkClaim: fields({ scope: one("clean", "workaround"), member: slot }),
  contributors: fields({ draft: one(0, 1), clean: slot, challenge: slot, workaround: slot }),
  devices: fields({}, { Mira: one("rehearsal", "zcode"), Jules: one("rehearsal", "zcode") }),
  deniedCheck: one("clean", "workaround"), reviews: fields({ confirmed: count(2), disputed: count(2) }),
  failure: one("check-expired", "check-timeout", "unexpected-observation", "check-interrupted", "member-interrupted", "room-error"),
});
export const conditions = ["accepted", "recovered", "expired", "withdrawn", "denied"];
const expected = ["forward", "reverse"].flatMap(order => conditions.map(c => order + "/" + c));

function valid(value: unknown): value is Outcome {
  if (!exported(value)) return false;
  const r = value as Outcome;
  const { clean, workaround, missing } = r.checks;
  const d = r.decisions, i = r.inference;
  if (r.retestOnRequest) {
    if (r.devices || d.configuredClients !== 2) return false;
    const invited = r.evidenceRequests === "workaround" || r.evidenceRequests === "both";
    const initial = r.evidenceRequests === "clean" || r.evidenceRequests === "both" ? 4 : 3;
    if (d.turns > initial + (invited ? 2 : 0)) return false;
    if (!invited && (workaround.started || r.deniedCheck === "workaround" || r.exercise?.expiredCheck === "workaround"
      || r.exercise?.withdrawnCheck === "workaround" || (clean.observed && r.phase === "check"))) return false;
  }
  if (r.evidenceRequests && (r.enrolled !== 2 || !d.configuredClients
    || (r.evidenceRequests !== "clean" && (!clean.observed || !r.draft.challenged || !r.draft.version)))) return false;
  if (r.hostedMember !== undefined && (r.devices || d.configuredClients !== 1)) return false;
  // A single explicit invitation must name its hosted slot. Earlier
  // anonymous single-client exports can only use the original wording.
  if (r.invitation && (r.devices || (d.configuredClients !== 2 && r.hostedMember === undefined))) return false;
  if (i.usageStatus && (r.devices || !i.attempts
    || (i.usageStatus !== "checked" && (i.matched !== 0 || i.usd !== null)))) return false;
  if (missing !== Number(!clean.observed) + Number(!workaround.observed)
    || [clean, workaround].some(c => (c.observed && c.started !== 1) || c.unresolved !== (!!c.started && !c.observed))
    || (workaround.started && !clean.observed) || (r.exercise!.order !== null) !== (r.enrolled === 2)
    || (r.exercise!.statusAfterClean && !clean.observed)
    || (r.reviews && (r.reviews.confirmed + r.reviews.disputed > 2 || !r.verifiedDeliveries))) return false;
  // These markers describe mutually exclusive outcomes of a pending request.
  // An admission withdrawal alone can also happen after dispatch or expiry.
  const { expiredCheck, withdrawnCheck } = r.exercise!;
  const pending = expiredCheck ?? withdrawnCheck ?? r.deniedCheck;
  if (r.failure === "check-expired" && !expiredCheck) return false;
  if (pending) {
    if (r.enrolled !== 2 || workaround.started || r.draft.supported || r.draft.version === 2) return false;
    if (pending === "clean" ? clean.started || r.draft.challenged
      : !clean.observed || !r.draft.challenged || r.draft.version !== 1) return false;
    if (expiredCheck) {
      if (r.withdrawals || r.deniedCheck || withdrawnCheck
        || !((r.phase === "check" && !r.failure) || (r.phase === "failed" && r.failure === "check-expired"))) return false;
    } else {
      if (r.phase !== "stopped" || r.failure) return false;
      if (withdrawnCheck && r.deniedCheck) return false;
      if (!!withdrawnCheck !== (r.withdrawals > 0)) return false;
    }
  }
  if (r.failure === "check-timeout" && (r.phase !== "failed" || r.enrolled !== 2
    || r.deniedCheck || r.withdrawals || r.exercise?.expiredCheck || r.exercise?.withdrawnCheck
    || clean.started > 1 || workaround.started > 1 || !(clean.unresolved || workaround.unresolved))) return false;
  const delivered = r.phase === "accepted" && r.enrolled === 2 && !r.withdrawals && !r.deniedCheck && !r.failure
    && !missing && r.draft.version === 2 && r.draft.accepted && r.draft.challenged && r.draft.supported;
  if (r.draft.accepted !== delivered || (r.phase === "accepted" && !delivered)) return false;
  const claim = r.checkClaim;
  if (claim) {
    if (r.enrolled !== 2 || !["check", "idle", "stopped", "failed"].includes(r.phase)
      || workaround.started || workaround.observed || workaround.unresolved || r.draft.supported || r.draft.accepted) return false;
    if (missing !== (claim.scope === "clean" ? 2 : 1) || r.draft.version === 2
      || [r.deniedCheck, r.exercise?.withdrawnCheck, r.exercise?.expiredCheck].some(scope => scope && scope !== claim.scope)) return false;
    if (claim.scope === "clean" ? clean.started || clean.observed || clean.unresolved || r.draft.challenged
      : clean.started !== 1 || !clean.observed || clean.unresolved || !r.draft.challenged || r.draft.version !== 1) return false;
    if (claim.member === null && (r.phase === "check" || r.deniedCheck || r.exercise?.withdrawnCheck || r.exercise?.expiredCheck
      || (r.evidenceRequests !== claim.scope && r.evidenceRequests !== "both"))) return false;
    if (claim.member !== null && r.phase === "idle") return false;
  }
  const actors = r.contributors;
  if (actors) {
    const v = r.draft;
    if (r.enrolled !== 2 || !v.version || actors.draft === actors.challenge
      || (actors.challenge !== null) !== v.challenged || (v.challenged && !clean.observed)
      || (actors.clean !== null ? 1 : 0) !== clean.started
      || (actors.workaround !== null ? 1 : 0) !== workaround.started
      || (workaround.started && !v.challenged)
      || (v.version === 2) !== v.supported || (v.supported && (missing || !v.challenged))
      || (r.phase === "review" && !v.supported)) return false;
  }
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
  if (r.retestOnRequest || !trial.order || r.decisions.cancelled || r.decisions.failed || !r.elapsedMs) return;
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

// Each configured client considers the draft once. Each subsequent
// opening needs an offer, which can also come from a rules-only peer.
// Never infer a decision count from a partial or interrupted round.
function turnMismatch(r: Outcome) {
  const { configuredClients: clients, turns } = r.decisions;
  if (!clients) return;
  const checks = r.verifiedDeliveries ? 2 : 1;
  const min = clients + (clients === 2 ? checks : 0);
  const max = clients * (1 + checks);
  if (turns < min || turns > max) return { min, max };
}

export function caseId(r: Outcome) {
  const kind = classify(r);
  if (kind && !turnMismatch(r)) return r.exercise!.order + "/" + kind;
}

export function summarizeOutcomes(inputs: unknown[]) {
  if (!inputs.length || !inputs.every(valid)) throw new Error("Invalid owner outcome set");
  const cases = inputs.map(caseId);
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
  const complete = !missing.length && !repeated.length && !invalid
    && inputs.every(r => r.invitation === inputs[0]!.invitation);
  return { trials: inputs, complete, summary };
}

function configuration(trial: Outcome) {
  return JSON.stringify([trial.origin, trial.inference.pricing, trial.decisions.configuredClients,
    trial.devices?.Mira, trial.devices?.Jules, trial.invitation, trial.hostedMember, trial.retestOnRequest]);
}

// A mixed packet can be useful for operator review. Its pooled denominator
// cannot price an individual route. Keep these diagnostics outside the
// persisted packet so historical reviews and their basis stay unchanged.
export function groupOutcomes(report: ReturnType<typeof summarizeOutcomes>) {
  const groups = new Map<string, Outcome[]>();
  for (const trial of report.trials) {
    const key = configuration(trial);
    const group = groups.get(key) ?? [];
    group.push(trial);
    groups.set(key, group);
  }
  return [...groups.values()];
}

export function ownerCosts(report: ReturnType<typeof summarizeOutcomes>) {
  return groupOutcomes(report).map(groupCost);
}

export function usageEvidence({ decisions, inference }: Outcome) {
  const requests = inference.attempts;
  const status = requests === null ? "device" : !requests ? "none"
    : inference.usageStatus ?? (inference.matched ? "checked" : "unknown");
  return { turns: decisions.turns, requests, matched: status === "checked" ? inference.matched : null, status } as const;
}

// Positions follow the original order within this configuration. These
// facts explain unmatched attempts without changing the original review packet.
function unmatchedAttempt(r: Outcome, index: number) {
  const exercise = r.exercise!;
  return {
    position: index + 1, order: exercise.order, phase: r.phase, failure: r.failure, turnMismatch: classify(r) ? turnMismatch(r) : undefined,
    failedDecisions: r.decisions.failed, cancelledDecisions: r.decisions.cancelled,
    otherStatusReads: exercise.otherStatusReads ?? null, statusAfterClean: exercise.statusAfterClean,
    expiredCheck: exercise.expiredCheck, withdrawnCheck: exercise.withdrawnCheck, deniedCheck: r.deniedCheck,
    missingChecks: r.checks.missing, unresolved: (["clean", "workaround"] as const).filter(key => r.checks[key].unresolved),
    verified: r.verifiedDeliveries, disputed: r.reviews?.disputed ?? 0,
    elapsedMs: r.elapsedMs, usd: r.inference.usd, usage: usageEvidence(r),
  };
}

function groupCost(trials: Outcome[]) {
  const { origin, inference, decisions, devices } = trials[0]!;
  const { attempts, verified, missingChecks, launches, elapsedMs, usd, usdPerVerifiedDelivery,
    disputed, confirmed, missing, repeated, invalid } = summarizeOutcomes(trials).summary;
  // Historical deliveries with no read count still contribute to costs.
  // They cannot establish that a direct or recovered case was isolated.
  const unknownReads = new Set(trials.filter(r => r.verifiedDeliveries && r.exercise?.otherStatusReads === undefined)
    .map(caseId));
  const unclassifiedAttempts = trials.flatMap((r, i) => caseId(r) ? [] : [unmatchedAttempt(r, i)]);
  const priced = trials.filter(r => r.inference.usd !== null);
  const knownUsd = priced.length ? priced.reduce((n, r) => n + r.inference.usd!, 0) : null;
  if (knownUsd !== null && !Number.isFinite(knownUsd)) throw new Error("Invalid priced subtotal");
  return {
    ...(trials[0]!.retestOnRequest && { retestOnRequest: true as const }),
    ...(trials[0]!.invitation && { invitation: trials[0]!.invitation }),
    origin, pricing: inference.pricing, clients: decisions.configuredClients, devices,
    ...(!devices && decisions.configuredClients === 1 && { hostedMember: trials[0]!.hostedMember ?? null }),
    rooms: attempts, verified, missingChecks, launches, elapsedMs, disputed, confirmed,
    coverage: { missing, repeated, unclassified: invalid, unknownReads: expected.filter(id => unknownReads.has(id)) },
    ...(unclassifiedAttempts.length ? { unclassifiedAttempts } : {}),
    failedDecisions: trials.reduce((n, r) => n + r.decisions.failed, 0),
    cancelledDecisions: trials.reduce((n, r) => n + r.decisions.cancelled, 0),
    unpricedRooms: attempts - priced.length, knownUsd, usd, usdPerVerifiedDelivery,
  };
}

// These are checks on the records only. Passing every check leaves the
// private assessment of the operators and any dispute to the maintainer.
export function operatorChecks({ summary, complete, trials }: ReturnType<typeof summarizeOutcomes>) {
  return {
    allCases: complete,
    localOnly: !summary.automated,
    priced: summary.usd !== null,
    twoClients: summary.twoClientDeliveries > 0,
    readsKnown: trials.every(r => !r.verifiedDeliveries || r.exercise?.otherStatusReads === 0),
  };
}

// A reader can display the failed check without retaining any input text.
export class PacketProblem extends Error {
  readonly issue: "summary" | "basis" | "review" | { row: number };
  constructor(message: string, issue: PacketProblem["issue"]) {
    super(message);
    this.issue = issue;
  }
}

// The maintainer records the out-of-band review separately, tied to the
// exact observations. This checks consistency, never human identity.
export function preparePacket(value: unknown) {
  const packet = value as ReturnType<typeof summarizeOutcomes> & {
    experiment: string; basis: string; started: string; review?: unknown;
  };
  if (!packet || packet.experiment !== "owner-field" || !Array.isArray(packet.trials) || typeof packet.started !== "string"
    || !Number.isFinite(Date.parse(packet.started)) || new Date(packet.started).toISOString() !== packet.started) {
    throw new Error("Invalid owner field record");
  }
  const { started, review, ...record } = packet;
  let outcomes: ReturnType<typeof summarizeOutcomes>;
  try {
    outcomes = summarizeOutcomes(record.trials);
  } catch (error) {
    const index = record.trials.findIndex(row => !valid(row));
    if (index >= 0) throw new PacketProblem("Invalid owner outcome set", { row: index + 1 });
    throw error;
  }
  function verify(basis: string, equal: (a: unknown, b: unknown) => boolean) {
    const result = { experiment: "owner-field", basis, ...outcomes };
    if (!equal(record, result)) {
      const message = "Owner field summary mismatch";
      if (record.basis !== basis) throw new PacketProblem(message, "basis");
      if (record.complete !== result.complete || !equal(record.summary, result.summary)) {
        throw new PacketProblem(message, "summary");
      }
      throw new Error(message);
    }
    const reviewed = Object.values(operatorChecks(result)).every(Boolean) && equal(review, {
      basis, authenticatedOwners: 2, independentlyProvisioned: true, isolatedRuntimes: true,
      unscriptedChoices: true, unrelatedSignerRefused: true, lostReplyChecked: true,
      noDisclosure: true, disputes: result.summary.disputed ? "resolved" : "none",
    });
    if (review !== undefined && !reviewed) throw new PacketProblem("Unsubstantiated independent owner review", "review");
    return { reviewed, result };
  }
  return { trials: outcomes.trials, verify };
}

// Compare only validated observations. File order and object key order
// are incidental here. Keep multiplicity, and never use this comparison
// for the maintainer's review, which covers the exact original order.
function observationSet(trials: Outcome[], include?: "usage" | "reviews") {
  // The owner can respond after acceptance and usage can settle later.
  // Compare each update against the same work, independent of the other.
  const rows = trials.map(({ reviews, inference, ...work }) => {
    const { attempts, pricing } = inference;
    const row = { ...work, inference: include === "usage" ? inference : { attempts, pricing },
      ...(include === "reviews" && { reviews }) };
    return JSON.stringify(row, (_, value) => value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]))
      : value);
  });
  return JSON.stringify(rows.sort());
}

// Compare the nth copy of the same observation with the first earlier
// packet that also contained at least n copies. A single earlier room
// cannot account for several rows in a later group. A matching redacted
// record does not identify a room or prove that two charges are the same.
function matchObservations() {
  const previous = new Map<string, { earlierPacket: number; earlierPosition: number }[]>();
  return (trials: Outcome[], packet: number) => {
    const counts = new Map<string, number>();
    return trials.flatMap((trial, index) => {
      const key = observationSet([trial]);
      const copy = counts.get(key) ?? 0;
      counts.set(key, copy + 1);
      const seen = previous.get(key) ?? [];
      const earlier = seen[copy];
      if (earlier) return [{ position: index + 1, ...earlier }];
      seen.push({ earlierPacket: packet, earlierPosition: index + 1 });
      previous.set(key, seen);
      return [];
    });
  };
}

// Never splice complementary fragments into a new operator packet.
// A common case is observed once per group, regardless of its price.
export function compareObservations(validated: { reviewed: boolean; result: ReturnType<typeof summarizeOutcomes> }[]) {
  if (!validated.length) throw new Error("Expected owner observations");
  const recordedReviews = validated.flatMap(({ reviewed }, index) => reviewed ? [index + 1] : []);
  const records = validated.map(({ result }) => result);
  // One export can include an earlier comparison alongside new runs.
  // Compare each whole configuration independently, preserving every row.
  const match = matchObservations();
  const firstPacket = new Map<string, { packet: number; trials: Outcome[] }>();
  const groups = records.flatMap((result, index) => groupOutcomes(result).map(trials => {
    const packet = index + 1;
    const key = observationSet(trials);
    const matches = match(trials, packet);
    const first = firstPacket.get(key);
    if (!first) firstPacket.set(key, { packet, trials });
    const changed = (part: "usage" | "reviews") => first
      && observationSet(first.trials, part) !== observationSet(trials, part);
    return { packet, ...groupCost(trials), ...(first && { sameTrialsAsPacket: first.packet }),
      ...(!first && matches.length > 0 && { matchingTrials: matches }),
      ...(changed("usage") && { usageChanged: true }),
      ...(changed("reviews") && { ownerReviewsChanged: true }) };
  }));
  const sharedOnce = expected.filter(id => groups.every(({ coverage: c }) =>
    !c.missing.includes(id) && !c.repeated.includes(id) && !c.unknownReads.includes(id)));
  const known = records.flatMap(r => r.trials.filter(t =>
    t.decisions.configuredClients !== 1 || t.devices || t.hostedMember !== undefined));
  const distinctConfigurations = new Set(known.map(configuration)).size;
  const seen = new Set<string>();
  const repeatedPackets: number[] = [];
  records.forEach(({ trials }, index) => {
    const observations = observationSet(trials);
    if (seen.has(observations)) repeatedPackets.push(index + 1);
    seen.add(observations);
  });
  const completeCoverage = !repeatedPackets.length && sharedOnce.length === expected.length
    && groups.every(g => !g.coverage.unclassified && !g.sameTrialsAsPacket && g.hostedMember !== null);
  return { distinctConfigurations, repeatedPackets, recordedReviews, completeCoverage, sharedOnce,
    pricesComplete: groups.every(g => g.unpricedRooms === 0), groups };
}
