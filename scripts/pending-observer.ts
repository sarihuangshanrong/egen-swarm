import assert from "node:assert/strict";
import { assess } from "../adapters/openclaw/index.ts";
import { observePendingReview } from "../src/review-observer.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { launchReviewObserver } from "./openclaw-process.ts";
import { openClawProfile } from "./openclaw-profile.ts";
import type { observationCounts, PendingPlan } from "./pending-observer-metrics.ts";

type Session = Parameters<typeof observePendingReview>[0];
export type PendingChoice = NonNullable<ReturnType<Session["prepareRecovery"]>>;

// A transport error must not tear down a peer's private pipe while
// its work is in flight. Both branches retain the same trial deadline.
export async function finishObserverWork(work: Promise<boolean>, reply: Promise<unknown>) {
  const [peer, observation] = await Promise.allSettled([work, reply]);
  if (peer.status === "rejected") throw peer.reason;
  if (observation.status === "rejected") throw observation.reason;
  return [peer.value, observation.value] as const;
}

// Give the peer its ordinary opportunity while a separate owner observes.
// Consume an answer only after the peer has been free to act on its choice.
export async function pendingObserver(options: {
  root: string;
  start: number;
  signal: AbortSignal;
  plan: PendingPlan;
  counts: ReturnType<typeof observationCounts>;
  first: Session;
  second: Session;
  request: () => Promise<unknown>;
  peer: () => Promise<boolean>;
  member: (turn?: PendingChoice, attention?: "wake" | "wait") => Promise<void>;
  version: (version: string) => void;
}) {
  const { root, start, plan, first, second, signal, counts } = options;
  const elapsed = () => Math.ceil((performance.now() - start) * 1000);
  assert.equal(observePendingReview(second, findingDeadlineMs), undefined);
  if (plan.route === "member") {
    if (!await options.peer()) await options.member();
    return;
  }
  assert.deepEqual(await options.request(), { type: "observe" });
  const observed = observePendingReview(first, Math.floor(findingDeadlineMs - elapsed() / 1000));
  assert.ok(observed);
  assert.deepEqual(Object.keys(observed.input).sort(), ["phase", "turn", "type"]);
  assert.equal(observed.input.phase, "pending");
  let profile: ReturnType<typeof openClawProfile> | undefined;
  let handle: ReturnType<typeof launchReviewObserver> | undefined;
  try {
    if (plan.route.startsWith("cli-")) {
      profile = openClawProfile(root);
      options.version(profile.cliVersion);
      handle = launchReviewObserver(profile, observed.input, signal);
      counts.processes++;
    }
    counts.requests++;
    const reply = (handle?.reply ?? Promise.resolve(assess(observed.input))).then(value => {
      counts.replyUs = elapsed();
      return value;
    });
    const concurrent = plan.route === "cli-parallel";
    const work = options.peer().then(async handled => {
      if (!handled && concurrent) await options.member();
      return handled;
    });
    const [handled, answer] = await finishObserverWork(work, reply);
    const next = observed.settle(answer);
    counts.settledUs = elapsed();
    assert.equal(observed.settle(answer), undefined);
    counts.blocked++;
    assert.ok(next);
    if (typeof next === "string") {
      assert.ok(handled || concurrent);
      counts.disposition = next;
    } else {
      assert.ok(!handled);
      assert.equal(next.attention, "wait");
      counts.disposition = next.attention;
      // The worker already chose whether to retry. An advisory reply
      // cannot manufacture another decision after a withdrawal.
      if (concurrent) return;
      const turn = next.prepare();
      assert.ok(turn);
      assert.equal(next.prepare(), undefined);
      await options.member(turn, next.attention);
    }
  } finally {
    handle?.close();
    const clean = await handle?.exited;
    profile?.remove();
    if (handle) assert.equal(clean, true);
  }
}
