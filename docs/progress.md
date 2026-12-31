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

Question Can one person get a useful recommendation from a single connected agent and retain control when adding their own second agent?

The original comparison remains part of 6C. What does one verified problem cost under rules, Pi and Jev with Pi escalation at equal quality?

Observed [Six variants of one task](evidence/README.md) passed under rules and Pi. Pi used 1,767 tokens in 16 calls at an estimated USD 0.00005533 per verified delivery. Two [child processes](../test/e2e/channel.test.ts) rejected cross-owner messages and stale replies. One uninterrupted dispatch and one lost-reply retry each produced one verified check and one simulated charge to the original payer.

Gap Jev access and comparative pricing are missing. All six variants require the same wake. A file read denial alone missed an unexpected database open in a synthetic probe. Each local client now has a separate file policy but both owner handles remain with the host. Local approval and member ports can check distinct enrolled keys. Independent identity registration and remote transport remain untested.

Decision Keep structured checks local. Require matched outcome and pricing evidence before claiming Jev savings. Bind reconnect tickets to the original local port so a revised grant cannot be adopted silently. Check both store permissions before opening a database and deny peer directory access at the OS boundary in the macOS fixture.

Retest [Mixed attention](evidence/2026-12-26-mixed-rules.json) exposed four misses from combining unrelated receipts. Matching whole receipts passed 8/8. [Private approvals](evidence/README.md#does-a-private-approval-client-change-the-outcome) preserved 4/4 verified releases and blocked 6/6 negative cases on each route. [OpenClaw reuse](evidence/README.md#does-keeping-an-observer-open-help) cut time per usable reply, with slower first replies in one pair. [Interruption tests](evidence/README.md#interrupted-observers) exposed buffered answers after termination. Both cases passed after rejecting late output. [Blind recall](evidence/README.md#can-a-member-stay-quiet-without-missing-a-handoff) missed two handoffs. A current claim and grant now bound the private decision. [Overlapping connections](evidence/README.md#what-if-the-same-member-reconnects) still returned four extra wakes. Checking the current observer removed all four while preserving 4/4 deliveries and counting two requests already sent. A separate host crash allowed an immediate restart. A [synthetic zero-price row](evidence/README.md#cost-of-one-verified-release-note) exposed a false savings result. The comparison now rejects missing rates and totals that omit escalation. During [withdrawal after a challenge](evidence/README.md#can-a-writer-finish-a-disputed-release-after-a-peer-leaves), a writer that ignored open checks left four releases stalled. Reconsidering the current opening after review preserved all eight resolvable releases and both required stops.

[Restarting a disputed release](evidence/README.md#can-a-disputed-draft-survive-a-host-exit) exposed reused command IDs, an empty-queue assumption and obsolete adapters that could still approve or dispatch work. Fresh proposal IDs, exact request recovery and separate transactional connection checks preserved 4/4 deliveries and 8/8 required stops on each route. Recovery added 160.5 ms per verified release in this local sample and no duplicate charges.

On 2026-12-27 the writer lost its in-memory command ID on exit. Replaying a send during recovery could start an approved but unsent operation. [Read-only recovery](evidence/README.md#does-a-private-dispatch-id-improve-recovery) with an optional private record restored 4/4 exact acknowledgments. Public evidence alone restored none but delivered the same 4/4 releases with two simulated charges each. Keep ID retention optional. A [synthetic pricing counterexample](evidence/README.md#can-the-same-policy-stay-quiet-when-the-evidence-suffices) then exposed eight missing escalation costs in an otherwise complete matrix. Pricing now has its own check. The offline controls still yielded 4/8, 4/8 and 8/8.

The [status report comparison](evidence/README.md#what-did-a-private-wake-change) linked a private decision to a cited answer. A stale view repeated eight archive reads despite deduplicated public posts. Matching a whole receipt and rereading shared evidence preserved 16/16 findings with eight reads instead of 16. The first reviewer key cited the wrong D1 receipt. Correcting it and repeating the 64 attempts reproduced the rescored outcomes. Earlier pending lines and extra fields could suppress investigation. Both now yield uncertainty. This sequential fixture justifies a local check for complete structured evidence. It supplies no model savings estimate.

Delaying the first A2 result until both members had read the archive raised launches from one to two with the same single public addition. This reproduced the risk of duplicate reads before publication. Actual concurrent launches remain unmeasured.

[Concurrent archive reads](evidence/README.md#what-happens-when-two-members-start-together) confirmed the duplicate cost in eight matched cases. A public commitment preserved 8/8 cited answers with eight launches instead of 16. The first comparison lacked matched interruptions. Under timeout and departure both strategies used two launches per answer and the waiting volunteer took longer. Two refusals left every gap open. A privacy probe exposed extra input fields in the shared view. Projecting only the public fields removed the marker and repeating both series reproduced the outcomes. These local read-only measurements do not establish provider savings.

[Archive recovery](evidence/README.md#does-a-host-restart-repeat-an-archive-lookup) tested whether a restarted host would spend twice. The in-memory thread could not recover a commitment. A scoped SQLite journal now separates offers, reservations and settled citations. An initial harness probe stalled after a normal IPC disconnect. Waiting for process exit fixed cleanup. Both routes then delivered 32/40 with 40 launches, eight discarded replies and eight unresolved reservations. Recovery added 70.21 ms per verified result. A recorded start alone cannot prove a launch or a charge. A lost receiver remains unresolved.

[Local approval identity](evidence/README.md#can-an-unrelated-client-use-a-misdirected-ticket) tested whether a ticket distinguishes owners. The control opened an empty queue with the ticket alone. Requiring proof of the enrolled key rejected 34 unrelated signatures and 34 replays. Both routes retained 4/4 releases, 6/6 correct stops and two simulated units per release. Local enrollment still trusts the parent process.

[Member admission](evidence/README.md#does-owner-consent-protect-the-member-connection) exposed a member ticket that still opened a thread after approval authentication. A scoped owner signature plus member proof preserved 4/4 releases and 6/6 required stops in both startup orders. Starting all four clients together reduced the observed difference from 129 to 5.75 ms per verified release. No peer paid. Suppressing a replay check in a copy previously left the cost denominator unchanged. Rescoring now removes that delivery and counts its spend. Independent enrollment and key rotation remain open.

[Missed wakes](evidence/README.md#can-a-successful-release-hide-missed-interventions) remained invisible in the original cost comparison. A single injected wait still produced an accepted release. Across 24 controlled attempts the first-wait policy missed 6/16 assessments while preserving all six releases. All-wait missed 24/24 and delivered none. The comparison now requires matching opportunities and rejects an extra miss on any case even when pooled misses agree. The earlier Pi miss count is unknown. Repeating the local controls reproduced all delivery, assessment and miss counts. These responses were scripted.

[Two-thread handoffs](evidence/README.md#does-a-wait-transfer-to-a-new-problem) tested whether a private decision could follow the same event number into a new task. Blind reuse missed eight openings, including four covered later, and triggered eight unnecessary offers. Direct lookup, retention, forgetting and a fresh notebook all delivered 32/32 with correct attention. Bare event numbers prevented new observations even after forgetting. Thread-specific IDs fixed storage. Checking the live generation still matters within a thread. A combined audit wrongly expected recall after deletion. The corrected check reproduced both series.

[Local Pi input selection](evidence/README.md#does-another-thread-crowd-out-current-evidence) exposed another failure. Unrelated same-topic events displaced the current observation and method in four of eight cases. Filtering automatic events before the note limit kept all eight inputs relevant, compared with two without filtering. The probe measured local context, with no evidence of cheaper inference.

[Amended handoffs](evidence/README.md#can-a-free-form-reply-undo-an-offer) tested whether deferring replies on current offers and openings would remove premature wakes without losing findings. The journal ignored all ten ambiguities. Deferral removed four false wakes but missed four clear openings. Qualified findings fell from 14/24 to 12/24. Two further unnecessary deferrals were hidden by willing holders. Keep the new rule optional and recheck on public release. A second run reproduced the outcomes and all 36 launches. No provider received data.

Observed [Review during an edit](evidence/README.md#what-if-a-reply-changes-during-review) showed that unchanged membership let all 16 obsolete decisions return after 16 unnecessary Pi escalations. The other eight replies already had superseding state. These were scripted responses with no provider bill.

Gap There is no natural edit rate or measured inference quality on the 16 current replies. In particular, a correct decision to request clarification cannot itself recover a finding.

Decision Keep the optional review private. Revalidate the public revision, scope, position, membership and export approval before escalation and after inference. A classifier cannot substitute for a formal release.

Retest The scoped probe suppressed all 16 obsolete escalations and answers while preserving all 16 stable escalations. All initial attempts remained counted. The recovery probe now checks the open generation after withdrawal and reproduced 32/40 findings per arm with eight unresolved starts each.

Observed [Public clarification](evidence/README.md#when-should-a-member-ask-in-public) recovered 18 additional findings over silence in 48 matched attempts when asked immediately. Waiting one turn recovered ten. With an available responder, waiting achieved 16/16 with six fewer questions. With a brief response window it lost eight findings. Asking an absent responder recovered none.

Gap The response schedules and first deferrals were controlled. Requester actions are counts, with no evidence about human effort or provider pricing. A [stale confirmation](evidence/README.md#what-happens-when-confirmation-goes-stale) let an ordinary offer launch after a revision in four of four cases.

Decision Keep asking voluntary and visible to the whole space. Require separate grants to ask or confirm scope. Bind offers based on a clarification to that revision. Preserve an independent path for a member choosing to investigate separately.

Retest A second 144-attempt run reproduced 18, 36 and 28 qualified findings with no duplicate posts or reads. Revision checks stopped all four stale starts before reservation. A fresh volunteer delivered four exact citations. Two hosts retained one question across restart. The OpenClaw observer discarded competing and revoked turns. This remains an offline comparison.

Observed [Team response windows](evidence/README.md#does-remembering-team-availability-help) tested whether remembering an announcement could preserve delivery with fewer questions. Blind reuse missed 12 windows in 36 attempts. Rechecking time and revision recovered eight. Retention and direct lookup each delivered 28/36. Fresh and forgotten peers asking immediately delivered 32/36.

Gap The announcement stayed current when a responder left early. Counting only full notice reads favored retention, but it also took 72 private reads and 32 writes. Two deterministic peers made the same timing choice. The schedules and the adjustment rule were supplied. No inference pricing or autonomous growth follows from these results.

Decision Keep waiting optional. Recheck the current notice and remaining time. Compare against a single lookup per member per turn and against asking immediately. [Remembering a previous missed reply](evidence/README.md#can-a-previous-unanswered-question-change-the-next-result) recovered four findings over waiting alone, reaching 20/24. It still trailed immediate questions at 24/24 and added two unnecessary questions after the responder returned.

Retest Repeated both matrices. All 180 original rows, 72 follow-up rows and 24 embedded history attempts matched apart from timing. The prior attempts are charged to the new findings. A repeated clarification control reproduced 18, 36 and 28 qualified findings. The OpenClaw observer discarded revoked and competing replies.

Observed [Isolated question timing](evidence/README.md#can-a-peer-cover-a-missed-question) tested whether a willing peer could cover a late question without extra public posts. Different private histories delivered 12/16 while both peers remained and 8/16 after withdrawal. A public departure let the remaining peer reconsider in time for four additional findings. Reconsideration and immediate questions each delivered 24/32 with 32 public posts. Fewer attempted sends did not reduce public context.

Gap Both histories came from synthetic seeds. The host still enrolled each process. Both peers missed the brief window if nobody shared a correction. A delayed draft also survived a change of inspection with the same revision.

Decision Bind drafts to the thread, target, generation and revision. Give members the option to reconsider on public membership and calendar changes. Keep prior outcomes private. Never transfer a departed member's draft, grant or obligation.

Retest All 128 rows matched on a second run apart from timing. Four corrected notices recovered four findings in eight additional paired attempts. No stale post or repeated launch succeeded. The separate OpenClaw observer discarded competing and revoked results.

Observed [Volunteer reconnection](evidence/README.md#can-a-returning-volunteer-unblock-a-peer) tested whether a returning holder could shorten a peer's wait. Under a 200 ms review interval the retained-handle mean fell from 202.64 to 0.47 ms. Both policies verified 16/20 findings and used 1.25 archive launches per verified finding. Four missing receipts per policy stayed unresolved.

Gap Before the fix, a fresh peer stalled in all three probes after release, expiry or revocation. The original confirmation referred to an older opening. The new comparison keeps both processes alive. It cannot show the effect of losing a private key.

Decision Reopen only an unchanged conditional offer before launch. Check the current generation and revision before accepting a fresh volunteer. Keep release voluntary and private. Preserve reservations through missing receipts.

Retest All 40 outcomes and the earlier 128 isolated question rows matched apart from timing. A SQLite restart retained both the new opening and the later pending launch. OpenClaw discarded revoked and competing responses.

Observed A [partial pricing counterexample](evidence/README.md#can-a-positive-escalation-total-still-omit-charges) falsely showed a 25% saving after ten escalation estimates went missing from six synthetic deliveries.

Decision Reconcile a redacted amount for every Pi request with the Jev tariff. Report unknown for a missing amount. These synthetic prices establish no Jev benefit.

Retest The incomplete matrix now returns unknown. Restoring all 16 estimates yields zero savings. The offline release controls verified 6, 6, 6 and 0 of six deliveries with 0, 0, 6 and 24 missed assessments respectively. The mixed controls reproduced 4/8, 4/8 and 8/8.

Observed [Process exit](evidence/README.md#what-survives-a-volunteer-process-exit) tested whether a replacement key could restore progress when the peer declined. The unbound and immediate policies each delivered 8/16. Immediate replacement recovered four declined cases but lost four delayed receipts. A one-read probe confirmed that changing the grant invalidated the receipt and preserved its cost.

Gap The two policies had the same delivery count and different costs. Replacing while work was pending spent 16 reads versus 12 for the unbound policy. Four missing receipts per policy remained unresolved.

Decision Let an owner condition replacement on having no pending read. Require fresh key possession and signed consent for the exact scope. Preserve immediate revocation and require a new voluntary offer before launch.

Retest The conditional policy delivered 12/16 at 1.33 local launches per verified finding. Repeated all 48 exits, 40 reconnects and 128 isolated questions with the same outcomes apart from timing. No old ticket admitted a fresh key. OpenClaw discarded competing and revoked replies.

Observed [Decisions and findings](evidence/README.md#what-did-each-judgment-deliver) tested whether private accuracy predicts a delivered answer. Two controls each judged 4/8 correctly but delivered 8/8 and 4/8 respectively. Whole-receipt matching delivered 8/8 with four local reads.

Gap The structured requests already have an exact local solution. Price per correct judgment can hide missing answers and unnecessary reads. Live estimates and independent remote enrollment remain unavailable.

Decision Reuse each mixed assessment in a separate local delivery check. Price each cited answer with all attempts on its route, counting the original inference only once. Keep local reads separate.

Retest All 24 decision outcomes, 64 two-member findings and 24 release controls reproduced apart from timing. Injecting a late assessment and a failed lookup left six cited answers and the full synthetic spend.

Observed [Citation history](evidence/README.md#can-a-correct-status-still-be-unsupported) tested whether looking at the latest event preserves a verified finding. It matched all 24 statuses but returned eight unsupported answers. Keeping all receipts without their links produced four wrong statuses and no verified findings.

Gap A flat lookup treated a correction as a conflict and still cited a withdrawn claim. Another probe gave an apparent 80% saving to a scripted route matching an equally blind Pi control. Both lost eight answers that local rules delivered.

Decision Keep correction and withdrawal links bound to their original author and grant. Preserve active disagreements. Make lookup optional and recheck the public history at delivery. Reuse the same histories in the opt-in priced comparison. Reject a saving that loses a verified local finding.

Retest All 96 rows matched on a repeat apart from timing. Current evidence plus selective lookup delivered 16/24 with 12 local launches versus 24 for unconditional lookup. Each withheld eight answers. The 24 earlier decision outcomes and 64 two-member findings reproduced. The OpenClaw observer discarded revoked and competing responses. The new comparison rejected the synthetic false saving. Jev credentials, pricing and authorized spend remain unavailable. No inference ran.

Observed [Withdrawal recall](evidence/README.md#does-remembering-a-withdrawal-improve-a-new-check) tested whether remembering a withdrawn citation helped on a later request. Retention, forgetting, fresh memory, direct lookup and full replay each verified 12/12 new checks and 20/28 overall. Each used 40 archive launches including acquisition. Name-only refusal lost 16 reachable findings.

Gap Four successful recalls saved four evidence queries but still needed four version checks. Equal-length logs had indistinguishable counters. A later probe also suppressed a request after its target was altered without changing its counter or log ID. Public reads were local. No evidence shows autonomous growth or lower provider costs.

Decision Bind a private wait to the source, exact target, history identity and event count. Expose the same current evidence to both members. Let a volunteer skip fetching an empty history only after the host verifies the request again. Keep forgetting independent from public history.

Retest The 168 session pairs reproduced apart from timing. The [56-case follow-up](evidence/README.md#can-the-public-request-avoid-an-empty-response) reduced additional public queries from 28 to 16 at 20/28 verified findings per policy. Timing reversed on repeat. A changed target or rebuilt history invalidated the previous wait. The earlier 96 history, 20 snapshot and 64 finding outcomes matched. OpenClaw discarded revoked and competing responses.

Observed [Isolated history clients](evidence/README.md#what-happens-when-a-private-result-goes-stale) tested whether skipping an empty public response would reduce application messages without losing a verified finding. The initial 64 attempts verified 12/32 per policy with 328 versus 264 messages. Both missed eight recoverable changes and four silent cases.

Gap A delayed bare report was accepted as event three after an intervening addition and withdrawal. Even a correct rejection left the question open. The earlier measure counted only expected deliveries as opportunities and hid the unanswered requests.

Decision Bind sharing to the original grant, log, target and event count. Let a willing client ask once for fresh evidence after a refused inspection. Never renew the grant or retry a rejected share. Count unanswered but reachable requests, including silence. Leave disputes and retired sources open.

Retest Two runs of all 96 trials matched apart from timing. Reconsideration delivered 20/32 at 20 launches and 368 messages. Four stale reads still counted per route. The earlier 128 isolated questions and 96 citation history rows reproduced. OpenClaw discarded revoked and competing replies. Authenticated local enrollment is synthetic. Jev pricing, authorization and comparative model quality remain unknown.

Observed Delaying both share decisions exposed two private archive launches for one accepted public result. The serialized test could not detect this cost.

Gap A private intention cannot reserve public work. The separate local history and commitment journal have no atomic recovery path between an explicit share and settlement.

Decision Compare independent reads with both members voluntarily offering one exclusive inspection through the existing public journal. Keep receipts private until sharing.

Retest [Four paired probes](../test/history-client.test.ts) verified both orders within five seconds. Independent reads used four launches for two findings. Public offers used two. The probe used one host process and local keys.

Observed [Offers and voluntary sharing](evidence/README.md#what-survives-a-crash-before-or-after-sharing) tested whether two isolated members could avoid redundant reads without losing a report on restart. Public offers cut launches from 48 to 36 over 24 pairs. Separate publication and settlement still lost four reports, delivering 12/24 like the independent control.

Gap A private read did not establish consent. Publishing to memory before clearing a durable reservation left both a lost report and an unresolved commitment after a host crash.

Decision Bind a one-use choice to a private receipt and an authenticated session. Check the owner's ceiling again and commit the authorized report, author and cleared reservation together.

Retest The atomic route delivered 16/24 at 36 launches. Four deliberate refusals and four crashes before a decision remained unresolved. The latter exposed an opportunity to recover without disclosing the private result.

Observed The reader had finished in all four pending cases, but a host exit alone could not prove that fact.

Gap Releasing every pending read could repeat an operation with an unknown outcome. Preserving all pending reads blocked independent volunteers after confirmed exit.

Decision Persist only an exit flag for a validated receipt. Allow the recovery supervisor to discard the old decision for that generation after stopping the host. Keep the original charge. Require a new voluntary offer and a separate share.

Retest The fourth policy delivered 20/24 at 40 launches and left only four mutually withheld results. The higher p95 reflected a fresh process and another read. Missing output and a thrown receiver error each kept the opening blocked. All 96 outcomes reproduced apart from timing. The earlier 80 inspection and 96 isolated history outcomes matched. OpenClaw discarded competing and revoked observations. No inference ran.

Observed [Owner enrollment](evidence/README.md#what-does-separate-owner-approval-cost) compared separate owner consent with a trusted local key list. In the first 56 attempts both routes delivered 24/28, refused four substitutions and used 44 launches each. Separate signing processes increased elapsed time.

Gap The bare adapter accepted a substitute key configured by the host without any independent owner check. An early deadline implementation let a member reconnect to its work after a peer had observed expiry and the clock moved backwards.

Decision Verify a one-use owner statement for the exact key, target, payer, membership, ceiling and deadline. Require separate member possession. Use the highest time seen by that journal instance. Reopen confirmed exits on authority loss and preserve unknown outcomes.

Retest Each signed route accepted 52 matching owner statements and refused four substituted keys. The clock regression, revoked decision, substituted target, old ticket, unknown exit and mismatched ceiling controls passed. The host still provisions initial trust locally.

Observed Four private-only inspections per route could never deliver the requested public citation. Each consumed an allowance and required another member to volunteer.

Gap Suppressing all private reads would prevent legitimate exploration. Only the member knows whether the goal requires a public answer.

Decision Let a member privately check its own ceiling alongside the public opening and decide whether to offer. Check the actual authority again at publication.

Retest All 84 attempts reproduced apart from timing. The private check preserved 24/28 verified findings with 40 launches versus 44. All four silent pairs stayed unanswered. The 96 crash recovery and 48 member reentry rows matched. OpenClaw discarded revoked and competing observations. No live inference ran.

Observed The [first two observer controls](evidence/README.md#does-a-fresh-observer-improve-a-review) each delivered 16/28 exact citations under a five-second deadline. A fresh OpenClaw process added elapsed time without improving coverage. Each route discarded 16 replies and used 20 archive launches.

Gap Discarding a stale wait after a release stranded four openings. An offer followed by release restored the same public phase and stranded four more. Checking only the phase or only the generation misses one of these cases.

Decision Bind a local observer to the signed scope and active member connection. Project only a frame type, turn and phase. Discard on any change to the original public view. Let the member request one fresh brief after a valid stale response. Never replay a wake or pick the next holder.

Retest All [112 attempts](evidence/2026-12-27-review-observer.json) reproduced apart from timing. With rechecks each route delivered 24/28, preserved four voluntary silences and spent 28 launches including withheld work. Total time per verified result was 213 ms locally and 1,729 ms with a fresh CLI. The earlier 84 admission outcomes matched. The observer profile blocked file and SQLite reads of a synthetic notebook. These are deterministic clients. No inference ran.

Observed [Publication timing](evidence/README.md#can-a-peer-deliver-while-an-observer-is-starting) placed a 750 ms target inside the original five-second limit. Waiting for a cold CLI yielded 0/20 timely results despite 16 exact citations later. The local control delivered 16/20 on time.

Gap The holder was waiting for a private decision from a different member. The earlier completion metric included shutdown and could not distinguish late cleanup from late evidence.

Decision Let each accepted holder decide and act independently. Timestamp the public commit and the observation separately. Keep the whole pair in the time and cost totals. A target miss never transfers authority.

Retest The four controls in the original 80 attempts reproduced. Independent holders posted 12/20 on time with the CLI. Four more citations arrived late when no peer volunteered. Four private withholds remained charged. No second read or unsupported citation occurred.

Observed All 12 independent peer posts with a CLI preceded its reply. Those observer processes still ran. A member willing to check again before dispatch could avoid work on an occupied or changed opening.

Gap The first delayed trial stopped after six pairs. The runner required a CLI version even for a request that was never sent. A fixed delay can also penalize someone acting alone.

Decision Verify the installed version on every actual launch. Allow an opt-in wait with a single dispatch check against the original grant, session and public snapshot. Keep the separate settlement check. Leave the immediate local rule available.

Retest Two [120-attempt runs](evidence/2026-12-27-review-deadline.json) matched apart from elapsed times. Deferral reduced CLI starts from 20 to eight with 12 timely results and 20 reads. Total ms per timely result fell from 2,416 to 1,187 with the CLI and rose from 228 to 241 locally. The 25 ms timer often ran about 50 ms after queuing because of the synchronous reader. The earlier 112 observer cases reproduced apart from timing. The CLI sandbox and interruption checks passed. No model ran. Jev savings and independent learning remain unknown.

Observed The [asynchronous replay](evidence/2026-12-27-review-deadline-async.json) brought the median deferred check on 24 skipped requests from 50.2 to 26.6 ms. All 120 earlier timing classifications matched. The faster timer alone delivered no extra answers.

Gap One review alone could not show whether another goal stayed responsive. In the [two-question comparison](evidence/README.md#can-a-slow-check-delay-an-unrelated-answer), the blocking reader delayed all 16 unrelated answers during slow reads past the 750 ms target. A separate wrong-snapshot probe reopened a slot even though the receipt did not prove that the pending check finished.

Decision Commit the reservation before asynchronous I/O and recheck the operation, grant and original session at delivery. Keep receipts private until the member decides. Reject mismatched receipts on both paths without releasing the slot.

Retest All 40 pairs reproduced. Timely answers rose from 8/40 to 24/40. Both routes delivered 32/40 within five seconds at 44 launches, including four replacements after confirmed exits. Four unknown reads stayed blocked and four readers withheld their results. A wrong snapshot, invalid source or missing receipt kept the original reservation. Costs are simulated archive units. No inference ran.

Observed [Lost private receipts](evidence/README.md#can-a-lost-receipt-be-resolved-without-publishing-it) left 28 of 32 questions pending on restart. A bare operation identifier could clear a private reservation while the general settlement method returned false.

Gap A valid terminal acknowledgment can establish that a launch ended. It cannot grant access to its result. An early acknowledgment on the original host also displaced a live delivery before its holder could decide.

Decision Restrict general settlement to public inspections. Persist a separate receiver verification key at private launch. Accept exit evidence for the exact operation inherited when the journal opened, after the supervisor stops the original host. Require a new voluntary offer and sharing decision.

Retest The [64 attempts](evidence/2026-12-27-review-exit.json) reproduced across separate receiver runs. A single lookup after restart raised verified answers from 4/32 to 8/32 at 40 archive launches versus 32 and 28 additional status requests. Four peers declined and four withheld. Sixteen unconfirmed operations remained pending. The simulated cost advantage disappears when a lookup costs 6/7 of one launch. Unknown fees, model quality and Jev savings remain open. No inference ran.

Observed The [private interest comparison](evidence/README.md#when-should-a-member-request-recovery) tested whether asking only when a member expects to contribute could preserve 12 verified answers at fewer status requests. Checking once per member cut requests from 32 to 16 but missed four changes of mind. Archive launches per answer rose from four to 5.5.

Gap A private wait can become an unintended veto if it survives a change in availability. Fewer requests also leave additional pending commitments. The price of a private judgment and the cost of an unresolved operation remain unknown.

Decision Keep the option local to each signed session. Permit a new turn when availability changes or another member arrives. Recheck the current generation, payer, permission and connection before dispatch. Leave the public gap visible and sharing voluntary. Keep the policy experimental.

Retest The [96 attempts](evidence/2026-12-27-review-interest.json) reproduced across three runs. Fresh decisions preserved 12/32 answers within 750 ms and reduced status requests from 32 to 20 at 48 archive launches on each route. Pending operations rose from four to 16 and 40 recovery turns displaced 16 decisions about offering. Counting all three types of decision in the final run showed a net increase from 80 to 104. The previous 64 exit cases also reproduced. No model calls, billed savings or agent growth were measured.

Gap A separate five-second probe on snapshot 114 staged two willing sessions before applying either acknowledgment. The synthetic receiver counted one launch and two sequential status queries. Only the first acknowledgment released the slot. This single counterexample demonstrates redundant traffic. It did not measure the frequency of overlap or verify an in-flight solution.

Observed The [overlapping lookup comparison](evidence/README.md#what-do-simultaneous-recovery-requests-cost) tested whether one receiver request could serve two privately authorized turns. In a 96-attempt pilot, sharing alone reduced queries from 60 to 40 and verified answers from 28/36 to 24/36. One voluntary reconsideration restored 28/36 with 48 requests.

Gap The first response can omit its proof. Sharing that miss removed the independent second chance. The pilot also conditioned reconsideration on both volunteers having requested a lookup. That could let one private refusal block a willing peer. The control lacked the same retry opportunity.

Decision Share only an outstanding lookup for the exact operation on one trusted receiver connection. Forget failures and completed replies. Offer one fresh private turn to each interested member independently in the experiment. Compare against independent requests with the same opportunity. Include a solo volunteer and a pair who decline further work.

Retest The [160 attempts](evidence/2026-12-27-review-concurrent.json) reproduced on a second run including deadline outcomes. Both retry routes verified 32/44 within 750 ms, with eight unknown operations and four withholds. Sharing reduced queries from 84 to 60 and raised decisions from 192 to 200 at 80 archive launches on both routes. The price threshold is hypothetical. No charges were billed. The previous 96 private interest attempts also reproduced.

Observed Equal delivery counts can obscure lost answers in the mixed model comparison. A [pricing counterexample](evidence/README.md#what-did-each-judgment-deliver) used fictional prices and existing citations. Each route delivered 7/8 and missed one wake, on different problems.

Gap A lower cost per answer could be read as a saving even when the hybrid lost a particular citation or added an unnecessary read.

Decision Compute a live savings percentage only after checking the matched problem set, every model estimate and case-level quality. Preserve negative savings at equal quality. Require a defined unit cost on each route for the mixed comparison milestone.

Retest The shifted miss and an added unnecessary read both suppressed the percentage. The offline rerun reproduced 8/8 cited answers with four reads for the structured rule, 8/8 with eight reads for always waking and 4/8 with zero reads for independent fields. No live model ran. Jev access, pricing, quality and actual savings remain unknown.

Gap Four matched pairs in the shared retry rows had the same target, order and initial empty reply. The next request recovered all four transient failures and none of the four persistent failures. The first empty reply alone cannot distinguish them in this fixture. These are independent attempts with no memory transfer.

Observed The [retry transfer comparison](evidence/README.md#does-a-past-reopening-predict-a-useful-retry) tested whether a private observation on an earlier task improves recovery on a different question. Retention delivered 20/36 exact answers, while fresh and selectively forgotten notebooks each delivered 12/36.

Gap Waiting after an empty response made the fresh control weak. When both earlier retries had failed, retention missed four recoverable answers. It also spent eight retries on operations that stayed pending. Counting acquisition for every route can obscure the cost of simply checking once more on the current task.

Decision Keep old outcomes private and optional. Require the same current opening and a fresh voluntary decision. Compare against direct checking at the same request limit and add a cold control without acquisition. Separate the earlier charges from the new question.

Retest All 144 matched cases reproduced in the [156-attempt run](evidence/2026-12-27-retry-transfer.json). Direct checking delivered 24/36 within 750 ms. It used 2.5 new archive launches and 2.5 new queries per verified answer, versus 2.8 and 2.6 with retention. The cold control achieved 8/12 at 2.5 of each. Every attempt finished within five seconds. All 160 previous concurrent cases reproduced including deadline outcomes. These local results show no advantage over direct checking or evidence of autonomous model growth. No live inference ran.

Gap The harness restarts each signer and supplies the same synthetic owner and membership labels. Each key can sign its own admission, but the experiment has no independent proof that the returning signer represents the earlier owner. A separate local probe used four fresh journals with five-second grants and no tool launches. The first owner connected. A new signer under the same name connected when the host supplied its key as trusted. Reusing the original owner key rejected that signer and allowed an owner-approved new member key. This establishes the effect of host configuration only.

Observed The [two-session test](evidence/README.md#who-authorized-the-returning-member) predicted eight exact but unauthorized answers if the host trusted the current signer. The session control reproduced all eight on new questions. Registering the original owner prevented every substituted read and post. Four peers volunteered and four declined. Verified deliveries increased from 16/28 to 20/28. Four voluntary withholds remained in each arm.

Gap The pilot charged only one arm for opening the registry. The high substitution rate also makes a pooled cost comparison unrepresentative. Both owner processes rely on trusted synthetic provisioning.

Decision Register both owners before either route and reopen the store for both. Deny members direct file and native SQLite access to the host databases and previous notebooks. Keep new member keys possible with fresh owner consent. Count every acquisition, expired admission, discarded receipt and withheld answer. Separate the unchanged-owner cases.

Retest The [56 attempts](evidence/2026-12-28-owner-continuity.json) reproduced in a second run with the same non-timing rows and deadline outcomes. Both routes finished every pair within five seconds and posted all verified answers within 750 ms. Including 28 prior reads each, launches totaled 60 and 56 or 3.75 and 2.80 per verified return. Excluding substitutions both used 44 launches for 16/20 verified answers. The earlier 84 admission outcomes reproduced and the OpenClaw observer checks passed. No model ran. These simulated charges cannot establish a Jev benefit.

Gap The [notebook control](../test/owner-continuity.test.ts) showed that a trusted caller given the previous file and identical labels could recall a synthetic outcome before review admission. A different owner partition, a separate file and a forgotten note each returned nothing. Replay did not restore the forgotten note. The new owner test always isolates prior files. The earlier transfer test grants access to a notebook before the owner proof, so it cannot establish safe transfer to a returning process.

Observed The [owner-local comparison](evidence/README.md#can-a-worker-use-experience-without-opening-an-old-notebook) tested whether retention improved delivery over checking directly. Four matched policies each attempted 36 changed questions with two earlier checks per attempt. Retention delivered 20/36 within 750 ms compared with 12/36 fresh or forgotten and 24/36 with direct checking. Four stale negative histories suppressed recoverable answers. Retention also used eight retries that could not recover proof.

Gap A pilot control with one synthetic observation elicited a positive suggestion using only the member's login signature. Approval to join a review did not establish consent for this private action. An asynchronous approval also left time for the grant or public opening to change.

Decision Keep the notebook in the owner's process. Require fresh membership proof and a separate signature for the exact observation or suggestion. Recheck the current grant and opening around each wait. Leave the final lookup voluntary. Prefer direct checking in this fixture. A trusted local supervisor can still infer experience from a suggestion when the policy is known.

Retest The [148 attempts](evidence/2026-12-28-private-transfer.json) included four separate withdrawals. Both members declined in all four and no replacement read launched. The revised adapter refused 496 login-only requests, 496 replays and stale proofs for all 296 returning workers. The host rejected 296 substitute signatures. The final run with grant rechecks matched the two preceding runs on all outcomes, costs and deadline classes. A sample of 15 earlier transfer cases and 10 concurrent cases reproduced. The local OpenClaw checks passed. The [interruption test](../test/private-transfer.test.ts) covered revocation, permission narrowing and a different opening before and during both waits. Including acquisition, retention used 6.4 simulated launches and 9.8 queries per verified finding versus 5.5 and 8.5 with direct checking. All attempts finished within five seconds. No live inference or lookup tariff was available. These data establish neither model growth nor Jev savings.

Gap The local [OpenClaw observer](../adapters/openclaw/index.ts) returned wait for a pending review and wake for an open one. Adding a private outcome to the pending frame was rejected. This checks the extension's input boundary only. A pending status query is distinct from volunteering to read. No independent Hermes executable was available on the current PATH.

Observed The [pending review comparison](evidence/README.md#should-an-observer-veto-a-status-query) predicted that interpreting wait as a veto on status queries would lose eight available citations. The first 96 attempts confirmed that prediction. Only 8/24 answers were verified under the veto. Direct decisions, local advice and CLI advice each delivered 16/24. The CLI missed the 750 ms target eight times when a member waited for a reply.

Gap Consuming an observer reply also opened a new status turn, invalidating a member's earlier choice. A separate interruption probe showed that cleanup could begin before an independent 150 ms peer callback finished. Neither failure appeared in the initial success counts.

Decision Separate settling a read-only observation from requesting a fresh member turn. Recheck the exact opening and grant. Keep the peer independent and wait for both branches to settle before cleanup. Add a parallel CLI control and count startup, failed work and shutdown. Keep direct member decisions available without an observer.

Retest The [120 attempts](evidence/2026-12-28-pending-observer.json) reproduced all 96 initial outcomes and deadline classes. Parallel decisions delivered 16/24 on time and discarded 16 stale or inactive replies. They still used 24 CLI starts and 2,419 ms per verified answer including shutdown versus 468 ms directly. Both direct and parallel decisions used 2.5 simulated archive launches per verified answer versus four with the veto. Four unavailable cases and four voluntary stops stayed pending on both routes. Every pair finished within five seconds. The prior turn survived settlement. After the cleanup fix the peer callback finished first and the observer failure remained visible. All 30 cases on snapshot 124 in one order reproduced after that change. Samples of 15 retry, 13 private transfer and 10 concurrent cases matched their earlier rows. OpenClaw isolation and interruption checks passed. The handoff now reports the latest gap after retesting.

Gap A callback completing before cleanup does not establish that the public answer or original charge survives an observer crash. The current experiment marks an interrupted attempt incomplete and stops. No Hermes executable was available on PATH. The observer uses a scripted local rule. Jev access, comparative pricing and authorized spend remain unavailable. No inference or new spending occurred.

Observed The [observer failure comparison](evidence/README.md#can-a-peer-finish-when-its-observer-fails) reproduced an interrupted backup with a citation but no journal check. An observer error escaped after the peer posted.

Decision Preserve the peer outcome, classify observer failure separately and check the exact view, reference and three reservations after reopening.

Retest All [72 attempts](evidence/2026-12-28-observer-survival.json) reopened correctly. Clean, killed and failed launches each yielded 16/24 timely citations for 40 simulated reads. A second 72 attempts matched the outcomes. No inference ran.

Gap The kill occurs during startup. No independent personal runtime took a turn in this test. This machine has Hermes Agent 0.12.0 and OpenClaw 2026.4.27. The earlier missing executable reflects the previous environment. Jev credentials, rates and a live spending allowance remain outstanding.

Observed The [two-runtime experiment](evidence/README.md#can-both-installed-runtimes-volunteer) used an OpenClaw agent command and a Hermes chat command as separate participants in the same synthetic release. A fresh session returned a candidate choice to each signed member client. The first member could decline drafting and later take both checks.

Decision Keep authorization in the original client and room. Limit each CLI reply to one local proposal and one turn. Reject extra fields and a mismatched, expired or replayed turn. Use only a dedicated loopback completion fixture with tool definitions disabled.

Retest In [12 attempts](evidence/2026-12-28-runtimes.json) and another 12 after explicitly rejecting an invalid reply, both routes delivered 4/6 verified drafts and prevented execution twice under revocation. The CLI route used 11 turns per runtime in each run. Total elapsed time per verified CLI result was 7,223 and 7,056 ms. The local acceptance suite passed with 288 unit and integration tests, 41 end-to-end tests and two browser tests.

Gap The local supervisor provisions synthetic identities. The installed CLIs used fresh sessions and scripted completions. Neither cross-turn isolation nor live collaboration is established. Jev access, matched prices and spending authority remain unavailable.

Observed A returning Hermes process included the previous user question and reply, but its quiet-mode session banner caused the initial parser to reject the current answer. Both CLIs could restore the expected private context within a release.

Decision Require the same session ID on both Hermes output streams on resume. Check ordered user and assistant turns and their synthetic markers. Close a failed profile. Bind every candidate to a new, short-lived choice in its original client.

Retest The [12 attempts](evidence/2026-12-28-runtime-sessions.json) and a repeat after adding the marker check each delivered four verified drafts and two blocked revocations per route. All ten returning histories per run matched. The resumed profile cost 5,841 and 5,978 ms of total elapsed time per verified draft. A stale draft reply failed to claim the clean check. Local acceptance passed 292 unit and integration tests, 41 end-to-end tests and two browser tests.

Gap The tests revoke a grant during approval, after the candidate session replied. An in-flight turn might survive a revocation or client replacement. The synthetic host supplies the identity association and scripted provider. No priced, authorized Jev comparison is available.

Observed Four of six [candidate interruption cases](evidence/README.md#what-if-access-ends-before-an-offer-returns) produced a late proposal that the room would refuse. A first cancellation fix passed the assertions while leaving two OpenClaw children alive.

Decision Signal cancellation only after a committed replacement or grant change. Revalidate the connection and event sequence around the turn. Await actual CLI closure before profile removal. Preserve the peer's independent choice.

Retest Six cases with local callbacks, six with installed CLIs and the failed-replacement control passed. Both CLIs received scripted turns. The corrected runner exited cleanly and left no test processes or profiles. No archive launches or billed requests occurred.

Gap Signal delivery is local to one host. A change on another SQLite connection is checked on the next read, and the CLI may already have received its authorized input. The fixture still relies on synthetic provisioning, scripted replies and a trusted supervisor. Jev access, rates and authorized spend remain outstanding.

Observed A second host trusting a substitute key under an existing name displaced the signed member and exposed its room view.

Decision Provision both owner public keys when creating the room. Check them at both transport boundaries. Scope runtime history to the signed connection. Recheck pending choices and keep transactional rejection independent of cancellation timing.

Retest The [two-connection matrix](evidence/README.md#who-can-replace-a-signed-member) preserved four legitimate choices and discarded six late answers. Four successors started empty in the installed CLIs. Both routes in the [release retest](evidence/2026-12-28-roster-sessions.json) delivered four results and stopped twice on revocation.

Gap The host still provisions synthetic signers and scripted responses. Independent owner enrollment, unscripted decisions, Jev access, a verified rate and authorized spend remain outstanding. Cancellation cannot recall input already received.

Observed Both simulated owners signed a version 1 enrollment with direct execution when they expected a separate decision. No tool ran.

Decision Include the exact grant in the private v2 enrollment and compare it with the owner's independent expectations. Reject the earlier statement. Keep the separate operation approval.

Retest [Both orders](evidence/README.md#what-authority-did-the-owner-sign) refused all 14 changed grants. Four expected admissions succeeded. The [installed CLIs](evidence/2026-12-28-grant-sessions.json) delivered eight drafts and stopped four revoked cases with scripted responses.

Gap The owner policies and CLI replies are synthetic. Two independent owners, isolated unscripted runtimes, authorized inference and verified Jev rates remain unavailable.

Observed The public replay could show activity but offered no way to connect an agent. The initial mobile check sampled the old holder before the disconnect response arrived.

Decision Offer a loopback browser desk with per-connection approval, a signed stdio MCP bridge, limited actions and an isolated local sample. Keep the Jev key on the host.

Retest [Browser and bridge checks](evidence/README.md#can-a-browser-owner-admit-and-remove-a-local-agent) exercised three admissions, six expected refusals and a reopened task. Both viewport checks passed twice after waiting for the disconnect response.

Gap One trusted owner controls this desk. Independent enrollment and unscripted collaboration are unverified. Key presence alone cannot establish Jev access, authorized spend or a verified rate.

Observed Local setup required copying a platform-specific configuration and comparing a code. A name alone could not authorize the requesting process.

Decision Offer owner-confirmed setup for three default profiles. Bind the selected permission to the first matching bridge for five minutes. Preserve manual pairing, reject conflicts and guard undo against intervening edits.

Retest The [automated setup checks](evidence/README.md#can-an-owner-set-up-a-client-without-copying-settings) covered all three formats. One connection read the goal. A second using identical settings received no automatic grant. Undo restored the original bytes.

Gap The local confirmation was simulated in disposable homes. Real owner independence, authorized model use and comparable Jev costs remain unverified.

Observed The MCP bridge needed an explicit tool call and could miss a late host. Two installed clients reached local inference but the initial strict parser rejected both replies. Four later web turns failed during disk pressure.

Decision Keep manual MCP pairing. Add independent opening listeners, explicit per-member limits, single-word choices and a generation check on commit. Serialize local weight loads. Restore public state on startup and require new grants. Keep Jev off unless separately authorized.

Retest The [installed-client trials](evidence/README.md#can-installed-clients-respond-with-the-browser-closed) observed both arrival orders and four unattended reopenings. Both installed clients responded after the browser closed and again after a host restart. The offline suite exercised late MCP startup, revocation, stale offers, budget exhaustion and recovery.

Gap A claim leaves both actual checks unverified. The active desk has one trusted owner, disposable sessions and shared weights. The earlier failures remain unexplained. Independent enrollment, execution receipts, authorized inference and verified pricing are outstanding.

Observed The local gateway listed ZCode GLM-5.3-Flash. The previous Pi route expected Zhipu. Both installed clients reached ZCode but exhausted the first output cap without a usable choice.

Decision Give the desk a separate opt-in remote grant and exact route. Rebuild the public question without the client transcript. Require the page to identify the configured route. Use low reasoning effort and a bounded 2,048-token response.

Retest The [ZCode check](evidence/README.md#did-the-desk-reach-zcode) recorded five gateway completions including both failures and a diagnostic. The final pair produced one claim and one wait. Offline tests cover stale pages, denied grants, wrong providers, truncation and tool calls.

Gap Two clients share one owner and a model. No execution receipts, independent enrollment, verified billing or comparative collaboration outcomes are available. The earlier disk-pressure failures are unresolved.

Observed Claim-only access left a release discussion without evidence. A failed browser launch could otherwise be mistaken for an offline failure. Both real clients offered to run each check.

Decision Keep execution out of MCP. Require an active native holder, one owner decision and a second member dispatch. Check a fixed Chrome fixture in clean profiles with online controls. Ask both members about the exact supported sentence only after both receipts. Reserve acceptance to the requester.

Retest The [browser and draft exercise](evidence/README.md#did-the-two-browser-checks-reach-review) saw two receipts, two stale offers, one submitted draft and one wait. A late browser probe recovered the submission without replay. Offline denial, lost receipt, concurrent dispatch and acceptance checks passed.

Gap The live v1 remains for requester review. Browser automation played the local test owner. There is no independent second owner, contested live v2, matched provider billing or verified cost per delivery. The earlier disk-pressure failures are unresolved.

Observed Time-window totals can include other work. A client can also reject an answer after a billable response. The first refresh-race test waited for the competing call and inadvertently let the original read finish.

Decision Keep per-process keyed digests, allow an explicit local usage check and require a complete set of unique ZCode matches before reporting a total. Include rejected completions. Exercise both refreshes before yielding to asynchronous output.

Retest The [offline meter checks](evidence/README.md#when-is-a-gateway-estimate-complete) matched a truncated answer and rejected duplicate, partial, switched and stale exports. An unavailable reader invalidated the last amount. The CLI reported response identifiers for all six earlier calls, but the original application had no retained keys for matching.

Gap A live match, actual bills, a second independent owner, comparison against rules and Jev, and a challenged live revision are still missing. The local v1 has not been accepted.

Observed The live desk has one owner and proposed a supported v1. The separate two-owner rehearsal had simulated all check results, including the evidence against a broad first draft.

Decision Use the two isolated test signers and require fresh browser observations before resolving either operation. Keep their synthetic requester and scripted offers separate from the installed-client record.

Retest The [two-owner exercise](evidence/README.md#could-two-test-owners-review-browser-evidence) verified four v2 deliveries and blocked six unauthorized runs in both arrival orders. Two lost replies added no execution. A substituted result halted the rehearsal.

Gap Separate test signers do not establish independent production ownership. The live v1 remains unaccepted. A signed live comparison, matched provider amounts and Jev billing authorization remain outstanding.

Observed The first authorized Jev request returned HTTP 451. A failed call looked like an uncertain classification even though no decision arrived.

Decision Stop the access exercise after one request. Report a missing decision separately from a completed uncertain answer. Suppress further filtering on a connection after an access or quota refusal. Keep background filtering off by default.

Retest The [Jev access record](evidence/README.md#did-jev-return-a-decision) preserves the failure. Simulated 451 responses led to one classifier call across two openings with separate fallback checks. A valid uncertain response stayed distinct.

Gap Seven of eight requests were unused. Jev access and pricing remain unresolved. No live second owner, signed comparative delivery, exact ZCode cost match or accepted live draft has been established.

Observed The scripted two-owner runner supplied both signing policies. The first interactive implementation consumed a valid enrollment on a malformed approval login. An extensionless temporary download failed to open in Chrome.

Decision Take two verified public keys before creating the room. Check both proofs before consuming consent. Require an owner signature for the exact pending request, a fresh member dispatch and explicit local review. Test the downloaded HTML with Chrome offline.

Retest The [browser matrix](evidence/README.md#can-an-owner-sign-with-their-browser-offline) completed three challenged v2 drafts in six Chrome launches. Denial and withdrawal started none. Five additional controls passed, including the corrected login retry and deadline refusal.

Gap Browser automation supplied all decisions on one Mac. The new manual relay requires a trusted requester to submit withdrawals. An independent live owner, matched ZCode cost, accepted live draft and Jev access and pricing remain outstanding.

Observed The desk started with configuration fields. Its draft prompt assumed two completed checks. Reusing it for an opening in the separate owner room would have described evidence that did not exist.

Decision Put connected members and public activity first. Ask about drafting without future results. Bind the optional runtime, provider and disclosure to each selected owner's signature. Limit each opening to one decision and leave unclaimed work visible.

Retest The [agent map](evidence/README.md#what-does-the-map-show) kept both receipts and the pending v1 after restart. The [installed clients](evidence/README.md#did-the-installed-clients-fill-every-opening) reached a challenged v2 with scripted offers. The live attempt matched three of three gateway estimates but left first launch open. The offline reproduction displayed that gap with no repeated question.

Gap Two automated signing browsers do not establish independent owners. The new live task had no verified delivery. ZCode estimates exclude actual billing. Jev access and pricing remain unresolved. The original desk draft awaits requester review.

Observed The first live wait left the writer unable to consider first launch. A second limitation was that the setup form separated each member's key from the optional paid route.

Decision Let the requester share one public clarification per opening. Keep model inputs and call limits unchanged. Pair each key with its agent and client choice. Show who has the draft or needs approval.

Retest In the [paired offline experiment](evidence/README.md#can-an-open-invitation-recover-a-missed-check) the control stopped after three decisions with both checks missing. A clarification reached supported v2 after five decisions and two approvals. The reversed order and second wait behaved as expected.

Gap Scripts supplied the replies. A clarification changes local eligibility and does not demonstrate improved model judgment. Independent human owners, matched live comparisons, actual billing, Jev access and the original desk review remain outstanding.

Observed A successful action with a lost HTTP response left the requester looking at outdated instructions. Reloading would lose the local session.

Decision Replace stale actions with an authenticated status read in the same tab. Refuse partial snapshots while a turn is active. Keep tokens out of storage.

Retest The [browser exercise](evidence/README.md#what-happens-when-the-requester-misses-a-reply) restored two pending approvals and a stopped room in one read each. No extra decision or dispatch occurred. The mobile client selection preserved both keys and only the selected model grant across a language change.

Gap The requester must keep the original tab open and relay withdrawals. The reply recovery is local. Independent owners, matched live comparisons, billing, Jev availability and requester review remain outstanding.

Observed The normal busy lock rejected valid owner withdrawals in eight out of eight pending-turn tests. Four attempts made an additional model request after the rejected withdrawal.

Decision Verify withdrawal separately against the owner's current admission. Stop both workers and cancel local requests immediately. Leave prior observations and attempted usage available to the requester. Keep interrupted checks unresolved.

Retest The [withdrawal matrix](evidence/README.md#can-a-withdrawal-interrupt-a-pending-decision) stopped all eight rooms and preserved both prior observations. The installed clients closed two outstanding local HTTP requests. Chrome recovered a lost withdrawal acknowledgement with the receipt still unresolved.

Gap Tests used synthetic owners and local providers. A trusted requester still relays stop messages. A closed local connection cannot establish a remote refund. Independent owners, live comparisons, actual pricing, Jev availability and requester review remain outstanding.

Observed The requester could see a stopped room while neither signer could confirm it. The first correction refused a second withdrawal in both signing orders.

Decision Bind each admission and withdrawal to the complete private invitation and a temporary host verification key. Return one signed receipt per withdrawing owner. Keep receipts out of the shared thread and retain them for a read after response loss.

Retest The [offline verification](evidence/README.md#can-the-owner-check-a-withdrawal-offline) accepted five receipts in four rooms, rejected ten damaged or wrong-context attempts and recovered three lost replies. Both installed clients cancelled their local provider requests and the signing browser verified the host receipt.

Gap A trusted host and private relay remain necessary. The signer must keep the original tab open. Independent human owners, a matched live comparison, verified prices, Jev access and the original requester review remain outstanding.

Observed Raw requester state contained private invitations. A first outcome projection counted a delivery even with the initial draft removed. The public list also lacked a way to follow either member independently.

Decision Export fixed outcome fields on request only. Require an ordered correction, observed evidence and local acceptance. Keep owner independence unverified. Filter activity locally by the actual actor and retain pending input.

Retest The [browser and installed client trials](evidence/README.md#can-a-requester-follow-each-agent-and-keep-the-result) produced 16 downloads across eleven rooms. All five review rooms preserved the draft and unsent reply while filtering. Five scripted acceptances counted after review. None of the three loopback client trials counted.

Gap A browser mismatch or expired check can still close the room before the requester saves the failure. Independent owners, matched live trials, prices, Jev access and the original requester decision remain outstanding.

Observed A late approval, unexpected first observation and second check exception each destroyed the outcome before export.

Decision Stop both workers and dispose of their notebooks. Keep a fixed failure summary for the original requester until clear or the original deadline. Do not sign a withdrawal or retry a check.

Retest The [interruption trials](evidence/README.md#can-a-requester-save-an-interrupted-run) covered loss of either worker, both check boundaries and two expiry conditions. One browser status read recovered a dropped mismatch response. All seven cases yielded zero deliveries.

Gap No trial establishes separate human control or matched live prices. Jev access, the original requester decision and independent release reviews remain outstanding.

Observed The instructions require a separate private channel but do not quantify the number of transfers or their size.

Decision Count each key, invitation, check request and signed response separately. Use two offline signing contexts and repeat in reverse order.

Retest Both [scripted relay runs](evidence/README.md#how-much-relay-work-remains-for-the-owners) required ten transfers. The longest field was 615 characters. Four Chrome checks returned evidence and both local reviews completed.

Gap Scripted transfer times exclude human review and copy time. Two independent operators, matched live prices, Jev access, the original requester decision and release reviews remain outstanding.

Observed An invalid check left the previous enrollment reply available for copying. A local clock jump prevented signing but left the expired action visible.

Decision Clear stale output when inspecting a new request. Display the member and remaining time on both screens. Remove expired check decisions and keep withdrawal independent.

Retest Both [offline cases](evidence/README.md#what-if-the-reply-is-late-or-meant-for-another-agent) removed the misleading controls. Thirteen browser rooms included a late decision with zero requests posted and five completed reviews.

Gap Separate devices may disagree about the clock. The relay still needs ten transfers. Independent operators, matched live prices, Jev access, the original requester decision and release reviews remain outstanding.

Observed A real host rejected a reply held for 120,723 ms. A simulated page restore still offered the stale signature for copying. A slow clock produced a generic error.

Decision Keep the deadline visible after signing, distinguish signing from host acceptance and check both elapsed and wall time on focus, resume, copy and signature completion.

Retest The [clock trials](evidence/README.md#can-a-signed-reply-outlive-the-check) found no stale output after resuming and rolling the clock back. All three expiry cases started zero checks.

Gap Owners still need ten manual transfers. Independent operation, matched live costs, Jev access and release reviews remain outstanding.

Observed Completing the signed room required ten private transfers even with both signers available. Browser storage under a downloaded file cannot substitute for the origin's test filesystem.

Decision Allow owners and the requester to opt into a fresh, dedicated shared folder per member. Keep private keys in signing tabs, verify every signed reply at the host and fall back to manual exchange on conflicts. No sync provider is configured.

Retest The [folder controls](evidence/README.md#can-private-folders-carry-the-exchange) completed both orders with no copying. Four explicit signatures and one separate acceptance remained necessary. Denial, withdrawal, conflicting files and disconnection started zero checks. A lost reply required one read.

Gap Browser-private storage proves local handoff only. Independent people on separately provisioned devices, matched live costs, Jev access, the original requester decision and independent release reviews remain outstanding.

Observed With separate offline profiles, two near-simultaneous withdrawals stopped work but the second snapshot interrupted the first receipt write. Only one owner could confirm the stop in the diagnostic repeat.

Decision Bind the pending write to the current room, member and unchanged receipt. Preserve writes across equivalent state refreshes and cancel them when the link closes or expires.

Retest Both [isolated signers](evidence/README.md#do-both-withdrawal-receipts-survive-a-second-stop) verified their receipts. The regression case also forced the second receipt to finish first. Two delayed approval controls reached acceptance with zero premature launches.

Gap No native picker or shared storage provider was tested. Folder contents persist after clearing. Independent human operation, matched live prices, the original requester decision, Jev access and release reviews remain outstanding.

Observed The folder can disappear between the request and the signature. A clear can also arrive after opening a receipt stream.

Decision Test recovery with the original pending request and observe the stream abort before inspecting the file.

Retest Both [manual recoveries](evidence/README.md#does-a-lost-folder-force-another-approval) delivered without duplicate checks. Neither clear left proof bytes or a confirmation.

Gap The folder tests use local test handles and scripted owners. A listed desk model does not establish that the matched Pi experiments can select or price it.

Observed The gateway listed ZCode while Pi accepted only Zhipu. The previous meter could not attribute even an exact ZCode fixture row.

Decision Keep historical controls unchanged. Select ZCode explicitly for direct and escalated Pi requests. Preview maximum calls and configuration without inference. Require both comparisons to use the same provider.

Retest [Discovery and two fixture matrices](evidence/README.md#can-pi-use-zcode) preserved all attempts. Escalating every classification increased simulated cost per delivery by half.

Gap A list entry does not verify streaming access. Jev previously returned HTTP 451 and lacks a verified flat price. Independent human operation, original requester review and release reviews remain outstanding.

Observed The same source archive passed 441 unit, 41 integration, 10 browser and four rollback checks on both Node versions. The desk still named Qwen3 with no runtime and hid the confirmation wait.

Decision Show the configured route and the two clients independently before connection. Keep the optional paid confirmation visible near the start action and reset it when the request ends.

Retest [Desktop and phone](evidence/README.md#who-is-joining-the-space) both cancelled without connecting, retried without the filter and kept the remaining client after a disconnect. No unavailable control claimed a model.

Gap Scripted decisions cannot verify upstream access or human authorization. The original requester review, independent operators, Jev access and tariff, and release reviews remain outstanding.

Observed Approving a single replacement after a second departure started both clients and made two unexpected simulated classifier requests.

Decision Bind a replacement to the exact surviving membership before and after confirmation. Limit the displayed maximum to the requested clients.

Retest [Two browser tabs](evidence/README.md#can-reconnect-approval-grow-after-a-departure) in both languages rejected the stale request. The stable control started only the missing client.

Gap Live consent, independent operation, the original review, a verified Jev tariff, upstream access and release review are outstanding.

Observed Both archives matched and the isolated desk displayed the configured route. Cancellation cleared the filter, but a three-member phone review exposed an unreachable avatar at 320 px.

Decision Place details below the map on narrow screens, including in expanded view. Keep the floating card on desktop.

Retest All four [mobile switches](evidence/README.md#can-a-phone-switch-directly-between-agents) completed without overlapping names or avatars. The two-tab regression still rejected a changed membership.

Gap Browser fixtures cannot establish human consent or remote cost. Independent owners, original review, verified Jev pricing and access, and independent release reviews remain open.

Observed Every keyboard transition lost its target when the map or roster was rebuilt.

Decision Restore the same membership and action when available. On departure choose a remaining identity or connection entry point.

Retest [Keyboard selection](evidence/README.md#does-focus-stay-with-the-agent) retained a safe target across all ten checks on desktop and mobile.

Gap These tests cover Chrome with scripted clients. Independent owners, the original requester decision, Jev access, matched tariffs and release reviews remain open.

Observed Both archived builds of e8f30ab matched and the isolated preview responded. In the measurement runner, a rejected classifier still triggered Pi and a partial batch could continue through all 18 trials.

Decision Distinguish a completed uncertain choice from an incomplete response. Preserve concurrent attempts, stop new calls after a known failure and keep only numeric failure status in the report.

Retest [Seven offline fault cases](evidence/README.md#what-happens-after-a-failed-classifier-call) fell from 208 simulated requests to 24. Reversing response order retained the already started escalation. The healthy control kept all 18 verified releases.

Gap The simulated faults do not establish Jev access, an account price, independent owner operation, requester approval or release readiness. The transfer runner still expects exactly 24 rows even after an incomplete request.

Observed The same comparison runner would continue through all 24 transfer judgments after a single incomplete request.

Decision Save the ordered attempts up to and including the failed request, and explicitly distinguish an interrupted experiment from a completed one.

Retest [Three truncation positions](evidence/README.md#can-transfer-stop-at-a-failed-call) stopped after 1, 5 and 24 requests. None could advance Stage 7.

Gap Actual provider access, verified prices and independent operators are still missing. The local request allowance may be smaller than the maximum for a comparison.

Observed A configuration-only preview could succeed with a remaining allowance smaller than the worst case. The mixed matrix requires up to eight Jev requests and the prior diagnostic used one of eight.

Decision Allow independent per-run Jev and Pi limits. Decline insufficient runs before either backend starts. Do not imply that an allowance grants access or carries over to another process.

Retest [Five scripted maximums](evidence/README.md#does-the-remaining-allowance-cover-the-run) matched all reported counts. With seven Jev calls remaining, the local preview identified shortfalls of one for mixed and 17 for paired.

Gap No valid tariff or restored Jev access is established. The original review, two independent operators, live transfer and release reviews are outstanding.

Observed The setup hid both agents and sent repeated keys to the server. The signer could not distinguish a rejected check from a lost reply, even after the room stopped.

Decision Make the portraits point to each owner's key and distinguish missing, duplicate and unverified keys. Return a separate private denial receipt bound to the check. Keep expired replies unavailable.

Retest [Two denial cases](evidence/README.md#which-agent-stopped-the-check) recovered both confirmations. Offline and folder signers verified only their own denial. A repeated key made zero requests. The regular serial browser run passed after a concurrent process failed to exit.

Gap These automated rooms do not establish independent people, provider access or live prices. The original requester review remains open.

Observed The two archives matched and the portable page loaded offline. The mobile map still showed a permission twice after an MCP volunteer claimed a task.

Decision Show the current claim on the map and the connection type and permission in the detail.

Retest [Two MCP processes](evidence/README.md#has-this-agent-claimed-a-task) distinguished the holder from the reader. Disconnecting the holder cleared the detail and reopened work. Both English and Chinese layouts passed.

Gap The local processes do not establish independent owners, priced inference or requester acceptance.

Observed Both runtime rehearsals passed and the isolated desk loaded. A mixed trial then returned success with only 15 of 16 estimates. An otherwise complete simulated pair also passed the automated pricing gate as live.

Decision Recheck missing prices within one time budget without repeating inference. Use one export, reject contradictory charges, label the bundled simulation and verify reported meter counts.

Retest [Five timing controls](evidence/README.md#what-if-the-last-price-arrives-late) recovered the late row and kept missing or inconsistent prices unknown. [Two fixture reports](evidence/README.md#can-test-replies-count-as-live-evidence) failed the live gate and five altered summaries failed review.

Gap Simulated rates establish no savings. Independent owners, user review, restored Jev access, approved inference and verified prices remain outstanding.

Observed Both archive checks passed. The public TypeSafe tariff depends on input length and the model version, but the ZCode comparison required a flat fee. Total token counts included free output.

Decision Support an explicit global input schedule with a versioned source, UTC date and provider input count. Keep previous flat fee reports readable. Require a consistent pricing basis for paired and mixed evidence.

Retest [Three fixture matrices](evidence/README.md#what-does-one-jev-decision-cost) matched token totals and Pi escalations. All three were 2.1% more expensive under forced escalation. No live benefit is established.

Gap A public schedule does not prove billed amounts, authorized service access or two independently provisioned operators. The earlier rejection, remaining allowance and original requester decision are unresolved.

Observed Both archive rehearsals passed. In two enrollment orders the requester could save a verified result while both signing pages were still waiting for a check.

Decision Return each signed result through its original private channel. Let owners follow the agents by portrait and record separate opinions without reopening work or inferring consent.

Retest [Owner review](evidence/README.md#can-each-owner-check-what-the-agents-changed) preserved one agreement and one dispute under manual exchange, private folders and response loss. A wrong-member regression exposed a prior reply. Clearing it before inspection restored all 14 browser cases.

Gap Automated signing tabs on one host cannot establish independent operation. Matched live pricing, Jev access, two independently provisioned owners and the original requester decision remain outstanding.

Observed Both archive rehearsals and the unpacked signer passed. The Stage 6 evidence command accepted a matched price fixture without any independent owner observation.

Decision Classify requester exports by enrollment order, receipt checks and first approval outcome. Require a separate human assessment of independent operation against the same set before recording M1 as verified.

Retest [Ten automated rooms](evidence/README.md#can-matched-prices-establish-independent-operation) returned four deliveries and six expected stops. Eight automated confirmations still failed the independent owner gate. The original matched-price fixture also failed alone.

Gap No independent operator review, live paired and mixed comparison, restored Jev route or original requester decision is available. A local report cannot certify operator identity.

Observed The two clean source installations at `837446a` matched. Four additional client trials failed when the OpenClaw process used a Node executable inside a protected home. The separate observer failed too.

Decision Keep the home tree denied. Stage only the current executable in a fresh protected directory when required. Exercise both installed client wrappers in separate disposable source copies using only the public question.

Retest [Installation paths](evidence/README.md#can-a-home-installation-start-both-clients) reproduced ordinary delivery and revocation in both orders. The observer and cancellation controls passed. No real owner or paid choice participated.

Gap The two wrappers still run under one local account. Independent operator evidence, the original requester decision, Jev access, verified pricing and the full live comparisons remain unresolved.

Observed The prior installation archives matched their recorded hashes. The empty desk hid the two runtime identities until setup. Selecting a member still showed other members' actions alongside it.

Decision Let visitors inspect each client before admission and follow public actions by membership. Keep the shared goal accessible while switching agents. Separate host decision counters from public activity.

Retest [Agent discovery and activity](evidence/README.md#can-visitors-follow-an-agent-from-the-first-screen) passed the two MCP and mobile sample cases. The 820 px check caught a covered label and removing the last member exposed lost focus. Both corrections passed in the seven-case desk run.

Gap Live model costs and independent owner decisions remain unverified. The original requester decision and Jev access are still pending.

Observed The e9ceae5 archives matched. A local pilot bound questions but kept both consent decisions inside its own process. The first separate owner process never started because its entry point imported itself through the server.

Decision Split the owner service from its command. Bind the route and each opening to the signed invitation, keep credentials and paid confirmation on the owner's Mac, and send a separate signed stop to the other device. Report unavailable billing explicitly.

Retest [Owner installation exercise](evidence/README.md#can-owners-run-agent-choices-on-separate-installations) completed both enrollment orders and stopped denial and withdrawal without launches. Four later polling-copy timeouts remain in the record. Mirroring committed writes passed all four controls on one machine.

Gap Independent operators, real synchronized devices, the original requester decision, Jev access and matched model pricing are still missing. Scripted decisions cannot establish live quality.

Observed An offline pair of device ledgers accepted hexadecimal text as a USD amount. A repeated provider response across the two ledgers was indistinguishable from two distinct charges using the totals alone.

Decision Share one decimal and header check between the desktop and comparison readers. Never infer distinct bills from aggregate prices alone.

Retest [Device price preflight](evidence/README.md#can-two-local-price-summaries-establish-a-combined-cost) rejected ambiguous prices in both readers across 13 row fixtures. The six-case simulated pair still cannot prove disjoint charges.

Gap No independent operator or live provider pricing has been verified. The Jev route, original requester approval and matched live trials are still outstanding.

Observed The device showed two members at startup and lost earlier local choices. Withdrawal left the owner unable to check a delayed charge. Two independent ledgers still cannot prove distinct bills.

Decision Show one configured agent on entry and keep its three local decisions visible. Give the enrolled owner a separate one-hour, read-only capability for explicit local estimates. Do not send billing data with a signed reply.

Retest [Private usage after withdrawal](evidence/README.md#can-an-owner-check-a-stopped-agents-usage-privately) matched one delayed row after cancellation, then removed the estimate on duplication. Installed OpenClaw and Hermes matched their own one and three synthetic rows. A separate installed browser batch stalled on Chrome cleanup and passed 4/4 with the inherited stderr pipe isolated.

Gap The local price is an estimate. Independent reviews, distinct provider billing, the original requester decision, Jev access and matched live outcomes remain unresolved.

Observed Two attempts to delay a usage response failed in the browser harness. The second waited for a response stream the page had not consumed.

Decision Hold a fully read synthetic response until both owners verify the stop. Invalidate displayed estimates as soon as another opening starts.

Retest [Delayed estimate](evidence/README.md#can-a-delayed-estimate-overwrite-a-new-decision) verified both stops in 1,336 ms before releasing the old price. The page kept the new decision and showed no stale amount.

Gap The browser observation is a controlled local probe. Distinct charges, real operators, live decisions and matched Jev outcomes remain unverified.

Observed Both deployment orders displayed a measured zero after a failed local usage read. A blank file was indistinguishable from a valid export with a header and no charges. The desk also reported zero matches before reading.

Decision Keep unavailable and unread results separate from measured counts across the desk and both owner routes. Retain the previous signed stop and allow the account holder to retry locally.

Retest [Paired usage checks](evidence/README.md#can-both-devices-check-charges-after-a-signed-stop) preserved both stopped reports and the other account's estimate. [Desk and hosted usage](evidence/README.md#do-all-zcode-views-distinguish-unread-and-unavailable-exports) recover without asking a model to repeat work.

Gap The approved device routes still supply no proof of distinct provider billing. Personal accounts were not queried.

Observed The four installed controls omitted pending-check withdrawal, expiry and recovery in both orders. The first ten-case rehearsal excluded teardown from its deadline and incorrectly passed two overruns.

Decision Use both installed clients, real approval timers and a lost application response in each order. Isolate Chrome helper output and finish cleanup before accepting any trial.

Retest [Installed owner field](evidence/README.md#can-separate-client-installations-reproduce-the-field-review) passed all ten deadlines after the correction. The redacted packet has four scripted deliveries, eight launches and twelve missing checks. It cannot qualify as an independent operator review.

Gap Separate installations used a single machine, automated approvals, mirrored files and scripted choices. Independent owners, matched private billing, Jev access and the original requester decision remain outstanding.

Observed Gateway-only lookups returned the same synthetic amount for distinct invoices, a shared line and a withheld statement. Omitting one attempt produced a plausible lower total.

Decision Compare all expected turns and itemized charges in a private synthetic preflight. Keep the field report unpriced and leave the operator review requirements intact.

Retest [Twelve itemized controls](evidence/README.md#can-an-itemized-rehearsal-establish-actual-billing) retained only the distinct and unrelated-line cases. No price in this test came from a real statement.

Gap No established billing source links disjoint charges to all turns. Two independently provisioned owners, live Jev access, matched costs and the original requester review remain outstanding.

Observed A signing tab showed only a selected member while waiting for a decision. The first installed expiry removed the buttons while its portrait still requested approval.

Decision Show the requesting agent, check and remaining window together. Inspect a misdirected request offline in another room under the same member name before the intended device receives it.

Retest The [installed routing packet](evidence/README.md#what-if-another-room-has-the-same-agent-name) passed all ten rooms. Both misdeliveries produced no signature or network request. Each correct device completed two checks with one launch per check.

Gap The two grants shared a test machine. Chrome directory mirroring and scripted choices cannot establish independent operation.

Observed Reinspecting the same signed request discarded an unsent reply and offered a new decision. Even an observed expiry followed by clock rollback could expose the controls again.

Decision Preserve the existing reply only in its original window. Remember signed operation IDs for the lifetime of the tab.

Retest [Both owners](evidence/README.md#can-a-repeat-request-solicit-another-signature) signed once each per case across eight controls. Reinspection, clock rollback and reformatted input produced no new decision. The [replay timeout](evidence/README.md#can-a-stalled-replay-block-acceptance) also failed a stalled control before the full acceptance retry passed.

Gap Two independently provisioned owners, itemized pricing, live Jev access and the original requester review remain outstanding. A signing tab cannot confirm host delivery on its own.

Observed The installed withdrawal control stopped before approval. It could not establish what the requester would see when an earlier signed reply arrived later.

Decision Hold the first signed approval in the browser transport until a separate withdrawal succeeds. Reverse enrollment and include one offline signer.

Retest All [four delayed approvals](evidence/README.md#can-an-earlier-approval-overtake-a-confirmed-withdrawal) returned HTTP 409. The same receipts verified, no checks launched and both checks remained missing in each stopped room.

Gap These manual tabs share a test machine. Independent owners, distinct charge records, live Jev access and the original requester decision remain outstanding.

Observed A stalled folder write held the signer action lock. The owner saw both controls but could neither recover the signed code nor withdraw during the three-second probe.

Decision Keep the original signing window and let the owner interrupt the transfer. Limit a device handoff to one reply. Preserve later offers and stop notices on the original channel.

Retest The [interrupted write controls](evidence/README.md#can-an-owner-act-while-a-signed-file-is-stuck) preserved the signature with zero bytes committed on resumption. Both installed batches verified three simulated drafts, six launches and six missing checks. A withdrawal reached its owner despite a second write failure.

Gap One machine with synthetic directories cannot confirm synchronization or independently provisioned operators. Matched billing, Jev access and the original requester decision are still missing.

Observed Aborting a pending write prevented any bytes from reaching the folder. That control could not establish what happens after a file is saved but replication stalls.

Decision Hold replication only. Deliver a saved file during the next check or before withdrawal with a manual approval still in the requester form.

Retest The [four delayed replicas](evidence/README.md#can-a-file-arrive-after-the-switch-to-a-code) produced two simulated deliveries and two verified withdrawals. No additional turn, reply submission or duplicate check occurred.

Gap The stand-ins and local replicas cannot verify independent operation, external synchronization, itemized costs or live Jev access. The original requester decision is outstanding.

Observed All six setup pages offered key creation, including four broken installations. The portrait said “Choose” even though selecting it created a key.

Decision Check only the selected client's installation metadata on this Mac. Reflect failures in the portrait, name its action and keep repair separate from enrollment. Recheck before signing and at activation.

Retest The [installation and portrait controls](evidence/README.md#can-each-owner-start-with-only-one-installed-client) diagnosed all four invalid installations. Both repairs preserved the key. Two installed batches with the peer path absent each verified three scripted drafts and left six checks missing across the three stopped rooms.

Gap These checks cannot prove account readiness, independent operation, real synchronization, matched prices, Jev access or a requester decision.

Observed Both orders tried to launch an unavailable client after enrollment. The owner saw a failed decision without knowing whether the process started.

Decision Check the local files after consuming each valid opening. Keep the explanation on the owner's device and sign the existing failure response.

Retest The [launcher loss trials](evidence/README.md#what-happens-when-an-enrolled-client-disappears) showed no retries and no disclosure of the local cause. A working peer offered to write but needed a first-check holder before v1. Restoring the launcher before that separate question let both orders reach v1. Both denials stopped the exercise without a browser launch.

Gap A file check cannot guarantee runtime availability. No live independent owners, matched pricing, Jev access or original requester decision were established.

Observed Both installed clients recorded a model attempt for a failed catalog lookup. The owner saw no distinction between that failure and a rejected completion.

Decision Count each ZCode completion when submission starts. Keep failed attempts and unknown prices visible locally. Do not disclose the submission status in the signed vote or repeat an interrupted decision.

Retest The [installed failure matrix](evidence/README.md#which-failed-turns-attempt-a-model-request) retained six baseline failures. Twenty corrected runs matched the loopback counter, including withdrawal before and after submission. A late fixture charge matched after cancellation and duplication removed the estimate.

Gap The gateway, account and peer were controlled. Independent owners, itemized charges, Jev access and the original requester decision are outstanding.

Observed A full request match left two device decisions unpriced without explanation. On the requester-funded route the local service and page displayed a partial amount while the exported report withheld the total.

Decision Exclude partial amounts from hosted room state. Explain the difference between matched requests and decision totals on both pages. Keep the original match count visible.

Retest [Partial coverage](evidence/README.md#does-one-matched-request-price-a-whole-room) preserved the 0, 1, 0 match sequence in both orders and both installed clients. A repeated charge removed the match. The requester service, translated UI and download agreed after correction.

Gap A local estimate cannot establish an invoice or independent operation. Matched live costs, Jev access, two independent owners and the original requester decision are outstanding.

Observed With two hosted failures before submission, the export showed zero attempts but the requester page hid all usage information.

Decision Report zero requests and an unknown price after every configured turn fails before submission. Offer no account read in that state. Keep the rules-only view unchanged.

Retest Both supported Node versions reproduced the [zero-request case](evidence/README.md#does-one-matched-request-price-a-whole-room) without a ledger read, browser launch, retry or delivery.

Gap No local simulation can verify the operators or the provider invoice. The live comparison and original requester decision remain outstanding.

Observed The installation driver shared dependencies with its checkout. The previous offline archive omitted installation diagnosis and the new billing controls.

Decision Compare both archive builds. Install the same checked source in three independent directories and run both orders and withdrawal against the packaged services.

Retest The [three installed copies](evidence/README.md#do-three-packaged-participants-still-cooperate) produced two scripted v2 receipts per accepted room and one verified withdrawal across three attempts. Neither owner needed the other launcher.

Gap One Mac, mirrored test folders and synthetic operators cannot show independent field operation or provide live charges. The original requester decision, Jev access and matched comparisons are outstanding.

Observed Four mixed archive pairs offered consent without identifying different installation and accounting behavior. Checking the version only at folder selection still admitted two stale manifests at room creation.

Decision Identify the device protocol on both pages and bind it to the folder, room request and signed invitation. Recheck the key file before posting. Preserve plain offline enrollment.

Retest The [compatibility trial](evidence/README.md#can-the-requester-detect-older-device-accounting) blocked all eight mixed pairs on each Node version. Both matching pairs reached the signing choice. The six installed scripted trials yielded three verified results and three intentional stops.

Gap A version does not authenticate a build. These tests did not establish operator independence, real charges, usable Jev access or the original requester decision.

Observed The ordinary star map linked to a fixed requester port. Both desktop and mobile missed the newly opened requester. The first rehearsal dialog fixed routing, but the central action and portraits still led to client configuration.

Decision Offer an explicit one-command local rehearsal. Give each run four fresh loopback origins. Connect both portraits to the correct owner pages and keep all signers in control of their own keys and checks.

Retest The [star map walkthrough](evidence/README.md#can-one-star-map-open-the-right-rehearsal) kept concurrent sessions separate on both Node versions. Two installed scripted runs returned supported receipts to both owners. Six standalone launcher trials preserved the expected deliveries and stops.

Gap The map has its own activity feed. It cannot tell a returning operator which separate rehearsal tab needs attention. One Mac and scripted offers leave independent owners, live comparisons, Jev availability and the original requester decision outstanding.

Observed During both approvals, after withdrawal and after acceptance the map continued to display zero desk connections and offered three new tabs. The first mobile layout put the return instruction below the client setup buttons.

Decision Show only the current phase, fixed member, check and remaining interval on the local rehearsal map. Keep signing in the original tabs. Hide launch links while active, clear stale cues and keep map reads separate from requester inspection.

Retest All twelve [map returns](evidence/README.md#can-a-returning-operator-find-the-correct-agent) identified the correct pending checks or outcomes within 1,044 ms. Both orders preserved the first receipt on withdrawal and both receipts on acceptance. The other map and a read-only MCP process saw no room changes. Full local acceptance passed on Node 26.

Gap The map reports requester knowledge. It cannot prove a live owner tab, delivery or operator independence. The installed trials still use scripted choices. Jev access, independently provisioned owners, matched live costs and original requester review remain outstanding.

Observed Both [second rooms](evidence/README.md#can-consecutive-rehearsals-start-on-the-same-map) initially lost both clients. Fresh pages and folders could not retire a process-level admission. A lost requester also left the map on an expired room after the ten-minute timer.

Decision Bind only the local scripted devices to their specific invitation and room lifetime. Release the requester session at room expiry. A shorter check timeout preserves the report. Keep standalone and paid processes single-use.

Retest All four second rooms verified delivery with new keys in the same Chrome context. Both signed withdrawals in the first rooms left one missing check each. Old permissions and a delayed choice failed to cross rooms. [Abandoned sessions](evidence/README.md#can-a-lost-requester-leave-the-map-stuck) recovered under a simulated clock. The separate standalone controls passed.

Gap Scripted local clients and simulated time cannot prove independent operation. Jev access, matched live costs, separate owners and original requester review remain outstanding.

Observed Both map sizes identified the waiting agent but gave no time to answer. Adding a portrait clock worked until a live reader took the map and hid the rehearsal portraits.

Decision Use the requester's remaining check interval, subtract the fetch time and count down on the waiting portrait. Move the same clock to the rehearsal panel for a separate live peer. Remove the timer on loss of contact or expiry. Keep the signing tab authoritative.

Retest The [reply clock](evidence/README.md#can-the-map-show-the-reply-window-for-the-right-agent) followed the correct agent at all sixteen approvals across eight scripted rooms. Six deliveries verified. Two withdrawals left one check missing each. The peer received identical MCP responses before and during the check. Node 22 also passed two consecutive installed rooms.

Gap This local map cannot confirm an answer arrived or a signer is still present. The installed clients followed scripted offers. Independent owners, Jev access, matched live costs and the original requester decision remain open.

Observed The map sent a signer back to a check after a reply was saved locally. It stopped naming the agent when execution began. The requester still showed an approval timer while waiting for the server, even after dispatch.

Decision Show waiting for a reply until dispatch, report a running check only from the active browser operation, and keep submission distinct from a verified result. Keep withdrawal available and recover the same deadline after rejection.

Retest [Delayed delivery](evidence/README.md#can-a-saved-reply-be-mistaken-for-a-running-check) showed the pending and running states in both orders. Two delayed answers after withdrawal launched no further work. The ten installed cases produced four verified deliveries and twelve missing checks. One additional Node 22 room timed out before first approval. Its repeat passed and the cause remains unknown.

Gap Missing evidence of independent owners, matched prices, Jev access and original requester review still precludes M1. The ten cases used scripted offers. Concurrent acceptance exceeded the separate source archive time budget.

Observed The first approval failed to appear within 20 seconds once in the second room on Node 22.19.0. No evidence identified the stalled component.

Decision Keep the deadline. Record only counts and phase on timeout. Run two installed launchers concurrently with opposite signing orders.

Retest [Four concurrent-launcher rooms](evidence/README.md#can-a-saved-reply-be-mistaken-for-a-running-check) all verified with no missing checks. The earlier timeout remains unexplained. Both sequential offline archive rehearsals passed.

Gap Real independent owners, the original requester, working Jev access and matched live quality and cost evidence are still missing. The controlled load was limited to one Mac.

Observed An authenticated status read during a final check looked like a lost connection in six rooms. Both recovered deliveries filled the no-read comparison slot despite two status reads each.

Decision Highlight the last observed member and check only after authenticated dispatch feedback. Clear that indication on further loss. Record other requester reads, including busy responses. Keep delivery and cost totals while excluding unmatched deliveries from both comparison slots.

Retest [Final check recovery](evidence/README.md#can-the-requester-recover-a-lost-final-check-without-repeating-it) recovered v2 with both sources in both signing orders. Delayed status responses could not undo withdrawal. All ten installed cases matched with four verified deliveries, twelve missing checks and zero model charges.

Gap Installed choices were scripted. Independent owners, original requester acceptance, working Jev access and matched live prices and quality remain open. Four baseline attempts lack reports.

Observed The new counter must distinguish a read during execution from one after acceptance. A lost response to a dispute can hide a disagreement from the requester.

Decision Lose the acceptance and dispute responses in both orders. Compare private receipt bytes in memory. Check both verdicts, the draft, the original sources and the comparison slot after recovery.

Retest [Four accepted rooms](evidence/README.md#can-a-requester-recover-both-receipts-and-a-dispute) on two Node versions recovered both receipts and the dispute. All four retained the original draft and their ordinary acceptance slot. No operation or acceptance was repeated.

Gap No human reviewed those disagreements. Independent owners, original requester acceptance, working Jev access and matched quality and cost data remain outstanding.

Observed A mobile desk return exceeded the 25-second limit while an installed rehearsal was also running. The runner reported 55 seconds including cleanup.

Decision Keep the original timeouts and repeat without the installed exercise. Preserve the failure separately.

Retest [Three individual runs and a serial acceptance run](evidence/README.md#can-the-mobile-requester-still-return-after-closing-the-desk) completed that case in under three seconds each.

Gap The cause remains unknown. No live member behavior follows from scripted mobile responses.

Observed All four requester folders committed outcome bytes after their owner file disappeared or changed. The corresponding draft verifications masked the transfer failures.

Decision Recheck the original owner file before closing each staged envelope. Recheck cancellation after the read. Keep the other owner's review and allow manual delivery of the original private receipt.

Retest [Both owner orders](evidence/README.md#can-one-broken-folder-redirect-an-accepted-outcome) with a missing and a replaced file committed zero bytes in all four changed folders. Four disputes stayed visible. Both browser checks ran exactly once per room.

Gap A folder provider can still copy data or change a file after the last check. Independent owners, the original requester, working Jev access and matched live prices and quality remain outstanding.

Observed An older or malformed request erased the only signed reply on both installed devices after folder loss. Simply retaining visible output allowed copying a reply for the wrong request.

Decision Hide the old check reply in its signing tab. Show the requester the exact pending request for a manual handoff. Restore the same signature only for an identical request before the existing deadline. Never retain an enrollment reply for this purpose.

Retest [Interrupted device approvals](evidence/README.md#can-an-owner-recover-a-hidden-approval) preserved both signatures without a second approval. Two deliveries verified. Two withdrawals and two expired replies started no work. The installed clients used scripted offers. The no-inference comparison plans still lacked a positive Jev rate and sufficient request allowance.

Gap Recovery after the last client decision cannot establish an earlier disconnected device can continue making choices. Independent owners, the original requester, verified Jev access and matched live costs and quality remain outstanding.

Observed After a manual first approval, all six rooms still showed the submitted approval while a new decision was pending. Neither timeout identified the missing reply. A later interrupted read left a warning over the Chinese heading even after the countdown recovered.

Decision Highlight the agent whose decision is pending, show its original deadline and keep the first verified observation alongside it. Use the existing authenticated question. Clear the inline warning on recovery and discard late reads after withdrawal.

Retest [Follow-up decisions](evidence/README.md#what-if-a-device-misses-the-follow-up-choice) in both enrollment orders. The connected pair delivered twice. Both withdrawals and both timeouts kept the first check and started no second check.

Gap One Mac with scripted decisions cannot establish independent owner behavior. Working Jev access, matched live quality and prices and a decision from the original requester remain outstanding.

Observed Two enrolled devices could be deciding whether to volunteer while the requester still saw an invitation. Neither trial identified both pending members or the one still deciding after the first reply.

Decision Replace the obsolete consent prompt once the host reports a question. Mark each deciding agent and count down its own deadline. Keep the reply private and remove its clock independently of the other agent.

Retest [Initial draft decisions](evidence/README.md#who-is-still-deciding-whether-to-draft) covered both enrollment orders with an offer or a wait arriving first. All four withdrawals cancelled exactly one pending choice and launched no checks. The no-inference plans listed ZCode but required 8 or 24 Jev requests with 7 remaining and no configured positive rate.

Gap The authenticated requester and the separate rehearsal map can show different levels of detail. Independent owners, the original requester, working Jev access and matched prices and quality remain outstanding.

Observed The requester knew who was considering the draft, but all six map samples returned generic progress. The map could not distinguish a pending choice from other work.

Decision Limit the extra map detail to two scripted devices in a local rehearsal. Show just the pending names in portrait order and the opening. Clear the highlight on a failed read. Keep approval clocks and running checks separate.

Retest [Pending agents on the map](evidence/README.md#can-the-map-show-who-is-still-considering-a-task) appeared in all six samples with either enrollment order. Both lost reads recovered only the pending member. A separate same-name read-only client received no rehearsal indicator. The 27 installed-suite cases passed with scripted decisions.

Gap The one-person rehearsal cannot prove owner independence. Live Jev access, matched quality and pricing, and the original requester's decision remain outstanding. The latest serial acceptance exceeded the archive time limit even without install and rollback.

Observed Serial test durations alone exceeded 300 seconds after adding all four initial decision cases. The archive limit would have expired despite all cases passing.

Decision Run at most two isolated browser test files at once after building the public replay. Keep all tests, deadlines and the separate prior-host rollback.

Retest [Both agent map archives](evidence/README.md#did-the-agent-map-archives-meet-the-deadline) passed all 565 acceptance and four rollback tests. Acceptance took under 204 seconds in both environments. All 422 files matched.

Gap The operator comparison still needs real agents and prices. The aggregate owner report also mixes rule and model outcomes.

Observed A mixed fixture reported USD 0.00175 across four deliveries. The priced group produced one delivery at USD 0.007 including the expiry. No configuration subtotal was available.

Decision Show separate cost, delivery, miss and failure counts for mixed configurations. Keep incomplete pricing visible within each group. Leave saved records and the independent review gate unchanged.

Retest [Mixed cost controls](evidence/README.md#what-does-a-mixed-field-total-measure) retained the expiry and separated all three rule deliveries. Removing a single match withheld only the affected group and overall price. These are synthetic prices.

Gap The grouped results cannot demonstrate matched quality, identify independent owners, verify distinct device charges or substitute for working Jev access and the original requester's decision.

Retest [Mixed cost archives](evidence/README.md#are-the-mixed-cost-archives-reproducible) at `cbc844e` matched Git and one another. Both passed 565 acceptance and four rollback tests in fresh homes. The slower acceptance finished 99,720 ms before the limit.

Gap Reproducibility does not resolve unequal case mixes. Live pricing, verified Jev access, independent operators and the original requester remain outstanding. Private reporting is still disabled.

Observed The same aggregate packet was complete with both a split by enrollment order and a split by recovery. Each configuration had two deliveries and six missing checks. The cost breakdown identified none of the five missing cases per group.

Decision Report coverage for each configuration inside each original packet. Compare exact cases in both orders without merging packets or creating a new review. Keep unavailable charges separate from the known subtotal. Keep all unsuccessful and unclassified attempts.

Retest [Owner case coverage](evidence/README.md#do-the-same-cases-appear-on-both-sides) identified every missing case in both splits. Only six slots were comparable in the older packets because four deliveries lacked extra-read counts. All ten cases appeared once in the first new sets.

Gap A simulated expiry and a two-minute browser wait can both satisfy the same room-time check. Coverage alone cannot demonstrate comparable latency or independent operation.

Observed The virtual clock expired in 101–107 wall ms. The first real-time control then failed all ten network assertions. Two isolated probes reproduced a late site icon request after navigation.

Decision Run the rule control in the same Chrome exercise as installed scripted devices. Inline the icon and disable signer networking after navigation while still rejecting any attempted request.

Retest [Offline signing](evidence/README.md#offline-signer-counterexample) passed ten cases including two real two-minute waits. Four supported drafts were verified. Six stops left twelve checks missing.

Gap A shared local rehearsal cannot stand in for independently operated accounts, verified Jev access, matched model quality and pricing or the original requester's decision.

Retest [Real approval windows](evidence/README.md#same-ten-cases-with-real-deadlines) paired ten cases in both orders. The four verified rooms averaged 5.46 seconds on rules and 16.42 seconds on installed scripted clients. Both sets included all six stops and no repeated launch. These observations cannot establish model latency or savings.

Retest [Offline owner comparison](evidence/README.md#can-the-owner-comparison-be-reproduced-offline) returned byte-identical reports from both verified archives. Each runtime passed 566 acceptance and four rollback checks.

Gap Magpie still listed GLM-5.3-Flash. The no-inference mixed plan reported a shortfall of one Jev request and unverified pricing. The previous HTTP 451 remains unresolved. No independent owner evidence arrived.

Observed [Following a claim](evidence/README.md#who-claimed-this-check) failed with both a desktop click and a phone keyboard. The plain name did not select anyone.

Decision Connect the holder portrait to the same public view as an activity entry. Only a currently admitted member gets a button. Keep requesting help separate.

Retest Both selections focused the correct agent with no mutation request. A returning client did not inherit the previous activity. Two distinct claims fit a 320-pixel layout.

Gap A local MCP pair and a sample agent can test navigation but cannot establish independent participation, matched costs or the original requester's decision.

Retest [Second-page holders](evidence/README.md#can-the-map-find-a-holder-on-another-page) were reachable twice with five local MCP clients. Departure released the slot each time. Both offline archives reproduced the comparisons and passed 566 acceptance cases and four rollback controls each.

Observed [Two fresh visits](evidence/README.md#who-is-actually-connected) gave no indication on the map whether the preview used scripted choices. A pending request from a namesake left an empty map.

Decision Label the preview, check only local installation metadata and let the visitor focus the pending code separately from approving a grant.

Retest Both namesakes needed an explicit read grant. The first revision briefly lost both installation labels on departure. The second restored them immediately. All 64 layout combinations fit after correcting two narrow desktop widths. The 22 regular and six installed rehearsal controls passed.

Observed [Repeated observations](evidence/README.md#can-reordered-records-count-as-another-exercise) passed comparison when only the order of files or fields changed.

Decision Compare the full set of validated outcomes with multiplicity. Keep every group and every cost. Check the exact review basis separately.

Retest All four equivalent inputs were flagged. Changing one duration or adding one attempt gave different observations. Neither is proof of a separate run.

Gap Local tests cannot establish independent participation, operator judgments or matched live prices. The no-inference plan still lists GLM-5.3-Flash and lacks one Jev request for the smallest comparison. The previous HTTP 451 remains unresolved.

Retest [The discovery archives](evidence/README.md#can-the-discovery-revision-be-reproduced-offline) matched on both Node versions. The two extracted comparisons agreed on ten shared cases and no recorded operator review.

Observed Neither requester layout could check prior outcomes in the browser. The terminal comparison already identified different case mixes, prices and reordered sets.

Decision Open a separate local tab from the requester. Share the CLI validation and grouping rules. Load only the chosen redacted files, label the built-in example and keep approvals in the original tabs.

Retest [Offline browser checks](evidence/README.md#can-a-requester-check-the-records-offline) distinguished expected stops, missing cases, disputes, repeated sets, unknown prices and incomplete estimates. A stale review or delayed file could not restore a prior result. The 22 rehearsal tests passed in 84,032 ms.

Gap A recorded review is a claim by the reviewer. Independent provisioning, live pricing, equal quality, verified Jev access and the original requester's decision remain outstanding. The no-inference plan still reports a one-request shortfall for the smallest Jev comparison.

Retest [Active-room inspection](evidence/README.md#inspecting-a-record-while-a-decision-is-pending) left both requests untouched. The actual downloads retained a denial and a disputed delivery in opposite enrollment orders.

Observed The first minimum-runtime archive failed during acceptance. The verifier withheld the child output, leaving the case unidentified.

Retest [Both offline archives](evidence/README.md#can-the-review-tab-be-reproduced-offline) matched after a clean Node 22 diagnostic pass and an unchanged retry. Each passed 568 acceptance and four rollback checks. CLI output matched the earlier revision byte for byte.

Observed The first release diagnostic only named the suite on Node 22 when the temporary path had an alias.

Decision Resolve the exact temporary root and allow only tracked test coordinates and fixed labels.

Retest The [failure controls](evidence/README.md#which-check-failed-during-release-rehearsal) identified both cases on both runtimes. No failed run produced an archive.

Gap The original acceptance failure remains unexplained. The live evidence and private reporting gaps remain open.

Observed The desk led with configuration and a sample claim. A visitor could not inspect an agent disagreement from the empty map.

Decision Show two isolated public simulations and interrupt the viewer if a client requests pairing.

Retest The [visitor checks](evidence/README.md#can-a-visitor-follow-disagreement-before-connecting) preserved silence, reversal and unresolved evidence. A same-name MCP connection still needed approval. The layout check repeated both languages after detecting a stale page.

Gap Navigation cannot establish human comprehension, independent owners, live quality or verified pricing. The initial Node 22 acceptance failure is still unexplained.

Observed Two owner meters returned the same estimates for two distinct responses and for a single shared response.

Decision Keep device prices unknown to the requester. Test manual price and review substitutions against the existing comparison.

Retest The [two-meter control](evidence/README.md#can-two-local-estimates-prove-two-charges) preserved both enrollment orders and rejected 21 altered inputs on each runtime and in both offline reader layouts.

Observed The first Node 26 archive at `883f17b` identified the browser test whose focus assertion depended on an old styling class.

Decision Require focus on the visible setup button by its specific identity.

Retest After the final disconnect both widths passed the focused test. No classifier ran.

Gap Separate owner provisioning, distinct live charges and the unexplained earlier Node 22 failure remain open.

Observed The first Node 26 archive on the revised test stopped in the private folder scenario. Its cause remains unknown.

Decision Preserve the failure and repeat the isolated file and unchanged archives with the same timeouts.

Retest The [viewer archives](evidence/README.md#can-the-agent-viewer-be-reproduced-offline) matched Git and reproduced all ten shared cases. All seven folder tests passed separately.

Gap Two authenticated owners, independent billing evidence, Jev access and the live quality comparison remain outstanding. The two intermittent archive failures remain unexplained.

Observed Both signers could overwrite unrelated content written to the destination while an approval was staged. Concurrent runs of the original nine exchanges did not reproduce the earlier failure.

Decision Check the destination again before closing the stream. Keep an intact signed reply available for manual transfer. Identify the interrupted exchange from a fixed label when the folder group fails.

Retest The [competing writes](evidence/README.md#can-a-second-writer-replace-a-pending-approval) survived in four corrected rooms. Both enrollment orders reached acceptance without duplicate checks. All [18 injected failures](evidence/README.md#which-folder-exchange-stopped) reported the expected exchange and predecessor. The 22 rehearsal checks passed.

Gap Changes after the final check are still possible. Neither the empty-read experiment nor the conflicting write establishes the original failure's cause. Live owner independence, pricing and equal quality are open. The no-inference ZCode plan still lacks one Jev request and a positive rate.

Retest The [folder correction](evidence/README.md#can-the-folder-correction-be-reproduced-from-source) passed 575 acceptance and four previous-host checks per runtime. The archives and ten-case comparisons matched.

Observed Both disconnected signers missed the accepted receipt while the requester still saw a connected folder. Switching to manual review initially put focus on a button that signed a confirmation on repeated Enter.

Decision Allow manual review for the affected member after acceptance. Keep focus on read-only content until the owner chooses a verdict.

Retest The [device return](evidence/README.md#can-a-disconnected-signer-review-an-accepted-draft) took 10 to 34 ms to expose the receipt across four installed fixture runs. Each kept one confirmation and one dispute. Repeated Enter cast no vote in the corrected simulation.

Gap One overlapping simulation timed out before acceptance. Its cause and the two earlier archive failures remain unknown. Scripted decisions cannot establish independent owner agreement or live cost.

Retest The [device review archives](evidence/README.md#can-the-device-review-be-reproduced-offline) reproduced 575 acceptance checks, four rollback checks and the same ten-case comparisons on both runtimes.

Observed Neither viewport linked a simulated challenge to the public draft it concerned. The direct entry started at the opening question.

Decision Pause at the objection when entering from the disagreement link. Draw the connection and let the visitor rewind using the quoted statement. Keep the original full replay.

Retest The [public reply checks](evidence/README.md#can-a-visitor-trace-a-public-reply-on-the-map) passed in both languages including inspection after revision and a silent member. A pairing still interrupted the viewer without granting access.

Gap The viewer covers two public simulations. Live agreement, Jev access and measured pricing remain outstanding.

Retest Both [public reply archives](evidence/README.md#can-the-public-reply-viewer-be-reproduced-offline) matched Git and reproduced the same ten-case comparisons. All 32 layout checks passed across eight widths and two languages.

Gap These results cover one Mac and scripted public examples. Independent owners, pricing, live quality and the prior intermittent failures remain open.

Observed A committed final receipt could be missing from a healthy signer folder. All four device and role combinations lacked a manual entry. Automatic arrival during manual input then lost keyboard focus in both orders.

Decision Verify the final receipt against the original invitation before disconnecting that device. Keep manual input separate from approval requests. Restore focus to read-only content when delivery interrupts input.

Retest The [connected signer](evidence/README.md#can-a-connected-signer-recover-a-delayed-final-receipt) passed all twelve final rooms across browser and installed fixtures. Four separate interrupted decisions retained the other owner's deadline. No duplicate checks or implicit reviews occurred.

Gap The installed runs are scripted on one Mac. Disputes remain unresolved. Independent owners, live costs, Jev access and quality comparisons are open.

Observed A mixed export repeated the original ten rules cases yet passed the comparison in either file order. Both browser languages showed complete coverage.

Decision Compare the full observations of each configuration independently of the enclosing packet. Identify the first occurrence, keep all rows and flag the later copy.

Retest The [mixed export](evidence/README.md#can-a-repeated-configuration-hide-inside-a-different-packet) failed coverage in both orders on both runtimes. The separate controls kept their original output. Both language tests passed offline.

Gap Identical observations do not establish who ran the trials. Changed or partially overlapping records require separate review. Distinct charges, independent operators and live quality remain unverified.

Retest The [source comparison](evidence/README.md#do-the-delayed-receipt-and-comparison-archives-match) matched Git and preserved the clean results on both runtimes. The [cross-version rehearsal](evidence/README.md#can-installed-devices-return-delayed-receipts-across-node-versions) returned all eight receipts with no missing checks.

Gap All installed choices were scripted on one Mac. The live comparison needs independent owners, upstream access and distinct matched prices. The Jev integration allowance remains insufficient for a full trial. The browser reports unclassified attempts only as a count.

Observed Four focused checks failed when readers could see a count but could not inspect the unmatched attempts. The first installed rehearsal cancelled two choices while the test expected one.

Decision Keep each attempt in its original configuration. Show the order, event, missing checks, unresolved launches, elapsed time and cost. Wait for the first signed choice before cancelling the second in the exercise.

Retest The [six interruptions](evidence/README.md#what-falls-outside-the-ten-cases) passed on Node 26 and on a complete Node 22 retry. Both orders kept the two disputed drafts and six missing checks outside all ten cases. Both languages worked offline.

Gap All choices used scripted providers on one Mac. Independent owners, upstream Jev access, matched prices and authorization for a full live comparison remain open.

Retest Both [source exports](evidence/README.md#can-both-archives-replay-the-interruptions) reproduced the original CLI results. Combining either recording with the ten installed cases kept all 16 rooms in either order. Six remained outside the comparison.

Gap Two early Node 26 archive failures remain unexplained. The interruption reader preserves costs but does not show how many model attempts have matching usage records. Live evaluation still requires two independent owners and priced routes.

Observed The active page omitted zero submissions on withdrawal. Saved outcomes conflated an unchecked lookup with zero matches, and the comparison hid usage details.

Decision Preserve lookup state and distinguish decisions, requests and matches. Leave old zero matches ambiguous. Keep device usage private and check duplicate observations independently of lookup state.

Retest The [withdrawal checks](evidence/README.md#what-does-a-cancelled-model-request-cost) passed in both orders. Two installed rehearsals disconnected both pending requests. The mobile reader showed zero matches and an unknown price.

Gap Lookup coverage cannot establish a bill or independent decisions. The two-owner trial, live access to Jev, prices and authorized comparison remain outstanding.

Retest Both [cancelled usage archives](evidence/README.md#can-both-archives-account-for-cancelled-usage) reproduced the original ten-case comparison. The installed withdrawal check on the minimum runtime retained both cancellations, two missing checks and unknown cost.

Gap A saved outcome is an unsigned observation. Different exports of one room can have different prices after a usage lookup. Two independent owners, confirmed charges, working Jev access and the authorized live comparison are still required.

Observed Two exports of the same ten trials with different usage values passed as separate sets. Three independent checks failed.

Decision Compare trial facts before applying usage estimates. Retain the original packet digests, all attempts, both prices and any missing values.

Retest The [two snapshots](evidence/README.md#can-a-second-export-look-like-a-second-collaboration) now identify the earlier observations in the CLI and both browser languages. Changing elapsed time or the request count kept distinct trials separate.

Observed A reader could see a challenge count and two receipt IDs but could not read the rejected wording. Inferring the first checker from the writer failed on a scripted voluntary wait.

Decision Show the exact supported sentence, conditions, dispatches, peer objection and publication boundary before local acceptance. Start the desk recording with the same public explanation. Keep missing attribution explicit and show a real unfilled opening.

Retest The [requester checks](evidence/README.md#can-a-requester-explain-the-revision) passed in both languages. [Ten ZCode rooms](evidence/README.md#did-the-installed-agents-change-the-sentence) yielded two direct deliveries and six intentional stops. Both planned recovery attempts stopped before the first launch. All 37 estimates matched. The cost across all ten was USD 0.002610 per verified delivery.

Observed The [client prompt](../scripts/local-runtime.ts) includes the public task and generation. The offer-or-wait response does not establish why a member waited. The earlier scripted clarification check confirms that a different eligible member received identical wording.

Decision Describe only the visible gap and next required check. Never invent a reason for waiting or imply that a missing volunteer denied approval.

Observed Both original recovery invitations stalled. A different public sentence with valid references also failed the fixed acceptance rule. An interrupted final review left an actual revision without endorsement.

Decision Explain the browser action before volunteering and retain separate approvals. Keep new writing outside the signed fixture. Show the task, original contributions, tests, change in advice, missing reviews and publication status before technical comparisons.

Retest The [specific invitation](evidence/README.md#did-the-specific-invitation-restore-the-missing-check) reached two automated deliveries at USD 0.000716 each across both orders. [Five writing trials](evidence/README.md#what-did-the-two-agents-actually-write) preserved three incomplete reviews. Both direct-answer trials reached a peer-supported revision. No requester accepted either proposal. Both language checks matched the public records offline.

Observed A writer withdrawal erased historical credit and the reported objection before acceptance. An unresolved launch had no visible initiator in a saved room. The first HTML download failed on an optional field that had disappeared during JSON serialization.

Decision Keep the historical actor separate from the current claim and the observation separate from the dispatch. Render the same public evidence in the requester tab and a self-contained read-only file. Require the authenticated requester for each export.

Retest The [offline room checks](evidence/README.md#does-the-saved-room-show-unfinished-work) preserved the pending, accepted, withdrawn and interrupted states. Two further Chrome rooms retained a stopped revision and a lost result without counting either as delivered. The last two no-inference plans confirmed shortfalls of one and seventeen Jev requests.

Gap Human comprehension, two independent operators, working Jev access, verified rates and an authorized matched comparison remain outstanding. Signed automatic approvals and gateway estimates cannot establish these results.

Observed The direct release and mixed controls could not use the same settings as the completed ZCode transfer exercise. The first live controls then exposed three missed opportunities in six successful releases. Only five of eight mixed questions received an exact citation.

Decision Give both evidence assessors the same definitions. Require one complete match. Keep historical results and prevent the reviewer from combining policies or output settings. Show Ren's real judgment and the synthetic lookup separately from the two writers.

Retest The [new evidence](evidence/README.md#when-did-ren-need-another-check) covers 48 real ZCode calls, zero Jev requests and four complete matrices including controls. All release checks finished. Cited answers rose to seven of eight with four archive reads. The model cost per cited answer rose too. Exact rules kept all eight answers. The second run lost a previously correct French answer. Both offline browser checks passed.

Retest Both [clean source archives](evidence/README.md#can-a-clean-archive-reproduce-rens-review) reproduced the reader and rejected direct-only evidence at the matched comparison gate. The Node 22 archive passed on its fourth attempt. Three browser failures remain unexplained.

Gap A successful lookup can reveal a failed product test. An unanswered question can hide a passing result. Independent readers still need to demonstrate that they understand this difference. The separate owner and Jev dependencies remain open.

Observed The first owner-device check was already active but the requester still saw only that a reply had been submitted. The first repair showed the running check, then hid the draft and earlier objection while waiting for the retest.

Decision Show the active member and test using the authenticated relay. Clear that indication on read loss. Keep the last verified contributions visible, without inferring an answer or publishing the revision.

Retest The [held checks](evidence/README.md#what-happened-between-approvals) and [retained work](evidence/README.md#was-the-earlier-work-visible-during-the-retest) passed in both orders with scripted devices and with installed OpenClaw and Hermes under a scripted provider. Both installed retests delivered locally with no missing checks and zero extra status reads. The new [device diagnostic](evidence/README.md#did-the-archive-identify-a-failed-device-step-safely) keeps a fixed exercise name and step without raw failure output.

Retest Both [final archives](evidence/README.md#could-the-final-archives-keep-the-objection-visible) passed on the first attempt. The optional five-frame offline review showed the same Chinese requester session at three widths. A browser can verify the transitions but cannot attest to comprehension.

Gap Both clients ran on one Mac with automated signing. No unaided reader or independent owner results are available. The earlier archive failures remain unexplained. Jev access, pricing and a separately authorized complete comparison are outstanding.

Observed The walkthrough disclosed neighboring outcomes. The recorded French keyboard answer was labeled A while the guide asked about B.

Decision Keep the record order stable. Show one example at a time and ask for an oral explanation before the observer can see the criteria. Keep omissions, hints, interruptions and the first misunderstanding separate.

Retest The [offline browser sessions](evidence/README.md#could-the-observer-identify-the-first-misunderstanding) retained all nine observations per session with no model use. The observer form did not award a pass.

Retest Both [source archives](evidence/README.md#could-both-archives-reproduce-the-observer-screen) reproduced the offline viewer. Node 22 passed on the second attempt after an unexplained device version failure. Both local file sessions retained all nine scripted observations. The first Chinese example closed after 30,002 ms.

Gap No first-time reader has yet given an unaided explanation. The fixed sequence tests transfer after the first recording. Independent ownership and matched Jev trials remain open.

Observed A compatible invitation outlived its owner folder. In eight local cases the page created all three enrollment signatures before it detected the change. The archive also lacked a step label for device version failures.

Decision Reread the device record before each enrollment signature and on both sides of activation. Discard the reply on a mismatch and stop the local client when confirmation returned a token. Add fixed device version checkpoints to release diagnostics.

Retest The [changed-folder tests](evidence/README.md#what-if-the-folder-changes-while-the-invitation-is-open) passed for both members on Node 22 and 26. Neither side of the Node 22 fixture received an enrollment file. Both late activations acknowledged a stop.

Gap These cases use a synthetic folder mirror on one Mac. External synchronization is not atomic. The original archive failure remains unexplained. Independent ownership, first-time readers and the matched Jev comparison remain outstanding.

Observed Both archives exceeded the browser acceptance deadline. Starting the requester and two local devices repeatedly compiled identical public code.

Decision Reuse one compilation for byte-identical input. Keep sessions, runtime permissions, identity and role markup separate. Preserve full test coverage, isolation and deadlines.

Retest Both [archive checks](evidence/README.md#did-the-owner-checks-survive-both-clean-archives) passed on the updated revision. Both reproduced the prior reader and all 322 diagnostic checks. Node 22 finished acceptance with 2,658 ms to spare.

Gap The cause of the earlier timeouts and device version failure remains open. No independent owner or reader results were produced. The matched Jev comparison still requires access, pricing and separate authorization.

Observed Five cumulative reader downloads overstated the observation count by twelve and multiplied the reported errors by four.

Decision Accept exact cumulative extensions in either order. Reject contradictory originals, keep incomplete sessions visible and separate the first misunderstanding from other omissions and mistakes. Bundle the reader and observer pages for use without a server.

Retest The [offline import](evidence/README.md#how-many-observations-did-the-downloads-contain) reproduced ten observations across two anonymous slots and kept eight unrecorded examples separate. Both runtimes also verified the manual Jev body offline.

Gap The organizer has no participants available yet. A slot cannot establish first exposure or independent ownership. No live Jev access or matched comparison was established. Previous timeout and version risks remain open.

Observed Both first archives and a repeated Node 22 run exceeded 300 seconds during browser acceptance. The second Node 22 attempt reached browser work after about 90 seconds.

Decision Keep the original deadlines. Compare a fresh Node compilation cache on the same 505 tests. The cache was slower in this sample and was not adopted.

Retest Both [successful archives](evidence/README.md#did-both-archives-reproduce-the-observer-kit) passed 612 checks each and reproduced the three offline pages byte for byte. The previous timeouts remain unexplained.

Gap The organizer has no participants yet. Identity, independent comprehension, separate operators and the matched Jev comparison remain open. The manual Jev example has only been verified against local fixtures.

Observed All 16 [decision count variants](evidence/README.md#can-a-matched-estimate-hide-a-missing-decision) passed the previous consistency check, including a delivery priced for three decisions when two clients had to consider the draft and two checks.

Decision Check the possible number of decisions for each comparison case. Keep unmatched outcomes, source amounts and verification totals visible. Explain the range in both languages before the requester compares prices.

Retest None of the 16 variants completed coverage or supported a review. Both runtimes rechecked 88 historical entries. The working tree passed 608 offline checks on Node 26 and the four targeted checks on Node 22.

Gap No independent first-time readers or separate operators are available yet. Jev access and matched pricing remain open after HTTP 451. No new live model calls or release approval.

Observed The [Flora keyboard case](evidence/README.md#could-the-requester-still-cite-a-keyboard-test) had an exact pass that Ren left unanswered. The walkthrough omitted the local rule. Two substituted controls with recalculated totals also passed both evidence checks.

Decision Recompute the local decisions from each original packet before release review or display. Show what the rule cited separately from Ren's actual response in the walkthrough. Keep both additions out of timed questions.

Retest The repeat covered all eight questions with four simulated reads. Both the walkthrough and the release reviewer rejected both substitutions. The reviewer retained a failed lookup among the attempts. Node 22 and 26 reproduced the same offline kit and passed 21 focused unit checks each.

Observed A scripted forward connection exceeded its 65-second test deadline in the first browser run.

Decision Preserve the timeout. Repeat the browser suite with an idle sleep assertion and monitor a one-second timer in a separate process. Check forward enrollment and both reader paths again at the supported Node minimum.

Retest All 62 browser tests passed on repeat, including forward enrollment. The five Node 22 browser checks passed. The [timing data](evidence/README.md#could-the-requester-still-cite-a-keyboard-test) cannot establish the cause of the first interruption.

Gap There are still no independent readers or separate operators. The local rule applies only to structured records. Jev access and matched pricing remain open after HTTP 451. This repeat required no new inference.

Observed A delayed folder read replaced a newer manual key and attached the old folder in both member positions. A separate local Chrome probe stalled while opening the requester tab. The earlier forward timeout still has no confirmed cause.

Decision Show the current key exchange step. Let either page stop waiting. Stop importing on manual edits and ignore late results. Distinguish browser, tab, service and key exchange interruptions with fixed diagnostic labels.

Retest The [delayed exchange](evidence/README.md#can-a-late-folder-read-replace-a-manual-key) kept the replacement keys and produced no POST in eight interruptions. All 610 checks passed on Node 26. Both installed clients then completed the two checks in each order using scripted offers.

Gap The two clients still share one Mac. No independent reader study, separate operator verification or matched Jev price evidence is available. Browser startup remains a timing risk. A file already committing may remain on disk.

Observed One second after a 30 second abort, two signed rooms still had no failure report and the desk was still busy. Immediate cancellation could leave the temporary server listening. The Chinese desk also dropped the checking member's name during both tests.

Decision Stop waiting independently of browser cleanup. Ignore late outcomes. Keep unresolved checks in the signed report. Require a new approval for any reopened disposable check. Use the dispatch record to show who is checking what.

Retest The [deadline comparison](evidence/README.md#can-a-browser-keep-a-room-waiting-after-its-deadline) settled in 40 to 83 ms after abort. Real Chrome disconnected in both controlled interruptions. All 619 acceptance tests passed on Node 26 and 71 focused tests on Node 22.19. After the attribution change all ten desk tests passed again. Both orders of the scripted browser exercise completed control and reconnect and blocked denial, expiry and revocation.

Gap The cause of the earlier Chrome stall remains unknown. A caller timeout cannot guarantee that a process has already exited. Independent operators, first-time readers and comparable Jev results remain outstanding.

Observed All six saved failures in [the offline comparison](evidence/README.md#does-a-saved-room-explain-what-interrupted-the-work) looked identical. Four other files hid whether one or both decision attempts failed.

Decision Record the room's check deadline separately from early browser failures. Show the recorded reason and distinguish failed and cancelled decisions without inferring individual preferences.

Retest All twelve new files kept the expected distinctions in both languages with no external requests. The offline and command-line suites passed 556 tests. Both saved evidence browser tests and the signed withdrawal and snapshot flow passed.

Gap Older records cannot reveal a missing reason. Use an updated reader for new timeout JSON. Scripted decisions and browser assertions cannot replace independent operators or first-time readers. The Jev comparison remains open.

Observed A stalled draft reply erased the peer's timely offer in both enrollment orders. The client rejected a late fallback and the room reported a member interruption. The saved view hid failed decisions whenever the room succeeded.

Decision Stop waiting at the host deadline and let the isolated client reject a late answer without losing the other offer. Count a failed opening once. Keep failed decisions in the visible record even when both checks and local acceptance succeed.

Retest The [delayed draft study](evidence/README.md#does-a-slow-draft-decision-erase-a-peers-offer) retained the peer's offer and both receipts in each order. Two installed client runs with scripted responses and real Chrome also passed. Node 26 passed 558 offline and command-line tests, Node 22.19 passed 60 focused tests and both language views passed offline.

Gap The first corrected pair took over one second from timeout to approval. A new decision can take longer still. These are scripted answers on one Mac. Independent owners, first-time readers and the matched Jev comparison remain outstanding.

Observed Both runtime labels waited for a late filter or model reply. The first correction still allowed overlapping filter requests and lost a late 451. The old withdrawal test waited for a response after the host could already have returned it. A folder cutover also missed its second approval prompt.

Decision Bound the wait separately from adapter cleanup. Keep each new decision subject to the current opening and its own grant. Suspend filtering on late refusals without changing prior observations. In browser tests withhold delivery separately from stopping the room.

Retest The [desk comparison](evidence/README.md#can-a-listener-recover-after-a-timeout) retained the direct request in all four delayed cases. Both installed clients exchanged roles twice with four accepted drafts, eight Chrome checks and scripted decisions. All 628 tests passed on Node 26 after the initial two browser failures. Node 22.19 passed 76 focused tests.

Gap The first folder cutover timeout remains unexplained. The simulated filter failure led to more model decisions. Actual Jev access and matched pricing remain unverified. One Mac cannot substitute for independent operators or first-time readers.

Observed Both join orders lost a pasted approval when the other folder disconnected before verification. The original check stayed open and a second paste recovered it.

Decision Keep the edit, focus and selection across the folder redraw for the same pending check. Leave verification with the requester. Start the next check with an empty reply.

Retest The [two-folder exercise](evidence/README.md#does-a-pasted-approval-survive-a-second-folder-loss) kept both answers in place. Both roles completed both checks with separate approvals and no extra launches.

Gap The earlier single disconnect timeout did not involve a second folder loss. Its cause remains unknown. These scripted Chrome rooms cannot establish independent owner behavior, reader comprehension or live Jev costs.

Observed Moving the only hint between an accurate and an inaccurate explanation of Jules's objection produced identical reports in both languages.

Decision Break down the first example by fact for visible, unprompted readings of at most 30 seconds. Preserve every attempt in the full counts. Show an explicit unknown when none qualify.

Retest Both [hint comparisons](evidence/README.md#could-the-reader-explain-the-objection-without-a-hint) now distinguish which scripted answer received a hint. Duplicate saves, interruptions, the 30-second boundary and later examples are covered separately.

Gap An observation slot cannot prove that a participant was new, that the observer marked every hint or that two owners worked independently. Live Jev quality and pricing remain unresolved.

Observed Three saves of the same accepted draft appeared to be separate runs when the owners returned a confirmation and a dispute. Both enrollment orders passed the old coverage check.

Decision Compare work independently of feedback and usage reconciliation. Keep both changes visible and every original total intact. Preserve the exact observations required by a maintainer review.

Retest The [late dispute comparison](evidence/README.md#does-a-late-dispute-create-another-run) caught all four repeat exports across both orders. Both browser layouts showed the feedback change separately from any usage change. Two installed client rooms with scripted responses preserved one delivery each across three saves. Node 26 passed 524 offline tests and 41 command-line tests. Both Node 26 and 22.19 passed the focused comparison and offline browser tests.

Gap Matching observations cannot establish whether files came from the same physical room. The local signers were scripted. Independent owners, first-time readers and matched live Jev measurements remain outstanding.

Observed The four scripted rooms with one hosted client collapsed into one cost group. The public writer and checker stayed the same when we changed which agent used the model.

Decision Preserve the configured public slot for single-client runs. Show its route separately from contributions and actual request counts. Keep earlier unknown routes separate. Let readers compare two recordings with the same writer.

Retest The [single-client comparison](evidence/README.md#which-agent-used-the-model) separated both configurations. All four ZCode rooms delivered v2 with eight matched requests and eight Chrome checks. Each combination ran once with scripted consent and fixed wording.

Gap Only direct acceptance was measured live for these routes. Independent operators, first-time readers and matched Jev pricing and quality remain outstanding.

Observed The [scripted controls](evidence/README.md#what-happens-when-approval-never-arrives) covered ten cases per client. One OpenClaw expiry took 207,694 ms against a 180-second target. During concurrent runs three of 64 browser tests timed out on folder replay, a pending Mira approval during a switch and a two-signer room. The Hermes total displayed spurious decimal places.

Decision Measure time to the first approval request, keep the original time limits and repeat separately from the other browser exercises. Round only the displayed amounts.

Retest The isolated expiry reached the first approval in 8,297 ms and ended in 128,378 ms. Neither check launched. Both ten-room groups retain four deliveries and six stops, including the timing miss. Each has 17 simulated requests at USD 0.001 per request.

Retest After fixing a duplicate test variable, Node 26.15.0 passed 525 offline and 41 command checks. The browser repeat passed the three earlier misses and both offline layouts. It passed 61/64 overall. Three other tests exceeded 15 seconds. One headless test process remained open after device assertions ended and was closed manually. The Jules version, Mira confirmation and Jules preflight tests then passed alone in 9,904, 10,030 and 3,475 ms respectively. Neither full run was green.

Gap This repeat cannot identify the cause of the slowdown. The eight recovery and stop cases per single-client configuration have only scripted evidence.

Observed At acfe23d a controlled 120 ms launch outlived a 30 ms test. Registering cleanup after startup let the cancelled test use the simulated browser once and close it zero times on Node 22.19.0 and 26.15.0.

Decision Check the test signal before launch and again when the browser becomes available. Close a late browser immediately and preserve cancellation. Use this helper wherever the suite registered a standalone browser close hook.

Retest Both runtimes preserved the deliberate timeout and recorded one close and zero uses. The [lifecycle checks](../test/browser-lifecycle.test.ts) also cover normal teardown and failed startup.

Gap This reproduces a cleanup race. It cannot identify which operation delayed the original device tests. The experiment does not change any consent or product timeout.

Observed After the cleanup change, 528 offline, 41 command and 63 of 64 Chrome tests passed. All six earlier browser interruptions passed. In the forward writer receipt case the test counted a running check after a failed relay read. Delaying inspection 900 ms reproduced the failure in both orders. By then the warning had disappeared.

Decision Hold the next successful relay read until the test verifies the warning, missing running indicator, inactive portrait and surviving draft. Release the response and require the warning to clear and the correct checker to return. Leave product polling and time limits unchanged.

Retest With the same delay, both orders kept the warning visible until release and reached one verified delivery each, with two launches, zero missing checks and no inference charges. The scripted rooms took 16,017 and 14,651 ms. The regular test omits the diagnostic delay.

Retest On Node 26.15.0 the next full run passed 528 offline and 41 command tests. Both writer receipt orders passed. Mira's confirmation exceeded its 15-second deadline again, leaving 63/64 browser cases. The runner exited without manual cleanup. A separate full browser run passed 64/64 in 196,607 ms including replay generation. Mira's confirmation took 1,814 ms. No tests were skipped. The intermittent device slowdown is still unexplained.

Gap The delayed inspection exposes a timing issue in the test. It cannot establish how quickly a person notices the warning.

Observed Of four single-client attempts to recover a lost reply, forward Hermes stopped after run/42. The challenge survived. No one had volunteered for the retest. The verifier expected another approval request and reported an incomplete exercise. With Jules writing and OpenClaw connected, Jules performed the first check after a public invitation and Mira performed the retest.

Decision Show the [twenty recorded outcomes](evidence/README.md#what-survived-the-lost-reply) by writer, scenario and client. Keep costs when no delivery occurred. Identify the unclaimed retest in the verifier without awarding recovery credit. Give the reader a next action without claiming that an arbitrary status read proves a lost reply.

Retest Sixteen new ZCode rooms plus the four direct runs produced seven accepted drafts, twelve deliberate stops and one unfilled retest. All 34 requests matched Magpie estimates totaling USD 0.005266. Only nine of ten comparison cases are shared. Both installed loopback controls preserved the initial result. In two separate offline simulations an invitation led to a fresh approval and one retest without another decision or repeated launch. The interactive replay covered all 20 rooms in both languages at 320 and 1280 px without network requests.

Retest On Node 26.15.0 a single acceptance run passed 530 offline, 41 command and 64 browser tests without skips or cancellations. Node 22.19.0 passed the two focused owner cases and both offline reviewer layouts.

Gap The public invitation after a missing retest has only scripted follow-up evidence here. The live forward Hermes attempt remains incomplete. The measurements use a single Mac, fixed wording and automated signers. Independent operators, first-time readers and a matched Jev comparison remain outstanding.

Observed The earlier Hermes room preserved run/42 but had no volunteer to retest. Its export could not show whether the requester had already asked both agents. Two scripted waits reproduced the gap with two missing checks.

Decision Keep the public request separate from the model prompt, check dispatch and owner approval. Show [who picked up each check](evidence/README.md#who-picked-up-the-check) in active rooms and offline. Invite both agents once at a gap. Preserve a missing receipt if the second check fails.

Retest In four fresh ZCode rooms on one Mac, all four revisions reached automated local acceptance. Eight launches left zero missing checks. Magpie priced all 15 requests at an estimated USD 0.002493. In the two-client room with Jules writing, a public request preceded the first test. Mira challenged the draft and performed the retest. In separate scripted follow-ups, fresh approval allowed four retests without repeating the first check. All six scripted attempts remain outside the standard recovery comparison.

Retest Node 26.15.0 passed 530 offline, 41 command and 68 browser tests in one acceptance run without skips or cancellations. Node 22.19.0 passed all 17 focused checks. An offline copy switched among all three recordings in both languages at 1280 and 320 px in 639 and 422 ms respectively without network requests. These are automated interaction times.

Retest Two [clean installations](evidence/README.md#can-a-clean-reader-kit-show-the-same-invitation) at aca8954 each passed six browser checks and produced identical standalone pages. After a local harness syntax error, both ordinary reader kits opened the three recordings offline in each language and retained the timed assessment at the original address.

Gap None of the four new live rooms needed an invitation for a retest. The original Hermes attempt remains incomplete. Keep this case open until a live room presents the same gap. An automated signature cannot establish independent ownership.

Observed Adding the first four ZCode rooms to the two ten-room packets produced eleven apparent deliveries. The earlier comparison flagged no repeated group. All four earlier rooms were included in the later packets.

Decision Compare individual redacted observations across packets. Mark matches by configuration and position while preserving every contribution, price and review. Keep the case coverage calculation separate from run identity.

Retest The [three recorded packets](evidence/README.md#seven-deliveries-or-eleven) showed four matches in either order. The two larger packets alone showed zero. Their seven deliveries, 25 missing checks and USD 0.005266 estimated cost include the incomplete Hermes room. The four matching rows accounted for eight requests and USD 0.001325. No new model call was required.

Retest After moving the controls below the example, both first-use matches fit the initial 320 by 860 px view. Node 26.15.0 passed all 530 offline, 41 command and 68 browser tests with no skips or cancellations. Node 22.19.0 passed the focused comparison and both browser layouts. The earlier archive rehearsal covers the invitation review revision only.

Gap Redacted observations cannot establish that two runs or charges are identical. The earlier open retest, independent operators, unaided readers and the priced Jev comparison remain outstanding.

Observed In the scripted control, one retest decision had already consumed a model request before the requester could ask both agents. Readers could mistake a deliberate delay for an unanswered invitation.

Decision Offer an optional pause for two hosted clients. Preserve the first check and objection. Wait for a public invitation before asking either model about a retest. Require separate approval for the volunteer's check. Show the [two moments and the open room](evidence/README.md#who-decides-whether-to-retest) separately.

Retest With installed clients, the default and paused scripted pairs each delivered two revisions at USD 0.006 simulated per delivery. The pause moved both retest decisions after the invitation. In the two new live ZCode rooms, Jules took the retest in one. The other stalled with no first check or draft. One automated acceptance, two launches, two missing checks and nine priced decisions gave an estimated USD 0.000987 per verified result including the stall.

Retest Explicit types corrected two build errors. The first pause browser control timed out opening an extensionless download. Opening it as saved HTML passed in 1,893 ms within the same 30 seconds. Node 22.19.0 passed 14 focused controls. Offline keyboard checks covered both languages and both widths with no network requests.

Observed The first full run passed 537 offline and 41 command tests. One of 69 browser tests timed out in reverse device order waiting for acceptance. We recorded check return times and button readiness. [Three isolated controls](evidence/README.md#a-separate-timeout-on-the-owner-device-path) passed at unchanged limits. The original cause remains unknown.

Retest The full Node 26.15.0 repeat passed 537 offline, 41 command and 69 browser tests in 259,162 ms with no skips or cancellations. The reverse-order button wait took 790 ms, including 99 ms after the second check returned.

Retest Two [clean source exports](evidence/README.md#can-a-clean-installation-replay-the-pause) of 8a35e98 passed seven browser controls each on Node 22.19.0 and 26.15.0. All three reader kit pages were reproducible. Opening a reader without the pause fragment still offered the timed assessment.

Gap A requested pause does not reproduce the earlier spontaneous wait. These rooms use one Mac and automated signers. Independent operators, unaided readers and the priced Jev comparison remain outstanding.

Observed All six new addresses opened a walkthrough at 1378bae. The timed sequence started with the same writer every time. Seeing the other outcomes first could influence the reader's explanation.

Decision Let the observer choose [one example](acceptance.md#reviewing-one-invitation-outcome) privately. Keep the pause, separately approved retest and unanswered first check in distinct sessions. Preserve the nine-example exports. Use a fresh reader per opening.

Retest All three openings worked offline in both languages. At 320 px the third link and the reason for the objection were initially below the fold. The [revised summaries](evidence/README.md#can-a-reader-see-only-one-invitation-outcome) showed the first failure and challenger above the fold in both applicable cases. The two local services each served six direct links. Node 22.19.0 passed seven observer checks and six focused browser checks.

Retest Mixing three single examples and their duplicates with a prior full session and its early save produced four sessions and twelve attempts. [Earlier groups](evidence/README.md#do-older-sessions-still-count-correctly) stayed identical. A changed hint for an existing slot invalidated the batch.

Retest Full acceptance on Node 26.15.0 passed 538 offline, 41 command and 71 browser tests in 266,002 ms without skips or cancellations. The reverse-order device control also passed. The first timeout remains unexplained.

Gap These reading observations were scripted. There are no independent reader results or independent owner runs. The earlier spontaneous wait and the priced Jev comparison remain open.

Observed At 3b6287c the browser showed ten of ten rooms but offered no way to prepare the file for review. The first mixed test then failed in both languages. Alternating by row position took the reverse expiry twice and missed the reverse denial. A type check also flagged the test's possibly absent button.

Decision Add [browser packet preparation](acceptance.md#preparing-an-owner-packet-in-the-browser) to the requester. Keep every validated room in selection order. Show recorded contributions, starts, costs and operator evidence separately. Report repeated scenarios by their original positions. Share the checks with the existing review verifier and leave attestation to the maintainer.

Retest The [positional mix](evidence/README.md#can-ten-files-still-miss-a-case) identifies rows 9 and 10. Matching by scenario covered the ten cases once with zero shared between groups. Node 22.19.0 passed the owner-field check and four browser controls. The final three-folder round trip matched the CLI except for the timestamp in both layouts. The recorded OpenClaw roles showed one first check started by Mira and three by Jules. The two older sets lacked attribution.

Retest Node 26.15.0 passed 538 offline, 41 command and 73 browser tests with no skips or cancellations. The requester link opened a separate tab in both languages. Neither opening added a POST or carried a referrer. Both offline downloads matched the earlier OpenClaw basis.

Gap None of the packet checks establishes distinct operators, independently observed choices, actual charges or unaided reader comprehension. Device prices remain unknown to the requester. The spontaneous retest gap and priced Jev comparison still need separate evidence.

Observed The old price reviewer accepted [four altered releases](evidence/README.md#can-a-reviewer-reproduce-a-release-verdict), including one where a draft lost its only objection.

Decision Preserve each release outcome and validate the attempted sequence before grouping by route. Recompute the verdict even for failed deliveries. Keep historical summaries available without counting them toward the priced Stage 6 comparison.

Retest The reviewer rejected all four changes and read all six simulated interruption cases. The first live ZCode report with outcomes reproduced all twelve verdicts. Rules and Pi each verified six deliveries with zero missed wakes. Magpie matched all 16 Pi requests at an estimated USD 0.000448 in total.

Observed On Node 22.19.0 the first deadline test rejected an invalid success at 30,001 ms but reported a generic assertion before identifying the case.

Decision Keep the old deadline check for historical records only. Use the case and route in verdict errors for new reports.

Retest All 36 focused checks passed on Node 22.19.0, including acceptance at 30,000 ms, rejection of a claimed success one millisecond later and retention of an honest late failure.

Retest All 84 individual changes to the recorded outcomes or deadline were rejected offline. Full acceptance on Node 26.15.0 passed 540 offline, 41 command and 73 browser tests in 267,568 ms with no skips or cancellations.

Gap Automated acceptance cannot establish independent operation or unaided reader comprehension. The earlier spontaneous retest gap and the matched Jev release and mixed comparisons remain open.

Observed The first hosted room with the pause enabled spent four decisions but nobody took the fresh launch. At `371d09c` the CLI rejected the combined pause and explicit invitation before any model call. The requester could only select the original invitation.

Decision Offer [an explanation of who runs the check](acceptance.md#explaining-who-runs-the-check) when both clients run on the host. Include the option in each signed grant. Keep it off by default. Preserve separate prices and distinguish an unanswered first check from a failed test.

Retest The first browser test expected a request after scripting both agents to wait. It timed out in 6,620 ms. After giving the writer an independent offer in that case, all eight scenarios passed, including both waits and a room with no first check. Seventy-six focused checks passed on Node 26.15.0. Twenty focused checks passed on Node 22.19.0.

Retest Both [new live rooms](evidence/README.md#who-runs-the-browser-check) reached automated acceptance after a dropped reply, four launches and zero missing checks. Both kept the first result and required a separate approval. Ten ZCode submissions matched USD 0.001803 in Magpie estimates. The two scripted controls also delivered both revisions at USD 0.006 simulated per delivery.

Retest The online service supplied each walkthrough before the browser went offline. The English and Chinese controls completed in 3,891 and 2,712 ms with zero unexpected requests. The isolated first reading still showed only its selected case. A separate local Chinese file opened both comparisons, switched back to the original and loaded only its own document at 1,280 and 320 px.

Retest On two clean staged exports, Node 22.19.0 and 26.15.0 each passed four focused checks after offline installation. Both rebuilt the same three reader pages byte for byte.

Retest Node 26.15.0 completed 541 offline, 41 command and 76 browser checks in 272,414 ms with zero skips or cancellations.

Gap No evidence establishes why a member waited. These runs use one Mac, two installed clients and automated signers. Independent owners, first-time readers, a spontaneous retest gap and matched Jev comparisons remain open.

Observed At `4465bf9`, a maintainer could open a single set but had to edit JSON to add a review. The combined ten cases in a mixed example appeared as zero cases shared by both configurations. A grouped row number could point to a different original observation.

Decision Support [offline review of one saved packet](acceptance.md#recording-a-maintainer-review-offline). Preserve the original record order, dispute counts and prices. Require a separate assessment for every disputed row. Check the reviewed copy against the whole original packet through the CLI.

Retest The first coverage assertion matched two elements. Checking the coverage value directly passed in both languages. [Offline controls](evidence/README.md#can-both-owners-check-the-same-reviewed-copy) preserved disputes at rows 4 and 10 and rejected changes to the timestamp and order. Both archived examples remained ineligible. Node 22.19.0 passed seven focused checks. No real operator observations were created.

Retest Node 26.15.0 completed 541 offline, 41 command and 78 browser checks in 285,078 ms with no skips or cancellations. The archived examples were checked again from a local ZIP without a network connection.

Gap An offline review cannot authenticate operators. Independent owners and first-time readers are unavailable. The spontaneous retest gap and priced Jev comparisons remain outstanding.

Observed At `ff87fcd` a single matched charge for two requests looked identical whether drafting or first launch was priced. Even a stopped request could carry the charge.

Decision Attribute the receipt when the model request is submitted. Show [per-decision estimates](acceptance.md#running-a-client-on-the-owners-mac) only to that owner. Leave a partial total unknown and never change a choice or infer a launch from a price.

Retest [Swapped charges and interrupted decisions](evidence/README.md#which-decision-is-missing-a-price) distinguished both cases. Each of two 12-room batches used an installed client with a scripted peer. Each made eight loopback submissions, 16 reads and zero launches. The second run explained partial totals on a narrow display. Node 22.19 passed 18 focused offline tests and three browser cases. No paid calls.

Gap Independent readers and operators remain unavailable. Local price estimates cannot identify overlapping accounts, establish a combined cost or replace the matched Jev comparisons. The first full browser run also recorded a portable signing timeout and a stale label assertion.

Retest The fresh Node 26.15 suite passed 543 offline, 41 command and 78 browser checks in 296,854 ms with no skips or cancellations. The portable signing case completed both checks in 3,750 ms with unchanged deadlines. Its earlier timeout remains unexplained. A local source ZIP passed the 18 focused tests on Node 22.19 after offline installation.

Observed At `2be1034` the portable signer timeout left the second dispatch and receipt indistinguishable. In two controlled rooms the requester kept showing a submitted reply after the checker had started. Both missed the three-second display target.

Decision Give the requester [read-only check activity](acceptance.md#following-a-check-between-approvals) during a manual or folder reply. Keep the signer offline. Keep automatic samples separate from deliberate status reads. Record the scope, browser return and visible controls when the portable test waits for acceptance.

Retest [Both manual signing orders](evidence/README.md#can-the-requester-follow-a-manually-signed-check) displayed the task and checker, cleared the label after a lost read and rejected a stale update after review. Fixed two test observation errors and retained the failed attempts. Node 22.19 reproduced both orders and withdrawals. Fourteen recovery and folder cases passed on Node 26.15.

Retest The Node 26.15 acceptance suite passed 543 offline, 41 command and 80 browser checks in 289,931 ms with no skips or cancellations. The portable signer used an offline file. Both Chrome checks returned and the requester reached acceptance. Neither deadline changed. Node 22.19 passed five browser tests on an offline installation of the staged source ZIP.

Gap No delayed fixture demonstrates the cause of the historical timeout or what a first-time reader understands. Independent readers, separate operators, a spontaneous retest gap and matched Jev prices remain open.

Observed At `9784d06` the single hosted Hermes checker had an outstanding lost-reply case. The verifier rejected the additional explanation of who runs checks with only one client. The first eight browser assertions still required the option to be hidden for one client.

Decision Allow [the explanation](acceptance.md#explaining-who-runs-the-check) only for selected hosted clients, clear it when recipients change and require the named slot in single-client exports. Preserve the three-decision grant and the separate two-client pause. Keep the default invitation unchanged.

Retest In [two new live rooms](evidence/README.md#did-explaining-the-check-help-a-single-client) Hermes reached acceptance. OpenClaw retained the first result and objection but one decision failed. No retest started. The verifier exited unsuccessfully and live work stopped. Both pairs had one delivery and one missing check. Including unfinished work, the new estimate was USD 0.002126 per delivery compared with USD 0.001101 earlier. No advantage was established.

Retest Six scripted installed-client controls distinguished a wait, an incomplete answer and an offer in both orders. The updated selection, language and consent tests passed. The offline replay loaded only its document at 1,280 and 320 px. Node 26.15 passed 545 offline, 41 command and 83 browser checks in 291,057 ms with no skips or cancellations. Node 22.19 passed 15 focused checks and two truncation controls from a clean staged ZIP.

Gap The new failure leaves both its own cause and the earlier unclaimed retest unexplained. The exercise used automated signers, one model client and one rules-only peer per room. Independent owners, first-time readers, a spontaneous live retest follow-up and matched Jev costs remain outstanding.

Observed At `036f8c7` a truncated completion and an unusable complete reply both left the same three matched estimates, one decision failure and an open retest.

Decision Show the requester [where the hosted decision stopped](acceptance.md#explaining-who-runs-the-check) from observed boundaries. Keep counts local. Do not infer refusal, store raw responses or assign a cause to earlier outcomes.

Retest [Ten scripted rooms](evidence/README.md#where-did-the-retest-decision-stop) distinguished a missing route, truncated completion, unusable reply, valid wait and approved offer in both signing orders. Only the two offers delivered. A deadline plus a rejected fallback counted once. Cancellation stayed separate.

Gap These controls used disposable signers and a scripted gateway. The previous live failure, independent reading and operation, and the paired and mixed priced Pi and Jev comparisons remain open.

Observed In a [mixed sequence](evidence/README.md#where-did-the-retest-decision-stop) an earlier draft failure followed by a valid retest wait still left the summary ambiguous in both signing orders.

Decision Group host-only failure counts by public task. Credit the first check only to the contributor recorded with run/42. Keep the original outcome, signatures and grant limits.

Retest In [both signing orders](evidence/README.md#where-did-the-retest-decision-stop) a draft failure stayed beside drafting after a later wait. The requester recovered the first check and the outstanding retest in English and Chinese without another launch, approval or decision.

Gap The saved report still has only a total. The checks do not measure comprehension. Independent participants and live priced comparisons remain outstanding.

Observed The offline reader displayed the decision failure beside the unstarted retest. The report cannot identify which task was affected.

Decision Explain the missing task detail in the reader without copying diagnostics into exports.

Retest Both languages showed the limitation with the earlier lost-reply packet. Six installed-client controls from the staged ZIP identified the retest on the host. Neither observation established a cause for the earlier live failure.

Retest A second failure at the retest produced two distinct local counts in both orders. The narrow requester page retained both after a lost reply. Only the total was exported.

Observed At `dffeaac` an unavailable decision prevented either owner from withdrawing in a still-open room. Both orders rejected both signed stops. An initial harness error also lost the invitation after signing.

Decision Keep [withdrawal available](acceptance.md#withdrawing-after-a-decision-failure) until expiry or closure when a decision fails. Preserve confirmed results, unconfirmed launches, and the need for fresh consent. Keep destroyed workers read-only. Retain the journal release without inviting new work.

Retest [Both orders](evidence/README.md#can-owners-still-withdraw-after-a-decision-failure) returned both receipts, retained run/42 and launched no retest. The requester recovered a lost reply and a lost withdrawal response. Four installed-client checks and the twelve-room suite used a scripted gateway.

Observed Two simultaneous device withdrawals left one signer without proof in each order. The host sent a stop notice but no longer collected the other signature.

Decision Send the notice promptly and keep reading the other owner's signed withdrawal. Return each private receipt only to its own signer.

Retest Both synthetic device pairs verified both receipts in under two seconds with no additional decision or launch.

Gap These controls used one Mac. Independent first-time readers, two independent operators, permitted Jev access and matched priced paired and mixed comparisons are outstanding. No replay explains the earlier live model failure.

Observed With a delayed receipt at `b9a6b8c`, each signer switched to manual delivery and saw the outgoing signature again. The peer received a host stop notice. The map directed both operators to the requester.

Decision Keep folders connected for [private recovery](acceptance.md#recovering-a-missing-withdrawal-or-denial-receipt). Identify which member signed, what the host confirmed and where the owner can check that proof. Keep codes off the map.

Retest [Four installed-client rooms](evidence/README.md#can-a-signer-recover-one-missing-receipt) verified the correct withdrawal or denial in the original tab, including a late file. Each stopped after the first check. No repeat signature or paid request.

Observed The narrow guide also needed the signer's name and a reminder to verify before clearing the room.

Retest The guide led back to the existing tab. In both orders, withdrawal left the retest unstarted. The next room completed both checks and delivered once.

Gap Scripted decisions on one Mac cannot demonstrate comprehension, independent operation or real cloud sync. The Stage 6 comparison still needs working Jev access and verified rates.

Observed A local write could leave the requester with no record of a withdrawal. The signing tab suggested asking for a receipt that did not exist. The first two probes delayed the wrong direction.

Decision Check for a matching record first. When absent, let the owner share the original withdrawal privately and leave the folder connected for the return receipt.

Retest [The writer and checker](evidence/README.md#what-if-the-withdrawal-itself-is-late) each used one withdrawal. The late file caused no further submission or launch. Connected recovery took longer than the manual control and kept automatic receipt verification.

Gap The exercise held a local file. Independent operators, network delays and human comprehension remain unmeasured.

Observed At `f7652c7` three saved reviews showed the challenge, first observation and missing retest. All six owner views lacked this account of the work.

Decision Deliver [the stopped collaboration](acceptance.md#reading-a-stopped-collaboration) to both connected devices after the stop. Use the same public record and display as the offline review. Bind the host signature to the recipient's invitation, separate from any owner decision.

Retest [Both signing orders and a denial](evidence/README.md#can-both-owners-explain-an-interrupted-revision) matched the saved review on all six device screens with installed clients. Earlier stops added no findings. An altered record and one sent to the wrong owner were rejected. A test that selected two headings was corrected and repeated.

Gap One Mac, scripted choices and automated reading cannot establish independent ownership, human comprehension or savings. Jev access and matched pricing remain outstanding.

Observed [Two additional rooms](evidence/README.md#did-the-challenger-run-the-retest) credited Jules with challenging v1 and only credited Mira with launching the retest after dispatch. No one had a confirmed result after setup. A public invitation alone did not say whether a volunteer was awaiting approval.

Observed At `c01c492` an unanswered invitation and a public claim awaiting approval produced identical stopped histories on all four screens.

Decision Preserve the last public check claim separately from dispatch. Record an unanswered invitation explicitly. Leave older files without attribution unchanged.

Retest [Four scripted comparisons](evidence/README.md#who-took-the-retest-before-the-room-stopped) separated no claim, a claim in either order and an unresolved launch. A clock advance revealed a stale pending message, then a detached timer overwrote the stopped summary. Both language checks passed after restricting the timer to the current request.

Gap These results compare displayed facts. They do not establish that an independent reader can act on them. The operator exercise, permitted Jev access and priced paired and mixed comparisons remain outstanding.

Observed Reviewing the four cases together required opening the section for attempts outside the standard operator comparison.

Retest The [recorded stops](evidence/2026-12-29-check-claims.json) loaded offline at 390 px. All four histories were reachable. Three older-format controls showed no claim labels.

Observed Both direct links at `e61dd19` opened the English writing example. The four stops alone did not show what waiting looked like.

Decision Pair the approval checkpoint with its own stop. Count that room once and keep separate examples for the other three outcomes.

Retest The [four-way replay](evidence/README.md#where-did-the-retest-stop) opened from both desks, worked offline and retained the moment across language changes. All four scripted rooms lack a confirmed retest.

Gap These checks verify the display. Independent comprehension, two operators and the priced paired and mixed Jev comparisons remain unverified.

Observed The guided comparison named the alternatives. The offline observer had no single example for these retest decisions.

Decision Add one timed opening per moment. Keep the scoring guide private and keep the two checkpoints separate.

Retest [Eight offline examples](evidence/README.md#can-the-reader-tell-approval-from-a-stop-without-seeing-the-alternatives) worked in both languages. Moving selection above import instructions fixed the narrow English layout. Duplicate exports counted once and an incompatible checklist was rejected.

Gap No first-time reader has tried these cases. Independent operation and the priced Jev comparisons remain outstanding.

Observed At `b39796d`, readers at 320 × 680 could see a decision but had to scroll to identify the challenger and the failed test.

Decision Keep the full timeline. Name both contributors and the first launch observation alongside the retest state.

Retest [All 25 views](evidence/README.md#which-evidence-fits-on-a-small-phone) showed the evidence without scrolling, including the reverse order. Previously ten did not.

Gap Emulated viewports cannot establish comprehension. First-time readers, two independent operators and the priced paired and mixed Jev comparisons remain outstanding.

Retest A requested browser minimum left text at 14 px. With 22 px verified in the test tab, all ten keyboard passes preserved the evidence and timer while scrolling.

Observed The completed reader showed 30.0 seconds for both a qualifying first reading and a late one. Hint and interruption totals could overlap.

Decision Keep the existing limit. Show measured milliseconds and each combination of reasons once alongside the included count.

Retest [Six synthetic readings per language](evidence/README.md#which-first-readings-count) preserved all omissions. Each set retained two eligible records and explained four exclusions, including one interrupted reading with a hint.

Gap No independent reader or operator participated. The matched Jev work still needs permitted access and known rates.

Observed A one-millisecond timestamp change and a reversed trial order both produced the same repeated-set headline as a matching reviewed copy.

Decision Verify both packets and compare every original field. Show one read-only set for a match and keep mismatches separate.

Retest The [offline owner pages](evidence/README.md#does-the-reviewed-file-belong-to-this-original) accepted either selection order. They located timestamp, ordering, feedback and length differences and retained both original objections. Invalid input cleared the result.

Gap Matching records cannot prove independent operation or actual charges. The independent reader, two-operator exercise and permitted, priced Jev comparisons remain open.

Retest Zero-allowance plans listed the local ZCode model. No positive flat Jev rate was configured. Simulated HTTP 451 stopped the paired and mixed runs with two and one unanswered decisions respectively. Both kept the attempted calls and withheld savings. No upstream decision was requested.

Observed Both rejected comparisons retained unknown savings but the checker accepted an impossible status and dropped fields.

Decision Validate failure counts against both backends, require explicit unknown amounts and reconcile numeric estimates before reading summary claims.

Retest [Six replay variants per comparison](evidence/README.md#can-an-incomplete-comparison-lose-its-failure-evidence) retained both genuine simulated interruptions and rejected every altered report. History rejection and malformed-response controls also ran offline.

Gap Consistency checks cannot authenticate a provider response. No live Jev comparison, independent owner review or first-time reader score is available.

Observed A forced wake on a rejected mixed decision earned one citation, and the checker accepted another row after the rejection.

Decision Require an incomplete decision to be uncertain and terminal. Check the attempted route before reading the archive or accepting a finding.

Retest [Four offline variants](evidence/README.md#can-an-interrupted-decision-still-earn-a-citation) preserved the actual interruption and an earlier prefix. The extra row and changed decision failed. The incomplete wake caused no lookup.

Gap The controls cannot establish benefit at equal quality or replace a permitted live comparison. Independent owners and readers remain unavailable.

Observed A fallback uncertain label after a failed or absent history request matched the key for a disputed case and increased the correct count.

Decision Require response coverage before scoring the decision, including disputed cases. Preserve attempted calls and reads.

Retest The [first disputed history case](evidence/README.md#did-an-absent-answer-earn-dispute-credit) only credited a completed on-time answer. No variant earned an additional citation or a saving.

Gap A simulated interruption cannot replace live paired and mixed prices or observations by independent owners.

Observed At 63761d6 a normal Pi stream stop with extra words produced a completed receipt and the same fallback as an explicit conflict decision.

Decision Require one valid final choice. Display reviewer, route, elapsed time and outcome for each disagreement. Keep the direct control separate from the priced three-route comparison.

Retest [Direct history](evidence/README.md#who-recognized-the-disagreement) retained all four conflicts on both routes. Each returned 16 supported findings from 24 cases. Simulated malformed, interrupted and late responses earned no conflict credit.

Gap Equal results on structured synthetic records give no reason to prefer paid inference. The escalation test remains simulated. Jev access, matched prices, independent owners and readers remain outstanding.

Observed At aedf5d4 the reader lacked both histories. A list of final statuses alone cannot distinguish a correction from an independent observation.

Decision Pair the same two statuses by author and explicit correction. Show the reviewer, usable citation or open conflict and measured time for each route.

Retest [Offline replay](evidence/README.md#can-a-second-report-replace-the-first) displayed four pairs in both languages. Swapping the reviewers kept all four conflicts open. No new inference was needed.

Gap Browser automation cannot establish that a new reader understands the difference. A single model playing both roles gives no independent owner evidence.

Observed Treating one author's withdrawal as the next moment of the original disagreement would change the statuses of both earlier reports in every case.

Decision Show four independent histories with the withdrawn source and any surviving or newly obtained evidence. Preserve the distinction between reading an archive and finding support.

Retest [Withdrawal examples](evidence/README.md#which-source-survived-withdrawal) kept 12 of 16 findings per route. Four lookups supplied no usable replacement. Both member orders excluded withdrawn evidence.

Gap The rehearsed histories do not establish comprehension or how independently operated agents would resolve a live dispute.

Observed At 86473c4 an empty reply reproduced a withdrawn-source case. Skipping all four corresponding reads on the simulated escalation route preserved its comparison verdict.

Decision Record a bounded archive reply and the member's refusal separately. Keep earlier results unobserved. Suppress savings when required reads or refusals are missing.

Retest [Archive replies](evidence/README.md#what-did-the-archive-return) showed four refusals each under direct and selective review. A late, empty, failed or unobserved lookup supplied no refusal credit. Both offline readers kept the separate local check distinct from earlier model results.

Gap The replay establishes synthetic source handling only. Real operator review, first-time comprehension and a permitted priced Jev comparison remain outstanding.

Observed A different source carrying the expected status put a synthetic private marker in 40 of 96 history rows.

Decision Limit the synthetic benchmark to its exact public archive replies. Count every unexpected reply and retain its launch without copying its contents.

Retest [Source substitution](evidence/README.md#what-did-the-archive-return) retained all 68 local and 60 simulated comparison reads. No marker reached a result. The unchanged normal cases still produced 16 supported findings per current-evidence policy.

Gap These local trials do not demonstrate independent operation or a live cost advantage.

Observed At 8745726 a successor connection could share its predecessor's unfinished private read. A throwing reader also interrupted a separate client's voluntary attempt.

Decision Drop the pending result on close or replacement. Preserve the spent read on that binding. Translate private reader exceptions into refusals.

Retest [Two restricted clients](evidence/README.md#can-another-client-continue-after-a-failed-read) recovered four of eight fault cases and withheld four. Both orders kept private text out of the pipes. The 96 ordinary rooms reproduced their prior results.

Gap The history route uses restricted local test clients. Their authenticated bindings do not prove independent operators. The installed-agent path still needs separate checks for interruption during work.

Observed Installed receipt tests stopped before the second approval. The existing interrupted public invitation used scripted devices and a different retest author.

Decision Check an active retest by the original challenger on both installed clients. Have the writer withdraw after dispatch. Compare both devices, the requester and the saved review.

Retest [Six installed rehearsals](evidence/README.md#what-remains-when-the-writer-stops-an-active-retest) retained run/42 and one unresolved retest. Both owner pages showed the review within five seconds. The retained downloads reopened in both languages after the services exited.

Gap Two installed processes with scripted decisions and an intentionally missing callback cannot establish human understanding, independent ownership or live model quality.

Observed The cancellation test discarded a pending callback. It did not cover an already completed browser check whose answer arrived after withdrawal. The requester had to compare two downloads manually.

Decision Compare the displayed public steps with one fresh room report on request. Retain the original review on disagreement or loss. Deliver a completed retest only after the offline copy exists.

Retest [Both installed orders](evidence/README.md#does-a-late-browser-result-change-the-stopped-review) retained the first failure and one unresolved retest after the delayed success. No launch repeated and no delivery was credited. Both offline copies reopened after shutdown.

Gap A matching report cannot authenticate an offline file. In a narrow review the heading alone leaves which check is unresolved ambiguous. These rehearsals used scripted decisions on one Mac.

Observed The saved retest at 149f970 said “Result unresolved” in its heading. The same heading appeared when there was no first result at all.

Decision Name the missing result in the heading and the requester’s stop notice. Keep an unstarted check distinct from an interrupted one.

Retest [Four interruptions](evidence/README.md#which-result-is-missing) distinguished two first-launch cases and two late retests. Both installed role orders retained run/42 on all four views. Reopened copies named the retest in both languages.

Gap These checks cover displayed text. They do not measure a reader’s interpretation or compare independent operators.

Observed At 1c7c940 the same generic warning covered a changed draft author and a missing checker. It gave no indication which action to verify.

Decision If one attribution differs, name the action and its original contributor. If several fields disagree, retain a general warning. Never render replacement values from the report.

Retest [Changed contributor reports](evidence/README.md#which-contribution-needs-verification) covered each of four roles in both languages. A conflicting delivery count or two changed contributors kept the general warning. The original downloads remained unchanged.

Gap The comparison used simulated clients and controlled report changes. It cannot judge which record is correct. One reverse-order attempt timed out before the second approval appeared. Both isolated retries passed. The cause is unknown.

Observed A pending comparison blocked a language switch. Under simultaneous offline and browser load, the second approval also timed out in the other role order. One first check had completed its recovery probe but had not finished closing Chrome.

Decision Let a comparison lock only its own button. Ignore results for detached views. Record browser milestones and approval timings, including incomplete attempts. Preserve cleanup and existing deadlines.

Retest [Four delayed comparisons](evidence/README.md#can-a-requester-leave-a-comparison) allowed language changes and clearance within 65 ms. [Thirteen of eighteen device rooms](evidence/README.md#where-did-the-second-approval-wait) completed their intended stop. Both orders passed without simultaneous offline work.

Gap Under load, four second approvals timed out and one retest exceeded the room limit. Closing the context early and limiting offline workers did not eliminate stalls. The earlier full development acceptance took 398,449 ms against a 300,000 ms archive gate.

Retest [Both installed role orders](evidence/README.md#can-both-archives-reproduce-the-linked-room-review) showed the second approval within 3,300 ms. Both owners saw the stop within 878 ms. Neither late return changed the result.

Gap The installed pair used scripted choices on one Mac. Independent operators, first-time readers and the matched, priced Jev comparison remain outstanding. The cause of the earlier intermittent stalls is unknown.

Observed In both languages a locally saved approval left the requester showing that the owner still needed to approve.

Decision Describe only what reached the room. If the owner has signed, check delivery. Keep withdrawal available.

Retest [Both missing items](evidence/README.md#what-was-missing-when-the-checker-stopped) allowed withdrawal in both member orders with simulated and installed clients. All eight stopped rooms kept their original reports after late delivery. Only a confirmed first failure led to an objection.

Gap Scripted decisions on one Mac do not establish what independent readers understand. The late returns came after withdrawal.

Observed Ordinary delivery worked in both orders. The first two manual trials stopped before submission because the test expected a disconnect button during an active check.

Decision Verify the connection on both pages. Compare the saved reply locally, then count signatures, submissions and launches while the folder catches up.

Retest [Four recovered replies](evidence/README.md#can-the-same-approval-launch-two-retests) each produced one retest. All four retained the original objection. The four ordinary controls and four recovered rooms each reached local acceptance.

Gap The late copy arrived after dispatch. These one-Mac exercises used scripted decisions and controlled folder timing.

Observed A folder copy arriving during manual review left the reply intact. Changing languages then moved the selection to the end of the code in both member orders.

Decision Preserve the selection range and direction on a language change. Keep the same request and original deadline.

Retest [Four early copies](evidence/README.md#can-a-requester-keep-their-place-in-a-signed-reply) preserved the edit, allowed withdrawal and started one retest only on explicit submission. Each retained the objection and required local acceptance.

Gap The check used a valid reply before expiry. It does not cover withdrawal while the requester is editing.

Observed The requester can keep a signed reply selected while the checker withdraws. One unrelated outgoing withdrawal rehearsal timed out before enrollment. The setup label covered several steps.

Decision Check the stopped form before and after delivery and language changes. Record the specific setup operation on interruption. Keep only fixed labels in archive errors.

Retest [Four selected replies](evidence/README.md#can-a-stop-clear-a-selected-code) disappeared from the requester form on withdrawal. No retest started. [Two outgoing checker retries](evidence/README.md#where-did-the-stopped-room-time-out) passed.

Gap The original setup timeout is unexplained. The next run reached the outgoing checker's receipt but timed out on a different room after binding the first browser fixture. An isolated retry passed. Form checks cover visible controls and recorded actions only. Independent operators and reader trials remain outstanding.

Retest The [unchanged development run](evidence/README.md#where-did-the-stopped-room-time-out) passed all 719 tests including both previous interruptions. Keep both timeouts open for investigation if they recur.

Observed Both requester pages still offered old codes after showing expiry. Between clock updates the copy button could also write the old request to a test clipboard.

Decision Close the form for that request and check the deadline at the moment of copying or submitting. Explain the device clock separately from the room report. Preserve withdrawal.

Retest [Two real retest deadlines and two late first replies](evidence/README.md#what-if-the-reply-expires-during-review) led to no extra launches. The retest rooms retained the first objection and could still withdraw.

Gap The two installed clients used scripted decisions. The test read the two moments separately. We have no independent evidence that a reader can distinguish expiry from withdrawal.

Observed Four altered copies of accepted outcomes still counted as verified after adding a contradictory expiry. Four withdrawal copies with the added marker also loaded. A separate ordinary device trial stalled after the retest dispatch.

Decision Require expiry to describe an unlaunched check in an open room or a corresponding failed reply. Show which permission expired. Record browser milestones separately in ordinary device trials.

Retest [All eight conflicts](evidence/README.md#can-an-expired-check-count-as-a-delivery) were rejected. All 160 original reports loaded. Both saved pairs retained run/42 and identified withdrawal only in the later copy. The isolated ordinary run passed.

Observed The first page did not become ready in two further runs within a full suite. Both cases passed in the next suite, but a separate cancelled folder case kept its worker alive.

Decision Register the folder server and browser for cleanup before opening pages. Keep approval and test deadlines unchanged.

Retest The [deliberate cancellation](evidence/README.md#what-if-the-reply-expires-during-review) disconnected Chrome. The isolated folder retry completed both checks.

Gap These records cannot authenticate the source or establish which person operated each device. The intermittent delay has no confirmed cause. Independent operators and a priced, authorized Jev comparison remain outstanding.

Observed Two saves of a single room and two independent withdrawals both produced two launches and eight decisions in the file totals. Neither raised the repeated case warning.

Decision Name the unit in the totals. Let the requester inspect two numbered records, keep every outcome in the download and replace the selection explicitly.

Retest [Eight offline comparisons](evidence/README.md#do-two-files-mean-two-rooms) showed both explanations and the file warning. Choosing rows nine and ten survived a language change without changing the exported order.

Gap Anonymous files cannot establish which checks belong to distinct rooms. The reader must still reconcile saved copies against the original attempts.

Observed A recipient who received only the saved set saw a room count and could not compare two rows. The same run reference also appeared twice within one story.

Decision Show the recorded positions and both reasons. Keep the shared citation on the check and the objection. Ship a [two-moment example](acceptance.md#compare-expiry-with-withdrawal) with the offline kit.

Retest [The recipient comparison](evidence/README.md#can-a-recipient-check-both-moments-without-the-original-files) kept both disputed rows and the existing selections across languages. Both example pages showed one check and one challenge citing the same result. The imported set replaced the example.

Gap The example explains the answer. It cannot measure what someone knew on first sight. Separate owners, authorized priced comparisons and independent readers are still needed.

Observed The guided pair gave away the repeated launch count. None of eight standalone examples could score the two saves.

Decision Offer one room in either member order. Ask a neutral question and let an observer code six points only after the explanation.

Gap The first browser assertions missed the end of the English status card at 320 by 680. Mixed viewport heights also invalidated a positional test assumption.

Retest [Both timed examples](evidence/README.md#can-the-observer-score-a-repeated-citation-before-explaining-it) fit all twelve layouts. Four scripted observer sessions retained mistakes and omissions without adding attempts for repeated downloads. No human comprehension has been measured.

Observed The reader loaded twenty contradictory stop records. Four counted as verified. The CLI returned an incomplete-set status but still produced a packet.

Decision Reject contradictions before counting outcomes. Require the recorded scope to have been pending. Preserve admission withdrawals that do not identify a pending check.

Retest [All 28 conflicting inputs](evidence/README.md#can-an-accepted-outcome-also-claim-a-pre-launch-stop) failed. All 164 controls loaded. Eight signed rooms preserved the first check and refused the late retest approval.

Gap A rejected selection does not yet tell a requester which original record to check. The validation cannot establish who operated a device.

Observed Both reader languages rejected a bad second outcome without telling the requester which file to check.

Decision Locate the first invalid position in the browser's selection order. Keep names and parser errors out of the warning. Explain mixed formats separately.

Retest [Eight 100-file selections](evidence/README.md#which-file-should-the-requester-check) identified the correct position, including a delayed earlier failure. Oversized selections read no contents. All six focused browser cases passed.

Gap A file number cannot establish that the original source is authentic. An operator must resolve the discrepancy without dropping attempts.

Observed A single rejected set pointed both readers to file one of one even when a specific room contradicted its recorded outcome.

Decision Identify the first invalid row in original order. Distinguish inconsistent totals, changed records or order and a failed review. Keep unknown input generic.

Retest [Both exported pages](evidence/README.md#which-row-in-the-set-failed-verification) located all four checks offline within 67 ms. The five focused tests and 611 offline checks passed.

Gap These are automated consistency checks. They cannot establish the source of a discrepancy or a first-time reader's interpretation.

Retest [Both clean exports](evidence/README.md#did-both-runtimes-finish-the-signing-rehearsal) exercised the updated reader. Node 22 required a second attempt.

Gap First-time readers and independent operators are still unavailable. A successful scripted run cannot show whether an operator finds the original room from a row number.

Observed A row number could point to the wrong room when a new selection reordered the files. The first lookup also treated an exact pair as a single original.

Decision Compare every separately validated room in selection order or use one intact set. Show just the corresponding new record, with the source of the amount. Keep the rejected set closed.

Retest [Eight offline browser cases](evidence/README.md#can-a-recipient-find-a-room-after-a-rejected-import) passed. The fourth and tenth records survived language switches. A delayed read did not restore a cleared room.

Gap A digest cannot authenticate the sender. The recorded simulations measure neither human comprehension nor independent operator behavior.

Observed Opening a reader file directly began the timed exercise. A requester needed a URL fragment to see the two-client invitation recording.

Decision Give the guided collaboration its own English and Chinese files. Separate model decisions on fixed wording from the agents' actual writing in another experiment.

Retest [Both offline pages](evidence/README.md#can-a-requester-open-the-collaboration-directly) opened in at most 52 ms in the final focused run. All eight browser cases passed.

Gap A direct entry removes setup steps. No independent reader has yet explained which words were fixed or why first use required a connection.

Observed The guided recording named the volunteers but did not consistently pair their commitments with approval and dispatch.

Decision Show first use beside the retest. Keep automated permission separate from volunteering and leave an unobserved result open.

Retest [Ten offline browser cases](evidence/README.md#who-approved-each-recorded-check) passed twice after the change, including a pause before invitation, a stopped claim and a missing receipt after launch. Full local acceptance passed all 737 checks in 266.7 s.

Gap The built-in exercises have a known signing policy. A saved room may have less evidence. No independent owner or first-time reader has assessed the change.

Observed Opening a pending room correctly cleared the guided permissions, but the saved view gave no warning that a signature might already exist.

Decision Name the owner through the public claim and recommend checking delivery before asking again. Use the recorded expiry state.

Retest [Ten offline cases and four scripted approval cases](evidence/README.md#should-the-requester-ask-the-owner-again) passed. Expiry, withdrawal and an unresolved dispatch each showed different next steps.

Gap A saved file cannot confirm delivery after export. Actual operator actions and reader comprehension remain unmeasured.

Retest [Both clean exports](evidence/README.md#did-the-two-clean-exports-preserve-the-guided-and-saved-views) of ba7c84e reproduced every page and passed ten browser checks each.

Gap Browser automation cannot establish which advice a new reader acts on or whether two owners operate independently.

Observed On both pages the saved view called a test unclaimed when the file only established a public invitation with no launch.

Decision Preserve explicit empty claims. With absent history, keep the check visible and leave the volunteer unknown. An unnamed pending signature still needs a delivery check.

Retest [All ten offline cases](evidence/README.md#does-a-missing-claim-mean-nobody-volunteered) passed, including both enrollment orders and a known claim without contributor credits.

Gap The original room may contain more evidence than a download. The saved view cannot establish who signed or how a new reader interpreted the missing name.

Retest [Both file orders](evidence/README.md#can-a-second-file-change-who-gets-credit) in both languages kept the later volunteer separate from an earlier unnamed claim.

Gap A reviewer may not know that two files repeat the same launch. Record order and timestamps alone cannot establish room identity.

Observed Two snapshots of one room can count the same launch and simulated price twice.

Decision Keep the file count and duplicate warning visible. Select only the final record once the room identity is known.

Retest [Eight selections](evidence/README.md#can-two-snapshots-look-like-two-launches) retained the warning in both orders, showed one launch for the last file and left a missing price unknown.

Gap A warning cannot establish whether an independent operator will count the original attempt correctly.

Observed A recipient working from a packet alone could see the price warning without knowing which original records required checking.

Decision Keep the total unknown. Group each missing price and any disputed receipt under its original row with usage evidence. Require complete prices before recording a review.

Retest [Both orders](evidence/README.md#which-rows-are-missing-a-price) showed both gaps and one dispute. The English and Chinese controls retained open rows on language change.

Gap A missing match establishes neither a bill nor the identity of the payer. The comparison still requires confirmed prices and independent owners.

Retest [The mixed packet](evidence/README.md#which-rows-are-missing-a-price) showed undisclosed device usage on row 8 and a separate simulated estimate. No review was enabled.

Gap The fixture measures displayed usage only. The priced Jev and Pi comparison still needs account access and verified rates.

Observed The old review failed correctly when transplanted to a changed packet. A recipient still had to find and compare two groups to understand the pricing difference.

Decision Show the original and reviewed usage at the first differing row when its work and price source match. Leave other differences generic and keep the two sets separate.

Retest [Both file orders](evidence/README.md#can-the-reviewer-see-what-changed-after-a-usage-lookup) showed three versus four matches and a changed estimate. The CLI rejected both mismatches.

Gap These synthetic controls establish review consistency only. An actual comparison needs verified rates and two independent operators.

Observed A corrected row showed its new price without explaining how an attempt with no delivery affects a later result.

Decision Pair each estimate with its own configuration's attempt and delivery counts. Withhold that attribution if more rows differ.

Retest [The withdrawal controls](evidence/README.md#does-withdrawal-change-the-cost-of-a-later-delivery) kept the cost with zero, one or two deliveries. Incomplete prices stayed unknown.

Gap The measurements use synthetic prices. Independent operators, unaided readers and a matched live comparison are outstanding.

Observed A Chrome directory notification arrived while the invitation file was still empty. Waking only the reader also took longer overall in the first paired room run.

Decision Coalesce notifications for expected files and validate the saved contents. Offer new envelopes on fresh room responses and retain periodic reads.

Retest [Both signer orders](evidence/README.md#how-soon-can-a-signer-see-an-invitation) saw the invitation in 34 and 33 ms in the notification probe. All six scripted rooms completed exactly two checks each.

Gap These temporary directories do not measure external synchronization, independent consent or actual charges.

Observed A withdrawal in row three left a second price correction in row ten unlocated.

Decision Let the requester choose a changed position in saved order. Show the two outcomes instead of comparing prices when the work or feedback differs.

Retest [Both file orders](evidence/README.md#which-two-rows-changed) kept row ten selected across language changes. The reader separated the two estimates and withheld both when feedback changed.

Gap The controls are synthetic. First-time reader comprehension remains untested.

Observed The release examples made distinct members look like one assigned team. In a neighborhood simulation a schedule change also cleared the cyclist's explicit refusal.

Decision Start with three owners who have different interests. Let the merchant initiate an offer, keep route details private and preserve a refusal when another owner revises the schedule.

Retest [After Hours](evidence/README.md#can-a-theater-reopen-a-cyclists-refusal) passed three rule checks and the bilingual browser exercise. Returning to the original show time requires fresh consent after an invalidated offer.

Gap This is one local rule simulation. Independent agents, reader comprehension and the live comparison are still outstanding.

Observed The [connected trials](evidence/README.md#what-survived-the-lost-reply) concerned release checks. The earlier handoff began with independent operators and model pricing, leaving no personal workflow to try first.

Decision Follow the [personal edition sequence](../ROADMAP.md#from-a-personal-decision-to-a-community). Review 6A alone, then 6B with the same owner. Keep all two-owner and pricing criteria for 6C.

Retest The progress report now starts with the one-client schedule case. This checks the order of work only.

Gap No connected client has yet demonstrated the personal schedule workflow. The neighborhood simulation and release-note trials cannot establish it.

Observed The [first personal run](evidence/README.md#which-train-can-i-catch) verified one of four cases. The driver mistook an old answer for the current result and lost its popup before restart.

Decision Wait for the new request, compare both times with the timetable and reopen on a fresh page. Reject a wrong or late reply. Keep access in memory and bind revocation to the current grant.

Retest Hermes and OpenClaw each verified four of four live cases independently, including the last possible connection and a one-minute miss. Decline, revocation and restart triggered no extra submission. Including the interrupted run, nine of twelve checks were verified.

Observed For the 6B receiving side, the [offline control](../test/personal.test.ts) supplied a sample calendar entry with a private note. The desk rejected the whole entry before calling the model. Two manual time updates passed. The later prompt contained neither the earlier finish nor the note, and the earlier revision could not be reused.

Gap A manual finish time bypasses the calendar agent. Separate client runs cannot establish that sharing is limited, current or revocable. Independent owners remain deferred.

Next 6B · Keep the single-client path. Pass only an approved finish time from a calendar agent to the same owner's travel agent. Test a changed time, private note, withdrawal and disconnect against the [single-agent baseline](evidence/README.md#which-train-can-i-catch).

Deferred to 6C · Ask readers who initiated the neighborhood request, who may decline it and whether the agreement proves delivery. Check if a reviewer can locate a row moved within a set without claiming two similar records belong to the same room. Test [one invitation outcome](acceptance.md#reviewing-one-invitation-outcome) per new reader before showing a walkthrough. Check whether they attribute a pause to a refusal or an unclaimed test to a failed launch. Use the [anonymous observer screen](acceptance.md#running-the-30-second-review). Apply the [reader standard](acceptance.md#what-to-show-in-a-collaboration-review). Test the [30-second protocol](acceptance.md#what-a-first-time-requester-should-be-able-to-explain) with independent readers in both languages. Ask why one initial draft drew an objection, what changed in the other, and why the interrupted revision remains open. Compare the pending and stopped copies of the same room. Include the [Atlas and Flora questions](acceptance.md#when-does-the-requester-need-another-check). Record the first incorrect inference and repeat after correcting the display.

## Stage 7 · Continuity

Question Does prior experience improve decisions on a new problem beyond what a fresh member can achieve with direct evidence?

Observed The [four-condition probe](evidence/README.md) found 6/6 correct with retention and 6/6 with direct lookup. Fresh and forgotten results varied. One response was incomplete.

Gap The fixtures supplied the candidate methods and retrieval policy. Independent skill acquisition is unproven. One live judgment remains incomplete.

Decision Evaluate method selection with equal source access. Maintain the broader continuity and consent checks.

Retest In [40 offline trials](evidence/2026-12-26-revisions.json), each policy checking the cited revision verified 8/8 findings without repeated work. Blind reuse missed two checks and repeated two. Each policy spent 28 launches across both sessions. An audit accepted a copy of the earlier live report with the incomplete case removed everywhere. Checking the full case list now rejects that copy. Retained methods were tested on [new exports](evidence/README.md#when-does-remembering-a-method-help). Recalling the previous successful parser reduced total attempts from 96 to 90 but increased attempts after a change from 24 to 30. Direct header inspection used 72 parses and 24 header checks. Fallback preserved all 24 verified findings. Stopping after a failed old method missed six gaps. Handling quoted headers reproduced the counts and citations. No model calls were made.

A [changed snapshot](evidence/README.md#can-a-familiar-pass-hide-a-new-failure) exposed a false pass from matching operation, revision and target across sessions. Binding the evidence to its snapshot preserved 4/4 answers after retention, forgetting, fresh start or direct lookup. Each used four reads. Blind reuse supplied four obsolete citations and two wrong statuses. This measures evidence freshness. A learning advantage remains unproven.

Observed The original per-thread store had no common record. An initial attempt at sharing let an older host erase the purpose link on its next write.

Decision Require a distinct checkpoint format and an explicit, roster-bound organization. Keep public evidence with its original thread. Make sharing an explicit grant. Order practices by later goals since cited use and retain each reservation.

Retest Both [founder departure orders](evidence/README.md#what-survives-the-founder) preserved the accepted first draft, purpose, original payer and objection. The older reader rejected the new format and updated ordinary rooms. No inherited permission started a new task.

Gap The owners are synthetic. A shared account has a fixed audience of participating rooms and a fixed owner roster. Voluntary Gatherings and practice retirement remain untested. The earlier live transfer judgment remains incomplete.

Observed The direct account path exposed a reservation immediately. A separate discussion was unavailable.

Decision Keep Gathering statements out of the work view and account. Let any two willing members publish one exact joint reservation, with explicit grants and a final transactional check of the original author's authority.

Retest The [12 cases](evidence/README.md#can-a-gathering-end-without-an-outcome) retained both speakers' identical concerns. Ten withheld publication. Both confirmed outcomes survived another restart and a retry without duplication.

Gap Gathering history remains in trusted local storage. Proposals have no automatic deadline. Practice retirement, a personal Space Profile and the earlier incomplete transfer judgment remain open. Stage 6 still requires independent owners and authorized pricing.

Observed A reservation preserved a newcomer's dissent but the earlier account could not record a retirement. Its reader also recorded use after a new host retired the practice.

Decision Trial explicit assent by every current member before retiring or restoring a practice. Bind the review to its evidence, prior decision and membership generations. Preserve the full history and keep Gathering attendance separate. Require compatible readers.

Retest [Sixteen controls and one receipt case](evidence/README.md#can-the-group-retire-a-practice-without-losing-dissent) preserved the original evidence. Two retirements and restorations survived retry. Eight proposals went stale, two were withdrawn and four stayed pending. A new receipt required fresh assent.

Gap The prototype uses owner plus name for cross-thread identity and an experimental unanimity rule. Space Profile refresh, private beliefs, interpretation of collective mood and one live transfer judgment remain open. The Stage 6 prerequisites are unchanged.

Observed The work view lacked selected capability information. The first private refresh continued into exploration when an owner revoked the member during the skills lookup.

Decision Separate explicit, revocable capability counts from the private profile. Read authorization again after private lookup. Keep practice beliefs and window consumption out of the automatic memory snapshot.

Retest Both [coverage orders](evidence/README.md#does-coverage-change-a-members-options) preserved the testing gap and exposed a documentation option. Five focused tests covered disclosure, revocation, private belief and bounded exploration. No extra work was assigned.

Gap These are rule-based options in one thread, with a trusted owner-side window. The product still needs a contested interpretation of collective mood. The live transfer gap and Stage 6 costs remain open.

Observed The earlier shared account could preserve a disputed practice but could not represent a contested interpretation of the team's response.

Decision Store a member's explicit interpretation separately from the observations and objections. Use the original operation's fixture identity and count each thread-local receipt once.

Retest [Both orders](evidence/README.md#do-repeated-failures-establish-a-collective-mood) retained three distinct failures and a challenge after restart. Duplicate citations, altered subjects and a shared-fixture claim about different setups were refused.

Gap The observation protocol supports a limited set of local sandbox receipts. No independent transfer advantage is proven. A live transfer matrix still has one incomplete judgment. Fresh live comparison needs authorized inference.

Observed The [scenario audit](continuity-review.md) identified a missing direct check of repeated volunteers and support method reuse. A disposable null-model transfer report with no matched charges passed the previous verification gate.

Decision Add the cross-space test and check live provenance, token totals and one matched price per request. Keep the previously incomplete attempt in the record and distinguish offline controls from measured transfer.

Retest Both [repeated volunteers](evidence/README.md#can-past-work-or-an-offline-control-count-as-agreement) kept the fourth check unassigned. The original index mapped 34 scenario titles to test references. The offline control and the incomplete historical report cannot qualify.

Gap The Atlas forgotten condition in the four-way live comparison was incomplete. Repeating that comparison requires authorized live inference and matched usage estimates. No claim of independent learning follows from the local exercises.

Observed The original transfer runner continued after incomplete inference and its reviewer required a full matrix to preserve any result.

Decision Allow explicitly interrupted prefixes for failure review only. Require a terminal failure, the original case order and no earlier incomplete attempt.

Retest [Truncated transfer controls](evidence/README.md#can-transfer-stop-at-a-failed-call) preserved failed charges without establishing transfer. The historical comparison remains unchanged.

Gap The complete live matrix and matched prices still require separate authorization.

Observed The authorized ZCode run hit the 128-token ceiling on Atlas. Raising it to 1024 and then selecting low effort left two independent timeouts on Reed. All three interruptions remain separate.

Decision Record the output ceiling and optional effort, stop at the first incomplete response and retain the unchanged 15-second deadline. Review each attempt with the original key and include cached tokens when matching usage.

Retest The [complete comparison](evidence/README.md#did-all-transfer-judgments-finish) matched 24 of 24 model estimates with no fallback. Fifteen judgments were correct. The historical failure and three interrupted rounds could not pass the gate. All 35 [continuity cases](continuity-review.md) have a matching test reference. The stale revision and full transfer checks passed.

Retest The clean Node 22 archive at `1197d40` passed 492 unit and integration tests, 41 CLI tests, 52 browser tests and four prior-host checks. All 35 indexed titles and executable paths were checked. The verified scope is the measured four-way comparison and local continuity scenarios.

Gap Six synthetic tasks do not establish autonomous learning. Identical retained and lookup inputs produced different decisions for Amber. Two earlier timeout prices remain unknown.

Next Retain fresh and direct lookup as controls in future comparisons. Check any proposed new task family against the unchanged stale-evidence and private-memory boundaries.

## Stage 8 · Release

Question Can a new installation reproduce the supported behavior and recover from a failed upgrade without repeating an effect?

Observed An [older host](evidence/README.md#can-an-older-installation-recover-before-cutover) accepted a use after retirement. A first copy-based upgrade also recreated a missing review table, losing decisions.

Decision Use a separate format marker on both the room and organization. Upgrade only a stopped database into a new directory. Reject missing review storage and publish the ready filename only after validation.

Retest The [previous host](evidence/README.md#can-an-older-installation-recover-before-cutover) recovered both payer orders after interruption. The upgraded and rollback paths agreed on the operation, charges, citations and accepted version.

Gap This covers a simulated local receiver and rollback before new work. The supported platform matrix, clean release installation, reporting route and release notes still require review.

Observed The first npm attempt could not resolve the minimum platform binary. The public repository's GitHub private vulnerability reporting switch was disabled at review.

Decision Check the minimum runtime's distribution archive against its published checksum and use a clean tracked export for each installation. List tested configurations and deployment boundaries in the [draft release notes](release-readiness.md).

Retest Both [clean exports](evidence/README.md#clean-installation-matrix) passed 390 checks without skips. Both browser checks failed with a deliberately missing executable. Both Git-backed upgrade checks passed all four cases.

Gap Release checks cover one macOS arm64 machine. A verified private reporting route and a rerun at the release revision remain necessary. Neither live collaboration nor continuity has exited.

Observed A successful test command can omit platform coverage. The previous manual export had no repeatable file audit tied to its test results.

Decision Build from committed HEAD and verify extracted files against Git. Require full acceptance and prior-version summaries in an isolated temporary installation. Keep generated archives local.

Retest The [pilot archive](evidence/README.md#can-a-clean-source-archive-lose-a-check) passed 401 acceptance checks and four prior-host checks. Synthetic skipped summaries, local state and fake credential markers failed the new controls.

Gap The pilot predates the final file checks. Release still requires both live stages, a confirmed private reporting route and identical tested source on the supported configurations.

Observed The two archives of the same revision had the same SHA-256. The subsequent enrollment change requires another fresh export. GitHub private vulnerability reporting still returned disabled.

Decision Keep generated summaries with the exact source they test. Require a working confidential contact and both live reviews before any release.

Retest The [archive comparison](evidence/README.md#can-a-clean-source-archive-lose-a-check) passed all 403 acceptance checks plus four prior-host checks per runtime on the same 348 files. No skips occurred.

Gap A verified private reporting route, the Stage 6 and 7 live evidence and a reviewed release revision are outstanding. The installation results cover one macOS arm64 machine.

Observed The status command reported that no independent stage remained solely because the last three rows were blocked. A linked release review marked verified also passed sequencing with both live stages blocked.

Decision Report the recorded status without inferring that work is exhausted. Enforce the two live prerequisites at release verification while allowing independent preparation.

Retest The [sequence check](evidence/README.md#can-release-verification-skip-the-live-reviews) rejected five premature release decisions. Independent preparation and the fully verified control passed.

Gap Independent owners, authorized metering and the incomplete transfer comparison still block the live reviews. The private reporting route and release revision remain unconfirmed.

Observed The earlier release matrix predated owner-device checks. An installed test could finish its work but hang in browser cleanup.

Decision Repeat the offline source rehearsal for the corrected launcher and compare the complete archives. Check the private reporting route without changing repository settings.

Retest The [installed checkpoint](evidence/README.md#can-the-installed-device-checkpoint-be-reproduced) passed 536 acceptance and four prior-host checks per runtime with identical source. Private vulnerability reporting remained disabled.

Gap The two live milestones, confirmed reporting route and a reviewed release revision remain outstanding.

Observed The installed checkpoint omitted transfer interruption tests. The repository still had private vulnerability reporting disabled during the new read-only check.

Decision Rebuild the same committed revision in both environments, keep the previous 300 second limit and verify the extracted file list and retained reports.

Retest The [transfer checkpoint](evidence/README.md#can-a-clean-archive-reproduce-the-folder-handoff) matched across 414 files and passed 544 acceptance and four prior-host checks on each runtime without skips.

Gap Both runs used one Mac. The live reviews, a verified reporting route and a reviewed release revision remain open.

Observed The expanded owner suite changed the source manifest and reduced the margin to the release acceptance deadline. A read-only GitHub check still returned disabled for private vulnerability reporting.

Decision Rehearse the same committed source on both runtimes without competing installations or adjusted deadlines.

Retest The [decision accounting archives](evidence/README.md#can-the-new-request-counters-be-reproduced-offline) matched across 417 files and passed 556 acceptance and four previous-host checks per runtime. The minimum runtime had 12,970 ms left in its acceptance window.

Gap The verified source is a development checkpoint on a single Mac. A confirmed reporting route, both live reviews and a reviewed release revision are still missing.

Observed Concurrent working-tree acceptance exceeded 300 seconds after adding requester feedback. GitHub private vulnerability reporting still returned disabled on a read-only recheck.

Decision Keep the existing limit and run the offline verifiers sequentially. Compare the retained archives, manifests and Git file list for the same commit.

Retest The [requester feedback archives](evidence/README.md#do-the-requester-feedback-archives-match) matched across 419 files at `c2e41a2`. Both runtimes passed 561 acceptance and four previous-host tests each. The smaller margin was 13,738 ms.

Gap The verified revision covers local behavior on one Mac. Both live reviews, a confirmed private reporting route and a reviewed release revision remain outstanding.

Observed The previous source check omitted the new recovery and folder tests. A read-only GitHub recheck still found private vulnerability reporting disabled.

Decision Repeat the offline install, acceptance and prior-host tests in sequence on both supported local runtimes. Check both retained manifests against the same revision.

Retest The [approval archives](evidence/README.md#do-the-interrupted-approval-archives-match) at `653984b` matched byte for byte. Both runtimes passed 561 acceptance and four rollback checks. The smaller margin was 10,061 ms.

Gap A development checkpoint cannot establish independent operator results or replace final release review. Both live reviews and a verified private contact route remain open.

Retest The discovery revision passed the offline matrix on both versions. The read-only repository check still returned disabled for private vulnerability reporting.

Retest The [agent viewer revision](evidence/README.md#can-the-agent-viewer-be-reproduced-offline) passed 572 acceptance and four rollback checks on each runtime after an unexplained Node 26 folder failure. This is a development checkpoint on one Mac.

Retest The [public reply viewer](evidence/README.md#can-the-public-reply-viewer-be-reproduced-offline) at `c4a7ec8` passed 575 acceptance and four previous-host checks per runtime. The smaller acceptance margin was 81,970 ms. This revision remains a local development checkpoint.

Retest The [delayed receipt archives](evidence/README.md#do-the-delayed-receipt-and-comparison-archives-match) at `33522bd` matched all 433 paths. Both runtimes passed 579 acceptance tests and four previous-host checks. The smaller margin was 67,456 ms. The live reviews and verified private contact remain outstanding.

Observed The first Node 26 archive failed in the mobile desk cache check. The second timed out in browser acceptance.

Decision Keep the deadline and retain both failures. Run the failing test alone and repeat the matrix sequentially.

Retest The [interruption archives](evidence/README.md#can-both-archives-replay-the-interruptions) at `2586120` matched all 434 paths. Three isolated desk checks passed. Both runtimes passed 579 acceptance and four rollback checks.

Gap The minimum runtime had 8,926 ms to spare. The two failures are unexplained. Both live reviews and private reporting remain open.

Observed The repository still had private reporting disabled when checked on 2026-12-29.

Decision Enable private vulnerability reporting with explicit maintainer permission and verify the entry point without submitting a report.

Retest The [repository and public page](evidence/README.md#is-there-a-private-reporting-route) confirmed the private channel. The signed-out entry leads back to the report form after GitHub sign-in.

Retest Both [cancelled usage archives](evidence/README.md#can-both-archives-account-for-cancelled-usage) at `2573b2b` passed 584 acceptance tests and four rollback checks. Both exports matched all 434 paths and left at least 80,813 ms to spare.

Retest The [revision review archives](evidence/README.md#can-a-clean-installation-reproduce-the-revision-review) at `1197d40` matched all 441 paths and passed 585 acceptance and four prior-host checks per runtime. The original two CLI comparisons remained identical. Both archives rejected full coverage for the ten ZCode attempts.

Observed The earlier clean archives could only replay the fixed release sentence. A separate local assertion on the new recovery mean compared floating point values exactly and failed at the final binary digit.

Decision Reconstruct public writing events separately from verified room deliveries. Compare the unrounded mean with a tolerance below the reported price precision and retain exact checks for counts and archive contents.

Retest The [writing review archives](evidence/README.md#can-both-archives-distinguish-a-review-from-acceptance) at `98fbf5a` matched all 450 files and passed 588 acceptance tests plus four prior-host checks per runtime. Both reconstructed two supported drafts with zero requester decisions and kept the new invitation variant separate.

Observed A previous clean installation replayed the bundled writing exercise. It could not save a standalone view of a single real room's incomplete work.

Decision Test the authenticated download separately from the public examples. Verify the same three room snapshots against both clean installations.

Retest The [offline room review archives](evidence/README.md#can-each-clean-archive-reconstruct-an-unfinished-room) at `e31f3fc` matched all 450 paths and passed 590 acceptance and four rollback tests per runtime. Both kept the unfinished rooms out of verified deliveries. The private reporting setting still returned enabled.

Observed Both focused exports reproduced the invitation review. The release matrix still covered the earlier observer kit and its three acceptance timeouts.

Decision Rehearse the entire committed invitation review on both supported runtimes with the existing deadline. Compare the compressed archives with a fresh Git export and check previous-host recovery separately.

Retest Both [invitation review archives](evidence/README.md#did-both-archives-reproduce-the-invitation-review) at `1f9a6ac` passed 639 acceptance tests and four previous-host checks on the first attempt. All 486 files and both compressed archives matched. Node 22 had 35,730 ms left and Node 26 had 50,608 ms left in acceptance.

Gap The independently operated collaboration review and matched Jev comparison remain incomplete. A development rehearsal cannot establish release approval.

Observed In a working-tree run the browser suite alone took 343,486 ms. The whole acceptance would have exceeded the five-minute archive limit even without installation.

Decision Put [stopped rooms](../test/e2e/owner-stopped.test.ts) in a separate browser file and run up to four files concurrently. Keep the installed clients sequential. Retain every test body and deadline.

Retest [All 709 checks](evidence/README.md#can-the-expanded-browser-suite-fit-the-archive-budget) passed in 265,126 ms in the working tree. The same 106 browser names and both installed test files were present.

Gap A working tree cannot establish that the packaged source installs, passes and rolls back on both runtimes.

Observed [Three Node 22 archive attempts](evidence/README.md#what-failed-on-the-minimum-runtime) failed at different locations on 231531a. Node 26 completed the same archive. A shared declaration could not identify the interrupted stop case.

Decision Keep the deadline. Name a single recognized stopped scenario and checkpoint, limit concurrent browser files to three and look for replies more frequently for four seconds following a linked view change.

Retest On Node 22 the new diagnostic identified an unclaimed retest during the working-tree suite. The invitation wait expired. This case passed alone. Both ordinary second approvals became visible in under 2,400 ms in that run.

Gap These tests do not establish a cause for the browser stalls. The updated source needs both complete archive runs.

Retest [Both source archives](evidence/README.md#can-both-archives-reproduce-the-linked-room-review) at `8266a5e` passed 709 acceptance and four rollback checks per runtime. Each matched the 503-file Git export. The private reporting setting was still enabled.

Gap This is a single-machine development rehearsal. Independent collaboration, matched live prices and maintainer review of a selected release revision remain open.

Observed The first Node 22 archive at 7038acd timed out during browser acceptance. Node 26 finished with 6,425 ms left.

Decision Reuse the Chrome process only for scripted owner pages within a test file. Preserve fresh contexts, real browser launches for offline checks, installed client isolation and the original deadlines.

Retest [Seven focused checks](evidence/README.md#can-both-archives-reproduce-the-saved-set-checks) passed on Node 22. The interrupted receipt case also passed alone before changing the fixture.

Gap The interruption remains unexplained. Rehearse both complete archives before updating the matrix.

Observed The Node 22 run at 3b80fd7 identified only the test covering sixteen signing outcomes. Node 26 completed all 735 acceptance checks and four rollback checks.

Decision Keep the failure visible. Report one known signing scenario and step only when the verifier also identifies the corresponding browser test file.

Retest [Both reporters](evidence/README.md#can-both-archives-reproduce-the-saved-set-checks) passed the six verifier tests on both runtimes. The signing suite passed alone on Node 22.

Gap Isolated success cannot recover the lost failure details. Verify the instrumented revision on both runtimes.

Observed Node 22 stopped during the second check of the forward device exercise on 073b05f. Node 26 passed in one attempt.

Decision Preserve the interruption, run both orders separately and repeat the same export without changing the limits.

Retest [Both archives](evidence/README.md#did-both-runtimes-finish-the-signing-rehearsal) matched the Git export and passed 735 acceptance and four rollback checks each. Node 22 passed on attempt two with 5,270 ms remaining. Private reporting was still enabled.

Gap The three Node 22 interruptions occurred at different steps. Neither success on the second attempt nor the isolated runs establish reliability. Independent operator and priced live evidence remain outstanding.

Observed The original second check label also covered the requester waiting for acceptance and two separate owner receipt actions.

Decision Record the wait and the correct member at the two receipt controls. Keep the two membership orders and existing deadlines.

Retest [Three injected failures](evidence/README.md#which-device-was-waiting-when-the-second-check-stopped) identified all three steps. Both device orders completed with two checks each in the normal run.

Gap The original interruption remains unexplained. The archive matrix covers 073b05f. The narrower checkpoints were exercised separately.

Observed The first Node 22 archive at f699b47 timed out during browser acceptance. The stopped-device test entry point was visible but the individual interruption was unknown.

Decision Separate the five independent cache and replay cases from the other desk tests. Keep all statements, time limits and three browser workers.

Retest [The five moved checks](evidence/README.md#can-a-clean-export-open-the-guided-collaboration) passed alone. Node 26 on the earlier layout reproduced all eleven reader files and passed 737 acceptance and four rollback checks.

Gap The cause of the interrupted stopped room remains unknown. Test the revised schedule from both clean exports.

Observed The stopped-device file began about 17 seconds earlier on Node 22. The first archive at 17221dd failed within the deadline in the test shared by eight pending approval cases.

Decision Exercise switches, write failures, withdrawals and occupied destinations for both signers before repeating the same export.

Retest [All eight targeted cases](evidence/README.md#did-both-runtimes-reproduce-the-collaboration-kit) passed. The unchanged Node 22 export passed on attempt two with 19,834 ms left. Node 26 passed on attempt one. Both archives passed 737 acceptance and four rollback checks and regenerated eleven identical pages.

Gap The failure gives no member or action. A successful repeat does not establish stability. Independent operators and priced comparison are still outstanding.

Observed The pending-write failure could have occurred in any of eight cases. A synthetic failure with a fixed signer and action still yielded only a file location.

Decision Retain a single matching signer, action and stage from a fixed list. Continue suppressing raw errors, unknown labels and ambiguous failures.

Retest [Both injected interruptions](evidence/README.md#can-the-verifier-name-a-pending-write-without-showing-its-contents) identified the intended recovery steps. Both signers passed all four ordinary cases.

Gap This instrumentation cannot recover the earlier missing detail. The verified archive matrix still covers 17221dd.

Observed After requester acceptance and peer confirmation, changing language hid the waiting owner's final receipt field in all four delayed-receipt cases.

Decision Restore the open recovery panel in the same signing tab. Retain the current selection without storing the text or submitting a review.

Retest [Four scripted rooms](evidence/README.md#can-a-waiting-owner-change-language-while-entering-a-receipt) preserved text and selection across six language changes. The delayed copies left one dispute and one confirmation in each room.

Gap These isolated profiles still share one machine. Neither a human decision nor independent operation was measured.

Observed Changing language while a receipt was being checked detached its input. In both orders the waiting writer lost the warning and the checker lost the verified draft.

Decision Defer the language switch until the current verification finishes. Keep the warning in the selected language until the owner edits the field.

Retest [All four delayed receipts](evidence/README.md#does-a-receipt-result-survive-a-language-change) opened the correct draft after an explicit submission and retained both owners' reviews.

Gap The scripted profiles cannot establish independent operator behavior. No full archive rehearsal covers this change yet.

Observed The Node 22 archive at b3d8a18 failed in the lost-reply group. The isolated wait case found a missing reminder about the earlier invitation. Rollback did not run.

Decision Retain the invitation in the next step regardless of missing volunteer attribution. Keep the original assertion and exercise the older file too.

Retest [21 focused checks](evidence/README.md#was-the-retest-already-requested) passed on the minimum runtime.

Gap The full archive still needs verification on both runtimes.

Retest [Both corrected source exports](evidence/README.md#did-both-clean-archives-preserve-the-retest-reminder) passed 737 acceptance and four rollback checks each on the first attempt. Both reproduced all eleven reader pages.

Gap The measured revision is 4db8059. These local checks cannot satisfy the independent owner review or the matched live comparison.

Retest [The packet-only review](evidence/README.md#which-rows-are-missing-a-price) withheld attestation and identified the missing records in both orders.

Observed The first Node 26 working-copy acceptance run on the updated reader cancelled the phone replay at its 30 s test limit.

Decision Preserve the test deadline. Separate isolated replay checks from the full run and retain the interrupted attempt.

Retest [Both isolated layouts and the unchanged complete suite](evidence/README.md#which-rows-are-missing-a-price) passed. The second full run took 271.82 s.

Gap The timeout remains unexplained. The latest reader postdates the 4db8059 archive matrix. The live owner review is outstanding.

Observed A controlled timeout left only the replay file and line in the release summary. The layouts shared that location.

Decision Report the last completed step and width only for one recognized checkpoint in a failed browser replay.

Retest [Two delayed Chrome runs](evidence/README.md#which-step-did-the-public-replay-finish) identified different steps. Both ordinary widths passed on both runtimes.

Gap The original timeout has no checkpoint. Forced delays cannot identify its cause.

Observed The first [pricing rehearsals](evidence/README.md#can-both-clean-archives-show-the-cost-of-a-withdrawal) reported two browser failures on Node 22 and a browser-stage timeout on Node 26. Neither reached rollback.

Decision Keep all deadlines fixed and repeat both exports from the same revision after isolating the two reported cases.

Retest Both writer orders passed for active withdrawal and manual progress in the focused minimum-runtime run.

Gap The failed run did not identify the manual order or distinguish visibility from clicking the second approval.

Observed Both repeats exceeded 300 seconds. The second minimum-runtime run reported the occupied Jules approval during retest. Neither repeat reached rollback.

Decision Separate the approval click, manual progress by writer order and pending-file submission in the diagnostic. Keep 4db8059 as the last matching archive pair.

Retest [Six isolated rooms and three controlled interruptions](evidence/README.md#which-step-of-the-second-approval-was-reached) preserved the expected results and identified distinct interruptions.

Gap The full suite still misses its deadline. The focused checks do not identify the bottleneck.

Observed Even a perfectly balanced schedule at the [measured worker durations](evidence/README.md#where-did-the-browser-time-go) exceeded 300 seconds. The faster folder run still had one desk failure and one cancellation.

Decision Reuse the scripted UI process for desk and replay pages with isolated contexts. Preserve the separate browser launches for both offline tests and keep all deadlines.

Retest The Chinese sample, cache test and context isolation checks passed in 14.78 s. Both launches returned and closed.

Observed The full rerun preserved all previous tests and passed 126 of 127 browser cases. Both checks started after a failed Jules write, but no acceptance was recorded.

Decision Record each launch through recovery and close on pending approvals, retaining the six-second action deadline.

Retest Both isolated write failures reached one local acceptance each in [the timed rerun](evidence/README.md#where-did-the-browser-time-go). All four launches recovered and closed.

Gap The initial interruption remains unexplained. Combined check and browser time exceeded 300 s.

Retest Both clean exports at 3e0831e reached the browser suite and timed out. The reverse device run waited for acceptance on Node 22. The Node 26 report identified no individual case.

Gap Neither archive reached rollback. The last passing matrix remains at 4db8059.

Observed [Both exports at 0cf9d4a](evidence/README.md#which-browser-files-were-still-running-at-the-deadline) timed out in the browser suite. The first filter missed workers carrying the concurrency flag.

Decision Identify the active files by their browser test runner parent.

Retest The final Node 26 sample showed stopped rooms, owner pages and replay still running. Replay had eight seconds of elapsed time. The device file had already occupied a worker for at least 221 seconds.

Gap File timings do not establish which cases passed or whether an unfinished process was closing.

Observed During the personal desk change, the working tree browser suite on Node 26 finished in 349 seconds. Of 129 cases, 123 passed, including both languages of the personal workflow. Six existing cases timed out waiting for actions or state.

Decision Keep the deadlines and repeat just those cases with one test worker.

Retest All six passed individually in the serial run. They covered Jules's device confirmation, the writer stop receipt, both expired reply orders, the unclaimed check and the two browser signers.

Gap The concurrent run still failed. The serial retest does not demonstrate an archive within the release budget.

Next Capture completed cases and the last active step per file at the 300-second limit without storing test output or changing deadlines. Check for leftover browsers after timeout. After the live owner review, repeat both archives on the selected release revision, recheck the private reporting route and review release notes, deployment limits and publication with the maintainer.
