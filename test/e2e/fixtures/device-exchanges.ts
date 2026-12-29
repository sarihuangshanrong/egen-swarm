// The verifier may release only labels constructed from these fixed lists.
export const deviceCases = ["forward", "reverse", "deny", "withdraw", "meter", "pair", "pair-reverse", "handoff", "handoff-stop",
  "receipt-writer", "receipt-checker", "receipt-writer-reverse", "receipt-checker-reverse",
  "lost-Mira", "lost-Jules", "draft-Mira", "draft-Jules", "draft-Mira-reverse", "draft-Jules-reverse"] as const;
const steps = ["connect", "launch Chrome", "requester tab", "requester load",
  "Mira service", "Jules service", "Mira tab", "Jules tab", "Mira load", "Jules load",
  "Mira key", "Jules key", "Mira folder write", "Jules folder write", "Mira folder read", "Jules folder read",
  "enroll", "initial decisions", "first approval", "first check",
  "second approval", "second check", "acceptance", "receipt review", "outcome"] as const;
export type DeviceStep = typeof steps[number];
export const deviceInterruption = (trial: typeof deviceCases[number], step: DeviceStep) =>
  "device exercise " + trial + " · interrupted at " + step;
export const deviceInterruptions = new Set(deviceCases.flatMap(trial => steps.map(step => deviceInterruption(trial, step))));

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
