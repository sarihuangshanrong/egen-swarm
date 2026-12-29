import { deviceChoices, type Devices } from "./device-choices.ts";
import { deviceRoute, stoppedStatement, type DeviceScope } from "../src/owner-device.ts";
import { createPublicKey, generateKeyPairSync, randomUUID, sign, verify } from "node:crypto";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Check } from "../src/sandbox.ts";
import { acceptedStatement, reviewStatement, stoppedReviewStatement, type Verdict } from "../src/owner-outcome.ts";
import { evidenceGap } from "../src/space.ts";
import { DurableRoom } from "../src/durable-room.ts";
import { memberAdmission, signedApprovalAdapter } from "../src/local-adapter.ts";
import { notebook, ownerClient, principal } from "./two-owners.ts";
import { ownerChoices, type Member, type OwnerModels } from "./owner-choices.ts";
import { ownerReport, releaseHistory, type Exercise, type Failure, type Origin, type Phase } from "./owner-report.ts";
import { CheckDeadlineExceeded, checkDeadlineMs, runBrowserCheck } from "./check-deadline.ts";
import type { BrowserCheck } from "./desk-browser.ts";

const names = ["Mira", "Jules"] as const;
type Client = ReturnType<typeof ownerClient>;
type Approval = NonNullable<ReturnType<ReturnType<typeof signedApprovalAdapter>["connect"]>>;

function pin(value: string) {
  if (typeof value !== "string" || value.length !== 60) throw new Error("Invalid pin");
  const key = createPublicKey({ key: Buffer.from(value, "base64"), format: "der", type: "spki" });
  if (key.asymmetricKeyType !== "ed25519" || key.export({ format: "der", type: "spki" }).toString("base64") !== value) {
    throw new Error("Expected an Ed25519 public key");
  }
  return key;
}

// Only the single-process rehearsal uses this projection. Never include
// room objects, credentials, model decisions or owner-supplied strings.
export type RehearsalStatus =
  | { phase: "ready" | "working" | "expired" | "failed" | "accepted" | "review" | "idle" }
  | { phase: "enroll"; member: Member | null }
  | { phase: "considering"; scope: DeviceScope; members: Member[] }
  | { phase: "check"; member: Member; scope: Check; remainingMs: number }
  | { phase: "running"; member: Member; scope: Check }
  | { phase: "withdrawn" | "denied"; member: Member };

// One disposable release discussion. The host only receives the two public
// keys and signed answers. Each member key stays inside its restricted worker.
export async function ownerRoom(pins: string[], check: BrowserCheck, now = Date.now, models?: OwnerModels,
  origin: Origin = "scripted", createClient = ownerClient, devices?: Devices) {
  if (devices && (models || !Object.keys(devices).length || Object.entries(devices).some(([name, mode]) =>
    !names.some(n => n === name) || !["rehearsal", "zcode"].includes(mode)))) throw new Error("Invalid device route");
  if (devices && Object.values(devices).includes("rehearsal")) origin = "scripted";
  if (pins.length !== 2 || pins[0] === pins[1]) throw new Error("Two distinct owner keys required");
  const keys = new Map(names.map((name, i) => [principal(name), pin(pins[i]!)]));
  const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada", ownerKeys: keys });
  const root = mkdtempSync(join(realpathSync(tmpdir()), "egen-consent-"));
  const lifetime = new AbortController();
  // Stopping work leaves the requester able to inspect evidence and costs.
  const withdrawal = new AbortController();
  const work = AbortSignal.any([lifetime.signal, withdrawal.signal]);
  const clients: Client[] = [];
  const started = now(), until = started + 600_000;
  let finished: number | undefined;
  let closed: Promise<void> | undefined;
  // A failed check stops work but leaves the report available. Only the
  // room deadline retires an abandoned requester session automatically.
  const expired = new AbortController();
  const timer = setTimeout(() => {
    void close();
    expired.abort();
  }, 600_000);
  timer.unref();
  let outcome: ReturnType<typeof ownerReport> | undefined;
  function close() {
    clearTimeout(timer);
    outcome = undefined;
    return dispose();
  }
  function dispose() {
    if (!closed) {
      lifetime.abort();
      closed = Promise.allSettled(clients.map(client => client.stop())).then(() => {
        room.close();
        rmSync(root, { recursive: true, force: true });
      });
    }
    return closed;
  }
  try {
    const decisions = ownerChoices(room, models, current);
    const host = generateKeyPairSync("ed25519");
    const queue = devices && deviceChoices(room, devices, host.privateKey, until, now);
    for (const name of names) {
      const remote = !!decisions.route(name) || devices?.[name] === "zcode";
      room.join(name, principal(name), { actions: ["claim", "dispatch", "challenge", "draft"],
        execution: "ask", runs: 2, modelCalls: remote ? 3 : 0, backends: remote ? ["remote"] : [] });
      mkdirSync(join(root, name), { mode: 0o700 });
      const db = notebook(name, join(root, name, "private.db"));
      try { db.remember({ id: "seed", kind: "method", topic: "private", text: randomUUID() }); }
      finally { db.close(); }
    }
    for (const name of names) clients.push(createClient(room, root, name, name === "Mira" ? "Jules" : "Mira",
      work, false, true, devices?.[name] ? queue!.choice(name) : decisions.choice(name), 60_000));
    // This key attests to stops and accepted results. Both owners
    // sign their own complete invitation before any turn can start.
    const hostPin = host.publicKey.export({ format: "der", type: "spki" }).toString("base64");
    const peers = await Promise.all(names.map(async (name, i) => {
      const client = clients[i]!, owner = principal(name), key = keys.get(owner)!;
      const member = await client.enrollment();
      const entry = memberAdmission(room, name, owner, key, pin(member.pin), until, now);
      const port = signedApprovalAdapter(room, name, owner, key);
      const mode = devices?.[name];
      const route = mode ? deviceRoute(name, mode) : decisions.route(name);
      const invite = JSON.stringify(["join", pins[i], entry.statement, port.ticket, route ?? null, hostPin]);
      if (mode) queue!.bind(name, key, invite);
      const identity = JSON.parse(entry.statement)[8] as string;
      return { name, client, key, entry, port, invite, identity, session: undefined as Approval | undefined };
    }));
    type Peer = typeof peers[number];
    let phase: Phase = "enroll";
    let denial: { name: typeof names[number]; scope: Check; code: string } | undefined;
    let pending: { peer: Peer; scope: Check; id: string; request: string; deadline: number } | undefined;
    let running: { member: Member; scope: Check } | undefined;
    const receipts: { name: typeof names[number]; code: string }[] = [];
    const outcomes: { name: typeof names[number]; code: string; verdict?: Verdict }[] = [];
    let busy = false;
    let reason: Failure = "room-error";
    const order: Peer[] = [];
    let statusAfterClean = false, otherStatusReads = 0, withdrawnCheck: Check | null = null;
    function exercise(): Exercise {
      return { order: order.length !== 2 ? null : order[0]!.name === names[0] ? "forward" : "reverse",
        statusAfterClean, otherStatusReads, withdrawnCheck,
        expiredCheck: pending && now() >= pending.deadline ? pending.scope : null };
    }
    function current(deadline = until) {
      if (lifetime.signal.aborted || now() >= deadline) {
        if (deadline < until) reason = "check-expired";
        throw new Error("Expired");
      }
    }
    // A missing decision leaves a live admission. Only a signed stop
    // can change it. Disposed workers expose a separate read-only report.
    function canWithdraw() {
      return !closed && phase !== "accepted"
        && (phase !== "stopped" || (withdrawal.signal.aborted && receipts.length < peers.length));
    }
    function state() {
      current();
      const view = room.view();
      const gap = phase === "idle" ? evidenceGap(view) : undefined;
      const history = releaseHistory(view, phase, models?.retestOnRequest);
      const stoppedDevices = queue && phase === "stopped" ? peers.filter(p => devices?.[p.name] && p.session) : [];
      const halts = stoppedDevices.map(p => ({ name: p.name,
        code: sign(null, Buffer.from(stoppedStatement(p.invite)), host.privateKey).toString("hex") }));
      // Both owners get the same public history. Never relay the room view,
      // the other owner's receipt, private decisions or the reason for stopping.
      const stoppedReviews = stoppedDevices.map(p => {
        const statement = stoppedReviewStatement(p.invite, JSON.stringify(history));
        const proof = sign(null, Buffer.from(statement), host.privateKey).toString("hex");
        return { name: p.name, code: JSON.stringify([history, proof]) };
      });
      return { phase, until, view, canWithdraw: canWithdraw(), history, halts, stoppedReviews, statusAfterClean, outcomes: structuredClone(outcomes), receipts: structuredClone(receipts), denial: denial && { ...denial },
        clarification: gap && !gap.requested ? gap : undefined, models: decisions.state(), devices: queue?.state(),
        invitations: peers.filter(p => phase === "enroll" && !p.session).map(p => ({ name: p.name, request: p.invite })),
        pending: pending && { name: pending.peer.name, request: pending.request, deadline: pending.deadline } };
    }
    // Both peers see the same snapshot each round. A signed answer permits
    // only a fresh proposal from the holder, never a host-generated dispatch.
    async function advance() {
      for (let round = 0; round < 14; round++) {
        const turns = await Promise.allSettled(order.map(p => p.client.propose()));
        work.throwIfAborted();
        current(pending?.deadline);
        const proposals = turns.map(turn => {
          if (turn.status === "rejected") {
            reason = "member-interrupted";
            throw turn.reason;
          }
          return turn.value;
        });
        if (proposals.every(p => p.type === "wait")) {
          phase = decisions.state()?.failed || queue?.state().failed ? "failed" : "idle";
          return;
        }
        for (const [i, proposal] of proposals.entries()) {
          if (proposal.type === "wait") continue;
          const peer = order[i]!;
          const command = proposal.command;
          const result = peer.client.send(proposal);
          if (command.type !== "dispatch") continue;
          if (result.type === "refused") {
            const waiting = peer.session!.request({ type: "pending" });
            const item = waiting.type === "pending" && waiting.requests.length === 1 && waiting.requests[0];
            if (!item || pending || item.check !== command.scope || item.generation !== command.generation) {
              throw new Error("Unexpected approval");
            }
            const deadline = Math.min(until, now() + 120_000);
            const request = JSON.stringify(["check", peer.identity, item.id, item.check, item.generation, deadline]);
            pending = { peer, scope: item.check, id: item.id, request, deadline };
          } else {
            if (pending?.peer !== peer) throw new Error("Unapproved operation");
            current(pending.deadline);
            const scope = command.scope, operation = room.view().work[scope].operation;
            if (!operation) throw new Error("No operation");
            pending = undefined;
            const deadline = AbortSignal.timeout(checkDeadlineMs);
            const signal = AbortSignal.any([work, deadline]);
            reason = "check-interrupted";
            // A local signature or a busy room is not evidence of dispatch.
            // Show the member only while this specific result is outstanding.
            running = { member: peer.name, scope };
            let observed;
            try {
              observed = await runBrowserCheck(check, scope, signal);
              signal.throwIfAborted();
            } catch (error) {
              // A runner can fail with its own TimeoutError before our deadline.
              if (error instanceof CheckDeadlineExceeded || (deadline.aborted && signal.reason === deadline.reason)) {
                reason = "check-timeout";
              }
              throw error;
            } finally { running = undefined; }
            current();
            if (observed !== (scope === "clean" ? "empty-offline" : "cached-offline")) {
              reason = "unexpected-observation";
              throw new Error("Unexpected result");
            }
            reason = "room-error";
            room.resolve(operation, "completed");
            room.reconcile(operation);
          }
        }
        if (pending) { phase = "check"; return; }
        if (room.view().draft?.version === 2 && room.executions === 2) { phase = "review"; return; }
      }
      throw new Error("No progress");
    }
    async function respond(raw: string, withdrawalOnly = false) {
      if (!canWithdraw() || typeof raw !== "string" || raw.length > 600) return;
      const stopped = phase === "stopped" && withdrawal.signal.aborted;
      let message;
      try { message = JSON.parse(raw); } catch { return; }
      if (!Array.isArray(message) || message.length !== 3) return;
      const [name, action, proof] = message;
      const peer = peers.find(p => p.name === name);
      if (!peer || typeof action !== "string") return;
      const valid = (value: string, signature: unknown) => typeof signature === "string" && /^[0-9a-f]{128}$/.test(signature)
        && verify(null, Buffer.from(value), peer.key, Buffer.from(signature, "hex"));
      const signed = (request: string) => valid(JSON.stringify(["Egen Swarm owner reply v1", request, action]), proof);
      // A withdrawal is bound to this admission, independent of any short-lived
      // check ticket. It never acquires or releases the active writer's lock.
      if (action === "stop") {
        if (receipts.some(r => r.name === name) || !signed(peer.invite)) return;
        current();
        if (!stopped) {
          if (pending?.peer === peer && now() < pending.deadline) withdrawnCheck = pending.scope;
          phase = "stopped";
          finished = now();
          pending = undefined;
          withdrawal.abort();
        }
        peer.client.owner.revoke();
        const statement = JSON.stringify(["Egen Swarm withdrawal receipt v1", peer.invite, JSON.stringify(message), "stopped"]);
        receipts.push({ name: peer.name, code: sign(null, Buffer.from(statement), host.privateKey).toString("hex") });
        return state();
      }
      if (stopped || phase === "failed" || withdrawalOnly || busy) return;
      busy = true;
      try {
        current(pending?.deadline);
        if (phase === "enroll" && action === "join" && !peer.session && Array.isArray(proof) && proof.length === 3) {
          // Bind the host key and any paid route before consuming either ticket.
          if (!valid(JSON.stringify(["Egen Swarm invitation consent v1", peer.invite]), proof[2])) return;
          if (!valid("Egen Swarm local approval v1/" + peer.port.ticket, proof[1])) return;
          const port = peer.entry.approve(proof[0]);
          if (!port) return;
          peer.session = peer.port.connect(peer.port.ticket, proof[1]);
          if (!peer.session) throw new Error("Missing approval proof");
          if (await peer.client.start({ admit: async () => port }) !== 2) throw new Error("Isolation failed");
          work.throwIfAborted();
          order.push(peer);
          if (order.length === 2) await advance();
        } else if (phase === "check" && pending?.peer === peer && (action === "allow-once" || action === "deny")
          && signed(pending.request)) {
          const reply = peer.session!.request({ type: "decide", id: pending.id, answer: action });
          if (reply.type !== "decided") throw new Error("No decision");
          if (action === "deny") {
            phase = "stopped";
            finished = now();
            const statement = JSON.stringify(["Egen Swarm denial receipt v1", peer.invite, pending.request,
              JSON.stringify(message), "stopped"]);
            denial = { name: peer.name, scope: pending.scope,
              code: sign(null, Buffer.from(statement), host.privateKey).toString("hex") };
            pending = undefined;
          } else await advance();
        } else return;
        return state();
      } catch (error) {
        return await interrupted(error);
      } finally { busy = false; }
    }
    async function requestEvidence(after: string) {
      if (busy || closed || phase !== "idle") return;
      current();
      const gap = evidenceGap(room.view());
      if (!gap || gap.requested || gap.after !== after) return;
      busy = true;
      try {
        room.requestEvidence("Ada", after);
        await advance();
        return state();
      } catch (error) {
        return await interrupted(error);
      } finally { busy = false; }
    }
    // Destroy both workers and their notebooks even when the requester
    // still has time to collect an incomplete, read-only outcome.
    async function interrupted(error: unknown) {
      if (withdrawal.signal.aborted && !closed) return state();
      try {
        if (!closed && now() < until) {
          outcome = ownerReport(room.view(), "failed", decisions.state(), origin,
            order.length, receipts.length, Math.max(0, now() - started), { failure: reason, exercise: exercise(), devices: queue?.state() });
        }
      } finally { await dispose(); }
      throw error;
    }
    function failure() {
      if (outcome && now() < until) {
        const { phase, checks, draft, contributors, evidenceRequests, retestOnRequest, checkClaim } = outcome;
        return { failure: outcome.failure!, until, history: structuredClone({ phase, checks, draft, contributors,
          ...(checkClaim && { checkClaim }), ...(retestOnRequest && { retestOnRequest }), ...(evidenceRequests && { evidenceRequests }) }) };
      }
    }
    const updating = () => busy && !withdrawal.signal.aborted;
    function progress() {
      if (!updating()) return;
      return running ? { phase: "running" as const, member: running.member, scope: running.scope }
        : { phase: "working" as const };
    }
    function report() {
      if (failure()) return structuredClone(outcome);
      current();
      if (updating()) return;
      return ownerReport(room.view(), phase, decisions.state(), origin, order.length,
        receipts.length, Math.max(0, (finished ?? now()) - started), {
          deniedCheck: denial?.scope, exercise: exercise(), devices: queue?.state(),
          reviews: outcomes.length ? { confirmed: outcomes.filter(o => o.verdict === "confirmed").length,
            disputed: outcomes.filter(o => o.verdict === "disputed").length } : undefined,
        });
    }
    // A review records one opinion per signer. It cannot dispatch work or
    // change the requester decision, even if the reply arrives twice.
    function review(raw: string) {
      current();
      if (phase !== "accepted" || typeof raw !== "string") return;
      let message;
      try { message = JSON.parse(raw); } catch { return; }
      if (!Array.isArray(message) || message.length !== 3) return;
      const [name, verdict, signature] = message;
      const result = outcomes.find(o => o.name === name);
      const peer = peers.find(p => p.name === name);
      if (!result || !peer || (verdict !== "confirmed" && verdict !== "disputed")
        || (result.verdict && result.verdict !== verdict)
        || typeof signature !== "string" || !/^[0-9a-f]{128}$/.test(signature)) return;
      const statement = reviewStatement(peer.invite, result.code, verdict);
      if (!verify(null, Buffer.from(statement), peer.key, Buffer.from(signature, "hex"))) return;
      result.verdict = verdict;
      return state();
    }
    // Unlike a requester snapshot, observing the map never records a
    // status read, signs a message or advances the room.
    function rehearsalStatus(): RehearsalStatus {
      const time = now();
      if (time >= until) return { phase: "expired" };
      if (outcome) return { phase: outcome.failure === "check-expired" ? "expired" : "failed" };
      if (closed) return { phase: "expired" };
      if (phase === "stopped") return denial ? { phase: "denied", member: denial.name }
        : { phase: "withdrawn", member: receipts[0]!.name };
      const active = progress();
      // Only the paired, scripted rehearsal can identify pending devices
      // outside the requester tab. Keep the order independent of reply timing.
      if (active?.phase === "working" && queue && names.every(name => devices?.[name] === "rehearsal")) {
        const questions = queue.questions();
        const scope = questions[0]?.scope;
        if (scope && questions.every(q => q.scope === scope)) {
          return { phase: "considering", scope, members: names.filter(name => questions.some(q => q.name === name)) };
        }
      }
      if (active) return active;
      if (phase === "enroll") return { phase, member: order.length ? peers.find(p => !p.session)!.name : null };
      if (phase === "check") {
        if (!pending || time >= pending.deadline) return { phase: "expired" };
        return { phase, member: pending.peer.name, scope: pending.scope, remainingMs: pending.deadline - time };
      }
      return { phase };
    }
    // A local rehearsal device can activate only for its own outstanding
    // invitation. This predicate never returns the invitation to the caller.
    function bindRehearsal(name: Member, invite: string) {
      if (devices?.[name] !== "rehearsal" || phase !== "enroll" || now() >= until || work.aborted) return;
      if (peers.some(p => p.name === name && !p.session && p.invite === invite)) return work;
    }
    return { state, respond, review, requestEvidence, close, report, failure, progress, rehearsalStatus, bindRehearsal,
      expired: expired.signal,
      // This is the existing authenticated device relay. Do not use
      // snapshot() here, which records a separate requester status read.
      questions: () => queue && { questions: queue.questions(), progress: progress() },
      answer: (raw: string) => queue?.answer(raw) ? { ok: true } : undefined,
    snapshot() {
      current();
      // A read is observable even when no snapshot is ready. Its cause is unknown.
      if (!updating() && pending?.scope === "workaround" && now() < pending.deadline
        && room.view().work.clean.phase === "verified") statusAfterClean = true;
      else if (phase !== "accepted" && phase !== "stopped" && phase !== "failed") otherStatusReads++;
      if (updating()) return;
      return state();
    }, async usage() {
      current();
      if (updating() || !models) return;
      await decisions.refresh();
      return state();
    }, accept(version: number) {
      current();
      if (busy || phase !== "review" || version !== 2) return;
      room.accept("Ada", version);
      phase = "accepted";
      finished = now();
      if (report()?.verifiedDeliveries === 1) {
        const view = room.view(), writer = view.work.draft.holder!, text = view.draft!.text;
        for (const peer of peers) {
          const statement = acceptedStatement(peer.invite, writer, text);
          const signature = sign(null, Buffer.from(statement), host.privateKey).toString("hex");
          outcomes.push({ name: peer.name, code: JSON.stringify([writer, text, signature]) });
        }
      }
      return state();
    } };
  } catch (error) {
    await close();
    throw error;
  }
}
