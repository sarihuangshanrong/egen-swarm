import { mkdirSync, writeFileSync } from "node:fs";

export function writeTrials<T extends { started: string; complete: boolean; summary: object }>(
  name: "dispute" | "receipt" | "findings" | "snapshots" | "overlap" | "inspection" | "coverage" | "threads" | "context" | "amendments" | "clarifications" | "windows" | "isolated" | "offers" | "reentry" | "history" | "withdrawals" | "headers" | "history-clients" | "review" | "admission" | "review-observer" | "review-deadline" | "receiver" | "review-exit" | "review-interest" | "review-concurrent" | "pending-observer" | "observer-survival" | "runtimes" | "runtime-sessions" | "private-transfer" | "retry-transfer" | "owner-continuity", report: T, trials: object[],
) {
  const { started, complete, summary } = report;
  mkdirSync(".local", { recursive: true });
  const path = ".local/" + name + "-" + started.replaceAll(":", "-") + ".json";
  const prefix = JSON.stringify(report, null, 2).slice(0, -2);
  writeFileSync(path, prefix + ',\n  "trials": [\n    ' + trials.map(t => JSON.stringify(t)).join(",\n    ")
    + "\n  ]\n}\n", { flag: "wx" });
  console.table(summary);
  console.log(path);
  if (!complete) process.exitCode = 1;
}
