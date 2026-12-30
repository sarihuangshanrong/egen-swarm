// The verifier may release only labels constructed from these fixed lists.
export const deviceCases = ["forward", "reverse", "saved", "saved-reverse", "saved-edit", "saved-edit-reverse", "deny", "withdraw", "meter", "pair", "pair-reverse", "handoff", "handoff-stop",
  "receipt-writer", "receipt-checker", "receipt-writer-reverse", "receipt-checker-reverse",
  "lost-Mira", "lost-Jules", "draft-Mira", "draft-Jules", "draft-Mira-reverse", "draft-Jules-reverse"] as const;
const setupSteps = ["launch Chrome", "requester tab", "requester load",
  "Mira service", "Jules service", "Mira tab", "Jules tab", "Mira load", "Jules load",
  "Mira key", "Jules key", "Mira folder write", "Jules folder write", "Mira folder read", "Jules folder read"] as const;
const steps = ["connect", ...setupSteps,
  "enroll", "initial decisions", "first approval", "first check",
  "second approval", "second check", "waiting for acceptance", "Mira receipt controls",
  "Jules receipt controls", "acceptance", "receipt review", "outcome"] as const;
export type DeviceStep = typeof steps[number];
export const deviceInterruption = (trial: typeof deviceCases[number], step: DeviceStep) =>
  "device exercise " + trial + " · interrupted at " + step;
export const deviceInterruptions = new Set(deviceCases.flatMap(trial => steps.map(step => deviceInterruption(trial, step))));

export const stopCases = ["writer", "checker", "deny", "late", "outgoing-writer", "outgoing-checker",
  "active", "active-reverse", "first-result", "first-result-reverse", "second-reply", "second-reply-reverse",
  "selected-reply", "selected-reply-reverse", "expired-reply", "expired-reply-reverse"] as const;
export const claimCases = ["unclaimed", "claimed", "claimed-reverse", "interrupted"] as const;
const stopSteps = ["setup", ...setupSteps, "enrollment", "first approval", "second approval", "retest", "claim", "expiry",
  "receipt", "review", "report"] as const;
export type StopStep = typeof stopSteps[number] | "second approval click";
export const stopInterruption = (trial: typeof stopCases[number] | typeof claimCases[number], step: StopStep) =>
  "stop exercise " + trial + " · interrupted at " + step;
export const stopInterruptions = new Set([...stopCases, ...claimCases].flatMap(trial =>
  stopSteps.map(step => stopInterruption(trial, step))));

for (const trial of ["active", "active-reverse"] as const) {
  stopInterruptions.add(stopInterruption(trial, "second approval click"));
}

export const signerCases = ["allow", "portable", "reverse", "deny", "revoke", "prejoin", "signed", "idle", "clarify",
  "mismatch", "unresolved", "interrupt", "delayed", "delayed-reverse", "resume", "late"] as const;
const signerSteps = ["pairing", "enrollment", "first approval", "second approval", "review", "acceptance"] as const;
export type SignerStep = typeof signerSteps[number];
export const signerInterruption = (trial: typeof signerCases[number], step: SignerStep) =>
  "signer exercise " + trial + " · interrupted at " + step;
export const signerInterruptions = new Set(signerCases.flatMap(trial => signerSteps.map(step => signerInterruption(trial, step))));

const activitySteps = ["setup", "enrollment", "first approval", "first progress",
  "second approval", "retest progress", "acceptance", "report"] as const;
export type ActivityStep = typeof activitySteps[number];
export const activityInterruption = (reverse: boolean, step: ActivityStep) =>
  "signer exercise activity-" + (reverse ? "reverse" : "forward") + " · interrupted at " + step;
for (const reverse of [false, true]) {
  for (const step of activitySteps) signerInterruptions.add(activityInterruption(reverse, step));
}

export const consentChanges = ["before", "installation", "signing", "confirmation"] as const;
const versionSteps = ["setup", "legacy requester", "folder warning", "language switch",
  "reconnect", "submit check", "owner link", "invitation", "owner warning"] as const;
export type VersionStep = typeof versionSteps[number];
export function versionInterruption(name: "Mira" | "Jules", step: VersionStep) {
  return "device exercise version-" + name + " · interrupted at " + step;
}
export function consentInterruption(name: "Mira" | "Jules", change: typeof consentChanges[number]) {
  return "device exercise consent-" + name + " · interrupted at " + change;
}
for (const name of ["Mira", "Jules"] as const) {
  for (const step of versionSteps) deviceInterruptions.add(versionInterruption(name, step));
  for (const change of consentChanges) deviceInterruptions.add(consentInterruption(name, change));
}
