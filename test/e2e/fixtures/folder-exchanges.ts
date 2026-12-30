// The archive verifier may emit only these fixed interruptions. Advancing
// to a new exchange requires the preceding Chrome context to have closed.
export const folderExchanges = ["forward", "reverse", "deny", "withdraw", "overlap", "conflict",
  "disconnect", "cutover", "second-loss", "clear"] as const;

export const pendingActions = ["switch", "failure", "withdraw", "occupied"] as const;
const pendingSteps = ["setup", "staging", "recovery", "first check", "retest",
  "retest approval", "retest submission", "local acceptance", "report", "deadline"] as const;
export type PendingStep = typeof pendingSteps[number];
export const pendingInterruption = (member: "Mira" | "Jules", action: typeof pendingActions[number], step: PendingStep) =>
  "folder exchange " + member + "/" + action + " · interrupted at " + step;

export const folderInterruptions = folderExchanges.map((name, index) =>
  "folder exchange " + name + " · last completed " + (folderExchanges[index - 1] ?? "none"));
for (const member of ["Mira", "Jules"] as const) {
  for (const action of pendingActions) {
    for (const step of pendingSteps) folderInterruptions.push(pendingInterruption(member, action, step));
  }
}
