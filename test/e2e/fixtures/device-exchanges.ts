// The verifier may release only labels constructed from these fixed lists.
export const deviceCases = ["forward", "reverse", "deny", "withdraw", "meter", "pair", "pair-reverse", "handoff", "handoff-stop",
  "receipt-writer", "receipt-checker", "receipt-writer-reverse", "receipt-checker-reverse",
  "lost-Mira", "lost-Jules", "draft-Mira", "draft-Jules", "draft-Mira-reverse", "draft-Jules-reverse"] as const;
const steps = ["connect", "enroll", "initial decisions", "first approval", "first check",
  "second approval", "second check", "acceptance", "receipt review", "outcome"] as const;
export type DeviceStep = typeof steps[number];
export const deviceInterruption = (trial: typeof deviceCases[number], step: DeviceStep) =>
  "device exercise " + trial + " · interrupted at " + step;
export const deviceInterruptions = new Set(deviceCases.flatMap(trial => steps.map(step => deviceInterruption(trial, step))));
