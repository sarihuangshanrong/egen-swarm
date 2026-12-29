// Shared with the offline signing page.
// A stopped review authenticates public observations for one admission.
// It cannot serve as a withdrawal, denial, acceptance or device command.
export function stoppedReviewStatement(invite: string, history: string) {
  return JSON.stringify(["Egen Swarm stopped review v1", invite, history]);
}

export type Verdict = "confirmed" | "disputed";
// This signature requires both ordered observations and acceptance.
export function acceptedStatement(invite: string, writer: string, text: string) {
  return JSON.stringify(["Egen Swarm accepted outcome v1", invite, writer,
    writer === "Mira" ? "Jules" : "Mira", "run/42", "empty-offline", "run/43", "cached-offline", 2, text, "accepted"]);
}
export function reviewStatement(invite: string, code: string, verdict: Verdict) {
  return JSON.stringify(["Egen Swarm outcome review v1", invite, code, verdict]);
}
