import assert from "node:assert/strict";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { assess } from "../adapters/openclaw/index.ts";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { deferOpenReview, observeReview } from "../src/review-observer.ts";
import { enrollReviewers } from "./admission-trial.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { launchReviewObserver } from "./openclaw-process.ts";
import { openClawProfile } from "./openclaw-profile.ts";
import type { privatePipe } from "./restricted-client.ts";
import type { ReviewTiming } from "./review-deadline-metrics.ts";
import { observationRow, type ObservationPlan } from "./review-observation-metrics.ts";

export async function observationTrial(plan: ObservationPlan, timing?: ReviewTiming, receiver: "blocking" | "async" = "async") {
  const { scenario, snapshot, reverse, route } = plan;
  const start = performance.now(), deadline = Date.now() + findingDeadlineMs;
  const elapsedUs = () => Math.ceil((performance.now() - start) * 1000);
  const signal = AbortSignal.timeout(findingDeadlineMs);
  const row = observationRow(plan);
  const names = reverse ? ["Ren", "Mira"] : ["Mira", "Ren"];
  const target = snapshot === "109" ? { snapshot, operation: "Captions", revision: "Quartz 2", target: "Italian" }
    : { snapshot, operation: "Restore", revision: "Vale 4", target: "encrypted backup" };
  const root = realpathSync(mkdtempSync(join(tmpdir(), "egen-observed-")));
  const active = new Set([...names, "Requester"]);
  const journal = new InspectionJournal(":memory:", "archive", { required: target, records: [] }, name =>
    active.has(name) ? { payer: "account-" + name, version: "1", review: "share", localObserver: name === names[0] } : undefined);
  const read = journal.bind("Requester").read;
  const pipes: ReturnType<typeof privatePipe>[] = [];
  const released = scenario === "released" || scenario === "cycle";
  const policy = route.endsWith("-recheck") ? "public-recheck" : "public";
  const policies = scenario === "withheld" ? ["withhold", "decline"] : [policy, released ? "release" : "public"];
  if (timing && scenario === "open") policies[1] = "decline";
  if (timing?.schedule === "defer") policies[0] = "defer-" + policies[0];
  let cliVersion: string | undefined;
  try {
    const [first, peer] = await enrollReviewers({ root, names, policies, target, start, signal, journal, pipes, row,
      ceiling: () => "share", route: "brief", observer: true, deadline, receiver });
    assert.ok(first && peer);
    assert.equal(observeReview(peer.session, 1000), undefined);
    type Member = NonNullable<typeof first>;
    async function offer(client: Member, choice: unknown) {
      const held = client.session.request(choice);
      assert.equal(held.type, "offered");
      assert.equal(read()?.commitment?.holder, client.member);
      if (timing) timing.offerUs = elapsedUs();
      row.offers++;
      return held;
    }
    async function act(client: Member, held: { type: "offered"; id: string }) {
      const { pipe, session } = client;
      const action = await pipe.ask(held);
      if (timing) timing.startUs = elapsedUs();
      const started = session.request(action);
      assert.equal(session.request(action).type, "refused");
      row.retriesBlocked++;
      if (started.type === "reading") await started.ready;
      const response = started.type === "reading" ? started.take() : started;
      if (response.type === "released") {
        row.releases++;
        return;
      }
      assert.equal(response.type, "review");
      const decision = await pipe.ask(response);
      const outcome = session.request(decision).type;
      if (timing && outcome === "posted") timing.postUs = elapsedUs();
      assert.equal(outcome, scenario === "withheld" ? "withheld" : "posted");
      assert.equal(session.request(decision).type, "refused");
      row.retriesBlocked++;
    }
    let holder: Awaited<ReturnType<typeof offer>> | undefined;
    if (scenario === "held" || scenario === "released") holder = await offer(peer, await peer.propose());

    async function consult() {
      const intent = await first!.pipe.ask({ type: "review-attention" }) as { type: string; afterMs?: number };
      assert.deepEqual(intent, timing?.schedule === "defer" ? { type: "observe-if-open", afterMs: 25 } : { type: "observe" });
      const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
      const began = performance.now();
      let profile: ReturnType<typeof openClawProfile> | undefined;
      let processHandle: ReturnType<typeof launchReviewObserver> | undefined;
      const delay = new AbortController();
      async function request() {
        const dispatch = intent.type === "observe-if-open" ? deferOpenReview(first!.session, remaining) : undefined;
        if (intent.type === "observe-if-open") {
          assert.ok(dispatch && timing);
          timing.deferUs = elapsedUs();
          const due = timing.deferUs + intent.afterMs! * 1000;
          while (elapsedUs() < due) {
            await setTimeout(Math.ceil((due - elapsedUs()) / 1000), undefined, { signal: delay.signal });
          }
          timing.checkUs = elapsedUs();
        }
        const turn = dispatch ? dispatch() : observeReview(first!.session, remaining);
        if (dispatch) {
          assert.equal(dispatch(), undefined);
          row.retriesBlocked++;
        }
        assert.ok(turn);
        if (typeof turn === "string") return () => turn;
        assert.deepEqual(Object.keys(turn.input).sort(), ["phase", "turn", "type"]);
        if (route.startsWith("cli")) {
          profile = openClawProfile(root);
          cliVersion = profile.cliVersion;
          row.processes++;
          processHandle = launchReviewObserver(profile, turn.input, signal);
        }
        row.requests++;
        const reply = await (processHandle?.reply ?? Promise.resolve(assess(turn.input)));
        if (timing) timing.replyUs = elapsedUs();
        return () => {
          const answer = turn.settle(reply);
          assert.ok(answer);
          assert.equal(turn.settle(reply), undefined);
          row.retriesBlocked++;
          return answer;
        };
      }
      try {
        const pending = request();
        // Handle transport rejection even if a peer's IPC exchange is still pending.
        void pending.catch(() => {});
        if (scenario === "competing" || scenario === "cycle") holder = await offer(peer!, await peer!.propose());
        if (released) {
          assert.ok(holder);
          await act(peer!, holder);
          holder = undefined;
        }
        if (scenario === "revoked") active.delete(first!.member);
        if (timing && scenario === "revoked") holder = await offer(peer!, await peer!.propose());
        if (timing && (scenario === "open" || scenario === "withheld")) {
          assert.deepEqual(await peer!.propose(), { type: "wait" });
        }
        const consume = async () => {
          const settle = await pending;
          const before = read();
          if (timing) timing.settleUs = elapsedUs();
          const answer = settle();
          assert.deepEqual(read(), before);
          return answer;
        };
        if (timing && timing.schedule !== "wait" && holder) {
          // Both decisions proceed on their own pipes. A transport error on
          // either side cannot abandon or replay the other side's work.
          const [attention, progress] = await Promise.allSettled([consume(), act(peer!, holder)]);
          holder = undefined;
          if (progress.status === "rejected") throw progress.reason;
          if (attention.status === "rejected") throw attention.reason;
          return attention.value;
        }
        return await consume();
      } finally {
        delay.abort();
        try {
          if (processHandle) {
            processHandle.close();
            assert.ok(await processHandle.exited);
            row.exits++;
          }
        } finally {
          profile?.remove();
          row.observerUs += Math.ceil((performance.now() - began) * 1000);
        }
      }
    }
    row.outcome = await consult();
    if (row.outcome === "changed") {
      const request = await first.pipe.ask({ type: "review-changed" }) as { type: string };
      if (request.type === "brief") {
        const choice = await first.propose();
        if (choice.type === "offer") await act(first, await offer(first, choice));
        else assert.deepEqual(choice, { type: "wait" });
      } else assert.deepEqual(request, { type: "wait" });
    } else if (row.outcome === "wake" || row.outcome === "wait") {
      const brief = first.session.request({ type: "brief" });
      assert.equal(brief.type, "brief");
      row.briefs++;
      const choice = await first.pipe.ask({ ...brief, attention: row.outcome }) as { type: string };
      if (choice.type === "offer") await act(first, await offer(first, choice));
      else assert.deepEqual(choice, { type: "wait" });
    }
    if (!timing && scenario === "revoked") holder = await offer(peer, await peer.propose());
    if (holder) await act(peer, holder);
    if (!timing && scenario === "withheld") assert.deepEqual(await peer.propose(), { type: "wait" });
    const view = read()!;
    assert.ok(view.records.length <= 1);
    row.closed = !view.commitment;
    row.reserved = names.map(name => journal.reserved("account-" + name));
    row.authorIndex = view.author ? names.indexOf(view.author) : -1;
    row.result = view.records[0] ?? null;
    await Promise.all(pipes.map(pipe => pipe.close()));
  } catch (error) {
    row.interrupted = true;
    console.error("Interrupted review observation", plan, error instanceof Error
      ? error.stack?.split("\n").filter(l => l.includes(" at ")).slice(0, 3) : "unknown");
    await Promise.allSettled(pipes.map(pipe => pipe.stop()));
  } finally {
    journal.close();
    rmSync(root, { recursive: true, force: true });
    row.wallUs = elapsedUs();
  }
  return { row, cliVersion };
}
