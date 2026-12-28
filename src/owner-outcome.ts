// Shared with the offline signing page. The host signs this fixed release
// exercise only after verifying the ordered observations and acceptance.
export type Verdict = "confirmed" | "disputed";
export function acceptedStatement(invite: string, writer: string, text: string) {
  return JSON.stringify(["Egen Swarm accepted outcome v1", invite, writer,
    writer === "Mira" ? "Jules" : "Mira", "run/42", "empty-offline", "run/43", "cached-offline", 2, text, "accepted"]);
}
export function reviewStatement(invite: string, code: string, verdict: Verdict) {
  return JSON.stringify(["Egen Swarm outcome review v1", invite, code, verdict]);
}
