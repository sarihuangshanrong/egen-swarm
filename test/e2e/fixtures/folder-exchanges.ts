// The archive verifier may emit only these fixed interruptions. Advancing
// to a new exchange requires the preceding Chrome context to have closed.
export const folderExchanges = ["forward", "reverse", "deny", "withdraw", "overlap", "conflict",
  "disconnect", "cutover", "second-loss", "clear"] as const;

export const folderInterruptions = folderExchanges.map((name, index) =>
  "folder exchange " + name + " · last completed " + (folderExchanges[index - 1] ?? "none"));
