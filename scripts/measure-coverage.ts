import { simulate } from "../src/simulation.ts";
import { coveragePlan, coverageResults, outcome, releaseDeadlineMs, type CoverageRow } from "./release-attention.ts";
import { writeTrials } from "./write-trials.ts";

const started = new Date().toISOString();
const trials: CoverageRow[] = [];
for (const item of coveragePlan()) {
  const { scenario, reverse, route } = item;
  const attention = { assessed: 0, missed: 0, uncertain: 0 };
  const start = performance.now();
  const report = await simulate({
    scenario, attention, mode: route === "rules" ? "rules" : "pi",
    scriptedWait: route === "first" || route === "all" ? route : undefined,
    order: reverse ? ["Sol", "Ren", "Jules", "Mira", "Kai"] : undefined,
  });
  const result = outcome(report);
  const wallUs = Math.ceil((performance.now() - start) * 1000);
  trials.push({ ...item, ...result, attention, scriptedCalls: report.piCalls, incomplete: report.incompleteCalls, wallUs });
}
writeTrials("coverage", { started, experiment: "release-coverage", model: null, deadlineMs: releaseDeadlineMs,
  scope: "Synthetic releases with controlled local Pi answers. No paid inference.", ...coverageResults(trials) }, trials);
