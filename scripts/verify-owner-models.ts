import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { launchChrome } from "./chrome.ts";
import { zcodeModel } from "../src/magpie.ts";
import { checkBrowser } from "./desk-browser.ts";
import { clientsAvailable } from "./desk-mlx.ts";
import { zcodeEngine } from "./desk-model.ts";
import { deskUsage } from "./desk-usage.ts";
import { caseId } from "./owner-observations.ts";
import { ownerRoom } from "./owner-room.ts";
import { compareOwners, ownerCosts, ownerField } from "./owner-field.ts";
import { startOwners } from "./owners.ts";

// Standalone synthetic experiment. Live options require explicit
// account authorization. No active desk, owner or saved room is used.
const args = process.argv.slice(2);
const reverse = args[1] === "--reverse";
const extra = args.slice(reverse ? 2 : 1);
const only = extra[0] === "--only=Mira" ? "Mira" : extra[0] === "--only=Jules" ? "Jules" : undefined;
const scenario = extra[only ? 1 : 0]?.match(/^--case=(recovered|withdrawn|denied|expired|unclaimed|incomplete|unusable|unavailable|followup|requested)$/)?.[1];
const requested = scenario === "requested";
if (requested) assert.ok(!only, "The retest pause requires both hosted clients");
const followup = scenario === "followup" || requested;
if (followup && only) assert.equal(only, reverse ? "Mira" : "Jules",
  "For a single-client follow-up connect the second member");
const unclaimed = scenario === "unclaimed";
const unavailable = scenario === "unavailable";
const expectedIssue = unavailable ? "setup" : scenario === "unusable" ? "choice"
  : scenario === "incomplete" ? "exchange" : undefined;
const negative = unclaimed || !!expectedIssue;
if (negative) assert.ok(args[0] === "--review" && only === (reverse ? "Mira" : "Jules"),
  "A simulated retest gap requires a scripted review with only the second member connected");
const specific = (scenario === "recovered" || requested || negative) && extra.at(-1) === "--specific";
const halt = !!scenario && scenario !== "recovered" && !negative && !followup;
const review = (args[0] === "--review" || args[0] === "--live-review") && extra.length === Number(!!only) + Number(!!scenario) + Number(specific);
const live = (args.length === 1 && args[0] === "--live") || (review && args[0] === "--live-review");
const control = args.length === 1 && args[0] === "--control";
const clarify = args.length === 1 && args[0] === "--clarify";
const withdraw = args.length === 1 && args[0] === "--withdraw";
assert.ok(!args.length || live || review || control || clarify || withdraw,
  "Use --control, --clarify, --withdraw or --live separately, or --review or --live-review with optional --reverse, --only=Mira|Jules and --case=recovered|withdrawn|denied|expired|followup|requested. The unclaimed, incomplete, unusable and unavailable controls require --review. Use --specific for recovered, requested or the retest controls");
let disconnected = 0;
assert.ok(clientsAvailable(), "Install both clients first");
const prompts: string[] = [];
const checks: string[] = [];
const gateway = createServer(async (req, res) => {
  if (req.url === "/v1/models") {
    const data = unavailable && prompts.length === 2 ? [] : [{ id: zcodeModel }];
    return res.end(JSON.stringify({ data }));
  }
  if (req.url !== "/v1/chat/completions" || req.method !== "POST" || req.headers.authorization) {
    return res.writeHead(403).end();
  }
  let body = "";
  for await (const chunk of req) body += chunk;
  const { messages } = JSON.parse(body);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].role, "user");
  const prompt = messages[0].content;
  assert.doesNotMatch(prompt, /run\/4|[a-f0-9-]{36}|Mira|Jules|user|owner|key|session|failed|succeeded/i);
  const waitForRetest = (unclaimed || followup) && prompts.length === (only ? 2 : 4);
  const wait = waitForRetest || (!only && (control || clarify || review) && prompts.length === 2);
  if (wait) assert.match(prompt, waitForRetest ? /after online setup/ : /fresh installation/);
  assert.equal(prompt.includes("separate approval"), specific && prompts.length >= (only ? 1 : 2));
  prompts.push(prompt);
  if (withdraw) {
    res.once("close", () => {
      if (!res.writableEnded && ++disconnected === 2) gateway.emit("cancelled");
    });
    if (prompts.length === 2) gateway.emit("waiting");
    return;
  }
  res.end(JSON.stringify({ id: "fixture-" + prompts.length, model: zcodeModel,
    choices: [{ finish_reason: scenario === "incomplete" && prompts.length === 3 ? "length" : "stop",
      message: { content: scenario === "unusable" && prompts.length === 3 ? "maybe" : wait ? "wait" : "offer" } }] }));
});
if (!live) {
  gateway.listen(0, "127.0.0.1");
  await once(gateway, "listening");
  const address = gateway.address();
  assert.ok(address && typeof address === "object");
  process.env.MAGPIE_BASE_URL = "http://127.0.0.1:" + address.port + "/v1";
  process.env.MAGPIE_API_KEY = "";
}
const usage = live ? deskUsage() : deskUsage(async () => "response_id,requested_model,provider,served_model,swapped,status,cost_usd\n"
  + prompts.map((_, i) => "fixture-" + (i + 1) + "," + zcodeModel + ",zcode,GLM-5.3-Flash,false,200,0.001").join("\n"));
const engine = zcodeEngine(specific ? "specific" : "opening", usage);
const app = await startOwners(0);
let browser: Awaited<ReturnType<typeof launchChrome>> | undefined;
let room: Awaited<ReturnType<typeof ownerRoom>> | undefined;
function record() {
  const report = room!.report()!;
  assert.equal(report.invitation, specific ? "specific" : undefined);
  return report;
}
const start = performance.now();
const members = ["Mira", "Jules"] as const;
let reachedReview = false;
let firstApprovalMs: number | undefined;
const gaps: string[] = [];
let beforeReviews: ReturnType<typeof ownerField> | undefined;
let beforeLookup: ReturnType<typeof ownerField> | undefined;
try {
  browser = await launchChrome();
  const owners = new Map<string, Awaited<ReturnType<typeof browser.newPage>>>();
  const pins = [];
  for (const member of members) {
    const page = await browser.newPage();
    await page.goto(app.url + "/sign");
    await page.click("#" + member);
    pins.push(await page.inputValue("#pin"));
    owners.set(member, page);
  }
  room = await ownerRoom(pins, async (scope, signal) => {
    checks.push(scope);
    return checkBrowser(scope, signal);
  }, Date.now, { members: only ? [only] : [...members], engine, ...(requested && { retestOnRequest: true as const }) }, live ? "automated-gateway" : "scripted");
  const invitations = room.state().invitations;
  for (const { name, request } of reverse ? invitations.toReversed() : invitations) {
    const page = owners.get(name)!;
    await page.fill("#code", request);
    await page.click("#inspect");
    const grant = await page.innerText("#grant");
    if (only && only !== name) assert.doesNotMatch(grant, /zcode/i);
    else assert.match(grant, /zcode\/GLM-5.3-Flash/);
    assert.equal(await page.locator("#specificGrant").count(), Number(specific && (!only || only === name)));
    await page.click("#join");
    assert.equal(usage.state().attempts, 0);
    const signed = await page.inputValue("#output");
    if (!withdraw || name !== "Jules") {
      assert.ok(await room.respond(signed));
      continue;
    }
    const waiting = once(gateway, "waiting", { signal: AbortSignal.timeout(60_000) });
    const enrollment: ReturnType<Awaited<ReturnType<typeof ownerRoom>>["respond"]> = room.respond(signed);
    await Promise.race([waiting, enrollment.then(() => { throw new Error("No pending decisions"); })]);
    assert.equal(disconnected, 0);
    const cancelled = once(gateway, "cancelled", { signal: AbortSignal.timeout(9000) });
    const at = performance.now();
    await page.click("#stop");
    const result = await room.respond(await page.inputValue("#output"), true);
    assert.equal(result?.phase, "stopped");
    const stopMs = Math.ceil(performance.now() - at);
    const [late] = await Promise.all([enrollment, cancelled]);
    assert.equal(late?.phase, "stopped");
    assert.deepEqual(late.view, result.view);
    const drainMs = Math.ceil(performance.now() - at);
    assert.equal(result.receipts[0]?.name, name);
    assert.deepEqual(result.receipts, room.snapshot()?.receipts);
    const verifyAt = performance.now();
    await page.fill("#receiptCode", result.receipts[0].code);
    await page.click("#verifyReceipt");
    await page.locator("#verified").waitFor({ timeout: 9000 });
    const verifyMs = Math.ceil(performance.now() - verifyAt);
    assert.ok(verifyMs < 9000);
    console.log({ stopMs, drainMs, disconnected, verifyMs });
    assert.ok(drainMs < 9000);
  }
  if (control || clarify) {
    const idle = room.state();
    assert.equal(idle.phase, "idle");
    assert.equal(idle.clarification?.scope, "clean");
    assert.equal(idle.models!.turns, 3);
    assert.equal(idle.pending, undefined);
    if (clarify) {
      const next = await room.requestEvidence(idle.clarification!.after);
      assert.equal(next!.pending!.name, "Mira");
      assert.equal(next!.models!.turns, 4);
      assert.equal(prompts[2], prompts[3]);
    }
  }
  for (const check of ["clean", "workaround"]) {
    if (review) {
      const { phase, clarification } = room.state();
      if (phase === "idle" && clarification?.scope === check && !clarification.requested) {
        gaps.push(check);
        const before: number = room.state().models!.turns;
        const invited = await room.requestEvidence(clarification.after);
        if (followup && check === "workaround") {
          assert.ok(invited);
          assert.equal(invited.history.checks.clean.observed, "run/42");
          assert.deepEqual(checks, ["clean"]);
          assert.equal(invited.view.events.filter(e => e.type === "goal.evidence" && e.scope === "workaround").length, 1);
          assert.equal(invited.clarification, undefined);
          const after: number = invited.models!.turns;
          console.log({ decisionsBeforeInvite: before, decisionsAfterInvite: after });
          if (requested) {
            assert.equal(before, gaps.includes("clean") ? 4 : 3);
            assert.equal(after - before, 2);
            assert.equal(invited.history.retestOnRequest, true);
            assert.equal(await room.requestEvidence(clarification.after), undefined);
            assert.equal(room.state().models!.turns, after);
          }
        }
      }
    }
    const pending: ReturnType<typeof room.state>["pending"] = room.state().pending;
    if (!pending) break;
    assert.equal(JSON.parse(pending.request)[3], check);
    if (check === "clean") firstApprovalMs = Math.ceil(performance.now() - start);
    const page = owners.get(pending.name)!;
    await page.fill("#code", pending.request);
    await page.click("#inspect");
    if (halt) {
      assert.equal(check, "clean");
      if (scenario === "expired") {
        await new Promise(resolve => setTimeout(resolve, pending.deadline - Date.now() + 50));
        assert.equal(room.report()!.exercise!.expiredCheck, "clean");
        assert.equal(room.rehearsalStatus().phase, "expired");
      } else {
        await page.click(scenario === "denied" ? "#deny" : "#stop");
        const result = await room.respond(await page.inputValue("#output"));
        assert.equal(result?.phase, "stopped");
        const receipt = scenario === "denied" ? result.denial : result.receipts[0];
        assert.equal(receipt?.name, pending.name);
        const verifyAt = performance.now();
        await page.fill("#receiptCode", receipt.code);
        await page.click("#verifyReceipt");
        await page.locator("#verified").waitFor({ timeout: 9000 });
        const verifyMs = Math.ceil(performance.now() - verifyAt);
        assert.ok(verifyMs < 9000);
        console.log({ scenario, verifyMs });
      }
      assert.deepEqual(checks, []);
      break;
    }
    await page.click("#allow");
    if (check === "clean" && (scenario === "recovered" || negative || followup)) {
      await room.respond(await page.inputValue("#output")); // discard the reply
      const status = room.snapshot();
      assert.deepEqual(checks, ["clean"]);
      if (status?.phase === "failed" && status.models?.failed) {
        assert.equal(status.history.checks.clean.observed, "run/42");
        assert.ok(status.history.draft.challenged);
        assert.equal(status.history.checks.workaround.started, 0);
        console.log("Decision unavailable. First result preserved. Retest never started. No recovery credit.");
        break;
      }
      // The read may find a challenge before anyone has claimed the retest.
      // Preserve this attempt. Another invitation would change the experiment.
      if (status?.phase === "idle" && status.clarification?.scope === "workaround") {
        assert.equal(status.history.checks.clean.observed, "run/42");
        assert.ok(status.history.draft.challenged);
        assert.equal(status.pending, undefined);
        console.log("First result preserved. Retest unclaimed. No recovery credit.");
        if (followup) continue;
        break;
      }
      assert.ok(!requested, "A retest was offered before the public request");
      assert.ok(status?.statusAfterClean);
    } else assert.ok(await room.respond(await page.inputValue("#output")));
  }
  const { view, phase, models } = room.state();
  reachedReview = phase === "review" && view.draft?.version === 2 && !view.draft.disputed
    && view.draft.sources.join(",") === "run/42,run/43"
    && view.events.filter(e => e.type === "draft.challenged").length === 1;
  assert.equal(view.accepted, undefined);
  assert.doesNotMatch(JSON.stringify(view), /owner-|[a-f0-9]{64}|ticket|signature|private-id|zcode/i);
  console.log({ phase, gaps, claims: view.events.filter(e => e.type === "work.claimed").map(e => [e.actor, e.scope]),
    decisions: models!.turns, cancelled: models!.cancelled, failed: models!.failed, issues: models!.issues, elapsedDecisionMs: models!.elapsedMs,
    draft: view.draft?.version ?? null, citations: view.draft?.sources, accepted: false });
  if (review && reachedReview) {
    assert.deepEqual(checks, ["clean", "workaround"]);
    assert.ok(models!.turns <= 6 && models!.failed === 0 && models!.cancelled === 0);
    const draft = room.report()!;
    assert.ok(draft.draft.challenged && draft.draft.supported && draft.checks.missing === 0);
    // A disposable requester accepts only the fixed, verified fixture.
    const accepted = room.accept(2)!;
    beforeReviews = ownerField([JSON.parse(JSON.stringify(record()))]);
    assert.equal(beforeReviews.summary.confirmed, 0);
    for (const name of members) {
      const page = owners.get(name)!;
      const code = accepted.outcomes.find(o => o.name === name)!.code;
      await page.fill("#code", code);
      await page.click("#inspect");
      await page.locator("#acceptedOutcome").waitFor({ timeout: 9000 });
      assert.match(await page.innerText("#details"), /run\/42.*run\/43/s);
      await page.click("#confirmOutcome");
      await page.locator("#signedReview").waitFor({ timeout: 9000 });
      assert.ok(room.review(await page.inputValue("#output")));
    }
    beforeLookup = ownerField([JSON.parse(JSON.stringify(record()))]);
    assert.equal(beforeLookup.summary.verified, 1);
    assert.equal(beforeLookup.summary.confirmed, 2);
    assert.equal(beforeLookup.summary.usd, null);
    assert.equal(beforeLookup.trials[0]!.exercise!.order, reverse ? "reverse" : "forward");
  }
  if (withdraw) {
    assert.equal(prompts.length, 2);
    assert.equal(models!.turns, 2);
    assert.equal(models!.cancelled, 2);
    assert.equal(models!.failed, 0);
    assert.equal(view.events.length, 1);
    assert.deepEqual(checks, []);
    const before = room.report()!;
    assert.equal(before.inference.usageStatus, "unchecked");
    assert.equal(before.inference.usd, null);
    const lookup = await room.usage();
    assert.equal(lookup?.phase, "stopped");
    const saved = JSON.parse(JSON.stringify(room.report()));
    const [group] = ownerCosts(ownerField([saved]));
    assert.deepEqual(group!.unclassifiedAttempts?.[0]?.usage,
      { turns: 2, requests: 2, matched: 0, status: "checked" });
    assert.equal(group!.cancelledDecisions, 2);
    assert.equal(group!.missingChecks, 2);
    assert.equal(group!.usd, null);
    const reader = await browser.newPage({ viewport: { width: 390, height: 844 } });
    reader.setDefaultTimeout(5000);
    await reader.goto(app.url + "/review#zh");
    await reader.context().setOffline(true);
    const requests: string[] = [];
    reader.on("request", r => requests.push(r.method()));
    for (const [record, expected] of [[before, "尚未核对用量"], [saved, "用量匹配 0/2"]] as const) {
      await reader.setInputFiles("#files", { name: "room.json", mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(record)) });
      await reader.locator(".unclassified summary").press("Enter");
      const item = reader.locator(".unclassified li");
      await item.getByText(expected).waitFor();
      const text = await item.innerText();
      assert.match(text, /决策取消 2/);
      assert.match(text, /模型请求 2 次/);
      assert.match(text, /未知费用/);
      assert.doesNotMatch(text, /USD 0|fixture-/);
    }
    assert.deepEqual(requests, []);
    await reader.close();
    assert.equal(prompts.length, 2);
    assert.deepEqual(checks, []);
  } else if (!live) {
    if (only) {
      const first = reverse ? "Jules" : "Mira";
      assert.equal(models!.turns, only === first ? 1 : halt ? 2 : 3);
      assert.equal(prompts.length, models!.turns - Number(unavailable));
      assert.deepEqual(gaps, followup ? ["workaround"] : []);
    } else {
      assert.equal(prompts.length, followup ? 6 : control ? 3 : halt ? 4 : clarify || review ? 5 : 4);
      if (review) assert.deepEqual(gaps, followup ? ["clean", "workaround"] : ["clean"]);
    }
    assert.equal(models!.failed, Number(!!expectedIssue));
    if (expectedIssue) {
      assert.equal(models!.issues?.[expectedIssue], 1);
      assert.equal(Object.values(models!.issues!).reduce((a, b) => a + b), 1);
      assert.doesNotMatch(JSON.stringify(room.report()), /"issues"|maybe/);
    } else assert.equal(models!.issues, undefined);
    assert.equal(reachedReview, !control && !halt && !negative);
    assert.deepEqual(checks, control || halt ? [] : negative ? ["clean"] : ["clean", "workaround"]);
  }
} catch {
  process.exitCode = 1;
  console.error("Incomplete installed-client exercise");
} finally {
  const wallMs = Math.ceil(performance.now() - start);
  await usage.refresh();
  const totals = usage.state();
  if (room) {
    try {
      const report = record();
      console.log(JSON.stringify(report));
      assert.equal(report.retestOnRequest, requested || undefined);
      assert.equal(report.hostedMember, only ? members.indexOf(only) : undefined);
      assert.equal(report.verifiedDeliveries, Number(review && reachedReview));
      assert.equal(report.inference.usdPerVerifiedDelivery, report.verifiedDeliveries ? totals.usd : null);
      assert.equal(report.checks.missing, 2 - checks.length);
      assert.equal(report.inference.attempts, totals.attempts);
      if (review) {
        ownerField([JSON.parse(JSON.stringify(report))]);
        if (expectedIssue || (report.phase === "failed" && report.decisions.failed)) {
          assert.equal(report.phase, "failed");
          assert.equal(report.verifiedDeliveries, 0);
          assert.equal(caseId(report), undefined);
          if (!expectedIssue) process.exitCode = 1;
          else {
            assert.equal(report.checks.clean.observed, "run/42");
            assert.equal(report.checks.workaround.started, 0);
            assert.equal(report.decisions.failed, 1);
            assert.equal(report.inference.matched, unavailable ? 2 : 3);
            assert.equal(report.inference.usd, unavailable ? null : 0.003);
            assert.equal(report.exercise?.statusAfterClean, false);
          }
        } else if (unclaimed || (followup && gaps.includes("workaround"))) {
          if (unclaimed) assert.equal(report.phase, "idle");
          else assert.equal(report.evidenceRequests, gaps.includes("clean") ? "both" : "workaround");
          assert.equal(report.exercise?.otherStatusReads, 1);
          assert.equal(report.exercise?.statusAfterClean, false);
          assert.equal(caseId(report), undefined);
        } else assert.equal(caseId(report), (reverse ? "reverse/" : "forward/") + (followup ? "recovered" : scenario ?? "accepted"));
      }
      if (review && reachedReview) {
        assert.ok(report.contributors);
        assert.ok(beforeReviews && beforeLookup);
        const started = new Date().toISOString();
        const after = ownerField([JSON.parse(JSON.stringify(report))]);
        const compared = compareOwners([{ started, ...beforeLookup }, { started, ...after }]);
        assert.deepEqual(compared.repeatedPackets, [2]);
        assert.ok(compared.groups[1]!.usageChanged);
        assert.equal(compared.groups[1]!.usdPerVerifiedDelivery, totals.usd);
        assert.ok(!compared.groups[1]!.ownerReviewsChanged);
        const copies = compareOwners([beforeReviews, beforeLookup, after].map(packet => ({ started, ...packet })));
        assert.deepEqual(copies.repeatedPackets, [2, 3]);
        assert.deepEqual(copies.groups.map(g => !!g.ownerReviewsChanged), [false, true, true]);
        assert.deepEqual(copies.groups.map(g => !!g.usageChanged), [false, false, true]);
        console.log({ automatedAcceptance: true, signedConfirmations: after.summary.confirmed, repeatedExport: true,
          repeatedCopies: copies.repeatedPackets.length });
      }
    } catch { process.exitCode = 1; }
  }
  console.log({ live, control, clarify, withdraw, review, reverse, reachedReview, checks, firstApprovalMs, wallMs, usage: totals });
  const accounted = withdraw ? totals.attempts === 2 && totals.matched === 0 && totals.usd === null
    : totals.matched === totals.attempts && totals.usd !== null;
  if (reachedReview !== (!control && !withdraw && !halt && !negative) || !accounted) process.exitCode = 1;
  await room?.close();
  await browser?.close();
  await app.close();
  gateway.close();
  gateway.closeAllConnections();
}
