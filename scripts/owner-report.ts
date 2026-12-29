import type { deviceChoices } from "./device-choices.ts";
import { broad, qualified, type View } from "../src/space.ts";
import { runs, type Check } from "../src/sandbox.ts";
import type { ownerChoices } from "./owner-choices.ts";

export type Phase = "enroll" | "check" | "review" | "accepted" | "stopped" | "idle" | "failed";
export type Failure = "check-expired" | "check-timeout" | "unexpected-observation" | "check-interrupted" | "member-interrupted" | "room-error";
export type Origin = "scripted" | "automated-gateway" | "local";
export type Exercise = {
  order: "forward" | "reverse" | null;
  statusAfterClean: boolean;
  // Absent in historical v1 exports.
  otherStatusReads?: number;
  expiredCheck: Check | null;
  withdrawnCheck: Check | null;
};
type Choices = ReturnType<ReturnType<typeof ownerChoices>["state"]>;
type UsageStatus = "unchecked" | "refreshing" | "unavailable" | "checked";

// This is an allowlist projection of the synthetic release exercise. Do
// not serialize the room, event messages, signer material or model records.
export function ownerReport(view: View, phase: Phase, models: Choices, origin: Origin,
  enrolled: number, withdrawals: number, elapsedMs: number, details: {
    devices?: ReturnType<ReturnType<typeof deviceChoices>["state"]>;
    failure?: Failure; deniedCheck?: Check; reviews?: { confirmed: number; disputed: number }; exercise?: Exercise;
  } = {}) {
  const { failure, deniedCheck, reviews, exercise } = details;
  const history = releaseHistory(view, phase, models?.retestOnRequest);
  const { accepted, supported } = history.draft;
  const delivered = accepted && supported && view.events.find(e => e.type === "draft.submitted")?.actor === view.work.draft.holder
    && enrolled === 2 && !withdrawals && !deniedCheck && !failure;
  const usage = models?.usage;
  const attempts = usage?.attempts ?? 0;
  const matched = usage?.matched ?? 0;
  // Historical reports write zero both before a lookup and after finding
  // no matches. Preserve the numeric field and distinguish the snapshots.
  const usageStatus: UsageStatus | undefined = !usage || !attempts ? undefined
    : usage.refreshing ? "refreshing" : usage.unavailable ? "unavailable"
    : usage.matched === null ? "unchecked" : "checked";
  const priced = usage && !usage.refreshing && attempts > 0 && attempts === matched
    && attempts === models?.turns && usage.usd !== null && Number.isFinite(usage.usd) && usage.usd > 0;
  const devices = details.devices;
  const paidDevice = devices && Object.values(devices.routes).includes("zcode");
  const usd = paidDevice ? null : !models ? 0 : priced ? usage.usd : null;
  return {
    format: "egen.owner-room.v1", task: "synthetic-offline-release", origin,
    independentOwners: "unverified", ...history, ...(failure && { failure }), elapsedMs, enrolled, withdrawals,
    ...(exercise && { exercise }),
    ...(reviews && { reviews }),
    ...(deniedCheck && { deniedCheck }),
    verifiedDeliveries: Number(delivered),
    ...(devices && { devices: devices.routes }),
    ...(models?.invitation && { invitation: models.invitation }),
    // With a single hosted client the count alone loses which route was configured.
    // This public slot describes the grant, never a private choice or a charge.
    ...(models?.members.length === 1 && { hostedMember: models.members[0] === "Mira" ? 0 as const : 1 as const }),
    decisions: devices ? { configuredClients: Object.keys(devices.routes).length, turns: devices.turns,
      failed: devices.failed, cancelled: devices.cancelled } : { configuredClients: models?.members.length ?? 0, turns: models?.turns ?? 0,
      failed: models?.failed ?? 0, cancelled: models?.cancelled ?? 0 },
    inference: { attempts: paidDevice ? null : attempts, matched, ...(usageStatus && { usageStatus }),
      pricing: devices ? (paidDevice ? "owner-unknown" : "device-fixture") : !models ? "rules" : origin === "scripted" ? "fixture" : "gateway-estimate",
      usd, usdPerVerifiedDelivery: delivered ? usd : null },
  };
}

// A released claim no longer identifies the writer. Only a public submission does.
export function releaseHistory(view: View, phase: Phase, retestOnRequest = false) {
  const { events, draft } = view;
  function check(scope: Check) {
    const run = runs[scope];
    const dispatches = events.filter(e => e.type === "sandbox.dispatched" && e.scope === scope);
    const observations = events.filter(e => e.type === "sandbox.observed" && e.scope === scope);
    const item = observations[0];
    const verified = view.work[scope].phase === "verified" && dispatches.length === 1
      && observations.length === 1 && item?.actor === "Sandbox" && item.message === run.observation
      && item.sources?.length === 1 && item.sources[0] === run.ref
      && events.indexOf(dispatches[0]!) < events.indexOf(item);
    return { started: dispatches.length, observed: verified ? run.ref : null,
      unresolved: dispatches.length > 0 && !verified };
  }
  const clean = check("clean"), workaround = check("workaround");
  const missing = Number(!clean.observed) + Number(!workaround.observed);
  const drafts = events.filter(e => e.type === "draft.submitted");
  const challenges = events.filter(e => e.type === "draft.challenged");
  const [first, revision] = drafts;
  const [challenge] = challenges;
  const observedAt = (scope: Check) => events.findIndex(e => e.type === "sandbox.observed" && e.scope === scope);
  const citesBoth = (sources?: string[]) => sources?.length === 2
    && sources.includes(runs.clean.ref) && sources.includes(runs.workaround.ref);
  const writer = first?.actor;
  const submitted = !!first && (writer === "Mira" || writer === "Jules") && first.message === "v1 — " + broad
    && first.sources?.length === 1 && first.sources[0] === "run/41";
  const challenged = submitted && !!clean.observed && !!challenge && challenges.length === 1
    && challenge.actor === (writer === "Mira" ? "Jules" : "Mira")
    && challenge.sources?.length === 1 && challenge.sources[0] === runs.clean.ref
    && events.indexOf(first) < observedAt("clean") && observedAt("clean") < events.indexOf(challenge);
  const supported = !missing && challenged && drafts.length === 2 && !!revision
    && revision.actor === writer && revision.message === "v2 — " + qualified && citesBoth(revision.sources)
    && events.indexOf(challenge) < observedAt("workaround") && observedAt("workaround") < events.indexOf(revision)
    && draft?.version === 2 && !draft.disputed && draft.text === qualified && citesBoth(draft.sources);
  const last = events.at(-1);
  const accepted = phase === "accepted" && view.accepted === 2 && last?.type === "draft.accepted"
    && last.actor === "Ada" && citesBoth(last.sources) && events.filter(e => e.type === "draft.accepted").length === 1;
  // Fixed public fixture slots only. A challenger need not have run either check.
  const slot = (actor?: string) => actor === "Mira" ? 0 as const : actor === "Jules" ? 1 as const : null;
  const checker = (scope: Check) => slot(events.find(e => e.type === "sandbox.dispatched" && e.scope === scope)?.actor);
  const contributors = { draft: slot(writer), clean: checker("clean"),
    challenge: slot(challenge?.actor), workaround: checker("workaround") };

  const attributed = submitted && draft?.version === drafts.length
    && (drafts.length === 1 || supported)
    && (challenges.length === 0 || challenged)
    && [clean, workaround].every(c => c.started <= 1)
    && (!clean.started || contributors.clean !== null)
    && (!workaround.started || (challenged && contributors.workaround !== null));
  // A public invitation is separate from an agent's private decision, the
  // holder of a check, and any permission to start it. Keep the scope only.
  function invited(scope: Check, source: string) {
    const at = events.findIndex(e => e.type === "goal.evidence" && e.actor === "Ada"
      && e.scope === scope && e.mention === undefined && e.sources?.length === 1 && e.sources[0] === source);
    if (at < 0) return false;
    if (scope === "clean") return !first || at < events.indexOf(first);
    const launched = events.findIndex(e => e.type === "sandbox.dispatched" && e.scope === scope);
    return challenged && at > events.indexOf(challenge!) && (launched < 0 || at < launched);
  }
  const askedFirst = invited("clean", "run/41"), askedAgain = invited("workaround", "run/42");
  const evidenceRequests: Check | "both" | undefined = askedFirst
    ? askedAgain ? "both" : "clean" : askedAgain ? "workaround" : undefined;
  // Credit the public commitment even if withdrawal released the slot.
  // An absent field in an older download says nothing about volunteers.
  function lastClaim(scope: Check, invited: boolean) {
    if (phase !== "check" && phase !== "idle" && phase !== "stopped" && phase !== "failed") return;
    const claim = events.findLast(e => e.scope === scope && (e.type === "work.claimed" || e.type === "goal.evidence"));
    if (claim?.type !== "work.claimed") return invited && phase !== "check" ? { scope, member: null } : undefined;
    if (phase === "idle") return;
    const member = slot(claim.actor);
    if (member === null || (scope === "workaround" && events.indexOf(claim) <= events.indexOf(challenge!))) return;
    return { scope, member };
  }
  const checkClaim = !clean.started && !workaround.started ? lastClaim("clean", askedFirst)
    : challenged && !workaround.started ? lastClaim("workaround", askedAgain) : undefined;
  return {
    phase, checks: { clean, workaround, missing },
    ...(checkClaim && { checkClaim }),
    ...(retestOnRequest && { retestOnRequest: true as const }),
    ...(evidenceRequests && { evidenceRequests }),
    draft: { version: draft?.version ?? null, challenged, supported, accepted },
    ...(attributed && { contributors }),
  };
}
