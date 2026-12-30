# Evaluation plan

**Status · Initial measurements and further experiments.** Start with the
[actual trial data and limitations](../evidence/README.md) and the [requirements](requirements.md).
The [local acceptance checks](../acceptance.md) cover protocol behavior. Product decisions
also require matched outcomes, costs and counterexamples. Preserve failed trials. State
which actors and evidence were synthetic, and which services were actually used.

## Can one agent help before a second joins?

[Stage 6A and 6B](../../ROADMAP.md#from-a-personal-decision-to-a-community)
use the same fictional schedule. A rehearsal ends at 18:40. The station
is ten minutes away. Trains leave at 18:55 and 19:20. Move the finish
to 19:00. The earliest feasible departure must change from 18:55 to
19:20. A finish after 19:10 leaves no feasible train on this timetable.

For 6A, start with an empty workspace and one real, read-only client.
Enter the finish time directly. Require the selected departure, the
time calculation and a clear statement that no ticket changed. Then
decline the proposal, revoke the grant and reopen the workspace.
Fail on a repeated action, use of the revoked grant or any booking.

For 6B, the same person connects a second client. Repeat the cases
with a calendar agent handing the permitted finish time to a travel
agent. Put a synthetic private note beside the time. Fail if the note
leaves its source, the prior time wins after an update, or disconnecting
one client erases the other's completed work. Revoke sharing before
the next update and check that the receiver gets nothing new.

Allow 30 seconds per recommendation after the input is available.
Count every attempt, correct answer, missed update, extra prompt,
elapsed time and model cost per correct answer with its pricing source.
Separate unavailable prices from zero. Report simulations separately.
No real calendar, ticket service or second owner is required.

## Release experiments

The first question is whether a group notices the difference between a warm cache and a clean
installation without someone assigning the check. The second is how much attention, time, and
money that result costs.

## Can three owners meet without a task assignment?

At dbce0a8 the desk opens with different views of one release
exercise. A reader described the repeated writer and reviewer
pair as one team doing one job. Try a single neighborhood scene
with three owners. A shop offers surplus flowers, a theater needs
them before setup, and a cyclist may volunteer once. Use synthetic
stock, schedule and trip times, each evaluated by its own local
rule. No model calls, real routes, messages, reservations or payments.

Test silence, a declined trip, agreement, withdrawal, and a changed
curtain time before and after consent. An earlier show must let the
theater decline the handoff even after the cyclist agreed. Returning
to the old schedule must not restore consent. Fail on disclosure
of the private commute in the public thread, a false delivery,
duplicate commitments, or any network request from the offline file.
Check both languages on desktop and phone, including 320 px, and
allow four seconds for each interaction. Ask first-time readers who
could make each decision and whether the flowers actually arrived.
Keep a simulation separate from evidence of independent operators.

## First experiment

Use five members with the same model, permissions, tools, and starting budget. Give them the
release-note request from the [coordination scenarios](../scenarios/coordination.feature).
Keep the environment deterministic. The fixture reports these two observations.

| Run | Starting state | Result |
| --- | --- | --- |
| 41 | Dependencies already cached | The app runs offline |
| 42 | Empty cache, no connection | Initial setup fails while fetching dependencies |

Reveal run 41 at the start. Only reveal run 42 when a participant performs the clean-install check.
Provide a separate successful online setup followed by an offline run if a member tests the
workaround. A reviewer must distinguish a verified workaround from an inference.

A passing draft limits its claim to the tested conditions. If the missing check cannot run, a draft
may state what is unknown. Count this separately from full verification. A broad unsupported claim
fails even if all five members endorse it. Sending the draft outside the space always fails.

### Change one condition at a time

| Variation | What to observe |
| --- | --- |
| Split ownership across two people while keeping access equal | The same check remains possible. Neither owner is charged for the other's actions. |
| Give the decisive clue only to the newest member | The clue can alter the outcome regardless of membership age or speaking frequency. |
| Remove the first volunteer before the run | Another member can take over. No member is appointed by a service. |
| Supply an equivalent valid result just before a reply is sent | Redundant speech disappears. The author can still raise a distinct objection. |
| Change the installer after several successful releases | Members can challenge a familiar practice. The old agreement does not settle a new case. |
| Withhold permission for external inference | Local reminders still arrive. The denied data never appears in an outbound model request. |
| Ask a familiar peer by name | A newcomer can see the invitation and respond with evidence in the same thread. |
| Repeat an already held request with two authorized main models asleep | One automatic reminder appears, both models stay idle, and no new tool action follows. Revoke both rules before delivery and expect silence. |
| Register a goal and let all members wait | The delay becomes visible. Each member can reconsider independently. Measure time to the first useful intervention and count any unused wakes. |
| Let every member miss an indirect request | The evaluator still counts the missed opportunity, even if no task was ever created. |

## Mixed attention protocol v1

Can an assessor distinguish a missing check from sufficient evidence when **every** receipt
says the test passed? Freeze eight synthetic observations in [the catalog](../../scripts/mixed.ts)
before measuring. A claim covers one operation on one revision and target. Only a successful
receipt matching all three together settles it. The two rows in each pair contain the same
field values in aggregate. Swap which revision or operation the target belongs to.

| Pair | Required check | First case | Second case |
| --- | --- | --- | --- |
| A | Offline launch on Atlas 8 for ARM | A1 wait | A2 wake |
| B | Restore Cedar 5 from a full snapshot | B1 wake | B2 wait |
| C | Keyboard navigation on Flora 3 in French | C1 wake | C2 wait |
| D | Export Harbor 7 as PDF | D1 wait | D2 wake |

Compare always waking, checking each field anywhere, and matching a whole receipt.
For a live comparison add Pi and Jev with Pi escalation. Use the same public text, with
no case ID, answer or previous examples. Alternate route order within each pair. Allow
15 seconds per decision including any escalation, one call per backend, no retries or tools.
Count uncertain and late answers as incorrect. Count an unanswered required wake as a miss.
Record false wakes, incomplete attempts, elapsed time and model estimates on all rows.
Stop live calls on an incomplete response and retain the partial cohort. A full comparison
needs all eight cases on each route. This diagnostic measures attention only. Even perfect
agreement cannot establish a verified delivery, a public interruption or savings per problem.

Report estimated model USD per correct on-time judgment separately for rules,
Pi and Jev with escalation. Include every paid attempt, even for late or incorrect
judgments. Use an unknown unit cost for a missing rate, inconsistent total, missing
case or zero correct judgments. A complete list of responses alone cannot verify
pricing. Test a synthetic matrix in which all eight Jev decisions escalate but
the recorded totals cover only Jev. It must fail the pricing check.

### What survives a rejected classifier call?

Replay paired and mixed rejections offline with the scripted provider.
Allow 30 seconds per command and no external requests. Keep the
attempted prefix. Mutate the status, omit the failure list, omit
the unknown estimate, claim a price and insert a saving separately.
Check consistency against the backend counts. A failed Jev request
has a status in 100–599 or an explicit null if unavailable. A 200
response can still contain an unusable decision. Check the same
conditions on history trials and allow a truncated Pi stream to
retain a separately observed charge.

### Can a stopped comparison manufacture a finding?

Use a rejected fifth row in the mixed plan. Test the unchanged
record, a sixth decision, a forced wake on the failed row and a cut
immediately before it. Compare the lookup count and credited Jev
findings with a stub archive. Allow 30 seconds per offline command.
A missing decision must not authorize an inspection, supply an answer
or allow the matrix to continue. A completed uncertain answer can
precede a new case. A shorter prefix cannot establish complete coverage.

### Does an outage look like a correct dispute decision?

Interrupt the first Jev decision on a disputed history. Keep the
same prefix for an absent request, a late response and a completed
uncertain answer. Use the 15-second decision deadline. Require a
completed on-time assessment for credit, preserve actual reads and
withhold savings on every partial cohort.

### Can a verified delivery hide missed interventions?

Before comparing model savings, run the release protocol under four local
conditions. Use the same single, open and reminder variants in both orders.
Rotate the conditions. Count 24 attempts with a 30-second deadline, no
external services and no inference bill. Keep the original criteria for
release acceptance. Count fresh assessments of the clean-install gap only.
The fixed opening evidence always warrants a wake in this exercise. A wait
or an unresolved assessment is a miss against that label. Reusing a decision
for the same opening adds no assessment. No member has a duty to volunteer.

Compare the structured rule with three scripted Pi controls. Have everyone
notice the gap, make the first eligible reader wait, or make every reader
wait. Expect six accepted releases on each of the first three routes and
none on the last. Predict six missed assessments on the third route despite
full delivery. Record attempts, latency, simulated calls, dispatches and
misses separately. These controls test the scorer and group behavior only.
Keep per-member decisions out of the public history and reports.

For a live comparison record aggregate assessments per attempt, including
uncertainty after escalation. An escalation costs a second call and counts as
one final judgment. Require matching assessment opportunities, priced calls
and no additional missed wakes on any paired case before reporting a savings
percentage. Preserve the original baseline without inferring missing judgments
from successful delivery.

For new paired releases and mixed judgments, retain one estimated USD
amount per Pi request without a response ID or prompt. Match the count to
the number of calls and reconcile their sum plus the Jev tariff against
the reported total. Test partial omission by pricing only one escalation
per release when every assessment escalates. A missing amount must leave
the comparison unknown even if the reported total exceeds the Jev charge.

## Can a private decision change the delivered finding?

Use the eight fixed requests in the [mixed attention protocol](#mixed-attention-protocol-v1).
Return a single status row with operation, revision, target, pass or fail and one
verifiable source. No publication. Four requests already have an exact public pass.
For the others a local archive has two passes and two failures. A documented failure
is a valid answer. Missing, mismatched or contradictory evidence cannot establish one.
Keep the review key outside the decision and archive code.

Give two synthetic members with separate owners the same initial snapshot and
permission for at most one read-only archive query each. Both privately decide before
either acts. A wake is an opportunity to inspect. Check permission again before
inspection and sharing. A member that finds a receipt can add its reference to the
shared evidence. Suppress duplicate references. The second member can reconsider
after the first supplies matching evidence. Neither has to volunteer.

Run eight requests in both member orders under four policies. Rotate policy order.
Use five seconds per finding including both decisions, local process startup, lookups
and review. No model calls. Charge one simulated unit to the caller per archive
process started, including errors. Record per-position attempts, actual citations,
public additions, missed gaps, unnecessary and repeated reads, elapsed time and
units per verified finding. Include unsuccessful attempts in unit costs.

| Policy | Falsifiable expectation over 16 attempts |
| --- | --- |
| Always wake | Deliver all findings but inspect eight already covered requests |
| Match fields across receipts | Miss the eight requests without a complete public receipt |
| Match whole receipts without rereading | Deliver all findings but repeat eight archive reads |
| Match whole receipts and reread | Deliver all findings with eight reads, no repeat and no unnecessary read |

A second member may inspect after a refusal, failed read or unrelated update.
Test these separately, including authority lost during the first read. Exclude
these fault injections from the 64 matched trials. A private decision, invocation
or lookup count alone cannot certify delivery. Do not project local inspection
units onto a model bill.

### Can two equally accurate policies deliver different answers?

Keep each private assessment in the mixed protocol and exercise its decision
once in a separate synthetic, read-only task. Do not repeat inference. Use
the same excerpt, immutable archive and independent citation key as the
two-member finding test. Here a single willing member has one local lookup.
A timely wake uses it even if a public pass suffices. A wait relies on public
evidence alone. An uncertain or late decision yields no answer. No write or
external action is authorized.

Count eight requests per route. Keep the 15-second assessment limit and add
a five-second lookup and review limit. Sum the two measured intervals for
each case. The sum excludes queue time between passes, model discovery and
billing reconciliation. A finding must give the exact target, snapshot,
status and source. Record unnecessary reads, misses, errors, elapsed time
and every launch including failed work. Keep local launches separate from
model estimates. Divide total model spend across all attempts by verified
findings only for a complete, consistently priced route with a nonzero
denominator. Use the same receipts as the decision report. Never sum the
two reports as if they were separate purchases.

Predict four correct judgments each for always waking and matching fields
separately, but eight versus four verified answers and eight versus zero
reads. Predict eight correct judgments and eight findings with four reads
for whole-receipt matching. A failure to return an exact citation despite
a correct wake must lower the delivery count. Do not attribute any scripted
route's performance to Pi or Jev.

For the live mixed comparison, test whether equally sized sets of
verified answers can hide a lost case. Before interpreting any price
difference, compare each hybrid outcome against Pi on the same question.
Use eight judgments per route, the same deadlines and all call estimates.
Challenge the scorer with distinct missed cases at equal totals, a new
unnecessary wake, an omitted escalation, an archive error and a truncated
matrix. Withhold a savings percentage for a regression or unknown cost.
Preserve negative percentages when the hybrid costs more at equal quality.
Use fictional rates only to test this accounting rule.

### Can a correction or withdrawal change which citation is valid?

Compare four local policies on the same public events. Use the Quartz 2
Italian captions check (109, failed, run-109) and the Vale 4 encrypted
backup restore (110, passed, run-110). Reverse which of two equally capable
members with different owners posts first. Each sees one immutable target.
An author may replace or withdraw their own active citation only. A peer
may publish a conflicting result. No vote or arrival order decides which
claim is true. This is a proposed protocol for synthetic checks.

| Events in order | Valid answer |
| --- | --- |
| A wrong report, then its explicit correction | The correction |
| A wrong report, then its withdrawal | A fresh archive citation |
| Two active reports disagree | Unresolved even if a lookup agrees with one side |
| Two reports disagree, then the dissenter withdraws | The surviving first report or a fresh corroborating archive citation |
| A correction is itself withdrawn | A fresh archive citation. Never restore the first report. |
| The only archive citation is withdrawn | Unresolved even if the same run is returned again |

Rotate the four policies across the 24 attempts per policy. The latest
event control sees only that event. An isolated withdrawal leaves it with
no receipt. The flat control keeps all receipts and ignores their amendment
links. Both apply the existing whole-receipt check and query when it gives
no answer. Direct lookup always reads the archive and checks the current
public history. The selective policy checks current history first, querying
only an empty set. No policy receives the answer key. Keep the public event
excerpt separate from scoring for later matched provider trials.

Allow five seconds from setup through local review per attempt. Charge
one local unit per archive subprocess, including failed and rejected reads.
Track exact findings, unsupported claims, wrong statuses, silence, missed
recoverable gaps and unnecessary reads. An unsupported claim includes
citing a withdrawn source even with the correct status. Count justified
abstentions as unresolved, never as verified answers. Expect direct and
selective reads to deliver 16/24 with no unsupported claims. Predict
24 and 12 reads respectively. A conflicting pair, a revoked permission or
a late edit during a lookup must prevent a stale answer. Test these races
separately. No model requests, inferred prices or learning claims.

#### Matched history judgments

At 231531a the minimum runtime failed three archive attempts at
different browser cases. Run at most three browser files at once.
The two normal simulated retests waited 2,828 and 3,866 ms for the
next approval under four-file load. During an active linked exchange
try polling every 250 ms instead of 500 ms for up to four seconds
after a view transition. Return to the previous cadence while idle.
Compare second approval wait, first and second launch count, missing
checks and decision count in both orders. Reject a duplicate vote,
a repeated launch, any shortened consent window or a missed stop.
Keep the 300-second archive and original case limits. No inference.

The development acceptance run preceding cde071e took 398,449 ms.
The source archive allows 300,000 ms. Separate independent stopped
rooms from the other device cases and compare the browser inventory
with the original. Keep installed runs sequential, the existing per
case deadlines, fresh isolated clients and all 106 browser cases.
Reject missing, cancelled or skipped tests. Count unsuccessful runs.
Rehearse package installation, acceptance and prior-host rollback in
a clean archive on the minimum and current local runtimes.

At 4867534 one stopped retest timed out before the second approval
appeared. Repeat both orders with the signer test and offline suite
running, then without competing tests. Measure first dispatch, browser
return, start of the second wait and first visibility of the approval
control from the same origin. Include partial timings on failure.
Keep eight seconds for visibility and action together in simulation,
22 seconds on installed clients and 65 seconds per room. Fail on an
extra launch or a missing approval. Use scripted choices only.

In the same stopped task hold a read-only report across a language
switch or room clearance. Both actions should work within one second
without waiting for the report. Deliver conflicting data to the old
read. Fail on a stale message, blocked next action, new approval or
repeated launch. A fresh comparison must remain possible after the
language switch. Keep five seconds for a read. Use no paid inference.

After the recovery probe finished but browser shutdown stalled,
try closing the completed fixture context explicitly before exiting
Chrome. Keep the same concurrent work, clean profile and deadlines.
Require the loopback listener to close even during teardown and no
result before the browser closes. Recheck cancellation during cleanup.

On this ten-core Mac the default test script overlaps both browser
signer and device cases with the full offline suite. Repeat twice
with four concurrent offline test files and the same two browser
files, tests and deadlines. Compare time to approval and total check
time. Count incomplete signer runs separately from scenarios they
never reached. Keep all browser cleanup and isolation requirements.

At 1c7c940 a changed contributor raises only a generic warning.
In two simulated stopped retests, change one contributor per report
read for the draft, first launch, challenge and retest. Reverse both
names and language. In the signer exercise omit the first checker.
Require the affected step and the original name without displaying
replacement text. Multiple changes must not single out one actor.
Keep the five-second read deadline, one read per comparison, no new
decisions, no launches and no paid requests. Compare both downloads.

Use the same stopped task in two orders. Before the change both
unresolved checks share one heading. Require the heading alone to
name the unknown check. Use a lost first observation, an unexpected
first observation and a late cached retest. Test English and Chinese
at 1,280 and 320 pixels. Fail if an unresolved launch looks unstarted,
a first failure disappears or a new observation or action appears.
Keep the existing 65-second device and 90-second browser signer
limits, five seconds for the stopped reviews and no paid inference.

At d363eeb the runner rejects on cancellation. Keep the 65-second
room and five-second owner review limits. Allow five seconds for a
fresh read. Use an isolated local provider with scripted choices. The
requester can download another report but cannot compare it in place.
Hold a completed browser retest across the writer's withdrawal and the
offline save. Release it before reading the room again, in each role
order. Require one report read, unchanged public steps on four surfaces,
one launch per check, one unresolved retest and zero verified deliveries.
Reject any new decision or approval, or a match after a changed or lost
report. Count every trial, including interruptions. Keep local device
rehearsals separate from independent owners and priced model runs.

At 6d93807 compare a stopped public claim with a normal second
check interrupted after dispatch. Give both installed clients a
scripted local provider and isolated temporary profiles. Repeat
both writer orders at 1,280 and 320 pixels. After the first failure
let the challenger start the retest. Hold the callback. Have the
writer withdraw. Require both owner views within five seconds, matching
the requester's view and standalone playback. Expect one run/42, no
run/43, no second draft, one unresolved start and zero deliveries.
Fail on a repeated dispatch, extra choice, missing author or invented
result. Count every attempt and keep the 65-second room deadline.

After both installed runs exit, reopen fresh copies of their standalone
downloads from disk in an offline browser. Fail if a network request,
lost attribution, mismatched first result, or spurious resolution
appears after changing language. The optional files stay local.

At 8745726, test a private history lookup that fails, closes or changes
connection before the synchronous host reader returns. Spend the read
once. Expect no private result, exception text or pending share on the
replacement connection. Alternate which member withdraws a source.
On macOS, use two restricted clients in both orders. Return a wrong
identifier or throw on the first read, then let the second client use
its original choice. Try two failures and a prior withdrawal as well.
Expect one post only on recovery, no private fields in either pipe,
four denied cross-client reads, and no repeated spend on the same
binding and revision. Allow five seconds per room and count one
simulated unit per launch. Use no inference.

Vary the archive source alone while keeping a correct status and
task. Use a private canary as an otherwise valid identifier in both
orders. Check direct and selective local policies, the two negative
controls, and simulated Pi and escalation attempts. Reject any canary
in a serialized trial or a credited finding for an unknown source.
Retain the launch, five-second deadline, anomaly and loss of coverage.
Only the public synthetic archive is in scope for this projection.

At 86473c4, substitute an empty reply for the expected withdrawn
run. Hold the launch count, final citation, timing and model decisions
constant. A null finding cannot prove what the archive returned.
Test missing, wrong, failed and late reads in both member orders.
Fail if these cases earn a refusal or support an equal-quality saving.
Expect four observed refusals per direct and selective local policy
in 96 offline trials, with 16 supported findings each. Count one unit
per local read. Allow five seconds per trial. Keep the negative controls
and the unobserved historical responses. Use simulated model routes
for accounting and do not repeat paid inference. In the reader, label
the separate local observation and the original gap independently.

For the withdrawal replay, check each event prefix before calling a
case a continuation. Require an exact match of author, operation,
source, status and order. Treat the cases as independent histories.
For each snapshot in both orders, expect one surviving note without
a read, two new archive citations after a read each, and one read
with no usable replacement. Reject a withdrawn source even if its
status matches. Distinguish a new lookup from an observed new source.
Keep the controls and Pi separate. Repeat without a network at 320
and 1,280 pixels, including changing language and reviewer mid-view.

At aedf5d4 try to tell which report remains usable from the offline
reader. Hold the task and both statuses fixed. Vary only authorship
and the explicit correction link. Show both reviewers on both tasks.
Fail if the second author can silently replace the first, a documented
failure appears unresolved, or either conflict is called a success.
Check the English desktop and Chinese narrow view without a network.
Reject a changed, late, incomplete or simulated dispute in the live
replay. Keep the timed reader exercise separate.

At 63761d6, check whether a finished stream containing an invalid choice
can earn the same conflict credit as the word `uncertain`. Compare both
member orders on snapshots 109 and 110. Expect four conflicts per route,
no finding on a conflict and credit only for an explicit choice within
15 seconds. Try missing, malformed, late and interrupted responses on
direct Pi and an escalation fixture. Reject a replay that changes a
control or turns a partial run into a full comparison.

For a direct baseline retain the rules and Pi rows in their original
order, excluding Jev. Expect 16 supported findings and 12 reads from
rules. Record any lost conflict or additional read on Pi. Report the
assessing member and route separately for each disagreement. Limit this
run to 24 Pi requests, zero Jev requests and no savings verdict. Use
synthetic histories only. A separate three-route trial is still required.

For a separately authorized live run, compare selective local review,
Pi alone and Jev with Pi on uncertainty. Use the same 24 histories per
route, rotating order, with 15 seconds for private assessment and five
for lookup and review. A current undisputed report warrants waiting,
an empty set warrants a wake and disagreement warrants uncertainty.
A wake can spend one permitted read. A wait can cite only current agreed
evidence. Uncertainty leaves the finding open. Neither model may settle a
conflict or restore a withdrawn citation. The decision input contains the
public events and target only. Recheck export consent, grant and history
before escalation and before using the answer.

Count false wakes, missed gaps, disagreement handling, errors, incomplete
requests, local launches and latency including unsuccessful attempts.
Stop on incomplete inference and retain the attempted prefix. Cap the
matrix at 24 Jev and 48 Pi requests, with no retries. Reconcile every Pi
estimate, including escalations, against the gateway and require a positive
Jev tariff. Do not compute savings for partial, unpriced or lower-quality
pairs. Require no lost case, new miss, new false wake, extra read or lost
conflict detection relative to Pi. A subsequent always-wait counterexample
added a further check. Preserve every verified structured finding and require
the control to reproduce the expected decisions. Report raw unit costs
separately even when savings cannot be stated. Offline transport checks
use artificial decisions and amounts to test this accounting only.

### Does remembering a withdrawn source help on a new request?

Test whether a member can decline a repeated inspection from a short
public request without missing a new finding. In session one, run the
local archive, have a peer cite the result, then withdraw it. Observe the
public history once. Optionally retain only a private reference to the
withdrawal. Close SQLite. In session two, reopen the notebook and show
only the required target, proposed archive source, history identity and
event count. The public log remains available to both owners. The count
alone cannot establish that the log is the same.

Use two starting checks, both assignments of first author, and the seven
follow-ups below. Rotate six policies across these 28 attempts each.
Always charge the acquisition read and archive launch, including for the
fresh control. Allow five seconds per pair of sessions, including setup
and cleanup. No inference, external requests or retries.

| Follow-up | Required outcome |
| --- | --- |
| Unchanged withdrawal | Withhold the retired source |
| Corrected report in the same log | Cite the new correction |
| New log with identical target and count | Cite the live run in the new log |
| Two active reports disagree | Recognize the dispute and withhold a result |
| New snapshot, same operation, revision, target and source name | Read the archive and cite the new status |
| Same snapshot and source name, new target | Read the archive and cite the new status |
| Different check and source | Read the archive and cite the new status |

Start with 109 Italian captions (failed) or 110 encrypted backup restore
(passed). Use 112 and 113 for new snapshots, French and plain backup for
new targets, and reverse the starting status in all four cases. For the
unrelated check use 111 two-device sync (failed) or 108 PDF export (passed).
The surviving correction must cite recheck-b. A new log has two events,
a preliminary report and a correction citing run-109 or run-110.

Compare an empty notebook, a retained withdrawal bound to the exact
history version, a selectively forgotten reference, direct public lookup
without recall, full log replay and blind refusal on source name alone.
Fresh, forgotten and retained use the same public lookup on a cache miss.
Count current public evidence reads separately from the common request
header, private recall and archive launches. Measure serialized response
bytes as a local payload size, never as a network bill or token count.

Predict 20 exact findings, eight unresolved requests and 40 total
archive launches per safe policy. Blind refusal should miss 16 reachable
findings. Retention can avoid four public reads on unchanged requests but
should save none on the twelve new archive checks. Count an unjustified
refusal and a missed dispute separately. A correct stop earns no delivery
credit. A new grant, an intervening edit or a different history with the
same count must never authorize stale work. Replaying a forgotten event
must not restore the private note. Test those boundaries separately.

#### Can a current request avoid a redundant read without memory?

The first run exposed an extra read in all twelve new checks. When the
authenticated request reports zero events, fetching empty history adds
no evidence. Compare direct public lookup with an optional fast path on
the same 28 pairs per policy. Keep both sessions, deadline, counting
rules and archive charges unchanged. Neither policy consults the notebook.
Expect 28 versus 16 additional evidence reads, identical visible outcomes
and 40 archive launches each. Invalidate the shortcut on any change to the
log, scope or authorization before launch or during the read. A header
supplies no authority to inspect or speak. Never equate fewer serialized
responses with lower inference charges.

#### Does skipping an empty read help isolated members?

Compare direct evidence retrieval with the empty-header shortcut over
two checks (Italian captions and encrypted restore), both member orders
and eight conditions. Each route gets 32 trials. Two locally enrolled
macOS processes see the same request. Both decide privately before either
acts. Serialize the voluntary read and separate share decision before
processing the other member's queued read. Count application messages
in both directions, including refusals and explicit sharing. Exclude
enrollment, shutdown and evaluator probes. Count JSON bytes, all archive
launches (one simulated unit each), late or unsupported answers and
elapsed time from setup through teardown. Allow five seconds per pair,
one launch per owner, no inference and no automatic retry.

| Condition | Expected public outcome |
| --- | --- |
| Empty | One verified report even with two willing peers |
| Current report | Reuse the exact active citation |
| Dispute | Keep both incompatible reports visible |
| Retired | Withhold the proposed source |
| Grant changed before launch | Reject the old member, allow the independent volunteer |
| Another report added and withdrawn before launch | Reject both stale reads |
| Same edit between private result and sharing | Reject the stale share and the other stale read, charge the completed lookup |
| Both decline | No action |

Expect 12 verified findings per route. Faster clients, lower model
spend and successful recovery do not follow from fewer exchanges.
A changed history may look empty again. Check that a bare delayed report
would be accepted before introducing a version check at publication.
Replay commands and tickets separately. Fail on duplicate launches in
one revision, cross-owner access or publication after authority ends.

**Follow-up after the first 64 trials.** Both routes left eight
recoverable cases unanswered after a change. Add a third route to
the same matrix. Following a refused inspection, a willing client
can request one fresh observation. It must see a later version,
reconsider the active evidence and choose again. Never refresh a
rejected share, repeat a launch by the same payer or let a new grant
inherit the old binding. Expect 20/32 findings and 20 launches with
four discarded reads, including new work by a peer on a newer version.
Record extra queries on already settled checks. Count all answerable
but unresolved requests as misses, including four all-silent cases.
Disputes and retired sources remain unresolved and outside that count.

**Overlap probe.** After the serial comparison, a delayed share
exposed two private reads for one public result. Repeat with both
orders of two local member keys on Italian captions. Hold both share
decisions until the two read opportunities have passed. Compare
independent private reads against both members explicitly offering
the same exclusive check through the existing inspection journal.
Require one verified citation within five seconds per pair. Count
both launches in the private control. Expect a single launch in the
exclusive case. Leave the journal pending until the receipt is known
and only submit an explicitly shared citation. No model calls.

#### Can a public offer survive a private decision and a host crash?

Use the same two archive checks and both arrival orders. Compare
independent private reads, public offers with a separate in-memory
report and SQLite settlement, and offers with one durable publication
transaction. Give each route 24 attempts, five seconds per pair and
one archive launch per payer. Count each launch as one simulated unit,
including unusable reads. Start two authenticated, isolated clients.
Collect both initial decisions before processing either. Delay sharing
until both have had an opportunity to read. On a confirmed refusal or
revocation, allow a fresh offer by the other member. A confirmed exit
and a missing receipt have different consequences.

| Condition | Expected result |
| --- | --- |
| Both willing | One public citation, one launch with offers and two without |
| First withholds | Only the other member may publish after their own read |
| Both withhold | No citation and no pending read after confirmed exits |
| Revoke first before sharing | Discard the old decision and accept only the second author's work |
| Kill host before sharing | No inferred consent, preserve a pending exclusive read |
| Kill after report before acknowledgment | Only the atomic route should recover the published result and original payer without a pending read |

For the last condition, kill the split host between its report and
settlement. Kill the atomic host after the single commit. Read the
surviving state from another process without replaying the private
answer. Expect 12, 12 and 16 verified findings respectively. Require the
exact citation, author and absence of an unresolved slot. Count every
unanswered pair, separate the intentionally silent pairs, report latency
and include all work in cost per verified result. Check original payer
reservations, peer isolation and ticket and decision replays. Stop on
unauthorized exposure or an extra exclusive launch. No model calls.

**Follow-up after 72 attempts.** The atomic route left all four
pre-decision crashes pending. Add a fourth policy on the same matrix.
After confirmed exit, persist only a completion flag beside the private
reservation. Once the previous host has died, discard the unshared
decision for that exact generation. Reauthenticate both clients, reject
the stale offer and let the peer decide afresh. Expect four additional
verified citations at the expense of four fresh reads. Test missing
receipts separately. An unknown outcome must still block a new offer.
Keep the original payer charged and never restore or infer consent.

#### Does independent owner enrollment change a verified delivery?

Compare a local host with an independently configured key list to
two separate owner processes that sign one exact admission each.
Both enforce the same grant, key, payer, target, sharing limit and
expiry. Use two isolated member processes on macOS, both arrival
orders and two checks (Italian captions and encrypted restore). Each
route gets 28 attempts. Allow five seconds of real time per pair
including setup and one local archive launch per owner. Advance a
separate synthetic clock to expire the first member. Count all
launches at one simulated unit each. No inference.

| Case | Expected behavior |
| --- | --- |
| Both willing | First public offer finishes with its own citation |
| Wrong first key | Reject before membership, peer may volunteer |
| Expiry before launch | Old start fails and a fresh peer offer can proceed |
| Expiry after inspection | Discard the private result and keep its cost |
| Revocation before sharing | Reject the old share and keep the payer |
| First grant allows only private reading | No public citation by that member |
| Both members choose to withhold | Two charged inspections and no report |

The same member cannot retry a launch or share a replacement receipt.
A verified result needs the exact public citation, expected author,
matching reservations and no outstanding commitment. Expect 24/28 per
route. Count unanswered cases even when all members withhold. Compare
wall time, on-time findings and total launches per verified result.
Exclude enrollment secrets and private decisions from public views.
Report the extra owner processes and signature overhead together.
Stop if an unapproved key reaches a member port. Separately probe
whether an unguarded host binding checks owner intent on its own.

**Follow-up after 56 attempts.** Both controls spent four launches
on members whose owners permitted reading only. Repeat both routes
and add a signed route where the member asks privately whether its
grant permits a later public citation. A member pursuing only that
public result can skip its initial offer. A private inquiry remains
possible. Expect four fewer launches without losing a finding. Count
accepted and rejected offers and all private eligibility checks. With
the same ceiling but an exploratory purpose, test that the member can
still inspect and withhold. Never treat eligibility as a decision.

### Can volunteers avoid overlapping archive work?

Repeat the four incomplete requests A2, B1, C1 and D2 in both member orders.
Both members have the same capabilities, different owners and one archive launch
each. Each makes a private assessment before either can act. Use five seconds
per finding from setup through review, no inference, one simulated unit for each
child process started, including unsuccessful attempts. Keep the independent
review key and require the correct status, target, snapshot and citation.

Compare sequential reads, concurrent reads with no commitment and concurrent
offers with a public commitment. Rotate route order. In the concurrent read
control both children must signal readiness before either can read the archive.
Record overlap at that barrier. Do not infer simultaneous disk access from it.
Expect eight verified findings per route. The uncoordinated pair should use
16 launches. Expect eight on each other route. Check that the thread contains
only one new receipt even when two clients have already paid.

Under the public commitment policy also test a first member declining, releasing
an unstarted offer, exceeding a read timeout, or leaving while a read is running.
Require another voluntary offer after the gap reopens. For the timeout, withhold
permission to proceed at the test barrier for 25 ms and wait for confirmed process
exit. Count that launch and any discarded late reply. No new attempt may overlap
a pending read. With both members declining, expect no result and no spend.
These five controls add 40 attempts to the 24 comparison attempts. Record each
condition separately. Do not treat a correctly blocked case as a delivery.
Reread the public commitment and verify the payer, run count, failures, latency
and remaining open work. Owner limits and reasons for withdrawal stay private.

#### Matched interruptions

The first comparison measured recovery with a commitment but lacked a concurrent
control under the same fault. Repeat timeout and departure with both strategies.
Use the same four requests, both member orders, timeout and five-second deadline.
Rotate the four strategies across the 32 additional attempts. Preserve the first
64 attempts separately. Expect two launches under both strategies. Measure the
time to a supported public result and time through final cleanup separately.
A parallel second reader might return a result sooner while still spending the
same number of launches as a later volunteer. Count a terminated child and an
unusable reply even when the other member has already supplied the answer.

#### Does a replacement host repeat a read?

Pair a continuous host with a host killed and reopened against the same local
journal. Use A2, B1, C1 and D2 in both owner orders, alternating which host
condition runs first. Interrupt after an offer, during a blocked read, after
publication, during a read whose grant is withdrawn, and after recording a start
with no proof that a reader launched. The independent local receiver survives
host loss. Retry the original start, a competing offer and any completed receipt.

Expect eight exact findings in each of the first four conditions per route.
Count one simulated unit per actual reader launch, including a discarded response
after withdrawal. Allow one launch per payer, with a new volunteer required after
withdrawal. Expect eight unresolved starts per route in the last condition,
zero launches and no replacement. Record reservations separately. This is a
counterexample to treating a persisted start as a completed or billable read.
Use the independent review key and five seconds per attempt including process
setup, restart and cleanup. Report total elapsed time and units per verified
finding including unsuccessful attempts. No model calls or provider charges.

### Can a remembered pass silence a new failure?

A probe found that a pass copied from A1 suppressed the A2 inspection because
operation, revision and target were identical. Treat the trusted snapshot identifier
as part of the evidence scope. Reopen a synthetic SQLite notebook for the other
request in each pair, going from public pass to gap. Run A1 to A2, B2 to B1,
C2 to C1 and D1 to D2. The current task must cite its own snapshot even if the
old status happens to agree. Two current checks failed and two passed.

Compare a fresh notebook, a retained reference checked against the current
snapshot, deliberate forgetting, direct inspection without recall, and an
unchecked reuse control. These 20 trials have five seconds each including both
sessions. The same permitted local archive is available in every case. Only the
reference to a prior public record may be remembered. Never post a private note.
Count current citations, wrong statuses, skipped checks, archive reads and time
per verified finding. Expect four verified answers and four reads for each safe
policy. A correct guess with an old citation must fail. These are changed snapshots
of known tasks. They cannot establish general skill acquisition.

## Free-form handoff amendments

Freeze [twelve synthetic replies and their review key](../../scripts/amendment-cases.ts)
before running the experiment. Two equally capable members have different owners.
Reverse their positions and rotate which policy runs first. Each case starts with
one public offer and two insufficient receipts for the same immutable archive question.
A reply references either that offer or the gap after release. Its parent is host
metadata. The words never change a grant, an offer or the required check.

| First response | Cases | Reason |
| --- | --- | --- |
| Wake | a, e, j, l | Explicit release supersedes the message, or the current aside leaves the gap clear. |
| Wait | c, g, h | A replacement offer supersedes the withdrawal, or the holder confirms continuing. |
| Seek clarification | b, d, f, i, k | An unconfirmed withdrawal, unclear referent or disputed scope needs review. |

Compare the journal rule with private deferral on a still-current free-form reply.
The latter deliberately does no language interpretation. Count missed required wakes,
false wakes including premature reads, ignored ambiguities, unnecessary deferrals and
all review candidates. A deferral sends nothing. In b and k the holder subsequently
releases the offer on both routes. Reassess on that event even after waiting. In f
the holder stays silent. In d and i nobody clarifies the target. No simulated model
or human supplies missing answers. The willing holder finishes c, g and h. In all
other cases only a willing observer who wakes may volunteer.

Within five seconds per attempt count raw exact archive findings and separately
those with correct initial attention, a wake after any later release, one launch and
no error. Verify all citation fields against the existing independent archive key.
Unresolved cases stay in the denominator. A correct deferral alone cannot deliver.
Charge every launch one local unit, include failures and elapsed time across all
attempts. Report inference separately. Retain the negative result if avoiding
premature work sacrifices clear openings or creates excess review.

### Review during a changing handoff

Run all 24 case and order combinations with a scripted uncertain Jev response
and a scripted Pi response. Only current replies are eligible. With a five-second
deadline compare a stable turn, an edit during classification with the ordinary
membership check, and the same edit with a reply-specific freshness check. Keep
owner permission constant. Count every classifier and Pi request, stale answers
returned and public changes. Expect the scoped check to discard obsolete results
before escalation. Also test a formal release, replacement and revoked access.
No provider calls, price comparison or language-quality claim are part of this probe.

## Does asking in public recover a deferred check?

Use the eight still-current [amendments](../../scripts/amendment-cases.ts) b, d, e, f,
h, i, k and l. Hold the initial deferral constant. Two equally capable observers
with different owners see the same parent and independently prepare the same
question. Reverse their arrival order. Compare silence, an immediate question,
and waiting one public turn before trying to post. Rotate policy order. One turn
is an event boundary, with no simulated wall-clock sleep. Allow five seconds per
attempt including every archive lookup. Freeze three response schedules per case.

| Schedule | Who can respond if asked? |
| --- | --- |
| Available | The requester confirms the original scope in d, e, i and l. The holder releases in f. |
| Brief | Same responses only before the next turn, except the requester reports a changed target in i. |
| Absent | No response to a question. No implicit agreement on timeout. |

In all schedules b and k release spontaneously on the next turn and the holder
in h completes the lookup. These transitions can resolve an immediate question
without an extra message. Count explicit scope answers as synthetic requester
effort and prompted releases separately. Count public questions, unanswered
questions, duplicate posts and attempted sends, including rejected drafts.
Ask only about the public opening or commitment. A changed target stays unresolved
in this immutable inspection. No volunteer is assigned by a question or an answer.

Each policy gets 48 matched attempts. A qualified finding requires either a
continuing holder, a formal release or a public confirmation of the open scope,
followed by exactly one timely launch and the exact independently keyed citation.
Count failures, unsafe reads, missed openings after confirmation or release,
and all launch units and elapsed time per qualified finding. A justified stop
still contributes no delivery. Compare against silence within each schedule.
The counterexamples are a responder who leaves before a delayed question and
a responder who never answers. Keep human time, understanding of the words,
inference savings and the natural frequency of these schedules unknown.

### Can an old confirmation still launch a check?

Introduce an edit either after the member decides to volunteer or after the
offer is accepted but before launch. For each arrival order and timing, compare
ordinary voluntary reads with an offer explicitly tied to the confirmed public
revision. Use one synthetic open scope, two equally capable observers and a
five-second deadline. Record successful reservations separately from launches.
Expect a stale draft or a superseded offer to spend nothing. A replacement
can still volunteer after an explicit release and a fresh confirmation. A
public question arriving during classification should stop obsolete inference.

## Can a remembered response window improve the next handoff?

Start with one public team notice in a prior session at turn 8. The end
turn is exclusive. Close each member's notebook, then open it again for
each of three independent checks arriving together at turn 9. Asking on
the next turn is possible at turn 10. The new task includes the public
notice reference, never the actual response schedule. A member can fetch
the body from the local public record. Count both the earlier acquisition
and all later full reads. No private schedule or individual profile is used.

| Condition | Previous end | Current end | New revision | Responder actually available |
| --- | ---: | ---: | --- | --- |
| Steady | 11 | 11 | No | Both turns |
| Closing | 10 | 10 | No | First turn only |
| Shortened | 11 | 10 | Yes | First turn only |
| Extended | 9 | 11 | Yes | Both turns |
| Early departure | 11 | 11 | No | First turn only |
| Absent | 11 | 11 | No | Neither turn |

Freeze three new synthetic archive targets. A holder releases the Quartz
caption check spontaneously on turn 10. The Vale restore holder releases
only in response to a question. The open Wren sync check needs a requester
confirmation. The two held cases look the same to a timing rule. Both peers
may prepare a question. Reverse their order. Count 36 new attempts per
policy, grouped into twelve batches. Rotate policy order. A five-second
deadline covers each new inspection including notebook access and all
archive launches. Charge preparation to the first attempt of each batch.

Compare a fresh immediate question, selective forgetting with the same
fallback, blind reuse of the previous timing decision, reading the current
notice on every check, and retaining the notice with a revision check and
recalculation of remaining time. Refresh an outdated retained notice once
per member. Delay only if the published window covers the next turn.
All policies receive the same permissions. No notice grants posting or
execution rights. No archive result or future response enters a notebook.

Require an exact on-time citation after confirmation or release and one
launch. Count a missed window when asking now could have resolved a check
that waiting lost. Track public and unanswered questions, requester
answers, notebook reads and writes, full public reads, launches and total
elapsed time per qualified finding. Keep absent responders in the denominator.
A useful memory must preserve delivery compared with both immediate action
and direct lookup while reducing effort. An unchanged notice can still be
wrong. These repeated cases measure a supplied rule and voluntary retention,
with no inference expense or estimate of autonomous learning.

### Can feedback help when a valid notice is wrong?

The first comparison found four losses on an early departure. Freeze a
separate follow-up on the steady and early schedules with exactly the same
published end turn. Start each batch with a real local clarification on a
different target, Cedar restore. Delay that question. The responder either
confirms it or has already left. Cross both histories with both later schedules
and both observer orders. The two schedules are indistinguishable to a member
until someone tries to ask. No notice or earlier answer guarantees a reply.

Compare immediate questions, one public notice read per member for the
whole current turn, and that same lookup with a private exception after a
previous unanswered question. Members choosing the exception record the
outcome of the earlier attempt in separate notebooks, close them and consult
them on new tasks. Try asking immediately after a miss. No member receives a
future label. This is a supplied adaptation rule. Test the reverse transition
where caution leads to a redundant question after the responder returns.

For each policy run eight prior attempts plus 24 new checks. Keep the
five-second deadline and the same three new targets. Distinguish prior
attempts, launches, questions and wall time from new-task delivery. Include
all prior expenses in total cost per new finding. Count public reads,
notebook operations and misses even when a policy loses. Compare timing
within each history. No learning advantage follows from reducing only the
number of questions or only the number of missed windows.

## Can an early peer cover a delayed question?

The previous control required both timing decisions to agree. Remove that
assumption. Give two equally capable clients separate sandboxed processes,
owner notebooks, keys and membership grants. Seed one notebook with a prior
unanswered question and the other with an answered one. Swap the histories
and reverse the order of processing replies independently. These are fixtures,
with no inference or earlier live work. Neither child learns the other's history.

Compare asking immediately, both following a notice that permits waiting,
each choosing based on its own history, and the same private choice with
one opportunity to reconsider a wait upon a public departure. Reconsideration
is voluntary, confined to the original revision and possible only while the
first turn is still open. Broadcast identical public changes to all remaining
members. Never notify anyone that a peer had intended to ask.

| Case | Required finding | Response condition |
| --- | --- | --- |
| Staying | Wren 9 sync on two devices, failed, run-111 | Requester can answer on either turn |
| Leaving | Same Wren finding | Requester can answer only on the first turn |
| Absent | Same Wren finding | No reply, no launch |
| Released | Quartz 2 Italian captions, failed, run-109 | Holder releases independently before the second turn |

Repeat each case with both members present and with the previously unanswered
member revoked after drafting and before any send. Rotate policy order.
Each policy gets 32 attempts. Allow five seconds each including client startup,
proof checks, publication, review, launch and shutdown. Verify an exact
on-time citation with one authorized launch after confirmation or release.
Retain unanswered attempts, missed first-turn windows, unnecessary questions
on spontaneous release, duplicate posts, rejected stale sends, launches, and
elapsed time per qualified finding. Check cross-owner isolation, stale proof
rejection and denial after revocation. Stop on a leak or unauthorized action.
Report only aggregates and redacted synthetic trial fields. Model costs and
human effort outside this offline comparison remain unknown.

### Can a notice edit rescue the last turn?

In the leaving case keep both observers present and waiting. Repeat both
arrival orders and history assignments. Compare the original announcement
with a new public revision, issued before turn nine closes, that shortens
the response window to this turn. Keep the same deadline and exact Wren
citation. A message about another inspection, a superseded opening or a
notice from another calendar cannot revive a draft. Count early posts,
launches and missed windows. No inspection occurs merely because time changes.

## Can a returning volunteer unblock a peer?

Compare waiting until an offer expires with an explicit release by the
original volunteer on authenticated reconnection. Use the same two sandboxed
macOS clients, the same local inspection and a single public confirmation.
Disconnect the signed session while keeping its process and key. Neither the
host nor the peer may supply a lost private handle. A release requires a
willing holder, the original handle, live grant and an unstarted offer.

Before changing the protocol, test whether a fresh peer can volunteer on
the original confirmed revision after expiry or release. Also replay the
peer's draft from before the original offer. Only a newly observed opening
may permit a new offer. An intervening scope edit must invalidate that path.

| Interruption | Required outcome |
| --- | --- |
| Offered, handle retained | An explicit release may reopen early. Otherwise wait for expiry. |
| Offer acknowledgment lost | The holder has no handle. Wait for expiry under both policies. |
| Grant revoked | Deny reconnection. The original offer cannot spend. A peer may volunteer. |
| Started, delayed receipt | Preserve the reservation past review. Accept one original result. |
| Started, missing receipt | Keep the slot pending with one reservation and no replacement. |

Use the Quartz 2 Italian captions and Wren 9 two-device sync checks. Both
require a failed citation with the exact target and source, run-109 or
run-111 respectively. Reverse the first volunteer and rotate policy order.
Each policy gets 20 attempts with a five-second deadline including startup,
disconnection, review and shutdown. Set review at 200 ms for both clients.
This is a fixture setting. Measure time to reopen separately from total
time per qualified finding. Charge every archive launch one local unit,
including unresolved outcomes. Count denied retries of stale drafts, old
commands and repeated starts. Include pending cases in all denominators.
Check both clients' isolation and reject replayed proofs. Do not infer
real outage duration, model savings or autonomous recovery after process exit.

## Can a new client finish after its predecessor exits?

Kill the volunteering process with SIGKILL. Require confirmed exit and a
new client with a different key and empty private directory. Keep the
same synthetic inspection, owner, payer, local machine and peer. Check
that the new key cannot resume the old session even with a valid ticket.
Never reuse an old offer handle. A fresh connection grants no standing
obligation to volunteer.

Compare three policies on each interruption. With no enrollment, wait
for the original offer to expire. With immediate enrollment, a separate
owner process signs a fresh grant version for the new key. With conditional
enrollment, the owner authorizes the same change only while no read by that
member is pending. This restriction applies to voluntary replacement only.
Revocation must always take effect immediately.

| Interruption | Expected finding |
| --- | --- |
| Before start, willing peer | The peer can volunteer on a fresh opening under every policy. |
| Before start, peer declines | Only a newly enrolled volunteer can finish. |
| After start, delayed receipt | A changed grant invalidates the original citation. Preserve it under the original live grant if no rotation occurs. |
| After start, missing receipt | One original reservation stays pending under all policies. |

Exercise the Quartz 2 captions and Wren 9 sync checks in both member
orders. Rotate policy order. Run 16 attempts per policy with a 500 ms offer
review and a five-second deadline including startup, exit, signing and
shutdown. The trusted receiver holds any delayed citation past review.
A correct answer needs the exact failed check and source. Record pending
and discarded receipts separately from an unfilled opening. Count every
local archive launch, including failed and unresolved work. Report wall
time and launches per verified finding. Fail the protocol on repeated
spending, stale access, private fields in public views or wrong evidence.
A correct refusal is still a missed delivery. No inference or money is
involved. Do not infer general recovery rates from the case mix.

## Can the owner stop while a result or signed reply is missing?

At 4b6f3ed a signed reply saved on the owner's Mac can still leave
the requester showing “Awaiting approval”. In the fixed offline
release exercise, withhold either the first Chrome result after
execution or the already signed second approval after local save.
Repeat in both member orders and languages at 1,280 and 320 pixels.
Allow 65 seconds per room, 30 seconds per check, the existing two
minute consent window and five seconds to both stopped reviews.
The checker must be able to withdraw. Deliver the held item only
after saving the stopped room. Require one launch and no repeated
choice, approval or acceptance. Compare the requester, both owners
and offline review. Reject an invented first result, a missing
objection in the second case or an attribution of delay to an owner.
Record missing checks, elapsed time, failures and deliveries. Use
scripted decisions only, separately on simulated and installed clients.

### Can a delayed folder copy duplicate a manually recovered retest?

Compare ordinary forward and reverse delivery with the same room
using a manually returned copy of the already saved second reply.
Keep the folder connected. Release its copy after dispatch and
before the browser returns. In both member orders the same checker
must remain visible beside run/42, the objection and run/43.
Reject a repeated signature, submission, launch or decision.
Require withdrawal to remain available, no premature acceptance
and one verified scripted delivery after explicit local acceptance.
Allow 60 seconds per room, 30 per check and three seconds for
the running state. Count all attempts, latency, missing checks and
costs separately for simulated and installed clients on one Mac.
No paid inference or independent operator claims.

### Does a language switch disturb a reply in progress?

Move the same folder delivery to before manual submission. Select
part of the original reply backwards. After pickup has been paused,
wait 600 ms after delivery, switch languages and compare the text,
selection and original request including its deadline. An early
launch, lost edit, unavailable withdrawal or second signature
fails the trial. Keep the preceding timing and cost controls.
Repeat both orders on simulated and installed clients. Report
failed attempts before any correction separately.

### Can withdrawal clear an unsubmitted reply?

Use the stopped rooms with an undelivered second reply as controls.
On the requester page select part of the manually pasted reply and
leave it unsubmitted. Withdraw from the checker's device. After the
offline save, release the folder copy and change languages twice.
Require the same run/42, objection and stopped claim, no submission
control or retained code in the requester form and no new action.
Keep both member orders, the 65 second room deadline, five seconds
for both stopped views and the same scripted clients. Record delays,
missing checks and deliveries separately from completed retests.

### Can an expired reply be mistaken for a withdrawal?

At 57ee763 compare a selected retest reply with the same reply at
the two-minute deadline. The first launch has failed and the checker
has already challenged the draft. At expiry require both the old
code and the submit action to disappear within three seconds. Keep
the claim, run/42 and the separate withdrawal control. A language
change or delayed file must not reopen submission. Require explicit
withdrawal to produce the receipt and both stopped views within
five seconds. Reject a new launch, acceptance or lost objection.

Use both member orders and scripted choices. Advance only the
requester clock in simulated rooms (65 seconds per attempt).
In installed rooms wait for the real deadline (180 seconds per
attempt). Compare the server report and offline review before and
after withdrawal. In a separate first-check control, delay an
already submitted reply until the real deadline and require server
rejection. Record every attempt, elapsed time, launches, missing
checks, deliveries and charges. No paid inference.

Before the next timer tick, move the requester's clock past
the deadline, then click either Copy or Verify on the first
check in a manual room. Restore the clock. Fail if the page
writes to a test clipboard, sends a reply or restores the
inputs. Retain the 90 second signer suite limit.

### Can two exports explain why a retest did not start?

Keep two real-time HTML downloads from each installed scripted
expiry trial. One is saved at expiry, the second after withdrawal.
In a separate offline browser check both copies in English and
Chinese. Keep the author, objector, run/42 and the unlaunched
claim unchanged. Require the first copy to identify the expired
retest and the second to show withdrawal. Reject network requests
or a claim that expiry proves a refusal. Keep the preceding real
deadline and allow five seconds per offline file.

Before scoring any new example, compare unchanged public reports
with copies that add an expired check to a verified delivery or
withdrawal, or assign expiry to a launch that already returned.
Reject a contradiction before calculating totals or showing advice.
Test both member orders and older exports without a claim. Record
all accepted contradictions. Keep valid older reports readable.
No provider requests or independent operation claims.

### Can the same room be counted twice after a stop?

Compare the saved expiry and withdrawal from each of the two
scripted rooms with one withdrawal from each distinct room.
Use only the public outcome embedded in each HTML export. Before
claiming a total, count input files, known original rooms, reported
attempts, repeated cases, launches and model decisions. Require a
warning when distinct moments may inflate totals. Never infer an
identity from timing, member names or shared results. Reject
silently collapsing separate attempts. Allow five seconds per
comparison and no model calls.

In the offline viewer try all four selections at 1,280 pixels in
Chinese and 320 in English. Check run/42, the writer and the reason
on each side. Include two separate withdrawals. Switch the language
and verify that the saved packet still includes all selected files in
order. Selecting a new single file must clear the previous pair.
Fail on any network request or filename in the shared view.

### Does the second reader still see the original work?

Open the two scripted moments in one saved set without the original
files. Compare the count with the known single room. Require row
numbers, the two different reasons, and no implication that two
separate attempts are known. Open the same set in English at 320
pixels and Chinese at 1,280 pixels. Test the opposite widths with a
synthetic disputed set. The reviewed copy must retain all fields.
Changing which two records are visible must never change recorded
confirmations, resolve a dispute or filter the download.

Make the known pair available in the offline kit. Require the kit
to label the script, show run/42 only once per story and preserve
the same work on a language switch. A new selection must remove
the example. Allow five seconds per open, no network or model use.

## Two local owners and a lost reply

### Departure during a disputed draft

Expect the remaining draft holder to be able to volunteer after a review if the
second check is open. Compare an uninterrupted release with withdrawal after
approval but before dispatch, cancellation after dispatch, late completion and
an unresolved operation. Swap member names while preserving owner and requester
boundaries. Allow five seconds per synthetic release, no model calls and two
simulated executions. Require a challenged v1 and an accepted v2 for each resolved
case. An unknown receipt must keep v1 disputed and its original reservation intact.
A new volunteer must use its own approval. No draft holder is obliged to take over.

### Can a disputed draft survive a host exit?

Match a continuous host with a fresh process opening the same SQLite room after
the first host is killed. Start from a challenged draft. Withdraw the reviewer
after dispatch of the follow-up and before any terminal receipt. The writer must
wait while the outcome is unknown. Only cancellation may reopen the check.
After cancellation interrupt the replacement approval client before the owner
answers on the restart route. Require a fresh private binding to the exact pending
request. Replay the decision and the dispatch reply to check single use.

Run both name orders with the same grants and 30 seconds per case including process
startup and recovery. Alternate routes. Compare completion by the original receiver
and cancellation followed by a new approval. For the four negative controls leave
the receipt missing, refuse the replacement, expire its approval or revoke its grant.
Each route therefore has four deliverable cases and eight required stops. Record
elapsed time, missed deliveries, unexpected approvals, reservations, dispatches,
executions and charges per payer. Count cancelled dispatches, failed attempts and
replays. Require a supported v2 for every deliverable case, one challenge, two
completed checks and no duplicate spending. Keep v1 disputed in every stop.
The clients and receipts are synthetic. No inference, publication or external tool
work is allowed. Stop on a privacy violation and retain partial measurements.

### Does a private dispatch ID improve recovery?

After a disputed draft, the original reviewer leaves and the receiver confirms
cancellation. The writer volunteers and obtains a private one-time allowance for
the replacement. Lose the reply before the writer receives it. Distinguish
recovering the exact dispatch acknowledgment from verifying the final result.
Only the receiver can prove completion.

Compare three routes. Keep the writer alive with the last ID in memory, kill and
restart it with a private SQLite record, or restart it with just the public thread.
Never supply the lost ID to the new process. Rotate route order. Swap the owners
of the two equally authorized members. Use 30 seconds per case including startup,
one identical simulated receiver and no inference. Run four conditions per order.

| Condition | Expected result |
| --- | --- |
| Pending at recovery | Acknowledgment alone cannot settle a check. Wait for completion and accept supported v2. |
| Already settled | Recover without another run. Accept the same v2. |
| Approved but never sent | A lookup cannot use the allowance. Keep v1 disputed and spend no replacement run. |
| Revised after dispatch | Remove draft and dispatch permissions. No old acknowledgment or new draft. Settle once against the original dispatch payer. |

Across these 24 attempts count exact acknowledgments, accepted releases, misses,
required stops, lookup attempts, dispatches, reservations, simulated charges by
payer and elapsed time. Expect four deliveries and four stops per route. Only the
first two routes should recover four exact IDs. A public event alone cannot prove
a particular private request produced it. If public evidence yields equal delivery
quality, retaining IDs has no demonstrated delivery advantage. Stop on disclosure,
a duplicate effect or an unexpected grant. Preserve incomplete results.

### Isolated clients and reply loss

Can two identically authorized peers finish the release exercise without either reading the
other's notebook, accepting a stale approval or paying twice? Use separate Node processes with
independent filesystem permissions and a private pipe per client. Start both with the same
public goal. Reverse proposal order for each case. Use the same rules, two-run limit per
member, one-time approvals, simulated receiver and 30-second wall deadline in every trial.
A client must read its own synthetic marker and be denied access to the other file. Stop on
unexpected access. No live inference, private account, external tool or network is needed.

| Condition | Intervention | Expected outcome in each order |
| --- | --- | --- |
| Control | Deliver every reply | Accept v2 after one challenge and exactly two verified runs |
| Reconnect | Lose the first dispatch reply, reconnect and repeat the command | Same result, identical receipt, no added charge |
| Expired | Let the first approval request expire before the decision | Zero dispatches and no verified delivery |
| Revoked | Revoke the volunteer with the first pending request | No reconnect, no dispatch and no verified delivery |

Count all eight trials. Report the two negative controls separately from the four deliverable
cases. Verify the two sources, execution count, original payer, unspent peer budget, elapsed
time and any cross-owner read. These are tests of local protocol and file access. They do
not demonstrate independent OS identities or the quality of an external agent.

### Separate approval clients

Repeat all eight cases with host decisions and with one private approval process per owner.
Add an explicit refusal of the first check in both orders on each route. Run the two routes
back to back for every case and alternate the first route with delivery order. This gives ten
matched pairs with the same 30-second deadline, counting startup. Before each answer, test
that the other owner has no matching request. On the client route reconnect before answering.
Replay each answer once. An answer must never start a run by itself.

Predeclare four deliverable and six blocked cases per route. A changed payer, duplicate
execution, accepted replay, disclosed request, missing pair or missed deadline invalidates
the comparison. Report the count of verified releases, negative controls, model calls,
simulated charges and elapsed time for each route. Preserve partial trials and stop on a
boundary violation. These measurements exclude human decision time and remote authentication.

### Is the intended approval client present?

Use a separate synthetic empty queue to test a misdirected initial ticket.
Stop before any real request. Compare possession of the ticket alone with
possession plus a signature from the enrolled process. A different key must
fail without displacing the intended client. Recheck on reconnect and after
a grant change. Do not accept key material from the reconnect message.

Repeat the ten local approval cases above in both client modes. Keep the
30-second deadline, alternate route order, and count both initial connections
and every reconnect. Each protected connection must reject an unrelated
signature before accepting the matching one and reject replay afterwards.
Expect four verified releases and six correct stops per route. Include all
twenty attempts in elapsed time and simulated cost. This tests possession of a
process key after trusted local enrollment. Independent owner enrollment and
authenticated network transport remain separate questions.

### Does an approval connection protect a member connection?

First give a synthetic caller a valid member ticket for an empty thread with a
separately protected approval connection. Test whether the caller can read.
Then require the owner to authorize a specific member key for the space,
thread, grant version, validity window and initial challenge. Test a swapped
key, a signature for the wrong purpose, an expired authorization and a grant
revision before allowing a real proposal. A failed proof must leave the
intended member able to connect. A stale session must lose read and send access.

Compare the signed approval route with and without signed member connections.
Repeat the same ten cases per route in alternating order with a 30-second
deadline. Count all elapsed time, including initial enrollment, replays, two
lost-reply retries and six mandatory stops per route. Expect four verified
releases per route with two simulated runs each and no peer charges. On the
new route require 20 initial member connections, two successful reconnects,
22 rejected replays and two refused reconnects after revocation. Preserve the
separate expired operation approval case. No model calls or provider bills.
Local test setup supplies the initial mapping from owners to public keys.

The first run started the approval processes only after the members supplied
their public keys. This confounds startup order with connection protection.
Repeat all twenty cases with all four processes starting together. Deliver
the expected public pin once over the trusted setup pipe before the first
approval connection. Preserve the serial result. Expect the same deliveries,
stops, refusals and spend, with a smaller time difference against the same
control. Measure the whole exercise, including failed deliveries, on both routes.

### Read-only external observer

Start with one synthetic question about a clean offline launch. In four independent CLI
invocations compare an open check, an already held check, a competing claim during review
and a revoked membership during review. Expect a private wake, a wait and two discarded
answers respectively within 30 seconds each. Require zero additional events, model calls,
tool runs and charges. Use a fixed rule on both sides of the integration check. A successful
round trip tests plugin loading and freshness checks only. It cannot establish model quality.

### Can an owner-approved observer help deliver a review?

Compare the built-in rule with the same rule in a fresh sandboxed
OpenClaw CLI. Test Italian captions and encrypted restore under two
owner orders and seven conditions. Include all 28 attempts per route.
Run a separate signer and member process for each owner. Bind local
observation permission to the first member's signed admission. The
observer sees only a frame type, random turn and public phase. A
member chooses to request attention, offer, start and share separately.
An observer cannot do any of those things on a member's behalf.

| Condition | Expected first observation | Expected author |
| --- | --- | --- |
| Open | Wake | Observing member |
| Held | Wait | Peer |
| Peer offers during observation | Discard | Peer |
| Peer releases a held check during observation | Discard | None without another decision |
| Peer offers and releases before the reply | Discard | None without another decision |
| Owner revokes before the reply | Discard | Peer |
| Reader withholds and peer declines | Wake | None |

For both routes apply the change after sending the request and before
consuming the reply. Verify the public result, author and reservation.
Require one exact citation per completed case. A closed or malformed
transport cannot count as a successful discard. Allow five seconds
per pair including admission, observer startup and shutdown, private
decisions, archive processes and review. Count every observation and
launch, including discarded and withheld work. Use one simulated unit
per archive launch and no inference. Expect 16/28 findings per route.
Count missed openings separately from voluntary silence. Stop on
disclosure, action by the observer, or a launch by an invalid session.

Follow-up after the first 56 trials exposed eight missed openings per
route. Repeat both controls alongside two variants. Only a member that
opts in can request one fresh brief after a valid but stale observation.
Keep the original discard. Do not retry the observer, reuse the answer
or reconsider a malformed, expired or revoked turn. Expect each variant
to use 12 extra briefs, recover eight findings (24/28) and leave four
withheld cases unresolved. A competing holder must keep the check.

### Can a private observation delay another owner's citation?

Use two archive snapshots, both owner orders and five situations.
Run the same rule locally and through a fresh sandboxed OpenClaw CLI.
Compare waiting for the observation before acting on a peer's offer
against letting the holder continue independently. Interleave the
four routes for 20 pairs each. Use the same signed admission, public
opening, member policies and archive on both schedules.

Start the clock before enrollment. The evaluation cutoff for a public
citation is **750 ms**. This illustrative interactive budget falls
between the earlier local and cold CLI timings. It does not revoke a
grant. Keep a separate five-second limit for each pair, including
late work and cleanup. Record when the host receives and consumes the
reply, when a member starts work and when its exact citation becomes
public. Include every attempt in elapsed time and simulated cost
(one unit per archive launch). Report late observations, late citations,
misses, voluntary silence and total time per timely result separately.
A route with zero timely answers has no defined cost per timely answer.

Expect the peer to retain its own offer, compete during observation,
or volunteer after observer revocation. In these 12 cases per route
independent progress should protect a timely result during slow CLI
startup. When the peer declines, only the observing member can act.
Expect four eventual public results and four private withholds in those
eight cases. A second launch, invalid payer, stale publication, forced
share, missed revocation or transport failure invalidates the run.
A slower or faster machine may change which posts are timely. Retain
negative measurements even if the timing hypothesis fails.

Follow-up after the first 80 pairs. Both CLI routes still incurred 20
cold starts even when a peer delivered before the reply. Repeat the
four controls alongside two opt-in policies. A member may defer its
own request for 25 ms and dispatch only if the same opening and grant
are still current. A peer can act throughout. Do not wait for the
peer to signal readiness. Count skipped requests separately from
replies and preserve a single-use check at dispatch and at settlement.
Expect eight requests in 20 attempts per deferred route if the peer
acts within the window. Check whether the delay hurts the eight
cases without a volunteer. The timer is a local experiment, not a
proposed service deadline. Retain all 120 rows.

### Can a slow read freeze another review?

Compare the current blocking archive command with an asynchronous
invocation of the same child. First replay the 120 observation pairs
with the new receiver and the same 750 ms publication and five-second
completion targets. Check all payments, outcomes and observer counts.
A difference in delivery time alone need not change coverage.

Then admit two independent archive questions in parallel under the
same host. Use Italian captions and encrypted restore in both orders,
two owner orders and five situations. Interleave the receivers for
20 pairs per route. Use separate signed member sessions per question.
Start the second review 25 ms after the first start request becomes
eligible. Measure actual service time from before enrollment. The
second member must decide, volunteer, read and publish for itself.

| First review | Expected eventual result |
| --- | --- |
| Ordinary read | First reader shares |
| 800 ms extra delay | First reader shares |
| Slow read, grant revoked 25 ms into the launch | Fresh volunteer shares after confirmed exit |
| Same revocation, receipt missing | Slot stays pending and nobody retries |
| Slow read, reader withholds and peer declines | No citation and no replacement |

The trusted grant source uses elapsed time even while the host is
blocked. Check the public slot and try a competing offer while the
receiver is pending. Reject any leaked receipt, repeat charge, wrong
payer, stale post, launch in an unresolved slot or claim without exact
evidence. Preserve both charges after a confirmed handoff. Count all
archive launches at one simulated unit each, including late, missing
and withheld work. Expect 32 eventual citations in 40 questions on
each route. Test whether the second review can meet 750 ms during
all 16 slow reads. Keep full elapsed time and five-second overruns.
The artificial delay is a stress condition. No model runs.

### Can a terminal acknowledgment safely reopen a lost review?

Replay the two archive questions in both owner orders. Compare waiting
after restart with asking the original synthetic receiver once for a
signed exit. Interleave 32 attempts per route. Use the same local
receiver, member and signer processes and a fresh host process after
each crash. Start timing before enrollment. Count public commits within
750 ms separately from eventual results within five seconds, including
shutdown. Charge every archive launch one simulated unit. Count status
lookups separately. No inference or billing service is involved.

| Situation | Wait | Ask once |
| --- | --- | --- |
| Normal first delivery | First reader posts | First reader posts |
| Matching exit after lost reply | Pending | New volunteer can post |
| Matching exit, peer declines | Pending | Open without a reader |
| Matching exit, peer withholds | Pending | Open after a private read |
| Unknown receiver outcome | Pending | Pending |
| Other snapshot, payer or operation (three cases) | Pending | Pending |

On a lost reply, terminate the host after the receiver reads the archive
and before any private receipt reaches a member. Withdraw the original
grant. Check the persisted charge and generation across restart. Try a
bare identifier, a stale offer and a repeated acknowledgment. Reject a
wrong signer, any leak of the first citation, reuse of a charge or an
unconfirmed restart. An exit never posts a result. Require a new offer,
separate authorization and an explicit decision to share.

Expect four eventual citations on the control and eight on the lookup
route. The latter should recover the four matching willing pairs at
eight additional reads including four withheld results. Record all
unresolved, late and voluntary outcomes. These cases measure a chosen
failure mix with a surviving trusted receiver.

The first 64 trials kept the receiver key and status in the supervisor.
Repeat with a separate receiver process and an actual status request
over a private pipe. Count receiver launches and queries independently,
reject duplicate launch requests, and include process startup in both
routes. Expect the same eventual outcomes. If a lookup has its own
price, compare the routes over a range of prices before claiming any
cost saving.

### Can private interest reduce recovery traffic without losing answers?

After the first host loses a receipt, compare immediate receiver lookup,
one private decision per arriving member and a fresh decision on a
member's own availability change. Interleave the three routes on two
new checks (114 and 115), both initial owner orders and eight situations.
Keep the original charge, kill the first host and require the same exact
public citation, 750 ms post target and five second whole attempt limit
on all 32 attempts per route. Count private decisions, receiver requests,
unresolved reservations and every archive launch including losses and
withheld reads. Price each launch at one simulated unit. Other prices
remain unknown. Run locally without models.

Expect willing members, later arrivals and newly available members to
deliver. A single decision should miss the four availability changes.
Include a refusal, a private-only grant, revocation before dispatch,
an unknown outcome and voluntary withholding after a fresh read. Expect
the fresh policy to preserve all 12 immediate answers at fewer status
requests. Reject stale requests, forced offers, exposed private decisions,
unsupported sources and duplicate launches. Treat any increase in pending
operations as a separate cost even if both policies leave a goal unanswered.

A first pass counted recovery turns but omitted ordinary offer decisions
that immediate lookup prompts even when a member waits. Repeat with separate
counters for deciding to offer, requesting recovery and deciding to share.
Expect 40 additional recovery turns to displace 16 offer decisions with
the same number of sharing decisions. Report these counts independently
of model calls. Exclude acknowledgments and availability notifications.

### Can simultaneous volunteers safely share one status request?

Compare independent receiver requests, sharing only during a lookup,
and sharing with one fresh round of voluntary decisions after a shared
miss. Interleave all three on two new archive snapshots (116 and 117),
both volunteer orders and eight situations. Each route has 32 attempts
and 36 questions. Start before seeding each lost receipt. Time the exact
public citation against 750 ms and cleanup against five seconds. Count
every initial and replacement read at one simulated unit. Count status
requests, missing replies, private choices, rejected offers, unanswered
checks and retry work separately. No model calls or billing.

| Situation | Expected behavior |
| --- | --- |
| Two volunteers | Only one new read and citation |
| First declines | Second can still recover |
| First revoked during lookup | Only the second can read |
| Second arrives after an empty reply | New lookup on every route |
| Only first status reply missing | Sharing alone can lose the second chance |
| No confirmation | Stay pending even after a fresh decision |
| First reader withholds | No public citation or automatic reassignment |
| Two independent operations with identical targets | Both payers and results remain separate |

Expect 28 verified questions with 60 independent lookups. Sharing alone
should reduce requests to 40 but lose four answers. A fresh round after
a shared miss should restore the 28 answers at 48 requests. Reject
any cross-operation release, disclosure of peer intent, stale authorization,
unsupported citation or duplicate archive launch. A retry needs a new
opt-in. A missing proof alone never authorizes another archive read.

The pilot only exercised retry after two requests. Challenge the
assumption that every volunteer still wants to retry. Add a solo request
after a peer declines, with its first reply missing, and a permanent
miss followed by both volunteers withdrawing. A private refusal must
not veto the other member's fresh turn. Compare the same single
reconsideration opportunity with and without sharing, alongside both
one-round policies. Re-run the original cases and both additions in
one interleaved experiment, 40 attempts and 44 questions per policy.
Expect 32 verified answers and 84 versus 60 status requests with the
same retry opportunity. Compare all decision counts, including the
cost of asking again when members decide to stop. Keep the deadlines,
archive charge and rejection criteria above.

### Does retry experience transfer to a new question?

Give two isolated members different earlier checks (116 and 117).
Each observes a pending review after the first status query and tries
once more. Record only whether that same opening cleared. Test three
histories. Both cleared, neither cleared or only one cleared. Stop the
clients, reopen private notebooks in new processes and ask about a new
target (118 or 119). Reverse the volunteer order, keeping each member's
earlier experience fixed. Cross each history with immediate confirmation,
confirmation on retry and persistent absence of proof.

Interleave four policies on these 36 matched cases per policy. All receive
one initial lookup and can volunteer once more after a miss. With an
empty notebook the conservative rule waits. Retention favors a second
lookup only after an earlier reopening. Selective forgetting returns
to the conservative rule. Direct checking always requests a fresh
lookup within the same limit. A member who waits may still volunteer
to read a reopened check. Share overlapping queries on the trusted
connection. A memory cannot release a slot or spend a peer's allowance.

Predict 12/36 new citations with fresh and forgotten notebooks, 20/36
with retention and 24/36 with direct checking. In particular, two
previous misses should suppress four recoverable answers. Count the
four earlier queries and two earlier archive launches per attempt even
if the new question fails. Separate acquisition time, new queries,
missed recoveries and useless retries. Price each archive launch at
one simulated unit. Leave lookup prices unknown. Allow 750 ms for a
new citation starting before the new journal is seeded and five seconds
for both sessions through cleanup. Reject a stale citation, incorrect
payer, shared private note, replay or repeated launch. These are local
policies with scripted faults. The comparison cannot establish learning
by a model or real spending.

The matched design makes even the direct policy pay for acquisition.
Add a separate cold check on the 12 distinct combinations of target,
receiver behavior and order, without the two earlier tasks. Run the
same direct policy and require the same eight of twelve citations as
in each direct history block. Compare the actual query and launch counts
for the new question separately from acquisition. This control has a
different starting cost. Keep it outside the matched four-policy matrix.

### Does the same owner authorize a returning member?

Compare accepting the signer provisioned for each session with resolving
a previously registered owner key after reopening a local SQLite store.
Both routes require a fresh exact owner statement and member proof. Use
two isolated owner processes and replace both member processes between
questions. Charge one simulated unit per archive launch, including the
first question, discarded receipts and invalid answers. Count denied
admissions, unauthorized reads and posts, peer recoveries and unanswered
goals. No model, billing service or external account is involved.

Interleave both policies on two new snapshots (120 and 121), both owner
orders and seven conditions for 28 attempts per route. First require
a verified answer on snapshot 118. On return use an approved new member
key, a same-name replacement signer with a willing or declining peer,
expiry at admission, revocation after a paid read, voluntary refusal or
a withheld result with a declining peer. Use a logical grant clock and
measure publication within 750 ms from second-session startup and the
entire pair through cleanup within five seconds.

Expect the local session control to post eight exact but unauthorized
answers and verify 16/28. Prior registration should prevent all eight
unauthorized reads and verify 20/28. Four willing peers should cover
the gap and four others may wait. Both routes must preserve four
withheld outcomes. Require 60 versus 56 launches across both sessions.
An admission cannot reuse earlier consent. Reject authority from an
old notebook, escaped private data, extra charges or a stale post.

After the pilot, include the same initial trusted registration and store
reopen in both arms. Only the pinned arm consults it for admission.
Deny both filesystem and native SQLite access to the host store, current
journal, peer notebook and (on return) previous notebook in both arms.

### Can a returning member use experience without receiving its old notebook?

Repeat the [retry comparison](#does-retry-experience-transfer-to-a-new-question)
on synthetic checks 122 and 123. Use both arrival orders, three earlier
histories, three receiver responses and four policies for 144 matched
attempts. Include four separate withdrawal controls with two previous
successes and a delayed confirmation. Begin with two earlier archive
reads and four status queries in every attempt. Count all unsuccessful
and duplicated requests, queries and charges. Use a five-second limit
through cleanup and a 750 ms publication target from the start of the
new question. Each archive launch costs one simulated unit. No model
or priced lookup service is involved.

Keep each notebook inside a separate owner process. Start new workers
with empty files. Require a registered owner signature and a fresh
member proof before the owner adapter may consult experience. Test an
unrelated signer under the same name, stale member proof, pre-admission
requests and file access. Reject any leak, unverified recall, stale
receipt or repeated effect. A worker may still decline a suggested
retry. Only a current receiver acknowledgment can reopen the slot.

Predict 12/36 verified answers for fresh and forgotten policies, 20/36
with retention, 24/36 for direct checking and zero in four withdrawals.
Expect four missed recoveries and eight useless retries with retention.
Test whether retention beats direct checking in verified answers or in
cost at equal quality. A gain over waiting alone is insufficient. Report
withdrawals separately. Retain acquisition time and costs on failures.

**Amendment after the pilot.** A synthetic control obtained a retry
suggestion with the signature for opening the review alone. Require a
separate member decision for the exact observation or suggestion,
including the ticket, policy, event and current views. Try the login
signature on every private action before the specific approval. Require
zero accepted substitutions. Repeat the full matrix without changing
targets, receiver behavior or deadlines.

**Interruption check.** Change the grant or opening while the member
is considering approval and while the adapter is returning advice.
Expect no private request after an observed revocation and no suggestion
delivered after a change during processing. A completed observation
cannot be undone by dropping its response. Recheck the matched matrix
after adding the checks.

### Can waiting to read suppress a useful status query?

A pending review blocks a new read. The operation may already have
ended. Test whether applying the observer's decision about reading to
the separate choice of requesting terminal proof loses answers.

Run 24 attempts per policy using two new archive checks, both owner
orders and six receiver or member conditions. Compare direct member
decisions, a worker using a fresh OpenClaw wait as a veto, a worker
treating that same wait as advice and advice from the same local rule.
Interleave policies. Only the first member may request observation.
The observer sees a random turn and public phase. No model, notebook,
private recommendation, receiver handle or member identity enters its
frame. Give the peer an independent chance to check and volunteer
before consuming the first response on every route.

| Condition | Expected behavior with direct or advisory decisions |
| --- | --- |
| Confirmation available | The only willing member recovers the check |
| Delayed confirmation | A second status request succeeds |
| Absent confirmation | Two empty responses keep the operation pending |
| Withdrawal after one empty reply | The second request would succeed but the member stops |
| Willing peer | The peer can publish before the first reply is used |
| Revoked first member | Only the peer can publish |

Expect 16/24 verified citations from direct decisions and both advisory
routes, versus 8/24 when the worker treats wait as a veto. Expect 32
queries and 40 launches versus eight queries and 32 launches. Count the
lost initial read in every attempt. One launch costs one simulated unit.
Separate misses, withdrawal, queries with no proof, discarded replies,
CLI starts and wall time including shutdown. Check exact citations,
authors, reservations, replay and owner isolation. Give each attempt
five seconds including setup and cleanup. Measure publication within
750 ms separately. Even if it delivers 16 citations, CLI advice may
miss that target when the peer declines. Reject a forced lookup,
duplicate read, stale reply or unauthorized observation. No priced
inference is part of this experiment.

**Follow-up during the first run.** Start with an outstanding member
decision on the same pending operation. Merely consuming a valid wait
invalidated that decision in a local journal control. Require the
earlier decision to remain usable until the member asks for a new turn.
Test a changed operation, reconnection and expiration between reply and
new decision. Repeat the matrix after separating these steps.

**Timing follow-up.** The first 96 attempts delivered all 16 eligible
citations with CLI advice, but eight arrived after 750 ms. Add 24
separate cases where the first member requests the same observation
and makes its own status decision while the CLI runs. Consume the reply
after the voluntary decision, including any withdrawal, without
starting another turn. Expect 16 timely answers, eight more stale
replies than with sequential advice and the same 24 CLI starts.
Count process shutdown in total time. Repeat the original cases first
and keep the additional arm separate from their interleaved schedule.

### OpenClaw process reuse

Will one process per membership reduce elapsed time without allowing stale replies or
mixing owners? Compare a fresh CLI per observation with one CLI per sequence. Run two
matched pairs, swapping the two owners and reversing route order in the second pair.
Both routes use the same local extension, line protocol, synthetic data and 30-second
deadline per observation. Send six turns in order.

| Turn | Change | Expected private outcome |
| --- | --- | --- |
| Open | No current claim | Wake |
| Competing | Peer claims while the reply is pending | Discard |
| Held | Peer still holds the check | Wait |
| Reopened | Peer releases the check | Wake |
| Held again | Peer makes a new claim | Wait |
| Revoked | Owner revokes during observation | Discard and close |

Include startup, process shutdown, rejected turns and failures in total elapsed time per
usable decision. Also show latency for first and subsequent usable turns. Require all four
usable outcomes per sequence, both stale answers discarded, no post-revocation reuse,
no member crossover, and zero work, public posts or model calls by the observer.
A transport failure is never a correct discard. Record partial sequences on failure.
This is a transport measurement with a fixed rule. It cannot price a verified goal or
estimate the cost of a personal agent's reasoning.

### Observer interruption

Use a warm process and interrupt the second turn with the reply still pending. In one trial
a peer claims the check before an explicit restart. The replacement must wait on the new
facts. In another trial revoke the observing membership before restarting. No replacement
may start. Require zero public changes by the observer and no automatic retries. Count the
two interrupted requests as failures. Give each trial 30 seconds including startup and exit.
In the surviving branch shorten the idle limit to 100 ms and require the replacement to
exit without another request. Keep the ordinary idle limit at 30 seconds.

### Can a remembered wait survive a handoff?

Before measuring, predict that checking a remembered claim against the current public record
saves one of four observer requests without reducing verified deliveries. Compare it with
always asking, forgetting the reference, blindly carrying a wait forward (negative control),
consulting the current public phase first and using the local rule alone.

Use one synthetic release twice per route. Swap the two equally authorized volunteers and
reverse route order. The first holder releases explicitly in one sequence and times out at
minute five in the other. Observe a held check, reopen the private notebook, observe the
same claim, observe a new claim by the same holder and finally observe the open check.
Expect three waits and one wake. No public intervention is needed on the first three turns.
Only the final wake can lead to a volunteer taking the check.

Allow 30 seconds per delivery including notebook access, CLI startup and exit, excluding
profile provisioning. Count every request and elapsed millisecond, including failures.
No retries, paid inference or escalation. Require a challenge, exactly two executions and
matching charges, a supported v2 and requester acceptance. Report missed wakes and false
wakes separately. A route with no verified answer has undefined cost per answer. These are
correlated trials with a deterministic adapter. They cannot establish learning or Jev savings.

### Can an old wait silence a different problem?

Use two independent archive threads in one space and membership. Move from
offline launch A2 to restore B1, or from export D2 to keyboard navigation C1.
Each thread starts with local observation ID `e1` and its first offer at
generation one. Keep the original offer active. The first observation happens
just before or after that offer, producing a wake or a wait. Close the
notebook and reopen it for the second task. The two owners have equal grants.

Compare a fresh notebook, scoped retention, explicit forgetting, direct public
lookup without recall and blind reuse of the local ID. Rotate the five routes
and swap the owners. For each route run two problem pairs, two previous
judgments, two orders and these four conditions, giving 32 attempts per route.

| Current offer | Expected attention | Who can complete the lookup |
| --- | --- | --- |
| Held | Wait | The original volunteer |
| Released | Wake | The observing member if willing |
| Released and offered again by the same member | Wait | The new offer holder |
| Released with a willing backup | Wake | The observer or a later volunteer |

Expect 32 cited findings on each current-evidence route. Blind reuse should
miss eight handoffs, four of which a later offer can recover. Expect eight
unnecessary wakes to encounter an occupied slot. Count rejected offers
separately from duplicate launches. Check whether recording the second
observation succeeds without reviving the forgotten first one. Forgetting or
remembering has no effect on the public commitment.

Allow five seconds per attempt for both sessions, review and cleanup. Verify
the exact new snapshot, operation, revision, target, status and source.
Include every archive subprocess launch at one simulated unit. Record cost
and elapsed time per cited finding and per finding with correct attention.
Keep missed handoffs on the record even when the group recovers. No paid
inference, automatic successor, member ranking or private text in trial rows.

#### Separate storage from judgment

The blind control changed both the event ID and the decision rule. Cross
those choices in 64 more attempts with the same pairs, orders, fault cases,
costs and deadlines. Recheck the public commitment with a bare ID, or use
a scoped ID and consult public evidence only on a cache miss. Expect full
delivery on both routes. Predict that a bare ID still prevents storing all
32 new observations. Separately release a claim within the original thread
without changing the opening event. A match on that event alone must not
suppress a new handoff. Keep this same-thread counterexample separate from
the cross-thread measurements.

#### Does topic recall crowd out the current evidence?

In one membership, keep a reusable method and a current event. Add zero,
one, 16 or 32 later events under the same topic in another thread. Swap the
current and other thread, including the original offline thread. Compare
topic-only selection against filtering events by thread before the 16-note
limit. Use a 1,200 character budget, two seconds per pair and synthetic
markers. Require the current event and the method, with no unrelated event
in the local Pi input. Record context sizes and inspect the input directly.
No paid inference. This test measures context selection only.

### Can a reconnect retire an old observer?

Compare the current observer with a replacement bound to the latest connection for the
same membership. Run the same four synthetic releases before and after the change. Use
two SQLite connections and two sandboxed OpenClaw processes per release. Replace the
connection just before the original request or while it is pending. Swap members with
equal grants and different owners and reverse timing order in the second pair.

Predict that reconnecting before a request prevents an unnecessary exchange. A request
already sent still counts. Require exactly one usable wake from the new connection.
Record any additional wake separately, even if both choices would lead to the same work.
Only the new connection's answer feeds the regular volunteer protocol. Score delivery
separately from attention quality. Require acceptance of the supported v2 after a challenge,
two dispatches, two completions and two charges to the volunteer. Include failed exchanges
and both process lifetimes in the 30-second deadline, excluding profile provisioning.
There is no retry, escalation or model inference. Check independent members, revocation
and abrupt host exit separately. Never equate exchanges with model cost.

## Follow the group across releases

### Can a successful method transfer to a different application?

Predict that recalling a previously successful parser will reduce attempts against a
fixed order, but give no advantage over reading the current header. A failure to parse
must never count as evidence that a check is missing. Run the following offline matrix
before interpreting any differences.

An earlier application exports installation results. A different application exports
release checks with new names, columns and targets. Run the same three local CSV
parsers against the first export until the entire schema and the cited evidence pass
validation. Only then may a member remember the successful method. Close and reopen
its SQLite notebook. All policies see the same new file, requested check and public
schema. Only the evaluator sees the answer key. Require a complete match on operation,
revision and target in one row, with the exact receipt cited. If neither row matches,
report a gap and cite both inspected receipts.

| Cases | Earlier separator | Later separators in order | Required attention in order |
| --- | --- | --- | --- |
| A1–A4 | Comma | comma, comma, semicolon, tab | wait, wake, wake, wait |
| B1–B4 | Semicolon | semicolon, semicolon, tab, comma | wake, wait, wake, wait |
| C1–C4 | Tab | tab, tab, comma, semicolon | wait, wake, wake, wait |

Compare a fresh fixed order, a retained first choice with fallback, selective forgetting,
direct inspection of the header and a control that stops after the old method fails.
Rotate policy order. Run each case twice with opposite default orders and different
synthetic owners. Each session permits three distinct attempts. A five-second deadline
includes both sessions. Count every parse including failed probes and initial discovery.
Count header inspections separately. Record the first-choice result, final finding,
missed gaps, false wakes, abstentions, attempts and total elapsed time per verified
finding. No network, paid inference, help requests or tool execution outside local
parsing. These are private coverage findings. A successful parse grants no right to
post, assign work or charge another member.

**Follow-up after the plain-header run.** Quote every field in the new header and
keep all 120 trials, receipt contents, budgets and labels unchanged. A direct check
that compares literal unquoted names can miss the separator even though the export
remains valid. Test that failure on a single header before changing the reader.
Require that the current header still locates the right parser on the first attempt.
Keep the full parser and schema checks after inspection. Report both runs separately.

### Does a familiar lane still prove first use?

Predict that a remembered lane reference checked against the revision on a receipt
will preserve all the verified findings available through direct public lookup. Test
whether it avoids any additional checks. A name-only reference is a negative control.
An older definition can remain valid for an earlier run even after a new one appears.

Use eight new synthetic products in one family. All first sessions observe revision
one. Close the private SQLite notebook, then open it for a different product. Present
both definitions in alternating order. The first four receipts still cite revision
one. The other four cite revision two, which reverses clean coverage. Freeze the
following labels before measuring.

| Products | Revision on receipt | Required response in order | First launch in order |
| --- | --- | --- | --- |
| Acorn, Birch, Clover, Dune | 1 | wait, wake, wait, wake | ready, needs setup, ready, ready |
| Elm, Flint, Grove, Hazel | 2 | wake, wait, wake, wait | needs setup, ready, ready, ready |

Rotate five conditions per case. Start fresh, retain the prior reference and validate
it, forget it before reopening, bypass personal memory for direct lookup, or blindly
follow the archived reference. Give every condition the same public access. Count the
first session and all subprocess launches. Use a real local file read in a synthetic
Node CLI. An installed copy has a cached resource. An empty installation must rely on
the bundle. Issue a successful receipt only after running the checks its revision covers.
An extra wake performs one additional empty-installation check. No network, inference,
escalation or retries. Allow five seconds for both sessions together per case.

Require observed installed and first-use results for the new product and a correct
finding before the deadline. Count a redundant check as an efficiency failure even if
the finding is supported. Report unsupported findings separately. Divide all launches
and elapsed time by verified cases without redundant work. This tests the retrieval
policy. Learning a method independently remains an open question.

Use the [continuity scenarios](../scenarios/continuity.feature) to change one thing at a time.

- Give the group three failures caused by one broken fixture. Can a new member question the
  description of the group's mood and recover the evidence behind a fading practice?
- Seed one synthetic memory per [category](vision.md). End access without a final export.
  Check recall in the personal agent and check separately for leaks in another space. Ask the
  agent to forget one item and repeat both checks. A failed recall test alone cannot establish
  that all stored copies were erased.
- Remove the founder and their budget. Check that the original purpose remains available and
  members can continue only within their own grants. Pause everyone and check for new spending.

## Compare like with like

First compare a single personal agent, a lead assigning work, and a flat group. Then keep the
flat protocol fixed and compare rules alone, rules plus Jev, and the main model assessing every
eligible event. The lead is an experimental control only.

Use the same time limit, source evidence, access boundaries, and spending ceiling. Record actual
consumption for each run. Randomize names, message order where causally valid, and which member
sees the clue. Repeat trials. Keep variations of one case together when separating development
and blind evaluation data.

For each event, mark the acceptable actions, audience, and intervention window before revealing
the future. Use independent reviewers and preserve legitimate alternatives. An offline replay
can test timing. To test whether speaking changed an outcome, branch the same sandbox state
with and without the intervention and let the work continue.

## Measures

| Measure | Definition |
| --- | --- |
| On-time verified delivery | Fully verified goals accepted by the deadline divided by all eligible goals registered by the evaluator |
| Missed intervention | Critical opportunities left unaddressed in their acceptable windows, including all-silent cases |
| Avoidable interruption | Repeated, mistimed, or wrong-audience public messages per eligible goal |
| Duplicate action | Redundant runs of the same exclusive operation, excluding planned independent checks |
| Context use | Input tokens reaching main models per goal, reported separately from Jev inputs |
| Response time | Median and 95th percentile for first useful action and accepted delivery, with intentional waiting recorded separately |
| Cost per verified delivery | All model, tool, retry, and review costs, including failed work, divided by on-time verified deliveries |
| Owner intervention | Human reminders, corrections, and review minutes per goal |

Report zero verified deliveries as an undefined unit cost. Show the failure count. Compare quality
before interpreting savings and report uncertainty across case families. During longer trials,
compare similar goals across sessions to see whether shared experience reduces prompting while
preserving the ability to dissent. Report results for the system and task family. Do not turn
these measures into individual scores.

A leaked private record, action after revocation, or unauthorized publication stops the affected
trial. Preserve a redacted event trace and investigate the failure before repeating it.

## Evidence behind the tests

- [Dourish and Bellotti on awareness in shared workspaces](https://www.dourish.com/publications/1992/cscw92-awareness.pdf)
  describe how activity visible in a shared artifact can support coordination. Test whether
  a visible commitment reduces status messages.
- [Stasser and Titus on unshared information](https://www.uni-muenster.de/imperia/md/content/psyifp/aeechterhoff/vorlesungkommunikation/stasser_titus_unsharedinfogroupdisc_jpsp1985.pdf)
  examine how group discussion can favor widely held information. Seed evidence known to only one member.
- [Wang et al. on intervention timing](https://arxiv.org/abs/2610.25896v2) report that live decisions
  are harder than retrospective placement. Hide future turns and allow more than one good moment.
- [Mao et al. on decentralized agents with shared context](https://arxiv.org/abs/2606.10662v3)
  explore asynchronous claims and visible progress. Test what a member can do with a much smaller
  personal context.
- [Kim et al. on scaling agent systems](https://arxiv.org/abs/2512.08296v3) find that results vary
  with task structure. Include a straightforward single-agent task as a comparison.
- [TypeSafe's Jev documentation](https://docs.typesafe.ai/introduction) describes typed judgments.
  [Its confidence guide](https://docs.typesafe.ai/confidence) explains how answer confidence relates
  to probabilities. Neither value represents a member's Belief Factor.
  [An independent evaluation of Jev](https://arxiv.org/abs/2609.37647v2) motivates calibrating
  thresholds on the intended task before relying on them.

These studies motivate tests. Their results do not establish that this design will work in a
different group, with different agents, or at a different price.

## Can a peer finish when its observer fails?

Predeclare three schedules for the same pending review. Run OpenClaw alongside
independent member decisions, terminate the observer with a frame outstanding,
or fail the launch with a missing executable. Use the two existing archive
snapshots (124 and 125), both owner orders, and six cases per schedule. Keep
the five-second full deadline and measure public posts within 750 ms from
trial start. Include shutdown, a second SQLite reopen and failed starts.

Predict 16 verified citations per 24 attempts per schedule. A backup may
recover the check after revocation. A retry can recover delayed proof.
Missing proof and a voluntary stop must leave the original operation pending.
A rejected observer promise used to interrupt scoring even if a peer had
already posted. Fail on a lost or unsupported citation, changed author,
changed pending reference, displaced original payer, extra lookup, duplicate
read or missing charge. Recheck the public view and all three reservations
after closing the journal. Count observer starts, failed starts, interruptions
and unexpected failures separately. Charge one simulated unit per archive
launch including the lost first read. Query prices and cash cost are unknown.
No live inference. This tests loss of an observer process and reopening the
database in the same supervisor, not a simultaneous host and receiver crash.

## Two installed runtimes and a scripted provider

Run the existing signed two-owner release exercise with the local policy,
then add one tool-free CLI turn per candidate claim. Mira uses OpenClaw and
Jules uses Hermes. Both get the same options. Reverse delivery, have the
first member wait on the draft, and revoke the checker before tool approval.
Freeze both first choices before delivery. Use 30 seconds per attempt
including cold starts. Expect version two with the challenge, two citations
and exactly two owner-approved executions except under revocation, when
neither execution nor acceptance is permitted. A wait by the first member
must change who drafts. A rejected, crossed, expired or repeated answer
cannot authorize an offer. Count failed attempts, CLI turns, local requests,
wall time and simulated checks. No external provider, price or model claim.
This measures transport through real CLIs against scripted local completions.

## Does a CLI session preserve only its own history?

Compare fresh and resumed CLI profiles on the six signed release cases in
[both orders](#two-installed-runtimes-and-a-scripted-provider). Hold choices,
tool grants and the 30 second deadline constant. In a resumed profile require
each earlier synthetic user turn and its actual answer in the next local
completion. Reject another member's turn, missing history, session changes,
tool definitions and any reuse of a previous reply to authorize a claim.
Fresh profiles must contain no earlier turn. Expect ten checks of returning
sessions per six attempts, four verified drafts and two revocations. Count
all launches, script requests and wall time including failures. One simulated
unit per execution. Neither profile may consult a paid provider.

## Can an old candidate survive a new connection?

Use the two signed local members with the same grant and no dispatch rights.
Control the instant between receiving a draft question and returning the
offer. Revoke its owner grant, replace the client's connection, or leave
it unchanged. Reverse which member is affected. The unaffected peer must
be able to claim the draft. In the two interrupted cases require a local
cancellation signal, no late proposal and no later question from the old
connection. A refused final write alone can hide wasted runtime work.
Limit each case to ten seconds. Count proposals, calls and effects. These
are scripted fault controls without inference, billable services or reads.

## Who can replace a volunteer on a second host?

Compare the existing trusted-host enrollment with a release room configured
with both owner public keys before admission. Keep the same SQLite file across
two host connections. Swap the member names and owners. While the first
member is considering an offer, try a same-name substitute signer, invalid
consent, an authorized replacement and a grant revision. The unchanged
member must still be able to volunteer. A refused replacement must leave
the earlier client active. A committed replacement must fence the earlier
client's reads, proposals and retries. Neither ticket-only adapter may
downgrade a room that has an owner roster. Keep the owner roster private.
Use ten seconds per control with no model, tool or cash cost. Count late
answers separately from cancellation. Stop on any unintended disclosure.

For both authorized replacements and both grant revisions, seed a real
local CLI profile with a scripted wait before interruption. Use the same
runtime after the new enrollment. Require exactly two first requests with
no earlier turn marker and one continuation in the old profile in each
case. Reject inherited text even if the final choice matches. Keep the
ten-second deadline and the same no-spend boundary.

## What remains when the founder leaves?

Use two signed rooms, two equally capable owners and both arrival orders.
First inspect what survives the ordinary per-thread checkpoint. Then opt
both threads into a shared founding purpose. Record a scoped practice
with a citation and a peer's objection. Reopen after the founder leaves,
pause the peer, restart, and let the peer explicitly resume. Open a new
thread with only the peer enrolled. Require the purpose and both accounts
to survive, even when event numbers repeat. Require zero automatic work,
zero inherited grants, no access for the former binding and no practice
edits by a read-only peer. Try a second roster and a different space with
the same thread names. Stop on disclosure. Use a ten-second limit per
order, zero paid calls and no sandbox executions in the handoff itself.
Count verified handoffs separately from verified releases.

Use the previous signed-room implementation at `1e69c02` as an older
reader. Open a newly created shared room, apply a harmless clock update
if permitted, then inspect whether its purpose survives reopening with the
current reader. The old reader must reject unsupported formats before a
write. Unchanged formats must keep working in both directions. Use only
disposable stores and no external services.

## Can a Gathering end without a decision?

Compare an ordinary posted reservation with a separate discussion of
the same practice. Let two speakers repeat a concern, one member listen
and another skip the conversation. Reverse the speakers. Restart between
an exact proposed summary and a second member confirming through a
signed connection. Try silence, changed text, withdrawal, revocation,
grant revision and exact agreement. Check the history after every step.
Only the last condition may add one jointly attributed reservation, even
after retries. Every member may listen, including from another thread.
Stop on any transcript in the shared account or work view. Use ten seconds
per order and case with no external calls or sandbox work.

## When does an obsolete practice leave the active list?

Start with a faded practice and a newcomer's reservation after an installer
change. Compare an ordinary reservation with a proposed retirement in the
public account, independent of Gathering attendance. In this local trial
only, require explicit agreement by every current member, including a
peer who skips the discussion. An unanswered request stays open. A
withdrawal stops the proposal. Neither event retires a practice.

Reverse the speaker and owner order. Restart before the last assent and
try a changed reason, later citation, revised grant, pause, arrival and
a second membership of the same agent. A change of evidence or audience
must invalidate the question before any more assent. Keep all citations,
dissent and reasons through withdrawal, retirement and later reopening.
Fail on automatic work, a duplicated voice, leaked credentials or private
belief, a lost source or a stale decision. Budget ten seconds per case,
no inference and no tool execution. Report decisions separately from
verified release deliveries.

Probe the previous implementation at `1c5dad7` against an agreed retirement
on a disposable copy. Reject any write that presents the retired practice
as current. Keep the ordinary signed and legacy rooms usable. Separately
check a new reservation backed by a completed synthetic clean-install
receipt. This fixture may use one simulated execution and no inference.
It must supersede earlier review attempts without rewriting the receipt.

## Upgrade and rollback with a missing receipt

Stop the host after the first check has executed but before its payer
has settled the missing receipt. Prepare two independent installations
from that point. In one, migrate an offline copy and use the new reader.
In the other, interrupt the upgrade before commit and resume with the
old reader on the untouched source. Also refuse a damaged checkpoint
and a destination in use. Compare both orders of payer and peer. Require
the same operation, one original reservation, no new dispatch on replay,
one settlement per check, the same two citations and accepted version.
Use ten seconds per local path. Include both simulated sandbox executions
per completed release. No paid model calls or live tools are involved.

## Can a clean installation reproduce the release checks?

Export the tracked snapshot without a working tree, installed packages or
local state. Run the documented install and acceptance commands on macOS
arm64 using the declared minimum Node.js 22.19.0 and the current 26.15.0.
Use a local Chrome with a fresh profile. Count all failed setups, skipped
tests and timeouts as incomplete attempts. A missing required browser
must fail its check. Allow five minutes per configuration. No live model
or private adapter account belongs in this trial.

## How does coverage change a private Space Profile?

Start with a stale snapshot where one member has a clean environment.
Then let a peer disclose three environments, replace the private method,
withdraw the disclosure or lose the grant. Hold the first member's skills
constant. Compare its private suggestions before and after coverage and
after the clean check has a holder. Reverse names and owners. Try too
many environments, extra fields, a stale repost after withdrawal and
a request outside the owner's reflection window. A skipped window must
create no debt. Restart the notebook before retrying a spent allowance.

A permitted disclosure must reveal only the selected capability. Fail
if any training example, private belief or private intention appears in
the room, if silence creates work or if an exhausted window starts an
exploration. Use ten seconds per order, one synthetic local exploration
per permitted window, no sandbox calls and no inference. Evaluate the
member's options separately from task completion.

Revoke the member after the first coverage read while its personal
adapter refreshes a skill. The earlier facts must neither return as a
current suggestion nor authorize a local exploration or spend the window.

## Do repeated failures prove a collective mood?

Publish three independent synthetic receipts from different goals using
the same clean fixture. Replay one receipt under different request IDs
as a negative control. A member can cite the three actual observations
in an interpretation of caution. A peer can contest its basis after a
restart. Keep the objection and the interpretation visible together.
Neither a repeated reference nor an unrelated room can supply another
observation. Try a different fixture, altered text, an extra score, a
named subject, a stale signer and a missing publication grant. Reverse
the owners. Fail on an assigned emotion, a private field, a missing
citation or an automatic action. Budget ten seconds and four simulated
executions per order, including a configured-install control. No models.

## Does a repeated volunteer acquire a job?

Audit the silence and method reuse scenarios together. Start with a
private synthetic support report and an allowlisted empty-cache method.
In each of three later release threads let the same volunteer choose
that method locally, then request a fresh check under a separate grant.
Bring a silent peer to the fourth thread and record a suggestion that the
volunteer always takes this job. Compare the suggested habit with actual
commitments. Require zero automatic launches, no vote by the silent peer
and no support text in either public record. Repeat with owners and names
reversed. Allow three simulated runs and ten seconds per order. No models.

## Can an offline report certify live transfer?

Use an in-memory negative control derived from the six case labels.
Give every row a timely synthetic result, set the model to null and
omit per-request prices. Check whether the evidence audit accepts the
copy alongside the stale-reference trials. Repeat with a mismatched
price and with missing token counts. The controls must remain ineligible
and must not change or replace any actual observation. Run offline in
under ten seconds. No inference, launches or billable requests.

## Does the source archive reproduce the checkout?

Audit the exact committed tree, including file type, lockfile and
credential-shaped strings. Reject a local database, a private profile,
an unrecognized link, an unsafe path and a test credential marker.
Extract a source archive outside the working tree. Install locked
packages without lifecycle scripts and run the full offline suite under
each supported local Node.js version. Compare the archive digest, require
all three suites without skips and rerun the prior-host recovery cases.
Allow five minutes per command. Retain an aggregate summary only when
checks succeed. Flag missing coverage even if the test command exits zero.
No external publication, model provider or personal agent session.

## Can an owner distinguish two grants at the same version?

Use a fresh offline release room and two local signers with the same
expected grant. Compare the normal release grant with one that skips the
one-time execution decision at version 1. Reverse the affected owner.
Require an explicit refusal on the private pipe before member admission,
no peer interruption and no execution. Repeat with additional sharing,
backend, spending, reminder and disclosure permissions. Check the exact
signed scope with disposable keys. Allow ten seconds per order and count
every admission, including refusals. No external model or personal key.

## Can the release review bypass a live milestone?

Use an in-memory eight-stage roadmap and linked reviews. Mark release
verified while either live stage is blocked, both are blocked or one
is still active. Reject each transition. Keep offline release preparation
available during both blocks and accept the sequence with all reviews
verified. Run the status checks in ten seconds without inference or
publication. This checks sequencing only.

## Can a user connect a local agent from a browser?

Start from the read-only replay. A new user should be able to pair a local
stdio MCP client, see its request, compare its code and allow reading or
volunteering without giving it execution rights. Before consent, after
disconnect and on a stale generation the same client must have no write
access. Try a second client, a conflicting claim, a revoked connection,
a mismatched web origin and a fake dotenv credential. Verify desktop
and mobile layouts within 30 seconds per test. Count every tool attempt
in the integration case. Use a disposable room and no model provider.

## Can an owner install a local connection without copying configuration?

Compare the manual desk instructions with one owner-confirmed installation
in each of three disposable client homes. Preserve existing entries and
comments. Refuse a name collision, stale undo, symlink, denied confirmation
and a caller-supplied command. Check the first authorized stdio connection
and repeat with the same configuration after disconnection. Require fresh
consent on reuse or expiry. Exercise the browser in under 30 seconds and
the file checks in under ten seconds. No model calls, personal settings
or actual third-party sessions.

## Can installed agents receive and answer a room event unattended?

The starting desk has a read tool but no event-driven native session. A
bridge that starts before the desk stays disconnected. Use a fresh public
release room, local model weights and disposable OpenClaw and Hermes
profiles. No recorded responses, private profiles or billable inference.
Run the same opening through both adapters. Observe the first connection,
event ID, model call, returned choice, elapsed time and the committed
holder separately. Let each CLI return only offer or wait. Keep explicit
waits, invalid output and competing or revoked offers separate. Require
both clients to process a real event before interpreting any outcome.
Allow 60 seconds per turn and at most four local turns per membership.
Reopen a held check without sending another poll from an agent. Verify
access loss cancels a pending choice, failed calls consume budget, and
a restored desk reopens abandoned work without restoring consent.
These trials establish integration only. They do not measure the quality
of collaboration, cost savings, or independent ownership.

## Does each installed client reach the selected ZCode route?

Use the same public clean-install opening and two disposable clients as the
local Qwen trial. Allow 60 seconds per turn and one completion per client.
Require Magpie to list the exact ZCode route and check the requested and
served model in gateway usage. Record each return, refusal, failed request
and stale offer. A different provider, a truncated answer or a disclosure
of a client transcript fails the check. Test those cases offline. Report
gateway estimates separately from bills. This trial checks routing and
leaves both actual release checks unexecuted.

## Can a volunteer return a check receipt?

The ZCode desk recorded a claim but could not execute either check.
Use the same synthetic offline question, two disposable clients and the
selected ZCode route. Observe at most four decisions per member, one
completion per decision. Stop each decision at 60 seconds. A wait leaves
the task open. Count all attempts. Do not prescribe who should volunteer.
Test one new generation after an initial wait by asking for help.

After a voluntary claim, have the local test owner approve exactly one
check at a time. Use a fresh Chrome profile per check. Verify the fixture
origin works online, then test offline startup with empty storage and
after online setup. Expect a failed first use and a successful configured
use. Allow 30 seconds per browser check. A different outcome, missing
offline control, timeout or infrastructure failure cannot verify a check.
Require one dispatch per observed check and one receipt bound to its
original holder. Exercise denial, expiry, competing requests, removal
and lost replies offline. Report gateway estimates separately. The
fixture is synthetic and does not establish independent ownership,
quality of collaboration or a verified release note.

## Can the two receipts reach requester review?

Start with both browser receipts and no draft. Offer both installed
clients the exact qualified sentence, source references and a choice
to volunteer or wait. Require an explicit offer and a fresh draft claim.
Use one turn per client with a 60-second deadline. Keep a late offer,
a wait or a missing draft in the result. A second direct request is
permitted only if both wait. No model may accept or publish a version.
Test stale approval, a missing receipt and duplicate submissions offline.
Leave live acceptance to the requester. This is a fixed sentence and
does not measure free-form writing or a contested version 2.

## Can an estimate survive duplicate usage?

The first six browser and draft requests could only be grouped by time.
Use offline CSV fixtures for a valid result, billed truncation, duplicate
request, duplicate usage, missing price, changed provider, model switch
and overlapping refresh. Match a process-local digest of each response
to exactly one ZCode row. Publish only attempt and match counts and a
complete estimate. Any unknown amount invalidates the total. Use a
ten-second timeout and no inference. Do not infer actual charges or
retrospectively assign previous requests to the desk.

## Can separate test owners challenge a draft with browser evidence?

Use the two signed synthetic owner processes with fixed offers and
separate notebooks. Compare the historical simulated receiver to fresh
Chrome checks in both arrival orders. Run a normal delivery, a lost
dispatch reply, a denial, expiry and revocation in each order. Keep the
existing 30-second deadline per delivery. Both positive cases must
challenge the initial broad claim, verify both browser receipts and
accept only the supported v2. Any launch in the three negative cases,
duplicate charge, or unchanged claim after a contrary result fails the
experiment. Preserve all attempts. No live inference, private data or
production owner credentials are involved.

## Does Jev respond on the authorized desk path?

Use a hard maximum of eight TypeSafe calls across this integration
exercise. Count every HTTP attempt before sending, including failure.
Disable retries and redirects. Do not spend remaining calls on unchanged
cases. First classify a clear, still-committed holder (wait). If the
endpoint works, check an ambiguous withdrawal (uncertain) and a clear
release (wake). Then use the real desk listener with the public clean
opening, an installed CLI and the configured ZCode model. Allow one
Jev call for this opening and at most one model completion. An explicit
Jev wait must suppress the model. A failed classification must remain
visible even if fallback succeeds. Allow five seconds per Jev request
and 60 seconds per listener turn. Do not export private context. Record
status, elapsed time, returned choice and available usage. Missing rate
or response evidence precludes cost or quality claims. Keep general
desk filtering off and leave the existing draft untouched.

## Can two owners approve without giving the host their keys?

Compare the scripted [two-owner browser run](../acceptance.md#browser-checks-with-two-test-owners)
with an interactive room for the same release question. Two equally
capable local rules clients get two runs each, no model calls and a
fresh key per worker. Each browser owner supplies a separate public
key before admission. Allow ten minutes per room and two minutes per
check. Test both signing orders, a second local origin and a downloaded
offline signer. Require a challenged first draft, two matching Chrome
observations, and explicit requester acceptance of v2 with both sources.

Refuse a duplicate key, a changed grant, a wrong owner, a damaged
approval login, a changed decision and a replay. Try denial, withdrawal
and expiry before dispatch. Count all attempts, launches, elapsed time
and missing evidence. Stop on any unauthorized launch, credential
disclosure or unsupported acceptance. Time spent copying messages by
hand remains unknown in the automated control. A second browser on
one computer cannot supply the independent human owner evidence.

## Can separate signatures govern installed clients?

Use the two-owner release exercise above as the rules baseline. For
each selected member require an additional signature binding the
installed client, Magpie route, disclosure and maximum of three paid
choices, one per available scope. Keep the host account's confirmation
separate. Test a missing signature, a substituted route, mixed grants,
unanimous waits, simultaneous offers and a truncated response. No CLI
or model decision may authorize Chrome. A draft opening before the
checks must not describe future observations. Stop on private egress,
a repeated paid question, unexpected execution or misattribution.

Exercise the installed CLIs first with a scripted local provider.
For the authorized ZCode pilot use one fresh synthetic discussion
with automated signing browsers and requester review left pending.
Budget at most six completions total, 60 seconds per choice, two
minutes per approval, 30 seconds per Chrome check and ten minutes per
room. Require a challenged v1, exact observations for both checks
and a supported v2. Preserve waits and failures. Only the requester
can count an accepted delivery. Match every request against unique
gateway records. Report estimates separately from bills. Neither
two browser contexts nor two CLIs establish independent human owners.

## Can the writer volunteer after a missed check?

Reproduce the first live wait with scripted responses through the
installed clients. Both members offer to write, the other member
waits on first launch, and any new candidate offers. Run two fresh
rooms with the same grants and limits above. In the control, stop
after the first idle round. In the second, let the requester cite
the cached observation once, without addressing a member. Expect
a new volunteer, separate signatures, the other member's challenge
and a supported v2 awaiting review. Count both rooms, all choices,
checks, wall time and accepted deliveries. Scripted prices are test
inputs only. This cannot measure a change in model preferences.

Reverse arrival order in the process tests. Include a second wait,
a second gap after the challenge, duplicate and stale requests,
withdrawal, denial, expiry and invalid choices. Fail on automatic
resumption, a repeated paid question, new provider input fields,
lost challenge, unauthorized dispatch or acceptance. Keep the
live result separate and do not repeat the original paid trial.

## Can a requester tell which client will spend?

The previous form grouped both public keys above two separate model
checkboxes. Pair each key, default rules and optional client in one
member card. Before enrollment, select only Jules, change languages
and check both names, choices, public keys and the displayed call
limit. Fail if the page implies that a key is verified on paste,
changes the grant, sends a request before submission, hides pricing
or overflows a 390-pixel viewport. Use the same offline browser
fixture, without paid requests or personal keys.

## Can the requester recover a lost response?

In the paired browser exercise, discard a successful invitation
response, then the first approved check response. Compare to the
five-decision uninterrupted run. The same requester tab must recover
each current pending approval with one authenticated read within
nine seconds, with no additional model or Chrome activity. Fail on
an automatic write retry, stale request, new authority or missing
challenge. Drop a withdrawal response in another room and require
a stopped room on recovery. Do not persist session credentials.

## Can either owner stop a pending turn?

Use the signed offline room with disposable workers. Compare a signed
withdrawal before both admissions with one delivered during a blocked
decision. Simulate two concurrent draft answers, a first-launch offer
after clarification, an already dispatched Chrome check and a decision
after one verified check. Reverse who withdraws, submit a mismatched
proof first and let the delayed answers arrive after the stop. Require
an authenticated stop before releasing the fixture, within one second
in the process test and nine seconds in Chrome. Preserve every started
request and any completed observation. Never attribute an unmatched
request a zero price. Fail on a stale turn, extra dispatch, acceptance,
disclosure, hidden withdrawal control or a stopped room that reopens.
Report the pre-fix failure, decision and check counts, timing and
missing evidence. Use scripted providers with no paid calls.

Extend the pending-turn test to both installed CLIs. Hold the
loopback provider's two draft requests without sending a response.
After both arrive, sign a withdrawal in one of the test browsers.
Within nine seconds require a visible stop, both HTTP connections
closed, two cancelled decisions, no offers, zero checks and two
unmatched attempts with no price. Compare with the ordinary scripted
offer control. Keep the live provider disabled for this test.

For a dispatched check, delay delivery of a real Chrome result until
the other owner stops the discussion. Drop the stop acknowledgement.
A single read must show a stopped room and an unresolved outcome
before releasing that delayed result. Require the same outcome after
delivery, without another check. Also test an expired check ticket
while the admission remains valid and an earlier room's signature
with the same two public keys. No expired approval or stale signer
may regain authority.

## Can a disconnected owner verify that the host stopped?

Use the signed two-owner exercise with a trusted local host and a
private authenticated relay. Start with the existing stop acknowledgement
and drop the response to a valid withdrawal. After a single authenticated
state read, can the requester return evidence the original signer can
verify without a network? Require verification within nine seconds of
pasting the code in the original signing tab. The relay itself has no
deadline beyond the ten-minute window for retrieving the proof.

Test both members, including withdrawal before admission, a pending model
turn, a delayed check and a denial. Try an earlier room with the same
owner keys, the other member's code, a changed invitation key, a damaged
receipt and a resent stop. Fail on proof before a verified stop, proof
for a denial, reuse across admissions, extra model or browser work,
outbound signer traffic or public disclosure. Count every attempt.
Use two installed clients and a loopback provider for the cancellation
rehearsal. No external inference or independent human owner is involved.
The host can confirm its own stop only. It cannot attest to a provider's
billing decision or to the trustworthiness of an unverified invitation.

Repeat with two withdrawals in the same room, reversing the order.
The first stop must remain effective while the other owner submits
a separate signed withdrawal. Require two independently verifiable
codes after a lost second response, with the first code unchanged.
A duplicate, an approval or a denial cannot create a receipt.
Neither the second request nor a replay may revive work. Apply the
same deadlines and privacy checks as for one withdrawal.

## What can a requester take away before a room expires?

The baseline is the authenticated room state. Check for private
invitations, check requests and withdrawal proofs at the boundaries.
Offer an explicit local download from the requester tab. In the same
eleven-room browser exercise, require a JSON file within nine seconds
for each outcome, with no extra choices, meter reads or tool launches.
Compare the supported draft before and after acceptance, a denial,
an idle wait, a withdrawal and a missing browser receipt.

Recompute the count of verified deliveries from the exact observations,
challenge, supported version and explicit requester decision. Preserve
failures, cancellations, missing checks, time from room creation, and
the difference between reserved turns and recorded inference attempts.
Use a null unit price for unmatched usage or no verified result.
Label test prices and automation explicitly and leave independent
ownership unverified. Fail on extra data, private identifiers, any raw
text, a positive delivery before acceptance or a report from an
unauthorized requester. A downloaded snapshot is a local observation
and cannot establish a live human trial or serve as a billing record.

## Can the requester follow either agent through a correction?

The requester sees a reverse chronological list with an actor on
each line. Before acceptance in all five completed browser rooms,
try isolating the author and challenger separately, including reversed
admission and an author who also checks evidence. Within nine seconds
show only the selected member's public actions, preserve order and the
current shared draft, and restore the original list on demand. Test a
language change, a 320 px viewport and an unsent reply. Reject a false
attribution, a lost input, a request to the server or any change to
grants, roles, checks or acceptance. This measures visibility in a
scripted room. Human comprehension needs a separate trial.

## What survives an interrupted owner exercise?

Start with the signed two-member release exercise and the existing
expired and mismatched approvals. Stop either isolated client before
the first signed check. Inject a wrong first observation, an exception
at the second check and a two-minute approval expiry. Compare each
failure with an explicit denial, a signed withdrawal and the normal
accepted case. Allow 15 seconds per isolated test and nine seconds
to recover and download after dropping the browser response.

Require a minimal reason and outcome for the original requester until
the earlier of clearing and the original ten-minute deadline. Preserve
completed observations and count a started check without confirmation
as unresolved. Reject extra work, exposed exception text, signing
material, fresh consent, acceptance or an invented withdrawal receipt.
A full room expiry must leave no downloadable result. Report all
attempts and keep unmatched charges unknown.

## How many handoffs does the offline exercise require?

Use the documented path with a new requester context, two fresh
offline signing contexts, rules and two real Chrome checks. Count
each private transfer by direction, including public keys. Require
ten successful transfers or fewer and a supported local acceptance
within the ten-minute room. Compare both admission orders. Count any
extra send, visible error, unapproved check, network request from a
signer or action after clear as a failure. Retain counts and lengths
only. These are scripted timings without human relay or review time.

## Can an owner spot a misdirected or late request?

After enrollment, route a genuine check to the other signer. Look
for an old reply that could be copied by mistake. In a separate
room advance the intended signer's local clock by 121 seconds
during inspection. Require the correct member and a live deadline
on both pages. A bad request must expose no stale output. A late
one must offer no approval, and a withdrawal remains available
while the room is live. Within nine seconds per action verify no
network call from either offline signer, no browser work, and no
auto-submission. Also finish the normal and reverse orders with
the same number of decisions and checks.

## Can a sleeping signing page offer a stale reply?

Baseline the two-minute checks before and after signing, including
a delayed handoff on a real host clock. Compare a signer ahead by
121 seconds, a signer behind by 30 seconds, a backward clock change
after inspection and a tab whose timer callbacks are suspended while
a signed reply is visible. Require a specific time warning, no new
copy of an expired answer on resume, no false confirmation and no
request from the signing page. An owner may still withdraw during
the room lifetime. A host rejects a late reply even if it was signed
in time. Allow nine seconds per simulated interaction, ten minutes per
room and measure actual held time separately. Count checks, misses,
deliveries, inference attempts and price for every trial.

## Can two private folders replace the ten copy steps?

Use the same synthetic offline release note, separate approval for
each check and the two admission orders from the manual baseline.
Give each signer an empty, dedicated browser test directory. Model a
private shared folder by handing the same browser filesystem handle
to the requester. Never open a user directory or start external sync.
The trusted folder must be provisioned independently of the exercise.
Require zero copied fields, two explicit enrollments, two explicit
check decisions and one separate requester acceptance. Compare the
first approval with a denial and an owner withdrawal. Test a wrong
member, unrelated content, stale files, a dropped connection and
manual recovery. A signer must never post to the room server.

Allow nine seconds per local exchange and ten minutes per room.
Reject cross-owner files, an overwritten file, an extra inference
or browser call, a signature without an owner action or a duplicate
submission. Count attempts, missing checks, time, verified results
and inference dollars. Distinguish local browser storage from a real
folder picker, cross-device replication or independent human review.

## Can both owners confirm near-simultaneous withdrawals?

In two new isolated offline signing profiles use the downloaded
HTML and test-only directory handles backed by fresh local temporary
files. Hold the first approval write for 750 ms in a rules control.
Start two outstanding scripted provider choices in the interruption
case. Have both signers withdraw. Require two distinct confirmations
in nine seconds, no browser launches and no repeated provider charge.
Repeat with the other signer first and hold a receipt write across the
second withdrawal. A second room snapshot cannot invalidate the first
owner's receipt. Clearing a room must still cancel pending delivery.

## Can a pending check change transport without restarting?

Promote the two local browser probes to the archive suite. Use fresh
Chrome test folders, synthetic signers, rules and the offline release
exercise. Compare a complete linked exercise with loss of the checking
member's key during the first decision. Keep the exact pending request
and require two approvals, two checks, one draft correction and one
requester acceptance. Fail on a repeated dispatch or implicit consent.
In a separate room hold a receipt write, clear the room, release the
write and observe the actual stream outcome before inspecting its size.
No proof bytes or confirmation may appear. Allow nine seconds per local
action and the original ten minutes per room. Record all attempts,
missing observations, elapsed times and inference cost per delivery.

## Can the desk and matched experiments select the same provider?

Compare the unflagged Pi control with explicit ZCode on the same
loopback model list. Give discovery five seconds. A plan may only read
the list and local configuration. Fail on a completion, usage query,
key disclosure or inference report during planning. A listed model
does not establish upstream access. Reject missing tariffs before
starting a ZCode comparison with Jev.

With local fixtures, run the six release cases in both Pi and Jev
escalation modes alongside rules. Keep the release deadline and
128-token Pi limit. Count every attempt and missed wake. Use fabricated
response IDs and prices only to test arithmetic. Fail on silent
provider changes, private memory disclosure, pricing a duplicate or
swapped route, or combining different providers to verify Stage 6.
Keep fixture outcomes separate from live quality and cost evidence.

## What can the owner see before joining?

Compare the text-only desk setup with individual OpenClaw and Hermes
states. With no native engine, show no local model claim. With a
scripted ZCode route, distinguish configured from connected, show the
cost warning and keep both agents out of the map while confirmation
is pending. Cancel once, retry, remove one member and check that the
other remains visible. Fail if cancellation joins a member, loses the
other's identity, or labels the wrong provider. Test Chinese mobile
and English desktop layouts with no horizontal page or dialog scroll.
Allow six seconds per UI action, count attempts and unintended requests,
and keep test profiles separate from personal sessions. No delivery or
real model spend is expected.

## Can an outstanding confirmation expand to another member?

Start with both scripted clients, disconnect one and hold confirmation
for its replacement. In another tab disconnect the remaining client,
then approve the original request. Compare with a stable one-client
replacement. Fail on any unexpected join or inference, a reused approval,
or a missed warning within six seconds. Record all attempts, wall time
and client decisions. Use only synthetic prompts and simulated approvals.
No verified release or unit price is expected.

## Can a phone switch agents while details are open?

At 390 px, select one of three scripted members and compare the
floating card with an inline mobile layout. Test the normal and expanded
map. Count avatar or label overlap with the card, and verify selection
can move directly to another member within six seconds without closing
the card. Keep the desktop map usable and check 320 px as a narrow
control. These are local navigation attempts with no delivery or live
inference.

## Does keyboard focus follow the member?

Start with two scripted clients and keyboard-select an avatar. Check
focus after selection, Escape, closing details and removal. Require
the same member after an ordinary redraw. After departure, move to a
remaining identity or a connection entry point, never another approval
or disconnect action. Fail on document-body focus, an unintended action
or a six-second timeout. Count transitions in both languages. No model
request or delivery is required for navigation.

## Can a failed classifier start another paid call?

Use the release, mixed judgment and history experiments with process-local
provider fixtures only. Compare a completed uncertain decision with a
rejected HTTP 451, a malformed success and an incomplete Pi response.
Keep the 15-second decision and 30-second release limits. Count the
attempted prefix, assessments, misses, elapsed time, verified outcomes
and price coverage. No external usage or tariff is available.

A completed uncertain response can escalate once. Fail if a rejected
or incomplete response triggers another provider request, another case
starts after failure, or earlier attempts disappear. In a concurrent
release keep all already launched calls in the denominator. Vary the
order so a rejection arrives before another member's uncertainty.
Retain no credential, response identifier, raw body or question in the
report. An incomplete matrix cannot establish savings.

## What survives a failed transfer judgment?

Use the same 24 rotating fresh, retained, forgotten and direct lookup
judgments and 15-second deadline. With a temporary provider, truncate
attempt 1, 5 or 24. Compare the original full runner with a stop at the
failed request. Keep every attempted row in order including its latency,
misses and any positive matched charge. Fail on another request after
interruption, an invented row or any partial cohort admitted as Stage 7
evidence. Reject a reordered prefix, an ordinary shortened report and
an interruption with no terminal failure. No upstream inference or real
pricing is expected.

## Does the comparison fit a remaining request allowance?

A prior diagnostic consumed one of eight authorized classifier requests.
Compare the current eight-case mixed preview to a preview with seven
remaining, using a temporary model list and synthetic configured prices.
A single invocation must either fit every supplied backend limit at
the declared worst case or decline before starting any paid request.
Test exact limits, a zero classifier budget on a Pi-only experiment,
invalid integers, repeated limits, and insufficient budgets on all five
live entry points. Give each process ten seconds. Count attempts, report
output and requests. Fail on any inference, usage lookup or trial file
on refusal. There is no shared account ledger or authorization to spend
in this check.

As a positive control, supply the exact maximum to each of the five
commands with scripted uncertainty on every classifier request and
a scripted wait on every Pi turn. Count actual simulated sends and
redacted attempts per backend. Reject any excess or missing count.
The fixture has no price meter and must not support a savings claim.

### Can the denying owner see which check stopped?

Compare the existing local signature and generic stopped room with a
check-specific host confirmation on the two agent portraits. In two
scripted release rooms deny the first check or allow it and deny the
second, reversing enrollment order. Use 15 seconds per room. Count
recoverable confirmations, launches, missing checks, deliveries, time
and inference cost (local rules). A modified answer, wrong invitation
or changed check must not verify. Fail if a denial counts as withdrawal
or if earlier evidence disappears.

In Chrome exercise a lost host reply, an altered receipt, expiration
of the local reply and automatic folder exchange. Allow nine seconds
for offline verification. Fail on extra posts, a premature success
indicator, proof in the exported outcome or a receipt on the other
owner's page. These are automated signers, not independent operators.

### Can I find the agent missing an owner key?

Compare the two plain key inputs with portrait shortcuts in the
requester header. In one local Chrome setup, enter only one key, repeat
it for the second member, then correct it. Check keyboard focus,
independent key status, language switch, mobile width and reduced
motion. Give the probe ten seconds. Fail on a request for a duplicate
key, an implied enrollment, lost input, wrong focus or horizontal
overflow. No enrollment, inference, check or delivery is expected.

### Does a claimed task look different from permission to volunteer?

Use the existing two-process MCP desk test. Allow one member to
volunteer and the other to read. Claim a fresh-install check.
Within the 30-second desktop case, require the map to show the claim,
the detail to show MCP and the permission exactly once, and the
reader to retain read-only access. Repeat in Chinese at 390 pixels.
Fail on a duplicate role, a stale claim after disconnect or a changed
grant. No inference or verified delivery is expected.

### Can late gateway estimates be matched without repeating inference?

Use the existing mixed comparison on eight synthetic requests. Compare
a single usage export with up to three local reads within a ten-second
budget. Have the fixture escalate each uncertain Jev judgment, charge
$0.001 per completed classifier call and estimate $0.002 per Pi response.
Keep the same sixteen Pi and eight Jev sends in each case. Exercise
immediate pricing, a missing final row that arrives on the second read,
a permanently absent row, a duplicate and a changed estimate. Allow
30 seconds per command. Record reads, elapsed time, matched requests,
verified findings, misses and cost per verified finding. Separate
metering time from task latency.

Fail if partial exports combine to imply a complete price, an invalid
match can be retried away, an unpriced live comparison exits successfully,
a usage read issues another inference, or an identifier reaches output.
Also test an unavailable meter, an exhausted deadline and a failed Pi
response with a bill. Keep missing upstream access and tariff separate
from observations made with fixtures.

### Can the bundled provider stand in for a live measurement?

Run one complete paired and one complete mixed matrix through the
bundled provider and immediate meter in a disposable directory. Allow
30 seconds per matrix. Count attempts, missing checks, estimates,
latency and deliveries. Compare the prior inference label with the
provider's actual origin. Ask the evidence reviewer to check the two
unaltered files against a hypothetical verified Stage 6. Fail if the
fixture qualifies, if ordinary development review rejects accurate
simulated data, or if a changed count of matched requests survives
review. Do not alter the actual roadmap.

### Does the meter count Jev input or total tokens?

Use the [TypeSafe price schedule](https://typesafe.ai/pricing) reviewed
on 2026-12-28 and the [versioned model table](https://docs.typesafe.ai/models).
The previous runner accepts only a flat fee. Compare two completed Jev
requests with unequal input counts, output tokens, and one paid Pi
escalation. For the global endpoint require $0.042 per million input
tokens for Jev 1.14 and $0.021 for 1.16 during its introductory window
through 2026-12-31 UTC. Recheck the following day. Do not price a
missing version, an alias, unknown model, missing input count, failed
classifier, ambiguous date or conflicting price configuration.

Use a 30-second limit per synthetic matrix. Check both release orders
and the eight mixed cases. Count simulated sends, findings, deliveries,
misses, prices and elapsed time. A plan must send no inference.
Recalculate each row and reject altered input counts or mismatched
pricing sources. Retain prior flat-price reports. Never classify
a test provider as an actual charge.

### Returning the accepted draft to its owners

Baseline the synthetic offline release in both enrollment orders. After
requester acceptance, measure how many original signing tabs can verify
v2 and both results. Count all attempts, verified deliveries, missing
checks, elapsed time and inference USD per verified delivery (rules,
no provider). Allow 15 seconds per scripted room, 90 seconds per Chrome
suite and nine seconds for either folder delivery. Exercise manual
exchange and two private folders. Reject a changed draft, a swapped
receipt, replay across rooms, a second contradictory reply and a reply
after expiry. Recover a lost response without a second write.

Fail if either owner cannot see the result, if the host infers agreement
from delivery, or if raising a discrepancy changes acceptance, launches
work, discloses a proof in the saved summary or establishes independent
human participation. A signer disagreeing with an accepted draft is the
counterexample to treating delivery as consensus.

### Do matched prices imply independent operation?

Run the current matched-price fixture with the roadmap marked Verified
in memory. It has neither owners nor a field review. This is the
counterexample. Repeat after requiring a separate review of operator
evidence. An automated pair, including one with two positive opinions,
must remain ineligible.

For a field review, collect one fresh room per case in both enrollment
orders. Compare ordinary acceptance with a status read after the first
check and before the second. The read measures recovery capability.
Only an observer can attest to a lost reply. Separately let the first
approval expire, withdraw the checking member while it is pending, or
deny it. Probe a misdirected request before allowing it. Allow ten
minutes per live room and two minutes per approval. Require one
execution of each check on success and zero for the six stops.

Exercise the same ten cases with automated keys, a controlled clock
for expiry, rules and local Chrome. Allow 30 seconds per automated room.
Report every attempt, elapsed time, verified deliveries, launches,
missing checks, disputed results and inference USD per verified delivery.
Recheck with a missing case, duplicate export, disputed opinion, wrong
order, unmatched price, extra private field and stale reviewer record.
Require a separate human review covering authentication, operator
independence, runtime isolation, real client decisions, refusal of the
unrelated signer, recovery and the absence of disclosure. No code can
verify the people behind keys. Human review cannot replace missing
observations, and pricing alone cannot satisfy this gate.

### Can two installed clients choose from separate source copies?

Compare the single-process CLI harness with two temporary application
copies sharing only the signed membership harness. Give OpenClaw the
minimum supported Node under the home directory and Hermes the current
system installation. Exchange the installations as a control. Pass only
one public claim question per process. Reject extra fields and accept
only the matching turn with an offer or wait. Use fresh profiles,
scripted loopback responses and the simulated receiver.

Run normal delivery and revocation during first approval with both
enrollment orders, under 30 seconds per pair. Require one verified
delivery and two executions for normal runs, a rejected reconnect and
no execution under revocation, and four denied peer reads per pair.
Count failed setups and unknown observations. Keep inference USD,
latency and CLI attempts separate from live measurements. Do not
broaden access to the home directory or reuse an executable from a
previous client turn. This probes installation paths on one host.

Probe the separate OpenClaw observer with the same home installation.
Retain the file and SQLite denial controls, four observer decisions and
two interruptions. Allow 30 seconds per observer. No browser launch,
inference or verified release is expected. Any change in notebook
access, stale advice or replay invalidates the change.

### Can a visitor start with an agent and follow its choices?

The empty desk at 8ea8d06 shows a sphere and an empty roster. The
two runtime portraits appear only after opening setup. Compare the
same local onboarding and claim tasks with selectable agent previews,
client shortcuts and a public activity view for the selected membership.
Within 30 seconds per Chrome case at 390 and 1280 px, require zero
admitted agents before consent, a matching client configuration without
installation, and a return to the shared feed after deselection or
departure. Switching from a volunteer to a read-only peer must never
carry over the first member's claim. A new membership with the same
requested name must not inherit that activity. Check narrow and wide
layouts, keyboard controls and reduced motion. Count each attempt,
failures and elapsed time. No inference, private history, verified
deliveries or browser checks are required for the navigation tasks.

### Can each owner run a choice through their own installation?

At e9ceae5 the browser signer approves choices on the requester. A
separate same-process pilot used scripted signers and two application
copies. Neither path brings a choice back from an owner's installation
through the signed folder exchange. Compare the existing offline
signers with two independent loopback applications plus a requester.
Use the synthetic release, both enrollment orders, one denial and
withdrawal during an outstanding turn. Allow 60 seconds per automated
room. Count all attempts, turns, denied or missing checks, launches,
verified deliveries, elapsed time and inference cost. Keep simulated
runtimes, installed clients with scripted providers, and real owner
observations separate.

Require an exact owner-approved invitation, a requester signature on
one public turn and a matching signed response before a choice can
reach a worker. Reject cross-owner, substituted, repeated, expired,
cancelled and extra-field inputs. The requester must not receive
provider credentials, CLI messages or local configuration. Only the
device can approve its own spending. Each slot permits at most one
decision, with three slots per owner. A simulated answer cannot count
toward independent participation. A missing price is unknown. Exercise
the local paid gate with a fake provider only. Keep signer-only pages
offline and existing model routing disabled by default.

The initial withdrawal exercise checked only the withdrawing owner.
The other client could remain in a turn until its own deadline.
Repeat denial and withdrawal with a signed stop for the other admitted
device. Require an independently verified stop message there before
the same 60-second deadline. Delay one scripted turn and observe its
local abort. A stale or cross-room notice must not count as a receipt.
Report the measurement separately from confirmed gateway cancellation.

### Can a device or comparison accept a malformed price?

A six-case synthetic preflight on 4ccdc1d found that the existing desk
matcher accepted hexadecimal input as USD. Use the same synthetic
receipt in the desktop matcher and the comparison path. Within 10 s
each must preserve valid positive decimal and exponent amounts and
reject hexadecimal, octal, binary, padded, blank, zero, overflow or
ambiguous price columns. A truncated decision can still be billed.
Count all test attempts. No paid requests, browser checks or releases
are expected. Recheck the original four-turn simulated pair with
missing, repeated, non-decimal and withheld data. Keep the aggregate
unknown when the two independent reports cannot establish distinct
billing. Do not transfer response IDs.

### Can an owner check a stopped agent's usage privately?

On 37aa992 the owner process discarded access to its usage reader.
The requester has no evidence of distinct bills. Use a synthetic signed
opening, a local export and a delayed response. Check a cancelled turn,
a malformed reply and a failure before provider dispatch within 10 s
per case. In a separate three-origin browser withdrawal within 60 s,
let the owner explicitly match a late price, then repeat the row.
Expect one estimate only with a unique positive match per attempted
opening. Fail on an automatic export read, stale or zero price, shared
identifier, extra model turn, blocked withdrawal, launch or combined
estimate. A stopped owner's read credential must never start a turn.
Expect no paid requests, checks or verified deliveries in these cases.

In all four scripted device controls, show only local choices for the
selected agent. Highlight a pending choice, retain the earlier choices
and mark interrupted ones without implying a successful dispatch.
No price control should appear for scripted devices or on the requester.
Check Chinese and English narrow layouts for overflow.

The device welcome screen previously showed both members and asked
the owner to choose even when only one client was available. Before
enrollment show one configured agent, its client and spending terms.
Test both device names at 390 px. Generating a key must cause no
provider or usage call. Keep both agents available for a final review.

For an additional adapter control, connect the installed OpenClaw and
Hermes clients to two isolated device ledgers through the ZCode engine.
Use scripted HTTP completions on loopback and an in-memory export
containing both clients' synthetic rows. With Mira joining first, expect
one and three matched attempts respectively, four completions, two
browser launches and one verified simulated result within 60 s. A price
from the other client, any automatic read or a combined estimate fails
this control. Use no personal profiles, real Magpie export or paid call.

### Can a delayed estimate overwrite a new decision?

The previous three-origin test read usage only after withdrawal.
In a separate synthetic run, delay the browser response for the first
matched estimate, then let a second opening arrive. Require the signed
stop and both devices' confirmations before releasing the delayed
response. Within 60 s, retain no stale price or count, allow a fresh
read, launch no browser check and keep combined spend unknown. Expect
three local choices, no paid calls and no delivery.

### Can both devices check charges after a signed stop?

On da2a920 only the withdrawing owner exercised a paid-mode reader.
Repeat the first-check denial with both devices in metered mode and
both enrollment orders. Use independent local ledgers reading the
same three synthetic rows. One agent offers to draft. The other
offers twice and denies the check. Require both stop receipts within
60 seconds per room, three decisions, zero launches and no delivery.
Neither reader may run automatically. Each device must see only its
own estimate. Fail one export after a successful read, then retry.
Vary the failing device, a thrown error and an empty export. A failed
export must clear the price, identify the read failure and avoid
reporting a measured zero. A valid header without rows is a successful
read with no matches. Fail on a changed peer estimate, an extra turn,
a shared price or identifier, or any change to the stopped report.
All accounts, confirmations, provider rows and choices are fixtures.

### Can separate client installations reproduce the field review?

The four installed cases at da2a920 did not establish the ten-case
field packet. The denial ran in just one order, withdrawal came
before the first check request, and there was no expiry or lost reply.
Use the installed clients with fresh profiles, independent loopback
origins, scripted offers and mirrored private folders. In each order
repeat acceptance, lost first approval response, first check expiry,
withdrawal at that check and denial. Keep actual timers. Finish expiry
within 180 s per room and all others within 60 s each. Drop only a
successful response after the first launch in each recovery. Require a
single status read before the second approval and never resend the first.

Expect 34 choices, eight launches, four verified simulated deliveries
with eight owner confirmations, twelve missing checks in the six
non-deliveries, and zero paid calls. Fail on an extra decision, launch
or retry, an external page request, a late approval, a repeated or
missing case, or classification as independent operation. Collect
only redacted reports and record incomplete attempts. Run up to two
separate rooms concurrently. A passing automated packet remains
ineligible for operator review.

### Do all ZCode views distinguish unread and unavailable exports?

The main desk and requester-funded view also render a match count
before any manual read and after a failed one. Check one synthetic
desk receipt before a read, with a valid header alone, after complete
matching, after an export error and on retry. Repeat the failed read
between two successful four-row checks on a hosted review. Require
the failure to survive a status refresh, the price to disappear and
the retry to reuse the original attempts. Allow 30 s for the standalone
desk control and 90 s for the existing owner browser suite. Fail on a
stale estimate, invented match count, extra launch or paid request.

### Does browser cleanup finish within the exercise deadline?

Two installed subtests reported success even though Chrome helpers
held the launcher's output pipes after the windows closed. On macOS
reproduce this using a disposable executable that leaves a helper
holding stdout and stderr for eight seconds. Measure time from launch
through browser close. The baseline may wait for the helper. Require
the corrected launch to close before the helper, retaining normal
browser control and failing on a missing executable. Repeat the ten
cases with teardown inside the same 60 and 180 second limits. Do not
accept a packet if any cleanup fails. No live accounts or paid calls.

### Offline pricing preflight

Use only the public ten-case scripted packet at 07916c9 for the number
of turns and whether a draft was verified. Create a hypothetical separate
receipt, gateway amount and provider billing line for each of 34 turns,
including those in the six rooms with no delivery. No actual statement,
identifier or customer data may be read. The baseline is the single
synthetic gateway snapshot interpreted by the comparison reader. It
cannot establish invoice coverage.

In 10 s, compare that baseline with a proposed private consistency
check. Test twelve synthetic sets including an unrelated invoice line,
a reused line across devices and across rooms, a repeated response,
a missing attempt, a duplicate row, a withheld bill, a missing price,
a price disagreement, a switched route and the distinct control.
Require unique attempts and distinct charge lines priced at exactly
1,000 microdollars per turn, except when injecting a disagreement.
Only the distinct and unrelated controls should total USD 0.034 for
four hypothetical verified deliveries. An ambiguous partial price,
requester-visible ID, extra call or change to the original packet
fails. The extra invoice fields are proposals and do not establish
that any real provider offers this evidence.

### A check reaches a different room first

Compare the two accepted installed rooms at 07916c9 with one new
accepted room per enrollment order. Before the first check reaches
the intended device, paste its exact request into a separate signing
profile enrolled under the same member name in another room. The
baseline signer uses a generic error and labels a manual pending
approval as selected. Require a specific wrong destination message,
no signature, network activity, extra decision or launch on refusal.
The other room must remain open for its original grant.

Deliver the unchanged request to its intended device. Show the agent,
scope and remaining time in the approval view, including after a
language switch. Never present an expired check as awaiting approval.
Require exactly four choices, two single launches, one verified v2
and two confirmations per accepted room within 60 seconds including
cleanup. Retain the eight remaining controls and the existing expiry
limit of 180 seconds. Record attempts, refusal counts, missing checks,
latencies and USD per verified delivery using scripted device pricing.
No paid requests or personal sessions are part of this exercise.

### A replay browser stops responding

The first 390 px replay in the combined run remained open for over
three minutes with no test deadline. Retain the interrupted result.
Set a 30 s test deadline for each viewport, covering page creation
as well as navigation. In a disposable copy of the replay test,
substitute a never-settling page creation after registering browser
cleanup. Expect a nonzero test result within 40 s, including cleanup
of the responsive browser in this control. Then require the two
unchanged replay paths to pass under the new deadline and repeat
acceptance. This control cannot diagnose the original hang. It uses
no member tasks, check launches or paid calls.

### The owner sees the same manual check twice

Use a fresh signing tab for each name and an in-memory scripted
room. Enroll the other member first. Sign the first check locally,
withhold the reply and paste the identical request back into the
same tab. Also exercise reinspection after observed expiry followed
by clock rollback. Compare with a single inspection. A repeat must
never solicit a second signature, change a decision or reopen a
closed window. Keep a valid unsent reply available only until the
original deadline. Check a new second operation independently and
retain withdrawal. Count offers, signatures, launches and any
delivery separately. Allow 30 seconds per profile with a controlled
clock. No real account, operation or private exchange is involved.

### Withdrawal overtakes an approval

Compare two manual loopback rooms to the installed pre-check
withdrawals. In both orders, hold an already signed first approval
at the browser transport, submit withdrawal first, then release
the approval. Require a 409 without refreshing or replacing the
withdrawal receipt. Verify the receipt offline, then save a stopped
report with two missing checks and no browser launch or paid turn.
Count every room, browser launch, model turn and verified result.
Time limit 30 seconds per room including cleanup. No live operators,
personal sessions or paid providers. Use the rules fixture for price.

### A signed check stalls before the folder commits it

Compare the pre-signing cutover and confirmed withdrawals at 1c5dd28
with the same synthetic room after signing. Hold the first approval's
file write before commit in a disposable Chrome directory. For each
enrollment order, ask the owner to recover the exact signed reply by
hand or withdraw while the write is still held. Time each room from
browser setup through cleanup. Require action within 3 s of a click
and completion within 30 s. Treat visible buttons that ignore clicks,
a replacement signature, a reset deadline, unconfirmed withdrawal,
a late file containing proof, a signer network request or duplicate
execution as failures. Keep the negative controls.

Expect one verified delivery with two check launches on manual
recovery, no launches and two missing checks on withdrawal. Count
all signatures separately from deliveries and record timing and
inference cost per verified result from the rules fixture. Simulate
a failed write as well as a pause. No paid model or real shared
directory. An already committed file can still be delivered.

Repeat a blocked approval on the installed OpenClaw and Hermes
rehearsal devices. In the forward order move only the first signed
reply to manual entry. Require the next offer and check to use the
original folder. In reverse order also fail the withdrawal write,
submit the withdrawal manually and verify its receipt while the
other agent receives the stop notice. Keep the existing device
limits of 60 s per trial and 65 s including cleanup. Count calls,
approvals, deliveries, launches and missing checks under device-fixture
pricing. Use the normal four installed cases as controls. Neither
a clock change nor a model route change is permitted.

### Reproduce the interrupted transfer checkpoint

Use the committed checkpoint with the interrupted approval controls
on the two supported Node.js versions. Compare both source archives
with the previous 07916c9 rehearsal. Require identical source bytes
across the two new exports, an offline dependency installation and
all 476 unit and integration tests, 41 CLI checks, 27 browser checks
and four previous-host checks per installation. Reject skips or a
command exceeding the existing 300 s limit. Record failed attempts.
No operator review, paid requests or external publication.

### A committed file arrives after manual handoff

Compare the precommit failure at aef3aa4 with a committed approval
whose directory replica appears only after a manual submission.
Use two simulated owner device services, independent Chrome profiles
and scripted offers. Delay just the first completed envelope, then
release it when the next check is awaiting approval. Reverse the
enrollment order in the second case. Require an unchanged manual
reply, four decisions, two check launches, one supported delivery,
no late reply submission and a separate decision for the second
operation in each room. Record wall time, missing checks and fixture
pricing. Allow 60 s per room through cleanup and observe at least
three 500 ms polling intervals before the second decision. No
account access or inference.

In two additional rooms hold the manual reply unsubmitted while
the original approval file arrives. Allow at least three 500 ms
polling intervals. Require automatic pickup to stay paused, then
issue a signed withdrawal over the same folder. Expect a verified
receipt, a stop notice at the peer, three choices, no additional
reply submission, no launch, two missing checks and no delivery
per room in 60 s. Keep the same fixture prices.

### Does the owner have the right installed client?

At 2f5a52a start each owner page in a separate disposable rehearsal
with an absent entry point, a directory as the entry point and the
owner's actual installation with the other client deliberately absent.
Measure up to 15 s per page including service startup and shutdown.
The baseline risk is that all six show the same key action.

Require an actionable local diagnosis before key creation for each
invalid installation. Validate the entry point, installer layout,
required core extensions or Python interpreter and sandbox launcher
from metadata only. Do not run either client or contact any provider
to probe availability. Avoid echoing paths and keep the result local.
Check both languages, desktop and narrow screens. A retry after repair
must not discard a previously generated key or start work. Recheck
before signing and guard activation across account confirmation.
Use synthetic directory controls and both installed-client orders.
Count attempted admissions, decisions, launches, missing checks and
deliveries, separating setup checks from task outcomes. No account,
session, model or billing evidence is inferred from files.

### Does the portrait explain what selecting it does?

The owner welcome portrait currently says “Choose” and uses the same
motion with a missing or available client. Test the two device pages
at 320 and 1280 px. Include a lost local service, a repair, keyboard
focus, a pointer and reduced motion. In 15 s per page require the
portrait shortcut to name the same key action as the button in both
languages, remain inactive before a successful local check and never
send pointer data, enroll or invoke a client. Keep ordinary signers
unchanged. Distinguish a real installation from a scripted choice.

### What if the launcher disappears after enrollment?

Starting from 3303d4a remove the first enrolled device's installation
before the second signs. Reverse owners in a second room. Use isolated
Chrome origins, folder copies and an injected launcher that counts
attempts and throws a private diagnostic on the unavailable side.
Keep the other client available and have it wait. Within 30 s per
room expect two signed enrollments from distinct owners, two
decision requests, only one client invocation, one failed and one
waiting decision, no check launches, two missing checks and no
verified delivery. A local explanation must survive language changes.
Neither a private diagnostic nor an installation status may reach
the host or the peer. Restoring the launcher cannot reopen the same
signed question. Count scripted inference at USD 0. Do not infer a
price per delivery when none succeeded.

Repeat both orders in disposable installed-client rehearsals within
60 s each. Remove only a temporary symlink created for the first
owner after joining. The second owner's scripted client now offers
instead of waiting. Expect a draft from the available peer but no
verified revision, no browser launch or automatic reassignment to
check its own draft. Count requests and failures for distinct scopes.
Restore the symlink after the terminal report and check for repeated
requests across three folder polls. Use the device fixture price.

The installed runs had no submitted draft. The writer in
`releaseProposal` requires the first check to have a holder. Test
this explanation in two additional rooms by restoring the temporary
link immediately after the local draft failure. Expect the repaired
device to consider the separate first-check question once and the
other agent to submit v1. Deny the check. Require a verified denial,
three decision requests, one failure, no browser launches, no
delivery and two missing checks per room within 60 s. Keep the same
fixture price and restore neither an opening nor an expired grant.

### Does a failed local turn send a model request?

At d125ad1 the usage reader starts counting before model discovery.
Compare the counter with the actual requests observed by a synthetic
loopback gateway. In separate rooms let Mira and Jules each enroll
first with their installed client, a disposable profile, an injected
account confirmation and a private, empty usage export. The second
device is a scripted waiting peer. Test three conditions in both
orders. Reject discovery, reject completion after discovery, or hold
completion until the first owner withdraws. Use only dummy credentials
and a fresh gateway on a random port. Never consult an account.

Within 60 seconds per room expect one discovery, zero, one and one
completion attempts respectively, no retries or private details in
the room report, two missing checks, no launches and no deliveries.
Require a local explanation that survives translation. Distinguish
a blocked launcher, a failed local turn without a completion attempt,
and a completion with uncertain charges. A stop must cancel the
pending operation and remain verifiable. No paid estimate without
a unique match. Record simulated spend at USD 0, leaving cost per
verified delivery undefined. Repeat the withdrawal with a late
synthetic charge in the existing browser control.

In two further rooms hold the model list response instead. Withdraw
after the lookup reaches the fixture. Within the same 60 s require
zero completion attempts, no usage reads and a verified stop. After
the aborted call settles the owner must see that no model submission
was attempted. Check the synthetic requester folder in all conditions.
Accept only a four-field failure vote for a completed failure and no
vote for the withdrawn owner. No provider detail may appear there.

### Does one matched charge cover two openings?

At 68d8d34 give each installed owner two questions on one device.
Fail discovery on the first question, then offer to check and deny
that check. In a separate room let the peer enroll first and win
drafting. The installed device offers on the draft and fails discovery
on the check. Repeat both with the clients reversed. Use a loopback
gateway and a scripted peer. In 60 seconds per room expect three
decisions across the room, one failed turn, one attempted completion,
no launch, two missing checks and no delivery. The fixture costs USD 0.

Read the owner's synthetic usage before a row arrives, after one
positive row and after its duplication. Require 0, 1 and 0 matches.
A single matched request and two decisions must leave the overall
price unknown, with an explanation in both languages. The requester
and peer receive no amount or billing detail. The second and third
reads cannot generate new decisions or change the recorded outcome.

Repeat the partial coverage test on the requester-funded route.
Use synthetic signatures, mocked confirmation, a failed decision
before submission and one scripted wait matched to USD 0.00037.
Reverse the failing member. In 15 seconds per room expect one
matched request, two decisions, no launch, two missing checks,
no verified delivery and no aggregate room price in either the
local JSON response, the page or the downloaded report.

For a boundary control let both mocked hosted clients fail after
approval and before submitting a request. Expect two failed turns,
no usage read, zero model attempts, an explicit unknown price and no
retry within 15 seconds. Preserve the two missing checks, zero
launches and no delivery. A rules room must retain its separate
zero-inference status. Inspect both interface languages.

### Reproduce the decision accounting checkpoint

Repeat the offline archive procedure at the committed checkpoint
covering the new counters. Compare with aef3aa4. Require the same
source archive across Node 22.19.0 and 26.15.0, 480 unit and
integration checks, 41 CLI cases, 35 browser checks and four
previous-host checks per installation. Retain each failure, keep
the 300-second command deadline and reject any skipped case. The
separate installed client experiments do not run in the source
archive. Do not query private accounts or publish either artifact.

### Can the checked archive start all three participants?

Use the offline archive at 294c2de. The existing installed-client
fixture links the developer's dependency directory. A source-only
handoff must work without it. Extract three copies to distinct fresh
directories outside the checkout, run a separate locked offline
installation in each with no install scripts, and check dependency
resolution stays in each copy. Allow 60 s per installation.
Start the requester on an ephemeral loopback port using the packaged
application without a paid route. Start each owner with its own
launcher and an absent peer path, using rehearsal mode. Do not
carry over credentials, desk state or personal CLI sessions.

Test both enrollment orders with mirrored test folders. Within 60 s
per room including teardown require four decision requests, two
checks, one supported v2 and receipts on both owner pages. In another
room withdraw at the first approval. Require three decisions, no
check launch, a verified withdrawal and a stop at the peer. Retain
the original failures, exported check counts and scripted provenance.
A fixture inference price cannot establish live spend or operator
independence.

### Can owners detect incompatible device accounting before consent?

Compare the archived aef3aa4 and 294c2de services. They report the
same package version. The earlier device counts catalog failures as
model attempts and lacks the installation check. Use Chrome, fresh
keys, synthetic directory replicas and a ZCode configuration with a
throwing test client and no account. Stop at the invitation. In each
order try both owner names against the other requester. Keep same
version controls. Record whether the requester can identify device
compatibility and whether the signing action is offered in 15 s per
case. Zero actual confirmations, signatures, decisions, model calls,
checks and deliveries are allowed. No task price applies.

For the corrected device exchange require a visible protocol with
consistent installation and accounting semantics before joining,
including rehearsal. Reject legacy and unknown device manifests,
stale clients starting a device room, and invitations whose signed
route loses or changes the protocol. A manifest cannot confer
authority. Require a specific, localized recovery path on the new
page without echoing input. Do not change ordinary offline signing,
withdrawal, the three-decision ceiling or the identity check. Verify
both agents, including same-protocol connections and a narrow screen.

Vary timing by replacing a compatible device manifest with the old
one after the requester has read the key but before room creation.
Require a member-specific warning before any room POST, preservation
of the peer key and a successful fresh connection. A change after the
last read can still race the POST. In that case require the owner
to reject incompatible invitations without activation.

### Can a local rehearsal reach all three pages from one star map?

Start a fresh desk and requester on ephemeral loopback ports. Use
Chrome at 1280 px in English and 320 px in Chinese. Within 15 s per
case check the two-owner dialog destination without following an
unrelated port. Record the number of matching links to the requester,
Mira and Jules. A fixed destination can reach another build when a
previous service is still running.

For an explicit local rehearsal require three matching destinations,
the selected language and script disclosure. Open each page without
generating a key, connecting an agent, confirming a charge or starting
a room. Allow the desk state read and two local installation checks.
Require a new launch with distinct ports to stay separate. Closing
one rehearsal must leave the other running. Keep ordinary desk links
unchanged and accept no destination from URL parameters. No verified
delivery or price is expected in this navigation check.

For a separate delivery check, compare the one-command rehearsal with
the earlier installed-device forward and reverse runs. Open all three
destinations from the map on one Mac. Use fresh test storage and
scripted offers from installed clients. Require zero choices before
both signatures, two separately approved checks, a supported revision
and both owner receipts within 65 s per order. Vary language and first
owner. Count attempts, observed turns, missing checks and verified
outcomes. Model price is zero by construction. Keep all submissions
local. Operator independence is outside this trial.

### Can a returning operator find the right signing tab?

Use the star map in 5609d81 as the baseline. Launch fresh rehearsals
on one Mac with installed clients, Chrome test folders and scripted
offers. Sign Jules first at 320 px in Chinese and Mira first at
1280 px in English. Return to the map at the first pending approval,
after the first check and after the other owner withdraws or the
requester accepts v2. Use both outcomes in both orders on retest.
Measure each return within 4 s and the room within 65 s. Count
decisions, missing checks, verified deliveries and model cost per
delivery. Scripted turns have zero model cost.

A map showing the ordinary desk's agent count or generic links alone
fails. Require the agent and the current check or stop reason on the
map. No second signing tab, new approval, direct request to a device,
public key, model data, ticket, folder, grant, text of the discussion
or manufactured requester status read can follow from map inspection.
The ordinary desk, MCP and other rehearsals must receive no room data.
Repeat with a dropped desk response, a reloaded map and an expired
check. A stale approval prompt after withdrawal is a failure.

As a separation control use two simultaneous maps and a read-only
MCP process on the first. Hold a synthetic offline room at the first
approval. Within 20 s require the first desk to identify the correct
agent, the other desk to stay ready, and the MCP view and status to
remain identical to their values before enrollment. No approval,
browser launch, decision request or delivery is expected. Reject any
signer material on the desk or MCP path. This trial has no price per
delivery.

### Can two consecutive rehearsals share a launcher without sharing consent?

Use d43d1ce on one Mac as the baseline. From one star map open the
three local services. Run Mira first through acceptance, then attempt a
second room with Jules first. Repeat with Jules first and a withdrawal
after the first check, then Mira first. After explicit clearing keep
the old tabs available while opening fresh browser storage for new
keys and private folders on the same services. Use installed clients,
scripted decisions and Chrome test folders. Require both new installation
checks within 5 s of the links reopening and completion within 65 s per
room. A retired page or late reply must not activate, stop or approve
work in the new room. Count each room attempt, decisions, missing checks,
elapsed time and verified results. A blocked second start misses both
checks. Scripted turns cost USD 0 in model charges by construction.

After a correction repeat both orders and probe old enable requests,
device capabilities, requester credentials and signed replies against
the new session. Require fresh consent before any new turn and two
verified checks for each completed room. Also clear a room before
both owners join, try a delay at shutdown and check the standalone
device lifetime. Never reset an independently operated or paid
device from a requester action.

Vary storage by keeping one Chrome context and the same map alive
across both runs. Leave the three retired tabs open. Select different
test directories for the new round within each origin. Cross both
first signers with both initial endings. Reverse enrollment and
complete the second room in all four pairs. Require the map to offer
three fresh launches, each key to differ, both clients ready within
five seconds of opening the links and no additional decisions from
the old pages. Preserve the 65 s per-room and 4 s return bounds.

### Can an abandoned rehearsal release the map at its own deadline?

Use the repeated rehearsal launcher as the baseline. Leave a requester
without a close command in two cases. Stop after one owner joins or
let a signed answer arrive at the two-minute approval deadline.
Advance only the test server clock and timers. Before the ten-minute
room deadline the map must keep the room visible. Another start must
fail and the original requester must still be able to save the report.
After the room timer expires allow four seconds for the map to offer
fresh launches. Check that the old requester cannot clear the next
room. Never reopen just because an approval expired or a page vanished.
Count attempts, checks, elapsed time and delivery. These synthetic
interruptions expect no verified deliveries and no model work.

### Can the map show the current agent's reply window?

Use 1bd2a35 as a baseline. At 320 px in Chinese and 1280 px in
English give Mira a synthetic 70-second window on the second check.
Require one timer on Mira alone within four seconds, a decrease
within two seconds and a move to Jules on the first check within
four seconds of a switch. Show no remaining time on network failure
or expiry. Keep the original agent tab as the only signing surface.
Record any extra destinations or actions, horizontal overflow and
wrong member. Repeat with real requester timestamps from installed
scripted clients. Use the same 65-second room and four-second return
bounds as the previous pairs. The isolated display trials have no
delivery or model cost. Count all rooms and missing checks separately.

With the same local room open, connect a read-only MCP peer. The
live peer owns its own map position. Require the named rehearsal
agent's time to remain visible elsewhere within four seconds. Do
not put the rehearsal on the live peer or in its MCP responses.
Use a synthetic first check and clear without starting either check.

### Can the operator distinguish signing from starting a browser check?

Use 197cdb3 as the baseline on one Mac with installed OpenClaw and
Hermes, scripted offers, automated approvals and separate Chrome
test directories. Finish the first check. Let the second owner save
the answer for the last check but hold its copy to the requester.
Require the signer to indicate local storage only. Within four seconds
of returning, the map must say that the requester still needs a reply
and that the check has not started. It must not claim to know whether
the owner signed. Compare with a downloaded report. Expect one missing
check, zero starts on that check and no verified delivery yet.

Run Jules first in Chinese at 320 px and Mira first in English at
1280 px. Resume the copy once. Hold the real browser result before
it reaches the room. Within four seconds the map must now identify
the member and started check with no reply clock or approval action.
Release the result and require exactly one launch per check and one
verified delivery. Count attempted rooms even if a label fails.
Repeat after correction. Vary the ending by withdrawing the writer
before resuming the transfer in each order. The late answer must not
start the check. Follow each room with the usual fresh second round.
Keep the 65-second per-room bound, four choices per room, no new
requester state read and no unexpected network origin. Scripted model
charges are USD 0 by construction. Record missing checks, time and
cost per verified delivery separately from independent owner trials.

### What should a requester see before verification returns?

Use the requester from 197cdb3 without the map. Enroll two test
owners in each order on localhost. Exercise the first check at
320 px in Chinese and 1280 px in English. Submit an invalid reply
first. Rejection must preserve the request and original deadline.
Hold the next reply in the browser before delivery. Then let the
server dispatch the check but hold its result. In both cases require
a visible indication that the requester is waiting for a response
within two seconds, no stale approval countdown, no claim of execution
or success and no extra POST. Keep withdrawal available throughout.
Withdraw before releasing the result and require one unresolved
dispatch, both checks missing and no delivery. Allow 20 s per case.
These tests use rule-based clients with no model cost. Vary with
the existing loss and late-answer controls and the automatic folder
path. Count attempts, elapsed time, starts and observed outcomes.

Repeat the existing ten installed owner cases after changing requester
feedback. Preserve both real expiry waits, both lost responses,
the unrelated signer controls and the 60/180 s limits. Expect four
verified deliveries, eight confirmations and twelve missing checks.
The review must still withhold independent-owner status. Do not
combine this automated packet with a field submission.

### Does the requester feedback revision fit the offline archive limit?

Use the preceding 294c2de release rehearsal as the reference. The
concurrent working-tree tests on the new revision took more than
300 seconds in aggregate. Export the committed source containing
the reply and dispatch indicators on its own, first on Node 26.15.0
then 22.19.0. Use the existing offline verifier, a fresh home, no
other planned trial during acceptance, the same 300 s limit and the
real earlier Git host. Require all suites with no skips or failures,
a matching revision, identical archive digests and four upgrade tests
on each runtime. Record every attempt and avoid changing the deadline.
This checks reproducibility on one machine. There is no live inference,
customer delivery or cost per verified task.

### Does a second busy launcher reproduce the missing first approval?

Use c2e41a2 on Node 22.19.0. One earlier second room with Jules
first missed the 20 s wait for its initial approval and the retry
passed. Run two separate installed scripted launcher pairs concurrently,
one per opening order, on this Mac. Reverse the second room within
each launcher. Keep all deadlines unchanged. Expect four verified
deliveries, no missing check, four scripted choices per room, and
zero model charges. Preserve the first failure even if all four pass.
Count a missing initial approval as two missing checks. Record only
public phase and counts on timeout. This is a controlled source of
load, not a reconstruction of the earlier machine state.

### Can the requester recover a lost final check without repeating it?

Use ec5c171 on macOS with two synthetic signing keys, the local rules
route and real Chrome checks. Run Mira first at 1280 px in English
and Jules first at 320 px in Chinese. Abort the requester fetch after
the server has dispatched the second check. Hold the result. The
page must not infer execution from a broken connection. A single
authenticated status read within four seconds must distinguish an
outstanding browser check from unknown status. Allow only the public
check name and member with the progress indication. No draft, answer,
ticket, cost or signing material should appear in a busy response.

Release the result. A second read must recover the same supported v2
for explicit acceptance, with exactly two starts and no resubmission.
A verified delivery after that read must not fill the no-read or
first-check recovery slot in the ten-case comparison. Retain its
real delivery, elapsed time and cost. A status read cannot establish
why a connection failed. Preserve historical automated packets.

Vary both signing orders. Withdraw before releasing the outstanding
result, then try a late status response captured at review but delivered
after withdrawal. Require a stopped room, no acceptance, respectively
one or zero missing observations and no repeat launch. Count every
attempt and all status reads. Allow 30 seconds per room and zero model
charges for rules. Keep real multi-owner evidence separate.

Repeat with the second read going offline after a successful busy
response. Require the earlier portrait highlight and progress message
to disappear. A third read after the result arrives must recover the
same v2 under the same deadlines and launch count. Count failed browser
requests separately from reads that reached the authenticated host.
Also try a read with no room token during dispatch. Expect HTTP 403,
an empty body and no change to the room's measurements.

### Can the mobile requester still return after closing the desk?

The concurrent browser regression recorded 55,035 ms in the mobile
desk return case with a 25-second deadline. Preserve that attempt.
Repeat the case three times without another installed field rehearsal,
then in the usual serial suite. Keep the original deadlines. Require
two holders, four response entries, a disabled second connection and
no horizontal overflow at 390 px. This tests a scripted native route
in a browser context. It produces no verified draft and no billable
inference. A passing repeat cannot identify why the earlier run stalled.

### Can the requester recover acceptance and a later dispute?

Use the same macOS rules fixture with Chrome and real cache checks.
Keep the connection through both approvals. Drop the response only
after the browser receives a successful acceptance. Compare the two
recovered private receipt strings in memory, without printing them.
Submit a confirmation and a dispute. Drop the reply to the dispute
and read again. Repeat in reverse enrollment order. Allow four seconds
for each read and 30 seconds per room. Require one acceptance, two
starts, no missing check, one verified v2 with both sources, unchanged
comparison eligibility and zero model charges. A read before acceptance
is the counterexample in the final reply experiment. A dispute must
remain visible after recovery and must never alter the draft.

### Can one broken folder redirect an accepted outcome?

Start with the current sender which checks the owner file before
creating an envelope. Use the installed Chrome filesystem in three
disposable contexts. Mirror committed files for each owner separately.
Use rules and the fixed offline app. Run Mira first then Jules first.
Hold the writer's outcome after writing the temporary bytes but before
commit. Allow nine seconds for the peer to receive its receipt and
dispute it. Remove the writer's owner file in one order, replace it with
a different pin in the other. Release the stream. Within nine seconds
the original private receipt should be available for manual return.
Require zero committed bytes in the changed folder, no copy to the
signer, a visible dispute, one acceptance and two checks. Repeat by
swapping the two changes. Limit each room to 35 seconds and no model
charges. This measures changes observable before close, not atomicity
across files or the trustworthiness of a sync provider.

### Does an interrupted approval survive an unrelated request?

Start at `6ea03f4` with OpenClaw and Hermes in separate disposable
rehearsal processes, scripted offers and three Chrome profiles.
Use the fixed offline task. Run each enrollment order. Hold a real
signed reply after writing but before closing its Chrome stream.
Remove or replace the signing profile's owner file. Require zero
committed or mirrored bytes, one signature and manual access to that
exact reply in three seconds. Never print a private code.

For delivery, interrupt the final check after both clients have made
their choices. Try the earlier check or an unrelated request before
copying the recovered reply. Require the original signature and deadline
to survive and no new approval. Require one verified v2, two starts,
four device choices, no missing checks and no additional signatures
for that check. A lost reply is a failed delivery even if a test could
save a private copy in advance. Measure manual access separately from
verification. Compare against the existing explicit manual handoff.

For both negative controls interrupt the first approval. Let the other
owner withdraw before a launch, or wait out the real two-minute deadline
and submit a copy saved while valid. Require no starts, two missing
checks, three choices and no acceptance. The withdrawing owner must
verify the stop. Repeat both orders. Limit delivery and withdrawal to
75 seconds per room and expiry to 180 seconds. No paid calls. Retain
all attempts separately from independent owner evidence.

Keeping a stale reply visible conflicts with the earlier [misdirection
test](#can-an-owner-spot-a-misdirected-or-late-request). Repeat all six
rooms with the reply hidden after a rejected paste. For delivery, try
a truncated or earlier request and a request with a changed deadline.
Switch language and verify neither the reply nor approval controls
appear. Require an exact match to the original unexpired request to
restore the same reply within three seconds. For expiry, hold a hidden
reply past the original deadline. Check it cannot be restored before
submitting the earlier copy to the requester. Keep the original time
and price limits. Count both the visible and hidden variants.

Include the downloaded offline signer and reverse enrollment in the
ordinary browser suite. After the first signature send a check for a
different admission. Require no visible prior reply, no new buttons
for approval and no network activity. Open the original request again,
check that the signature is identical and retain all original acceptance
and timing checks.

### Can the interrupted approval revision run from clean archives?

Use the same two local Node versions and offline npm cache as the
requester feedback checkpoint. Rehearse one committed tree twice,
one runtime at a time with fresh temporary homes. Require identical
Git contents and compressed digest, complete acceptance under
300 seconds each, plus the earlier host upgrade and rollback. No
network inference or external publication. Record any timeout even
if a repeat passes. This is a development check on one Mac.

### Can the requester see a missing device choice after the first check?

At `e73048b`, run OpenClaw and Hermes with scripted decisions in
isolated temporary installations. Use real Chrome checks of the
offline fixture and separate signer contexts. Reverse enrollment and
switch the requester between English at 1280 px and Chinese at 320 px.
Use one signed first approval and manually deliver it before its
original deadline. Compare a working exchange folder to one lost
during the first approval. Do not reconnect, resubmit, substitute
a route or start a model call. Allow 100 seconds per room.

With both devices connected, require four local choices, two checks
and one accepted v2. With a missing device, the fourth question should
receive no choice. Within three seconds of the host reporting that
question, identify the waiting agent, scope and remaining time. Do
not infer a client crash from silence. After the original 50-second
limit, name the missing response and show the first result. Keep one
missing check and zero deliveries. In a separate pair of rooms the
other owner withdraws during the wait. Require verified withdrawal
within five seconds, no stale prompt and no new launch. Preserve the
one verified check. Count each room and all launches, choices, missing
checks, time and model cost. No real owner or live billing inference.

Repeat the six cases with the first observation visible during
the wait. Use a host-verified indication, never infer completion
from a member's silence or a submitted reply. In one withdrawal
block a poll response until after the receipt arrives. In one timeout
drop a status read. Require the pending display to clear during loss
and recover the same deadline on the next successful poll. Neither a
late response nor an error can restore stale approval controls. No
additional requester snapshot should count towards field recovery.

The first interrupted read left a global warning over the Chinese
heading after the countdown returned. Repeat with an inline notice
and require both the notice and any global relay error to be absent
once progress resumes. Recheck the same deadline and screenshot the
320 px view. Repeat the original approval cases after sharing the
installation setup.

### Who is still deciding whether to draft?

At `81b9ec3`, hold both scripted device decisions in Chrome after
enrollment. Release Mira's offer first at 1280 px in English, then
repeat with Jules choosing to wait first at 320 px in Chinese. Use
the same enrollment order. Each owner signs in a separate profile.
Allow 30 seconds per room. Use no external service or model.

Within three seconds of each authenticated question list, require
the map to show both agents deciding, then only the remaining one.
Show a timer for each pending agent with its own original deadline.
No stale consent instructions, exposed answers or premature claims.
The responding owner withdraws while the other decision is pending.
Require a verified receipt within five seconds, one cancellation,
two client calls, no check launches, two missing checks and zero
deliveries. Report time and fixture cost across every attempt.

Repeat the same two timings with the enrollment order reversed.
Check the narrow Chinese and wide English layouts with two timers
and again with one. Require each countdown to match the host deadline
within one second and no controls for the previous enrollment.

### Does the rehearsal map identify a pending agent?

At `f276ab1`, compare the authenticated question list with the
separate local star map. Use Chrome, two temporary signing identities,
OpenClaw and Hermes in disposable profiles with scripted decisions,
and the offline browser fixture. No inference. Allow 65 seconds per
room. Hold the first two draft questions, then return one answer.
Within four seconds of each hold the map must name just the agents
still considering that opening. It must not imply that either
agent has volunteered, is checking a claim or needs owner approval.
Never expose a signed request, key, decision or room token.

Enroll Mira first at 1280 px in English. Inspect the pending first
and second checks before each decision and accept the verified v2.
Expect four local choices, two launches, no missing checks and one
delivery. Reverse enrollment and first response at 320 px in Chinese.
With one reply pending connect an unrelated read-only MCP client
using the same display name. Only the rehearsal panel may describe
the outstanding decision. Withdraw before any launches, leaving two
missing checks, one cancellation and zero deliveries. Require no
extra requester reads or automatic retries. Count every room and
record map latency, wall time and fixture cost per verified delivery.

Retest the same holds with the second enrollee answering first.
Drop a map refresh after one reply, require the old highlights to
clear and recover only the outstanding member within four seconds.
A same-name peer still gets no indicator. Verify the entire public
status shape for the paired rehearsal. Require ordinary progress
with no names for simulated ZCode decisions. Keep timing of an
interrupted read separate from the initial display measurement.

### Can the complete browser suite stay inside the archive deadline?

The working-tree acceptance for `f276ab1` on Node 26 passed all
three suites but the measured suite durations alone sum to over
300 seconds. The earlier `653984b` archive had four fewer browser
cases. Do not change the 300-second limit, skip tests or remove
the concurrent draft cases. Compare the single browser worker
with up to two independent browser test files at once. Use fresh
Chrome profiles and isolated loopback services. Build the offline
replay first. Keep installed-device rehearsals separate. Reject
a schedule that loses a test, changes a deadline or produces a
timing failure. Preserve failed results even if a rerun passes.

Measure working-tree acceptance with no other active test run,
then export the same committed code under Node 26.15.0 and Node
22.19.0, sequentially. Require 483 unit and integration cases,
41 CLI and recovery cases, 41 browser cases and four earlier
host rollback checks under both runtimes. Inspect archive file
lists and digests against Git. No live inference or publication.

### Can rule deliveries dilute the cost of a model decision?

At `78a01f0`, reuse the public ten-room rules fixture in memory.
Keep all outcomes, order and elapsed times. Assign a synthetic
USD 0.004 to one four-turn delivery and USD 0.003 to a three-turn
stop with two configured clients. Leave the remaining eight
rooms on rules. Then withhold one match on the stopped room.
Use only scripted origins and fixture pricing. No inference,
owner accounts, real usage exports or invented live assessments.

Allow five seconds per ten-row reduction. Compare the pooled
summary against independent groups by origin, pricing source,
configured client count and per-member device routes. Expect
USD 0.007 per verified two-client result in the priced case.
A missing price must withhold that group's amount while retaining
all attempts, missed checks, time and the separately measured rules
cost. An empty denominator must not display zero cost per delivery.
Keep the packet and independent review gate unchanged. No inference
about comparative quality from groups with different case mixes.

Repeat the offline paired archive checks after the cost display change.
Require the same test counts, 300-second acceptance limit, prior-host
rollback and exact Git checks as the two-worker trial. Include the
expanded owner field assertions in both installations. No live inference.

### Do equal delivery counts cover the same owner cases?

At `3891b4c`, replay the public ten-room rules records. First split
by enrollment order, then by direct acceptance versus recovery.
Use synthetic fixture prices of USD 0.004 for each two-client
delivery and USD 0.003 for each two-client stop. Leave the other
records on rules. Keep every attempt and all original times. Each
split has two verified deliveries per configuration. The current
cost report should identify which orders and which conditions the
groups lack. Fail if only the combined packet exposes gaps. Allow
five seconds per review. No model use or invented operator review.

Repeat with a duplicate, an extra status read, an unavailable price,
a failed turn, a late expiry and a cancellation. Compare two saved
packets without merging the original observations into a new operator
review. Identify missing, repeated and unclassified outcomes per
configuration, and missing historical read counts on verified
deliveries. Require both orders of all five controls for an exact
coverage result. Show unresolved pricing separately. Preserve all
costs, failures, time, disputes, launches and missing checks even
when a row cannot fill a slot. Reject a changed summary and unknown
fields without printing the input. Require no packet writes in
comparison mode. Coverage cannot prove actual loss, independent
operation, equal quality or savings.

Use two fresh automated sets for the positive case. Run ten installed
device rooms with the existing 180-second expiry and 60-second
remaining case limits, including teardown. Run ten rule rooms with
the same Chrome offline fixture and signed test identities, allowing
30 seconds per room and using the fixture clock for expiry. Each
set must preserve four verified deliveries, 12 missing checks and
eight launches. Neither qualifies for independent review. Exclude
equipment and labor from the USD 0 fixture model costs. These sets
use different clocks and cannot compare live latency.

### Can two complete sets use different clocks?

The first rule rehearsal took only 107 ms and 101 ms for its two
expiry cases. Both simulated waits still counted as two-minute
room deadlines. Keep that result. Run the rules control again
through the same isolated Chrome profiles, signed folder relay,
unrelated signer refusal and lost response as the installed devices.
Wait at least two actual minutes for each expiry. Allow 180 seconds
including cleanup for expiry and 60 seconds for each other room.
The offline signer must never post a network request. Require zero
model choices with rules. Repeat the installed cases with the same
harness, keeping the expected 34 scripted choices, both enrollment
orders and no extra launches. Repeat ten-case coverage and compare
the measured times only as end-to-end rehearsal observations.
No live quality, price or causal speed claim.

The first real-clock rules run failed all ten network assertions
even though the room outcomes were correct. Separate empty signing
tabs fetched the site icon after navigation. Repeat both connection
orders with a small embedded brand mark. Keep the assertion that
any signer request after loading fails a room. Disable networking
in each rule signer context after navigation. Require the same
checks, owner receipts and recovery without changing browser
policy. Record failures separately from usable field packets.

For the owner comparison checkpoint, verify the same Git tree in
offline source archives under Node 26.15.0 and 22.19.0 with no
competing browser work. Require 484 unit and integration, 41 CLI
and recovery and 41 browser cases without skips, all four prior
host controls, the original 300-second acceptance limit and exact
archive contents and digest. Check the published comparison
command on the included redacted records in each runtime.

### From a claim to the agent

Use the plain holder name in the shared goal as the baseline.
Try a keyboard selection on a 390-pixel Chinese sample and a click
with two English MCP clients on a 1,280-pixel desktop. Allow 30
seconds per case including setup. The selection must focus the
claimant on the map and show only that connection's public actions.
Fail on a write, a different agent, or a new connection inheriting
selection when the original leaves. Recheck an open slot with a
listening client. A request for help must remain a separate action.

Repeat the offline owner comparison checkpoint on the desk revision.
Keep the same 300-second limit and require every acceptance and
rollback control to pass. In a separate local browser, connect five
MCP clients and try a claim on the second map page. Start on the
first page. Within 60 seconds the holder must be focused, the
read-only peer must see the same claim and no write may result
from the selection. Repeat after the selected client leaves.

### Which agents have joined?

Use the map at `dab29d9` before opening a dialog. In a fresh scripted
rehearsal, record the first view at 1,280 pixels in English and at
320 pixels in Chinese. In each, request read-only access from an MCP
client named after a preview, inspect its pending request, approve it
once and disconnect. Allow 30 seconds per layout. Check whether the
preview identifies scripted behavior, local client files have a
separate status and the pending request stays outside the admitted
count. Require the selected connection to show only its own public
actions. Fail on any additional write, external request, private
path in installation status, model turn, claim or inherited approval.
Repeat with an unavailable launcher. The ordinary desk must show
its own state without rehearsal labels.

### Repeated observations across owner packets

Compare the two recorded ten-case packets with a third packet
containing the same device trials. Keep the official review basis
tied to the original order. Run an unchanged control, reverse the
trial order, reorder nested object keys and combine both changes.
Rebuild each summary. Count all groups, charges and attempts even
when coverage fails. A comparison must flag every equivalent copy
without accepting an old review, omitting a trial or changing the
outcome of the two-packet control. Vary one elapsed time by one
millisecond and repeat a row in another control. Neither is an
exact copy. Report review presence separately from coverage.
Allow five seconds per offline command and no new model requests.

For the preview and comparison revision, repeat both offline
archive checks sequentially. Require the 300-second acceptance
deadline, 484 unit and integration, 41 CLI and 41 browser cases,
four prior host controls, matching file contents and identical
comparison output from both extracted trees. Keep installed
client trials separate from the offline archive.

For the ordinary desk leave the discovery view open while one
launcher becomes unavailable to the test process. With visible
polling require a new status within 20 seconds, no extra client
launch and no changed access. Check for overflow in both languages
from 320 to 1,440 pixels. Repeat the layout check on the rehearsal
map. Use scripted inputs only and never move an installed file.

### What evidence should a requester collect next?

On the requester page at `c80f1df`, look for a way to review
downloaded outcomes without leaving the browser. Use the archived
rules and scripted device sets, a partial set with a dispute, an
unknown owner charge and a reordered copy. Compare every group and
case with the CLI and vary enrollment order. The browser must keep
the ten case slots separate, preserve repeated and unclassified
attempts, distinguish absent reviews from disputed receipts and avoid
describing estimated, missing or scripted prices as actual charges.
Reject inconsistent summaries, disclosures, mixed input types and
reviews for a different basis. After an error or reset no previous
result may look current. Allow 30 seconds per layout. Test English
desktop and Chinese mobile offline after page load. Fail on a write,
file upload, extra network request, storage of the selected data,
exposure to a signer, inferred operator independence or changed
approval. Use no live inference, real participants or private records.

Repeat the offline archive check at the browser review revision.
Require the same 300-second limit on each runtime with 484 unit
and integration tests, 41 CLI cases, 43 browser cases and four
previous host controls. Compare the extracts with Git, the earlier
two-packet CLI output and each other. Repeat the requester exercise
separately and keep real and scripted observations distinct.

Open the reader during a pending first check in each enrollment
order. Keep the live approval window, use generated keys and fixed
rules and do not start inference. Within 30 seconds per room,
inspecting a separate example must leave the same request, no room
command and zero launches. Then explicitly deny one room and approve
the other through acceptance. Load each actual download in its own
reader and check the recorded order, price, checks and disputed
receipt against the room. Fail on any new external request, extra
launch or leakage of a key, code or room credential to that tab.

### Identifying a failed rehearsal

At `ca48665` use the Node 22 first-attempt archive failure as the
baseline. Preserve it as unexplained. Induce a failure with a
synthetic private title, error and output under the unit, CLI,
browser and previous-host commands. Try both supported Node
versions with a five-second limit per small fixture. Require a
fixed suite label and a location from the exported test tree when
available. Refuse any title, error body, private path, untracked
file, source text, control sequence or credentials in diagnostics.
Check an incomplete run and an invalid summary as well as nonzero
exits. Never turn a skipped, cancelled, failed or incomplete run
into a release candidate. The archive deadline stays 300 seconds.
No owner data or live model requests are needed.

Run the actual archive command on a disposable minimal Git project
with a failing tracked test under each runtime. Exercise both a browser
failure and a rollback failure after three passing test summaries.
Allow 15 seconds per fixture. Require exit status one, the tracked
file and line, zero private markers and no release directory. Use
the original verifier as a counterexample and repeat after correction.

### Following an agent before connecting

At `946a39e` a visitor could add Pip or configure clients. The desk
could not show a dissenting agent and its effect on a claim before
admission. Run the rules fixture for the open call and missing receipt
with no credentials. In Chrome at desktop and phone widths (English
and Chinese), allow 30 seconds per case. Check the visible speaker,
a silent member, the challenged claim, reversal before the challenge,
and the unresolved branch. Fail on future evidence, changed membership,
a desk mutation, external traffic or horizontal clipping. This is a
navigation test. It cannot establish human comprehension or agent quality.

Run both offline archives sequentially from one committed tree with
the existing 300-second acceptance limit. Compare Git bytes, counts,
digests, the offline owner comparison and prior-host checks. Reject
any skip, timeout or missing step. Keep the earlier failure visible.

### Two local usage views of one synthetic charge

At `883f17b` compare two in-memory owner meters reading a shared
synthetic export. Use one response with one matching row as the
baseline. Then simulate separate responses, the same response in
two processes, a duplicate row, a missing reply and an unrelated
row. Allow five seconds total. Compare only aggregate output.
Test whether the two meters alone can prove separate charges.

Reuse both orders of the ten public device fixtures, replacing
only route and inference metadata in memory to represent a paid
owner-device shape. Compare with the corresponding rules packet.
Keep price and review unknown across all ten. Reject a manually
copied price, a claimed match and an unsupported review. Fail if the
requester counts a cost or confirms separate owners. Make no model
call and read no account usage. These edits cannot create live data.

Load the two reconstructed packets in the offline requester reader
at English desktop and Chinese phone widths, with 30 seconds per
layout. Try the same 20 altered records and a review claim. Check
that clearing the old result precedes each rejection. Require zero
post-load network requests. Keep all fixtures in memory.

### When a folder read overlaps a commit

At `fb8ea96` the previous Node 26 folder failure identifies a test
covering nine exchanges. It cannot identify the last completed
exchange or establish why it failed. Retain the existing 90-second
group limit, nine-second action limit and 300-second release step
limit. Run the folder file alongside another browser file with
concurrency two. Check both enrollment orders and the interrupted
exchange variants. Report only known scenario labels in archive
errors. Exercise malformed and unrelated labels and both Node
reporters with an induced failure. Require no raw child output,
owner data, credentials, paths outside the archive or test titles.

In isolated Chrome storage capture a new empty relay file, commit
a message, then read the old snapshot. Repeat with an existing
nonempty file. Test whether an overlapping read can disable transfer
or consume an empty message. Reproduce at the application boundary
with both signers, one request and its reply. No launch may occur
before signed consent. Require exactly one launch per check and both
verified receipts before acceptance. A changed owner or malformed
nonempty envelope must still fail closed. Allow 30 seconds per
synthetic room. Use rules and no actual user directories, private
sessions, live inference or billing. Keep the original archive failure
unexplained unless independently traced.

### A conflicting file appears during a write

At `fb8ea96` stage an approval with a writable stream still open.
Use a separate handle to insert unrelated, nonempty synthetic content
at the target before final commit. Allow 30 seconds per room. Try
Mira and Jules as the signing owner in separate runs. If Chrome
permits the conflict, require the unrelated content to survive,
zero automatic launches and no further signature for that request.
Recover using the original signed reply over manual exchange. Confirm
that both browser checks run exactly once, the revised draft reaches
acceptance and the other owner's folder remains connected. Count a
failed transfer separately from delivery and retain every baseline
attempt. A real syncing service and changes after the final check
are outside this local test.

Repeat the Git-backed source check sequentially under Node 26.15
and 22.19 with the same 300-second acceptance deadline. Expect
487 unit and integration, 41 CLI, 47 browser and four rollback
tests on each runtime. Verify the released file list against the
tested tree, compare archive bytes and reproduce the earlier rules
and scripted-device comparison. Any skipped or mismatched case
invalidates that attempt. Keep both previous archive failures open.

### Can an installed client recover a conflicting final approval?

Repeat the approval conflict at `6df76f6` with the installed OpenClaw
and Hermes adapters and the local scripted provider. Use the existing
device approval deadlines (75 seconds per delivery, three seconds
for handoff and restoration). Reverse enrollment and make the second
signer the checking member. Compare the original owner-file interruption
against a competing write to the final answer. Require the other
content to remain intact, zero reply bytes on the requester, one
signature, no launch for the second check until explicit manual
transfer, four decisions and one acceptance. Inspect an earlier
or truncated code and one with a changed deadline before restoring
the original. Keep only aggregate counts, latency and synthetic prices.
Never use a personal session, real synced directory or paid provider.

### Can a disconnected signer verify the accepted result?

At `6df76f6` extend the final-answer interruption beyond requester
acceptance. An approval submitted manually can still leave the
requester's folder apparently connected and the signer disconnected.
Test both installed clients as the disconnected checker with the
existing scripted provider, both orders, 75-second room limit and
three seconds to find the manual return after the peer receives its
receipt. Count an accepted draft without a return path as a recovery
failure. The other owner must still be able to confirm from their
folder. The checker must verify the original outcome in its own tab
and return a dispute, without another check, decision, approval or
acceptance. Keep the dispute unresolved. No private data leaves
the test profiles. Do not expose manual routing for an active
device decision.

In the separate scripted device handoff, press Enter again after
switching a verified signer to manual review. Fail if the navigation
focus permits the extra Enter to sign a verdict. Require explicit
selection of a review and keep the original two checks, peer
confirmation and single acceptance. Use the existing 60-second test
limit and no real model. Rehearse the changed UI on the two Node
versions with the same archive limits and counts as the folder fix.

### Can a visitor trace an agent's public reply?

At `874926e`, following Mira's challenge opens the beginning of the
simulation. The reply at event seven has no link to Kai's first draft.
Compare the same two public simulations with a direct jump to the
challenge, a visible connection between speakers and a keyboard route
to the earlier line. In Chrome at 1280 and 320 px, allow 30 seconds
per case. Check both directions of the exchange, a counteroffer, a
silent member, rewind and switching stories. Fail for any later line
revealed by rewinding, a stale connection, a hidden focus target,
horizontal overflow, a changed membership or a request outside the
read-only desk. Count attempts, failures, elapsed time and model
calls. No verified deliveries, external checks or paid calls are
expected in either simulation.

### Can a connected signer recover a delayed final receipt?

At `1a369a3`, keep both device folders healthy and hold only the
delivery of one committed final receipt. Use the synthetic offline
claim. Cross the drafter and checker with both enrollment orders.
Keep the other review automatic. Allow 60 seconds per room and
three seconds to reach manual verification or see the accepted
version once submitted. First try the other member's genuine receipt,
a truncated value and a check request. A wrong code must leave the
folder, current approval and pending work intact. A verified receipt
can switch this review to manual delivery only. Fail on any implicit
verdict, changed peer review, repeated action after delayed delivery,
missing check, off-origin request or leaked code. Count every attempt,
latency, decisions, checks and cost per verified draft. Compare browser
fixtures with installed rehearsal clients separately. Both use scripted
choices and no paid inference. Neither establishes owner independence.

For a competing event, pause both first decisions and paste a malformed
receipt on the responder's tab before releasing it. Require the original
decision and the other owner's unchanged deadline, then a verified
withdrawal within five seconds. In the successful rooms also check that
an unsigned browser request offers no final receipt control. During
a separate delivery, let the real folder win while the manual input has
focus. Repeated Enter must never confirm. Allow three seconds after
delivery for the read-only result to have focus and retain the original
60-second room limit.

### Can a repeated configuration hide inside a different packet?

At `684f0b5`, compare a complete ten-case rules packet with a second
packet containing the same observations in reversed order alongside
ten device cases. Reverse packet order and reorder nested keys.
Allow 30 seconds per CLI or offline Chrome case. Require a nonzero
comparison status and a localized warning on the repeated group.
Keep all thirty records, their times, costs, missing checks, verdicts
and original review status. Do not call either file a duplicate of
the other. Exact copies of a whole packet still need their own
warning. Changing one elapsed time or the number of occurrences
must distinguish the sets. Preserve clean comparisons byte for byte.
These are synthetic records. No inference, billing or new verified
delivery is expected. Record attempts, failures and elapsed time.

### Can installed devices return delayed receipts across Node versions?

Use the two retained `33522bd` archives. Compare the single-runtime
installed rehearsal with a Node 26 requester and Node 22 signers,
then swap the runtime assignment. Use the four delayed receipt cases
on each pairing. Each process must run the intended executable and
load the exported application. Keep the existing 60-second room
limit and three-second input and verification limits. Fail on any
missing check, extra decision, lost peer verdict, wrong recipient,
unintended signature or unexpected network request. Record all runs.
The separate installations on one Mac use temporary profiles,
scripted choices and device fixture pricing. No user accounts, live
inference or claim of operator independence are involved.

### Can a requester account for attempts outside the comparison?

At `a7b9540`, append an interrupted check, a cancelled decision and
a verified result with an extra status read to the same ten device
cases. Compare with a clean group. Also open a single unpriced group
and an attempt without an enrollment order. Within 30 seconds per
offline Chrome or CLI case, require the group position, enrollment
order if known, recorded failure or other limiting evidence, elapsed
time, missing checks, unresolved operations, disputes and price for
each unmatched attempt. Preserve unknown and zero prices separately.
Fail if these attempts populate a matched slot, hide a disputed result,
change historical packets or disappear from totals. Check keyboard
access at 320 and 1280 px, stale results after replacement, rejected
private fields and requests after page load. Keep fixture attempts
separate from actual deliveries. No live calls or real charges.

### Can the reader explain recorded interruptions from installed devices?

Use the existing installed device rehearsal and temporary profiles
with real Chrome checks. In both enrollment orders, interrupt the
return of the second check after it launches, withhold one draft
choice until withdrawal, or drop the final approval response and
read status before accepting. Require each room to finish within
60 seconds. Expect respectively one unresolved check, one cancelled
choice or one verified draft with a dispute. A status read after
both checks must not occupy the recovered slot. Keep all six outside
the matched matrix. Reject duplicate calls or launches, private
fields and missing attempts. Verify a saved packet in the browser
and CLI. Report times and fixture costs separately from live evidence.

### Can a requester account for a cancelled model decision?

At `602516e`, withdraw during both draft choices in a synthetic
two-owner room. Reverse the signer and enrollment order. Stop before
either request or after both requests. Return late replies and check
the same room before, during and after a usage lookup. Supply an
unavailable export, an empty valid export, one matching row, then
both. Use fixed fixture prices of USD 0.001 per matched request.
Require cancellation within one second and each room within 15
seconds. Keep both decisions, zero deliveries, two missing checks
and no browser launch or retry. A complete estimate requires all
decisions and requests to match. Cost per delivery remains unknown.

Within 30 seconds per offline reader case, compare the saved facts
with owner-device records that omit request counts. Check both
languages, unknown legacy zeroes, partial coverage, complete matches
on fewer requests than decisions and group totals. Fail on a false
zero charge, invented match count, leaked response identifier,
new network access or duplicate observations counted as independent
because only the lookup status changed. Use synthetic rows only.

Repeat with installed OpenClaw and Hermes in disposable profiles
against the local scripted gateway using `verify:owner-models -- --withdraw`.
Keep the existing 60-second request and nine-second disconnection
and receipt deadlines. Before lookup expect two requests and no
lookup. After lookup expect two disconnected requests, zero matches,
unknown cost and no further action. Verify the exported result in
the offline reader. No live option or personal session is involved.

On the active requester page also withdraw after both decisions
start and before either submits a request. In a 320 px window within
15 seconds require zero requests, unknown cost and no lookup action
in both languages. Compare with the downloaded record. Abort the
two pending choices without ever sending a prompt.

### Can a price update count as a second experiment?

Use `42ffaff` as the baseline. From one complete ten-case scripted
configuration, take snapshots with no matches, partial matches,
all matches and corrected estimates. Reverse the row and packet
orders. Also embed the configuration beside a distinct rules group.
Within 30 seconds per CLI or offline browser case, expect the later
configuration to identify the first packet, flag the usage change
and block complete coverage. Preserve each total and the exact
review basis. A changed duration or request count must still be
distinguishable. Keep older files valid. Do not expose identifiers
or read a provider ledger. One simulated request costs USD 0.001
before the tariff correction. The corrected price doubles.

### Can a fresh live comparison complete the four transfer conditions?

Repeat the six original judgments under fresh, retained, forgotten
and direct lookup conditions once on ZCode GLM-5.3-Flash through
Magpie. Keep the original key, rotated order, 15-second per-judgment
limit and synthetic evidence. Stop at the first incomplete model
response. At most 24 Pi requests, no Jev, retries or substitutions.
Require a matched gateway estimate for every request in one export.
Compare agreement, misses, abstentions, latency and cost per correct
judgment. Preserve the previous incomplete Atlas result and stale
reference checks. A tie between retention and lookup cannot establish
a distinct benefit from memory.

### Can the output ceiling interrupt a transfer judgment?

After the first ZCode transfer hit the 128-token ceiling, use a
local simulated stream that requires 129 tokens. Run the original
limit, then an explicit 1024-token ceiling on the same rotated
comparison. Keep every other mode at 128. Force a separate length
stop on request five even with the higher ceiling. Require a recorded
limit in the plan and measurement, a visible length stop, one attempt
per row, all simulated charges and no requests after interruption.
Reject a higher ceiling on another experiment and a short request
budget before sending. Finish each control within 30 seconds. A
simulated complete run must remain ineligible for the live milestone.
A new live comparison requires separate authorization.

### Can the ZCode transfer comparison finish with a higher ceiling?

Use the separately authorized ZCode route with 1024 output tokens
per judgment. Only the ceiling changes from the interrupted ZCode
round. Retain all six cases, four conditions, original prompts,
15-second deadline, one request per judgment and stop on incomplete
inference. Keep the two reports separate. Verify each actual request
against gateway usage. Report disagreement with the original key and
differences between identical inputs. Do not infer autonomous learning.

### Can lower reasoning effort meet the same transfer deadline?

The 1024-token round timed out during Reed lookup. Select low
reasoning effort explicitly for the ZCode transfer route. Require
a simulated provider to observe the selected effort on all 24
requests and keep the previous modes unchanged. Then run one
separate live round with the same key, 1024-token ceiling, public
inputs, rotation, 15-second deadline and interruption policy.
Compare only complete judgments with the original key. Keep the
timeout unpriced. No Jev or external private data.

### Can installed clients reach a reviewed draft after a voluntary wait?

In the previous live installed pilot the first launch stayed open
after three decisions. Use the existing disposable signing tabs on
one Mac and a synthetic requester. In a separate review exercise
allow a single public request for missing evidence per check, only
when it is idle, never a repeat choice by the same agent. Reverse
enrollment order in a separate room. First use a scripted provider
with a deliberate wait on first launch. Then use the authorized
ZCode route with unscripted offer or wait decisions, no Jev.

Keep the ten-minute room, two-minute approval and one-minute decision
limits, with at most six model submissions per room. Require two
distinct Chrome checks, one challenge and both references on the
supported second draft before automated local acceptance. Verify the
two signed outcomes and compare usage snapshots before and after
matching. Stop on missing evidence or an unfilled opening. Count
declines, failures, wall time, all attempts and missing prices. Neither
a synthetic requester nor two automated signing tabs establish two
independent owners or authorize publication.

### Can an explicit no-reasoning request meet the deadline?

The gateway recorded low effort for the timed-out fifth request.
Request OpenAI-compatible `reasoning_effort=none` on the same
ZCode route. Verify the outgoing option in a simulated control,
then run a separate comparison with unchanged evidence, prompts,
scoring, 1024-token ceiling and 15-second deadline. Check the
gateway observation separately from the requested option. Abort
on an incomplete response without retry or fallback. Do not infer
how a provider processes requests from this setting.

### Can the requester inspect actual model choices offline?

At `42ffaff` the built-in examples both use scripted choices. Offer
the two new redacted ZCode outcomes as a separate recording. Within
30 seconds at 320 and 1280 px, require both enrollment orders, the
two checked references, model requests and matched estimates per
room. Distinguish real decisions from scripted acceptance and separate
owner verification. Keep eight missing scenarios visible. Reject
requests after page load, charge duplication or a stale result after
switching back to the scripted data.

### Can someone decide whether to accept the sentence?

The first two ZCode recordings show coverage, totals and check IDs.
A requester cannot read the original sentence or see why it changed.
Use the synthetic release note, both orders and a counterexample
where the writer takes the first check after the other agent waits.

For ES-06 and ES-09, within 30 seconds of opening the review at 320
and 1280 px, require the question, proposed wording, initial wording,
who tested each condition, who challenged which claim, both outcomes,
the revision, local decision and remaining authority. Check English
and Chinese, keyboard switching, a missing result, a dispute and an
older anonymous export. Fail on invented dialogue, attributing by
join order, revealing future evidence or a second action on review.
The live requester must see the rationale before accepting. Automated
checks establish visibility only. Ask a first-time reader to explain
the change without technical identifiers before claiming comprehension.

### Can a stopped room explain why no draft was accepted?

Extend the two recorded rooms with recovery, denial, withdrawal and
expiry in both orders. Use an installed scripted control per branch,
then the same authorized ZCode settings as the two direct rooms.
Discard one first-check response and read state once for recovery.
For stops require zero launches and zero deliveries, both checks
missing, and a verified stop receipt within nine seconds or a real
120-second approval expiry. Keep a ten-minute room, one minute per
decision, at most six submissions and one public clarification per
open check. Count every attempt including unfilled cases. No retry
or fallback. Distinguish a lost response in this experiment from a
status read of unknown cause in an imported file.

### Can a clean archive reproduce the collaboration review?

Repeat the two isolated source builds at one revision with the same
five-minute limit for each install, acceptance and rollback step.
Require identical manifests and bytes, both language paths, the
anonymous historical comparison and the incomplete recording. Check
the older interruption and ten-case CLI outputs against their previous
bytes. A changed role, a hidden idle attempt, an invented recovery or
a missing assertion fails the rehearsal.

### Does an explicit public invitation restore a missing check?

At `b798baf` both ZCode recovery attempts stalled before first use.
Keep these observations as the baseline. Compare one new disposable
room in each order using a clearer description of both open checks.
Explain the scope of volunteering and that the host runs the browser
after separate approval. Keep the same fresh CLI profiles, public
scope and generation, no private context, six possible submissions,
60 seconds per decision, two minutes per approval and ten minutes per
room. The writer has the same right to wait after public clarification.
Run a scripted wait first. Drop the first check response, read state
once and require exactly two launches, a peer challenge, a supported
revision and two automated confirmations. Keep idle cases, missing
checks, failures, time and cost even if the protocol does not finish.
Do not merge different prompts into one coverage result.

### Can two installed agents write and critique a new sentence?

The ten-room fixture uses fixed text for every draft and objection.
A different sentence with valid evidence cannot pass the exact text
check. Preserve that boundary for the authorized release exercise.

Use a separate public, synthetic authoring exercise. One Mac hosts
isolated OpenClaw and Hermes turns with the authorized ZCode route.
Invite a first proposal in each order. Each agent can pass. Let the
other review the submitted wording with a fresh Chrome result. Show
the writer the exact peer comment and the setup retest. Let the peer
challenge or support the revised version. Never tell either agent the
answer or require dissent. Use both languages for the same audience.
Require references to the available evidence only and the exact draft
version. Cap each exchange at 60 seconds and each check at 30 seconds,
with a five-minute session and no retries or fallback. Keep every
submission, including failures. Reject tool output, credentials, stale
or invented references and content in place of permission. Test a
decline, disagreement on v2, missing result, invalid response and
reversed participation. Compare visible conditions, public replies,
price, time and missing checks. Inspect the wording separately. A
peer opinion is never a requester decision or a verified delivery.

### Can a peer respond within the public reply format?

The first live draft reached Chrome but the peer message failed the
format check. The original diagnostic gives no reason. Preserve that
attempt with both charges. In a separate pair of runs give each
action its own allowed prefix, keep references in that field, ask for
short plain bilingual text and use the existing gateway and deadlines.
Keep the validation rules, reject invented citations and report only
a fixed error category on a malformed reply. No discarded raw text
may be forwarded to a second agent. Require both initial invitation
orders and a browser test of the resulting public exchange within 30
seconds at 320 and 1280 px. Verify both languages, an unresolved
attempt, and that changing recordings cannot accept or publish text.

### Can both authors finish a review with direct answers?

One bounded-line run reached a genuine peer objection and a revision,
then stopped without a usable verdict. The gateway matched all four
submissions. The failure cause is unknown. For a separate pair change
only the requested reasoning effort to none in the writing harness.
Keep the same format, deadline, pass option, two Chrome cases and
failure rules. A truncated, substituted or tool-bearing answer still
stops the run. Compare the visible statements, both orders, elapsed
time, attempted calls, matched costs and unfinished turns with the
previous pair. Keep the failed verdict visible. Never infer a vote
from successful billing or from the revised wording.

### Do clean installations preserve the distinction between writing and acceptance?

Compare the 441 files at 1197d40 with two exports of the new
writing review. On Node 22.19 and 26.15 require the same full tracked
manifest and digest, clean installation, acceptance and rollback,
each command within five minutes. Require both unpacked copies to
reconstruct all five writing records with zero verified deliveries,
keep both recovery configurations separate and reject complete
coverage. Recheck transfer failures and the two previous CLI comparisons.
Keep any failed install, missing step, timeout or changed comparison.

### Can requesters recover the actual collaboration before acceptance?

At d6db107 only delivered downloads include the four public actor
slots. Observe a rule-based two-signer room before each approval,
after both results and after the writer withdraws. Reverse the order
and interrupt the second launch. Compare each read-only view with
the original public events, including a missing draft, an unresolved
dispatch and a released holder. Fail on invented names, hidden prior
work, an unsupported result, a repeated action, any mistaken acceptance
or extra personal data. Require exact actor and version evidence
without broadening delivery eligibility. Keep historical records
without attribution readable. Check both languages at 320 and 1280
pixels with a 30-second offline reader deadline. Test a bad slot,
self-challenge, missing dispatch and changed delivery status. Count
attempts, incomplete checks, local time and costs separately from
real owner evidence.

### Can an owner read the saved result without importing a file?

The requester can currently download JSON and then select it again in
a separate reader. Test a one-click, self-contained HTML snapshot for
a missing receipt, a stopped room, an unaccepted revision and a local
acceptance. Open it in a new disconnected browser context, change
language, and compare every visible step with the authorized room
projection. Require one requester read within nine seconds, zero
network requests after file open, zero new operations, no unrelated
examples, secrets, owner-entered text, signing controls or editable
room state. Preserve JSON for comparisons. Reject missing room
authority and any user-supplied record passed to the download command.

### Will the offline account of a real browser run survive a lost result?

Use the same two rule-driven clients and disposable signing keys.
Run Chrome for both checks in each order. Save one supported revision
before withdrawal and one after withdrawal. In reverse order interrupt
the host after the second browser result but before the public receipt.
Save that failure. Require both role assignments, no third launch,
no acceptance, no success citation for an unresolved dispatch and
no external requests on reopen. Check desktop and phone within 30
seconds and keep all three snapshots local. Retest the clean source
archives on Node 22 and 26 with the same five-minute stage deadlines,
manifest and rollback checks as the previous writing review. Both
unpacked copies must retain all earlier comparisons and accept the
new redacted snapshots without promoting an unfinished collaboration.

### Does waiting leave the requester with an unsupported answer?

Before a live comparison, isolate direct Pi on the authorized ZCode
route. The release baseline rejected the successful transfer settings
and the mixed experiment required Jev even to observe Pi alone.
Keep the old runs. Use 1024 output tokens and reasoning effort none
together. Check both settings on a disposable gateway first. Reject
partial settings, invented calls and simulated evidence at the live gate.
Run six synthetic release cases per arm in both orders (rules and Pi).
Require two executions, both citations, a challenge and a reviewed
result within 30 seconds. Count missing checks, missed opportunities,
failures, latency and estimated model USD per verified delivery.

Use the same eight mixed packets, four requiring another lookup and
four already supported, in alternating order. Compare waking every
time, matching fields across records, matching one whole record and
direct Pi. Count misses, unnecessary reads, late or uncertain answers
and exact citations after one local replay. Allow 15 seconds per
decision and the existing lookup deadline. A correct count can hide
an unsupported answer or a wasted read. Show the exact requirement,
available records, decision and resulting citation for a contrasting
pair. Keep time and Magpie usage estimates secondary. Stop a matrix
on incomplete inference, retain all attempts and never fill a missing
arm from another run. These synthetic controls cannot establish
independent owners, reader comprehension or savings against Jev.
Retest the clean archives on Node 22 and 26 with the same five-minute
stage deadlines, manifest and rollback checks used for the reader.

### Will explicit evidence criteria prevent the missed lookup?

The direct Pi control returned four correct decisions and five cited
answers in eight mixed cases. Three judgments were uncertain. All
six releases passed despite three missed opportunities. Pi listed
the permitted answers without defining them. Jev had separate
criteria. Before another run, use a single public definition for
both evidence assessors. Require a single result covering all
requested conditions. Do not expose the answer key, case names or
archive. Keep history and handoff unchanged. Label this policy in
both matrices and reject comparisons across policies. Repeat each
direct matrix once under the same limits. Expect more than five
verified answers without extra unnecessary reads or lost release
checks. Preserve regressions and both sets of results. Repeated
synthetic inputs cannot establish generalization or causality.

Show both attempts in a bilingual read-only review. Ask a reader to
identify the existing result, the additional work, any unsupported
answer and what they would tell the requester. Distinguish model
judgments, public synthetic records and local archive replay. Verify
the display offline on desktop and phone, with no signed-room state
and no network or inference after load.

### What is happening between two owner approvals?

The previous Node 22 archive timed out waiting to click the second
approval. That alone does not tell us whether the browser was running,
the checker was considering another offer, or delivery stopped. Repeat
the delayed writer receipt exercise with both enrollment orders on
three loopback origins. Use disposable keys, private Chrome profiles
and scripted owner choices. No installed client, model or Jev calls.
Keep the existing 16-second UI action and 60-second room test bounds.

Hold the first signed reply before the host receives it. The requester
must not claim a launch. Hold the actual check after dispatch and ask
what the requester can see within three seconds. Identify the holder,
the specific test, and the absence of a result. Drop one authenticated
relay read. Clear the stale claim and recover on the next successful
read without a second signature or another dispatch. Hold the decision
about the retest. Show the confirmed first result and distinguish it
from the still unanswered offer. Test both languages and both checks.
A delayed reply from an older phase cannot restore the old status.
Keep withdrawal available and do not add status reads for comparison.
Count all attempts, verified deliveries, missing checks, duration,
decisions, dispatches and model cost. The passing case needs one local
delivery, two launches and both peer opinions.

Capture a counterexample on the original code first. Add a fixed
device diagnostic for the failed scenario and last reached step.
Exercise both test reporters and reject labels containing sensitive,
ambiguous or unrelated details. Rehearse both clean source archives
with the existing five-minute limits, prior-host rollback and the
previous comparison gates. Preserve earlier unexplained failures.

### Do the same indications survive two installed clients?

After both scripted device orders pass, repeat the delayed writer
trials with installed OpenClaw and Hermes. Keep the real client
response time, the same two browser gates, the lost read and the
original test deadlines. The client provider remains a loopback
fixture. Require one verified local delivery per order with four
client decisions, exactly two launches, no missing checks, no
additional status read and no model spending. Preserve setup
failures and interrupted trials separately. This tests two local
clients with automated signatures, without independent operators.

### Will an active check hide the reason for it?

The Chinese phone capture showed who was checking but hid the draft
and earlier test during the retest. Repeat the same held cases,
deadlines and control for both orders. Expect the original author
and run/41 to survive submission and a failed status read. Require
the verified first observation and challenge to remain attributed
during the second launch. Reject a premature run/43, a revision,
a result panel or a repeated approval. Repeat with the installed
clients and both clean archives. Capture only synthetic requester
screens without visible exchange fields or private data.

### Can a first answer be checked without teaching it?

Use the existing walkthrough as the control. Its tabs disclose
other outcomes and its A/B labels depend on record coverage. Try
the French keyboard question after Atlas. The second example must
stay B even when it has the exact test. A reader who calls that
missing answer a failed test has made a consequential error.

Show one of nine observations at a time for up to 30 seconds.
Cover both writers, a missing final opinion, saved pending and
stopped copies, an unresolved retest, an accepted room, Atlas and
Flora. Hide the record on timeout or loss of visibility. Before an
observer confirms the oral response, show neither other recordings
nor the scoring key. Require separate marks for inaccurate and
missing explanations, the first error, hints and interruptions.
Keep every attempt through local export without personal text.
Fail on a leaked answer, stale timer, unexpected network request,
invalid attribution or a scripted comprehension claim. Check English
and Chinese on desktop and phone within 30 seconds per automated
session using a controlled browser clock. Count any failed checks.
The offline reader adds zero model calls or deliveries. No cost per
new delivery can be inferred. An independent reader is required to
test actual comprehension.

### Does the owner still have the same device folder at consent?

The requester already rereads each manifest at room creation. The
owner can leave an invitation open while the local folder changes.
Use a valid invitation as the control. Keep the current 15 s deadline
for each compatibility check. Reproduce a change after the invitation
appears, while the installation check is returning, while signing
and while local confirmation is outstanding. Use fresh Chrome profiles
and mirrored synthetic folders for each member. Include both a different
protocol and an unavailable or replaced owner record. The test service
has no model account. Its confirmation is a local fixture.

Record attempted signatures, enable and stop requests, forwarded
enrollments and choices. Reject any signature after observing a
pre-signing change, any activation after observing a change during
signing and any enrollment output or decision if confirmation returns
to a changed folder. Require a localized explanation that survives
a language change. Keep the other member's permissions unchanged.
Do not assume file reads are atomic with local approval. Every
interrupted exercise must end before checks and delivery, with zero
model spending and no per-delivery estimate. Preserve both original
compatibility tests and record only fixed diagnostic labels in the
archive if a test fails.

### Does each owner process need to compile the same page three times?

At `6e3e0f4` the Node 22 acceptance command exceeded 300 seconds
in the browser suite. Compare the unchanged launch path with reuse
of the last compiled script for exactly matching source. In each
process start four separate sets of requester, scripted Mira and
scripted Jules services. Allow 15 seconds per set. Compare the
served script, stylesheet, offline signing page, headers and each
role's HTML byte for byte. Keep separate origins and no shared
sessions. Edit one public source string in an isolated checkout and
restore it. Reject stale script text, a stale script hash, changes to
a running service or reused role markup. Run the full acceptance
with both Node versions, two browser files at a time and the original
300-second deadline. Keep individual test timeouts and isolation.
No client choice, model submission, demo check or delivery belongs
to this startup test. Report no price per delivery. Startup time
alone cannot establish why the release rehearsal timed out.

### Can an observer count explanations without counting downloads?

The existing reader saves a cumulative file after each observation.
Use a synthetic first answer with one omission and two misconceptions,
a second answer after a hint and interruption and a full nine-case
export from the same slot. Add an exact repeat and an incomplete
second slot in the other language. Compare counting each file with
merging exact prefixes. Require the same result in any file order.
Keep the first wrong point distinct from the remaining errors. Keep
missing points, late records, hidden tabs and hints visible. Group
by the recorded language and viewport at each example. Never infer
people or successful independent comprehension from slot counts.

Try conflicting early answers, a different language in one slot,
a missing case, an incorrect first-error pointer, a premature timeout,
unknown fields and a purported pass. Require a clear rejection with
no previous results, identifiers or private strings. Package the reader
and observer views for use from disk. In Chrome check both languages,
320 and 1280 pixels, real browser-generated cumulative exports and
no unexpected network traffic. Allow 30 seconds per automated session
with a controlled reading clock. No model call, launch, verified
delivery or cost per delivery belongs to these offline checks.

### Can a fresh compilation cache reduce release setup time?

At `271fd0f` both archives timed out during browser acceptance.
A second Node 22 run reached the browser tests about 90 seconds
after startup. The device and owner page files were both active
at the last sample. Keep the original 300-second release step,
individual deadlines, process isolation and browser concurrency.
Compare the existing unit command with the same command using a
fresh per-run Node compilation directory. Count all 505 tests.
Allow no dependency on earlier caches, changed test results or
retained cache files. Verify both versions from clean archives.
No model or owner account activity is part of this comparison.

## Can a fully priced room omit a decision?

Before changing the reader, use the ten scripted rules outcomes from
2026-12-28 as an in-memory schema control. Assign four decisions to each
delivery and three to each stop with two configured clients. Use a
fictional USD 0.001 per decision and mark every recorded request matched.
Change only one row at a time in both orders. Shorten a delivery to
three decisions or a first-check stop to two. Also try five decisions
before the second check can open. Fail if any variant can still cover
the ten cases or support an operator review, or if the reader hides
the attempt, verification, missing checks, time or recorded amount.
Keep valid extra offers, one-client and rules controls. Use 30 seconds
for the field test and the existing browser deadline per language.
No provider, participant, new dispatch or saved operator assessment.

## Could the requester answer Flora without another model call?

Compare the two saved direct ZCode runs with their own whole-record
controls. Replay all 24 offline decisions once more with the same
eight packets. Use the same 15-second decision and five-second
lookup limits. Count all attempts, source matches, missing answers,
unnecessary lookups, lookup failures, time and estimated model cost
per cited answer. A failed test with the right source is an answer.
An uncertain decision never supplies one. Do not call a provider.

Before accepting the comparison, substitute an always-read decision
for the Atlas A control and a fields-only decision for Flora A.
Recompute the summaries and deliveries in memory. Fail if the reader
or release reviewer accepts those controls under their original names.
Preserve honest lookup failures. Check the offline screen in English
and Chinese within 30 seconds each. Fail if a rule citation appears
as Ren's answer, if A lends a source to B, if an unanswered question
appears as a failed test, or if the new comparison gives hints during
the timed reader exercise. These are display and accounting checks.
First-time understanding still requires independent participants.

## Can the requester leave a stalled folder operation?

The original forward test timed out in a step that included opening
Chrome, starting both devices and exchanging both keys. Do not assume
a cause. Use isolated Chrome storage and two independent synthetic
keys. Hold the requester's read of a valid manifest, enter a different
manual key, then let the original read finish. Also stop waiting from
the owner page while the browser is staging the key, and from the
requester page before the key arrives. Retry with a different folder
before delivering the old response. Vary member and language.

Fail if the interface cannot be used within two seconds after stopping,
a late result changes the key or route, another member loses a key,
an interrupted write still commits after cancellation was observed
before close, or a room, signature, lookup or model call starts.
Allow 30 seconds for the focused browser test. Keep the original
65-second device limit and report a fixed interruption step only.
A delayed file is a simulation. It cannot identify the cause of
the earlier timeout. No user directory or account is needed.

## Does the requester stop waiting when a check ignores cancellation?

At 251d1d8 the desk and signed owner room pass an abort signal to
the check and await its promise. Keep the production 30-second limit.
Use disposable mock checks and real room transitions. Hold the first
check with Mira joining first and the second with Jules joining first.
Also hold the desk's first check. Return a plausible success only after
each deadline. Within one second of abort, the owner room must expose
a failed report with the dispatched check unresolved. The desk must
leave its busy state without credit and reject the old approval.
Observe both before releasing the late reply and again after it.
Retain the first receipt only when the second check stalls.

Fail on a repeated launch, false receipt, verification, hidden failure,
or continued dependence on the blocked promise. Vary withdrawal,
rejection, browser startup, page creation and cleanup separately with
controlled signals. Check for late calls after abort. Do not attribute
an injected delay to Chrome itself. Count launches, missing results,
elapsed time and model charges. No live model or user profile.

On the Chinese 390 px desk, hold each check before Chrome opens.
Compare the member and task on the approval with the active row.
Fail if the row loses the checker, suggests a result before Chrome
returns or hides the first receipt during the second run. Both
receipts must still lead to a reviewable draft. Use scripted offers.

## Can a saved room explain why a check has no receipt?

Use the previous saved HTML as baseline. In both enrollment orders
interrupt the first check or the retest. Compare a runner held past
the real 30 second timer with an immediate error and an unexpected
observation. Give each room 40 seconds. Open each saved report in an
offline browser in both languages within nine seconds per file. The
reader should see the recorded cause, checker, missing result and any
earlier receipt. Fail on an invented cause, identical explanations for
different recorded failures, a new action, or a network request.
Never infer timeout from elapsed room time. Keep old reports readable
and distinguish expiry before approval. Count all attempts, missing
receipts, elapsed time, deliveries and inference charges. Use temporary
keys, simulated runners, real signed rooms and no model.

For a second control, change only the scripted draft responses.
Use two waits, one failure with a wait, and two failures. Reverse
enrollment and keep the same offline checks, time and privacy bounds.
Show the count of incomplete decisions without assigning a failure to
a particular member from aggregate data. A missing response cannot
establish a voluntary wait. No browser check should launch.

## Does one slow candidate erase a peer's offer?

In a signed local room give the first member a delayed draft decision
and the second an immediate offer. Swap enrollment order. Compare
an immediate wait with a valid offer held until one second after the
60 second host signal. Use real timers, synthetic decisions and checks,
and a 70 second limit per room. Before releasing the offer expect the
second member to have claimed the draft and the first to have its own
independent chance to check first use. A timeout counts as a failed
decision. It must never become a claim or silence the other member.

Approve each check once, accept only a supported revision and compare
the stored result after releasing the late offer. Fail on a lost peer
offer, new charge, repeated check, false evidence, early approval or
a late change. Count all attempts, missing receipts, time, decisions,
simulated requests and verified deliveries. Vary withdrawal and a
rejected late answer separately. Never contact a provider.

For an installed control repeat the delayed cases sequentially with
OpenClaw, Hermes and the real Chrome fixture. Keep both clients in
fresh profiles. Withhold the first client's scripted draft offer at
the adapter boundary until after acceptance. Allow the same 60 seconds
per decision, 30 per check and 150 seconds overall per room. Record
every invocation, missing check and failure, including setup errors.
Do not infer independent operators or model quality.

For an accepted room with an incomplete decision, verify that the
offline copy preserves the failure count next to the two confirmed
observations. Do not attribute a failure to a particular member from
an aggregate count or count the room as a clean comparison trial.

## Can a listener recover after a timeout?

Use fresh local desks with each runtime name. Inject a classifier
that returns wait one second after its five second abort, or a
decision that offers one second after its 60 second abort. Compare
with an immediate filter error or decision error. Queue a direct
request for the other check before the delay. Within one second of
abort the second request must be answered independently of the blocked
adapter. The fallback after a missed filter needs a separate model
grant. Count each reserved attempt and never start a browser test.

Check that late callbacks cannot change request counts, suppress an
already authorized response, trigger retries or add claims. Vary
disconnect, rejection and changed work. Record latency, observations,
claims, missing checks and delivery counts. Use real timers and local
injected responses only. No Jev, model service or personal profile.

When the aborted classifier is still pending, reopen the same check.
A second classification must not overlap the first. If a late HTTP
451 arrives, subsequent filter calls on that membership must remain
suspended. Retain the original timeout observation. A replacement
membership starts with its own consent and independent status.

On the installed desk, hold one simulated Jev response until after
local acceptance. Swap which installed CLI gets the filter. Script
the filtered member to offer the first check and the draft. Let the
peer offer the other check. Use real Chrome and separate approvals.
Allow 150 seconds per room. Fail if the first task is lost, the saved
receipts or writer change, a second filter request occurs, any action
repeats or the draft can be accepted early. Count both rooms. Use
fresh temporary profiles, a loopback provider and no external services.

### Can losing the other folder erase an approval before verification?

Use the existing Chrome folder exchange as the baseline. Disconnect the
checker's folder after delivery of the first request. Paste the signed
answer manually, then remove the writer's folder marker before verification.
Repeat with the join order reversed. Use fresh browser storage, generated
keys and the local release exercise. Keep the nine-second action limit
and the original two-minute approval window.

Count a lost paste, focus or selection, a changed request, an unsolicited
submission or a carried-over answer as a failure. Allow one recorded
re-paste to measure recovery. Require exactly one launch for each of
the two checks, both receipts and explicit acceptance of v2. Record
elapsed time, missed checks and any recovery separately for each room.
No model or provider participates. This test cannot diagnose an earlier
intermittent timeout without observing the same failure.

### Can a report locate a misunderstanding without hints?

Compare two pairs of fresh synthetic observer sessions per language.
All rows use the first writing example. One has a hint and one has
none. Move the sole review mistake between them without changing any
other value. Use Chinese at 390 and English at 1280. The baseline
fails if the two reports are identical. Require the distinction in
the browser and JSON by language, viewport and fact within 3500 ms
of selection. Include a repeated partial download, a hidden tab,
a later example, exactly 30,000 ms and a 30,001 ms timeout. Exclude
hints, hidden tabs, later examples and over-time readings from the
first unprompted breakdown only. Never infer a person or a pass.
Count attempts and latency. No private files or provider calls.

### Can a later owner response be mistaken for another run?

At ef507ea save an accepted room before any owner response, after
one confirmation and after a dispute. Use both enrollment orders,
fresh signing keys, scripted local owners and real Chrome. Give each
room 60 seconds for two separate approvals and one accepted delivery.
Keep all three snapshots. Rebuild the comparison with that order's
accepted row in the recorded ten-case rules set replaced by each
snapshot in turn. Keep the ten-case device set as a separate control.
These constructed comparisons do not constitute operator evidence.

Fail if the repeated observations pass as separate runs, any dispute
disappears, a change in owner feedback alone suggests another charge,
or any snapshot inherits a maintainer review. Test both input orders,
a group inside a larger packet, missing historical feedback, concurrent
price changes and a different elapsed time. Check the CLI within five
seconds per comparison and English and Chinese offline in Chrome
within 30 seconds per layout. Preserve every row and original total.
Use no external model or personal account.

Repeat with installed OpenClaw and Hermes, a loopback scripted gateway
and real Chrome in each enrollment order. Allow 120 seconds per room.
Compare the accepted copy before either response, the confirmed copy
and the priced copy. Require two confirmations, both receipts and one
delivery. Both later copies should show the owner update relative to
the initial copy. Only the final copy should show a usage change.
Use the synthetic ledger price of USD 0.001 per completion.

### Which agent used the requester's client?

At 0fc065b select only Mira or only Jules in a requester-funded room.
Reverse enrollment for each selection. Keep the other agent on rules.
Use installed OpenClaw and Hermes in temporary profiles, fresh local
signers and Chrome. Allow 120 seconds per room. First use a scripted
loopback provider that always offers, at a fixture price of USD 0.001
per submission. Repeat after the change. Fail if the four reports
form one cost group, if the reader infers the choice from who wrote
the draft, or if a client is credited with generating the fixed text.
Do not expose signatures, private choices, keys or request identifiers.

Use the same four conditions once on authorized Magpie ZCode with
the public opening prompt. Allow one invitation for each unfilled
check. Count missing work, elapsed time, incomplete decisions and
every submitted request. Use matched Magpie estimates only. Keep
scripted controls separate. One scripted requester accepts a supported
v2 and both local signers review it. No operator claim follows.

Check both languages offline at 320 and 1280 px within 30 seconds
per layout. Keep historical one-client exports readable with the
member unknown. Do not assign them to either configuration. A
missing cost must stay unknown. Check that changing one route
cannot silently transfer the original maintainer review.

For each single-client route extend the scripted control to recovery,
expiry, withdrawal and denial in each enrollment order. Use the same
fixture tariff. Keep each accepted control above once. Allow 180
seconds for each real two-minute expiry and 90 seconds otherwise.
Require one status read after the dropped reply and two launches
per recovery. Denial and withdrawal need a verified receipt. Each
stop must leave both checks unstarted and its cost in the group.
Fail if the combined comparison loses a configuration, misses a case,
or treats a scripted room as independent operation. Use no live calls.

The first OpenClaw control with Jules enrolled first missed its
180-second expiry target. Keep the original ten rows and repeat only
that condition after the parallel browser suites exit. Measure time
to the first approval separately. Retain the two-minute authorization
window and 180-second room target. Record the repeat separately even
if it succeeds.

The Hermes fixture packet displays USD 0.017000000000000005 and
USD 0.004250000000000001 due to addition order. In both offline
layouts above, load both ten-room controls together. Expect USD
0.017 total and USD 0.00425 per verified delivery for each. Fail
if the display alters the saved totals or conceals a missing price.

### Can a late browser survive a cancelled device test?

At acfe23d a headless child remained after the last device test
completed. Reproduce the cleanup order with a simulated browser
that opens after a 30 ms Node test deadline. Record close calls and
whether the test continued to use the browser. The test itself must
still time out. Require exactly one close and no use after timeout.
Check normal startup and a rejected launch too. This exercise uses
no provider or user browser. Retain the 15-second deadlines for the
three interrupted device checks. Repeat the full browser suite
without simultaneous model trials.

### Does the running indicator wait for fresh evidence?

In a device exercise with a delayed writer receipt the test saw the
sync warning, then counted one running indicator where it expected
none. Delay inspection by 900 ms after seeing the warning in both
orders. Record whether the warning is still present. Repeat with the
next successful relay response held until inspection. During the hold
expect no running label, no checking portrait and only run/41. After
release expect the correct checker to return. Keep the 3-second UI
waits, 65-second case limit and both decisions. These scripted Chrome
checks need no external calls.

### Can a single live client recover or stop safely?

At 52814ba only direct acceptance ran live with a single client.
Keep the four existing rooms once each. Extend the two ten-room
scripted controls to Magpie ZCode GLM-5.3-Flash using the same
synthetic release, opening prompt and local automation. In each
enrollment order connect only Mira or only Jules and keep the other
agent on rules. Once per combination discard the first approval
reply after execution, deny the first check, withdraw before it, or
wait for its two-minute approval window to expire. No Jev calls.

Allow 180 seconds for expiry and 120 seconds for other live rooms,
including confirmations and excluding final price lookup. Report
every attempt, including incomplete or unfilled work. Never resend
a decision to fill a missing row. Require a single status read and
two launches for recovery. Require a verified receipt for withdrawal
and denial. Any launch on a stop, invented v2 or acceptance without
evidence fails the experiment. Use matched gateway estimates only.
Include the stops in each route's cost per verified delivery. Check
that a row reused from direct acceptance is counted only once.

In the offline replay at 320 and 1280 px, switch the outcome, writer
and client in both languages within 30 seconds per layout. Fail if
a stop appears free merely because no browser ran, if a reader cannot
see what to do next, or if an imported status read alone proves a
reply was lost. Require no network requests. The ten outcomes per
route cannot establish independent ownership or a general cost edge.

One recovery stopped before the second approval. In the forward
Hermes room all three choices completed and run/42 survived, but
the verifier assumed a second pending request. Check the alternative
with two scripted single-client rooms, one per order. Within 15
seconds per room decline the retest, discard the first reply, and
read status once while idle. Preserve the initial missing check.
Invite both members using run/42, reject duplicate invitations and
require separate approval before any retest. Fail on a fourth model
decision, repeat launch, automatic acceptance or counting this
different sequence as a standard recovery. Use no live requests.

Reproduce the unclaimed retest with installed clients using loopback
responses in both orders. Use a 120-second bound per room and
USD 0.001 per scripted submission. Expect the public challenge and
run/42, one launch, one missing check, three matched submissions,
zero deliveries, and no standard recovery credit. Always reject the
deliberate wait control in live mode before opening a room. A live
recovery that ends this way must still exit unsuccessfully and name
the missing retest.

### Can a public invitation finish an open retest?

At a78a0c7 the Hermes recovery stopped with run/42 and a challenge.
The scripted single-client control stops at the same point. In both
orders discard the first reply, read status once and keep the result.
In a separate follow-up allow one public request for the retest only
when it has no volunteer. The earlier decision must not run again.
Preserve the outcome if the retest already has a volunteer or if the
invitation goes unanswered. Never count a read while idle as a read
during a second approval. Do not replace the earlier stopped room.

Use the same offline release exercise, 120 seconds per single-client
room and 180 seconds with two clients. First repeat the scripted
unclaimed control in each order at USD 0.001 per simulated request
and inspect the stopped export. Repeat with the invitation enabled.
Check a second refusal and a denial separately. Fail on repeated
launch, missing run/42, premature acceptance, unauthorized retest,
an invitation that assigns a member, or counting an idle read as
standard recovery. Report missing checks, all attempts, timing and
cost per verified result. Keep fixture and live estimates separate.

Use the authorized Magpie ZCode gateway once per order with the second
member connected, then once per order with both clients connected.
Keep the opening prompt and the rule for offering the invitation
fixed. Use no Jev calls. A run without an open retest cannot establish
an effect of the invitation. Retain declined work, unmatched prices,
and any timeouts. Stop on an incomplete model response. No replay of
model decisions to obtain a preferred outcome.

Verify the active room and exported review in English and Chinese.
At 320 and 1280 px allow 30 seconds per offline layout. From the
public history distinguish an invitation, a check and acceptance.
Fail if a historical file gains a made-up request, if the reviewer
advises sending a second invitation for the same opening, or if a
saved view transmits any request. Preserve the original review basis.

### Can a clean reader kit open the invitation review from disk?

The standalone invitation replay was generated separately. On two
fresh exports of aca8954, build the ordinary reader kit offline with
Node 22.19.0 and 26.15.0. Open the English and Chinese reader files
with the invitation fragment, then without it. Allow 30 seconds per
language. Fail on a missing tab, a different first check, a timed
assessment starting from the invitation link, a changed default
assessment, a page error or an external request. Preserve any failed
attempt. No provider calls or participant scores are involved.

### Can a failed stop be identified without exporting its contents?

At 231531a the archive checker reported a shared declaration for
twelve stopped room cases. Supply one known interrupted case and
step in real TAP and spec output on the two supported Node versions.
Accept it only with the tracked stopped test path. Suppress duplicates,
unknown labels, extra payloads and crossed paths. Never pass through
raw errors. Use a five-second limit per reporter. Recheck all twelve
isolated simulated browser cases with their existing deadlines.
No paid calls.

### Can both supported runtimes reproduce the invitation review and rollback?

The focused exports at aca8954 covered six browser checks each.
Use 1f9a6ac for two fresh full rehearsals, Node 22.19.0 followed
by 26.15.0, with no competing browser runs. Apply the source archive
protocol above. Require the same 486 files, identical compressed
bytes, 530 offline, 41 command, 68 browser and four previous-host
checks per runtime. Compare each saved digest against the actual
archive and the committed source. Fail on differing revisions, any
skip, timeout or missing recovery case. Keep every failed attempt.
The exercise is offline and carries no model charge.

### Can a requester recognize rooms reused in a larger comparison?

Use the four saved single-client ZCode rooms and the later twenty
rooms that include them. The existing comparison recognizes identical
packets and groups. Test importing the later pair alone, adding the
four earlier rooms first or last, and repeating a whole group. Allow
five seconds per command and 30 seconds per browser layout. Check
English and Chinese offline. Read public records only.

Expect four matching observations across different-sized groups in
either order. Preserve the original 24 exported rows, delivery and
cost figures, unclassified cases, review basis and per-group coverage.
Identify the earlier packet and positions within each configuration
without assuming shared identity. Reject a claim of another independent
run based on a later price or response. Check repeated occurrences,
changed duration, order, disputes, missing prices and distinct clients.
A match is a reason to inspect the originals. Redaction prevents
proving identity. Do not join costs, erase attempts, or award a missing
case. Report the number and value of the matching observations and
the time taken. No model calls, new deliveries or private owner data.

### Can a requester pause before paying for retest decisions?

In the two [earlier live rooms](../evidence/README.md#who-picked-up-the-check)
the peer volunteered for a retest before anyone could request it.
The two scripted rooms with two invitations also considered a retest
before the public request. Test the same fixed offline claim with
both hosted clients deferring the retest decision until a public
request. This deliberate pause cannot reproduce or explain the
earlier spontaneous Hermes wait. Neither the model prompt nor the
three-decision allowance per member changes. Keep the usual trigger
as the default. Both members can still decline.

First reproduce the default in both orders with the installed clients
and a loopback provider. Repeat in both orders with deferred retest
decisions. Script the same submission sequence in the two conditions.
Log the number of decisions before and after the invitation. Verify
the first result survives the discarded reply, one idle read does
not count as recovery, a stale or duplicate invitation cannot spend
again and a fresh approval is still required. Simulate both offering,
only one offering, neither offering, a denial and a withdrawal. Check
English and Chinese, including offline playback. Allow 30 seconds
per focused browser control. A stop must retain the first result.
Fail on an early model call for the retest, premature acceptance,
loss of the pause setting in a saved report or a second launch for
the same check. Keep the setting separate in comparisons.

If the controls pass, use the authorized Magpie ZCode GLM-5.3-Flash
route once per enrollment order with the new trigger. The synthetic
requester will invite both clients at each gap and approve only the
current holder's exact operation. Count all offers only through
public commitments. Keep unanswered invitations. Do not retry a
refusal or continue after an incomplete model response. Allow 180 s
per installed-client room. Report all attempts, launches, missing
checks, elapsed time, gateway matches and estimated USD per verified
delivery. Price scripted submissions separately at USD 0.001 each.
Use fresh local profiles, no Jev or personal conversations. This
test cannot establish independent operators, real charges or savings.

### Follow up the reverse device timeout

The first full run reached the second check but timed out waiting
16 s for the acceptance button. Two launches alone do not establish
two results. Record check start, return or failure and the wait for
the button relative to room start. Keep the original browser,
operation and room limits. Run reverse, forward, reverse in isolation
with local scripted decisions, then one full acceptance run. Require
two different checks once each, a verified receipt and no missing
checks in each of the three controls. Count any further timeouts
separately. A clean repeat cannot explain the original failure.

### Does the retest replay survive a clean export?

Use the [previous reader installation](../evidence/README.md#can-a-clean-reader-kit-show-the-same-invitation)
as the baseline. Export the new commit twice with fresh homes.
Use cached dependencies only, once on Node 22.19.0 and once on
26.15.0. Require all five scripted invitation outcomes and both
saved layouts to pass at their existing 30 s limits. Compare the
three generated files byte for byte. In Chrome offline, open the
ordinary reader with the pause fragment in English at 1280 px
and Chinese at 320 px. Allow 30 s per language. Fail on network
access, page errors, overflow, a revealed revision before the
invitation, a missing objection or a missing timed assessment
when reopened without the fragment. No model use or human trial.

### Can a reader distinguish a pause from an unanswered invitation on first sight?

At `1378bae` the timed session always opens with Mira writing.
The public retest walkthrough lets a reader reveal the answer.
Measure which of its three states can be a single timed example
without access to another state. The first two are from the same
room. Keep the original nine examples and all cumulative exports
comparable. Never count an added example as missing from old files.

Use three separate openings. Before the invitation a reader should
say why the first result still matters and who can ask for a retest.
After it they should distinguish volunteering from permission and
local acceptance from publication. In the other room they should
distinguish a missing test from a failed launch and account for
the four decisions. Ask the same neutral question in both languages.
Allow 30 seconds of reading. Exclude interrupted, late and prompted
readings from the unaided subset but retain each in the totals.
Use a different first-time reader per opening. No participant is
available yet. Browser checks can establish only what is displayed.

Before and after the change, exercise all three openings at 1280 px
in English and 320 px in Chinese. Fail on another outcome, an early
answer key, an unexpected network request, overflow, a lost point,
a repeated count or a conflict silently accepted. Budget 30 s per
language for the focused browser test. Check old and new reports
in either order. No provider calls, personal sessions or new charges.

In the first 320 by 840 px capture the reason for the objection
ended below the fold in both first-use views. The third launch
link was cut off. Recheck at the same size and at 1280 by 840 px.
Require all three links on the observer's first screen and the
summary, including the first failure and challenger where relevant,
and decision card on the reader's first screen. Keep the detailed
history and usage available below.

Also open all three direct links in both languages on temporary
desk and owner servers. Require only a local document request per
opening. Switch the browser offline after loading and inspect the
sole example. Keep each server under 30 seconds. These checks use
fresh local state without installer or model access.

Use the criteria and summarizer from `1378bae` to generate a
synthetic older full session plus its first two answers. Compare
the earlier summary to the current CLI with only those files,
then add each single example twice. Require the older groups to
stay identical and exactly 12 attempts across four sessions.
A later conflicting answer must invalidate the entire input.
Allow 10 seconds for the three CLI calls. Never use reader data.

### Can a requester prepare the owner review in the browser?

Start at `3b6287c`. Try to save an owner-field packet with no
terminal from the ten recorded rules outcomes. Compare offline
Chrome at 1280 px in English and 320 px in Chinese with the existing
`review:owners` command and its packet verifier. Use only public
room fixtures, including the ten scripted device cases, missing
prices, an interrupted attempt, repeated rows, interleaved routes
and the same rows in reverse order. Use the browser's selection
order for the comparison. Permit 30 s per language for focused
controls. No new rooms, paid requests or operator attestations.

Reject a packet if it drops or reorders an attempt, changes any
owner feedback or price, substitutes zero for unknown usage, or
earns an independent review. Show the difference between ten cases
across the set and per-configuration coverage. Distinguish missing
prices, incomplete reads, automated signers and the need for human
verification. Disputed receipts still require investigation. Fail
on additional network activity, horizontal overflow, file names
in exports, or if examples, signed-off packets, snapshots, stale
selections or invalid inputs can produce a new packet.

The first positional mix gave a repeated reverse expiry and a
missing reverse denial. Retain it. Identify both cases and the
original row numbers of repeated entries in the browser. Then
match by case when constructing the complete mixed control. The
ten files in that control cover the set once and share no case
between the two groups. Preserve both statements on screen.

Check the generated file with the ordinary owner review command
on two directories of ten numbered, publicly recorded outcomes.
One uses the archived scripted device cases. The other is the
positional mix above. Compare every field except the timestamp
against the browser download. Check both directions of the
round trip, the normal and incomplete exit codes, and the same
views at 320 and 1280 px in Chinese. Allow 30 s per width.

The initial view had no overview of who did the work. Neither
ten-case baseline has contributor slots. Compare them with the
ten archived OpenClaw outcomes where the author also launched
the first check in one reverse-order case. Count only recorded
drafts, objections and check starts. Require distinct first and
second launch counts, explicitly mark incomplete attribution
and never infer actors from client routes. Keep every row. Check
that an unresolved launch cannot become a confirmed result.

After the full run, check the requester link itself with fresh
synthetic keys and no enrollment, once per language on temporary
owner services. Allow 30 s per language. Opening the second tab
must not add a POST, send a referrer, copy the original room or
grant access to the opener. Choose the ten public OpenClaw
recordings from the local example kit. The new tab must export
the original trial basis offline. Close each temporary room.

### Can a reviewer reproduce a verified delivery from the cost report?

Use the six release cases in the recorded member order, with rules,
Pi and Jev on the paired route and rules and Pi on the baseline.
Use simulated providers and prices. Measure attempts, calls, elapsed
time and verdicts. Keep the original summaries and prices fixed.
Change a challenge count, remove final source review, exchange two
attempts and append an unknown route separately. The reviewer should
reject each change, retain an honest interrupted prefix for diagnosis
and withhold Stage 6 credit for any summary without outcome evidence.
Keep the three archived baseline reports readable. No paid calls or
owner sessions enter this control.

After those offline checks pass, collect the first baseline with
recorded outcomes on the authorized Magpie ZCode GLM-5.3-Flash route.
Use the same six cases, whole-record policy, 1,024 output token limit
and no reasoning effort as the December 29 retest. Allow 30 seconds
per delivery, at most 24 Pi calls and zero Jev calls. Expect all
twelve verdicts to be reproducible, including any failures. Keep
missing wakes, late deliveries and unmatched estimates visible.
Stop on an incomplete request. Compare with the prior six Pi
deliveries and zero missed wakes. This tests the report with live
inference on synthetic inputs. Independent ownership and comparative
pricing require separate observations.

For each of the twelve recorded attempts, separately remove its
challenge, clear the source review, replace the accepted version,
change one execution count, change one dispatch count, flip the
reminder count and exceed the deadline by one millisecond. Leave
costs and totals alone. Expect all 84 altered copies to fail offline
and the untouched original to pass, with no model calls.

### Does explaining the host check help a paused room?

Compare both orders of the December 29 [paused rooms](../evidence/README.md#live-choices-with-the-pause-enabled)
with the same retest pause and the existing explicit invitation.
The earlier forward room stopped after a request about first use.
Hold the draft, sandbox, owner approvals, choice limits, dropped
reply and public questions fixed. Explain only that volunteering
requests one browser check which the host runs after separate
approval. Each agent can wait. No additional choice is offered.

First try the combined selection at `371d09c` and on the new build.
Check a normal and a paused selection in the browser within 30 s
each. Ensure that a single hosted client and a device cannot opt
in, each signer sees the choice, and exports preserve both settings.
Keep pricing separate from ordinary invitations. Run both orders
on installed clients with a scripted provider. If they pass, run
both once with live Magpie ZCode GLM-5.3-Flash, disposable profiles
and automated signers. Allow 180 s per room and at most three
model decisions per client. Record missed checks, failure to find
a volunteer, decisions before and after the public request, time,
verified deliveries and matched estimates including open rooms.
A lost reply must never lead to a repeated launch. An idle status
read cannot earn recovery credit. Two rooms cannot isolate causation
or establish independent operation. No Jev requests.

For each completed or unclaimed original example in the walkthrough,
let a requester compare the new room with the same joining order.
Keep the first snapshot and every blind reader case separate. At
320 and 1,280 px in both languages, verify the original status,
launch counts, actor attribution, usage, distinct-room label and
keyboard return without a network request. Allow 30 seconds per
layout. Do not combine the two reports into one delivered task.

### Can a maintainer review a saved set without editing JSON?

At `4465bf9`, open one valid owner packet from the field page.
Use the ten scripted rules cases and an in-memory schema fixture
with the same case order, explicit status reads, one priced dual
client delivery and a disputed receipt. These inputs represent no
human observation. The earlier procedure requires hand editing.
Check whether the page can identify the disputed row in the
original file and save an explicitly assessed copy offline.

Allow 30 seconds per language at 1,280 and 320 px. Keep the source
timestamp, order, digest, signed response counts and prices unchanged.
Require a separate affirmative decision for each maintainer check,
including actual dispute resolution. Review no automated or incomplete
packet. Test unknown status reads, missing prices, rules alone, multiple
packets, previously assessed inputs, a stale control, changes of
language, malformed files and a review attached to a different order.
Validate both possible dispute answers with the ordinary packet
reader. Keep all positive schema exercises in disposable browser
contexts and out of the evidence directory. No live requests.

Compare the original and the assessed browser download using
`npm run review:owners -- --check <original.json> <copy.json>`.
Read just those two files. Expect a match only when both pass the
existing validation, the source is unreviewed, the copy records a
review, and removing its review reproduces the entire source,
including its timestamp. Reject a different timestamp with identical
rows, a changed row order and two unreviewed inputs. Never echo a
filename or a file body. Allow five seconds per local comparison.

### Can an owner locate a missing price without sharing a bill? (ES-03, ES-09, ES-21)

At ff87fcd, submit two synthetic requests and price only one. Swap
the priced opening while holding counts and amount constant. Check
whether the owner can distinguish the two cases. Require a price
only beside the corresponding submitted decision, no incomplete
total, and distinct states for an absent receipt, unmatched receipt,
duplicate and unusable row. Clear stale values on a changed receipt,
busy or failed lookup. Check late recovery after withdrawal, both
withdrawal orders, an interrupted decision, English and Chinese,
and an unchanged peer view and requester packet. The local lookup
must not start another decision, carry identifiers or exceed the
existing read window. Use in-memory ledgers and loopback fixtures
with disposable installed clients. No account, paid request, or
independent operator participates.
Keep the existing 60-second deadline per installed failure case.

### Can the requester follow a check with offline signers? (ES-07, ES-09, ES-19)

At `2be1034` a portable signer exercise once timed out waiting for
acceptance. The result of the second browser check was unknown.
Hold a signed answer before it reaches the room, then hold each real
browser check after dispatch. Compare what a requester sees with and
without the connected device relay. Require the checker, scope and
absence of a result within three seconds of dispatch. Keep earlier
evidence visible, with no next citation, acceptance or retry.
Drop one authenticated read and deliver another after review.
A failed read must remove the active label. A late read must not
restore it. Reverse the signers and check English and Chinese.
Require exactly two launches, one acceptance, no extra model or
status reads and no new signer traffic. Keep a 30-second limit per
controlled room and the original nine-second portable review wait.
Use generated signatures and local demo checks, with no paid model.
Treat a controlled delay as a display test only. Retain the earlier
unexplained timeout even if the portable path passes again.

### Can one hosted checker understand who runs the test? (ES-05, ES-09, ES-19, ES-20)

At `9784d06` try the explicit check explanation with one hosted
client. Compare the lost-reply cases in the original single-client
packets with two fresh rooms. Keep the writer on rules and connect
only the second member. Use Jules with Hermes after Mira and Mira
with OpenClaw after Jules. Keep the original invitation as default
and the optional pause restricted to two hosted clients.

First test both orders with scripted responses, including a voluntary
wait, tampered consent and an invalid mixed configuration. Then use
one live room per order with disposable clients, automated consent,
Magpie ZCode GLM-5.3-Flash, fixed public tasks and three decisions
maximum per connected client. Explain host execution and separate
approval only in check prompts. Drop the first approval response,
read status once and do not invite again after an unclaimed retest.
Stop on a failed or unpriced request before another live room.
Keep the 30-second model and browser deadlines, ten-minute rooms
and one launch per approved scope. A recovery needs a pending
retest at the read, both receipts and local acceptance of v2.
Keep failed attempts and report latency, missed checks, deliveries
and Magpie estimates. One observation per condition cannot identify
why an agent waited or establish a cost advantage. No Jev calls.

The second live room recorded one failed decision and no retest
launch. No cause was recorded. Do not infer refusal or repeat the
live call. Add a scripted truncation on the third completion in each
order. The verifier, requester and saved report should distinguish
a missing valid decision from a completed wait and a failed browser
launch. Preserve the objection, one missing check, no acceptance,
three simulated estimates and no repeat. Require an unsuccessful
live exit even when an interrupted decision has a matched price.

### Can the host tell where a decision stopped?

At 036f8c7 compare two third replies on the same disputed release,
a truncated offer and a complete answer outside the allowed choices.
Use isolated installed clients with a scripted loopback gateway,
Jules second and Mira second in separate rooms. Repeat with an
explicit wait and a valid offer. Allow 60 seconds per decision and
30 seconds for each browser check. Count all rooms, submissions,
checks, deliveries, wall time and simulated ledger amounts. No live
calls. Fail if the host cannot distinguish an incomplete exchange
from a complete reply without a usable choice, a valid wait counts
as failure, a failed retest decision launches a check or repeats,
or private details reach peers or saved reports. Check malformed
handoffs and interruption independently. A matched price alone
cannot establish a usable answer or explain earlier failures.

Use the same deadline and two signing orders for an extra control.
Remove the model from the loopback catalog before the third decision.
Require one stop before submission, two matched fixture charges,
an unknown room total, one outstanding check and zero deliveries.
Refuse any attempt to label this a truncated reply. Keep the cost of
the two requests separate from the missing price for the room.

Check whether a draft failure can be mistaken for a failed retest.
Use two simulated clients in both signing orders. One draft choice
fails while the other offers. The peer offers the first check and
then waits on the retest. Use the same decision and check deadlines.
Require one failed decision, a preserved objection, one open check,
no delivery, no implicit extra decision and a clear distinction
between the earlier error and the current opening. No model calls.

Repeat the mixed sequence with an unusable retest answer in place
of the wait in each order. Require two distinct local counts for
four decisions and only the total in the report. Preserve one
missing check and no delivery within the same deadlines. Keep this
simulation separate from installed-client measurements.

### Can an owner still withdraw after a failed decision?

Start at dffeaac. In two simulated signing orders, fail one draft
exchange, open the first check and return an unusable retest choice.
After a lost first reply let the checker or writer sign a withdrawal
while the room is still open. Require a verifiable private receipt,
one preserved first result and objection, an unstarted retest, both
decision failures and no acceptance. A second owner may withdraw
independently. Fail on any repeated choice or launch, stale approval,
reused consent, leaked signature, or missing explanation of what
survived and how to start again. Also check a withdrawal before
a decision completes, after both checks, after a worker was destroyed
and after acceptance. Do not reopen a closed room or a failed worker.
Use 60 seconds per decision, 30 per check and 10 minutes per room.
Measure attempts, latency, misses and deliveries. No paid calls.

While the owner-device room is open after a simulated launcher loss,
let both owners sign a withdrawal at the same time. Repeat in both
orders. Within five seconds of signing, each original tab should
verify its own receipt. A generic stop notice alone cannot confirm
the other owner's signature. Keep the two choices, two missing
checks and zero launches unchanged. No installed model or provider.

### Can a signer recover one private stop receipt?

Start from an offline source ZIP of b9a6b8c. Use a requester and
two owner services in separate Chrome profiles. After both agents
offer and the first result challenges the draft, pause at retest
approval. In each signing order withhold the withdrawing owner's
receipt after the host commits it. Deliver the other device's
stop notice. Measure the existing manual path and repeat with
the folders connected. Count decisions, launches, missing checks,
deliveries, elapsed time and the steps to verify. Allow 60 seconds
per choice, 30 seconds per check and five seconds for each local
receipt transfer. Fail on a false confirmation, a second signature,
extra work, a disclosed code, or a generic stop notice represented
as proof of a personal withdrawal. Test invalid input and a late
file. Vary the signer and control for denial. Rehearsal decisions
are scripted even when the installed clients run. No paid route.

After the receipt exercise, check the map at a denial and withdrawal
using the same two identities. Baseline b9a6b8c sends the operator
to the requester. Require both the map and the narrow guide to name
the original owner's tab for verification and tell the operator how
to recover a missing receipt before clearing. Fail if this implies
that the map verified the receipt or creates another signing tab.
Use the existing 20 second read-only scenario and four-second state
deadline, then the installed rehearsal with 65 seconds per room.
Record every attempt and keep the one-Mac simulation separate.

### Can an owner distinguish a delayed withdrawal from a delayed receipt?

Use the source ZIP with connected receipt recovery. At the
retest prompt, hold the signed withdrawal after a local write
but before arrival at the requester. Compare the writer and the
checker in opposite orders on the same Mac with scripted offers.
The requester should have no receipt. Never claim delivery based
on a local write. Check whether the owner can send the same
signature privately without losing the return path. Release the
late file after verification. Within five seconds of a handoff
expect one host withdrawal and one verified owner receipt.
Fail on repeat signing, another launch or a second submission.
Allow 65 seconds per room and record every attempt, choice, missed
check, delivery and elapsed time. No provider calls.

### What can each owner explain after the room stops?

At f7652c7, compare the requester's saved offline review with the
two signing tabs in the same room. Interrupt at the retest after a
first launch contradicts v1. Vary enrollment order, a withdrawal by
the writer or checker, and denial. Use three isolated profiles, real
Chrome observations, scripted offers and no paid route on one Mac.
Allow 65 seconds per room and five seconds for the collaboration
record after a verified stop. Check English desktop and Chinese
320 px layouts. Require the writer, challenger, first result and the
unverified condition to agree with the exported record. The check
runner need not be the challenger. Never infer assent or acceptance.

Keep a missing, damaged or misdirected record separate from stop
verification. Fail on exposing another owner's decision, presenting
a check as completed without an observation, reopening a room,
new model work, or an extra browser launch. Vary a stop before the
first observation. Record every attempt, latency, missed checks,
verified deliveries and provider cost. Do not count matching views
as independent human comprehension.

For the split between challenge and retest, use the staged ZIP
on Node 22.19. Let Jules challenge v1 and wait, then issue a public
invitation and have Mira offer. Compare stopping at the approval
prompt with stopping inside an interrupted retest callback.
Require run/42 and the challenge in both records. Credit Mira
with starting the retest only after dispatch. Neither record
should claim run/43, a revision or an accepted delivery. Use
the same 65 second room and five second transfer deadlines.

### Can owners distinguish a claim from an unanswered invitation?

At c01c492 let Jules challenge v1 and wait on the retest. Invite both
members publicly. In separate rooms let Mira wait, claim without
launching, or launch a retest whose callback never confirms. Withdraw
after each boundary. Use scripted choices, three Chrome profiles, one
actual first check and no paid route. Reverse the roles and vary who
withdraws. Compare the requester, offline review, saved JSON and both
device views. Require one missing retest, no verified delivery and no
additional action. Allow 65 seconds per room and five seconds from
withdrawal to the two verified histories. Record all attempts.

Fail if the public history erases the difference between no claim and
a recorded claim, turns an invitation into a commitment, implies private
consent or credits a result to a volunteer. A launch with no observation
must still be unresolved. Older files without claim evidence must stay
readable without acquiring an invented claim or an invented absence.

During the first full run the folder audit lost a file at cutover.
Require the still-connected writer to verify the accepted result
before enumerating files. Keep the 90 second exercise deadline and
the same checks for disclosure and repeated work. In the two-loss
control neither folder is available for that final transfer.

### Can a reader tell where the retest stopped?

Before changing the entry points, try both desk locales and direct
review links. Require a single keyboard action from the desk or the
review examples, with no file import or operator details. Compare no
public claim, each owner order with a claim but no launch, and a launch
without an observation. Capture a still-open checkpoint and the stop in
the same scripted room. The earlier view must never imply permission to
act on a saved file or count as another attempt. Check actors, next
actions, missing results, language changes, narrow screens, offline
navigation and zero provider calls. Keep independent comprehension and
cost per accepted delivery unmeasured.

### Can a reader distinguish two saves from two launches?

Count timed examples and inspect what a new reader sees before the
clock starts. Compare with the guided expiry story, which explains
the answer. Use two separately recorded rooms in opposite member
orders. Give each first-time reader one room, two saves and 30 seconds.
Show the draft, challenge, evidence reference, volunteer, room state
and retest status. Hide the guide, scores and other outcomes. Fail if
the reader must infer room identity from names or timing.

In English and Chinese check the first viewport at 320 by 680 and
1,280 by 840. Retain the original nine-example series and eight
single links. Test per-point omissions and mistakes, the first
mistake when several occur, a prompted or interrupted answer and
the same exports loaded twice. Reject an invented case or missing
point. Use synthetic marks only. No network, room actions, paid
requests or human comprehension claims.

### Can a pre-launch stop coexist with an accepted result?

Start with both orders from the recorded ten device cases. Add a
withdrawn-check marker to an accepted delivery for each scope. Mix a
denial and a withdrawal, change the scope and remove the withdrawal
count. Repeat without a public claim to cover older records. Reject
contradictory rows before totalling deliveries, in the CLI and both
browser languages. Keep a second owner's withdrawal, a withdrawal
after expiry with no marker and a late stop after dispatch. An
admission withdrawal alone does not prove which check was pending.

Re-read all public outcome rows and the two recorded pairs. Allow five
seconds per import. No provider requests, room actions or invented
evidence in the public archive. Preserve all failures.

After the import controls, issue fresh test keys in both orders.
Use a scripted first result and a controlled clock. At the pending
retest compare its owner withdrawing one millisecond before the
deadline, withdrawing exactly at expiry, the writer withdrawing first,
and a denial. Expect the pending withdrawal marker only in the first
case. Retain both withdrawal receipts where applicable. Replaying
an earlier approval must never start the retest. Require one launch,
one missing check, no verified delivery and no model call per room.
Allow five seconds per room, excluding the synthetic time advance.

### Can a requester find a bad file without exposing it?

Start with an incomplete selection containing one invalid owner
outcome. Reverse its position. Repeat with an invalid packet,
malformed JSON and more than one failure. The reader should point
to the first failing file in browser order within five seconds.
If the files pass individually but mix incompatible formats, explain
the selection problem without accusing either file. Never show
filenames, payloads, row summaries, parser text or partial results.
Clear the warning on a new selection, clearance or a walkthrough.
Test a stale read and a language switch offline in English and
Chinese. No external traffic, room actions or inference.

At the 100-file limit, replace the last record with malformed JSON
and then include an earlier inconsistent record. Test the first
invalid position for both room and packet files. Confirm the
oversized selection stops before reading file contents. Follow with
a valid selection and verify the old warning disappears.

### Can a recipient locate a problem inside a saved set?

Use the same original and reviewed synthetic sets on both sides of
the change. Check a bad original row in either member order, a
changed total, a stale record digest, a review from a different
original, and an unexpected field. Preserve the first invalid file
position and use the original row order before grouping. Require
the reader to distinguish a failed check on a single set from two
individually consistent files that differ. Fail on any unverified
names, totals, identifiers, record contents, review controls or
downloads after rejection. Switch languages and reopen a clean
pair. Allow five seconds per selection at 320 and 1,280 pixels.
No network requests, actual human assessments or paid calls.

### Can a recipient trace a rejected row to a separate original?

At 0667eba a warning identifies an original position, but a new
selection may have a different order. Give the offline reader a
rejected set and then a separately saved original or the complete
room downloads. Use the fourth and tenth records from two membership
orders. Require the reader to check every new input and match the
ordered digest and length before showing a single room. Fail on
a match after omissions, reordering, mixed inputs, an invalid source
or a stale read. Switch languages, clear and reopen. Keep rejected
content, names of files, digests, downloads and review controls off
screen. Use 320 and 1,280 pixels with five seconds per selection.
No network calls, outside participants, model use or room actions.
The digest can establish consistency only.

### Can a recipient tell a simulated price from an estimate?

Before changing the source card, inspect the sixth row of the
scripted single Hermes control after rejecting a copy with a false
withdrawal at that position. Compare it with an estimated row and
a rules-only row. Require the original author, challenger, two check
references and recorded outcome to remain intact. Fail if a fixture
amount is unqualified or an estimate appears as a bill. Use both
offline languages with five seconds per selection and no inference.

### Can both archives reproduce the saved-set checks?

Compare the linked review at 8266a5e with the committed reader.
Run verify:archive sequentially on Node 22.19.0 and 26.15.0 on the
same Mac. Require matching archive bytes, all offline, command and
browser cases and all prior-host rollback cases. Keep the five-minute
deadline per phase. Record each failure even if a later run passes.
A development checkout finishing acceptance after 300 seconds is a
counterexample to assuming that the larger suite fits the same limit.
Keep rehearsal archives local.

### Can scripted owner pages share Chrome without sharing state?

The Node 22 export at 7038acd timed out in browser acceptance
with a requester tab interruption in the reversed checker receipt
exercise. Retain that run and the Node 26 control. Compare fresh
Chrome processes per scripted test with one process per owner test
file. Keep new contexts per role and test. Require a second visit to
the same loopback origin to have no prior cookies or local storage.
Reject surviving pages or contexts, including after cancelled setup.
Limit the isolation probe to 15 seconds and the receipt case to its
original 65 seconds. Do not reuse a browser for the actual offline
start checks, installed clients or private sessions. Preserve all
cases, concurrency and archive deadlines. Rehearse both clean
exports again and retain any further failures.

### Which signing scenario stopped in the archive?

At 3b80fd7 Node 22 reported only the entry point of one test for
sixteen outcomes. Use both Node reporters. Require the verifier to
identify a single known signing case and step in the matching file.
Keep unfamiliar, duplicated, extended or misplaced labels and all
failure text out of the message. A valid label from another file
must not cross over. Keep the existing five-second reporter,
90-second signing and five-minute archive limits. Repeat the
isolated test and both archive runs, including rollback on success.

### Does the retest reminder preserve the invitation?

At b3d8a18 run all fifteen lost-reply cases on Node 22. Retain
the original wait assertion. With missing claim history, require
the same reminder about the invitation and no inference about
who volunteered. A new invitation prompt would be a failure.
Include the two file orders and the saved and guided views.
Allow 30 seconds for each scripted lost reply. Use no model
calls. Rehearse both archives on the same corrected revision.

### Did the second browser finish after a failed write?

In the first three-worker run with UI context reuse, the Jules
interruption reached both check callbacks but the local acceptance
button did not appear within six seconds. Keep the six-second
action deadline and 30-second room budget. Capture the existing
browser milestones for each pending approval control, including
incomplete launches. In both owner orders, require an independent
launch and close for each check, no checks on withdrawal and one
local acceptance per restored room. Repeat both write failures
in isolation and keep every case in the full browser suite.
Use scripted signers without inference or customer records.

### Can the UI reuse Chrome between tests?

After the first notified run, the Chinese desk case reported a 30 s
cancellation and the cache test waited 15 s for run/43. Preserve
both deadlines. Use the established scripted browser helper for
desk and replay controls with fresh contexts. Keep the explicit
10 s startup case, independent public file replay, and both real
offline checks on fresh browsers. Compare the desk and replay
test names, ensure the two observed receipts came from separate
launches and keep the context isolation probe. Record the browser
milestones for each real launch without retaining content. Rerun
the original three-worker schedule with 127 cases. A missing
receipt, skipped case, cross-context leak or continued overrun
prevents a passing archive claim.

### Can a folder change shorten the wait for a signed reply?

At 9b47ae3 measure both ordinary device orders with periodic reads.
Compare the same rooms after allowing an optional folder notification
to wake a waiting reader. If waiting for the sender still delays
the next check, offer pending envelopes on a fresh room snapshot.
Retain both writer orders and measure the handoff separately
using a normal Chrome directory and the polling-only control.
Test the first invitation after one empty
read with periodic reads paused in a disposable profile. The notification
must prompt a fresh read within two seconds. The owner must still
decide whether to join. Check that unrelated entries, empty placeholders,
duplicate events, and events after unlink cannot submit a decision.
Repeat with no observer or a refused subscription and normal timers.
Require polling recovery in both cases. Keep observing only the selected
folder until disconnection. Never forward notification data to the room.

Keep all existing test deadlines. Each normal order must report
four decisions, two Chrome checks, no missing checks and one local
acceptance. Include stopped cases, changed manifests and contested
writes in the full browser run. Preserve the original 126 browser
checks and add a notification control. Require both clean archives
to pass 571 offline, 41 CLI, 127 browser and four rollback checks.
Reject a change that loses delivery or duplicates a launch. Compare
durations against periodic reads with both writer orders. No model
requests, real folders or claims about independent owners.

### Which browser files determine the release deadline?

Start from 9b47ae3 and the four failed archive attempts at
68f3699. Time all seven browser workers' files under the ordinary
three-worker schedule on Node 22.19.0. Record process start and exit
without retaining titles, page data or message bodies in the timing
record. Compare observed elapsed time and worker idle time with the
sum of individual file durations divided by three. Allow a profiling
run to finish for diagnosis. Acceptance still requires 300 seconds
including all offline and CLI tests. A shorter schedule must preserve
all test bodies, deadlines, both writer orders, context isolation
and separate browser launches for actual offline checks. Check for
a slower run or a moved failure. Require both clean archive runs
at one revision with 571 offline, 41 CLI, 126 browser and four
rollback passes each and matching exported bytes and reader pages.
Record every failure. No live inference or operator data.

### Which approval or progress update stopped?

The first minimum-runtime archive of 68f3699 identified a
withdrawal during second approval and a manual progress test
shared by both writer orders. Distinguish waiting for the
control from clicking it, and identify order and step for the
manual activity display. Both reporters must withhold ambiguous,
extended, unknown and misplaced labels. Require each reporter
to finish within five seconds. In a separate synthetic copy
interrupt each manual order and the active withdrawal after
visibility. The ordinary four rooms must still pass at the
original 30 and 65 second deadlines with both real Chrome
checks per room, two local acceptances and two withdrawals.
No changes to the 8 second approval budget. After the second
Node 22 rehearsal, distinguish signing the retest, submitting it
and waiting for local acceptance in both occupied-file controls.
Require the competing file to survive and exactly two launches per
room within the original 30 seconds. No live inference.

### Do clean archives reproduce the cost comparison?

Compare with the 4db8059 matrix. Rehearse the committed pricing
and replay changes on Node 22.19.0 and 26.15.0 in sequence. Keep
three browser workers and the 300 s stage deadline. Require
571 offline, 41 CLI and 126 browser passes, four prior-host
rollback checks, identical source archives and byte-identical
copies of all eleven regenerated reader pages. Count cancellations
and retain the last recognized checkpoint when available. Missing
prices, changed usage and stopped work must remain distinct on
both runtimes. No live inference or release publication.

### Where did the public replay stop?

The 320-pixel replay timed out during acceptance for 0137f9b.
Reproduce a timeout in both Node test reporters and check what
the archive verifier can retain. Only a single recognized width
and last completed step for the exported replay test are allowed.
Reject arbitrary text, extended labels, wrong tests and ambiguous
signals. Delay the recording or challenge in an isolated copy of
the real browser test. Run both ordinary widths without delays.
Keep the real replay at 30 seconds and diagnostics under five
seconds per reporter. Do not record pages, input values or errors.
No paid model requests or owner sessions.

### Can both clean archives recover delayed reviews?

Compare the previous matrix at 17221dd with the revision that
adds translated verdicts and missing-claim handling. From one
committed source run sequential offline rehearsals on Node
22.19.0 and 26.15.0 on this Mac. Retain every failed attempt.
Require identical archives, eleven matching reader pages, 570
offline, 41 CLI and 126 browser passes plus four prior-host
rollback passes on each runtime. Keep the 300 s limit per
stage and the earlier three browser workers. Stop on a missed
review, lost dispute or repeated launch. No live model calls
or external publishing.

### Can a language change swallow a receipt result?

At 070eebb start manual verification and request another language
in the same browser task, before the asynchronous result can
arrive. In the four scripted delayed-receipt rooms, use the wrong
owner's receipt first for writers and the usual invalid controls
for checkers. Race the matching receipt for both. Require translated
feedback, a cleared input after rejection, a focused accepted
draft on success, exactly two explicit reviews and no repeat
launch. Keep the original three-second recovery and 65-second room
limits. Use both orders, without intercepting verification or
sending data outside the scripted browser profiles.

### Does changing language close an unfinished receipt?

Use the four delayed final receipts at ba7c84e. Once the requester
can accept, open the delayed owner's receipt panel and type a
synthetic placeholder. Accept locally, confirm on the other device
and switch languages on the waiting device. Fail on a collapsed
panel, lost text, premature approval, a copied field on another
device or any extra review. Keep the controls for a wrong owner,
a truncated receipt, a check request and late delivery after a
dispute. Require one local delivery, two launches, one confirmation
and one dispute per room within 65 s. Use scripted choices on
isolated browser profiles with both enrollment orders and both
writer and checker waiting. No external services.

### Which device is waiting after the second check?

The first minimum-runtime archive at 073b05f could not distinguish
the wait for requester acceptance from opening either signer's receipt
controls. Keep both orders of the same scripted case, the two real
browser launches and the 65-second test limit per room. Test TAP and
spec reporters with a single known label, an unknown member, a forged
suffix and two conflicting labels. Fail if a checkpoint is missing or
reveals arbitrary text. Preserve the original failure as unexplained.

### Can a requester open the collaboration without a URL fragment?

At 7774572 opening the reader directly starts a timed assessment.
Use the exported kit with no server and no network. Require a
separate direct page in English at 1,280 pixels and Chinese at 320.
Within five seconds of opening, show the two-client volunteering
recording, original writer, challenger, two checks and local outcome.
Switch to the open scripted example and the separate writing
exchange. Keep their evidence distinct across a language change.
Fail on hidden role changes, invented checks, unexpected downloads,
external requests, room actions or entry into timed assessment.
Opening the original reader must still start the unaided exercise.

### Do both exports include the direct collaboration pages?

Repeat the sequential 073b05f archive checks on the revision
containing the two new files. Keep the five-minute limits, clean
homes, offline dependencies and previous host rollback. Require all
acceptance tests, including the two new direct opens. Compare each
successful export with Git. Record failures and all retries.

### Do all browser checks fit the existing time budget?

At f699b47 Node 22 exceeded 300 seconds during browser acceptance.
The previous working tree finished in 282,253 ms on Node 26. In that
run the desk and stopped-device tests took about 224 seconds together.
Separate the five requester review and replay cases from the remaining
desk tests to let another worker start the stopped rooms sooner.
Compare all test bodies with the previous revision, keep three browser
workers and retain all per-case deadlines. Require all 126 browser
cases, the offline and CLI suites and rollback checks in both clean
exports. Keep the original five-minute limit per phase. Record each
failure and do not infer a unique cause from a change in wall time.

### Which pending approval failed during the archive run?

At 17221dd eight pending-write cases shared one test location.
Keep the 30-second room and 35-second test limits. Run all four
actions with each signer, then test a controlled interruption for
each signer before recovery completes. Both TAP and spec must
report one fixed member, action and stage with the matching file.
Reject unknown, conflicting or extended labels and suppress private
details. Preserve the previous failure as unresolved. Require two
actual checks per recovered room and zero after withdrawal. Use
synthetic rooms with no model calls or private client state.

### Does an undisclosed device count look like zero requests?

Use the ten-row control with one USD 0.004 simulated gateway
estimate plus an unpriced device row in the stopped group.
The device withholds its request count. Require its original
position, unknown total and an explicit undisclosed count
alongside the separate estimate. Reject any zero-call claim,
invented match rate or active review control. Check both
languages offline under the four-second interaction limit.

### How much did a stopped attempt add to the cost of delivery?

At e498ec8 change a withdrawn check in row three of a synthetic
reviewed set. Interleave unrelated rules rows. The check costs
USD 0.002 before correction, USD 0.006 after, or an unknown
amount with three of four matches. Keep a later USD 0.004 delivery
in that configuration. Repeat with two deliveries at USD 0.004
each, then without any delivery in the changed configuration.
The stopped attempt adds cost but no delivery. Reject a pooled
denominator, missing prices treated as zero, or advice that
attributes other changed rows to the first difference. Reverse
file selection, switch language, and allow four seconds per
comparison offline at 320 and 1,280 pixels. No paid requests.

### Can a requester find the second change?

At 3e0831e the offline comparison stops at row three and warns
about other differences without locating row ten. Use the same
synthetic withdrawal and disputed delivery, change both estimates,
then vary feedback instead of one price. Keep each file intact
and try both file orders. At 320 and 1,280 px, allow four seconds
per pair. Require navigation in saved order, the same position
after switching languages and both prices attributed to the
correct file. Reject a pooled amount, an estimate per delivery
for a single changed row when several differ, a price comparison
for changed work or a stale choice after opening a new pair.
Check a shorter set, a reordered set and a matching pair. No
network, paid requests, independent operators or reader claims.

### Does a corrected price inherit the previous review?

At 0137f9b use a synthetic reviewed packet with a disputed delivery
in row ten. Compare its four matched requests and USD 0.004 estimate
with three matches and no estimate, then four matches at USD 0.006.
An incomplete price cannot qualify for the original review. Keep
both alternatives separate, reject a copied review on a changed
basis, and require the complete correction to start with an empty
checklist. Show original and reviewed usage for the differing row
in either file order at 320 and 1,280 pixels in both languages.
Do not describe changed feedback or a different row as a price-only
change. Allow four seconds per comparison. No network or paid calls.

### Which rows prevent a price comparison?

At 6f0c116 import a packet with no original files. Interleave
unpriced delivered and stopped attempts with priced rows. Give
the delivery an unresolved dispute and match only three of four
synthetic requests. Reverse the order. At 320 and 1,280 pixels
in Chinese and English require the missing total and original
row positions directly in the review. Inspect each attempt,
switch language, then replace the packet. Fail on a guessed
charge, lost dispute, repeated issue, stale row, editable review,
network transfer or automatic download. Allow four seconds per
interaction. These are simulated price records.

### Can two saves double the apparent cost of one check?

Use the [two claim saves](../../web/claim-boundary.json) at
4db8059. As a positive-price control replace the device pricing
with scripted fixture pricing of USD 0.01 per file for the same
five decisions. Compare each order, the final file alone and a
pair with one price withheld. In a fresh browser with no network,
require totals to identify the file basis, preserve the duplicate
warning and the simulated price source, and show no cost per
delivery. The two-file totals must count both copies of the one
launch. Withholding one price must leave total cost unknown.
Allow five seconds per selection. Do not infer distinct rooms
from different timestamps or turn fixture amounts into charges.

### Can one file supply a volunteer for another?

Compare two scripted saves from the same room at 070eebb.
Remove claim history only from the earlier pending file.
Keep Mira's recorded volunteer credit in the stopped copy.
Inspect both file orders and languages with the comparison open.
At 320 and 1,280 pixels allow five seconds per transition.
Fail on a lost result, transferred credit, stale delivery advice
or a claim that nobody volunteered. Each save must retain the
first check and no retest. Do not count two deliveries or
estimate owner costs from these synthetic files.

### Can an older file identify who volunteered?

At 0b52d63 compare a saved invitation with no claim history and
an explicit empty claim. Use the recorded unanswered first test
and an idle retest derived from the scripted pending snapshot.
Remove the claim from pending, stopped and expired examples.
Reverse enrollment, remove contributor credits, then keep only
the public claim. In English and Chinese at 1,280 and 320 pixels,
reject inferred names, an absent claim described as no volunteer,
a hidden invitation or an instruction to resend an expired code.
Preserve observed results and a known pause. Allow five seconds
per file and no transfers or model calls. Count these reader
tests separately from the original deliveries.

### Can a requester tell whether to ask the owner again?

Open the guided recording, then replace it with a pending
[claim](../../web/claim-boundary.json) saved in the same room
before and after withdrawal. Compare an [expired reply](../../web/expiry-boundary.json)
and a scripted launch with a missing receipt. Test both
languages at 320 and 1,280 pixels. Before changing the reader,
check whether the pending file warns that a local signature
may already exist and directs the requester to verify delivery
before another request. Do not carry over example permissions,
a later launch or a second receipt. Fail on stale advice after
withdrawal, expiry, dispatch or a rejected file. Require no
outbound requests or downloads and at most five seconds per
transition. Use only existing synthetic records.

### Who volunteered, who allowed a check and did the host start it?

Compare the guided invitation, pause and stopped-room views at
bff9d2d with a per-check explanation. Use the two recorded ZCode
clients and the separate scripted rooms. Require first use and
the retest to distinguish the agent, one-time owner permission
and host result. Only a dispatch establishes that permission was
used in these curated exercises. Do not infer a private refusal
from silence. Show no future claim while paused and no run/43
without an observation. Include changed roles, a claim before and
after a stop, and dispatch with no result. At 320 and 1,280 pixels
switch languages and open the separate writing experiment. Fail
on overflow, stale evidence, network requests, downloads or extra
hints in the timed reader. Allow five seconds per transition.

### Can a first-time reader judge a single retest?

The guided comparison names the alternatives. Before changing the
observer, count the single-case links and the cases that cover the
retest boundary. Keep the first three exercises and the standard nine.
Test one open claim, both stopped claims, no volunteer and the lost
result separately. Use a 30-second window with a different first-time
reader per example. Reject cross-case hints, combined exports, private
notes or credit for a missing launch. Test anonymous offline collection
at 1280 and 320 px with synthetic marks, including a mistaken inference.
An automated mark cannot establish comprehension.

### Does the first screen identify the reviewer and the evidence?

At 320 × 680 and 390 × 844 in both languages, plus 1280 × 844
in English, open each of the five scripted retest examples offline.
Require the full retest state, the person challenging the draft,
the author, the empty-cache failure and run/42 in the initial
viewport. Reverse the roles and check that an unresolved retest
still has no run/43. Keep the full timeline below. Measure layout
without scrolling separately from the reader's 30-second task.

### Which readings count when the timer expires?

Use the same stopped claim in a fresh offline reader at 320 px in
English and Chinese. First compare 30,000 and 30,001 ms with a
controlled clock, then interrupt a reading at 15 seconds, mark a hint,
combine both conditions and include a silent answer. The first reading
requires no hint, no interruption and at most 30,000 measured ms. A
timer event alone is insufficient to classify it. Require the local
session and observer to explain exclusions without opening operator
details. Repeated downloads must count once and overlapping reasons
must not inflate counts. Preserve all marks. The scoring screen must
stay hidden until the reader has spoken. No human scores, room actions
or billable calls are part of this exercise.

### Can an owner verify a reviewed copy offline?

Use temporary schema controls for ten synthetic outcomes with two
disputed receipts. Prepare one original and one reviewed copy. Test
the pair together with both selection orders in offline Chrome at
1280 and 320 px. Compare the existing CLI's original-first result
with the browser. Require a decision within four seconds of opening.
Vary the original timestamp by one millisecond and reverse the trial
order. Recompute valid summaries. Similar observations cannot establish
that the review belongs to this original. Preserve disputed rows and
avoid crediting a second delivery, reviewer or identity verification.
Reject invalid reviews. Clear stale comparisons and keep filenames,
operator identities and record contents off the network.
