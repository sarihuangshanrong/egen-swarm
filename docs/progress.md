# Engineering reviews

This is the development handoff for the [roadmap](../ROADMAP.md). It grants no authority
inside a swarm. Each review compares the expectation and exit test in the roadmap with an
observation and a counterexample. The first four entries are retrospective reviews of the
initial prototype. Unstarted stages contain only questions and planned experiments.

## How to continue

1. Read the current diff and run `npm run progress`. Recheck unresolved blockers and the
   earliest unmet condition. Preserve concurrent work. Take one reproducible case from the
   [requirements](product/requirements.md) and write down what would disprove the expectation.
2. Test the case against current behavior. Implement a change, rerun that case, then vary an
   owner, input, timing or delivery order. Check for hidden work assignment, disclosure,
   accidental consent, duplicate effects and incentives to speak unnecessarily.
3. Record **Observed**, **Gap**, **Decision**, **Retest** and **Next** as separate lines under the
   relevant question. Link evidence and state the limits of the result. Keep the original
   failure when recording a fix. Preserve earlier decisions in Git history.
4. Run `npm run check` during work and `npm run accept` plus the stage-specific checks before
   advancing. If the evidence falls short, keep the stage Active, repair and retest. Reopen
   a previously verified stage if its guarantee fails. Do not relax an exit test to advance.
5. When the exit holds, mark the row Verified, activate the next actionable row in the same
   change and immediately exercise its first case. If a dependency is unavailable, mark the
   affected row Blocked with a concrete unblock condition and work on an independent case.
   Return to it when possible. An unresolved blocker precludes completion.
6. At an interruption leave the failing example or exact next experiment here. At completion
   retain the final review. Escalate only a real decision, a missing permission or a dependency
   that leaves no useful independent work. Do not publish releases automatically.

The [progress command](../scripts/progress.ts) checks sequencing and review coverage.
It cannot decide whether the evidence justifies a conclusion. A green test against a fixture
cannot prove independent agent behavior.

## Stage 1 · Product boundaries

Question Can equally capable agents with different owners decline the same request independently?

Observed The [requirements](product/requirements.md) give grants and willingness separate meanings. All 21 IDs have tagged examples.

Gap An invitation can look like an assignment if the recipient's response is missing.

Decision Require an explicit counteroffer and a visible uncovered scope in the protocol.

Retest `npm run docs:check` confirmed requirement coverage. The [negotiation case](scenarios/coordination.feature) leaves the remaining work open.

Next Trace the same check when one owner revokes access.

## Stage 2 · Protocol

Question Can a peer tell the difference between missing evidence and permission to repeat work?

Observed The [two traces](architecture/traces.md) distinguish cancellation, late completion and an inconclusive lookup.

Gap A missing receipt alone cannot establish that an operation never started.

Decision Only a terminal cancellation can reopen this slot. The room never picks a successor.

Retest The trace checker validated 40 steps and their input visibility. The [handoff scenarios](scenarios/coordination.feature) cover all three outcomes.

Next Test the protocol with competing offers and one exclusive receiver.

## Stage 3 · Offline prototype

Question Did a hidden lead or a head start determine which member acted?

Observed The [simulation](../src/simulation.ts) originally let one peer see the request first. The open case now lets all five prepare an offer from the same view.

Gap Delivery order still influences the winner. Scripted attention cannot establish independent discovery.

Decision Change arrival order and compare the number of commitments, verified evidence and owner limits.

Retest [Room tests](../test/space.test.ts) confirmed one clean dispatch under contention and no retry under uncertainty.

Next Exercise both arrival orders through fresh CLI processes.

## Stage 4 · End-to-end acceptance

Question Can an observer reconstruct the outcome using only evidence visible at that moment?

Observed [CLI and browser acceptance](acceptance.md) covered six cases in both orders. Rewinding hid later results. Live GLM sometimes truncated the decision at 16 tokens.

Gap A syntactically plausible partial answer could cause an unwarranted wake. Fresh demo processes also discard prior commitments.

Decision Reject truncated answers, isolate final text and allow the gateway a bounded reasoning allowance. Test crash recovery separately.

Retest [Gateway tests](../test/magpie.test.ts) rejected partial answers. Three synthetic cases with live Pi reached review.

Next Terminate a host with an outstanding approval and verify that its replacement sees the same request.

## Stage 5 · Durable operations

Question Can a crash turn an approval, a claim or a missing receipt into a second effect?

Observed The original room lost all control state on exit. [Seven forced exits](../test/e2e/recovery.test.ts) now preserve the initial request, slot, payer and exact final history.

Gap A refused dispatch can create a valid approval request. Rolling back every refusal would erase it. The local receiver cannot prove a remote effect.

Decision Persist the private approval alongside the existing room state. Roll back incomplete dispatch and fence a committed operation until its original receipt arrives.

Retest `npm run test:recovery` and `npm run accept` passed. [Further checks](../test/durable-room.test.ts) verified expiry, cancellation, two hosts and stale grants.

Next Exercise the same command surface through separate owner processes.

## Stage 6 · Live collaboration

Question Can one owner impersonate another member or read its private context across a real process boundary?

Observed Two [child processes](../test/e2e/channel.test.ts) read the same initial facts. A forged actor, extra member field and owner query were all refused. Only one claim stood. Revocation blocked even the previously successful reply.

Gap The initial experiment always delivered Mira's proposal first. Both processes also ran under the same OS account. Neither the host's identity mapping nor a real owner runtime has been independently authenticated.

Decision Repeat with the other owner first. Keep owner controls off the member connection. Maintain the stage as Active until independent adapters and comparative evaluation are demonstrated.

Retest `node --test test/e2e/channel.test.ts` exercises both orders. The first valid offer wins in each. Both channels lose access to a stale generation.

Next Connect the first independent adapter to synthetic observations using an isolated test profile. Verify the identity binding, revocation on reconnect and absence of owner files in its inputs. Compare with the local channel tests.

## Stage 7 · Continuity

Question Does the founding purpose survive departure without turning silence into consent or a practice into a permanent role?

Next Replay a disputed practice across sessions, with a member skipping a Gathering and the founder leaving.

## Stage 8 · Release

Question Can a new installation reproduce the supported behavior and recover from a failed upgrade without repeating an effect?

Next Restore a pre-upgrade copy with a pending receipt and compare operation identity, charges and accepted version after rollback.
