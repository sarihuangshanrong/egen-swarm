import { findingDeadlineMs } from "./finding-metrics.ts";
import { offerPlan, offerResults, reviewMs, type OfferRow } from "./offer-metrics.ts";
import { offerTrial } from "./offer-trial.ts";
import { writeTrials } from "./write-trials.ts";

if (process.platform !== "darwin") throw new Error("The two local sandboxes require macOS");
const started = new Date().toISOString();
const trials: OfferRow[] = [];
let scores: ReturnType<typeof offerResults> | undefined;
try {
  for (const plan of offerPlan) {
    const row = await offerTrial(plan);
    trials.push(row);
    if (row.interrupted) break;
  }
  scores = offerResults(trials);
} finally {
  writeTrials("offers", { started, experiment: "offer-recovery", reviewMs, model: null, node: process.version,
    scope: "Two macOS clients, reconnect after volunteering, synthetic grants. One unit per local archive launch. No inference.",
    deadlineMs: findingDeadlineMs, ...(scores ?? { complete: false, summary: {} }) }, trials);
}
