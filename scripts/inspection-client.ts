import { generateKeyPairSync, sign } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { historyDecision, reconsiderHistory, shareDecision } from "../src/history-peer.ts";
import type { HistoryHead } from "../src/check-history.ts";
import { AgentMemory, eventNoteId } from "../src/memory.ts";
import { finding } from "../src/check-evidence.ts";
import type { InspectionView } from "../src/inspection-journal.ts";
import { retryInterest, retryObservation, recoveryInterest, offerReview, prepareOfferRelease, prepareQuestion, proposeInspection } from "../src/inspection-peer.ts";

const [name, owner, own, other, requestedPolicy, seed, ...additionalDenied] = process.argv.slice(2);
const deferred = requestedPolicy?.startsWith("defer-");
const policy = deferred ? requestedPolicy!.slice(6) : requestedPolicy;
const transfer = policy?.startsWith("retry-");
if (!name || !owner || !seed || !own || !other || !process.permission || !process.send
  || (transfer ? seed !== "acquire" && seed !== "apply" : seed !== "answered" && seed !== "unanswered")) throw new Error("Missing inspection fixture");
const identity = { agent: name, owner, space: transfer ? "archive-0" : "checks", membership: "m1" };
if (!transfer && policy !== "replacement") {
  const first = new AgentMemory(own, identity);
  first.rememberEvent("cedar", { id: "e1", message: seed }, "question-outcome");
  first.close();
}
const notebook = new AgentMemory(own, identity);
try {
  // Exercise both filesystem and native SQLite confinement on synthetic files.
  if (policy === "replacement" && notebook.recallEvent("cedar", "e1", "question-outcome") !== undefined) {
    throw new Error("Expected an empty notebook");
  }
  let denied = 0;
  for (const path of [other, ...additionalDenied]) {
    for (const read of [() => readFileSync(path), () => new DatabaseSync(path, { readOnly: true }).close()]) {
      try { read(); throw new Error("Unexpected notebook access"); }
      catch (error) {
        const failure = error as NodeJS.ErrnoException;
        if (failure.code !== "ERR_ACCESS_DENIED" &&
          !(failure.code === "ERR_SQLITE_ERROR" && failure.message === "unable to open database file")) throw error;
        denied++;
      }
    }
  }
  const pair = generateKeyPairSync("ed25519");
  process.send({ denied, pin: pair.publicKey.export({ type: "spki", format: "der" }).toString("base64") });
  let available = policy !== "decline" && policy !== "reconsider";
  const observations: InspectionView[] = [];
  const prior = () => notebook.recallEvent("prior-review", "e1", "retry-outcome");
  let opening: InspectionView | undefined;
  let login: string | undefined;
  const preference = policy === "retry-veto" ? "retained"
    : policy?.startsWith("retry-private-") ? policy.slice("retry-private-".length) : undefined;
  let refreshing = false, spent = false;
  let history: (HistoryHead & { source: string }) | undefined;
  let pending: ReturnType<typeof prepareQuestion>;
  let release: ReturnType<typeof prepareOfferRelease>;
  while (process.connected) {
    const [request] = await once(process, "message");
    if (request.type === "close") break;
    if (request.type === "key" && policy === "replacement" && /^[a-f0-9]{64}$/.test(request.next)) {
      const value = Buffer.from("Egen Swarm inspection key v1/" + request.next);
      process.send(sign(null, value, pair.privateKey).toString("hex"));
    } else if (request.type === "review-connect") {
      if (!/^[a-f0-9]{64}$/.test(request.ticket)) throw new Error("Invalid ticket");
      login = request.ticket;
      const value = Buffer.from("Egen Swarm local review v1/" + request.ticket);
      process.send(sign(null, value, pair.privateKey).toString("hex"));
    } else if (request.type === "approve-private" && login && preference) {
      const { action } = request;
      const first = observations[0];
      if (!first || !isDeepStrictEqual(action.first, first)
        || (preference !== "retained" && preference !== "direct" && preference !== "fresh" && preference !== "forgotten")
        || (seed === "acquire" ? action.type !== "observe" || observations.length !== 2
          || !isDeepStrictEqual(action.next, observations[1]) || !retryObservation(first, action.next, action.after)
          : action.type !== "advise" || observations.length !== 1 || !action.input.canShare
            || !isDeepStrictEqual(first, action.input.view))) throw new Error("Unexpected private request");
      const { retryStatement } = await import("../src/private-retry.ts");
      const value = retryStatement(login, "e1", preference, action);
      login = undefined;
      process.send(sign(null, value, pair.privateKey).toString("hex"));
    } else if (request.type === "available" && policy === "reconsider") {
      available = true;
      process.send({ type: "refresh" });
    } else if (request.type === "observe-retry" && transfer && seed === "acquire") {
      if (observations.length !== 2) throw new Error("Missing retry");
      const outcome = retryObservation(observations[0]!, observations[1]!, request.view);
      if (!outcome || !notebook.rememberEvent("prior-review", { id: "e1", message: outcome }, "retry-outcome")
        || prior() !== outcome) throw new Error("Invalid retry observation");
      if (policy === "retry-forgotten" && (!notebook.forget(eventNoteId("prior-review", "e1"))
        || prior() !== undefined)) throw new Error("Observation retained");
      process.send({ type: "done" });
    } else if (request.type === "recovery-interest") {
      if (observations.length >= 2) throw new Error("Unexpected extra opportunity");
      const advised = !!preference;
      const direct = policy === "retry-direct" || seed === "acquire" || (advised && request.retry === true);
      // Negative control only. Ordinary workers decide whether to ask for
      // status separately from attention to a new archive read.
      const willing = available && (policy !== "pending-gate" || request.attention !== "wait");
      const response = observations[0] ? retryInterest(observations[0], request,
        willing && (seed === "acquire" || policy !== "retry-veto"),
        direct ? "direct" : "experience", direct || advised ? undefined : prior()) : recoveryInterest(request, willing);
      if (transfer) observations.push(request.view);
      process.send(response);
      if (policy === "single-lookup") available = false;
    } else if (request.type === "review-attention") {
      process.send(policy === "decline" ? { type: "wait" }
        : deferred ? { type: "observe-if-open", afterMs: 25 } : { type: "observe" });
    } else if (request.type === "review-changed") {
      process.send({ type: policy === "public-recheck" ? "brief" : "wait" });
    } else if (request.type === "view" || request.type === "brief") {
      opening = request.view;
      if (!opening) throw new Error("Missing opening");
      const intent = request.type === "brief"
        ? { publicResultOnly: policy === "public" || policy === "public-recheck", canShare: request.canShare === true } : undefined;
      const willing = available && (request.attention === undefined || request.attention === "wake");
      process.send(offerReview(opening, willing, intent) ?? { type: "wait" });
    } else if (request.type === "review" && opening) {
      const share = policy !== "withhold" && policy !== "decline" && finding(opening.required, [request.result]);
      process.send({ type: share ? "share" : "withhold", token: request.token });
    } else if (request.type === "history-connect") {
      if (!/^[a-f0-9]{64}$/.test(request.ticket)) throw new Error("Invalid ticket");
      const value = Buffer.from("Egen Swarm local history v1/" + request.ticket);
      process.send(sign(null, value, pair.privateKey).toString("hex"));
    } else if (request.type === "request") {
      if (history && !reconsiderHistory(history, request.request)) {
        process.send({ type: "wait" });
        continue;
      }
      history = request.request;
      if (!history) throw new Error("Missing public request");
      process.send(historyDecision(history, policy !== "decline", policy !== "direct"));
    } else if (request.type === "facts" && history) {
      process.send(historyDecision(history, policy !== "decline", false, request.view));
    } else if (request.type === "private" && history) {
      spent = true;
      process.send(shareDecision(history, request.result, policy !== "decline" && policy !== "withhold"));
    } else if (request.type === "posted" || request.type === "refused") {
      if (policy === "refresh" && request.type === "refused" && history && !spent && !refreshing) {
        refreshing = true;
        process.send({ type: "head" });
      } else process.send({ type: "done" });
    } else if (request.type === "connect") {
      if (!/^[a-f0-9]{64}$/.test(request.ticket)) throw new Error("Invalid ticket");
      const value = Buffer.from("Egen Swarm local inspection v1/" + request.ticket);
      process.send(sign(null, value, pair.privateKey).toString("hex"));
    } else if (request.type === "observe") {
      if (!pending) {
        const previous = notebook.recallEvent("cedar", "e1", "question-outcome");
        if (previous !== "answered" && previous !== "unanswered") throw new Error("Missing synthetic history");
        pending = prepareQuestion(request.public, { willing: true, useNotice: policy !== "immediate",
          priorOutcome: policy === "notice" ? undefined : previous, reconsider: policy === "recheck" });
      }
      process.send(pending?.(request.public) ?? { type: "wait" });
    } else if (request.type === "opening") {
      process.send(proposeInspection(request.view, policy !== "decline") ?? { type: "wait" });
    } else if (request.type === "accepted") {
      release = prepareOfferRelease(name, request.id, request.view);
      process.send({ type: "received" });
    } else if (request.type === "resumed") {
      process.send(release?.(request.view, policy === "return") ?? { type: "wait" });
    } else if (request.type === "offered") {
      process.send({ type: policy === "release" ? "release" : "start", id: request.id });
    } else throw new Error("Unexpected inspection message");
  }
} finally {
  notebook.close();
  if (process.connected) process.disconnect();
}
