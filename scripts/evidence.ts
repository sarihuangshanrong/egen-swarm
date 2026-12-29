import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { compareHistory, directHistory } from "./history-comparison.ts";
import { privateResults, retryResults } from "./retry-transfer-metrics.ts";
import { concurrentResults, concurrentTradeoff } from "./concurrent-metrics.ts";
import { interestResults, interestTradeoff } from "./interest-metrics.ts";
import { exitResults, lookupThreshold } from "./exit-metrics.ts";
import { receiverResults, offsetMs, slowMs } from "./receiver-metrics.ts";
import { deadlineResults, publicationMs } from "./review-deadline-metrics.ts";
import { runtimeResults } from "./runtime-metrics.ts";
import { survivalResults } from "./survival-metrics.ts";
import { pendingResults } from "./pending-observer-metrics.ts";
import { observationResults } from "./review-observation-metrics.ts";
import { admissionResults } from "./admission-metrics.ts";
import { reviewResults } from "./review-metrics.ts";
import { clientResults } from "./history-client-metrics.ts";
import { historyResults } from "./history-metrics.ts";
import { withdrawalResults } from "./withdrawal-metrics.ts";
import { decisionFindings } from "./decision-findings.ts";
import { amendmentResults } from "./amendments.ts";
import { clarificationResults } from "./clarification-metrics.ts";
import { windowResults } from "./window-metrics.ts";
import { isolatedResults } from "./isolated-metrics.ts";
import { offerResults, reviewMs } from "./offer-metrics.ts";
import { policies as reentryPolicies, reentryResults, reentryReviewMs } from "./reentry-metrics.ts";
import { priceSource, typesafe, validRate } from "./jev-pricing.ts";
import { accuracy, modelPriceMatches, compareRelease, releaseGaps, replacementLimits, summarize, type Delivery } from "./metrics.ts";
import { overlapResults } from "./overlap-metrics.ts";
import { inspectionResults } from "./inspection-metrics.ts";
import { coverageResults, releaseDeadlineMs, reviewRelease } from "./release-attention.ts";
import { snapshotResults } from "./snapshot-transfer.ts";
import { findingDeadlineMs, findingResults } from "./finding-metrics.ts";
import { receiptDeadline, receiptResults } from "./receipt-metrics.ts";
import { disputeDeadline, disputeResults } from "./dispute-metrics.ts";
import { observerDeadline, observerResults } from "./observer-metrics.ts";
import { handoffDeadline, handoffResults } from "./handoff-metrics.ts";
import { contextDeadlineMs, contextResults } from "./context-selection.ts";
import { threadResults } from "./thread-metrics.ts";
import { reconnectDeadline, reconnectResults } from "./reconnect-metrics.ts";
import { reviewTransfer, transferDeadline } from "./transfer-metrics.ts";
import { reproducedRevisions, revisionDeadline, revisionResults } from "./revision-metrics.ts";
import { methodDeadline, methodResults } from "./method-metrics.ts";
import { ownerResults as continuityResults } from "./owner-continuity-metrics.ts";
import { reviewWriting } from "./writing.ts";
import { reviewedField } from "./owner-field.ts";
import { limitMs, ownerExperiments, ownerResults } from "./two-owners.ts";
import { attentionDeadlineMs, attentionPrices, attentionSummary, completeAttention, directPrices, verifyAttentionRows, verifyDecisionStop, type AttentionRow } from "./mixed.ts";

import { evidencePolicy } from "../src/inner-world.ts";
import { routes } from "../src/magpie-routes.ts";

type Run = Delivery & { mode: string };

// The attempted calls bound how many failures can belong to each backend.
// A status can be unknown (no HTTP response) or 200 (an unusable answer).
function checkComparisonUsage(row: Delivery) {
  const { jevCalls, piCalls, incomplete, jevFailureStatuses: failures } = row;
  for (const count of [jevCalls, piCalls, incomplete]) {
    assert.ok(Number.isSafeInteger(count) && count >= 0, "Invalid attempt count");
  }
  if (failures !== undefined) {
    assert.ok(Array.isArray(failures) && failures.length > 0 && failures.length <= jevCalls,
      "Invalid Jev failure count");
    assert.ok(failures.every(code => code === null || (Number.isInteger(code) && code >= 100 && code <= 599)),
      "Invalid Jev failure status");
    assert.equal(row.estimatedModelUsd, null, "Failed Jev calls have no confirmed estimate");
  }
  const remaining = incomplete - (failures?.length ?? 0);
  assert.ok(remaining >= 0 && remaining <= piCalls, "Incomplete calls do not match recorded failures");
  assert.ok(row.estimatedModelUsd === null || (Number.isFinite(row.estimatedModelUsd) && row.estimatedModelUsd >= 0),
    "Missing or invalid model estimate");
}

// Recalculate outcomes from redacted trial rows. The reviewer still checks provenance and scope.
export function evidence(root: string, roadmap: string) {
  const paired = new Set<string>();
  const mixed = new Set<string>();
  let transfer = false;
  let revisions = false;
  let operators = false;
  const reports = readdirSync(root).filter(file => file.endsWith(".json")).map(file => {
    const raw = readFileSync(resolve(root, file), "utf8");
    assert.doesNotMatch(raw, /"(responseId|apiKey|ticket|marker|pin|signature|owner|prompt|memories|headers|authorization|privateText)"\s*:/i);
    assert.doesNotMatch(raw, /"(proof|consent|challenge|statement)"\s*:\s*"|-----BEGIN (?:PUBLIC|PRIVATE) KEY-----/i);
    const data = JSON.parse(raw);
    return { file: data.inference === "simulated" ? file + " [simulated]" : file, data };
  });
  for (const { file, data } of reports.sort((a, b) => a.data.started.localeCompare(b.data.started))) {
    if (data.experiment === "writing") {
      const { summary } = reviewWriting(data);
      console.log(file, summary.supported, "peer endorsements ·", summary.missingChecks,
        "missing checks ·", summary.verifiedDeliveries, "deliveries");
      continue;
    }
    if (data.experiment === "owner-field") {
      const { reviewed, summary } = reviewedField(data);
      if (reviewed) operators = true;
      console.log(file, summary.verified, "deliveries ·", summary.missingChecks, "missing checks ·",
        summary.disputed, "disputes ·", reviewed ? "operator review recorded" : "operator review outstanding");
      continue;
    }
    const metered = data.inference === "live" && Object.values(routes).some(route => route.model === data.model);
    const rate = data.jevPricing ?? data.jevUsdPerRequest;
    let comparisonRoute = data.model;
    if (data.jevPricing !== undefined || data.jevPriceSource !== undefined) {
      assert.equal(data.jevPricing, typesafe);
      assert.equal(data.jevPriceSource, priceSource);
      assert.equal(data.jevUsdPerRequest, undefined);
      const models = new Set<string>();
      for (const row of data.trials as Delivery[]) {
        if (row.estimatedModelUsd !== null) assert.ok(modelPriceMatches(row, rate), "Invalid token estimate");
        for (const input of row.jevInputs ?? []) if (input) models.add(input.model);
      }
      comparisonRoute = models.size === 1 ? JSON.stringify([data.model, rate, ...models]) : undefined;
    } else if (rate != null) {
      assert.equal(typeof rate, "number");
      comparisonRoute = JSON.stringify([data.model, rate]);
    }
    if (["paired", "mixed", "history"].includes(data.experiment)) {
      for (const row of data.trials as Delivery[]) {
        checkComparisonUsage(row);
        if (data.jevPricing === undefined && row.estimatedModelUsd !== null) {
          assert.ok(modelPriceMatches(row, rate), "Invalid flat-rate estimate");
        }
      }
    }
    const calibrated = ["history", "history-pi", "mixed", "mixed-pi", "paired", "baseline"].includes(data.experiment)
      && (data.maxOutputTokens !== undefined || data.reasoningEffort !== undefined);
    if (data.evidencePolicy !== undefined) {
      assert.equal(data.evidencePolicy, evidencePolicy);
      if (comparisonRoute) comparisonRoute = JSON.stringify([comparisonRoute, data.evidencePolicy]);
    }
    if (calibrated) {
      assert.deepEqual([data.model, data.maxOutputTokens, data.reasoningEffort], [routes.zcode.model, 1024, "none"]);
      if (comparisonRoute) comparisonRoute = JSON.stringify([comparisonRoute, data.maxOutputTokens, data.reasoningEffort]);
    }
    if (data.experiment === "history-pi" || data.experiment === "mixed-pi" || (calibrated && data.experiment === "baseline")) {
      assert.ok(data.meter && (metered || data.inference === "simulated"));
      assert.equal(rate, null);
      assert.equal(data.trials.some((r: Delivery) => r.jevCalls !== 0 || r.jevTokens !== 0 || r.jevInputs), false);
      for (const row of data.trials as Delivery[]) {
        if (row.estimatedModelUsd !== null) assert.ok(modelPriceMatches(row), "Invalid Pi estimate");
      }
    }
    if (data.meter !== undefined) {
      const rows: Delivery[] = data.trials;
      const { attempts, matched, reads, elapsedMs } = data.meter;
      const prices = rows.flatMap(r => r.piEstimatesUsd ?? []);
      assert.equal(attempts, rows.reduce((n, r) => n + r.piCalls, 0), "Wrong Pi attempt count");
      assert.equal(prices.length, attempts, "Missing Pi estimates");
      assert.equal(matched, prices.filter(price => price !== null && Number.isFinite(price) && price > 0).length,
        "Wrong Pi match count");
      assert.ok(Number.isSafeInteger(reads) && reads >= 0 && reads <= 3 && (!matched || reads > 0));
      assert.ok(Number.isSafeInteger(elapsedMs) && elapsedMs >= 0);
    }
    if (data.experiment === "retry-transfer" || data.experiment === "private-transfer") {
      assert.equal(data.model, null);
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.publicationMs, publicationMs);
      const report = data.experiment === "private-transfer" ? privateResults(data.trials) : retryResults(data.trials);
      assert.deepEqual(data.summary, report.summary);
      assert.equal(data.complete, report.complete);
      console.log(file, Object.entries(report.summary).map(([key, item]) => key + " " + item.timely + "/"
        + item.attempts + " timely (" + item.verified + " verified, " + item.missed + " missed recoveries, "
        + item.launches + " launches, " + item.lookups + " lookups including " + item.priorLookups
        + " earlier, " + item.uselessRetries + " fruitless retries)").join(" · "), report.complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "review-concurrent") {
      assert.equal(data.model, null);
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.publicationMs, publicationMs);
      const report = concurrentResults(data.trials);
      assert.deepEqual(data.summary, report.summary);
      assert.equal(data.complete, report.complete);
      const trade = concurrentTradeoff(data.trials);
      console.log(file, Object.entries(report.summary).map(([key, item]) => key + " " + item.timely + "/"
        + item.questions + " timely (" + item.verified + " verified, " + item.launches + " launches, "
        + item.decisions + " decisions, " + item.lookups + " lookups, " + item.pending + " pending)"
      ).join(" · "), trade ? "· same retry opportunity saved " + trade.saved + " lookups at "
        + trade.added + " extra decisions" : "· comparison unavailable");
      continue;
    }
    if (data.experiment === "review-interest") {
      assert.equal(data.model, null);
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.publicationMs, publicationMs);
      const report = interestResults(data.trials);
      const { complete, summary } = report;
      const trade = interestTradeoff(report);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([key, item]) => key + " " + item.timely + "/"
        + item.attempted + " timely (" + item.verified + " verified, " + item.launches + " launches, "
        + (item.turns + item.offers + item.publications) + " decisions, " + item.lookups + " lookups, " + item.pending + " pending)"
      ).join(" · "), trade ? "· " + trade.decisionsPerSavedLookup + " extra decisions per avoided lookup"
        : "· comparison unavailable");
      continue;
    }
    if (data.experiment === "review-exit") {
      assert.equal(data.model, null);
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.publicationMs, publicationMs);
      const report = exitResults(data.trials);
      assert.deepEqual(data.summary, report.summary);
      assert.equal(data.complete, report.complete);
      const threshold = lookupThreshold(report);
      console.log(file, Object.entries(report.summary).map(([key, item]) => key + " " + item.verified + "/"
        + item.attempted + " verified (" + item.launches + " launches, " + item.lookups + " status requests, "
        + item.pending + " pending)").join(" · "), threshold === null ? "· comparison unavailable"
        : "· break-even " + threshold.toFixed(3) + " simulated launch units per lookup");
      continue;
    }
    if (data.experiment === "receiver") {
      assert.equal(data.model, null);
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.publicationMs, publicationMs);
      assert.equal(data.slowMs, slowMs);
      assert.equal(data.offsetMs, offsetMs);
      const { complete, summary } = receiverResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([key, item]) => key + " " + item.timely + "/"
        + item.attempted + " timely (" + item.eventual + " eventual, " + item.pending + " unresolved reads, "
        + item.launches + " launches, " + item.msPerTimely?.toFixed(2) + " ms per timely result)"
      ).join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "review-deadline") {
      assert.equal(data.receiver ?? "blocking", file.endsWith("-async.json") ? "async" : "blocking");
      assert.equal(data.model, null);
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.publicationMs, publicationMs);
      assert.equal(data.deferMs, 25);
      assert.match(data.cliVersion, /^\d+\.\d+\.\d+$/);
      const { complete, summary } = deadlineResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([key, item]) => key + " " + item.timely + "/"
        + item.attempted + " timely (" + item.latePosts + " late, " + item.withheld + " withheld, "
        + item.launches + " launches, " + item.requests + " observations, "
        + (item.msPerTimely === null ? "no timely result" : item.msPerTimely.toFixed(2) + " ms per timely result")
        + ")").join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "runtimes" || data.experiment === "runtime-sessions") {
      assert.equal(data.model, null);
      assert.equal(data.deadlineMs, limitMs);
      const { complete, summary } = runtimeResults(data.trials, data.experiment === "runtime-sessions");
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([mode, item]) => mode + " " + item.verified
        + " verified, " + item.blocked + " blocked, " + item.requests + " scripted requests, "
        + item.failed + " failed attempts").join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "observer-survival") {
      assert.equal(data.model, null);
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.publicationMs, publicationMs);
      if (data.complete) assert.match(data.cliVersion, /^\d+\.\d+\.\d+$/);
      const { complete, summary } = survivalResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([mode, item]) => mode + " " + item.verified
        + "/" + item.attempts + " verified (" + item.durable + " reopened, " + item.killed + " killed, "
        + item.failedStarts + " failed starts, " + item.launches + " launches)").join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "pending-observer") {
      assert.equal(data.model, null);
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.publicationMs, publicationMs);
      if (data.complete || data.trials.some((row: { processes: number }) => row.processes)) {
        assert.match(data.cliVersion, /^\d+\.\d+\.\d+$/);
      }
      const { complete, summary } = pendingResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([route, item]) => route + " " + item.timely
        + "/" + item.attempts + " timely (" + item.verified + " verified, " + item.missed
        + " missed, " + item.lookups + " queries, " + item.processes + " CLI starts, "
        + item.launches + " launches)").join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "review-observer") {
      assert.equal(data.model, null);
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.match(data.cliVersion, /^\d+\.\d+\.\d+$/);
      const { complete, summary } = observationResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([route, item]) => route + " " + item.verified
        + "/" + item.attempted + " verified (" + item.missed + " missed, " + item.launches
        + " launches, " + item.processes + " CLI starts, " + item.msPerVerified?.toFixed(2)
        + " ms per finding)").join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "owner-continuity") {
      assert.equal(data.model, null);
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.publicationMs, publicationMs);
      const { complete, summary, unchanged } = continuityResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([route, item]) => route + " " + item.verified
        + "/" + item.attempts + " verified (" + item.timely + " timely, " + item.unauthorizedReads
        + " unauthorized reads, " + item.unanswered + " unanswered, " + item.launches
        + " launches including acquisition)").join(" · "), complete ? "" : "· incomplete");
      if (unchanged) console.log("Without substitutions", Object.entries(unchanged).map(([route, item]) =>
        route + " " + item.verified + "/" + item.attempts + " verified in " + item.launches + " launches").join(" · "));
      continue;
    }
    if (data.experiment === "review-admission") {
      assert.equal(data.model, null);
      assert.equal(data.deadlineMs, findingDeadlineMs);
      const { complete, summary } = admissionResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([route, item]) => route + " " + item.verified
        + "/" + item.attempted + " verified (" + item.rejected + " keys refused, " + item.launches
        + " launches, " + item.msPerVerified?.toFixed(2) + " ms per finding)").join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "review-recovery") {
      assert.equal(data.model, null);
      assert.equal(data.deadlineMs, findingDeadlineMs);
      const { complete, summary } = reviewResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([route, item]) => route + " " + item.verified
        + "/" + item.attempted + " verified (" + item.lost + " lost, " + item.pending
        + " pending, " + item.launches + " launches)").join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "history-clients") {
      assert.equal(data.model, null);
      assert.equal(data.deadlineMs, findingDeadlineMs);
      const { complete, summary } = clientResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([policy, item]) => policy + " " + item.verified
        + "/" + item.attempted + " verified (" + item.missed + " missed, " + item.messages
        + " messages, " + item.launches + " launches)").join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "withdrawal-transfer" || data.experiment === "withdrawal-header") {
      assert.equal(data.model, null);
      assert.equal(data.deadlineMs, findingDeadlineMs);
      const { complete, summary } = withdrawalResults(data.trials, data.experiment === "withdrawal-header");
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).filter(([name]) => name.endsWith("-all")).map(([name, item]) =>
        name.slice(0, -4) + " " + item.verified + "/" + item.attempted + " verified ("
        + item.staleRefusals + " stale refusals, " + item.launches + " launches, "
        + (item.evidenceReads + item.rechecks) + " revalidations)").join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (["citation-history", "history", "history-pi"].includes(data.experiment)) {
      const live = data.experiment !== "citation-history";
      assert.equal(data.deadlineMs, live ? attentionDeadlineMs : findingDeadlineMs);
      if (live) assert.ok(metered || data.inference === "simulated", "Unrecognized live history model");
      else assert.equal(data.model, null);
      if (live) {
        assert.equal(data.lookupDeadlineMs, findingDeadlineMs);
        for (const [i, row] of data.trials.entries()) {
          verifyDecisionStop(row, i === data.trials.length - 1);
          if (row.incomplete || row.actual === "uncertain") assert.equal(row.result, null);
        }
      }
      const scores = !live ? historyResults(data.trials)
        : data.experiment === "history-pi" ? directHistory(data.trials) : compareHistory(data.trials, rate);
      if ("disputes" in scores) {
        assert.deepEqual(data.disputes, scores.disputes);
        if (data.experiment === "history-pi") assert.equal(data.comparison, undefined);
        for (const { snapshot, reviewer, route, outcome, assessmentMs } of scores.disputes) {
          console.log(file, snapshot, reviewer, route, outcome, assessmentMs + "ms");
        }
      }
      assert.deepEqual(data.summary, scores.summary);
      assert.equal(data.complete, scores.complete);
      if ("comparison" in scores) assert.deepEqual(data.comparison, scores.comparison);
      console.log(file, Object.entries(scores.summary).map(([mode, item]) => mode + " " + item.verified
        + "/" + item.attempted + " cited (" + item.unsupported + " unsupported, "
        + ("units" in item ? item.units : item.reads) + " reads, "
        + (item.observedTrials === item.attempted && item.attempted
          ? item.retiredRefusals + " withdrawn replies refused, " + item.unexpectedReplies + " unexpected replies"
          : "refusals unobserved") + ")").join(" · "),
        scores.complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "client-reentry") {
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.reentryReviewMs, reentryReviewMs);
      assert.equal(data.model, null);
      const { complete, summary } = reentryResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, reentryPolicies.map(policy => {
        const s = summary[policy + "-all"]!;
        return policy + " " + s.verified + "/" + s.attempted + " verified (" + s.pending
          + " pending, " + s.discarded + " discarded, " + s.units + " launches)";
      }).join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "offer-recovery") {
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.reviewMs, reviewMs);
      assert.equal(data.model, null);
      const { complete, summary } = offerResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, ["expiry", "return"].map(policy => {
        const s = summary[policy + "-all"]!;
        const ms = summary[policy + "-retained"]!.meanReopenMs;
        return policy + " " + s.verified + "/" + s.attempted + " verified (" + s.pending
          + " pending, " + s.units + " launches, retained mean reopen " + (ms?.toFixed(2) ?? "unknown") + " ms)";
      }).join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "isolated-questions") {
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.model, null);
      const { complete, summary } = isolatedResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, ["immediate", "notice", "mixed", "recheck"].map(policy => {
        const s = summary[policy + "-all"]!;
        return policy + " " + s.qualified + "/" + s.attempted + " qualified (" + s.missed
          + " missed, " + s.attempts + " sends, " + s.posts + " public questions)";
      }).join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "response-windows" || data.experiment === "window-feedback") {
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.model, null);
      const { complete, summary } = windowResults(data.trials, data.experiment === "window-feedback");
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([policy, s]) =>
        policy + " " + s.qualified + "/" + s.attempted + " new findings (" + s.missed
          + " missed windows, " + s.posts + " questions, " + (s.seed + s.lookups) + " full notice reads)"
      ).join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "clarifications") {
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.model, null);
      const { complete, summary } = clarificationResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, ["silent", "immediate", "delayed"].map(policy => {
        const s = summary[policy + "-all"]!;
        return policy + " " + s.qualified + "/" + s.attempted + " qualified (" + s.posts
          + " questions, " + s.unanswered + " unanswered questions, " + s.answers + " requester replies)";
      }).join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "amendments") {
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.model, null);
      const { complete, summary } = amendmentResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([route, s]) =>
        route + " " + s.qualified + "/" + s.attempted + " qualified (" + s.missed + " missed, "
          + s.falseWakes + " false wakes, " + s.deferred + " deferred)"
      ).join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "context-selection") {
      assert.equal(data.deadlineMs, contextDeadlineMs);
      assert.equal(data.model, null);
      const { complete, summary } = contextResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, "Clean local Pi inputs · topic", summary.topic.clean + "/" + data.trials.length,
        "· scoped", summary.thread.clean + "/" + data.trials.length, complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "thread-transfer" || data.experiment === "thread-controls") {
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.model, null);
      const { complete, summary } = threadResults(data.trials, data.experiment === "thread-controls");
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([route, s]) =>
        route + " " + s.cited + "/" + s.attempted + " cited (" + s.correct + " with correct attention, "
          + s.missed + " missed, " + s.units + " launches)"
      ).join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "release-coverage") {
      assert.equal(data.deadlineMs, releaseDeadlineMs);
      assert.equal(data.model, null);
      const { summary, complete } = coverageResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, "offline controls ·", Object.entries(summary).map(([route, s]) =>
        route + " " + s.verified + "/" + s.attempted + " (" + s.missed + "/" + s.assessed + " missed)"
      ).join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "inspection-recovery") {
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.model, null);
      const { summary, complete } = inspectionResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, ["continuous", "restart"].map(route => {
        const s = summary[route + "-all"]!;
        return route + " " + s.verified + "/" + s.attempted + " (" + s.units + " launches, "
          + s.pending + " pending, " + s.msPerVerified?.toFixed(2) + " ms per verified finding)";
      }).join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "archive-overlap" || data.experiment === "archive-interruptions") {
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.timeoutMs, 25);
      assert.equal(data.model, null);
      const { summary, complete } = overlapResults(data.trials, data.experiment === "archive-interruptions");
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([route, s]) =>
        route + " " + s.verified + "/" + s.attempted + " (" + s.units + " launches)"
      ).join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "snapshot-transfer") {
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.model, null);
      const { summary, complete } = snapshotResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([mode, s]) =>
        mode + " " + s.verified + "/" + s.attempted + " (" + s.wrong + " wrong statuses, " + s.reads + " reads)"
      ).join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "mixed-findings") {
      assert.equal(data.deadlineMs, findingDeadlineMs);
      assert.equal(data.model, null);
      const { summary, complete } = findingResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([mode, s]) =>
        mode + " " + s.verified + "/" + s.attempted + " (" + s.missed + " missed, "
          + s.units + " reads, " + (s.unitsPerVerified ?? "unknown") + " per verified finding)"
      ).join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "receipt-recovery") {
      assert.equal(data.deadlineMs, receiptDeadline);
      assert.equal(data.model, null);
      const { summary, complete } = receiptResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([route, r]) =>
        route + " " + r.verified + " verified, " + (r.exact ?? "unknown") + " exact replies, "
          + r.stopped + " blocked, " + r.missed + " missed"
      ).join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "dispute-recovery") {
      assert.equal(data.deadlineMs, disputeDeadline);
      assert.equal(data.model, null);
      const { summary, complete } = disputeResults(data.trials);
      assert.deepEqual(data.summary, summary);
      assert.equal(data.complete, complete);
      console.log(file, Object.entries(summary).map(([route, r]) =>
        route + " " + r.verified + " verified, " + r.stopped + " blocked, " + r.missed + " missed"
      ).join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    if (data.experiment === "observer-reconnect") {
      assert.equal(data.deadlineMs, reconnectDeadline);
      assert.equal(data.model, null);
      assert.ok(typeof data.cliVersion === "string" && data.cliVersion.length > 0);
      const summary = reconnectResults(data.trials);
      assert.deepEqual(data.summary, summary);
      console.log(file, summary.verified + "/" + summary.cases, "verified ·", summary.extraWakes,
        "extra wakes ·", summary.missed, "missed ·", summary.requestsPerVerified ?? "unknown", "requests per delivery");
      continue;
    }
    if (data.experiment === "handoff") {
      assert.equal(data.deadlineMs, handoffDeadline);
      assert.equal(data.model, null);
      assert.ok(typeof data.cliVersion === "string" && data.cliVersion.length > 0);
      const summary = handoffResults(data.trials);
      assert.deepEqual(data.summary, summary);
      console.log(file, Object.entries(summary).map(([route, r]) =>
        route + " " + r.verified + "/" + r.cases + " (" + r.requests + " requests, " + r.missed + " missed)"
      ).join(" · "));
      continue;
    }
    if (data.experiment === "openclaw-reuse") {
      assert.equal(data.deadlineMs, observerDeadline);
      assert.ok(typeof data.cliVersion === "string" && data.cliVersion.length > 0);
      const observed = observerResults(data.trials);
      assert.deepEqual(data.summary, observed);
      console.log(file, "CLI ms per usable observation · fresh", observed.fresh.msPerUsable ?? "unknown",
        "· reused", observed.reuse.msPerUsable ?? "unknown", observed.complete ? "" : "· incomplete");
      continue;
    }
    const ownerMode = ownerExperiments.get(data.experiment);
    if (ownerMode !== undefined) {
      assert.equal(data.deadlineMs, limitMs);
      assert.equal(data.model, null);
      const summary = ownerResults(data.trials, ownerMode);
      for (const [field, value] of Object.entries(summary)) assert.deepEqual(data[field], value);
      console.log(file, summary.verified, "verified deliveries ·", summary.stopped, "negative controls blocked ·",
        summary.deniedReads, "peer reads denied", summary.complete ? "" : "· incomplete");
      continue;
    }
    if (["mixed-rules", "mixed", "mixed-pi"].includes(data.experiment)) {
      const kind = data.experiment === "mixed-pi" ? "pi" : data.experiment === "mixed" ? "paired" : "controls";
      const rows: AttentionRow[] = data.trials;
      assert.equal(data.deadlineMs, attentionDeadlineMs);
      verifyAttentionRows(rows, kind);
      assert.equal(data.complete, completeAttention(rows, kind));
      assert.deepEqual(data.summary, attentionSummary(rows));
      if (data.findings) {
        const findings = decisionFindings(rows, data.findings.outcomes, kind, rate);
        assert.deepEqual(data.findings, findings);
        if ("comparison" in findings) {
          const { reasons, estimatedModelSavingsPct } = findings.comparison;
          console.log(file, "Jev vs Pi estimated model savings per cited answer",
            estimatedModelSavingsPct === null ? "unknown · " + reasons.join(", ") : estimatedModelSavingsPct.toFixed(2) + "%");
        }
        console.log(file, Object.entries(findings.summary).map(([mode, item]) => mode + " " + item.verified
          + "/" + item.attempted + " cited (" + item.reads + " reads, estimated USD/finding "
          + (item.usdPerVerified ?? "unknown") + ")").join(" · "));
      }
      if (kind === "pi") {
        assert.ok(data.findings);
        const prices = directPrices(rows);
        assert.deepEqual(data.prices, prices);
        console.log(file, "Direct Pi only · estimated USD per correct on-time judgment", prices.magpie.usdPerCorrect ?? "unknown");
      } else if (kind === "paired") {
        const prices = attentionPrices(rows, rate);
        assert.deepEqual(data.prices, prices);
        if (metered && comparisonRoute && data.complete && prices.priced && data.findings && ["rules", "magpie", "jev"].every(mode =>
          data.findings.summary[mode].usdPerVerified !== null)) mixed.add(comparisonRoute);
        console.log(file, "Estimated USD per correct on-time judgment · rules", prices.rules.usdPerCorrect ?? "unknown",
          "· Pi", prices.magpie.usdPerCorrect ?? "unknown", "· Jev with escalation", prices.jev.usdPerCorrect ?? "unknown");
      }
      console.log(file, Object.entries(data.summary).map(([mode, value]) => {
        const s = value as ReturnType<typeof accuracy>;
        return mode + " " + s.correct + "/" + s.cases + " (" + s.missed + " missed, " + s.unnecessary + " false wakes)";
      }).join(" · "), data.complete ? "" : "· partial");
      continue;
    }
    if (data.experiment === "method-transfer") {
      assert.equal(data.deadlineMs, methodDeadline);
      assert.equal(data.model, null);
      const summary = methodResults(data.trials);
      assert.deepEqual(data.summary, summary);
      console.log(file, Object.entries(summary).map(([name, s]) =>
        name + " " + s.verified + "/" + s.cases + " (" + (s.parsesPerVerified ?? "unknown")
          + " parses per finding, " + s.missed + " missed)"
      ).join(" · "));
      continue;
    }
    if (data.experiment === "lane-revisions") {
      assert.equal(data.deadlineMs, revisionDeadline);
      assert.equal(data.model, null);
      const summary = revisionResults(data.trials);
      assert.deepEqual(data.summary, summary);
      if (reproducedRevisions(data.trials, summary)) revisions = true;
      console.log(file, Object.entries(summary).map(([policy, s]) =>
        policy + " " + s.verified + "/" + s.cases + " (" + s.missed + " missed, " + s.redundant + " redundant)"
      ).join(" · "));
      continue;
    }
    if (data.experiment === "growth") {
      if (data.reasoningEffort !== undefined) {
        assert.ok(["low", "none"].includes(data.reasoningEffort));
        assert.equal(data.model, routes.zcode.model);
      }
      if (data.maxOutputTokens !== undefined) {
        assert.ok(data.maxOutputTokens === 128 || (data.maxOutputTokens === 1024 && data.model === routes.zcode.model));
      }
      const pilot = file.endsWith("-pilot.json");
      const interrupted = data.interrupted === true;
      if (interrupted) assert.ok(!pilot && data.complete === false);
      const { summary, complete } = reviewTransfer(data.trials, pilot ? "pilot" : interrupted ? "interrupted" : "full");
      assert.deepEqual(data.summary, summary);
      if ("deadlineMs" in data) assert.equal(data.deadlineMs, transferDeadline);
      if ("complete" in data) assert.equal(data.complete, complete);
      if (metered && complete && data.complete === true && data.deadlineMs === transferDeadline) transfer = true;
      console.log(file, Object.entries(summary).map(([c, result]) => {
        const cost = result.estimatedModelUsd;
        const unit = cost === null || !result.correct ? "unknown" : (cost / result.correct).toPrecision(4);
        return c + " " + result.correct + "/" + result.cases + " (estimated USD/correct judgment " + unit + ")";
      }).join(" · "), complete ? "" : "· incomplete");
      continue;
    }
    assert.ok(["paired", "baseline"].includes(data.experiment));
    const rows: Run[] = data.trials;
    const review = reviewRelease(rows, data.experiment === "paired", data.releaseProtocol);
    if (calibrated && data.experiment === "baseline") assert.ok(rows.every(r => r.attention));
    const arm = (mode: string) => rows.filter(r => r.mode === mode);
    const matched = !releaseGaps(arm("rules"), arm("magpie"), arm("jev")).length;
    assert.deepEqual(summarize(arm("rules")), data.rules);
    assert.deepEqual(summarize(arm("magpie")), data.magpie);
    assert.deepEqual(arm("jev").length ? summarize(arm("jev")) : null, data.hybrid);
    assert.equal(data.deadlineMs, 30_000);
    assert.deepEqual(compareRelease(arm("rules"), arm("magpie"), arm("jev"), rate), data.comparison);
    if (review.complete && metered && comparisonRoute && matched && data.experiment === "paired" && validRate(rate)
      && rows.every(r => !r.incomplete && r.estimatedModelUsd !== null)
      && data.magpie.usdPerVerified > 0 && data.hybrid?.usdPerVerified > 0
      && data.comparison.reasons.every((reason: string) =>
        reason === "Lost verified delivery" || reason === "Additional missed wakes")
      && arm("jev").every(r => r.jevCalls > 0) && arm("magpie").every(r => r.piCalls > 0)) paired.add(comparisonRoute);
    const savings = data.comparison.estimatedModelSavingsPct;
    console.log(file, review.legacy ? "historical summary only" : review.checked + "/" + rows.length + " outcomes checked",
      "· Pi verified", data.magpie.verified + "/" + data.magpie.attempted,
      "· estimated model USD per verified delivery", data.magpie.usdPerVerified?.toPrecision(4) ?? "unknown",
      "· Pi missed wakes", data.magpie.attention?.missed ?? "unknown",
      "· Jev route missed wakes", data.hybrid?.attention?.missed ?? "unknown",
      "· Jev savings", savings == null ? "unknown" : savings.toFixed(2) + "%");
    const limits = replacementLimits(arm("magpie"));
    if (limits) console.log("Hypothetical one-for-one break-even USD per request without fallback · pooled",
      limits.pooled.toPrecision(4), "· case range", limits.lowest.toPrecision(4), "to", limits.highest.toPrecision(4));
  }
  if (/^\| 6 · [^|]+\| Verified /m.test(roadmap)) {
    assert.ok(paired.size, "Missing priced, matched Jev and Pi evidence");
    assert.ok(mixed.size, "Missing complete priced mixed attention comparison");
    assert.ok([...paired].some(model => mixed.has(model)), "Comparisons require the same Magpie route and Jev pricing basis");
    assert.ok(operators, "Missing independent owner field review");
  }
  if (/^\| 7 · [^|]+\| Verified /m.test(roadmap)) {
    assert.ok(transfer, "Missing complete transfer controls");
    assert.ok(revisions, "Missing stale reference controls");
  }
}
