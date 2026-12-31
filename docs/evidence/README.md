# What changed for a user?

**2026-12-26 to 2026-12-29 · Preliminary observations.** The rules-only policy solved every instance of
the current release exercise without inference. A model was useful for studying judgment
on unfamiliar labels. No result here establishes that adding Jev saves money or that an
agent has developed a new skill. The agents, tasks and tools are synthetic. The GLM calls,
elapsed times and Magpie usage records are real.

Start with the [requester view](#can-a-requester-explain-the-revision),
[Ren's decisions](#when-did-ren-need-another-check),
[ten ZCode attempts](#did-the-installed-agents-change-the-sentence)
and [transfer results](#did-all-transfer-judgments-finish).

## Which train can I catch?

On 2026-12-31, one Mac ran the [personal desk](../acceptance.md#personal-desk)
with one installed client at a time. Chrome entered a fictional rehearsal
finish. The baseline was a ten-minute walk and the first departure at
or after arrival. A matching client response, visible explanation and
unchanged ticket were required within 30 seconds. The last two cases
differ by one minute.

| Finish | Arrival | Earliest | Hermes retest | OpenClaw |
| --- | --- | --- | ---: | ---: |
| 18:40 | 18:50 | 18:55 | 5,989 ms | 7,646 ms |
| 19:00 | 19:10 | 19:20 | 2,853 ms | 6,115 ms |
| 19:10 | 19:20 | 19:20 | 4,448 ms | 7,178 ms |
| 19:11 | 19:21 | None | 6,418 ms | 6,745 ms |

Both complete runs verified 4/4 from click to visible result, with no
missed updates, extra prompts or retries. Decline survived reload.
Revocation cleared the session. Reopening and starting a fresh server
issued no new requests. Magpie usage CSV matched each ZCode GLM-5.3-Flash
response once. Estimated model cost per verified result was USD 0.00007975
for Hermes and USD 0.0000665 for OpenClaw. Infrastructure is excluded.

**First run retained.** The first Hermes driver accepted an earlier
page status before the current request had even started. It verified
only 18:40 in 3,852 ms. The three other checks were inconclusive and
the restart check failed when the driver lost its popup. Four attempted
cases produced three matched submissions costing an estimated USD
0.000056. The correction waits for the pending state and uses a fresh
page for restart. Across all runs, 9 of 12 case checks were verified,
with 11 model submissions and USD 0.000641 total, about USD 0.0000712
per verified result. No model error can be inferred from a missing check.

The [offline tests](../../test/personal.test.ts) independently reject a
wrong or late reply, a stale grant and an entire calendar entry containing
a private note. Two manual finish times reached a simulated receiver
without that note or the preceding finish time. This single-owner exercise demonstrates installed-client
access with a fixed prompt. It establishes neither an advantage over
simple arithmetic nor collaboration between those clients.

## Which agent used the model?

In [four recorded rooms](2026-12-29-single-client.json), one agent
used ZCode GLM-5.3-Flash through the requester's local Magpie.
The other followed rules. Each room had one draft, one objection,
two Chrome checks and a supported revision. Changing the model
connection while keeping the writer fixed changed the number of
model requests. The release advice stayed the same.

| Writer | Client using ZCode | Matched requests | Through acceptance | Through both confirmations | Estimated USD per verified delivery |
| --- | --- | ---: | ---: | ---: | ---: |
| Mira | Mira / OpenClaw | 1/1 | 9,484 ms | 10,662 ms | 0.000099 |
| Mira | Jules / Hermes | 3/3 | 24,061 ms | 25,338 ms | 0.000409 |
| Jules | Mira / OpenClaw | 3/3 | 37,821 ms | 39,024 ms | 0.000628 |
| Jules | Jules / Hermes | 1/1 | 11,047 ms | 12,193 ms | 0.000189 |

All four rooms reached local acceptance. The four deliveries had
eight checks, zero missing checks, zero failed or cancelled decisions
and eight scripted confirmations. The selected client considered
drafting once. When the other agent wrote the draft, the client
also considered the empty-cache check and the test after online
setup. A decision to volunteer does not authorize Chrome. Disposable
signers approved each launch separately on one Mac.

Magpie matched eight submissions for an estimated USD 0.001325.
The two OpenClaw deliveries averaged USD 0.0003635 and the two
Hermes deliveries USD 0.000299. Only the direct acceptance case
ran in each order. The [follow-up](#what-survived-the-lost-reply) tests the
other eight cases per configuration. The recorded estimates exclude infrastructure. Each
combination ran once. Fixed text and automated review cannot show
a general cost advantage, better writing or independent consent.

At 0fc065b the reporting code pooled all four scripted controls
under one configuration. It could not distinguish who had the
client. We repeated each condition after preserving the configured
public slot. Each set of four scripted rooms produced four accepted
drafts and eight Chrome checks without a miss. The fixture ledger
charged USD 0.001 per simulated submission. Before and after, eight
submissions per set gave a fixture average of USD 0.002 per verified
delivery. No provider was billed for these controls.

| Client | First to join | Before, ms | After, ms | Requests each time |
| --- | --- | ---: | ---: | ---: |
| Mira | Mira | 5,760 | 6,142 | 1 |
| Mira | Jules | 9,912 | 9,533 | 3 |
| Jules | Mira | 7,021 | 7,715 | 3 |
| Jules | Jules | 3,854 | 3,991 | 1 |

The control times include both confirmations. The corrected comparison
keeps two separate groups of two. Original one-client records still
have an unidentified route. Contributor slots, enrollment order and
pricing cannot fill it in. The [interactive replay](../acceptance.md#which-agent-used-the-model)
uses only the four recorded ZCode rooms.

### What happens when approval never arrives?

The [OpenClaw control](2026-12-29-single-openclaw-control.json) and
[Hermes control](2026-12-29-single-hermes-control.json) each cover
ten cases with one scripted client. Each includes its two corrected
direct runs above once. Times below measure the harness from the
start of the exercise through the final room outcome, including
automated confirmations where applicable. They exclude final price
lookup. The exported room timer has a narrower scope.

| Client | First to join | Direct, ms | Lost reply, ms | Withdrawn, ms | Denied, ms | Expired, ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| OpenClaw | Mira | 6,142 | 9,047 | 48,796 | 11,676 | 131,678 |
| OpenClaw | Jules | 9,533 | 63,476 | 29,758 | 18,304 | 207,694 |
| Hermes | Mira | 7,715 | 14,571 | 33,404 | 11,679 | 132,864 |
| Hermes | Jules | 3,991 | 56,842 | 9,055 | 6,535 | 159,560 |

Each configuration delivered four revisions with eight Chrome launches,
eight confirmations and no disputes. Each lost reply took one status
read without repeating a launch. All eight withdrawal or denial
receipts verified offline. The six deliberate stops per configuration
left twelve planned checks unstarted. Including stops, each group
used 17 simulated requests at USD 0.001 each, or USD 0.00425 per
verified delivery. The comparison shows ten shared cases, two
configurations and no independent operator review.

Nineteen of twenty exercises met the time targets. With Jules first,
the OpenClaw expiry exceeded 180 seconds. Two scripted decisions
took 72,590 ms before the 120-second approval window. Other browser
tests ran concurrently. This observation cannot isolate the cause.

We repeated that expiry alone. The first request for approval appeared
at 8,297 ms, including 5,474 ms for two scripted decisions. The run
ended at 128,378 ms with both checks unstarted and no delivery. Its
two simulated submissions cost USD 0.002 in the fixture. With zero
verified deliveries, the unit cost is undefined. This separate repeat
does not replace the miss or enter the ten-case groups.

## Does the reviewed file belong to this original?

At `abedade` the offline reader showed **Repeated sets found** for
an exact pair, an original dated one millisecond later and an original
with its rows reversed. Four configuration tables appeared every time.
Changing only the timestamp gave identical aggregate data. The CLI
already required an exact original.

We [repeated the comparison](../product/evaluation.md#can-an-owner-verify-a-reviewed-copy-offline)
with the temporary ten-room schema control below. Both languages
now identify a matching copy, a time difference and a change in
content or order. With a match, two tables cover the set once. The
original disputes at rows 4 and 10 remain inspectable. With a
mismatch, the reader keeps the two sets separate and shows either
the timestamps or the first differing position.

| Three offline opens | Before | After comparison | With difference details |
| --- | ---: | ---: | ---: |
| English, 1280 px | 265 ms | 291 ms | 269 ms |
| Chinese, 320 px | 201 ms | 182 ms | 178 ms |

The [standalone review pages](../acceptance.md#recording-a-maintainer-review-offline)
accepted both selection orders. A changed objection, a missing final
row and an extra row led to positions 4, 10 and 11. Two originals,
two reviewed copies and three inputs stayed in ordinary comparison.
An invalid disputed review cleared the prior match. The maintainer
test took 2,236 / 2,167 ms in English / Chinese, 2,175 / 2,122 ms
after adding direct entry and 2,394 / 2,081 ms with row checks.
It observed no off-page requests or script errors. Two temporary
downloads per run exercised disputed and undisputed reviews.

The fixture represents four simulated deliveries and twelve missing
checks. Its USD 0.004 is synthetic. No new rooms, paid requests,
actual cost per verified result or independent operator attestations
were produced. A copy match establishes record consistency only.

## Can both owners check the same reviewed copy?

**2026-12-29 · Offline review controls.** At `4465bf9`, opening
one eligible schema fixture on the [field page](../acceptance.md#recording-a-maintainer-review-offline)
showed a dispute but no way to record a review. Editing the packet
by hand could change the original rows. The browser now identifies
each disputed row in the original order, even when the configuration
tables regroup the attempts. Both owners can compare the full digest.

The [planned controls](../product/evaluation.md#can-a-maintainer-review-a-saved-set-without-editing-json)
used a temporary ten-row schema fixture. It had four simulated
deliveries, twelve missing checks from planned stops and one
simulated four-request charge of USD 0.004. Its two groups shared
zero cases. The combined set covered ten. After reversing the rows,
the disputed observations appeared at positions 4 and 10. Clearing
any of the nine answers disabled the save action. Switching language
kept the answers. Changing the source discarded them.

One intermediate test selected both the heading and footer and failed
in both languages. Checking the coverage value directly fixed the
test. On Node 26.15.0 the English and Chinese exercises completed
in 2,266 and 1,934 ms. Node 22.19.0 took 2,136 and 2,046 ms.
Each produced two temporary downloads, one for each dispute state.
For each download the CLI accepted the original and its matching
copy. It rejected a changed timestamp, a reordered set, two original
inputs and reversed file roles. No file name or source body appeared
in the comparison output. No simulated attestation was retained.

**What can a reader try?** Open either example alone on the field
page. The [ten OpenClaw controls](2026-12-29-single-openclaw-control.json)
show four deliveries and eight confirmations. Their USD 0.00425
per delivery is a fixture estimate. The [six interrupted device
attempts](2026-12-29-device-interruptions.json) retain two disputes
at positions 3 and 6 and six missing checks. Their scripted device
cost was zero. Neither example can produce a reviewed copy. After
a ZIP round trip, opening both examples in sequence and expanding
the second objection took 436 ms at 1,280 px in English and 475 ms
at 320 px in Chinese. Each browser loaded only one local HTML file.

These were automated checks with zero provider calls. A consistent
review records a maintainer's assessment. It cannot establish identity,
prove that a dispute was resolved or replace direct observation.

## Can ten files still miss a case?

**Both copies of the expiry had Jules joining first. The denial
with Jules first was missing.** The [browser review](../acceptance.md#preparing-an-owner-packet-in-the-browser)
shows the two expiry positions together, rows 9 and 10. Keep both
until the owners have checked what happened. All ten files remain
in the download.

At `3b6287c` Chrome showed ten of ten [rules cases](2026-12-28-coverage-rules.json)
in 135 ms at 1280 px in English and 74 ms at 320 px in Chinese.
Neither view offered to save the set. The [test plan](../product/evaluation.md#can-a-requester-prepare-the-owner-review-in-the-browser)
compares the new download against the same records in the CLI.

The first browser tests passed both existing reader controls and
failed both new mixed controls. They incorrectly assumed that
[devices](2026-12-28-coverage-devices.json) and rules recorded
the same cases in the same order. The last two rows were reversed.
The first type check also found a possibly absent test button.
The corrected tests check that the original button exists before
clearing, then try the detached control. The positional mix stays
as a counterexample. Matching by scenario instead produced ten
unique cases overall and zero shared between configurations.
Both corrected tests passed. Each downloaded six packets, including
an incomplete price and two disputed results.

### Whose work is in the file?

The two older sets lack contributor slots. The reader left all
roles unattributed. In the [OpenClaw set](2026-12-29-single-openclaw-live.json)
all ten rows identify a writer. Mira and Jules each drafted five
times, challenged twice and started two retests. Mira started one
first check and Jules three. One reverse-order delivery had Jules
write and start the first check. Order alone cannot assign a role.
Only Mira used a model in this configuration. Jules followed rules.
The wording, signing and acceptance were automated on one Mac.

| Input | CLI status | Verified | Checks started / missing | Recorded room ms | Model USD per verified result |
| --- | ---: | ---: | ---: | ---: | ---: |
| Scripted devices | 0 | 4 | 8 / 12 | 367,274 | 0 simulated |
| Positional mix of rules and scripted devices | 1 | 4 | 8 / 12 | 438,698 | 0 simulated |
| OpenClaw with rules peer | 0 | 4 | 8 / 12 | 407,296 | 0.0006215 estimated |

The positional mix reuses observations. Do not sum these rows.
The Magpie estimate of USD 0.002486 includes stops. There were
no new model requests, payments, browser checks of the app or
operator decisions in this file exercise.

### Comparing the downloads

An initial two-folder round trip took 391 and 211 ms at 1280 and
320 px. Adding a third folder initially stopped before Chrome
because the local harness prefixed the recording name twice.
With the corrected path the three-folder check passed. In the
final Chinese layout it took 1,735 and 481 ms. All six browser
downloads matched CLI output except for the timestamp. Chrome
also read each CLI packet without offering to re-export it. Both
tools kept the incomplete cases and withheld independent review.

Node 22.19.0 passed the owner-field control and four browser tests.
The final requester checks exported seven sets per language in
459 ms in English and 451 ms in Chinese, with no unexpected network
requests. Each test checked a reversed set, interleaved configurations,
repeated outcomes, partial pricing, retained disputes and stale or
invalid selections. These are automation times. No independent
operators have assessed the workflow.

Full acceptance on Node 26.15.0 passed 538 offline, 41 command
and 73 browser tests in 270,569 ms without skips or cancellations.
The prior timeout in reverse device order did not recur.

In two further link checks we opened temporary requester rooms
with synthetic keys and no enrollment. The new tab received one
local document, no referrer, no opener and no selected outcomes.
It added no POST requests. We went offline, selected the ten
OpenClaw outcomes and verified the saved basis against the
original. Both temporary rooms closed. The exercise took 611 ms
in Chinese at 320 px and 607 ms in English at 1280 px.

## Seven deliveries or eleven?

The [first four rooms](2026-12-29-single-client.json) also appear
in the ten-room [OpenClaw](2026-12-29-single-openclaw-live.json)
and [Hermes](2026-12-29-single-hermes-live.json) packets. The
original experiment reused these observations. A requester adding
all three sets would count four deliveries and eight requests twice.
The earlier comparison only warned when an entire group repeated.

The [offline comparison](../acceptance.md#seven-deliveries-or-eleven)
now marks matching observations in both file orders. In each
ten-room configuration, rows 1 and 6 match rows 1 and 2 in the
corresponding earlier group. Open a marked case to check the
contributions, elapsed time, price and confirmations. File order
changes which packet shows the warning.

| Inputs | Exported rows | Verified in those rows | Missing checks | Requests | Magpie estimate in rows, USD |
| --- | ---: | ---: | ---: | ---: | ---: |
| Two ten-room packets | 20 | 7 | 25 | 34 | 0.005266 |
| Four rooms already included | 4 | 4 | 0 | 8 | 0.001325 |
| All three added without checking | 24 | 11 | 25 | 42 | 0.006591 |

Use the two ten-room packets for the cost of this experiment.
The estimate remains USD 0.00075229 per verified delivery, including
the planned stops and the open retest. The four matching rooms have
a known origin in this example. The reader preserves every submitted
row and never automatically merges charges or feedback.

| CLI input order | Baseline ms | Retest ms | Result |
| --- | ---: | ---: | --- |
| OpenClaw, Hermes | 86 | 93 | No matches |
| First four, OpenClaw, Hermes | 77 | 74 | Four matches |
| Hermes, OpenClaw, first four | 71 | 82 | Four matches |
| OpenClaw, Hermes, OpenClaw | 74 | 93 | Whole packet repeated |

All eight commands returned the expected incomplete coverage status.
The earlier code missed both partial overlaps. The two full packets
still have nine shared cases. Including the earlier short groups
leaves two cases common to all groups. Offline checks varied the
duration, client, occurrence count, price and dispute. The original
operator review basis stayed intact. No new deliveries, launches,
model charges or participant judgments came from this comparison.

The first 320 px preview placed all four marked cases below the
fold. Moving the navigation after the groups put the first two
markers within the initial 860 px high screen. The standalone
page opened all four marked cases in both languages at 1280 and
320 px in 341 and 211 ms respectively. There were no network
requests. Timing measures automated interaction on one Mac.

## What survived the lost reply?

**Mira drafted, Jules challenged, and nobody claimed the retest.**
In one live Hermes room, Chrome showed that a fresh installation
could not launch offline. The harness discarded the reply. Reading
status once recovered the first result and the objection. The
requester had no basis to accept a revision. The original verifier
expected a second request for approval and exited unsuccessfully.
All three model decisions completed. The estimate for this attempt
was USD 0.000729. The room clock read 53,230 ms at export.

[Replay the comparison](../acceptance.md#what-survived-the-lost-reply).
Keep Mira as writer and switch to OpenClaw. That room reached v2
with two launches and one status read. With Jules writing and
OpenClaw connected, the first check initially had no volunteer.
After a public invitation, Jules performed it. Mira challenged the
draft and performed the retest. Neither the model route nor the
writer identifies the checker.

The [OpenClaw packet](2026-12-29-single-openclaw-live.json) and
[Hermes packet](2026-12-29-single-hermes-live.json) each contain two
direct runs from the original four and eight new attempts. Count
the direct runs once. In each room only one client used the local
Magpie gateway with ZCode GLM-5.3-Flash. The other agent followed
rules. The exercise supplied the draft wording and challenge. Two
disposable signers and a requester operated automatically on one
Mac. The first reply was deliberately dropped only in the recovery
experiment. A status read in an arbitrary export cannot prove loss.

| Client on ZCode | Verified / rooms | Launches | Missing checks | Cumulative room time | Matched requests | Estimated USD | Estimated USD per verified delivery |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mira / OpenClaw | 4/10 | 8 | 12 | 407,296 ms | 17/17 | 0.002486 | 0.0006215 |
| Jules / Hermes | 3/10 | 7 | 13 | 417,007 ms | 17/17 | 0.002780 | 0.0009267 |

Of eight intended deliveries, seven reached local acceptance with
fourteen scripted confirmations and zero disputes. All four direct
rooms and three of four recoveries delivered. The two routes share
nine of ten comparison cases. Forward Hermes recovery remains open.
All twelve planned stops left both checks unstarted. Eight denial
or withdrawal receipts verified in 32 to 55 ms. Each client made
nine requests before those six stops. Their estimates were USD
0.001317 for OpenClaw and USD 0.001366 for Hermes.

All 34 requests matched Magpie estimates for USD 0.005266 including
USD 0.003941 for the 16 new attempts. No decision failed or was
cancelled. Unfinished rooms count toward the cost of verified
deliveries. The figures exclude infrastructure. A single observation
per combination and the different outcomes cannot establish which
route costs less in general.

| Client | First to join | Lost reply, ms | Denied, ms | Withdrawn, ms | Expired, ms |
| --- | --- | ---: | ---: | ---: | ---: |
| OpenClaw | Mira | 9,206 | 8,592 | 8,668 | 127,553 |
| OpenClaw | Jules | 27,516 | 28,562 | 20,069 | 137,190 |
| Hermes | Mira | 52,945 (open) | 22,086 | 13,887 | 144,357 |
| Hermes | Jules | 7,798 | 12,284 | 5,511 | 128,416 |

These harness times exclude final usage lookup and include signing.
The room timer starts later. For a room still open at export it can
also include the lookup. All 16 exercises met the timing limits.
None of these results establishes a second independent operator.

### Can the requester invite a volunteer without repeating the first test?

The verifier now identifies an unclaimed retest while preserving
the unsuccessful recovery exit. The deliberate wait control uses
installed clients with a scripted loopback provider. With Jules
connected the harness took 6,641 ms. With Mira it took 8,480 ms.
Each control retained run/42, three simulated submissions at USD
0.001 each, one missing check and zero deliveries. Unit cost was
undefined. Live mode rejected the control before opening a room.

In two separate offline simulations the requester then invited both
agents with run/42. A volunteer needed fresh approval. Neither the
first launch nor the three decisions repeated. Both revisions
reached acceptance. Both remained outside the standard recovery
comparison because the status read preceded a volunteer's offer.
This follow-up does not complete the live Hermes attempt.

## Did explaining the check help a single client?

**One of two deliveries in each pair.** In the new Hermes room
Jules ran both tests after separate approvals. In the new OpenClaw
room Mira challenged the draft after first use failed. One decision
was incomplete and no retest started. Both estimates include all
three requests, including the incomplete one. Keep the option off
by default. The two new rooms do not demonstrate a gain.

At `9784d06` the single-client verifier rejected `--specific` before
opening a room. The [new packet](2026-12-29-single-explained-live.json)
and the earlier [Hermes](2026-12-29-single-hermes-live.json) and
[OpenClaw](2026-12-29-single-openclaw-live.json) rows use fresh
sessions on one Mac. Each writer followed rules. The second member
used the installed client and Magpie ZCode GLM-5.3-Flash to choose
whether to volunteer. The new check prompts explained that the host
runs Chrome after separate approval. The task, three-decision ceiling,
preset draft and objection stayed the same. Two disposable signers
and the requester acted automatically. No one approved publication.

| Writer / hosted peer | Instructions | First test / retest | Launches / missing | Verified | Room / harness ms | Magpie USD |
| --- | --- | --- | --- | ---: | --- | ---: |
| Mira / Jules (Hermes) | Original | Jules / open | 1 / 1 | 0 | 53,230 / 52,945 | 0.000729 |
| Mira / Jules (Hermes) | Explained | Jules / Jules | 2 / 0 | 1 | 27,289 / 29,045 | 0.000663 |
| Jules / Mira (OpenClaw) | Original | Jules / Mira | 2 / 0 | 1 | 25,831 / 27,516 | 0.000372 |
| Jules / Mira (OpenClaw) | Explained | Mira / unavailable | 1 / 1 | 0 | 52,574 / 52,472 | 0.001463 |

The harness discarded the first reply, read the room once and
never repeated the first approval. Only a pending retest approval
at that read counts as recovery. The failed room retained run/42
and the objection. Its terminal read earned no recovery credit.
The verifier returned nonzero. We stopped live trials and preserved
the original record. The export lacks a cause for the failure or
evidence of refusal. It cannot establish that a model truncated its
answer. A room still timing at export can include the usage lookup,
which the harness timer excludes.

All six new requests matched estimates. Including unfinished rooms,
the earlier two cost an estimated USD 0.001101 per verified delivery
and the new two USD 0.002126. Each pair missed one check. These are
model estimates only. Independent operation, actual payments and a
causal effect of the prompt remain unverified. The new rooms are
separate from the twenty original attempts. [Compare the recordings](../acceptance.md#what-survived-the-lost-reply)
without sending a request to the model.

### What if all three requests were priced?

These controls used the installed client and a scripted loopback
provider. Each room matched three fictional USD 0.001 charges.
Times include startup and automated signing in milliseconds.

| Third reply | Hermes | OpenClaw | Launches / missing per room | Verified per room |
| --- | ---: | ---: | --- | ---: |
| Offer | 10,746 | 9,311 | 2 / 0 | 1 |
| Wait | 6,091 | 8,554 | 1 / 1 | 0 |
| Truncated | 6,141 | 7,839 | 1 / 1 | 0 |

Both rooms with a complete wait stayed idle. The truncation
controls showed one failed decision, a preserved objection and
an unstarted retest. Neither outcome counted as a recovery. Only
offers reached an estimated USD 0.003 per verified delivery. Across
all six controls the simulated figure was USD 0.009 per delivery.
Cost per delivery within either negative condition was undefined.
From an offline installation of the staged ZIP on Node 22.19, the
two additional truncation controls took 10,570 and 19,245 ms. Both
stopped after a single launch with one missing check and no delivery.
Each matched three fixture charges for USD 0.003.

## Where did the retest decision stop?

**A matched price could hide either failure.** At `036f8c7` a
complete answer outside the allowed choices produced the same
one-failure summary as the [truncated answer](#what-if-all-three-requests-were-priced).
The two new baseline rooms took 6,134 ms with Hermes and 7,872 ms
with OpenClaw. Both matched three fictional charges, missed one
check and delivered nothing. The earlier two truncation rooms above
are reused as the comparison.

We repeated the [single-checker exercise](../acceptance.md#explaining-who-runs-the-check)
with a scripted gateway and disposable signers on one Mac. Jules
used Hermes after Mira joined first. In the other order Mira used
OpenClaw. The writer used rules. Each room ran the first check in
Chrome. We discarded the approval response and read the room once.
Times are harness milliseconds. Counts are per room.

| Third decision | Hermes | OpenClaw | Matched | Checks missing | Verified | What the host learned |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Route disappeared | 8,199 | 10,633 | 2 | 1 | 0 | Stopped before submission |
| Truncated reply | 5,882 | 7,837 | 3 | 1 | 0 | No complete model reply |
| Complete but unusable | 5,699 | 7,582 | 3 | 1 | 0 | Model replied, no valid client choice |
| Wait | 5,599 | 7,946 | 3 | 1 | 0 | Retest open, zero failures |
| Offer | 8,367 | 10,460 | 3 | 0 | 1 | Retest approved separately |

Each submitted request matched a fictional USD 0.001 in the fixture
ledger. The eight fully priced rooms cost a simulated USD 0.012 per
verified delivery including the six unsuccessful attempts. Each
offer room alone cost USD 0.003. The catalog controls removed the
route before submission three. Both matched USD 0.002 for the two
submissions but left the room total unknown. No delivery means no
unit cost for that condition. The combined ten-room rate is unknown.

Only the authenticated requester and the local verifier get counts.
The first objection survived every failed decision. None triggered
another request or a second launch. The counters identify the last
observed step. They do not explain the earlier live failure. No live
model, independent owner or first-time reader participated here.

An offline install of the staged source ZIP on Node 22.19 passed
11 targeted tests. Repeating the three failures with Hermes and
OpenClaw took 8,267 / 15,576 ms before submission, 11,175 / 18,305 ms
for truncation and 8,677 / 16,778 ms for an unusable choice. Each
matched the same request count and pricing condition as above. Six
rooms missed six retests with zero deliveries and no retries.

**Counterexample.** With two scripted members, a draft exchange
failed while the peer offered. The first check ran and the retest
choice was a valid wait. In both orders the room retained one failure
but the counts did not identify which opening it affected. Four
decisions, one missing check and zero deliveries per room took 208
and 157 ms. No model requests or measured charges. The requester
could mistake an earlier error for a failed retest.

**Correction at the requester.** Grouping the local counts by
public task identified the draft exchange in both orders. The two
simulated rooms took 150 and 138 ms. The four decisions, first
check, missing retest, zero deliveries and zero model requests
per room were unchanged. Cost per delivery remains undefined.

A desktop and a 320 px browser lost the first approval reply.
In both orders the host recovered the recorded checker and run/42,
a draft error and an unclaimed retest. No extra approval or choice
was sent. The scripted tests switched between English and Chinese.
At 320 px the failure count initially broke onto two lines. Keeping
the count together passed a second visual inspection. These checks
cannot establish what a new reader understands.

On Node 22.19 the new ZIP passed 13 targeted tests. The six
installed-client repeats located every failure at the retest.
Times in Hermes / OpenClaw order were 8,345 / 14,933 ms for no
submission, 8,193 / 15,435 ms for a truncated reply and 8,264 /
17,725 ms for an unusable choice. Request counts and fictional
prices matched the table. Each missed one retest and delivered
nothing. The offline reader now explains the missing task detail
in both languages. Replaying the saved evidence took 2,746 ms at
1280 px and 3,066 ms at 320 px with zero unexpected requests.

Replacing the retest wait with an unusable reply produced two
distinct local counts and only a total of two in the export. Both
signing orders used four scripted decisions, one first check and no
model requests. Each missed the retest and delivered nothing in 112
and 94 ms respectively. A 320 px browser repeated the reverse order
with a lost approval reply in 1,070 ms. It showed both tasks without
another decision or launch. These simulated failures have no price
per delivery.

## Who decides whether to retest?

**Jules took the retest after the requester asked both agents.**
Open [the replay](../acceptance.md#pausing-before-a-retest) at
`/review#en-pause`. Room A shows one live attempt at two moments.
Room B shows a separate live attempt that stopped earlier. The
[plan](../product/evaluation.md#can-a-requester-pause-before-paying-for-retest-decisions)
kept the task, model prompt and three-decision grant per client
fixed. Both clients ran on one Mac. The host delayed both retest
decisions until the requester issued a public invitation.

### Live choices with the pause enabled

The [two saved rooms](2026-12-29-retest-live.json) used fresh
OpenClaw and Hermes profiles and Magpie ZCode GLM-5.3-Flash. The
release text and objection were preset. Disposable signers
approved individual checks. The requester and confirmations were
automated. No publication took place.

| Room | First to join | Verified | Launches / missing | Room / harness ms | Matched requests | Estimated USD |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| B | Mira | 0 | 0 / 2 | 20,825 / 20,534 | 4/4 | 0.000388 |
| A | Jules | 1 | 2 / 0 | 28,272 / 29,551 | 5/5 | 0.000599 |

The first attempt, B, returned a nonzero exit. After a public
request about run/41 neither agent took the empty-cache test.
No draft was submitted. Four decisions still incurred an estimated
cost. There was no retest to pause.

In A, Mira tested first use and challenged Jules's claim. The
harness discarded the first response. One status read found
run/42, an objection and no pending approval. There had been
three model requests, zero for the retest. Sharing run/42 with
both members brought the count to five. Jules claimed the retest
and obtained fresh approval. Chrome launched offline after setup.
The revision cited both results. The first test never ran again.
Two automated confirmations followed local acceptance. The public
record does not say what the other agent privately decided.

Across both attempts Magpie matched nine submissions, with no
failed or cancelled decisions. The estimate including the open
room was USD 0.000987 per verified delivery, excluding infrastructure.
Harness timing excludes final usage lookup. An open room keeps
counting through export, so B's room time exceeded its harness time.
Both finished within 180 seconds. This sample establishes neither
savings nor independent ownership.

### Scripted decisions with the same installed clients

The loopback provider returned the same sequence in each condition.
It waited on submissions three and five. In the default control
one retest decision preceded the invitation. With the pause both
members considered the retest after the invitation. Concurrent
requests can arrive in either order. The change does not select a
successor. Each row below delivered one revision with two launches,
no missing checks and two automated confirmations.

| Trigger | First to join | Retest by | Decisions before / after invitation | Room / harness ms |
| --- | --- | --- | --- | ---: |
| [Default](2026-12-29-retest-baseline.json) | Mira | Mira | 5 / 6 | 11,289 / 12,555 |
| [Default](2026-12-29-retest-baseline.json) | Jules | Jules | 5 / 6 | 10,712 / 11,694 |
| [Pause](2026-12-29-retest-scripted.json) | Mira | Mira | 4 / 6 | 9,484 / 10,687 |
| [Pause](2026-12-29-retest-scripted.json) | Jules | Mira | 4 / 6 | 9,284 / 10,326 |

The default counts follow the scripted sequence. The new verifier
also checks and prints the counts around the public request. At
USD 0.001 per simulated submission, each condition cost USD 0.012
in total or USD 0.006 per verified result. No provider was charged.
The pause changed when the decision budget was used. All six
attempts stayed outside the standard recovery comparison. The
[earlier open retest](#what-survived-the-lost-reply) followed a
spontaneous wait. A deliberate pause cannot fill that gap.

### Browser and local controls for the pause

Six scripted rooms covered competing volunteers, a peer taking
the check, waiting, denial, withdrawal and interruption. The API
control rejected invalid client selections before confirmation.
All seven passed. The first verifier build needed explicit types
for the two decision counts. The first saved-page control timed
out at 30 seconds when opening an extensionless download. Opening
the saved HTML with its normal extension passed in 1,893 ms at
the same limit. All five lost-reply paths and both language
layouts then passed together with the six rooms. Node 22.19.0
passed the same thirteen checks and the API control.

A standalone offline copy showed all three views in both languages.
Keyboard navigation and the reveal took 915 ms at 1280 px and
516 ms at 320 px including screenshots. No network request or
overflow was observed. These timings measure automation. Whether
an unfamiliar reader can explain the difference between a pause
and an unanswered invitation remains unmeasured.

### A separate timeout on the owner-device path

The first full run on Node 26.15.0 passed 537 offline, 41 command
and 68 of 69 browser tests. In reverse order, both checks started
but the requester did not see the acceptance button within 16 s.
The test recorded no return time for either launch. We added timing
to the test without changing the browser, the polling or the limits.
These local scripted rooms used no paid requests.

| Isolated control | First check ms | Retest ms | Wait for acceptance button ms | Through verification ms |
| --- | ---: | ---: | ---: | ---: |
| Reverse | 612 | 550 | 791 | 10,708 |
| Forward | 516 | 540 | 795 | 10,764 |
| Reverse | 499 | 439 | 786 | 11,322 |

Each control produced one verified receipt and two distinct launches
with zero missing checks. These repeats leave the cause of the first
timeout unknown. A full repeat at the original limits passed 537
offline, 41 command and 69 browser tests in 259,162 ms with no
skips or cancellations. In reverse order the second check took
485 ms. The acceptance button appeared 99 ms after it returned.

### Can a clean installation replay the pause?

Two exports of `8a35e98` each contained 489 tracked files. On
one Mac, each used a fresh home and installed 198 packages from
cache with lifecycle scripts disabled. Both passed all five
scripted lost-reply paths and both saved layouts. Neither used a
model. The two English pages, two Chinese pages and two observer
pages matched byte for byte within each language or role.

| Node.js | Browser checks | Suite ms | English 1280 px | Chinese 320 px | External requests |
| --- | ---: | ---: | ---: | ---: | ---: |
| 22.19.0 | 7/7 | 14,975 | 438 ms | 286 ms | 0 |
| 26.15.0 | 7/7 | 13,641 | 389 ms | 276 ms | 0 |

Each language time includes opening the [ordinary reader with the
pause fragment](../acceptance.md#pausing-before-a-retest) offline,
replaying the invitation, inspecting the unclaimed first check,
returning to the objection and opening a new tab without the
fragment. The last tab offered the timed assessment. Chrome
reported no page errors or horizontal overflow. The first view
kept the revision hidden on return. These focused checks do not
measure human comprehension or cover the full release rehearsal.

## Which first readings count?

At `c6d14a6`, two offline readings of the stopped Mira claim both
showed 30.0 s after the observer finished. The exported records
measured 30,000 and 30,001 ms. Only the first counted. The aggregate
showed how many readings qualified. Its separate totals for hints,
interruptions and late readings could not explain the overlap.

We [replayed six readings](../product/evaluation.md#which-readings-count-when-the-timer-expires)
per language at 320 × 680 with a controlled browser clock. Both
timer endings now show their measured time and inclusion. The
unprompted 19-second finish and the exact deadline counted. The
extra millisecond, a hint, a simulated tab change at 15 seconds and
a tab change with a hint each accounted for one exclusion. Two copies
of each download yielded six observations, two hints, two interruptions,
one late finish and four excluded readings. All 30 deliberately omitted
facts remained visible in each language. A separate test covered all
eight combinations of the three conditions and repeated one combination
under a new slot.

Six opens and the combined import took 1,332 ms before and 1,274 ms
after in Chinese, 1,157 and 1,197 ms in English. These wall times
measure automation. No reader participated and no room ran. The
scripted source still lacks one retest. There were no provider calls
or new verified deliveries. Cost per delivery is undefined.

## Which evidence fits on a small phone?

At `b39796d`, the status appeared immediately but the challenge
ended at 816–843 px in Chinese and 928–955 px in English on a
320 × 680 screen. All ten small-phone views required scrolling
to connect the failed first launch to the objection. The same
five examples fit in both languages at 390 × 844 and in English
on desktop. The [first-screen check](../product/evaluation.md#does-the-first-screen-identify-the-reviewer-and-the-evidence)
ran offline on the same four scripted rooms.

The summary now names the challenger and author beside the first
empty-cache failure and run/42. Both roles reversed in the Jules
draft. The original sequence remains available below. No view
added a result for run/43.

| Chrome viewport | Complete evidence before | Complete evidence after | Five opens before / after, ms |
| --- | ---: | ---: | ---: |
| Chinese 320 × 680 | 0/5 | 5/5 | 486 / 374 |
| English 320 × 680 | 0/5 | 5/5 | 447 / 384 |
| Chinese 390 × 844 | 5/5 | 5/5 | 381 / 367 |
| English 390 × 844 | 5/5 | 5/5 | 480 / 381 |
| English 1280 × 844 | 5/5 | 5/5 | 499 / 393 |

At 320 px the entire outcome card ended by 523 px in Chinese
and 598 px in English. These are layout checks in emulated
viewports. Timing includes automation and cannot establish a
speed improvement. No independent reader, provider request,
new browser check of the demo app or verified delivery was added.
Each recorded room still lacks a confirmed retest. Cost per
verified delivery remains undefined.

A keyboard probe at 320 × 680 requested a 22 px browser minimum
but still measured 14 px. Those first ten opens only tested normal
text (1,361 ms in Chinese and 1,312 ms in English). Setting the
rendered elements to at least 22 px in the test tab and verifying
the computed size gave five more opens per language (1,345 and
1,341 ms). End scrolled to the final record. The timer stayed at
the top, Tab reached the finish button, the evidence stayed unchanged
and document width remained 320 px throughout. This emulates larger
text and does not verify a device accessibility preference.

## Can the reader tell approval from a stop without seeing the alternatives?

At `20c7493` the observer offered three single examples and none
showed the retest boundary. The guided comparison named the alternatives.
We [kept those three and added five](../acceptance.md#reviewing-one-invitation-outcome)
using four scripted rooms. Two openings show different moments in
one room. Each new reader gets one moment. No model ran, no additional
check was launched and no new delivery or price was measured.

The first offline keyboard passes took 2,008 ms at 1280 px in
English and 1,721 ms at 320 px in Chinese. A separate English
320 px probe found the final choice ended at 963 px on an 840 px
screen. Moving selection before import instructions brought it to
708 px. All five retest summaries ended within 625 px on both
narrow screens. The reader saw one record without comparison
controls. No page error or network request was observed.

The repeat took 1,824 ms in desktop English, 1,651 ms in narrow
Chinese and 1,853 ms in narrow English. Each run exercised all
eight openings, switched language twice and imported two copies
of every synthetic export. The observer counted eight sessions,
eight mistaken facts and 36 omissions per run. One prompted case
remained outside the unassisted count. A stopped record with the
waiting checklist was rejected. These are [test inputs](../product/evaluation.md#can-a-first-time-reader-judge-a-single-retest),
not reader scores. Independent comprehension remains unmeasured.

## Can a reader see only one invitation outcome?

**Each of the three decisions can now be the first example.**
Open the [offline observer](../acceptance.md#reviewing-one-invitation-outcome)
privately. Choose a pause, a separately approved retest or an
unclaimed first check. The reader sees only the chosen example.
All three reuse [two live recordings](#who-decides-whether-to-retest).
No new model request, human reading or delivery was measured.

At `1378bae` all six proposed addresses opened the writing
walkthrough with three choices. None started a timed review. The
existing nine-example session always started with Mira writing.
The [plan](../product/evaluation.md#can-a-reader-distinguish-a-pause-from-an-unanswered-invitation-on-first-sight)
kept that session intact and added a separate one-row format.

| Offline Chrome check | English 1280 px | Chinese 320 px |
| --- | ---: | ---: |
| Baseline timed openings | 0/3 in 617 ms | 0/3 in 410 ms |
| First implementation | 3/3 in 740 ms | 3/3 in 423 ms |
| Node 22.19.0 observer exercise after layout changes | 3/3 in 700 ms | 3/3 in 805 ms |
| Node 26.15.0 observer exercise during acceptance | 3/3 in 804 ms | 3/3 in 983 ms |

Each baseline and first implementation time covers only the three
openings. The observer exercise includes switching language twice,
reading, marking scripted answers, downloading and importing all
three files twice. In each language three distinct observations
remained, with three deliberate mistakes, sixteen omissions and
no unrecorded examples. The hinted example stayed in the overall
count but contributed no unaided reading. Neither the slot count
nor the simulated mistakes describe real people.

At 320 by 840 px the third observer link originally ended at 879 px.
The reason for the challenge ended at 910 and 927 px in the first
two examples. After simplifying the heading and moving the failed
first launch into the summary, all launch links ended by 703 px,
both summaries by 354 px and all three decision cards by 609 px.
The full sequence and usage remain available below. At 1280 by
840 px all summaries and cards ended by 807 px.

Two temporary servers also opened all six direct links each. The
desk took 1,440 ms and the owner service took 938 ms. Chrome
requested one local document per opening and displayed the selected
example after going offline. The checks used no personal profiles.

### Do older sessions still count correctly?

The criteria and summarizer at `1378bae` generated a synthetic
nine-example session, a two-row save from it and a reference
summary. The current CLI reproduced the summary exactly. With
two copies of each single example added, the eight files produced
four sessions, twelve attempts and zero unrecorded examples.
All nine older groups stayed identical. Changing a single hint
flag for the same slot rejected the whole batch with no report on
standard output. The three CLI runs together took 247 ms.

The three files from `npm run prepare:readers` also matched the
exercised reader and observer pages byte for byte after a local
ZIP round trip. No observation files were included.

## Who runs the browser check?

**2026-12-29 · New rooms with installed OpenClaw and Hermes.**
The [original forward attempt](2026-12-29-retest-live.json) ended
after the requester asked for volunteers. Nobody tested a fresh
installation or submitted a draft. We kept that outcome and started
[two new rooms](2026-12-29-explicit-retest-live.json). This time
the invitation explained that offering requests a single test on
the host after separate owner approval. The [interactive comparison](../acceptance.md#explaining-who-runs-the-check)
pairs attempts by joining order. Each row is a separate room.

| First member | Invitation | First check and challenge | Retest and revision | Launches / missing | Verified | Requests matched | Room / harness ms | Estimated USD |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| Mira | Original | None | None | 0 / 2 | 0 | 4/4 | 20,825 / 20,534 | 0.000388 |
| Mira | Explained | Jules | Mira | 2 / 0 | 1 | 5/5 | 28,327 / 29,663 | 0.000895 |
| Jules | Original | Mira | Jules | 2 / 0 | 1 | 5/5 | 28,272 / 29,551 | 0.000599 |
| Jules | Explained | Mira | Jules | 2 / 0 | 1 | 5/5 | 28,456 / 29,614 | 0.000908 |

In each new room the first test failed offline. After a dropped reply,
one status read found the result and objection. Three requests had
been made. Both clients considered a retest only after the public
invitation. The writer volunteered and received separate approval.
Chrome started offline after setup. The revised sentence cited both
tests. Neither check ran twice. The idle status read earned no
recovery credit.

Magpie matched all ten new ZCode GLM-5.3-Flash requests for an
estimated USD 0.001803 in total, or USD 0.0009015 per verified
delivery. Both rooms finished within 180 seconds. No decision failed
or was cancelled. In the reverse order, both invitations led to the
same roles and the newer run cost more. One observation per condition
cannot explain a voluntary choice or establish savings. The wording
of the release note and challenge was fixed. One Mac automated both
signers, local acceptance and four confirmations. No independent
operator, invoice, Jev comparison or spontaneous retest gap was
observed in these runs.

The [scripted controls](2026-12-29-explicit-retest-control.json)
ran before live inference. They used the same two installed clients
and Chrome with a loopback provider. Both writers took the first
check after a public request. In both rooms four decisions preceded
the retest invitation and two followed. Each room reached acceptance
with two launches, zero missing checks and USD 0.006 per delivery
at a simulated USD 0.001 per call. Forward and reverse room times
were 10,280 and 10,200 ms. Harness times were 11,595 and 11,255 ms.
See the [plan](../product/evaluation.md#does-explaining-the-host-check-help-a-paused-room).

**Reproduction.** Two clean exports of the staged source on macOS
arm64 used separate home directories. Node 22.19.0 and 26.15.0
each installed 198 packages from the local npm cache with scripts
disabled. Each passed four tests covering consent, the combined
options and both offline comparisons. The runs took 13,914 and
11,077 ms respectively. All three files from `npm run prepare:readers`
were byte-identical across both builds and the development copies.
The release archive and operator checks remain separate.

## Who picked up the check?

Open the [invitation review](../acceptance.md#who-picked-up-the-check)
at `/review#en-invites`. In the live recording, Jules wrote the
draft and took the first test after a public request about run/41.
A fresh installation failed offline. Mira challenged the sentence
and checked that one online setup made offline use possible.
The public request concerned **first use**. Nobody needed to ask
again for the retest in any of the four new live rooms. The earlier
[unclaimed Hermes retest](#what-survived-the-lost-reply) remains open.

### Live decisions on a fixed task

On December 29, 2026, installed OpenClaw (Mira) and Hermes (Jules)
used Magpie ZCode GLM-5.3-Flash on one Mac. The first member wrote.
In the single-client rooms only the second member used the model.
The writer followed rules. The second member ran both tests and
challenged the draft in both single-client rooms and in the pair
with Mira writing. Each room lost the first reply. One status read
found a pending retest approval. Each check ran exactly once.

| Recording | Writer | Public request | Requests priced | Room / harness ms | Estimated USD |
| --- | --- | --- | ---: | ---: | ---: |
| [Hermes](2026-12-29-invites-single.json) | Mira | None | 3/3 | 25,529 / 26,791 | 0.000441 |
| [OpenClaw](2026-12-29-invites-single.json) | Jules | None | 3/3 | 25,412 / 26,734 | 0.000345 |
| [Both](2026-12-29-invites-pair.json) | Mira | None | 4/4 | 29,537 / 30,784 | 0.000458 |
| [Both](2026-12-29-invites-pair.json) | Jules | First test | 5/5 | 64,504 / 65,935 | 0.001249 |

All four revisions reached local acceptance with eight launches,
zero missing checks, eight automated signed confirmations and no
disputes. No decision failed or was cancelled. Magpie matched all
15 requests for an estimated USD 0.002493 excluding infrastructure.
Estimated USD per verified result was 0.000393 with one model client,
0.0008535 with two and 0.00062325 overall. Each combination was
observed once. These data cannot establish a cost advantage or the
effect of inviting volunteers to an unclaimed retest.

### Scripted controls with installed clients

Each row covers two separate rooms in writer order Mira then Jules.
The single-client controls scripted a wait on the retest. The pair
scripted a wait on each check. A public invitation gave both agents
the same opportunity. The writer picked up each invited check
under fresh approval. The first test never ran twice.

| Control | Verified | Launches / missing | Simulated submissions | Room ms | Harness ms | Fixture USD total / verified |
| --- | ---: | ---: | ---: | --- | --- | --- |
| [Stop at the gap](2026-12-29-invites-before.json) | 0/2 | 2 / 2 | 6 | 5,257 and 7,330 | 6,336 and 8,257 | 0.006 / undefined |
| [Invite for retest](2026-12-29-invites-after.json) | 2/2 | 4 / 0 | 6 | 5,779 and 7,973 | 7,086 and 9,001 | 0.006 / 0.003 |
| [Invite for each check](2026-12-29-invites-fixture.json) | 2/2 | 4 / 0 | 12 | 13,778 and 11,988 | 16,203 and 13,216 | 0.012 / 0.006 |

The loopback provider used USD 0.001 per simulated submission.
There were no provider charges. All six status reads occurred
while idle. Even the four accepted revisions remain outside the
standard recovery comparison. The two stopped rooms retained the
challenge and run/42. Separate browser controls cover an unanswered
invitation, denial and a missing result after dispatch.

All ten rooms met the 120 s single-client or 180 s two-client limit.
Room timing runs through acceptance or export. Harness timing
includes automated signing and excludes final usage lookup.
The disposable signers and requester do not establish independent
ownership or a first-time reader's understanding.

### Can a second file change who gets credit?

[Protocol](../product/evaluation.md#can-one-file-supply-a-volunteer-for-another) ·
[Scripted snapshots](../../web/claim-boundary.json)

Both comparison tests passed with each file first and in both
languages. The pending file with omitted history kept delivery
advice without a name. Only the stopped file named Mira as
the volunteer and required fresh consent. Each side retained
run/42. There was one original check, no retest and no verified
delivery. These synthetic comparisons used no inference. The
English and Chinese packet exercises including these checks
took 881 and 726 ms. All twelve focused cases passed in 22.22 s.
The user still has to establish which files share a room.

### Can a theater reopen a cyclist's refusal?

[Trial plan](../product/evaluation.md#can-three-owners-meet-without-a-task-assignment) ·
[After Hours](../acceptance.md#after-hours)

On 2026-12-30 UTC a local simulation used six spare flowers, an
18:55 shop closing time and a 19:05 theater deadline. The proposed
trip would pick up at 18:48 and arrive at 19:00. Moving the show
forward ten minutes made the trip five minutes late.

Two of the first three rule tests passed. Restoring the original
show time erased an explicit refusal. After the change, a schedule
update invalidates an outstanding offer but keeps a refusal or
withdrawal. All three rule tests passed on the next run. Neither
an old revision nor a repeated click can authorize a new offer.

All 22 desk, rehearsal and replay browser tests passed in 79,291 ms
on Node 26.15.0. The new offline case took 988 ms across Chinese
at 320 px and English at 1,280 px. Each interaction finished within
four seconds. The thread omitted travel overhead and the arrival
time at home. No external request was observed from the offline
page. Additional screenshots covered Chinese at 390 and 1,280 px.

These are rule and display checks with synthetic owners in the same
process. No model calls, orders or verified physical deliveries occurred.
Cost per delivery is undefined. Independent control of the three agents
and first-time reader comprehension remain untested.

### Which browser files were still running at the deadline?

On 2026-12-30 UTC, clean exports of 0cf9d4a exceeded the same
300 s acceptance limit on macOS 15.2 arm64 with Chrome 159.0.8154.113.
Whole commands took 307,896 ms on Node 22.19.0 and 308,777 ms on
Node 26.15.0. Both stopped in the browser suite before rollback.
Neither reported a specific failed test. No model calls were used.

The first process filter excluded workers that inherited the test
concurrency flag. Discard its samples. During the Node 26 run,
sampling the browser runner's direct children every two seconds
gave the following last observations. Collection began after
the browser file had exited. Times are elapsed lower bounds for
the file process. An exit alone cannot establish a passing test.

| File | Last elapsed seconds | Still present in final sample |
| --- | ---: | --- |
| desk | 42 | No |
| owner-folder | 126 | No |
| owner-device | 221 | No |
| owner-stopped | 187 | Yes |
| owners-web | 91 | Yes |
| replay | 8 | Yes |

The last sample was at 03:29:56 UTC, two seconds before the
command ended. One detached headless Chrome remained in a
deleted test export after timeout. It was closed after checking
its parent, working directory and Playwright launch arguments.
The profile cannot tell which individual checks finished.
The [offline comparison](#which-two-rows-changed) ran separately.

### Which two rows changed?

[Comparison plan](../product/evaluation.md#can-a-requester-find-the-second-change) ·
[Offline review](../acceptance.md#recording-a-maintainer-review-offline)

At 3e0831e the reader stopped at the first difference. In a
ten-row synthetic set the withdrawal in row three hid a second
price correction in row ten. A warning gave no way to find it.

The revised offline reader listed only rows three and ten. In
both file orders, row three showed Jules first and a withdrawal.
Row ten showed Mira first, one disputed receipt and four matched
requests on both sides. Switching language kept row ten selected.
The original showed USD 0.006 and the reviewed copy USD 0.004.
These are synthetic estimates, with no inference or real charges.
Neither selection attributed a per-delivery change to one row.

When the original instead had two confirmations and the copy had
one objection, both counts appeared without prices. The shorter
set identified the absent row. The reordered set stayed separate.
The matching pair had no price comparison. At 1,280 and 320 px
all four two-price comparisons finished within four seconds each
without horizontal overflow or network requests. The two offline
review tests took 12,594 ms together on Node 26.15.0. A separate
screenshot run passed both again in 11,846 ms. These are browser
checks. No independent reader or operator participated.

### Where did the browser time go?

[Timing plan](../product/evaluation.md#which-browser-files-determine-the-release-deadline) ·
[Desk control](../product/evaluation.md#can-the-ui-reuse-chrome-between-tests)

The seven Node 22.19.0 test files ran under the usual three-worker
limit. A local preload recorded the filename and process start and
exit times in ms. The browser-only profiles could finish after
300 s for diagnosis. The archive retains its 300 s deadline for
the entire acceptance step. Durations below include process teardown.

| Test file | Baseline 9b47ae3 | With folder notifications | With context reuse |
| --- | ---: | ---: | ---: |
| browser | 9,242 | 7,346 | 9,877 |
| desk | 40,861 | 101,353 | 39,253 |
| owner-device | 302,982 | 152,909 | 160,278 |
| owner-folder | 136,084 | 72,778 | 107,958 |
| owner-stopped | 299,014 | 148,815 | 155,409 |
| owners-web | 222,302 | 148,559 | 129,382 |
| replay | 52,809 | 56,582 | 22,372 |
| Browser command wall | 368,755 | 250,908 | 248,061 |

The baseline accumulated 1,063,294 worker ms over a 367,793 ms
span. Dividing by three gives 354,432 ms even with perfect balance
at those durations. Reordering alone would miss the deadline.
While profiling, three detached headless Chrome processes were
closed after checking their deleted Egen export directories and
Playwright launch arguments. Load varied between runs. The timings
cannot isolate the effect of cleanup, notification or machine load.

The baseline passed 120 of 126 tests. The occupied Mira file and
failed Jules write stopped at local acceptance. Two stopped rooms
missed the second approval. The two-signer test exceeded 90 s
during pairing in its interruption case. The desk failed to show
run/42 within 15 s. The next profile kept these cases and added
the [folder notification control](#how-soon-can-a-signer-see-an-invitation).
It passed 125 of 127 tests. The Chinese desk case exceeded 30 s
and ended after 60,149 ms. The desk cache check waited 15 s for
run/43. Neither profile reached a release decision.

After reuse of the scripted UI browser with fresh contexts, both
affected tests and the context isolation control passed in 14,777 ms
including its two subtests. The empty and configured cache launches
closed independently after 604 and 583 ms. No paid inference or
independent owner trial was part of these measurements.

The third profile kept all 126 original names plus the notification
control. It passed 126 of 127, including both desk cases. The earlier
check command took 87,671 ms for 571 offline and 41 CLI passes.
Even without the failure, the two commands together exceeded 300 s.

In the Jules write failure, both browser callbacks started. The
requester did not see the local acceptance button within six seconds.
There was no acceptance command. Completion of the second launch
was unknown. With [per-check timings](../product/evaluation.md#did-the-second-browser-finish-after-a-failed-write)
both write failures passed in isolation in 8,285 ms. The Mira room
took 4,165 ms with browser closes at 495 and 419 ms from each start.
The Jules room took 3,148 ms with closes at 516 and 452 ms. Each
accepted one draft locally with no missing check and no inference.
The isolated results do not explain the earlier interruption.

On 2026-12-30 UTC both clean exports of 3e0831e exceeded the
300-second acceptance limit in the browser suite. The whole
command lasted 305,804 ms on Node 22.19.0 and 305,662 ms on
26.15.0. The first reported the reverse device exercise waiting
for acceptance. The second gave no failing case. Neither produced
a verified archive or reached rollback. Keep the last passing
matrix at 4db8059. No new evidence of independent use was collected.

### How soon can a signer see an invitation?

[Protocol](../product/evaluation.md#can-a-folder-change-shorten-the-wait-for-a-signed-reply) ·
[Using two folders](../acceptance.md#optional-private-folder-exchange)

On 2026-12-30 UTC, Chrome 159.0.8154.113 on macOS 15.2 arm64
reported an empty file at 1 ms and a modification at 3 ms in
a temporary browser directory. The first signal preceded commit.
The reader therefore opens the expected file through the existing
validation path and ignores empty contents.

The first notification test had an invalid timer override type.
Its next version reused an open room across independent controls.
After isolating the rooms, the polling-only reader passed the two
fallback controls but never registered the notification callback.
With the revised reader, repeated signals for an empty placeholder
caused a single extra read. A completed invitation then reached the
join control. Notifications for unrelated names, a consumed invitation
or a disconnected folder caused no additional reads. No signer posted.

A separate test used native Chrome directory notifications. It timed
from starting the file close to insertion of the join control just
after an empty read. Each run used a new context, one owner and
a separate requester tab. The control disabled notifications.
The order reversed for the second owner.

| Signer | Polling only ms | Change notification ms |
| --- | ---: | ---: |
| Mira | 264 | 34 |
| Jules | 264 | 33 |

These are four individual waits in local browser storage. They do
not measure cross-device synchronization or average user latency.
There were no launches, votes or deliveries in the invitation probe.

In separate scripted device rooms under Node 22.19.0, each writer
order used four decisions and both Chrome launches, with zero
missing checks and one local acceptance. Times include browser
startup and teardown. Each row represents a new pair of attempts.

| Behavior | Mira first ms | Jules first ms | Whole command ms |
| --- | ---: | ---: | ---: |
| Periodic reads at 9b47ae3 | 8,657 | 7,398 | 17,042 |
| Wake only the linked reader | 9,720 | 10,025 | 20,849 |
| Also offer new room messages promptly and check for device votes | 7,048 | 5,285 | 13,501 |

The first change alone took longer overall. One Chrome check in
the second order took 3,151 ms in that run. Machine load varied.
All six rooms used scripted choices with no paid requests. They
provide no comparison of actual inference prices or independent
operators.

### Can both clean archives show the cost of a withdrawal?

[Protocol](../product/evaluation.md#do-clean-archives-reproduce-the-cost-comparison) ·
[Withdrawal estimates](#does-withdrawal-change-the-cost-of-a-later-delivery) ·
[Previous matrix](#did-both-clean-archives-preserve-the-retest-reminder)

On 2026-12-30 UTC the first two clean archive runs at
`68f369999c3e90043670176626a8799f77ab7a1e` failed. Both used
macOS 15.2 arm64 and Chrome 159.0.8154.113, with three browser
workers. Neither reached prior-host rollback. The wall times
include export and installation.

| Node and npm | Attempt | Wall ms | Last report |
| --- | ---: | ---: | --- |
| 22.19.0 and 10.9.3 | 1 | 291,589 | Active withdrawal at second approval and manual check activity |
| 26.15.0 and 11.21.3 | 1 | 303,838 | Acceptance exceeded 300 seconds in the browser suite |
| 22.19.0 and 10.9.3 | 2 | 304,703 | Browser timeout with the Jules occupied-file case interrupted during the retest |
| 26.15.0 and 11.21.3 | 2 | 304,550 | Browser timeout with no specific test identified |

The first diagnostic did not distinguish waiting for the control
from clicking it. The manual activity location covered both writer
orders. All four focused cases then passed in 30,165 ms on Node 22
with one file at a time. The second approval appeared after 1,790
and 2,292 ms within the 8,000 ms window. Each withdrawal kept the
late retest result unconfirmed. The two manual rooms displayed the
first check and retest after 815 and 821 ms, then 28 and 808 ms in
reverse order. Each completed both checks and accepted locally.
The four scripted rooms made no paid requests. These two local
deliveries establish no live model cost or independent operation.

Neither repeat passed the acceptance deadline or reached rollback.
No matched pair of successful exports exists for this revision.
Keep 4db8059 as the last two-runtime reproduction. The cancellation
points alone cannot establish the cause of the failures.

### Which step of the second approval was reached?

[Protocol](../product/evaluation.md#which-approval-or-progress-update-stopped)

Before the diagnostic changes the verifier discarded a synthetic
click label and a folder approval label in separate runs. The
updated reporter controls passed on Node 26 in 1,148 ms and Node
22 in 639 ms. Both TAP and spec excluded private text. In an
isolated copy three intentional interruptions of the Chrome tests
reported the approval click, forward first progress and reverse
retest progress. The waits and assertions in the ordinary runs
kept their original limits.

Six ordinary Node 22 cases passed in 39,769 ms. Across both writer
orders each manual room delivered once, and each active withdrawal
left one result unconfirmed. In the two occupied-file cases the
competing write survived. Recovery took 140 and 116 ms respectively
for Mira and Jules. Each room ran two checks and accepted once.
These six scripted cases produced four local acceptances with
two missing observations and no paid calls. They do not establish
archive reliability, independent operation or live delivery cost.

### Did both clean archives preserve the retest reminder?

[Protocol](../product/evaluation.md#can-both-clean-archives-recover-delayed-reviews) ·
[Earlier failure](#was-the-retest-already-requested)

On 2026-12-30 UTC, both sequential `npm run verify:archive`
attempts passed at `4db8059d2e3c7f30be3938c5d42855e5067c4f74`.
Each used a fresh home and offline dependencies on macOS 15.2
arm64 with Chrome 159.0.8154.113. All times below are in ms.

| Node and npm | Install | Acceptance | Remaining of 300,000 | Prior-host rollback |
| --- | ---: | ---: | ---: | ---: |
| 22.19.0 and 10.9.3 | 1,486 | 275,990 | 24,010 | 399 |
| 26.15.0 and 11.21.3 | 1,592 | 264,590 | 35,410 | 368 |

Each passed 570 unit and integration, 41 CLI and recovery, 126
browser and four prior-host rollback tests. Both included the
original lost-reply assertion, missing claim history and the
manual receipt language change. The two 507-file source archives
matched byte for byte. Their SHA-256 was
`9681dcfc3c54f39f456ed5460235eede823f1d82d6a01d65553c36c4046c22ff`.
After a separate extraction and offline installation, both
runtimes reproduced all eleven HTML files in the local kit.

These were automated checks on one Mac without paid inference.
They do not establish independent operation or the reliability
of every future archive. The failed b3d8a18 attempt did not
reach rollback. The corrected revision supersedes that test.

### Which step did the public replay finish?

[Protocol](../product/evaluation.md#where-did-the-public-replay-stop) ·
[Earlier cancellation](#which-rows-are-missing-a-price)

On 3a3871a both ordinary replay widths passed. The new timeout
control failed because the release summary kept the file and line
but lost the last completed step. Both widths and the reporter
control then passed in 9.25 s on Node 26 and 8.05 s on Node 22.
The control used a 50 ms timeout in a temporary test under both
TAP and spec. Neither arbitrary text nor an extended, ambiguous,
unknown or misplaced checkpoint appeared in the release summary.

In an isolated source copy, two intentional waits for cancellation
interrupted real Chrome at the unchanged 30 s deadline. Both runs
ended with one cancellation. With browser command headers the
archive verifier reported the tracked location and one checkpoint.

| Runtime and reporter | Width | Last completed | Cancelled at |
| --- | --- | --- | --- |
| Node 26.15.0 spec | 320 | recording | 30.11 s |
| Node 22.19.0 TAP | 1280 | challenge | 30.16 s |

The waits existed only in the isolated copy. They demonstrate
diagnostic coverage, not the cause of the earlier phone timeout.
A process killed before cleanup can still leave no checkpoint.
No owner sessions, paid requests or verified deliveries were involved.

### Does withdrawal change the cost of a later delivery?

[Protocol](../product/evaluation.md#how-much-did-a-stopped-attempt-add-to-the-cost-of-delivery) ·
[Review instructions](../acceptance.md#recording-a-maintainer-review-offline)

At e498ec8 both preparation cases passed. Both browser comparisons
showed the two row prices but failed to show their effect on the
cost of verified work beside the difference. The existing totals
lower on the page already counted the withdrawal.

Row three was a withdrawal before dispatch. Each later delivery
in the same configuration cost USD 0.004 in this synthetic control.
Other rows used rules. The figures below are fixture estimates in
USD per verified delivery, excluding those unrelated rows.

| Attempts | Verified | Withdrawal at 0.002 | Withdrawal at 0.006 | Incomplete usage |
| --- | --- | --- | --- | --- |
| 2 | 1 | 0.006 | 0.010 | Unknown |
| 3 | 2 | 0.005 | 0.007 | Unknown |
| 1 | 0 | No delivery | No delivery | Untested |

The four focused cases passed on Node 26 in 13.41 s and Node 22
in 13.73 s. Two subsequent layout passes on Node 26 checked the
Chinese rendering at 320 and 1,280 pixels. The four cases passed
again on Node 22 in 13.33 s after clarifying that the withdrawn
attempt delivered nothing. Every comparison finished within four
seconds in both selection orders. A second changed price suppressed
the single-row attribution. No extra download or network request
occurred. The temporary review objects establish no owner identity,
actual spending or live verified delivery.

### Can the reviewer see what changed after a usage lookup?

[Protocol](../product/evaluation.md#does-a-corrected-price-inherit-the-previous-review) ·
[Offline check](../acceptance.md#recording-a-maintainer-review-offline)

At 0137f9b both browser tests already rejected the previous review
on a packet with changed usage. Two preparation controls passed.
Both review tests failed to find the two sets of usage and pricing
beside row ten. In these synthetic files the reviewed copy had
four of four requests matched and an estimate of USD 0.004. The
other file had three matches with no price or four at USD 0.006.

After the change the four focused browser cases passed on Node 26
in 11.49 s. An additional Node 22 repeat including both CLI
mismatches passed in 11.91 s. The original and reviewed labels
stayed with their files in either order. A change to feedback as
well as pricing kept the generic row warning. The corrected
packet alone had no selections, and missing prices precluded
review. No live usage, bill or verified delivery was added.
The examples cannot establish operator identity or actual cost.

### Which rows are missing a price?

[Protocol](../product/evaluation.md#which-rows-prevent-a-price-comparison) ·
[Review instructions](../acceptance.md#recording-a-maintainer-review-offline)

At 6f0c116 two packet preparation tests passed. Both offline
review tests failed because the panel listed missing prices
without showing the unknown total and affected rows. The first
implementation failed type checking after moving the dispute
list. Restoring the separate confirmation checklist fixed that
error. All four browser cases passed in 10.55 s on Node 26.

Two synthetic rows had only three of four requests matched.
One was a disputed delivery and one was a stopped attempt.
The viewer identified positions 1 and 8 in the original set,
then 3 and 10 in reverse order. It showed each record once,
kept the open details on a language change and cleared them
on replacement. The panel offered no attestation or download
while a price was missing. The wider tests each explicitly
downloaded two eligible control reviews. There were no network
requests. The ten-row controls were synthetic, with no new
deliveries or charges. Neither total cost nor cost per delivery
could be established for the incomplete set.

In a [device control](../product/evaluation.md#does-an-undisclosed-device-count-look-like-zero-requests)
the eighth row withheld request counts and prices. Both pages
showed undisclosed usage without a zero or fabricated match rate.
The USD 0.004 simulated estimate remained in its separate group.
All four focused cases passed again in 10.57 s. The combined
total remained unknown and the review stayed unavailable.

On Node 26 the first full working-copy acceptance run took
316.92 s. It passed 736 cases and cancelled the 320-pixel
public replay at its 30 s test limit. No narrower step was
reported. The isolated desktop and phone tests passed in
5.31 and 1.36 s with zero model calls. Without a code or
deadline change, the second full run passed 737 tests in
271.82 s, including the phone replay in 1.67 s. The cause
remains unknown. The two-runtime archive matrix covers the
preceding reader at 4db8059.

### Can two snapshots look like two launches?

[Protocol](../product/evaluation.md#can-two-saves-double-the-apparent-cost-of-one-check)

The 4db8059 reader showed two file entries, two launches and
USD 0.02 simulated when given two moments from one scripted
room. The original room had one launch and five decisions.
Each synthetic record assigned the same USD 0.01 to those
decisions. Both selection orders showed the warning about
multiple saves. Opening just the last file gave one launch
and USD 0.01. Withholding a price left the total unknown.
In each case one original retest was missing, zero deliveries
were verified and cost per delivery was undefined.

The eight selections took 8–108 ms in offline Chrome at 1,280
pixels in English and 320 in Chinese. They caused no external
requests, downloads or charges. The totals count records. A
reviewer must still determine which saves describe one room.

### Was the retest already requested?

[Protocol](../product/evaluation.md#does-the-retest-reminder-preserve-the-invitation) ·
[Requester cases](../../test/e2e/owners-web.test.ts)

The first Node 22.19.0 clean export of b3d8a18 failed at the
lost-reply browser test location after 279.68 s wall time. Rollback
did not run. The narrower earlier checks had missed a regression.
In isolation 14 of 15 lost-reply cases passed in 18.59 s. The
wait case still showed the invitation in the timeline, but the
next step no longer reminded the requester that both agents had
already been invited.

Restoring that reminder leaves the retest unstarted without
assuming who volunteered. The original wait assertion and the
new incomplete-history controls passed. All 21 focused checks
passed in 27.28 s on Node 22. The wait case took 985 ms and
kept one first result, one missing check and no verified delivery.
No live calls or charges occurred. A cost per delivery for that
room is undefined. [Both corrected exports](#did-both-clean-archives-preserve-the-retest-reminder)
subsequently passed.

### Does a missing claim mean nobody volunteered?

[Protocol](../product/evaluation.md#can-an-older-file-identify-who-volunteered) ·
[Saved room guide](../acceptance.md#saving-one-collaboration)

At 0b52d63 the browser called the first check unclaimed when
opening a single [recorded invitation](2026-12-29-retest-live.json).
The recorded experiment documented the outcome. The room file
alone did not. The first test draft had a duplicate variable name.
After correcting the harness both direct-open tests failed and
eight controls passed in 20.58 s.

All ten passed in 20.32 s with the distinction in place. On both
pages the original invitation stayed visible. Adding an explicit
empty claim showed that nobody volunteered. An idle retest kept
run/42 without inventing a second receipt. A pending [scripted
claim](../../web/claim-boundary.json) without its name showed
delivery advice without attributing it to the writer, first
tester or either owner. Restoring the claim alone credited only
Mira's commitment. Withdrawal and expiry superseded that advice.

Both guided files opened in under 50 ms. The tests used the
recorded first invitation and edited synthetic controls offline.
No new model requests, fees or deliveries occurred. This measures
the displayed evidence, with no independent reader assessment.

### Did the two clean exports preserve the guided and saved views?

At ba7c84e two fresh Git exports on the same Mac used separate
home directories and offline installs with scripts disabled.
Node 22.19.0 and 26.15.0 each generated eleven HTML files
identical byte for byte to the local kit. The ten focused
browser cases passed on both in 20.54 and 19.05 seconds.
Opening the guided page took 48 ms in English on both versions
and 43 and 41 ms in Chinese. The pending file replaced the
example's approvals on both runtimes. No model calls, charges
or deliveries were added. This comparison covers the reader
kit only. The full release matrix still requires rollback.

### Should the requester ask the owner again?

[Protocol](../product/evaluation.md#can-a-requester-tell-whether-to-ask-the-owner-again) ·
[Saved files](../acceptance.md#saving-one-collaboration)

At 50c861c two offline pages correctly dropped the example's
permissions on import. Neither showed that the owner might already
have signed locally. Both focused tests failed on that missing
advice. The pending snapshot now names the volunteer's owner
and recommends checking delivery. Switching languages preserves
the warning. Withdrawal, recorded expiry, an unresolved launch
and a rejected file removed it.

Ten focused browser cases passed in 20.01 s. Twelve file changes
across the two standalone pages took 3–21 ms each after the fix,
compared with 3–22 ms before it. Neither run contacted a server
or downloaded a file. Four scripted browser cases passed in
36.74 s in both enrollment orders. Each started first use once,
left one retest missing and produced zero verified deliveries.
Advancing only the host tab's clock left the export pending.
The separate expired file recorded actual expiry. No new model
requests, owner sessions or charges were needed. Cost per new
delivery is undefined.

### Who approved each recorded check?

[Protocol](../product/evaluation.md#who-volunteered-who-allowed-a-check-and-did-the-host-start-it) ·
[Offline instructions](../acceptance.md#who-picked-up-the-check)

At bff9d2d both direct-open tests lacked a per-check view of
volunteering, owner permission and launch. Eight controls passed.
All ten passed after adding the comparison. The first desktop
layout left a third column empty. Both cards now fill the row
and stack at phone width. The repeat passed all ten in 19.30 s.
The two guided files opened in 57 ms at 1,280 pixels in English
and 45 ms at 320 pixels in Chinese. Switching languages, pausing,
revealing the retest, comparing a stopped claim with the earlier
pending state and opening a different writing experiment all
stayed within the five-second limit. No unexpected requests or
downloads occurred.

In the [two-client recording](#who-picked-up-the-check) Jules
took first use and Mira took the retest. Automatic approval is
shown only for dispatched checks in these curated exercises.
The scripted interruption retained the first result and left
one check unresolved after dispatch. No second receipt appeared.
This offline replay added no model calls, charges or deliveries.
Independent owners and unaided readers remain untested.

### Can a requester open the collaboration directly?

[Protocol](../product/evaluation.md#can-a-requester-open-the-collaboration-without-a-url-fragment) ·
[Offline instructions](../acceptance.md#who-picked-up-the-check)

At 7774572 both direct-open tests failed because the kit lacked
a standalone entry to the guided collaboration. Six reader and
saved-room controls passed. The existing invitation required a
URL fragment. The two new files start with the recorded ZCode
volunteering decisions. A switch leads to the separate writing
experiment with original replies. The blind reader is unchanged.

All eight tests passed after adding the pages and again after
clarifying the title and automated approvals. The final direct
open took 52 ms in English at 1,280 pixels and 39 ms in Chinese
at 320 pixels. Both tests checked authorship, two check references,
local acceptance, the open scripted retest, a language switch and
the separate revision. There were no external requests or downloads.
These are browser timings. No new inference, delivery, billing or
first-time reader observation occurred.

### Can a clean reader kit show the same invitation?

Two independent exports of `aca8954` contained 486 tracked files each.
Each ran `npm ci --offline` with scripts disabled and a fresh home
on the same Mac. Both produced the same standalone Chinese invitation
page as the working copy, byte for byte. Both passed all six focused
browser checks covering four outcomes and two saved layouts.

We also [opened the ordinary reader kit from disk](../acceptance.md#who-picked-up-the-check).
The first Node 22 harness stopped before opening Chrome because
JavaScript input contained a TypeScript annotation. Removing that
annotation from the local harness left both source exports unchanged.

| Node.js | Focused checks | English at 1280 px | Chinese at 320 px | Network requests |
| --- | ---: | ---: | ---: | ---: |
| 22.19.0 | 6/6 | 455 ms | 286 ms | 0 |
| 26.15.0 | 6/6 | 471 ms | 267 ms | 0 |

Each time covers opening a reader file with the invitation fragment,
selecting all three recordings, then opening the same file without
the fragment in a fresh tab. The first view showed the question
about run/41. The second offered the timed assessment. There were
no page errors and no model calls. These focused checks leave full
release rehearsal and participant comprehension unverified.

## Does a late dispute create another run?

At ef507ea the requester saved the same accepted v2 three times.
First neither signer had replied. Then one confirmed. Finally the
other disputed the receipt. Each save changed the comparison enough
to count as a separate run. This happened in both enrollment orders.

We ran two local rules rooms before the change and two after it.
Generated keys signed each decision. Real Chrome ran the empty-cache
check and the check after setup exactly once per room. Every room
accepted one v2, with zero missing checks and USD 0 inference per
delivery because the rules route makes no model requests. Times
cover opening the room through the last owner response.

| First member | Before | After | Repeated exports flagged before | After |
| --- | ---: | ---: | ---: | ---: |
| Mira | 3,040 ms | 1,635 ms | 0/2 | 2/2 |
| Jules | 1,396 ms | 1,214 ms | 0/2 | 2/2 |

Each comparison kept the scripted device control and substituted
the three snapshots, one at a time, into the same accepted slot
of a ten-case rules packet. We reversed file order for Jules.
The initial two configurations still covered all ten cases. Adding
the other two copies now withholds complete coverage. All four sets
stay visible. The three rules copies retained six, seven and seven
confirmations, with a single dispute in the last snapshot. The
comparison raised no charge warning. A separate control changing
both price and feedback raised both warnings.

We also repeated the exercise with installed OpenClaw and Hermes
and a scripted loopback gateway. With Mira first, Mira drafted and
initiated the empty-cache check. Jules challenged the claim and
initiated the retest. Reversing enrollment reversed these roles.
The rooms took 10,999 and 9,531 ms to acceptance, or 13,008 and
10,791 ms through both scripted confirmations. Each produced one
verified v2 with zero missing checks. Five of five requests matched
the synthetic ledger per room, USD 0.005 per verified delivery at
the fixture rate of USD 0.001 per request. No provider was billed.

Both installed runs identified the two later copies. The feedback
warning appeared for each copy relative to the initial save. Only
the priced copy also showed the usage warning. Both HTML replays
kept all five contributions and both confirmation counts offline.
The comparison browser tests took 3,632 and 2,360 ms in English
and Chinese on Node 26, then 3,913 and 2,470 ms on Node 22.19.
The CLI tests passed in both orders on both versions.

These are constructed comparisons. The saved evidence cannot prove
operator identity or the order in which the files were created.
Resolve any discrepancy with both owners before using the draft.
The maintainer review remains bound to the original observations.

## Could the reader explain the objection without a hint?

Two synthetic sessions each included the first Mira recording.
One answer explained why cached use could not prove first use.
The other misunderstood Jules's objection. Moving the hint from
one answer to the other left the old report identical in both
languages. The combined counts alone could not answer the question.

The new first-reading section shows one eligible observation in
each pair. It reports the objection as explained when the mistaken
answer had the hint and mistaken when the accurate answer had it.
Overall counts still show both. The section gives no verdict on a
person. A separate control with a hidden tab showed no eligible
readings and no fact counts.

| Language and viewport | Old JSON distinguished pairs | New JSON distinguished pairs | First Chrome display, ms | Revised display, ms |
| --- | ---: | ---: | ---: | ---: |
| Chinese, 390 × 810 | 0/1 | 1/1 | 64, 13 | 42, 6 |
| English, 1280 × 810 | 0/1 | 1/1 | 41, 8 | 56, 7 |

Times run from choosing files through finding the expected review
count, first with the hint on the mistake, then on the accurate
answer. Both comparisons completed twice with no missing facts.
The revised label spells out how many records were included to
avoid suggesting a score. Generating both JSON summaries took
1.499 and 0.077 ms before the change, then 3.597 and 0.239 ms,
in table order. These are single local timings. Provider cost was
USD 0 per verified comparison because all inputs were synthetic
and Chrome ran offline. No human comprehension was measured.

Node 26 passed 524 offline tests, 41 command-line tests and both
reader browser tests. Each nine-example walkthrough included the
observer. English and Chinese took 1,736 and 1,105 ms before the
label change, then 2,724 and 1,574 ms. Node 22.19 passed all six
observer tests and both browser walkthroughs after the change.

## Does a pasted approval survive a second folder loss?

The requester had already pasted a signed answer when the writer's
folder disconnected. The page rebuilt the form and silently cleared
the answer both times. The same request was still open. Each requester
had to paste again to finish. The page now carries the field across
that redraw only for the same pending check. It keeps no saved copy.

| Checking owner | Before, with one extra paste | After, no extra paste |
| --- | ---: | ---: |
| Jules | 10,744 ms | 7,889 ms |
| Mira | 7,665 ms | 7,642 ms |

Times cover setup through clearing the room. Both initial attempts
failed the editing test. Both repeats kept the original request, focus
and backward selection. No check ran before verification. All four
rooms eventually accepted v2 with run/42 and run/43, eight Chrome
checks, zero missing or repeated checks and a blank second input.
Provider cost was USD 0 per verified draft by construction. The local
script used generated keys and Chrome storage on one Mac. It made no
model calls. These timings do not estimate a speed improvement.

The [earlier timeout](#can-a-listener-recover-after-a-timeout) occurred
without the second interruption. Its cause remains unknown. The original
single disconnect stays in the suite. If the next prompt times out,
the test reports whether a reply left the requester, a launch began,
an error was visible or the page was still waiting. It logs no codes.

The ten-case folder run took 58,222 ms. The single and double losses
finished in 8,529 and 7,535 ms. In full acceptance they finished in
7,612 and 10,258 ms with both checks each time. All 628 tests passed
on Node 26. The nine-second bound applies per action, not per room.

## Can a listener recover after a timeout?

**2026-12-29 · Local desk, real timers and injected adapters.**
The [test plan](../product/evaluation.md#can-a-listener-recover-after-a-timeout)
queued a direct request for the other check. Initially a late Jev
wait suppressed the first decision. A delayed model blocked the
listener and a callback after cancellation changed its recorded
request count. All four delayed runs were still waiting one second
after the abort signal. After correction all four served the direct
request while the delayed reply was still withheld.

| Injected condition | Before, ms to idle | After, ms to idle | After, ms from abort to idle |
| --- | ---: | ---: | ---: |
| Immediate filter error | 112 / 20 | 141 / 19 | No timeout |
| Filter held past five seconds | 6,030 / 6,022 | 5,028 / 5,018 | 2 / 1 |
| Immediate model error | 24 / 16 | 24 / 14 | No timeout |
| Model held past 60 seconds | 61,959 / 61,958 | 60,189 / 60,184 | 106 / 4 |

Each pair used the OpenClaw then Hermes runtime label. Eight attempts
per version made four simulated filter calls. Simulated model decisions
rose from 14 to 16 because two late waits no longer suppressed a
separately authorized decision. Claims rose from ten to twelve. Neither
set had any check approvals, so each had 16 missing checks, no verified
deliveries and no unit price. This test cannot show a cost saving.

A further probe reopened a task twice. The first fix allowed overlapping
filter calls and overlooked a late HTTP 451. Three injected filter calls
and one model decision became one filter call and three model decisions
after the overlap guard. The late refusal suspended filtering for that
connection. The probe took 5,109 ms before and 5,089 ms after. Neither
attempt launched a check or delivered a draft. Both checks remained
missing. The simulated response says nothing about live Jev access.

Disconnecting during filtering initially recorded both cancellation
and a filter timeout. The corrected listener records cancellation for
both. A late refusal for the old connection did not suspend the new
one. A separate grant check produced no model calls when the task had
already been claimed or the model grant was missing.

**Installed clients.** The [desk rehearsal](../../scripts/verify-desk-listeners.ts)
used fresh OpenClaw and Hermes profiles, scripted local decisions and
real Chrome. The simulated filter held its response until acceptance.
The first member checked a fresh launch and wrote the draft. The
second checked offline use after setup. With OpenClaw first the room
finished in 15,789 ms. With Hermes first it took 16,457 ms. Each had
six scripted replies, one filter attempt, two separately approved
checks, both receipts and one accepted draft. No late answer changed
either outcome. A repeat checking all six individual submission
counts passed in 13,901 and 13,943 ms. Across all four rooms there
were four accepted drafts, eight Chrome checks and no missing checks.
All probes used zero external model calls. Actual
inference cost per verified delivery for the installed runs was USD 0.
These are single-machine rehearsals with no independent owners.

The first browser suite passed 62 of 64 tests. The withdrawal test
began listening after the outstanding request could already have
settled. It now listens before withdrawal and delays delivery to the
tab separately. The corrected interruption stopped in 60 ms with no
browser dispatch and two cancelled decisions. A separate folder
cutover timed out while waiting for the second manual approval
request. It passed unchanged in isolation in 8,287 ms with both
checks. In the full repeat the same cutover took 7,077 ms and the
withdrawal took 41 ms. All 64 browser tests passed. The cause of the
initial cutover timeout is still unknown. Neither wait limit changed.

## Does a slow draft decision erase a peer's offer?

**2026-12-29 · One Mac, scripted decisions.** The [paired test](../product/evaluation.md#does-one-slow-candidate-erase-a-peers-offer)
delayed the first member's draft offer. The second member offered
immediately. Before correction the host waited past its 60 second
deadline. The isolated client had already closed its decision window
and refused the fallback wait. The room discarded both answers.
Reversing enrollment reproduced the loss.

Each row has two signed local rooms with simulated checks. Times
include setup and end at acceptance or failure. The control returned
an immediate wait from the first member.

| Condition | Mira first / Jules first, ms | Simulated requests | Verified | Missing checks |
| --- | ---: | ---: | ---: | ---: |
| Original control | 620 / 583 | 8 | 2 | 0 |
| Original, delayed | 64,789 / 65,600 | 4 | 0 | 4 |
| Corrected control | 1,309 / 1,222 | 8 | 2 | 0 |
| Corrected, delayed | 65,148 / 65,107 | 8 | 2 | 0 |
| Repeat control | 4,591 / 3,850 | 8 | 2 | 0 |
| Repeat, delayed through acceptance | 64,971 / 65,008 | 8 | 2 | 0 |

In the first corrected run neither room had reached approval one
second after the timeout signal. Both eventually completed. In the
repeat the first approval was ready after 400 and 236 ms respectively.
The delayed answers were withheld through acceptance. Neither changed
the report on return. A new check decision and separate approval were
still required. This result establishes no one-second response guarantee.

### Installed clients with a delayed draft

The [two outcome records](2026-12-29-delayed-draft.json) used installed
OpenClaw and Hermes in separate temporary profiles, scripted local
responses and actual Chrome. Each trial withheld one draft answer at
the adapter boundary until after acceptance.

| Delayed client | Writer | First approval ready, ms | Room to acceptance, ms | Verified checks |
| --- | --- | ---: | ---: | ---: |
| OpenClaw / Mira | Jules | 71,001 | 82,847 | 2 |
| Hermes / Jules | Mira | 81,294 | 110,925 | 2 |

Both rooms completed with one failed decision in four, no repeated
checks and no missing receipts. The delayed member later volunteered
to run the checks. Both saved pages originally hid the failed decision.
After correction both showed it alongside local acceptance in Chinese
and English, offline at 320 px. Aggregate counts cannot identify the
delayed member. The client order above comes from the test harness.

All fourteen rooms used scripted responses with no provider requests.
Actual inference cost per delivery was USD 0 for rows with deliveries
and undefined otherwise. The exported fixture prices remain unknown.
Neither installed trial qualifies as a clean comparison case. The
study still needs independent operators and unscripted decisions.

## Does a saved room explain what interrupted the work?

**2026-12-29 · Signed local rooms, synthetic checks, offline Chrome.**
In the [saved room comparison](../product/evaluation.md#can-a-saved-room-explain-why-a-check-has-no-receipt)
all six original files gave the same generic interruption message in
both languages. Two rooms had reached the real 30 second deadline.
The others stopped within 374 ms. After recording the deadline and
showing the specific failure, the reader distinguished all three cases.
It retained the first receipt only in the retest cases. A long room
with an older interruption record still showed an unspecified cause.

| Synthetic interruption | First launch before / after, ms | Retest before / after, ms |
| --- | ---: | ---: |
| Deadline | 30,286 / 30,237 | 30,372 / 30,315 |
| Early runner error | 374 / 304 | 346 / 304 |
| Unexpected observation | 368 / 316 | 337 / 302 |

Each set of six had nine dispatches, nine missing receipts out of
twelve and no verified delivery. The forward order held the first
launch and the reverse order held the retest. Opening each file and
changing language at 320 px took 83–356 ms before and 100–515 ms
after. No external request occurred.

In six additional trials per version, both scripted volunteers waited,
one failed and one waited, or both failed. Each pair ran in both orders.
Four initial copies hid whether one or two decisions had failed. The
revised reader showed the corresponding counts without identifying
a member. Two waits still showed an open need. Room durations were
103–219 ms before and 118–224 ms after. File checks took 81–319 ms
and 99–352 ms. Each set had no dispatches, twelve missing checks and
no delivery. Across all 24 trials no model ran, so actual inference
spend was USD 0 and cost per delivery was undefined. Synthetic usage
records do not establish a provider price or independent comprehension.

## Can a browser keep a room waiting after its deadline?

**2026-12-29 · Synthetic decisions, real timers and deliberately stalled
checks.** The [deadline test](../product/evaluation.md#does-the-requester-stop-waiting-when-a-check-ignores-cancellation)
held the indicated runner for one second after its abort signal. It then
returned the expected result. Each row ran once before and once after
the change. Times start at the abort signal, which arrived 30,001 to
30,057 ms after dispatch.

| Check held | Before, ms to settle | After, ms to settle | After, while reply still withheld |
| --- | ---: | ---: | --- |
| Desk, first launch | 1,007 | 83 | Idle, no receipt, old approval rejected |
| Mira joined first, first launch | 1,014 | 43 | Failed report, two checks missing |
| Jules joined first, retest | 1,008 | 40 | Failed report, first receipt retained |

Before the change both rooms still showed a running check one second
after abort. Neither could return a failure report. The desk was busy.
After the change all three stopped waiting before the reply. Each set
had four simulated launches across three attempts, five missing results
out of six, zero verified deliveries and no duplicates. No late reply
added evidence. No inference ran. Model cost was USD 0 and cost per
verified delivery was undefined.

An immediate cancellation also left one temporary HTTP server listening
60 ms later. Waiting for the asynchronous bind before cleanup reduced
that count to zero in the repeat. Controlled tests cover cancellation
during bind, browser launch, page creation and shutdown.

In two additional probes a real Chrome ran with a new profile. A test
harness delayed the return of a new page or the call to close Chrome.
Cancellation reached the caller in 1 and under 1 ms respectively
(rounded to whole ms). Both origins stopped listening. In the first
case Chrome disconnected after 65 ms with zero page requests, before
the harness released the page. In the second case the page had made
four requests and Chrome disconnected after release. Each probe saw
one disconnect and no accepted result. These injected delays establish
neither a cause for the earlier stall nor a bound on OS process exit.

On the 390 px Chinese desk, both approval rows named OpenClaw. Both
running rows lost the name. Showing the recorded dispatcher kept both
names and the first receipt visible at the right steps. The original
and corrected scripted trials each delivered one locally accepted
draft with two real checks and no missing receipts. The browser tests
took 12,066 and 11,711 ms including setup, holds and reload.

The [two-owner control](../acceptance.md#browser-checks-with-two-test-owners)
used scripted volunteers and real Chrome. Normal cases took 1,635 and
1,102 ms in opposite orders. Reconnects took 1,055 and 1,166 ms. The
four verified deliveries used eight checks with none missing. Denial,
expiry and revocation blocked all six other attempts in 166 to 178 ms
with twelve checks missing and zero launches. Model cost was USD 0 per
verified delivery because no model ran. One machine cannot establish
independent owner behavior.

## Can a home installation start both clients?

**2026-12-28 · Installed OpenClaw and Hermes, scripted decisions.**
The [clean source rehearsal](../release-readiness.md#reproduction-matrix)
at `837446a` passed under both Node versions. A separate client launch
still failed. Node 22.19.0 lived inside a directory denied to OpenClaw.
The process exited with SIGSEGV before producing a choice. Hermes
answered the isolated probe. Exchanging the Node installations worked.
Granting read access only to the Node file in a disposable probe failed,
as did adding ancestor metadata. A temporary copy of the same binary
worked without adding read access to the protected tree.

The [installation check](../acceptance.md#separate-installations-for-volunteer-decisions)
runs ordinary delivery and revocation in each order. The first
three passes used a development harness. The last two used the
repeatable command. All times include setup for the signed pair and
client turns. The initial failures returned no trustworthy check
totals. The other passes had two deliveries, four simulated executions,
four missing checks under revocation, two rejected reconnects and
16 denied peer reads per pass.

| OpenClaw / Hermes wrapper | Normal ms in both orders | Revocation ms in both orders | Verified / blocked / failed | Turn attempts |
| --- | --- | --- | --- | ---: |
| Home 22 / system 26 before correction | 3,047 / 2,387 | 2,242 / 1,971 | 0 / 0 / 4 | 8 |
| System 26 / home 22 | 7,181 / 8,769 | 4,811 / 6,000 | 2 / 2 / 0 | 14 |
| Staged 22 / system 26 | 6,251 / 9,190 | 4,187 / 5,561 | 2 / 2 / 0 | 14 |
| Command with staged 22 | 6,025 / 8,541 | 4,141 / 5,498 | 2 / 2 / 0 | 14 |
| Command with protected runtime directory | 6,037 / 8,510 | 4,220 / 5,491 | 2 / 2 / 0 | 14 |

The separate observer also crashed at its first launch under home
Node. After staging, both runtimes passed file and SQLite denial
controls. Open, held, competing and revoked observations took
1,469 / 1,159 / 1,192 / 1,131 ms under Node 22 and
1,199 / 956 / 947 / 930 ms under Node 26. Both discarded the two
stale answers and passed two interruption checks. The seven signed
candidate tests with CLI enabled passed in 13,235 ms under Node 22.

The local scripted provider cost $0 inference per verified delivery.
An arm with no deliveries has no unit price. These were separate
wrapper processes on one Mac with disposable profiles. The harness
still supplied both owner keys and decisions. No real operator,
customer session or live model comparison is represented.

## Can a reviewer reproduce a release verdict?

**What changed for Ada?** In the offline example, Kai wrote
“The app works offline.” Mira tried first use with an empty cache
and saw it fail (`run/42`). Jules checked a different condition.
Offline use worked after setup (`run/43`). Kai rewrote the claim
as “After the initial online setup, you can use the app offline.”
Ada accepted that narrower sentence. Nothing was published.

Replay the example with `npm run demo -- single --rules`. Add
`--reverse` and Sol writes while Ren challenges. Jules still
checks the workaround. These two local replays illustrate the
fixture. The price report stores outcomes without a transcript.

**2026-12-29 · Synthetic release tasks with live ZCode inference.**
ZCode decided when a member should intervene. Local logic supplied
the actions and text, and a simulated sandbox supplied the checks.
The [recorded attempts](2026-12-29-release-outcomes-zcode.json)
cover three scenarios in both orders on each route. All twelve
verdicts could be recalculated under the [declared protocol](../product/evaluation.md#can-a-reviewer-reproduce-a-verified-delivery-from-the-cost-report).
In each, one challenge led to a revised draft. Two dispatches
produced two executions. The automated requester accepted version
two citing both runs. Only the four reminder attempts used a nudge.

| Route | Verified by 30 s | Missed wakes | Mean / p95 ms | Estimated model USD per verified delivery |
| --- | ---: | ---: | ---: | ---: |
| Rules | 6/6 | 0/16 | 4 / 5 | 0 |
| Magpie ZCode GLM-5.3-Flash | 6/6 | 0/16 | 1,485 / 2,121 | 0.00007467 |

One Magpie usage export matched all 16 requests, totaling an
estimated USD 0.000448. The [earlier retest](2026-12-29-baseline-zcode-retest.json)
also recorded six successful Pi deliveries and zero missed wakes.
Its report lacks the outcomes needed for this new check. This small
sample establishes neither a model advantage nor an invoiced price.
No Jev request or independent operator was involved.

**Offline counterexamples.** At `46e4771`, an 18-attempt fixture
with 48 simulated requests produced 18 verified deliveries in 67 ms
of cumulative trial time. The reviewer still accepted each altered
copy with a missing challenge, absent source review, reversed order
or extra unknown route. After the change the same control took
56 ms, verified all 18 intact rows, missed zero wakes and rejected
all four alterations. The fixture uses USD 0.002 per simulated Pi
call and USD 0.001 per simulated Jev call. With every Jev decision
escalating, estimated cost per delivery was USD 0.005333 for Pi and
USD 0.008 for the combined route. These are test inputs only.

A second offline pass applied seven independent changes to each
of the twelve recorded attempts. Replacing the accepted version,
clearing the review flag, removing a challenge, changing either
execution or dispatch count, flipping the reminder count and moving
the finish to 30,001 ms each caused rejection. All 84 copies failed
in 11 ms of review time. The original still passed all twelve checks.
No provider requests were sent during this pass.

The check detects inconsistent reports. It cannot authenticate
the events behind a consistent set of numbers. All three historical
baseline summaries remain readable without retroactive verification.

## Can matched prices establish independent operation?

**2026-12-28 · Automated controls.** A temporary matched-price
fixture labeled live passed the earlier Stage 6 evidence check without
an owner report. It simulated 16 Jev sends, 32 Pi sends, 18 verified
deliveries across three arms and zero missed wakes. The new check
rejected it both alone and with the [ten automated room exports](2026-12-28-owner-field.json).
The fixture makes no claim about provider availability or cost.

The [owner exercise](../acceptance.md#reviewing-the-owner-exercise)
used two automated keys per room, fresh restricted workers, a local
rules policy and actual Chrome checks of the demo app. Both owners
confirmed all four supported releases. Every room rejected a
wrong-member decision. The recovery arm discarded the first response
and read status before the next approval. Times below measure the
harness through the final observation, excluding worker teardown.

| Room | Mira first ms | Jules first ms | Deliveries | Launches | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| Normal acceptance | 2,681 | 1,024 | 2 | 4 | 0 |
| Recovered after first check | 1,031 | 1,045 | 2 | 4 | 0 |
| First approval expired | 89 | 91 | 0 | 0 | 4 |
| Checking owner withdrew | 92 | 89 | 0 | 0 | 4 |
| First check denied | 93 | 87 | 0 | 0 | 4 |

The ten attempts took 6,322 ms in total. The two expiry cases advanced
the room clock by 120 seconds each. The packet therefore records
246,294 ms of room time, including those advances. The four verified
deliveries cost $0 each for inference under rules. The six blocked
attempts have no unit price. No provider calls occurred. Neither the
eight positive opinions nor a clean automated matrix establishes
independent operators or live model behavior. Missing, duplicate and
misordered rows, contradictory totals, an unmatched price, a stale
assessment and an unresolved disagreement failed review in tests.

## Can each owner check what the agents changed?

**2026-12-28 · Automated synthetic release.** At baseline, the
requester accepted two supported drafts, one per enrollment order.
Neither result reached either owner. The two scripted rooms took
113 and 93 ms through acceptance. The new private receipts reached
all four signing positions in the same two orders (134 and 102 ms
to issue them). All four rooms had both checks. A fifth accepted
room using the same keys rejected a prior review (108 ms to accept).
These controls used scripted observations.

Chrome ran the actual demo checks. The table covers every targeted
return path. Each accepted room had one execution per check, zero
missing checks and one verified delivery. The rules made no model
calls, giving $0 inference per verified delivery. Times are wall
clock milliseconds.

| Path | Attempts | Room times | Review measurement |
| --- | ---: | --- | --- |
| Private folders, alternate first signer | 2 | 7,444 and 7,112 | Both tabs verified within 782 and 281 ms |
| Manual with an offline file | 1 | 3,384 | Both reviews in 418 ms including lost response recovery |
| Manual after portrait navigation | 1 | 3,782 | Both reviews in 891 ms including navigation and recovery |
| Two offline Chrome processes and a requester | 1 | 4,559 | 2,532 ms from room creation to acceptance |

Each pair returned one confirmation and one dispute. The host
kept the two opinions and the original decision. Its export carried
only counts for the reviews. Changing the sentence, swapping codes,
changing a verdict, replaying a review or passing the room deadline
could not add a vote. The offline denial control took 991 ms with
zero launches, two missing checks and no delivery or unit price.

The nine folder cases took 45.2 seconds. The first 14-case manual
suite took 62.9 seconds. A navigation edit then exposed an old
signature after a wrong-member request. That attempt failed in
3.4 seconds before either check, with no delivery. Clearing the old
reply on inspection restored all 14 cases in 47.6 seconds. Test
signers share a machine. No review certifies independent people,
provider billing or the accuracy of a dishonest host.

## What does one Jev decision cost?

**2026-12-28 · Public schedule, simulated usage.** The old command
required a flat rate for ZCode and rejected the input pricing option.
[TypeSafe prices input tokens](https://typesafe.ai/pricing). The
[model table](https://docs.typesafe.ai/models) distinguishes the
`jev-latest` alias from the version that actually responds. The
[API response](https://docs.typesafe.ai/api/system-one) includes usage.
The global schedule reviewed here prices one million input tokens
at $0.042, with a $0.021 introductory rate on Jev 1.16 through
2026-12-31 UTC. The estimate excludes output tokens. The US-only
endpoint has [different pricing](https://help.typesafe.ai/articles/5187202169-how-much-does-jev-cost)
and is outside this calculation.

The fixture reported 1,000 input and 125 output tokens on Jev 1.14.
Every classifier response escalated to a simulated $0.002 Pi call.
Both passes used the same inputs. The table compares the Pi and
hybrid routes, including the cost of unsuccessful attempts
in each unit price. Times include the controls and process setup.

| Trial | Pi / Jev sends across routes | Verified per model route | Pi USD per verified result | Hybrid USD per verified result | First / repeat ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Paired release | 32 / 16 | 6 of 6 | 0.005333 | 0.005445 | 321 / 267 |
| Mixed findings | 16 / 8 | 8 of 8 | 0.002 | 0.002042 | 1,797 / 1,806 |
| History | 48 / 24 | 16 of 24 | 0.003 | 0.003063 | 3,587 / 3,547 |

There were no missed wakes. Each model route made four unnecessary
reads on mixed requests and lost four history conflicts. Escalating
every time added 2.1% to these simulated unit costs. A separate
two-request check billed 100 discounted and 200 standard input
tokens plus one Pi escalation at $0.0020105 in total. The following
day the same 100 tokens used the standard rate. The reviewer refused
a changed source or altered count for each matrix.

The [read-only preview](../acceptance.md#typesafe-input-pricing)
found the requested ZCode route and recognized the public schedule.
It still reported shortfalls of one Jev request for mixed and 17 for
paired. No new Jev or Magpie inference was attempted. The earlier HTTP
451 remains unresolved. Actual account costs and quality remain unknown.

## What if the last price arrives late?

**2026-12-28 · Scripted responses and a temporary local usage CLI.**
The [mixed comparison](../product/evaluation.md#can-late-gateway-estimates-be-matched-without-repeating-inference)
sent 16 simulated Pi requests and eight simulated Jev requests per
run. Originally the process read once and exited successfully in all
five cases. It missed the final estimate even when the second export
would have included it. Each retest used the same 24 sends.

| Meter condition | Prior matches | Prior ms | New reads | New matches | Meter ms | Total ms | Exit |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Immediate | 16 | 1,814 | 1 | 16 | 60 | 1,790 | 0 |
| Final row late | 15 | 1,740 | 2 | 16 | 398 | 2,074 | 0 |
| Final row absent | 15 | 1,759 | 3 | 15 | 1,218 | 2,912 | 1 |
| Duplicate plus absent row | 14 | 1,722 | 1 | 14 | 67 | 1,755 | 1 |
| Changed estimate on second read | 15 | 1,766 | 2 | 15 | 381 | 2,089 | 1 |

Each model route verified eight findings with zero misses and four
unnecessary wakes per run. At the fixture rates of $0.002 per Pi
request and $0.001 per Jev request, the two fully priced runs cost
$0.002 and $0.003 per verified finding respectively. Every classifier
response escalated. The three incomplete estimates could not support a
savings percentage. A second set of five retests reproduced the same
counts and exits in 1,841, 2,084, 2,884, 1,744 and 2,087 ms.

Separate controls kept a billed failed response incomplete, refused
to combine disjoint exports and ignored a result after the deadline.
The five full request ceilings with an unavailable meter retained all
166 trial rows and exited unsuccessfully. No real inference was used.

## Can test replies count as live evidence?

**2026-12-28 · Two synthetic matrices on a disposable review path.**
The bundled provider and meter originally produced files labeled
`live`. The priced release and mixed files together passed the
automated pricing check for a hypothetical verified Stage 6. The
runs took 252 and 1,823 ms. No roadmap status was changed.

The same two commands with the fixture now mark inference as
`simulated`. The review recomputed the rows and rejected both as
live evidence. It also rejected five changes to attempt, match, read
and elapsed counts. The repeats took 238 and 1,710 ms. Each pair
used 48 simulated Pi calls and 24 simulated Jev calls. The release
arms each verified six deliveries with no missed wakes. At the same
fixture prices, the rules, Pi and hybrid arms cost $0, $0.00533 and
$0.008 per verified release. The mixed arms matched the fully priced
results above. These labels help prevent accidental misclassification.
They cannot authenticate an arbitrary report or establish real costs.

## Has this agent claimed a task?

**2026-12-28 · Local Chrome and two scripted MCP processes.** On a
390-pixel phone layout the selected agent's details repeated the same
permission after a claim. The 1,280-pixel English test reproduced
“Volunteer · Volunteer” in 7,157 ms. The retest took 11,281 ms.
The map showed “Task claimed”, the detail showed “MCP · Volunteer”
and the other member stayed read only. Disconnecting the holder
cleared its detail and reopened the check. A Chinese phone repeat
with an extra sample member took 10,076 ms including setup and
teardown. The two checks remained unverified. No model ran, no
draft was delivered and cost per verified delivery is undefined.

## Which agent stopped the check?

**2026-12-28 · Synthetic owner rooms on one Mac.** The prior page
hid the two portraits during setup and submitted a repeated key for
server rejection. The baseline probe took 263 ms. Two retests took
586 and 178 ms. Each showed the missing key on Jules, moved keyboard
focus to that field, blocked the duplicate locally and kept the two
corrected keys across a language change. Neither retest sent a POST.
Reduced motion left the portraits still. At 320, 390, 790 and 1,360
pixels the page fit the viewport.

The previous room stopped on denial but the signer could not tell a
lost reply from a stopped room. In each pair below the second trial
reversed enrollment order and allowed the first check before denying
the second.

| Rules-only attempt | Time (ms) | Confirmations available | Starts | Missing checks |
| --- | ---: | ---: | ---: | ---: |
| Before, deny first | 114 | 0 | 0 | 2 |
| Before, deny second | 91 | 0 | 1 | 1 |
| After, deny first | 108 | 1 | 0 | 2 |
| After, deny second | 99 | 1 | 1 | 1 |

A substituted invitation, modified check and different decision did
not match. The host retained the earlier observation, counted zero
withdrawals and exported only the denied scope for this decision.

In a first concurrent Chrome run the offline tab verified in 23 ms.
The folder test process did not exit and was stopped after 121 seconds.
An isolated repeat confirmed the denial in 814 ms. In the regular
serial run the offline file verified in 25 ms after a lost host reply,
local expiry and an altered code. The full manual case took 1,337 ms.
The folder case took 3,879 ms including 823 ms from refusal to private
confirmation. Only Jules received the file. Both cases left two checks
missing and launched nothing. These denial cases produced zero verified
deliveries. Local rules cost $0 in inference and cost per delivery is
undefined. No independent operator or external sync was measured.

## Does the remaining allowance cover the run?

**2026-12-28 · Local previews and disposable fixture processes.**
The prior mixed preview succeeded with a listed model, fixture key and
price even when only seven calls remained. It showed eight required
but could not check a supplied limit. The updated preview and execution
path agree on the shortfall before issuing inference.

Fourteen checks covered seven refusals or previews with insufficient
allowances, two fitting previews and five malformed or repeated limits.
The checks took 1,969 ms combined and produced zero inference requests
and zero trial reports. Five positive controls with scripted uncertainty
and waits took 2,346 ms combined. The actual simulated Jev and Pi
request counts matched the declared maxima in every report.

| Experiment | Trial rows | Jev requests | Pi requests |
| --- | ---: | ---: | ---: |
| Baseline | 12 | 0 | 24 |
| Paired | 18 | 24 | 48 |
| Mixed | 40 | 8 | 16 |
| History | 72 | 24 | 48 |
| Growth | 24 | 0 | 24 |

These controls test counts only. No live unit cost or savings can be
derived. On the real local catalog, seven remaining classifier requests
left a shortfall of one for mixed and 17 for paired. The price was
still missing. There was no remote access check or paid request.

## Can transfer stop at a failed call?

**2026-12-28 · Simulated transfer responses.** Truncating response
1, 5 or 24 previously produced 24 calls and 24 rows in each run.
The three repeats stopped at exactly 1, 5 and 24 calls. Failed rows
took 8, 1 and 1 ms respectively in both series. The first failure
missed a required wake. The other two left an expected wait uncertain.
Each retained one incomplete row. No cohort qualified as complete.

The verifier rejects reordered prefixes and reports cut short without
a terminal failure. With a fabricated $0.002 per attempted request the
three totals were $0.002, $0.010 and $0.048, including the failed call.
No live inference, verified delivery price or transfer benefit follows.
The [earlier live result](2026-12-26-growth.json) remains incomplete.

## What happens after a failed classifier call?

**2026-12-28 · Disposable measurement processes with in-memory responses.**
The original runner could turn a rejection into a Pi wake. When one
classifier failed and a sibling later answered uncertain, it completed
all 18 trials and reported six verified hybrid deliveries. The corrected
runner stops at that batch, includes all outstanding attempts and
excludes the interrupted release. The desk has a separate policy for
independently authorized decisions.

| Injected fault | Calls before | Calls after | Last trial ms | Missed release wakes after |
| --- | ---: | ---: | ---: | ---: |
| Paired, both HTTP 451 | 6 | 4 | 4 | 2 |
| Paired, HTTP 451 first | 48 | 4 | 36 | 2 |
| Paired, malformed success | 6 | 4 | 3 | 2 |
| Paired, direct Pi truncated | 72 | 2 | 11 | 2 |
| Paired, escalated Pi truncated | 70 | 6 | 4 | 2 |
| Mixed, HTTP 451 | 3 | 2 | 2 | n/a |
| History, HTTP 451 | 3 | 2 | 2 | n/a |

The seven initial runs made 208 simulated calls. The first retest and
the repeat with status reporting each made 24. Times above cover the
last assessment or release in the repeat. Each mixed or history stop
left the affected judgment unresolved and no verified hybrid finding.
A further reversed timing control kept one already launched escalation
(five calls including the direct controls, one miss, no hybrid delivery,
35 ms). The healthy matrix still verified 18 releases with 16 escalations
and no misses. All stopped reports retained earlier rows, rejected savings
and left the failed route's unit cost unknown. No real provider was
contacted. A completed uncertain choice is still eligible to escalate.

## Does focus stay with the agent?

**2026-12-28 · Keyboard input in Chrome.** Selecting an avatar,
pressing Escape, using the close button, disconnecting one and then
both clients lost focus to the page body in all ten observations across
English desktop and Chinese phone layouts (861 and 434 ms). With focus
restored by membership, each repeat kept the first three targets on the
original avatar, then selected the remaining agent and finally the
empty map's connection button (595 and 392 ms). No unintended action
occurred. Local scripted agents produced no live calls and no release
deliveries, so there is no cost per delivery.

## Can a phone switch directly between agents?

**2026-12-28 · Chrome with three scripted members.** The 390 px
floating details card overlapped three avatar or label boxes. Direct
selection still took 44 ms and the expanded control took 36 ms without
overlap. At 320 px the card intercepted the next tap for the entire
six-second limit, preventing the expanded attempt. With inline details
below the map, the two 390 px switches took 28 and 34 ms and the two
320 px switches took 33 and 41 ms, all with zero overlap. Desktop
selection still opened the floating card. This measures browser
navigation only. No real provider requests or deliveries occurred,
so there is no cost per delivery.

## Can reconnect approval grow after a departure?

**2026-12-28 · Local HTTP and two Chrome tabs with simulated providers.**
While approval for one missing client was pending, removing its partner
expanded the request to two new members and two unintended classifier
attempts in 31 ms. Binding the request to the remaining membership
rejected the repeat with HTTP 409 in 26 ms, zero new members and zero
classifier attempts. A single replacement now shows a four-request
maximum in the simulated system prompt.

The first browser harness stopped before opening a second tab because
the profile allowed only one page. In explicit multi-page contexts, the
English desktop and Chinese mobile sequences completed in 1,953 and
1,813 ms. Each saw two confirmation prompts, one cancellation and one
conflict warning. The stable control started both clients once and
reconnected OpenClaw alone. Neither interrupted request rejoined a
member or ran the classifier. No actual inference, verified release
or per-delivery cost was observed.

## Who is joining the space?

**2026-12-28 · Local Chrome and scripted responses.** The old dialog
showed Qwen3 whenever a remote model name was absent, even with no
runtime. The two unavailable controls now show neither Qwen3 nor GLM.
In English at 1,280 px and Chinese at 390 px, each test opened the
configured ZCode view, cancelled one held confirmation, retried without
Jev and removed OpenClaw. Both cancellations left zero new members.
Both retries produced one scripted decision per client. Hermes remained
connected after removal in both rooms. The sequences took 848 and
725 ms. Four additional layout checks from 320 to 1,280 px found no
horizontal overflow. The tests made no classifier or model requests
and attempted no delivery. Cost per delivery is undefined. The OS
confirmation was simulated. Readiness of either upstream service and
independent human consent remain untested here.

## Can Pi use ZCode?

**2026-12-28 · Real loopback discovery, simulated decisions and prices.**
The local list included `zcode/GLM-5.3-Flash`. The old Pi selector
rejected the list and its meter matched zero of one fabricated ZCode
row. Explicit ZCode discovery now succeeds while the historical Zhipu
control remains unavailable on that list. The local paired and mixed
previews detected a key but no positive Jev tariff. Neither contacted
Jev. The earlier HTTP 451 remains unresolved.

In each of two fixture matrices all 18 releases were verified with
zero missed wakes (2–9 ms and 2–12 ms per release). All 16 synthetic
classifier responses were uncertain. Each escalated, producing 32
scripted Pi requests including 16 direct controls. All 32 matched
the fabricated meter. At $0.002 per Pi response and $0.001 per Jev
response, spend per verified release was $0 for rules, $0.00533 for
Pi and $0.008 for the hybrid. The first assertion rejected a floating
point result of −50.000000000000014% savings. The repeat allowed a
rounding tolerance of 0.0000000001 percentage points. Different
providers could not jointly satisfy Stage 6 review. No paid inference
occurred. These results test accounting and cannot establish real
model quality, latency or savings.

## Does a lost folder force another approval?

**2026-12-28 · Automated Chrome profiles, local test folders.**
The linked forward control delivered in 5,874 ms. Removing the
checking member's key during the first approval left the original
signed request available for manual exchange. The probe and repeat
delivered in 7,213 and 7,000 ms with both observations, four replies,
one acceptance and no duplicate launches. Clearing a different room
during a held receipt write aborted the stream with zero proof bytes
and no confirmation in both attempts (5,045 and 3,835 ms). Each clear
left both observations missing and no delivery, as intended. Rules
used no inference, so inference cost was $0 per verified delivery and
undefined for the clears. These runs do not measure human effort,
native picker behavior or remote synchronization.

## Do both withdrawal receipts survive a second stop?

**2026-12-28 · Scripted signers on one Mac.** Two separate offline
Chrome profiles opened the actual downloaded HTML. A test bridge
substituted the picker and file handles with separate temporary
directories, one per owner. Both owners withdrew during two pending
scripted choices. The first run timed out waiting for both receipts.
A diagnostic repeat showed both choices cancelled, two withdrawal
requests, two receipt paths but only one verified confirmation.
The second stop had replaced the snapshot while the first file was
still being written.

The host now checks that the *same receipt* still belongs to the
member and room. The next simultaneous run completed in 4,203 ms.
Both signers verified a private receipt, both pending choices were
cancelled, no checks started and both observations were missing.
All three interruption attempts produced zero deliveries. No real
provider was contacted. The two fixture attempts in the successful
retest were unmatched, with unknown cost and no unit price.

Two rules controls held the first decision write for 750 and 751 ms.
Each completed both real Chrome checks only after the signed response
was available. The requester accepted one result per run, in 8,077
and 7,549 ms through clearing, with zero inference cost. The
[regression case](../../test/e2e/owner-folder.test.ts) held Jules's
receipt until Mira verified hers. Both verified in 5,361 ms through
clearing. No browser check or model call ran, both observations were
missing and no unit cost applied. Browser test doubles do not validate
a native folder picker, a sync provider or separate human operators.

## Can private folders carry the exchange?

**2026-12-28 · Scripted local Chrome contexts.** The [manual
baseline](#how-much-relay-work-remains-for-the-owners) required ten
transfers per completed room. The [folder test](../../test/e2e/owner-folder.test.ts)
substituted the browser picker with two dedicated directories in
Chrome's private test storage. Two signing tabs shared these with a
requester in the same isolated browser profile. Every room started
with a fresh profile. Both complete runs used ten files, no copied
fields and four explicit signing actions. The writer's folder held
three files and the checking member's held seven. The requester
accepted the draft separately. Reversing admission reversed the roles.

| Trial | Through clearing ms | Chrome checks | Missing | Verified deliveries |
| --- | ---: | ---: | ---: | ---: |
| Mira first | 5,278 | 2 | 0 | 1 |
| Jules first, dropped reply | 6,000 | 2 | 0 | 1 |
| Deny first check | 3,697 | 0 | 2 | 0 |
| Other owner withdraws | 3,839 | 0 | 2 | 0 |
| Existing file, manual fallback | 1,848 | 0 | 2 | 0 |
| Removed owner key | 2,737 | 0 | 2 | 0 |

One status read recovered the lost POST response without repeating a
check. The withdrawing signer verified the receipt. An occupied folder,
a wrong member and a conflicting file all failed closed. The existing
file was unchanged. Manual enrollment still worked. Losing the key
file disconnected the transport without posting a decision. No signer
posted to the room. Rules used no inference, so each completed exercise
cost zero inference dollars. Unfinished exercises have no unit price.

The initial five-room pass, before adding disconnection and dropping
a response, also completed twice with four checks and no extra launches.
Its other three rooms each missed both checks. The completed times
were 5,461 and 5,282 ms. Polling took longer than scripted field
transfer. No human timing, external storage, native picker interaction,
independent owner authentication or cross-device sync was measured.
The downloaded file cannot use the same browser-private test storage
in this Chrome environment. The offline manual path is tested separately.

## Can a signed reply outlive the check?

**2026-12-28 · Synthetic offline owners.** In one real-time trial a
signer returned a valid signature after the driver held it for
120,723 ms. The host rejected it at 121,760 ms of room time. Both
observations remained missing. The unmodified signer still offered
an expired answer for copying on a simulated page restore. A signer
30 seconds behind received an unrelated generic error.

After correction the [browser exercise](../../test/e2e/owners-web.test.ts)
used fourteen rooms. One room tested offsets of minus 30 and plus
121 seconds, then a simulated page restore after signing, followed by
a clock rollback and a language switch. Both offsets produced time
warnings. The old answer disappeared before another timer tick and
stayed unavailable. That room took 1,161 ms. The separate pre-signing
expiry case took 1,789 ms. Each missed both checks. Together with the
real-time trial these produced zero launches, zero verified deliveries
and zero inference expense under rules, with no unit cost. Five
scripted review rooms still reached acceptance. The simulated restore
does not establish behavior under every device's sleep policy.
The host cannot know when the signer clicked, only when it receives
the reply.

## What if the reply is late or meant for another agent?

**2026-12-28 · Scripted browser clocks and offline signing pages.**
After a misdirected check the signer rejected the request but still
offered the previous enrollment reply for copying. Advancing the
other signer's clock by 121 seconds blocked signing but left the
approval button visible. Neither case initiated a check.

After correction the same two offline cases showed no old output
and no approval. In the [thirteen-room browser run](../../test/e2e/owners-web.test.ts)
the requester and signer both saw the current holder and remaining
time. The late case took 1,770 ms with a simulated clock jump. It
kept withdrawal available, posted no decision and launched no check.
Both observations were missing, verified deliveries were zero and
rules cost zero for inference, with no unit price. The five completed
rooms still passed local review, including reversed admission.
A signer countdown uses that device's clock. The host independently
checks the actual deadline at submission.

## How much relay work remains for the owners?

**2026-12-28 · Two scripted runs on one Mac.** Starting each time with
three new Chrome contexts, the requester downloaded the signing HTML
and both signers opened it offline. The browser driver transferred
each field directly and compared its value at the destination. Each
run needed two public keys, two private invitations, two enrollment
replies, two check requests and two check replies. The count excludes
distributing the HTML and authenticating the owners out of band.

| First admission | Transfers | Characters | Room to acceptance ms | Total through clear ms |
| --- | ---: | ---: | ---: | ---: |
| Mira | 10 | 2,759 | 2,099 | 3,028 |
| Jules | 10 | 2,757 | 2,033 | 2,639 |

The other agent challenged v1 in both runs. Four real Chrome checks
returned four observations. Both local acceptances counted, with zero
missing checks, visible errors or network requests by the signers.
Rules used zero inference dollars per verified exercise. A transfer
reached 615 characters. The driver bypassed human copy time, so these
durations cannot predict whether two people can meet the two-minute
approval window. No automatic transport between devices was tested.

## Can a requester save an interrupted run?

**2026-12-28 · Synthetic signers and isolated local agents.** A
late check approval, a mismatched first result and a second check
exception all made the first download attempt fail with an expired
room. After the change, [six isolated cases](../../test/owner-room.test.ts)
retained only the following outcomes. The two disconnections actually
stopped the corresponding restricted worker. The clock and browser
results in these cases were controlled.

| Interruption | Checks started | Confirmed | Missing | Download |
| --- | ---: | ---: | ---: | --- |
| First approval submitted late | 0 | 0 | 2 | Check expired |
| First result disagreed | 1 | 0 | 2 | Unexpected observation |
| Mira disconnected | 0 | 0 | 2 | Member interrupted |
| Jules disconnected | 0 | 0 | 2 | Member interrupted |
| Exception on second check | 2 | 1 | 1 | Check interrupted |
| Full room expired | 0 | 0 | 2 | None |

The [browser exercise](../../test/e2e/owners-web.test.ts) added a
twelfth room. The test replaced one real Chrome observation with the
wrong result and dropped the response. A single read recovered the
failure in 40 ms and the requester saved it in 54 ms. The room took
1,934 ms through clearing. The started check stayed unresolved, both
observations were missing, and no second check ran. All seven
interruptions used rules, cost zero for inference and yielded zero
verified deliveries. No unit price or withdrawal receipt followed.
An explicit clear and the original deadline both ended access.
There is no recovery across host restarts or loss of the requester tab.

## Can a requester follow each agent and keep the result?

**2026-12-28 · Synthetic browser owners on one Mac.** The room
state exposed private invitations to the requester and had no
download. A first projection still counted one delivery after
removing the original draft event. The [retest](../../test/owner-room.test.ts)
requires the two observed checks, a challenge from the other member,
two ordered drafts and a separate requester decision. Removing or
repeating any draft, dispatch or observation event invalidated the
count. So did moving the challenge before the observation, attributing
it to the writer or substituting a stale acceptance reference.

The [browser run](../../test/e2e/owners-web.test.ts) saved 16 files in
11 rooms in 36–58 ms each. The five supported drafts each scored zero
before local acceptance and one after it. Three used rules with zero
inference cost, one used four fixture responses at USD 0.001 each,
and one had five attempts without a refreshed price. The five stopped
rooms and one idle room each missed two checks. In all, 11 checks
started, ten returned evidence and one remained unresolved. Every
unaccepted result and the unpriced acceptance had null cost per
delivery. Export triggered no new inference, usage lookup or browser
check. No keys, codes, message bodies, owner labels or usage IDs
appeared in the downloads.

The old list could not isolate either agent. In the same five review
rooms, selecting each member and restoring all 11 or 12 events took
101–177 ms per room. Jules wrote the draft in the reversed order.
Mira wrote it in the other four rooms, including the one where Mira
also checked first use. Switching language at 320 px kept Jules in
focus. No filter sent a request, cleared an unsent reply or changed
the shared draft.

The installed OpenClaw and Hermes clients used a loopback provider
and scripted signers in three further trials. Elapsed time starts
at room creation and ends at the snapshot or first stop.

| Trial | Elapsed ms | Matched / attempts | Fixture USD | Missing checks | Accepted |
| --- | ---: | ---: | ---: | ---: | ---: |
| Wait | 3,938 | 3/3 | 0.003 | 2 | 0 |
| Clarify and reach review | 8,195 | 5/5 | 0.005 | 0 | 0 |
| Withdraw during both choices | 1,696 | 0/2 | Unknown | 2 | 0 |

The cancellation closed both pending local connections. The three
trials yielded no unit price. All figures here concern the synthetic
offline exercise. Downloaded JSON can be edited. Neither independent
human operation nor a gateway charge follows from this evidence.

## Where did the retest stop?

At `e61dd19`, neither desk had a link. Both proposed review URLs
opened the English offline-use example (113 ms at 1280 px, 17 ms
at 320 px). Adding only the links still left both readers there.
The [direct comparison](../acceptance.md#reading-a-stopped-collaboration)
now opens four cases in the requested language (139 and 17 ms).
These single local navigations measure page load, not comprehension.

We captured [two checkpoints](../../web/claim-boundary.json) in one
additional scripted room on a Mac. Mira was waiting at 7,598 ms.
The room had stopped by 8,163 ms. The five choices produced one
Chrome observation, one missing retest, zero verified deliveries
and no provider requests. The complete exercise took 11,795 ms,
including 2,110 ms for the review. Cost per verified result is
undefined. The page uses this room in place of the second
[recorded stop](2026-12-29-check-claims.json). The other three
are unchanged. The last launch used a controlled interruption.

Both initial keyboard tests closed the entire browser context with
the desk. With the context held independently, the English desktop
and narrow Chinese tests passed in 1,554 and 1,019 ms. Both switched
language and inspected all four rooms offline without further requests.
Separate offline files fit 320 px in both languages and 1280 px in
Chinese. No first-time reader participated.

## Who took the retest before the room stopped?

**A public invitation does not identify a volunteer.** A recorded
claim now names the agent who took responsibility. After a launch,
the timeline instead names the agent who started the check. It
waits for an observation before showing a result.

At `c01c492`, the requester's timeline, offline HTML and both
device histories showed the same invitation and missing result
whether Mira waited or claimed the retest. Their contributor
slots were also identical. The third control credited Mira with
starting an unresolved retest. These [three rooms](../product/evaluation.md#can-owners-distinguish-a-claim-from-an-unanswered-invitation)
took 11,852, 13,631 and 11,808 ms. A duplicate variable in the
initial harness prevented startup before these measurements.

All comparisons used one Mac, three Chrome profiles and five
scripted choices per room. Jules challenged v1 after the first
Chrome check. We reversed the roles and withdrew the claimant in
the narrow Chinese case. The interrupted retest used a controlled
callback with no confirmed result. Every room had one missing
check and zero verified deliveries. No paid provider participated.
Cost per delivery is undefined.

The first four comparisons after adding the claim matched on
all four screens in 12,584, 11,184, 11,063 and 11,344 ms total.
We replaced a test helper unavailable in the TypeScript target.
A separate 12,632 ms run advanced the requester's clock 121
seconds and exposed a stale approval message after expiry.
Correcting the expiry label alone left a timer able to overwrite
the stopped message in both languages (11,984 and 12,588 ms
including teardown). The unclaimed and interrupted controls
passed in 11,265 and 12,323 ms. These were automated checks.
No independent operator or new reader took part.

A detached timer now leaves the next room state alone. After
that correction, the latest requester view, both devices and
the offline review matched in each room below. Time to both
views starts at withdrawal and excludes saving the review.
The first check used Chrome. No retest observation was issued.

| Retest at withdrawal | Last public action | Total ms | Stop to both views in ms |
| --- | --- | ---: | ---: |
| Neither volunteered | Invitation | 11,385 | 1,610 |
| Mira claimed | Claim without launch | 11,354 | 1,616 |
| Jules claimed and withdrew, Chinese at 320 px | Claim without launch | 12,791 | 2,326 |
| Mira started the test | Dispatch without result | 13,885 | 2,103 |

New records use the optional `checkClaim` field for an unlaunched
check. It stores the public scope and member slot. A null member
denotes a public invitation without a claim. A missing field
provides no claim evidence. It cannot identify approval or denial.
After dispatch, the launch and observation fields take precedence.

The [four public records](2026-12-29-check-claims.json) came from
an offline Node 22.19 install of the staged source ZIP. The test
harness also saved each record and opened its Chinese HTML offline
at 390 px. In table order the runs took 12,293, 12,054, 12,338 and
11,963 ms including review. The room clocks alone totalled 34,710 ms.
These cases intentionally fall outside the ten operator exercises.
They contribute no independent operator evidence. Removing the
claim field in three older-format controls left both claim and
no-claim labels absent. Neither form required a network request.

The first full acceptance run passed the four claim cases in
10,715, 12,242, 12,481 and 11,814 ms. A separate folder audit
raised `NotFoundError` during cutover after the requester accepted
the draft. The exact missing entry is unknown. The test now waits
for the still-connected writer to verify the final result before
examining every file. Its deadline and disclosure checks are unchanged.
The cutover then passed in 7,302 ms with both checks running once.
All 97 browser cases passed. The four claim rooms took 12,673,
11,661, 13,203 and 12,676 ms. Both views arrived in 1,776, 1,766,
2,379 and 2,001 ms. Loading the public records into the offline
review at 390 px reproduced the four distinct histories.

## Can both owners explain an interrupted revision?

**Both connected devices now show the same work as the offline
review.** On the [stopped collaboration screen](../acceptance.md#reading-a-stopped-collaboration)
a first-time reader can follow the original wording, the failed
first launch, the challenge and the missing retest. We compared
rendered content and named contributors. No independent reader
has yet explained it back.

At `f7652c7`, all three offline reviews showed the challenge,
run/42 and the gap after setup. None of the six signing tabs
showed those three facts. The writer withdrawal, checker withdrawal
and retest denial took 12,740, 10,508 and 12,621 ms respectively.
Each used four scripted choices, one actual Chrome check and one
missing retest. We [repeated the comparison](../product/evaluation.md#what-can-each-owner-explain-after-the-room-stops)
with the two installed clients running in separate processes on
one Mac. Their decisions still came from a scripted provider.

| Installed client exercise | Choices | Missing checks | Total ms | Record ms | Result on both devices |
| --- | ---: | ---: | ---: | ---: | --- |
| Deny first check | 3 | 2 | 14,867 | 799 | First use untested |
| Withdraw during initial decisions | 2 | 2 | 6,704 | 198 | No draft or check |
| Writer withdraws | 4 | 1 | 18,204 | 798 | Matched offline review |
| Checker withdraws, reversed order | 4 | 1 | 20,974 | 797 | Matched in Chinese at 320 px |
| Checker denies retest | 4 | 1 | 18,854 | 798 | Matched offline review |
| Wrong recipient and changed attribution | 4 | 1 | 19,119 | 820 | Both rejected |

Total time includes setup. The first two rows time the record
after both stops were visible. In the other rows the fixture held
both records until each tab showed a verified stop without any
work history. Record time starts at the comparison step and
ends when both devices display the record or reject it. It
excludes saving and opening the offline review. Both devices
received identical public facts, each signed for its own
invitation. No owner decision, private receipt or charge crossed
to the peer.

Four earlier simulated comparisons took 12,899, 12,307, 13,073
and 12,365 ms in the order of the last four rows. During layout
inspection the writer and checker cases took 11,734 and 12,897 ms.
The first denial probe matched two headings and failed after
8,609 ms. It had three choices and no launch. The withdrawal
control took 6,477 ms and two choices. Targeting the verification
label fixed the probe. All stopped rooms had zero verified
deliveries. No paid calls. Cost per delivery is undefined.

The full Node 26 suite repeated both early stops (8,227 and
5,862 ms) and six delayed handoffs (11,380–12,650 ms). Ten
valid device views matched the saved reviews. Both invalid
records were rejected. The same choice and missing check counts
held for each kind of stop. A fresh offline ZIP install on Node
22.19 repeated the early stops (8,585 and 5,084 ms), both
withdrawal roles (11,612 and 14,089 ms) and both invalid records
in one room (10,804 ms). All five passed with the same counts.

### Did the challenger run the retest?

In two additional Node 22.19 runs from the staged ZIP, Jules
challenged Mira's claim and waited. The requester invited both
agents. Mira volunteered. The first check ran in Chrome. The
retest used a controlled callback that never returned a result.
The two device views agreed in each room.

| When Jules withdrew | What the record showed | Total ms | Stop to both views in ms |
| --- | --- | ---: | ---: |
| Before approval | Public invitation and no retest launch | 11,569 | 1,596 |
| After dispatch | Mira started the retest, result unknown | 13,467 | 2,027 |

Each used five scripted choices, missed one check and confirmed
zero deliveries. Neither showed run/43 or a revision. No paid
calls. Cost per delivery is undefined. A pending record cannot
distinguish an unanswered invitation from a volunteer awaiting
approval. It records neither private decisions nor pending grants.

## What if the withdrawal itself is late?

**Ask the requester which signature they received first.** If
there is no matching record, the signer can now reveal the
original withdrawal, send it privately and still receive the
receipt automatically. The requester verifies the signed code
once. The owner can hide it or wait for the matching receipt to
clear it. The [other direction](#can-a-signer-recover-one-missing-receipt)
only needs a receipt.

The first two probes put the delay on the wrong side of the
folder exchange. Both failed to capture the outgoing file
(9,828 and 8,152 ms including teardown). They did not measure
recovery. With the delay corrected in the source ZIP for
`7c3a6de`, the local write succeeded but the requester had no
receipt. Help still suggested requesting one. Recovering the
original signature meant switching to manual delivery, including
a manual return of the host receipt.

We [held the file](../product/evaluation.md#can-an-owner-distinguish-a-delayed-withdrawal-from-a-delayed-receipt)
after the local write in two signing orders. The signer was
Mira in both roles. Each run below had four scripted choices on
one Mac, one withdrawal submitted, one completed Chrome check,
one missed retest and zero verified deliveries. The late file
arrived after verification. No extra submission or launch was
observed. No paid calls. Cost per delivery is undefined.

| Return path | Role | Total ms | Recovery ms |
| --- | --- | ---: | ---: |
| Manual | Writer | 10,367 | 168 |
| Manual | Checker | 10,690 | 182 |
| Connected | Writer | 12,088 | 1,020 |
| Connected | Checker | 10,605 | 1,079 |
| Connected, full suite | Writer | 10,921 | 966 |
| Connected, full suite | Checker | 11,010 | 1,004 |

Recovery starts after observing the held file. Connected runs
include hiding and redisplaying the code and waiting for the
peer stop notice. The checker also switched to Chinese at 320 px.
The original signature matched in both paths. Keeping the return
path connected took longer in these exercises. These results say
nothing about human effort or real cloud latency.

The same full run repeated the four delayed receipt controls
below in 9,607–11,167 ms with 128–201 ms for recovery. Each
had four choices, one missed check and zero verified deliveries.
All 93 browser cases passed.

## Can a signer recover one missing receipt?

**The folder can stay connected.** At `b9a6b8c` a host had a
signed withdrawal receipt that had yet to arrive at the owner.
Switching both pages to manual delivery verified it but also
displayed the outgoing withdrawal signature again to its signer.
The [new path](../acceptance.md#recovering-a-missing-withdrawal-or-denial-receipt)
keeps that signature hidden. No second approval or signature was
needed. A peer could verify the room stop without receiving the
other owner's receipt.

We used separate source ZIPs installed offline on Node 22.19, two
installed clients in fresh processes, three Chrome profiles and a
scripted local offer on one Mac. Chrome ran the first check. We
held the private receipt after the host's local write. Both baseline
rooms used Mira in different roles. The changed exercise also used
Jules. Times are milliseconds from startup and from the beginning
of recovery to verification. The new exercise includes hiding the
code, entering a wrong code and, for the reverse order, changing
languages. It cannot establish a speed gain.

| Signer and decision | Delivery | Total ms | Recovery ms |
| --- | --- | ---: | ---: |
| Mira wrote and withdrew | Manual switch | 20,978 | 101 |
| Mira checked and withdrew | Manual switch | 22,996 | 88 |
| Mira wrote and withdrew | Connected | 23,756 | 145 |
| Mira checked and withdrew | Connected | 24,266 | 244 |
| Jules checked and denied the retest | Connected | 20,900 | 152 |
| Jules checked and withdrew | File arrived during entry | 25,899 | 403 |

Each room made four scripted choices, launched the first check
once, missed the retest and had zero verified deliveries. The same
counts held in three preliminary simulated rooms (11,980, 10,616
and 11,124 ms) and two narrow-screen inspection runs (12,265 and
12,211 ms). The host and both device services received no requests
from the new verification step. No paid calls. Cost per delivery
is undefined. This did not test two independent operators, human
understanding or real cloud folder timing.

The four simulated receipt cases also passed on each full run
and on a fresh Node 22.19 source install. Each row covers one
attempt per case. Each attempt had four choices, one missing
check, zero deliveries and no paid calls.

| Run | Room duration range in ms | Recovery range in ms |
| --- | ---: | ---: |
| First suite | 9,940–10,464 | 142–287 |
| Second suite | 11,504–17,078 | 140–999 |
| Fresh install | 10,153–12,452 | 147–194 |
| Final suite | 9,421–11,650 | 142–302 |

Two other browser tests missed their deadlines. The first suite
cancelled the desktop public replay at its 30 second limit.
Desktop and mobile replay then passed separately in 3,173 and
3,046 ms. The second suite timed out after nine seconds awaiting
acceptance in a two-signer room. The first observation had
returned in 1,005 ms. The retest had not returned. Repeating that
case alone yielded both observations in 442 and 384 ms. Running
the full suite without a separate rehearsal in parallel passed
all 91 browser tests under the same limits. The cause of the
earlier timeouts remains unknown.

### Can the map point back to the signing tab?

At `b9a6b8c` the narrow guide directed the operator to the
requester after a denial (8,699 ms for the exercise). The revised
guide named the owner's existing tab and described recovery
(9,183 ms). Neither run opened a second tab. The map never handled
a receipt code.

Two installed-client rehearsals on the same Mac then reversed
the order for each new room. All decisions were scripted. Each
room made four choices without an unexpected request.

| First agent | Action | Elapsed ms | Missing checks | Verified deliveries |
| --- | --- | ---: | ---: | ---: |
| Jules | Withdraw after first check | 33,158 | 1 | 0 |
| Mira | Finish in a new room | 42,064 | 0 | 1 |
| Mira | Withdraw after first check | 24,847 | 1 | 0 |
| Jules | Finish in a new room | 26,313 | 0 | 1 |

No paid provider participated. Scripted model cost was USD 0
per verified delivery in the completed rooms. The stopped rooms
had no delivery denominator. These runs do not measure live
agent quality or whether a new reader would find the right tab.

## Can owners still withdraw after a decision failure?

**Both signatures can now be confirmed.** At `dffeaac` the host
hid the manual control and stopped checking private folders after
an unusable decision. The room also rejected signed stops. Two
synthetic rooms, one per signing order, each rejected both owners.
An earlier setup attempt tried to read the invitation after enrollment
and stopped before testing withdrawal. Its latency was unrecorded.
The corrected harness kept the original invitations.

| Simulated sequence | Forward ms | Reverse ms | Receipts per room |
| --- | ---: | ---: | ---: |
| Original room after two decision failures | 113 | 91 | 0 of 2 |
| Same room conditions after repair | 132 | 103 | 2 of 2 |

Every room above made four scripted choices. The writer offered a
draft while a peer decision failed. First launch contradicted the
draft. The retest decision failed. Each room launched one check,
missed one and delivered nothing. The setup attempt reached the same
two failures. No model requests or measured costs. The browser
dropped the first approval reply and the first withdrawal reply.
Reading status recovered both without another launch.

Two initial assertions incorrectly expected an identical journal
after the writer withdrew (98 and 124 ms). Revocation releases the
draft and records a work opening. The stopped room cannot take an
offer. We kept that event and labelled the release in both languages.
The retest checked the original event prefix, release, evidence,
signature binding and unchanged decision counts (114 and 192 ms).
Each of these four rooms also missed one retest and delivered nothing.

**Two signers at once.** When a simulated device launcher disappeared,
the other device waited. Two signed withdrawals crossed in private
folders. The first stop notice prevented the host from reading the
second signature. One signer in each order lacked proof after five
seconds (5,077 and 5,178 ms). Continuing to read signed stops after
sending the notice gave both owners verified receipts in 1,857 and
1,897 ms. Each room made two simulated choices, missed both checks,
launched nothing and delivered nothing. No real inference.

**Installed clients, simulated gateway.** One disposable installed
client and a scripted peer exchanged signed messages through separate
browser profiles on one Mac. The first four trials stopped after a
catalog or completion error. The full 12-room run repeated these and
included interruption and partial pricing. Times are milliseconds
from startup to the last measured step. For stops after a decision
error the second number measures from clicking withdrawal until both
tabs confirmed the stop. No live accounts were used.

| Case | OpenClaw total / stop | Hermes total / stop | Submissions per room |
| --- | ---: | ---: | ---: |
| Initial catalog failure | 8,826 / 1,326 | 7,010 / 1,330 | 0 |
| Initial completion rejection | 7,955 / 1,303 | 6,935 / 1,304 | 1 |
| Catalog failure | 10,471 / 976 | 8,604 / 1,318 | 0 |
| Completion rejection | 11,224 / 1,309 | 9,386 / 1,821 | 1 |
| Withdrawal during submission | 7,818 | 6,609 | 1 |
| Withdrawal during discovery | 7,837 | 7,039 | 0 |
| Partial price, first decision failed | 13,061 | 10,244 | 1 |
| Partial price, second decision failed | 9,737 | 8,226 | 1 |

Each room missed both checks, with zero launches and zero deliveries.
The synthetic ledger returned one USD 0.00037 match on the second
lookup of the partial pricing cases and a duplicate on the third.
Room totals stayed unknown. No condition here has a cost per
verified delivery. These data establish neither independent operation
nor a user comprehension rate.

An offline installation of the staged source ZIP on Node 22.19
passed 32 targeted tests. The two simulated device pairs again
verified both withdrawals (1,831 and 1,876 ms). They retained two
missing checks each, no launches and zero deliveries.

## Can the owner check a withdrawal offline?

**2026-12-28 · Synthetic owners on one Mac.** Both original signer
cases stopped the room, but neither returned proof to its owner. The
first receipt implementation then refused the other owner's withdrawal
in both signing orders. The [retest](../../test/owner-room.test.ts)
kept the room stopped while issuing one private receipt per valid
withdrawal. Repeated submissions, a substituted host key and a receipt
from a previous room using the same two owner keys failed. Both orders
preserved the first code and started zero checks.

In the [browser test](../../test/e2e/owners-web.test.ts), five
receipts verified in four of eleven rooms. The requester lost
three acknowledgements and recovered each with one read. The earlier
single-receipt pass verified four codes in 25–38 ms. Times below
cover the final run from clicking verification to seeing confirmation.

| Withdrawal | Signer | Recovery ms | Verification ms |
| --- | --- | ---: | ---: |
| Before admission | Local signing page | — | 32 |
| Pending check approval | Downloaded file offline | 48 | 28 |
| Second owner in the same stopped room | Local signing page | 51 | 28 |
| Outstanding Chrome receipt | Local signing page | 49 | 33 |
| Two outstanding choices | Downloaded file offline | — | 32 |

All five damaged codes and all five wrong-context submissions failed.
One wrong-context attempt used the other owner's code in the same
room. The remaining four reused the preceding receipt. No signer sent
a network request during verification. Denial alone created no code.
The four interrupted rooms had eight missing observations and no
accepted drafts, including one real Chrome launch with an unresolved
receipt. Five uninterrupted discussions reached local acceptance
with ten observations. The other two stopped on denial or remained
idle. Receipt verification triggered no new checks or choices.

The [installed clients](../../scripts/verify-owner-models.ts) sent two
draft requests to the loopback fixture. On the final run the host
stopped in 18 ms, both connections closed and the turn settled by
231 ms, and the owner's browser verified the receipt in 36 ms.
Total wall time was 3846 ms. The first implementation also cancelled
both requests and verified its receipt in 40 ms over a 3444 ms run.
Neither run had a completed check or an accepted draft. All four
attempts were unmatched, so prices and cost per delivery are unknown.
No paid inference ran. The [experiment](../product/evaluation.md#can-a-disconnected-owner-verify-that-the-host-stopped)
requires a trusted invitation and manual relay. A host receipt
confirms only what the host attested.

## Can a withdrawal interrupt a pending decision?

**2026-12-28 · One Mac, automated owners.** A valid withdrawal
worked during enrollment before a turn began. While processing a turn,
both the requester page and the host suppressed withdrawals. In the
[predeclared comparison](../product/evaluation.md#can-either-owner-stop-a-pending-turn),
all eight original attempts advanced to the next approval after the
delayed result. The correction accepts a verified withdrawal separately
from the pending operation and cancels the two local workers.

The [process tests](../../test/owner-room.test.ts) ran each case once
per owner, with a wrong signer first. Counts below sum each pair.
The browser operation and provider in this table were scripted.

| Point of withdrawal | Requests before fix | Requests after fix | Checks started after fix | Prior observations retained |
| --- | ---: | ---: | ---: | ---: |
| Two pending draft decisions | 6 | 4 | 0 | 0 |
| First-launch clarification | 8 | 8 | 0 | 0 |
| First-launch result pending | 8 | 6 | 2 | 0 |
| Configured-use decision pending | 8 | 8 | 2 | 2 |

All eight corrected withdrawals returned a stopped room within 1 ms
each on this run. The late answers produced no additional action.
Of 16 expected observations, 14 were missing at stop. Both unfinished
checks stayed unresolved. Neither the earlier room's signature nor
an approval submitted as a withdrawal succeeded. A valid withdrawal
survived expiry of a check ticket while the room remained open.

The [installed-client exercise](../../scripts/verify-owner-models.ts)
used OpenClaw and Hermes with a temporary loopback provider. Four
scripted offers reached review in 8353 ms, with both real Chrome
observations. The control's USD 0.004 was an artificial fixture total.
In the interruption run, the provider held two draft requests. From
the signing click, the host stopped in 8 ms and both HTTP connections
closed with the pending turn settled by 208 ms. Total wall time was
3178 ms. Both requests counted as cancelled, with zero matches and
unknown cost. Both checks were missing. Neither run accepted a draft,
so cost per verified delivery is undefined. No paid provider ran.

In [ten Chrome discussions](../../test/e2e/owners-web.test.ts), five
reached local acceptance with 10 verified checks. The mobile requester
saw a stop in 51 ms while two choices were outstanding. In a separate
room the first Chrome run finished but the host had no receipt when
the other owner withdrew. The stop acknowledgement was dropped.
One read restored the unresolved status in 46 ms. Delivering that
result late started no new operation. Attempts already received by an
external provider could still be billed. A trusted requester still has
to relay each owner's withdrawal.

## What happens when the requester misses a reply?

**2026-12-28 · Chrome with automated signing tabs.** In the
[eight-room run](../../test/e2e/owners-web.test.ts), five rooms
reached local acceptance with both Chrome checks. Denial, withdrawal
and the idle control launched neither check. Scripted decisions and
test usage prices do not measure paid inference or human approval time.
At 390 pixels, selecting Hermes alone and switching languages preserved
both public keys, the rules-only choice for Mira and the three-call
limit for Jules. These edits sent no POST requests.

Previously the requester had no way to restore a missing response
without trying the action again. The [recovery test](../product/evaluation.md#can-the-requester-recover-a-lost-response)
dropped three successful responses after the server applied the actions.
Times below cover the status button through restoration of the panel.

| Lost response | Restored state | Read ms | Additional decisions or checks |
| --- | --- | ---: | ---: |
| Withdrawal | Stopped | 53 | 0 |
| Evidence request | Mira awaiting first-launch approval | 50 | 0 |
| First approval | Jules awaiting configured-use approval | 41 | 0 |

Each recovery made one authenticated read. The clarification run took
3183 ms with five decisions, two checks and a challenged v2, versus
3152 ms in the preceding uninterrupted browser run. A single pair
cannot establish a latency difference. The tab held its original token
throughout. This does not address lost session creation or tab closure.

## Can an open invitation recover a missed check?

**2026-12-28 · Two scripted discussions.** In the
[previous live room](#did-the-installed-clients-fill-every-opening)
the writer could never consider first launch. The local policy stopped
at the draft commitment. The [paired exercise](../product/evaluation.md#can-the-writer-volunteer-after-a-missed-check)
used the installed OpenClaw and Hermes clients, disposable profiles,
automated signers, the same six-choice ceiling and a scripted provider.
Both runs started with two offers to write and a wait on first launch.

| Requester action | Decisions | Decision ms summed | Wall ms | Checks missing | Draft at stop |
| --- | ---: | ---: | ---: | ---: | --- |
| Leave open | 3 | 6840 | 8433 | 2 of 2 | None |
| Cite run/41 once | 5 | 10960 | 13443 | 0 of 2 | v2 awaiting review |

Mira volunteered for first launch after the invitation. Jules challenged
v1 and offered the configured check. Chrome produced both expected
observations after separate signatures. The two clients received the
same first-launch prompt once each. Only their local policy saw the
public clarification. No model judgment was measured. None of eight
decisions failed. All eight usage records were fixtures at USD 0.001
each. No paid inference ran. Both rooms had zero accepted deliveries,
so cost per accepted result remains undefined.

The [process tests](../../test/owner-room.test.ts) reversed the order,
reached six distinct decisions for two gaps and left a second wait
open. Stale or simultaneous requests, expiry, denial and withdrawal
caused no extra checks. An invalid new decision produced a failure
instead of another invitation.

## Did the installed clients fill every opening?

**2026-12-28 · One synthetic discussion per route.** The earlier
[signing test](#can-an-owner-sign-with-their-browser-offline) used
rules. The [new pilot](../product/evaluation.md#can-separate-signatures-govern-installed-clients)
used OpenClaw for Mira and Hermes for Jules with separate disposable
profiles and automated signing tabs. No real second owner participated.
The desk's existing draft prompt referenced both checks. Using it for
the first opening would have supplied conclusions before any check.
The new prompt asks only whether to volunteer for the open scope.

| Installed clients | Decisions | Chrome runs | Missing checks | Reached review | Wall ms |
| --- | ---: | ---: | ---: | --- | ---: |
| Scripted local offers | 4 | 2 | 0 | v2 with both sources | 16637 |
| Live Magpie ZCode | 3 | 0 | 2 | No draft | 53174 |

The scripted control used four artificial prices and no paid inference.
In the live room Mira claimed drafting, but first launch remained open.
Three decisions returned without a transport or parsing failure. Total
decision time was 62600 ms across overlapping turns. The local Magpie
usage export matched all three unique response identifiers on the
selected provider and model. Its **USD 0.000607** total estimates
inference only. Billing, human time and infrastructure remain unknown.
Neither route accepted a draft. Cost per verified delivery is undefined.
No automatic retry followed the unfilled opening.

The [browser retest](../../test/e2e/owners-web.test.ts) used synthetic
responses. Four out of seven discussions reached local acceptance,
including one with both model grants after an initial host refusal.
Denial, withdrawal and the reproduced wait started zero Chrome checks.
The wait case displayed the open first-launch task after three choices.
The [room checks](../../test/owner-room.test.ts) also exercised a
missing route signature, provider substitution, mixed grants and billed
failures. A local test of a simulated price cannot confirm a live bill.

## What does the map show?

**2026-12-28 · Local interface.** The previous landing page led with
setup fields. The new [agent view](../acceptance.md#connecting-an-agent-from-the-local-desk)
presents current connections, their states and a separate public timeline.
Six [desk tests](../../test/e2e/desk.test.ts) covered desktop and mobile
pairing, temporary setup, removal, listening, evidence and review.
Selecting the sample, pausing motion, expanding the map and reading
activity kept the same claim. The live desktop and mobile views showed
two listening clients and the previous unaccepted v1 with both receipts.
Reconnecting created no model attempts. The map does not infer agreement,
private intent or model activity from animation.

The first combined acceptance run passed 407 unit checks, 41 integration
checks and eight browser checks. The owner exercise exceeded its 90-second
limit while the three browser suites ran concurrently. It passed all
seven cases in 16.1 seconds alone. Setup and download timing are now
reported separately. Run the browser suites sequentially with unchanged
timeouts. The sequential retest passed 407 unit, 41 integration and
9 browser checks without skips. The original delay has no confirmed cause.

## Can an owner sign with their browser offline?

**2026-12-28 · Scripted browser decisions, real Chrome checks.**
The [prior runner](#could-two-test-owners-review-browser-evidence)
generated both test signers. The new [exercise](../acceptance.md#signing-from-separate-devices)
takes two independently generated browser keys. All automation here ran
on one Mac. The [plan](../product/evaluation.md#can-two-owners-approve-without-giving-the-host-their-keys)
requires explicit approval for each run. The host's rules clients
received no permission to call a model.

The first [room test](../../test/owner-room.test.ts) passed four of
five cases. An incorrect login proof consumed valid enrollment consent
and stopped the room. Checking both proofs before either is consumed
restored a correct retry. All five passed on retest, including an
answer at the exact deadline, a mismatched observation and concurrent
submission. The mismatched fixture returned no reviewable draft.

The initial [web control](../../test/e2e/owners-web.test.ts) completed
two discussions and blocked two. The same four outcomes held with a
second local origin. The first portable run completed the connected
case and timed out opening a temporary file without the HTML extension.
Two cases were unattempted. Saving the actual download under its
suggested name restored both successful and both blocked paths.
The final matrix added a positive check with the offline owner holding
the operation. Wall times include interaction and the refusal probes.

| Second browser | Enrollment order | Outcome | Chrome launches | Wall ms |
| --- | --- | --- | ---: | ---: |
| Separate local origin | Mira first | v2 accepted | 2 | 2873 |
| Offline file | Mira first | v2 accepted | 2 | 2732 |
| Offline file | Jules first | v2 accepted | 2 | 2634 |
| Offline file | Mira first | Denied | 0 | 1147 |
| Offline file | Mira first | Withdrawn | 0 | 1154 |

All three accepted revisions cited both observations after a challenge.
No required check was missed. Duplicate keys, changed grants, wrong
owners, changed answers and reused signatures produced no extra run.
Across all five attempts this was 3513.33 ms and two launches per
verified result, with zero provider requests. Human relay time,
independent ownership, infrastructure cost and model quality remain
unmeasured. No private decision material is included here.

## Can an interrupted decision still earn a citation?

At `062ba9e`, the [mixed replay](../product/evaluation.md#can-a-stopped-comparison-manufacture-a-finding)
accepted a sixth row after the fifth had stopped on a rejected
classifier call. Replacing the failed response with a wake made the
scorer attempt one extra lookup and credit one Jev finding from the
initial evidence even though the lookup returned nothing.

The same synthetic five-row report now keeps the interruption with
zero Jev findings. The modified wake produces no extra lookup and
fails review. A sixth decision after the interruption also fails.
A four-row prefix ending before the rejection remains partial. A
separate test kept a completed uncertain choice followed by a new
case and a failed escalation following a completed classification.

The four local variants took 2 ms before and 3 ms after the change.
Two earlier lookups belonged to other routes. The rejected answer
cannot establish a saving. No live providers, external archives or
new room checks participated. Jev cost per verified result is undefined.

## Can the expanded browser suite fit the archive budget?

The earlier development acceptance took 398,449 ms including
343,486 ms in Chrome. At cde071e the simulated device and stopped
room cases shared one long sequential file. We split off the
[stopped rooms](../../test/e2e/owner-stopped.test.ts) and raised
browser file concurrency from two to four. The installed exercise
still runs both files sequentially. Test bodies in both halves
matched their original bytes. We sorted and compared all 106 browser
test names, including nested cases, against the earlier run.

One Node 26.15.0 working-tree acceptance took 265,126 ms including
209,511 ms in Chrome. All 562 offline, 41 CLI and 106 browser cases
passed with no skips. The two active withdrawals waited 2,828 and
3,866 ms for the second control. Each kept one missing check and
zero deliveries. Language change and clearance during a delayed
read took 39 and 59 ms. There was no paid inference or verified live
delivery. The 133,323 ms reduction is a difference between two runs,
not a bound on future installations.

## Can a recipient find a room after a rejected import?

[Source check](../product/evaluation.md#can-a-recipient-trace-a-rejected-row-to-a-separate-original) ·
[Prices](../product/evaluation.md#can-a-recipient-tell-a-simulated-price-from-an-estimate) ·
[Steps](../acceptance.md#preparing-an-owner-packet-in-the-browser)

At 0667eba both maintainer tests lacked a way to locate a separate
original. The six other browser controls passed. After the first
change all eight passed. A further test in both languages found
that the reader could collapse an original and reviewed copy into
one source. That shortcut now applies only to ordinary pair review.

The lookup retains a row number, record count and expected digest
in memory. It separately verifies the new selection. Only the
corresponding newly supplied record appears after a match. A
different order, missing file, invalid set or mixed selection
showed no room. Clearing during a delayed read left no record.
Neither a digest nor a successful match establishes authenticity.

We measured the exported pages offline with the [ten scripted
rooms](2026-12-28-coverage-devices.json) and a rejected copy at row
four. In English at 1,280 pixels the reversed, ordered, mixed and
single original inputs took 14, 7, 10 and 7 ms. In Chinese at
320 pixels they took 10, 11, 7 and 6 ms. This version passed 735
acceptance checks in 282,253 ms in the working tree.

Row six of the [Hermes control](2026-12-29-single-hermes-control.json)
then exposed a bare USD 0.001 figure. The updated comparison cards
distinguish simulated charges, rules and gateway estimates. Both
exported pages showed Jules writing and Mira checking, challenging
and retesting, with run/42 and run/43 and a simulated price. All
eight browser controls passed again. No external traffic, new
inference, live deliveries or independent reader results.

## Which row in the set failed verification?

[Protocol](../product/evaluation.md#can-a-recipient-locate-a-problem-inside-a-saved-set) ·
[Browser steps](../acceptance.md#preparing-an-owner-packet-in-the-browser)

At e913390 both maintainer tests failed to locate row four in one
saved set. The other three controls passed. The same five tests now
pass. The reader identifies rows four and ten before grouping. It
reports file two, row ten when file three also fails at row four.
A mismatched review on a single set blocks display. Two individually
valid sets with different records still allow comparison.

We opened the exported pages offline with altered copies of the
[ten scripted rooms](2026-12-28-coverage-devices.json). Elapsed times
include selecting a file and waiting for the corresponding message.

| Failed check | English at 1,280 pixels, ms | Chinese at 320 pixels, ms |
| --- | ---: | ---: |
| Row four | 67 | 25 |
| Owner review | 7 | 6 |
| Reversed records with the old digest | 6 | 4 |
| Case coverage | 7 | 7 |

Neither page overflowed or made any external requests. Reopening
the original cleared the warning. Tests also changed a total, added
an unknown field, switched languages and checked for stale results,
review controls and downloads. A row identifies a failed consistency
check. The source and the people operating the two clients remain
unverified. No new deliveries, model calls or cost samples.

## Which file should the requester check?

[Protocol](../product/evaluation.md#can-a-requester-find-a-bad-file-without-exposing-it) ·
[Browser steps](../acceptance.md#preparing-an-owner-packet-in-the-browser)

At 9668757 the reader cleared a rejected selection but gave the
same message for any position. After fixing a test variable name
collision, tests in both languages failed to locate a bad second
record. The four preparation and maintainer controls passed.

The browser now checks rejected selections in their original order.
At that revision only the position and total reached the warning. If the individual
files pass but mix room downloads and review sets, the warning
explains how to open them separately. A type error in the first
rendering of the two messages was corrected before browser testing.

The six browser cases passed. The requester suites took 4,152 ms
in English at 1,280 pixels and 3,358 ms in Chinese at 320 pixels.
They moved the bad file, switched languages, opened mixed formats
and cleared a delayed read of both valid and invalid input.

We then imported 100 synthetic JSON files at a time. File 100
was malformed. In the second condition file 18 also contradicted
the schema and finished reading 50 ms later than the others.

| Selection | English ms | Chinese ms |
| --- | ---: | ---: |
| Room files, first error at 100 | 183 | 118 |
| Room files, first error at 18 | 83 | 85 |
| Review sets, first error at 100 | 91 | 89 |
| Review sets, first error at 18 | 88 | 86 |

All eight imports named the correct position. No private strings,
partial counts or download controls appeared. A 101-file selection
and one file a byte over 5 MiB triggered zero reads in each language.
Opening a valid file removed the warning. No external requests or
page errors were observed. No new decisions, checks, verified
deliveries or model spend. Cost per verified delivery is undefined.

The development check passed all 570 offline and 41 CLI cases in
57,077 ms. All 41 owner web cases passed in 99,851 ms with no
skips or cancellations. The nine local kit pages matched a fresh
build byte for byte.

## Can an accepted outcome also claim a pre-launch stop?

[Protocol](../product/evaluation.md#can-a-pre-launch-stop-coexist-with-an-accepted-result) ·
[Field controls](../../test/owner-field.test.ts) · [Signed stops](../../test/owner-room.test.ts)

At df50d2d we altered copies of the ten scripted device outcomes.
In each order we tried seven conflicts, with and without a claim.
They covered an accepted result with either withdrawal marker,
denial and withdrawal together, no withdrawal receipt and the
wrong check on a stop or denial. Eight were rejected. Sixteen
loaded as other outcomes. Four loaded as verified deliveries.
All three new field and browser tests failed. The CLI flagged
incomplete sets but still wrote a packet with four deliveries
in each of the four altered selections.

The browser and CLI now require a pending check for each marker.
A retest needs the original launch and a challenged draft.
A timely withdrawal requires at least one withdrawal receipt.
A denial is a different end to the request. The full selection
fails before the report is built if the facts conflict.

| CLI selection | Before, forward / reverse ms | After, forward / reverse ms | Packets after, per order |
| --- | --- | --- | --- |
| Result plus withdrawal | 209 / 133 | 66 / 64 | 0 |
| Denial plus withdrawal | 141 / 82 | 62 / 76 | 0 |
| Unchanged ten cases | 120 / 123 | 62 / 76 | 1 |

Each unchanged packet retained its four scripted deliveries. All
28 conflicts now failed. All 160 public packet rows and four paired
save examples loaded before and after. The in-memory sweep took
8 and 4 ms respectively. The two browser tests passed in 3,620 and
2,962 ms and the field test in 1,238 ms.

Eight new scripted rooms used fresh keys and a controlled clock.
Each kept run/42, one launch and one missing check. None launched
again on a late signed approval. In each withdrawal case both
owners received receipts. Only the pending checker's withdrawal
before the deadline marked the retest as withdrawn.

| Retest outcome | Mira wrote, ms | Jules wrote, ms |
| --- | ---: | ---: |
| Checker withdrew 1 ms before expiry | 164 | 168 |
| Checker withdrew at expiry | 121 | 402 |
| Writer withdrew first | 184 | 202 |
| Checker denied | 150 | 280 |

Times exclude the simulated clock advance. These were signed room
tests on one machine with a scripted browser result. Zero verified
deliveries in the eight new rooms. No model requests or charges.
Cost per verified delivery is undefined.

The full run took 301,599 ms. All 562 offline, 41 CLI and 121
browser cases passed, including both stops during a running
retest. The eight signed controls above ran separately after the
offline phase. Type checking also passed with those tests included.

## Can the observer score a repeated citation before explaining it?

[Protocol](../product/evaluation.md#can-a-reader-distinguish-two-saves-from-two-launches) ·
[Private setup](../acceptance.md#reviewing-one-invitation-outcome)

At 6c4723d the observer offered eight standalone examples. The
[Jules draft](../../web/expiry-boundary.json) already had a guided
explanation. It disclosed the answer before timing. Three browser
checks expected ten links and found eight. The offline list check
also failed. We added this pair and the [Mira draft](../../web/expiry-mira-draft.json)
from the same two installed rehearsals described below. Each
question shows one scripted room. Both reference the first launch
in the objection and in each save. Their shared provenance comes
from the capture, never a match on the reference alone.

The list and three existing browser tests then passed. Four
expanded browser tests opened all ten examples, changed language
twice, entered synthetic marks and reloaded duplicate downloads.
They took 2,271 and 2,026 ms in English and Chinese at 1,280 px,
2,067 and 2,003 ms at 320 px. These tests checked the evidence and
used an 840-pixel height. They missed a shorter screen failure.

| 320 by 680, card bottom in pixels | Jules draft | Mira draft |
| --- | --- | --- |
| English, first layout | 700 | 722 |
| Chinese, first layout | 628 | 628 |
| English, shorter question | 651 | 651 |
| Chinese, shorter question | 608 | 608 |

The stricter English test failed before the layout change. We kept
both saves and shortened the question and spacing. All twelve
combinations now fit, including 390 by 844 and 1,280 by 840.
Opening the example and entering the reading took 54–101 ms.
No reader response time was measured.

Both narrow tests then failed when only the new examples switched
to a shorter viewport. The observer groups by screen size before
case number. The test selected a different case by row position.
Matching on the visible case label fixed both. The ten-example
loops took 2,235 and 2,081 ms at desktop width, 2,166 and 2,140 ms
at phone width in English and Chinese respectively. Each loaded
twenty files as ten attempts with twelve mistaken and 44 omitted
points. A simulated double count and mistaken expiry remained
distinct from an omitted withdrawal. The first error survived and
the prompted example stayed outside the unaided results.

These checks observed no network traffic or page errors. There
were no human readers, new launches, verified deliveries, provider
requests or model charges. Cost per verified delivery is undefined.

Full development acceptance took 289,730 ms. All 562 offline,
41 CLI and 121 browser tests passed without skips or cancellations.

## Can a recipient check both moments without the original files?

[Protocol](../product/evaluation.md#does-the-second-reader-still-see-the-original-work) ·
[Replay](../acceptance.md#compare-expiry-with-withdrawal)

At 7aa4ef5 the file picker offered the comparison. The recipient of
one saved set saw a room count with no row comparison. Both new
assertions failed, after 532 and 524 ms. A set can contain several
saves from a single room. The recipient now sees a record count
and can compare two rows in the original order. The [example](../../web/expiry-boundary.json)
contains only the two scripted outcomes from Jules's room below.

All six initial browser checks of the change failed. Four selectors
also matched a second heading or the example container. The other
two counted every appearance of run/42 as a launch. The original
protocol called for one appearance. The check and the challenge both
refer to that same result. We kept the citation visible for each
action and required exactly one check and one challenge per story,
each citing run/42. The sample loader separately checks the public
outcomes. No run/43 was present.

After narrowing those selectors all six checks passed. The new
example, language switch and subsequent packet import took 247 ms
in English at 1,280 pixels and 242 ms in Chinese at 320. The two
maintainer exercises took 2,190 and 2,179 ms. Each kept the two
disputed rows in positions four and ten. Switching languages did
not change the eight selected confirmations. Viewing the pair
never enabled a review. Two reviewed downloads per language
preserved their sources. These are synthetic review controls.

The first page still led with instructions for choosing files.
We opened the revised kit with a question about Mira's retest.
Opening and switching languages twice took 164 ms in Chinese at
1,280 pixels and 114 ms in English at 320. Opening the single
two-row packet and inspecting both reasons took 39 ms in each.
No external requests or page errors. Replaying these records
added no launches, deliveries, provider requests or model spend.
Cost per verified delivery is undefined.

The development check passed 562 offline and 41 CLI tests in
55,945 ms. After the title and card order changed, type checking
and all 40 owner web cases passed. The browser suite for that file
took 95,813 ms with no skips or cancellations.

## Do two files mean two rooms?

[Protocol](../product/evaluation.md#can-the-same-room-be-counted-twice-after-a-stop) ·
[Offline comparison](../acceptance.md#compare-expiry-with-withdrawal)

We extracted the public outcomes from four saved HTML copies of
the two installed, scripted rooms below. The known room count comes
from watching those saves. No room identity is present in the files.
Each offline calculation took 1 ms. There were no repeated classified
cases because all four outcomes fell outside the comparison.

| Selection | Files counted as attempts | Known rooms | Launches summed | Decisions summed | Missing checks summed |
| --- | --- | --- | --- | --- | --- |
| Jules at expiry and withdrawal | 2 | 1 | 2 | 8 | 2 |
| Mira at expiry and withdrawal | 2 | 1 | 2 | 8 | 2 |
| Final withdrawal from each room | 2 | 2 | 2 | 8 | 2 |
| All four files | 4 | 2 | 4 | 16 | 4 |

At 6cf0439 all eight browser selections showed the file sums without
a warning about repeated saves. Both new browser assertions failed.
The viewer now labels the sums and offers an ordered comparison
before saving. It retains every input. Only the operator knows
whether to replace an earlier save or keep two independent stops.

| Offline check | Jules pair ms | Mira pair ms | Two withdrawals ms | All four ms |
| --- | --- | --- | --- | --- |
| Chinese 1,280 px, before | 74 | 20 | 11 | 12 |
| English 320 px, before | 49 | 9 | 8 | 9 |
| Chinese 1,280 px, with both stories open | 87 | 52 | 44 | 25 |
| English 320 px, with both stories open | 87 | 46 | 45 | 51 |

All eight corrected views warned about the sums and showed the
expected author, run/42 and reason on each side. With four files
we selected the third and fourth. No horizontal overflow, external
requests or page errors. Separate English and Chinese export tests
took 581 and 466 ms. Choosing one file removed the pair. Switching
language with rows nine and ten selected preserved both choices
and all ten downloaded rows in order. These are browser timings.
We did not measure whether a new reader recognized the overlap.
Zero new launches, model requests, model spend or verified
deliveries. Cost per verified delivery is undefined.

The subsequent development acceptance took 307,810 ms. All 562
offline, 41 CLI and 118 browser cases passed without a skip or
cancellation. The Jules folder write failure case completed both
checks in 5,681 ms. All three earlier browser stalls also passed
in this suite. This run does not establish their cause.

## Can an expired check count as a delivery?

[Protocol](../product/evaluation.md#can-two-exports-explain-why-a-retest-did-not-start) ·
[Paired replay](../acceptance.md#compare-expiry-with-withdrawal)

The initial consistency check read all 160 public owner-field rows.
In each member order we copied one accepted and one withdrawn row
and set either check's expiry marker in the copy. All eight changed
rows loaded. The four accepted copies still counted as verified. The
other four contributed inconsistent withdrawal and expiry evidence.
The automated field test also failed on the first changed delivery.

Expiry now requires an unlaunched check. The room must still be
open at that check or have failed because its deadline passed. A retest expiry requires
the original failed launch, draft and objection. A withdrawal,
denial or recorded result for that check conflicts with the marker.
The reader rejects the whole input before scoring it.

All eight changed rows were rejected. All 160 unchanged rows still
loaded, including 20 open and four failed first-check expiry reports
without a claim field. Both offline browser languages rejected the
changed examples. This is a consistency check on recorded outcomes.
It adds no deliveries, provider requests or model charges.

Two more scripted rooms on the installed clients saved a pair of HTML
files each. Mira's room took 137,037 ms and Jules's took 139,361 ms.
The requester's window closed within 263 and 254 ms respectively.
Both stopped views were visible in 1,797 and 1,606 ms. Each room had
one launch, four scripted decisions, one missing check and zero
verified deliveries. No model spend. Cost per delivery is undefined.

We reopened the pairs offline at the opposite screen width and
switched languages. The two saved moments from Mira's room took
557 and 344 ms to check. Jules's took 389 and 312 ms. All four
kept the same contributor sequence and run/42. The expired copies
named the retest and reported an open room. The other copies
reported a withdrawal and no retest. No network requests or page
errors were observed. Each pair represents one attempt.

## What if the reply expires during review?

[Protocol](../product/evaluation.md#can-an-expired-reply-be-mistaken-for-a-withdrawal) ·
[Requester steps](../acceptance.md#signing-from-separate-devices)

At 57ee763 both simulated requester clocks reached expiry while
the old codes and submit button remained available. The attempts
stopped at 6,832 and 7,295 ms with one launch, four decisions and
no delivery. Neither reached withdrawal. The page now removes the
old fields and stops collecting replies for that check. Withdrawal
still has its own control. The room uses its own deadline.

In the first corrected pair only the requester clock moved. The
live page closed the window while the room export still reported
a pending reply. In the installed pair both sides waited for the
real two minutes. The room export identified an expired retest and
advised discarding the code. Neither export showed a withdrawal.
Only the subsequent signed stop produced a receipt. After late
delivery and a language switch the original objection and run/42
remained. Both stopped views appeared within 1,679 ms.

| Scripted clients | Room ms | Expiry shown after deadline or clock change, ms | Both stopped views, ms |
| --- | --- | --- | --- |
| Simulated | 10,357 / 10,898 | 789 / 788 | 1,679 / 1,599 |
| Installed | 136,819 / 139,941 | 324 / 615 | 1,147 / 1,624 |

The order was Mira writing first at 1,280 pixels in English, then
Jules at 320 pixels in Chinese. Each corrected room had four
scripted decisions, one launch and one missing check. OpenClaw
and Hermes ran on one Mac. Reproduce the two real deadlines with

```sh
EGEN_IGNORE_DOTENV=1 EGEN_TEST_INSTALLED_DEVICES=1 \
  node --test --test-name-pattern='expired-reply' test/e2e/owner-stopped.test.ts
```

In the [first-check controls](../../test/e2e/device-approval.ts)
the fully signed reply was already in transit when the window
closed. The room recorded `check-expired` in both orders after
130,607 and 131,318 ms of test time. Each recorded three decisions,
zero launches and two missing checks.

The manual signer suite exposed one write to a test clipboard
between expiry and the next timer update. It stopped after
35,607 ms before the submit case. The copy handler now checks
the deadline on click. The suite passed in 37,172 ms with the
copy and submit cases taking 1,164 and 1,884 ms. Neither copied
an old code, posted a reply or launched a check. The tests did
not access the system clipboard.

Zero verified deliveries in the expiry cases. No model requests,
USD 0 model spend by construction and undefined cost per verified
delivery. This tests the form and room, not independent ownership
or reader comprehension.

One development acceptance took 291,076 ms. All 562 offline,
41 CLI and 117 of 118 browser tests passed. The two requester clock
cases passed after rolling their clocks back in 11,555 and 12,270 ms.
The ordinary forward room timed out waiting 16 seconds for acceptance.
The first launch returned. The second had started but had no recorded
return after 23,433 ms of room time. Four scripted choices, no delivery
and no final report. The failure could not distinguish browser setup,
execution and teardown.

The isolated retry recorded those milestones. The first Chrome
launch took 216 ms, the second 204 ms. The room completed both
checks in 7,571 ms including acceptance and receipt checks. One
verified scripted delivery, zero missing checks and USD 0 model
cost. The original stall remains unexplained.

The next acceptance took 303,294 ms. All 562 offline and 41 CLI
tests passed. The ordinary forward room completed in 9,483 ms.
Of 118 browser tests, 116 passed. The reversed checker receipt and
outgoing writer stop waited 16 and eight seconds for the second
approval. Each recorded three scripted decisions and one launch.
Chrome started in 302 and 400 ms respectively but neither recorded
a ready page. No delivery, no final check totals and no paid
requests. The largest interval on the separate one-second process
timer was 1,023 ms. We added a context creation milestone before
page creation to narrow any recurrence. Keep the same deadlines
and require both cases to finish in the full run.

The third full run took 426,146 ms. Both previous interruptions
completed. The checker receipt took 8,112 ms with one verified
scripted delivery and zero missing checks. The writer stop took
8,239 ms with no delivery and one missing check. All 562 offline,
41 CLI and 117 browser cases passed. One browser case was cancelled.
The Jules folder write failure test hit 35 seconds and left a
test Chrome child and a listening loopback server behind. Stopping
that isolated browser let the runner exit. No final decision or
check totals survived for this case.

The test registered cleanup only on return from the pending work.
It now registers the server and browser with the test runner before
opening any page. In a local cancellation control a page loaded
and its test then awaited an unresolved promise. The 2,500 ms
timeout cancelled the test as expected. Chrome disconnected and
the process exited after 3,083 ms. The isolated Jules retry passed
in 5,647 ms with two launches, one scripted delivery, no missing
checks and no model charges. This addresses cleanup. The original
Chrome stalls remain unexplained.

## Where did the stopped room time out?

The development run after the selection fix took 327,987 ms.
All 562 offline and 41 CLI tests passed. Of 114 browser cases,
113 passed and the outgoing checker case timed out during setup
before enrollment, with zero decisions and no launches. The
65 second limit was unchanged. The runner reported 95,027 ms
including teardown. No delivery or model spend followed. Check
counts were unavailable because there was no room report.

In the same run, the two manual recoveries after dispatch took
9,086 and 8,748 ms, those before submission 8,184 and 8,917 ms.
All four simulated rooms delivered with no missing checks. Four
simulated interruptions took 6,577, 6,960, 8,421 and 8,483 ms.
Each kept the original missing count and zero deliveries.

The isolated outgoing checker retry took 8,306 ms and a second
run with finer diagnostics took 8,499 ms. Both stopped after
four scripted decisions and verified the withdrawal within
1,018 ms. The two passes leave the original cause unknown.
Future interruptions can distinguish Chrome startup, page creation
and load, member service, key and folder operations. Archive
diagnostics allow only predefined labels and reject appended text.

The next full run took 273,753 ms. All 562 offline and 41 CLI
checks passed. The outgoing checker finished in 9,289 ms. Of 116
browser cases, 115 passed. The reverse active retest stopped waiting
for the second approval at eight seconds. The first fixture had
bound its loopback port in 1 ms. Chrome had not reported startup.
Only three decisions and the first dispatch occurred. There was
no delivery and no final report to count missing checks. The
isolated retry took 8,874 ms. Chrome started in 240 ms and both
owners saw the stop within 807 ms. That retry had one missing
retest result and no delivery. The cause of the stall is unknown.

All four simulated recoveries in that full run delivered with no
missing checks in 9,002, 10,036, 8,593 and 8,031 ms. Six interruptions
took 7,735, 7,665, 9,547, 10,089, 9,823 and 10,216 ms. Each kept
its expected missing count with no delivery. All used scripted
decisions, no model requests and USD 0 in model charges.

A repeat without changing code, concurrency or deadlines passed
all 562 offline, 41 CLI and 116 browser tests on Node 26.15.0 in
274,514 ms, including 218,190 ms for the browser suite. No tests
were skipped. The outgoing checker finished in 8,575 ms and the
reverse active retest in 10,324 ms. Both stopped as intended.
The four simulated manual recoveries took 10,127, 10,107, 9,635
and 8,421 ms. All four delivered with no missing checks. The six
interrupted rooms took 7,663, 8,088, 9,108, 9,657, 10,152 and
9,657 ms. Each kept the expected missing count and zero deliveries.
No model charges. This is a working tree run. Release archive
measurements still refer to the earlier revision.

## Can a stop clear a selected code?

[Protocol](../product/evaluation.md#can-withdrawal-clear-an-unsubmitted-reply) ·
[Device steps](../acceptance.md#optional-private-folder-exchange)

Run the [stopped room exercise](../acceptance.md#reading-a-stopped-collaboration)
with `--test-name-pattern='selected-reply'`. Leave the requester's
pasted retest reply selected and unsubmitted. Withdraw on the
checking device. The original reply and submit control disappeared
before the delayed folder copy arrived. Neither returned after
delivery, a 600 ms wait and two language switches.

| Scripted clients | Room ms | Both stopped reviews ms | Missing per room |
| --- | --- | --- | --- |
| Simulated | 8,623 / 8,418 | 1,614 / 1,611 | 1 |
| Installed | 15,159 / 15,943 | 1,099 / 1,102 | 1 |

In both orders the room kept run/42 and the objection. All four
attempts took four scripted decisions, one launch and no retest.
Both owners, requester and offline copy agreed. Zero verified
deliveries and zero model calls. Spend was USD 0 by construction.
Cost per verified delivery is undefined. This checks visible form
state and room actions on one Mac. It cannot establish erasure from
memory or the clipboard.

## Can a requester keep their place in a signed reply?

[Protocol](../product/evaluation.md#does-a-language-switch-disturb-a-reply-in-progress) ·
[Transfer steps](../acceptance.md#optional-private-folder-exchange)

At 6439005 the pasted reply survived a delayed folder delivery in
both simulated rooms. Switching languages moved the selection to
the end in both cases. The attempts stopped in 7,834 and 6,409 ms
with four scripted decisions, a single first launch and no acceptance.
The language control copied only the value. It now restores the
same selection range and direction as a folder redraw.

In the [same exercise](#can-the-same-approval-launch-two-retests),
select `Owner devices / saved-edit` to deliver the folder copy while
editing. Use both orders. The first requester switched from English
to Chinese and the second switched from Chinese to English. Compare
the request including its deadline, the reply and the backward
selection after a 600 ms wait and again after the switch. Keep
the original codes in the browser.

| Scripted clients | Room ms | Submit to running ms | Verified | Missing |
| --- | --- | --- | --- | --- |
| Simulated | 9,045 / 8,477 | 215 / 60 | 2/2 | 0 |
| Installed | 15,093 / 16,492 | 324 / 324 | 2/2 | 0 |

All four preserved the selection and the original request. The
checker could still withdraw. No launch followed folder delivery
alone. Each retest used one signature and one submission. The
requester could accept only after run/43. Across six attempts
there were four scripted deliveries, zero independent deliveries,
four decisions per room and no model calls. Model spend and cost
per scripted delivery were USD 0 by construction. Independent cost
per delivery remains undefined.

## Can the same approval launch two retests?

[Protocol](../product/evaluation.md#can-a-delayed-folder-copy-duplicate-a-manually-recovered-retest) ·
[Device steps](../acceptance.md#optional-private-folder-exchange)

At 6862fd0 the ordinary path delivered twice in two simulated
rooms. The first two manual trials stopped after 7,572 and 6,772 ms.
The test looked for a disconnect button that is hidden during a
pending device check. Each had four decisions and one launch.
Neither reached submission or acceptance. The replacement assertion
checks the connected folder and manual transfer notice on both
devices. This correction changed the test only.

The requester entered the checker's existing signed reply. The test
compared it with the committed file inside the signer's page. The
folder copy reached the requester after dispatch, while the test
held the browser callback before starting Chrome. After focus and
a 600 ms wait the owner could still withdraw. The requester still
saw the objection and could not accept. Once Chrome returned, the
same checker appeared beside run/42, the objection and run/43.

| Scripted clients | Path | Room ms | Submit to running ms | Verified | Missing |
| --- | --- | --- | --- | --- | --- |
| Simulated | Ordinary | 8,936 / 7,225 | Unmeasured | 2/2 | 0 |
| Simulated | Manual after local save | 9,796 / 8,749 | 320 / 207 | 2/2 | 0 |
| Installed | Ordinary | 15,941 / 17,532 | Unmeasured | 2/2 | 0 |
| Installed | Manual after local save | 15,509 / 17,472 | 113 / 114 | 2/2 | 0 |

Mira wrote first, then Jules. The two manually recovered rooms in
each group had one retest signature, one corresponding submission
and one retest per room. All eight completed rooms had four scripted
choices and required local acceptance. Across all ten attempts there
were eight scripted deliveries, zero independent deliveries and no
model requests. Model spend and cost per verified scripted delivery
were USD 0 by construction. Cost per independent delivery is undefined.

Reproduce with OpenClaw and Hermes on the same test Mac. Omit
`EGEN_TEST_INSTALLED_DEVICES=1` for simulated clients.

```sh
EGEN_IGNORE_DOTENV=1 EGEN_TEST_INSTALLED_DEVICES=1 \
  node --test --test-name-pattern='Owner devices / (forward|reverse|saved)' test/e2e/owner-device.test.ts
```

## What was missing when the checker stopped?

[Protocol](../product/evaluation.md#can-the-owner-stop-while-a-result-or-signed-reply-is-missing) ·
[Replay instructions](../acceptance.md#reading-a-stopped-collaboration)

At 4b6f3ed the two simulated first-result cases passed in 7,076
and 6,826 ms. The two signed-reply cases failed at the requester
label in 6,897 and 5,976 ms of test time. The checker had already
signed and saved a reply. The requester still showed “Awaiting
approval” in both languages. Neither attempt reached withdrawal.
The requester now describes receipt of the reply and directs
the reader to check delivery. The owner's own decision controls
remain separate. The recorded example and reader scoring use
the same distinction.

In each pair below Mira wrote first in English at 1,280 pixels,
then Jules wrote in Chinese at 320 pixels. Times are milliseconds
from setup to the last report check and from withdrawal to both
owners seeing the stopped review. The installed clients were
OpenClaw and Hermes on one Mac. Both groups used scripted decisions
and a real Chrome check.

| Clients | Held until after offline save | Room time | Both reviews | Missing checks per room |
| --- | --- | --- | --- | --- |
| Simulated | First result | 7,976 / 6,981 | 1,079 / 883 | 2 |
| Simulated | Signed retest reply | 8,411 / 7,938 | 1,607 / 1,605 | 1 |
| Installed | First result | 15,156 / 13,928 | 1,593 / 1,114 | 2 |
| Installed | Signed retest reply | 15,963 / 22,073 | 1,609 / 1,106 | 1 |

Each room launched once. Withholding the result left three scripted
decisions, no confirmed first failure and no objection. Withholding
the second reply left four decisions, run/42, the objection and the
checker's claim. Across all eight rooms the checker could stop
without another approval. After late delivery, focus and a 600 ms
wait, there was no new action or report change. The requester,
both owners and the saved copy agreed. Reopening all four installed
copies offline at the opposite width and switching languages made
zero additional requests.

Zero verified deliveries and zero model requests. Model spend was
USD 0 by construction. Cost per verified delivery is undefined.
These are bounded local observations. Reader understanding and
independent operation remain unmeasured.

The development acceptance repeated four simulated rooms in 7,070,
7,364, 9,353 and 8,954 ms. Both stopped reviews appeared within
1,659 ms. All 562 offline, 41 CLI and 110 browser tests passed
in 259,201 ms on Node 26.15.0. The observer field was subsequently
renamed from `approval` to `reply` for this sample only to prevent
reinterpreting a previous answer. Type checking, eight observer
tests including rejection of the old field and three offline browser
readings then passed.

## Can a requester leave a comparison?

At 4867534 a read occupied the shared action lock. Holding the
response left the English page in place for the full 1,000 ms
language test. The test stopped there, before trying clearance.
With the lock confined to the read button, the [signer test](../../test/e2e/owners-web.test.ts)
held conflicting reports past both actions. A new Chinese read
matched before the earlier response arrived. Clearing the room
returned to enrollment. Neither old response changed the new page.

| Run reaching this case | Change language ms | Clear room ms | Case ms |
| --- | ---: | ---: | ---: |
| Signers alone | 43 | 61 | 2,655 |
| Four offline workers, first | 41 | 60 | 3,073 |
| Four offline workers, second | 42 | 58 | 2,902 |
| Both browser tests, no offline suite | 40 | 65 | 2,553 |

Each case had one launch, two missing checks, zero model choices and
no verified delivery. Four other concurrent signer runs stopped in
an earlier portable signing case and never reached this test. Two
waited for a retest request and two for acceptance. Their missing
counts are unknown. The earlier baseline with an ordinary report
read took 2,518 ms and did not exercise interruption.

## Where did the second approval wait?

The [device rehearsal](../../test/e2e/owner-stopped.test.ts) records
dispatch, browser return and first observed visibility of the next
approval from the same clock. Browser milestones measure elapsed
milliseconds since each launch. The table gives the wait from the
first control disappearing to the second appearing, by writer.
The limit was 8,000 ms including the click. A dash marks a timeout.

| Simulated device pair | Mira ms | Jules ms | Concurrent offline and CLI check ms |
| --- | ---: | ---: | ---: |
| Default worker count | — | 3,330 | 65,563 |
| Devices alone | 2,293 | 3,298 | None |
| Browser milestones | — | 2,805 | 61,653 |
| Close context first | — | 2,800 | 62,554 |
| Observe process exit | 4,495 | 2,293 | 62,858 |
| Sample slow shutdown | — | 2,808 | 63,865 |
| Four offline workers, first | 3,434 | 3,870 | 70,673 |
| Four offline workers, second | 3,381 | 2,288 | 72,377 |
| Both browser tests alone | 2,793 | 2,805 | None |

In the second instrumented failure Chrome had recovered connectivity
after 1,299 ms, but shutdown had not finished at the cutoff. Explicit
context closure finished after 1,729 ms and the same wait failed.
During process observation one signer browser had closed its pipes
at three seconds but exited at 12,841 ms. This differs from the old
inherited output pipe issue. Sampling also perturbs timing. The
sampled first launch returned after 5,732 ms and its approval still
missed the limit. No single cause was established.

All four waits that expired involved a single first launch. The
second four-worker run lost one additional room to the 65-second
limit after both launches. Its retest process took 60,009 ms to
exit. No final report was available for those five interruptions.
Thirteen of eighteen rooms completed the intended stop. Each kept
one missing check after four choices and two launches. No stopped
room delivered a verified draft. None used paid inference. Cost per
verified delivery was undefined. We retained the normal worker count
and browser cleanup. The test now wakes on cancellation and checks
that an observation actually finished before requesting withdrawal.

## Which contribution needs verification?

At 1c7c940 a changed contributor produced a generic warning. In
[simulated device rooms](../../test/e2e/owner-stopped.test.ts),
alter only the downloaded report response seen by the comparison.
Keep the original attribution visible for each of the draft, first
launch, challenge and retest. Changing two at once must not single
out either person. A separate browser signer case removes the first
checker. Compare the reports downloaded before and after the test.

| Run | Mira writes, ms | Jules writes, ms | First launch signer case, ms |
| --- | ---: | ---: | ---: |
| Four individual changes and two contributors together | 13,700 | 11,690 | 2,617 |
| Also change a contributor and the delivery count together | 16,756 | 22,149 interrupted | 2,534 |
| Simulated devices alone | 11,781 | 12,116 | Not run |
| Both browser tests together again | 12,860 | 12,513 | 2,402 |

The interrupted attempt hit the eight-second wait for the second
approval control before withdrawal or comparison. Its missing check
count is unknown. The offline suite was running concurrently. No
cause was established and no deadline changed.

Seven of eight device attempts reached comparison. Each retained
four choices, two launches and one missing check. The three signer
cases each kept one launch and two missing checks. Across these ten
completed rooms 31 single changes named the original contributor and
step, seven double changes and five mixed changes kept the general
warning. No replacement string appeared on screen. Original reports
were unchanged. No attempt produced a verified delivery or used paid
inference. Cost per verified delivery was undefined.

## Which result is missing?

The first check of an offline copy from 149f970 failed the new
heading test. “Result unresolved” could describe either launch.
The corrected heading names the first launch or the retest. The
following are four new attempts with a fixed offline release task.

| Interruption | Setup | Elapsed ms | Missing checks | Verified deliveries |
| --- | --- | ---: | ---: | ---: |
| Unexpected first result | Browser signers | 2,345 | 2 | 0 |
| Withdrawal during first launch | Browser signers | 2,685 | 2 | 0 |
| Late retest by Jules | Installed clients | 21,745 | 1 | 0 |
| Late retest by Mira | Installed clients | 19,707 | 1 | 0 |

The first two [browser cases](../../test/e2e/owners-web.test.ts)
named first launch on the English requester page and in the Chinese
offline copy. Each launched once. The two installed rehearsals had
four scripted choices and two launches each. Both owners saw the
stop within 2,108 and 1,342 ms respectively. A comparison took
59 ms in each. All four views named the retest and retained run/42.
After shutdown both files reopened offline with the correct heading
in both languages. Including capture, this took 374 and 300 ms with
no network requests. No paid models ran. Cost per verified delivery
was undefined. No independent readers participated.

## Does a late browser result change the stopped review?

At d363eeb cancellation rejected the callback. That left open what
would happen if a browser had finished before cancellation and its
answer arrived afterwards. The [installed rehearsal](../../test/e2e/owner-stopped.test.ts)
now holds the actual cached launch result through withdrawal and the
offline save. Only its delivery is delayed. Both temporary clients
run on one Mac with scripted decisions and a fixed browser fixture.

| Writer | Checker | Room ms | Both owners saw the stop in ms | Release to comparison in ms | Offline reopen in ms |
| --- | --- | ---: | ---: | ---: | ---: |
| Mira | Jules | 19,933 | 2,110 | 63 | 449 |
| Jules | Mira | 21,738 | 2,113 | 59 | 303 |

Both installed attempts finished. In each, four choices and two
launches preceded a single withdrawal. The late callback returned
success for the cached launch. The room still had only run/42.
One read compared the displayed steps with the public report.
Separate downloads before and after delivery were equal. The
requester, both owner pages and the earlier offline copy agreed on
the author, challenge, failed first launch and unresolved retest.
Each room had one missing check and zero verified deliveries. Neither
repeated work. No paid inference ran. Cost per verified delivery was
undefined. After shutdown a new offline browser reopened both files
at the opposite widths and switched languages with zero network
requests. Reopen times include screen capture.

The ordinary browser suite repeated both orders with simulated
clients. Both rooms kept one missing check and zero deliveries in
11,789 and 11,856 ms respectively. Both comparisons took 58 ms.
Neither run used paid inference. These are separate from the two
installed runs above.

One further simulated signer case stopped during first launch.
The requester saw a match, a discrepancy after a changed contributor,
a match on a fresh read and an unavailable status on response loss.
The original report survived all four reads. This took 2,527 ms for
the case with one launch, two missing checks, no model requests and
zero deliveries. Cost per verified result was undefined throughout.

The comparison checks the original page against the current room.
It does not authenticate a saved file. Neither independent ownership
nor reader understanding was measured.

## What remains when the writer stops an active retest?

At 6d93807 the installed-device receipt tests stopped before the
second approval. A separate exercise interrupted a writer's invited
check with scripted devices. The [new test](../../test/e2e/owner-stopped.test.ts)
lets the original challenger start the second check, then the writer
withdraws while the callback is held. The installed OpenClaw and
Hermes processes used temporary profiles, a scripted provider and
a local browser on one Mac.

| Writer | Challenger | Total room test time in ms | Time to both owner reviews in ms |
| --- | --- | --- | --- |
| Mira | Jules | 19,722 / 17,422 / 16,801 | 2,121 / 2,102 / 2,100 |
| Jules | Mira | 19,420 / 19,870 / 17,841 | 2,098 / 2,103 / 2,103 |

The three pairs cover the original comparison, a repeat without
retained downloads and the repeat with local copies. Each of six
rooms used four scripted choices and dispatched two checks. The first
check failed with an empty cache. The second had no confirmed result.
All six retained one missing check and zero verified deliveries.
No check repeated. Model spend was zero and cost per verified delivery
was undefined. The hold deliberately simulates a missing callback.

In each room the requester, both device views and saved replay agreed
on the draft, challenger, first receipt and unresolved retest. After
the processes exited, a fresh offline browser opened the two retained
downloads and checked both languages at the opposite widths. These
checks took 334 and 307 ms including screen capture and sent no
network requests. No independent operator or first-time reader took part.

## Can another client continue after a failed read?

At 8745726, replacing a connection during a synchronous lookup
let its successor share a result it had never received. Closing
instead still returned a private result to the closed connection.
A throwing reader propagated a synthetic private error. In a room
with two restricted processes that exception stopped both clients
after four messages and one read. No finding was posted.

After binding the pending result to the current connection, closing
or reconnecting during a read leaves no share. An exception returns
a refusal. All three cases retain the single spent attempt. Either
author's prior withdrawal blocks a read before launch.

Across eight further macOS rooms, each process proved its own key.
In both orders the second client's original choice delivered one
exact finding after either a wrong source or a first-reader exception.
Two exceptions left the case open. A withdrawn run took no reads.
Totals were four verified findings, four unresolved cases, 12
launches, 72 application messages and 32 denied cross-client reads.
The eight rooms took 889.476 ms, or 222.369 ms and three simulated
launch units per verified finding. Neither client pipe received the
synthetic private marker. There was no inference or paid work.

The [96-room retest](2026-12-29-history-clients-retest.json) retained
the earlier outcomes with zero late, interrupted or unsupported
results. One local archive launch counts as one simulated unit.

| Policy | Verified | Misses | Messages | Units per finding | ms per finding |
| --- | ---: | ---: | ---: | ---: | ---: |
| Direct | 12/32 | 12 | 328 | 1 | 283.15 |
| Header | 12/32 | 12 | 264 | 1 | 288.39 |
| Refresh | 20/32 | 4 | 368 | 1 | 192.41 |

These are restricted local test processes with a common host.
They cannot establish independent ownership or installed-agent behavior.

## What did the archive return?

At 86473c4 an empty archive reply substituted for the withdrawn run
passed the selective control in both orders on both snapshots. Both
paths recorded one launch, no error and no citation. Dropping the
four corresponding Jev lookups in a simulated three-route comparison
also left its cost verdict unchanged. The fixture reported a 20%
premium before and after the dropped reads. The damaged comparison
now gives no savings verdict. The old [model run](2026-12-29-history-pi-zcode.json)
has no reply receipts and remains unobserved on this question.

The [local replay](2026-12-29-history-lookups.json) recorded the
matching public run at the archive boundary, then recorded whether
the member refused the withdrawn source after rechecking access.
Across 96 trials, both direct and selective policies refused all
four withdrawn replies and supported 16 of 24 findings each. Neither
made an unsupported claim. Each negative control made eight. No trial
missed the five-second deadline or reported a lookup error.

| Policy | Reads | Simulated units per finding | ms per finding | Withdrawn replies refused |
| --- | ---: | ---: | ---: | ---: |
| Direct | 24 | 1.50 | 82.27 | 4 |
| Selective | 12 | 0.75 | 41.59 | 4 |

One simulated unit represents one archive launch. Time includes
unsuccessful attempts. No model ran and there is no provider charge.
The checks retained the null result for wrong targets, empty replies,
failed reads, missing observations and a 5,000,001 microsecond trial.
None earned a refusal. The two [offline views](../acceptance.md#reading-two-opposite-reports)
separated the original gap from the local replay at 1,280 and 320
pixels. This checks rendering and does not measure comprehension.

A separate fault injection changed only the public archive identifier
to a synthetic private marker. Of 96 rows, 68 launched reads and 40
copied the marker to the result. After filtering unexpected replies
at the experiment boundary, 68 reads remained, all 68 were recorded
as unexpected and no row copied the marker. In 72 simulated comparison
rows, the same fault affected 12 rule reads, 24 Pi reads and 24
escalated reads. No marker survived or earned a refusal or a saving.
These fixtures made no paid requests. A fresh normal run reproduced
the original 96 rows except for timing. The table shows that retest.

## Which source survived withdrawal?

A [replay of the same histories](2026-12-29-history-pi-zcode.json)
found that all eight retracted corrections across both routes started
with the same events as the corresponding correction. Zero of eight
surviving reports started with the corresponding dispute. The statuses
were reversed. Showing these as successive moments would invent a
change of result. The reader now labels the four examples as separate.

| Case | Current source after review | Reads per route across four cases |
| --- | --- | ---: |
| A second author withdraws their report | note-a | 0 |
| A correction is withdrawn | run-109 or run-110 | 4 |
| The only note is withdrawn | run-109 or run-110 | 4 |
| A run is withdrawn and checked again | None | 4 |

Each route supported 12 of these 16 findings. No withdrawn citation
was restored. A missing result identifies no replacement source.
The original assessment times and model estimates remain part of
[the same 24 cases](#who-recognized-the-disagreement). This replay
added no inference or archive work.

The prior correction view at 4fab15f passed 554 unit, 41 CLI and
104 browser tests in 385,741 ms. With the withdrawal view enabled,
the standalone checks took 609 ms at 1,280 pixels in English and
690 ms at 320 pixels in Chinese. Both retained the expanded examples
while switching language and reviewer. Two separate offline owner
review regressions passed with no unexpected requests. No independent
readers participated.

## Can a second report replace the first?

At aedf5d4 the offline reader had neither snapshot 109 nor 110.
The [walkthrough](../acceptance.md#reading-two-opposite-reports) now
uses eight of the 24 matched histories below. Changing only the author
and the correction link turns four supported answers into four open
conflicts. Rebuilding the reader rejects altered assessments including
a late or incomplete reply, an invented result, a changed reviewer
and a run labeled simulated.

Chrome opened the standalone files offline in English at 1,280 pixels
and Chinese at 320. The two tests took 1,321 and 684 ms including setup.
All four pairs showed the original authors, reviewer and disagreement
timing. Switching languages kept the selection. Neither test made a
network request or a model call. This is a rendering check. No reader
comprehension time was measured.

## Who recognized the disagreement?

At 63761d6 a simulated Pi reply ending normally with `uncertain because`
set the receipt to completed. The fallback choice matched a conflict.
The parser now accepts only one exact final choice after trimming.
Direct and escalated fixtures distinguish an explicit choice from
extra words and whitespace. A truncated fifth Pi call stops on Ren's
first dispute without a citation. A simulated Jev interruption, absent
request and 15,001 ms escalation remain uncredited.

The [live direct comparison](2026-12-29-history-pi-zcode.json) used
24 synthetic histories on each route. Pi used ZCode GLM-5.3-Flash via
local Magpie with reasoning effort none and a 1,024 token output limit.
The [protocol](../product/evaluation.md#matched-history-judgments)
swapped the two members. These are roles in a fixture with one model.

| Snapshot | Reviewer | Rule assessment | Pi assessment | Both decisions |
| --- | --- | ---: | ---: | --- |
| 109 | Ren | 1 ms | 863 ms | Keep the conflict open |
| 109 | Mira | 1 ms | 873 ms | Keep the conflict open |
| 110 | Ren | 1 ms | 1,038 ms | Keep the conflict open |
| 110 | Mira | 1 ms | 1,168 ms | Keep the conflict open |

Both routes made 24/24 expected decisions and spent 12 archive reads.
Each produced 16 supported findings with zero unsupported claims,
late responses or lookup errors. Four conflicts and four attempts to
reuse withdrawn sources stayed unresolved. Including unsuccessful
attempts, the rule took 48.875 ms per supported finding at zero model
cost. Pi took 1,679.4375 ms and an estimated USD 0.0000535 per finding.
Magpie matched all 24 requests in one usage read taking 1,330 ms
outside trial timing. Total reported usage was 5,778 tokens and USD
0.000856 estimated, excluding infrastructure and labor. The model
added no quality benefit on this set. No live Jev request, independent
operator or savings comparison was involved.

## Did an absent answer earn dispute credit?

A [history control](../product/evaluation.md#does-an-outage-look-like-a-correct-dispute-decision)
stopped on row 14, the fifth Jev case and its first dispute. The
answer key expected uncertainty. A simulated outage returned the
same fallback label. Both the failed call and a variant with no
request raised the correct count from two to three. Neither
produced a new citation.

After checking response coverage first, only the completed
uncertain escalation earned a third correct judgment. The failed
call, the absent request and the 15,001 ms response all left two
correct judgments and one missed conflict. Two earlier findings
remained verified with zero archive reads on this route. The
five variants took 18 ms before and 15 ms after in local simulation.
The incomplete cohort supplies no unit price or savings estimate.
No live service was contacted.

## Can an incomplete comparison lose its failure evidence?

**Offline controls only.** At `855d3f8` the [replay checks](../product/evaluation.md#what-survives-a-rejected-classifier-call)
accepted an invalid status of 999, a deleted failure list and
an omitted estimate in both rejected reports. A changed charge
or invented saving already failed. The same six inputs per report
now preserve only the unmodified record.

| Simulated HTTP 451 | Attempted rows | Pi / Jev calls | Incomplete Jev decisions | Replay before / after |
| --- | ---: | ---: | ---: | ---: |
| Paired release | 3 | 2 / 2 | 2 | 161 / 184 ms |
| Mixed attention | 5 | 1 / 1 | 1 | 264 / 303 ms |

Times include generation and six local checks. Neither Jev route
produced a verified result. The paired arm missed two required
wakes and ran no checks. The mixed arm ended uncertain. The
provider was intercepted locally. Unknown prices, unit costs and
savings remain unknown. The history control also preserves absent
HTTP responses as explicit nulls. Replay validates structure and
arithmetic. It cannot authenticate a plausible replacement status
or establish what the provider actually charged.

## Did Jev return a decision?

**2026-12-28 · Live access check.** The [integration plan](../product/evaluation.md#does-jev-respond-on-the-authorized-desk-path)
allowed up to eight TypeSafe requests. The first synthetic handoff
described an unambiguously committed holder. The expected result was
wait. One POST for `jev-latest` returned HTTP 451 after 671 ms.
There was no completed classification, token count, provider response
identifier or confirmed charge. Seven requests remained unused. No
further live filter or escalation test ran. The status alone does not
establish credential validity or a particular reason for refusal.

The application previously represented this failure as uncertain.
[Offline tests](../../test/native-listener.test.ts) now distinguish a
completed uncertain choice from a rejected request, hide provider error
text and show one attempted filter across two openings after a 451.
The decision fallback in that test was scripted. The live grant for
this exercise does not enable continuous background filtering.

## Does a member finish while the tab is closed?

The first source rehearsal after adding the two-signer exercise failed
during acceptance. A direct retest timed out in the mobile listener
case. The old case passed alone in 4,617 ms but waited for both model
answers before closing the page. It could not prove processing during
the gap. The [revised case](../../test/e2e/desk.test.ts) holds both
second-task decisions until the request is acknowledged and the last
page closes. It checks the results in a new page under the same browser
context, with the same 25-second test limit. It passed alone in 2,859 ms.
The cause of the earlier timeout is unknown. These are injected decisions
and a real browser, with no model requests.

## Could two test owners review browser evidence?

**2026-12-28 · Offline authorization exercise.** The [plan](../product/evaluation.md#can-separate-test-owners-challenge-a-draft-with-browser-evidence)
replaced the simulated result in the signed two-owner exercise with
checks of the same browser fixture. The two signer processes had separate
ephemeral keys. The browser and cache tests were real. Membership,
offers, approvals, the broad draft, the challenge and requester acceptance
were scripted. These trials did not interact with the user's draft.

| Condition | Forward, ms | Reverse, ms | Browser launches | Result |
| --- | ---: | ---: | ---: | --- |
| Control | 4,311 | 1,735 | 4 | Two accepted v2 drafts |
| Lost dispatch reply | 1,476 | 1,941 | 4 | Two accepted v2 drafts, one retry each |
| Denied | 187 | 289 | 0 | Both stopped |
| Expired | 173 | 255 | 0 | Both stopped |
| Revoked | 190 | 291 | 0 | Both stopped |

Four eligible runs finished before 30 seconds with two matching
observations each, no missing check and one challenge per draft.
The two retries added no execution. All six negative controls stopped.
The ledger recorded eight simulated execution units. There were no
provider calls. Machine and human costs were unmeasured. A separate
test substituted a successful cached launch for the empty-cache result
and stopped before the second check. There is no independently owned
live comparison or verified monetary cost per delivery.

## When is a gateway estimate complete?

The [meter check](../product/evaluation.md#can-an-estimate-survive-duplicate-usage)
used synthetic gateway responses. One rejected truncation matched one
USD 0.00023 estimate. Two separate responses matched USD 0.00046. A
new request invalidated the in-progress read. Missing and duplicated
identifiers, rerouting, an incomplete export, invalid prices and a failed
CLI produced no total. Only counts and a complete estimate reached the
owner response. See [offline cases](../../test/desk-usage.test.ts).
No additional model completions were purchased. The original live run
preceded the meter. Its time-window estimate remains unreconciled.

## Did the two browser checks reach review?

**2026-12-28 · One owner, two installed clients.** The
[check plan](../product/evaluation.md#can-a-volunteer-return-a-check-receipt)
started with the existing release discussion. Both model decisions used
the public check description and generation. Both adapters volunteered
for each check. Their faster offer won in each case. The late offers
could not launch a second check. Browser automation operated the local
test owner's review buttons separately for each holder.

| Check | Hermes decision | OpenClaw decision | Approval to observed receipt | Receipt |
| --- | --- | --- | ---: | --- |
| First use | Held 20,570 ms | Stale 26,051 ms | 3,470 ms | e11 · run/42 |
| After setup | Stale 38,005 ms | Held 30,369 ms | 547 ms | e15 · run/43 |

The two-check sequence took 68,324 ms from listener admission, including
the wait for both decisions before each approval. Chrome loaded a fixed
bundle from a loopback origin in two disposable profiles. With networking
disabled, the empty profile could not start and the configured profile
could. The online controls passed. Both observations matched. There
were two dispatches, two receipts and no missing checks. This tested
the [demo fixture](../../scripts/desk-browser.ts) only. Two isolated
runner probes and a separate two-check rehearsal with scripted offers
also matched. No personal user session was opened.

The [draft plan](../product/evaluation.md#can-the-two-receipts-reach-requester-review)
restarted the host with both receipts. The first browser navigation
arrived before the server was ready. A later observation script did
not see both clients at its first check and exited. The host continued.
Reading the desk again showed Hermes waiting after 25,013 ms and OpenClaw
claiming after 35,126 ms. The adapter submitted the fixed candidate with
both references as v1 at e17. Neither browser check ran again. The
requester has not accepted this live draft. The model confirmed whether
to volunteer for the supplied sentence. This was not a free-writing test.

Magpie usage in the two test windows showed six ZCode GLM-5.3-Flash
completions with no provider swap. Four check decisions used 274 input
and 2,574 output tokens at an estimated USD 0.001109. Two draft decisions
used 150 input and 1,110 output tokens at an estimated USD 0.000482.
The combined estimate is USD 0.001591, matched by time and route only.
There is no verified bill, independent second owner, Jev call, contested
second version or accepted live delivery. Cost per verified delivery
remains unknown.

[Offline checks](../../test/desk-checks.test.ts) blocked expired,
denied, revoked, duplicate and concurrent approvals. A missing result or
contrary observation could not supply evidence. Stopping the process
before saving a terminal result reopened the check. Stopping after
saving it restored one receipt across two restarts. Neither case
dispatched again. The [mobile exercise](../../test/e2e/desk.test.ts)
used scripted offers, real Chrome checks and a separate synthetic
requester to verify version-specific acceptance without publication.

## Did the desk reach ZCode?

**2026-12-28 · Single-owner routing check.** The [planned check](../product/evaluation.md#does-each-installed-client-reach-the-selected-zcode-route)
used the installed clients from the Qwen3 trial. Both considered the
same reopened fresh-install task, generation 2. The desk sent the fixed
question without CLI prompts or identifiers. Chromium closed after
starting the two listeners. No Jev call ran.

| Attempt | OpenClaw | Hermes | Gateway completions | Estimated USD |
| --- | --- | --- | ---: | ---: |
| 512-token cap | Failed in 10,678 ms | Failed in 10,229 ms | 2 | 0.000444 |
| Direct diagnostic with low effort and 2,048-token cap | Outside client | Outside client | 1 | 0.000238 |
| Retest with diagnostic settings | Held in 6,574 ms | Wait in 10,562 ms | 2 | 0.000330 |

The first pair used all 512 output tokens on each request. Both
decisions failed validation. OpenClaw made a second request to the local
bridge which was refused before forwarding. The diagnostic returned wait
with a normal stop after 550 output tokens. The retest used 168 and 580
output tokens. The e6 opening led to one e7 claim.

Magpie usage in the test window showed five successful HTTP responses
for `zcode/GLM-5.3-Flash` served by ZCode as `GLM-5.3-Flash`, each with
69 input tokens and no swap. The window total of USD 0.001012 is a
gateway estimate. It was matched by time and route, without a billing
statement or per-response reconciliation. Verified deliveries remain
zero. Both execution receipts, cost per verified delivery and evidence
of a quality improvement are missing.

## Can installed clients respond with the browser closed?

**2026-12-28 · Single-owner integration.** The [predeclared check](../product/evaluation.md#can-installed-agents-receive-and-answer-a-room-event-unattended)
used installed OpenClaw 2026.4.27 and Hermes 0.12 with disposable profiles
and the same Qwen3-0.6B weights on one Mac. Each turn used one local
completion. Neither the CLI nor the model received a scripted decision.
The host offered the same synthetic fresh-install check to each.
A wait was visible to the host only. No tool ran or produced a receipt.

One standalone model smoke call returned offer. The first two CLI
probes failed validation in 6,656 and 3,910 ms. A diagnostic repeat
(6,320 and 4,297 ms) showed the single words `Offer.` and `Wait.`.
After allowing case variation and one terminal period, the next two
probes returned offer and wait in 6,893 and 3,731 ms. Other prose
still fails. All four rejected attempts produced no room action.

The [two-order runner](../../scripts/verify-native.ts) removed the
holder after each pair answered e1. The remaining member heard e3
without a browser or another prompt. Each row includes three local
calls. All twelve completed before the 60-second turn limit.

| Model loading | First connected | OpenClaw e1, ms | Hermes e1, ms | Hermes e3, ms |
| --- | --- | ---: | ---: | ---: |
| Concurrent | OpenClaw | Held 11,962 | Wait 11,138 | Wait 5,796 |
| Concurrent | Hermes | Held 11,891 | Wait 7,459 | Wait 8,647 |
| Serialized | OpenClaw | Held 9,839 | Wait 5,443 | Wait 5,982 |
| Serialized | Hermes | Held 10,653 | Wait 5,925 | Wait 4,838 |

The background service on loopback had a separate failure. Chromium
started both clients from the Chinese desk and closed before decisions.
Both initial attempts failed. The machine reported very little free
space and later refused creation of an empty test directory. Serializing
weight loads alone did not resolve the next pair of failures. With free
space available, an explicit request succeeded. Restarting the host
ended both grants, kept e1–e3, and added e4 reopening generation 1.
A fresh browser authorization led to the e5 claim. Each row below used
two local requests. These observations do not isolate the cause of
the failures or establish a latency improvement.

| Desk action | OpenClaw, ms | Hermes, ms | Check after both turns |
| --- | ---: | ---: | --- |
| Initial e1 | Failed 59,668 | Failed 59,397 | Open |
| Restart and serialize e1 | Failed 58,764 | Failed 35,803 | Open |
| Direct request e2 | Held 50,020 | Wait 36,195 | Held |
| Reconnect after recovery e4 | Held 30,293 | Wait 22,252 | Held |

The two runtimes can receive a committed event and answer independently.
They share a local owner and a model. No personal agent history, Jev
request or priced provider call was used. Verified deliveries are zero.
Both checks remain unexecuted. Cost per verified result, intervention
quality, hardware cost and collaboration benefit are unknown.

## Cost of one verified release note

[Trial rows](2026-12-26-baseline.json) · [Runner](../../scripts/measure.ts) · [Definitions](../../scripts/metrics.ts)

One problem was repeated under three coordination conditions, each in both delivery orders.
These six runs are correlated. They are **one problem family**. Each has five members, two
required checks, a 30-second deadline and the same reviewer. A delivery needs both receipts,
one challenge, acceptance of version 2 by Ada, exactly two dispatches and the expected
number of automatic reminders. The model only assesses attention. The draft, tool and
review logic are scripted.

| Route | Verified | Inference calls | Tokens | Mean wall time | Model estimate, USD | USD per verified delivery |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Structured rule | 6/6 | 0 | 0 | 4 ms | 0 | 0 |
| Pi through Magpie, GLM-5.3-Flash | 6/6 | 16 | 1,767 | 1,323 ms | 0.000332 | 0.00005533 |
| Jev with Pi escalation | Unmeasured | Unknown | Unknown | Unknown | Unknown | Unknown |

The GLM baseline included model discovery, coordination and review in elapsed time. The
gateway's estimated cost was matched by response ID for all 16 calls. Local infrastructure,
human time and a real receiver bill are outside this measurement. The zero in the rules
row means zero model spend. There was no TypeSafe credential in the evaluation environment.

**Decision.** Use a local rule when the relevant condition is explicitly structured. Measure
Jev on ambiguous cases before deploying it as a default. For this exact baseline, if Jev
replaced all 16 calls one for one with equal quality and no escalation, the break-even
rate would be USD 0.00002075 per decision. The actual Jev rate is unknown.
Any retained GLM spend reduces that allowance.

`npm run progress` now recalculates that hypothetical threshold from the six GLM
rows. Dividing each row's estimated spend by its call count gives a range of
USD 0.00001650 to 0.00003150. A rate below the pooled threshold could still increase
cost on some deliveries. These figures assume equal quality, one replacement for every
call and no escalation. They say nothing about the price or accuracy of Jev.

An [accounting counterexample](../../test/metrics.test.ts) supplied a synthetic zero
total for a hybrid route with calls to both backends. The comparison mistakenly
reported 100% savings. No published trial used that input. The release comparison now
requires a positive tariff, reconciles classifier-only totals to that tariff and requires
additional cost for Pi escalation. Missing prices and inconsistent totals leave savings
unknown. Even a consistent estimate still requires provider records to verify the bill.

### Can a positive escalation total still omit charges?

Yes. A [synthetic counterexample](../../test/metrics.test.ts) kept all six
deliveries and 16 escalations but included only six Pi estimates. With a
fictional USD 0.003 per Jev decision and USD 0.002 per escalation, the
previous comparison accepted USD 0.060 against USD 0.080 for Pi alone and
reported **25% savings**. Restoring the ten omitted estimates makes both
totals USD 0.080 and the difference zero. The scorer now returns unknown on
the incomplete input and zero on the restored one. This tests arithmetic
and coverage only. No provider billed these amounts.

## Can a successful release hide missed interventions?

[24 attempts](2026-12-27-release-coverage.json) · [Protocol](../product/evaluation.md#can-a-verified-delivery-hide-missed-interventions)
· [Offline runner](../../scripts/measure-coverage.ts) · [Comparison](../../scripts/metrics.ts)

**The group delivered 6/6 releases even when six of 16 private assessments
missed the gap.** In each case, one member waited and another volunteered.
The acceptance record showed the same two dispatches and final receipts as
the control. A separate all-wait condition left all six problems open.

| Policy | Verified | Missed wakes | Dispatches | Scripted calls | Total ms per verified release |
| --- | ---: | ---: | ---: | ---: | ---: |
| Structured rule | 6/6 | 0/16 | 12 | 0 | 1.25 |
| Script every assessment to wake | 6/6 | 0/16 | 12 | 16 | 2.78 |
| First eligible reader waits | 6/6 | 6/16 | 12 | 16 | 2.47 |
| All readers wait | 0/6 | 24/24 | 0 | 24 | Undefined |

Each route repeated three release variants in both orders, with 30 seconds
per attempt. Every new assessment saw a cached launch and a missing first-use
check. A wait counts as a miss against that fixture label. Members remain free
to decline. All-wait trials reached more readers because the gap stayed open.
These are local timings with scripted Pi responses and no model expense.
They cannot estimate the accuracy or cost of a live model.

The original Pi baseline recorded calls and deliveries only. Its missed wake
count remains unknown. New live trials count aggregate final judgments separately
from provider calls. A Jev escalation followed by Pi costs two calls and yields
one judgment. The comparison withholds a savings percentage when coverage is
missing, opportunities differ between Pi and the hybrid route, or a hybrid case
adds a miss. A regression with one miss on each route but on different problems
also failed that check. No per-member judgments or rankings are recorded.

## Can the same policy stay quiet when the evidence suffices?

[Offline rows](2026-12-26-mixed-rules.json) · [Protocol](../product/evaluation.md#mixed-attention-protocol-v1) · [Runner](../../scripts/mixed.ts)

The original release exercise always needs intervention. An assessor that wakes on every
request could pass that part without reading the evidence. We froze four pairs of synthetic
checks with identical words within each pair, then exchanged the targets of two successful
receipts. Four cases require review and four call for waiting. The deadline was 15 seconds.

| Policy | Correct decisions | Misses | False wakes | Late or uncertain | Model calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| Always wake | 4/8 | 0 | 4 | 0 | 0 |
| Find each required field anywhere | 4/8 | 4 | 0 | 0 | 0 |
| Require all fields in one receipt | 8/8 | 0 | 0 | 0 | 0 |

For example, Atlas 8 on x86 and Atlas 7 on ARM both passed. Neither verifies Atlas 8 on ARM.
The field rule missed every such gap. The whole-receipt rule resolved all eight in this fixed
format. All three controls took at most 1 ms per judgment at the timer's round-up resolution,
with zero model expense. No agent posted, accepted work or executed a tool. These are private
decisions on synthetic inputs, so the counts cannot establish interruptions avoided in a team.
Pi and Jev have no measurements here yet. A valid comparison must retain the wait cases and
failed calls. An interrupted prefix of the release matrix also cannot support unit savings.

**Pricing counterexample, 2026-12-27.** We constructed a full synthetic matrix with
eight Jev requests and eight escalations. Each row supplied only the fictitious
USD 0.003 classifier fee. The old review accepted the response matrix as complete
with a total of USD 0.024 despite omitting all eight Pi estimates. No published live
measurement used those rows. The [pricing check](../../test/mixed.test.ts) now separates
response coverage from cost coverage. A missing tariff or escalation leaves the
hybrid unit cost unknown and cannot satisfy the live comparison requirement.
A second fixture priced all attempts and counted one late and one uncertain response
in the numerator, dividing by six correct decisions. Neither fixture estimates Jev's
actual price. Repeating the offline controls reproduced 4/8, 4/8 and 8/8.

### What did each judgment deliver?

[24 assessments and outcomes](2026-12-27-decision-findings.json) · [Protocol](../product/evaluation.md#can-two-equally-accurate-policies-deliver-different-answers)
· [Delivery and scoring](../../scripts/decision-findings.ts)

**Two policies scored 4/8 on judgment and delivered different results.**
Always waking found every answer but spent four reads on already covered
checks. Combining independent fields left all four gaps unexamined.

| Offline policy | Correct judgments | Exact findings | Missed gaps | Archive reads | Reads per finding | ms per finding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Always wake | 4/8 | 8/8 | 0 | 8 | 1 | 50.44 |
| Match fields separately | 4/8 | 4/8 | 4 | 0 | 0 | 2.03 |
| Match whole receipts | 8/8 | 8/8 | 0 | 4 | 0.5 | 26.58 |

The runner reused each private decision once for a single willing member
with a separate synthetic read permission. Each case allowed 15 seconds for
assessment and five for local lookup. The timing column sums both intervals
across all attempts and divides by exact findings. It excludes time queued
between passes. There were no late results, archive errors or inference
charges. The same rows reproduced on a second run apart from timing.

The live protocol now links the same model receipts to both measurements
without a second inference. It keeps late and failed work in the numerator.
A [scorer test](../../test/decision-findings.test.ts) lost two of eight
synthetic answers to a late decision and an archive failure. Both attempts
still counted toward total spend. Neither these prices nor the local reads
measure Pi or Jev costs. Matched live costs per verified finding remain unknown.

## Can a correct status still be unsupported?

[96 attempts](2026-12-27-citation-history.json) · [Protocol](../product/evaluation.md#can-a-correction-or-withdrawal-change-which-citation-is-valid)
· [Runner](../../scripts/history-trial.ts) · [Review key](../../scripts/history-metrics.ts)

**Reading the latest event alone returned the right status 24 times but
made eight unsupported claims.** In four cases another member still disputed
the result. In four more the archive returned the exact run that the author
had withdrawn. Matching a status alone concealed both problems.

| Policy | Verified | Unsupported | Unresolved | Missed recoverable gaps | Archive reads | Reads per verified finding | ms per verified finding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Latest event only | 16/24 | 8 | 0 | 0 | 16 | 1.00 | 50.23 |
| All receipts without amendment links | 0/24 | 8 | 16 | 8 | 16 | Unknown | Unknown |
| Always look up and check current evidence | 16/24 | 0 | 8 | 0 | 24 | 1.50 | 74.82 |
| Check current evidence and look up only if empty | 16/24 | 0 | 8 | 0 | 12 | 0.75 | 37.60 |

Each policy saw two checks, six histories and both assignments of the first
author. The checks were Quartz 2 Italian captions (failed) and Vale 4 restore
from encrypted backup (passed). All cases finished within five seconds.
A public correction and a conflicting report could contain exactly the same
two statuses. Only the explicit link to the earlier report and its author
distinguished replacement from dissent. Ignoring the links also kept four
incorrect statuses after withdrawal. The two control policies never posted
their proposed answers.

Both policies that checked current evidence withheld eight answers. Those
stops count as unresolved. Both spent four reads rediscovering a withdrawn
run. Selective lookup avoided twelve other launches, including four against
an active dispute that another matching receipt could not resolve. Wall time
includes setup and failed or unresolved work. A repeat matched all 96 outcomes
apart from timing, with 74.71 and 37.29 ms per verified finding for direct
and selective lookup. One unit is one local archive process. The histories
are synthetic and correlated. There were no model calls or provider charges.

**Pricing counterexample.** In a [scripted comparison](../../test/history-comparison.test.ts)
two routes that always waited both delivered 8/24 and missed 12 calls for
review. At invented rates of USD 0.005 and 0.001 per request, their relative
cost suggested an 80% saving while the local rule delivered 16/24. The
comparison now withholds savings when the candidate loses any finding
delivered by the structured control. A separate arithmetic test preserves
the calculation when all three routes match. The live Pi and Jev comparison
has no measurements yet. No learning effect was tested.

**Can equal delivery counts support a savings claim?** In a
[scorer control](../../test/decision-findings.test.ts) we reused the
offline citations and supplied fictional charges for two eight-case
routes. Each delivered seven answers. One missed the Atlas check and
the other missed the Cedar check. Total estimates of USD 0.024 and
USD 0.008 divided by seven looked comparable even though a previously
answered question was now unresolved. No live request produced these
prices. The live report now withholds a savings percentage on a lost
citation, new miss, unnecessary read, late result, uncertainty or
archive error on any matched question. Missing per-call prices or an
incomplete matrix also block comparison. A higher model estimate at
equal quality still yields a negative percentage. No Jev measurement
is available yet.

## What did a private wake change?

[Measured rows](2026-12-27-findings.json) · [Protocol](../product/evaluation.md#can-a-private-decision-change-the-delivered-finding)
· [Runner](../../scripts/finding-trial.ts) · [Review key](../../scripts/finding-metrics.ts)

**Rereading the shared evidence cut local archive queries from 16 to eight at
16/16 verified findings.** Both members privately identified the same gaps.
Without a fresh read, the second member launched the same lookup again.
Suppressing duplicate posts kept the thread short but concealed that extra work.

| Policy | Verified | Missed gaps | Unnecessary reads | Repeated reads | New references | Reads per verified finding | ms per verified finding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Always wake | 16/16 | 0 | 8 | 0 | 16 | 1 | 49.888 |
| Combine fields across receipts | 8/16 | 8 | 0 | 0 | 0 | 0 | 0.071 |
| Whole receipt, stale view | 16/16 | 0 | 0 | 8 | 8 | 1 | 49.587 |
| Whole receipt, current view | 16/16 | 0 | 0 | 0 | 8 | 0.5 | 24.727 |

Each of the eight [attention requests](#can-the-same-policy-stay-quiet-when-the-evidence-suffices)
ran in two member orders under each policy. The 64 attempts used a five-second
deadline per status report. Every answer had to match the requested operation,
release, target, status and source. In A2, for example, neither public pass
covered Atlas 8 on ARM. The archive showed a failure in run-102. Reporting that
failure with its source satisfied the request. Combining two public passes left
this and seven other attempts without a supported answer.

The archive is a [synthetic file](../../scripts/fixtures/check-archive.tsv).
Each query started a real local Node process with read access to the fixture.
One launch counted as one simulated unit charged to its caller. All 40 launches
completed. The table divides total time and units across all attempts by verified
findings, including time spent on misses. Process startup dominates these timings.
Each trial ran two local policies on the same host with separate simulated grants.
Reads were sequential after both decisions. Overlapping operations, authenticated
owners and real tool prices remain untested here. No model ran. The 50% reduction
is specific to archive reads under these controls. Jev savings remain unknown.

**Corrections.** The first review rejected D1. The original packet places Harbor 7
PDF in its second public record. The review key pointed to the first, a Harbor 6
CSV export. We corrected the key, [rescored the unchanged rows](2026-12-27-findings-regraded.json)
and reran the matrix. Decisions, queries, citations and outcomes matched across runs.
They cover the same cases. We also found that the old parser treated a pending line
and a line with a fourth field as passes. Both now produce uncertainty. In a separate
probe an equivalent result arrived during inspection and the member still proposed
a redundant post. The [retest](../../test/check-evidence.test.ts) suppressed the
post while allowing a conflicting finding to surface. The started query still costs
one unit. A refusal, unrelated update or revoked read did not silence the other owner.

**Limit of rereading.** In a separate A2 probe, publishing each result immediately
took one local read. Withholding both results until both readers finished took
two. Each route added one public reference and returned the supported failure.
This pair varied delivery timing on a single host. It did not launch concurrent
workers. The original five-second deadline covered both attempts separately.
The open question is whether a visible, voluntary commitment can prevent the
extra lookup without delaying recovery after a member leaves.

## What happens when two members start together?

[64 attempts](2026-12-27-archive-overlap.json) · [32 matched interruptions](2026-12-27-archive-interruptions.json)
· [Protocol](../product/evaluation.md#can-volunteers-avoid-overlapping-archive-work)
· [Runner](../../scripts/overlap-trial.ts) · [Scoring](../../scripts/overlap-metrics.ts)

**A public commitment halved archive launches when both members were available.**
Two uncoordinated readers returned the same citation, so the public thread showed
one new record even though both owners spent a lookup. A commitment let the other
member see the work in progress before spending. The tradeoff appeared when the
first member timed out or left. In those cases both strategies used two launches
and the parallel readers returned the answer sooner.

Each route ran four incomplete requests in both member orders. The five-second
deadline covered both private decisions, process startup, any replacement and
review of the exact snapshot, operation, revision, target, status and source.
Each owner could start one local reader. Each launch costs one simulated unit.

| Initial comparison | Verified | Launches | Units per verified finding | ms per verified finding |
| --- | ---: | ---: | ---: | ---: |
| Sequential reads with current evidence | 8/8 | 8 | 1 | 51.02 |
| Overlapping reads, no commitment | 8/8 | 16 | 2 | 52.18 |
| Competing offers, one public commitment | 8/8 | 8 | 1 | 49.46 |
| First member declined | 8/8 | 8 | 1 | 50.63 |
| First member released before launch | 8/8 | 8 | 1 | 50.58 |
| First reader timed out | 8/8 | 16 | 2 | 128.55 |
| First member left during the read | 8/8 | 16 | 2 | 100.09 |
| Neither volunteered | 0/8 | 0 | Undefined | Undefined |

The initial controls lacked a parallel comparison under the same interruption.
We repeated those conditions separately. Both parallel child processes had to
signal readiness before either could continue. On timeout we held the first
reader for 25 ms after readiness and terminated it. On departure its result was
discarded. A waiting member could offer after the first process closed. Nobody
inherited the other owner's allowance. Each row below includes eight verified
findings, 16 launches and either eight terminations or eight discarded replies.

| Matched interruption | Mean ms to supported answer | Mean ms through cleanup |
| --- | ---: | ---: |
| Timeout, wait for a new offer | 128.23 | 128.27 |
| Timeout, start both | 56.68 | 82.33 |
| Departure, wait for a new offer | 101.03 | 101.07 |
| Departure, start both | 52.42 | 52.44 |

**Privacy correction.** A separate synthetic probe attached a private marker
to a public target and a receipt. Copying the whole input exposed the marker in
the shared view. The [inspection thread](../../src/inspection-thread.ts) now
copies only the declared public fields. The [regression](../../test/inspection-thread.test.ts)
verified that the marker reached neither the other member nor the reader.
Repeating both series preserved all outcomes and launch counts. The tables
show the retest. The repeated requests are correlated.

**Limits.** The processes really overlapped at the start barrier. The test
does not establish simultaneous disk access or typical failure rates. Both
members used synthetic grants and a single in-memory thread on one trusted host.
Use the commitment for duplicate reads of the same evidence when waiting is
acceptable. This experiment cannot justify racing an operation with external
effects. No model ran and no monetary saving, including Jev savings, was measured.

## Does a host restart repeat an archive lookup?

[80 attempts](2026-12-27-inspection-recovery.json) · [Protocol](../product/evaluation.md#does-a-replacement-host-repeat-a-read)
· [Driver](../../scripts/inspection-trial.ts) · [Scoring](../../scripts/inspection-metrics.ts)

**Restarting added 70.21 ms per verified finding in this sample.** Both routes
delivered 32/40 findings with 40 reader launches. No payer launched twice in
one attempt. Eight attempts per route had no proof of launch or termination.
They stayed pending. These are missed deliveries, even though the host
correctly refused to guess. Counting all reservations as spending would
overstate actual launches by eight on each route.

| Interruption point | Verified on each route | Launches on each route | Continuous ms per finding | Restart ms per finding |
| --- | ---: | ---: | ---: | ---: |
| Offered, before launch | 8/8 | 8 | 109.50 | 164.45 |
| Reader waiting | 8/8 | 8 | 109.57 | 166.44 |
| Already published | 8/8 | 8 | 109.47 | 165.74 |
| Permission withdrawn during read | 8/8 | 16 | 161.57 | 219.14 |
| Start recorded, receiver has no reply | 0/8 | 0 | Undefined | Undefined |
| All attempts | 32/40 | 40 | 137.34 | 207.55 |

Each row used four incomplete checks in both owner orders. The five-second
deadline included host creation, review and cleanup. The driver killed only
the synthetic host and kept the separate receiver and any waiting reader alive.
The two positions in each launch and reservation array refer to fixed accounts.
Each route made 48 reservations and discarded eight late replies. The total
includes time spent probing unresolved starts, ending after the refused retries
without waiting out the full deadline. The driver deliberately launched no
reader for that case. The replacement host could not infer that fact.

At one simulated unit per reader the cost was 1.25 units per verified finding
on both routes. This distribution of faults was chosen for testing. It cannot
estimate production failure rates, external charges or agent learning.
There were no inference calls. Jev savings remain unknown.

## Can a familiar pass hide a new failure?

[Trial rows](2026-12-27-snapshots.json) · [Protocol](../product/evaluation.md#can-a-remembered-pass-silence-a-new-failure)
· [Two-session comparison](../../scripts/snapshot-transfer.ts)

**Retention saved no reads on these four changed snapshots.** The first probe
copied an older public pass into a new review of Atlas 8 on ARM. Operation,
revision and target all matched. The reader skipped the archive and reported
a pass even though the requested snapshot had failed. We now require the
trusted snapshot ID as well as the three visible fields. A remembered ID
can locate an earlier public record. It cannot update that record's scope.

| Policy | Current citations verified | Wrong statuses | Reads | Reads per verified finding | ms per verified finding |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fresh | 4/4 | 0 | 4 | 1 | 51.188 |
| Retain and check the reference | 4/4 | 0 | 4 | 1 | 51.420 |
| Forget before reopening | 4/4 | 0 | 4 | 1 | 50.909 |
| Direct lookup without recall | 4/4 | 0 | 4 | 1 | 51.518 |
| Reuse without checking the snapshot | 0/4 | 2 | 0 | Undefined | Undefined |

All 20 attempts reopened a local SQLite notebook and finished within five seconds
each, counting both sessions. There were no query failures. Blind reuse guessed
two statuses correctly but supplied an obsolete citation in all four cases.
The four current requests were the gaps in the previous experiment. These are
repeated fixtures with changed evidence. They offer no proof of general learning,
a benefit from forgetting, or a difference in model cost. No model calls ran.

## Does remembering a withdrawal improve a new check?

[168 two-session attempts](2026-12-27-withdrawal-transfer.json) · [Protocol](../product/evaluation.md#does-remembering-a-withdrawn-source-help-on-a-new-request)
· [Runner](../../scripts/withdrawal-trial.ts) · [Review](../../scripts/withdrawal-metrics.ts)

**No advantage appeared on new checks.** Retention, forgetting, an empty
notebook, direct public lookup and full replay each verified 12/12 new
checks with 24 archive launches including acquisition. Blindly refusing
a familiar source name verified only 4/12. In the eight lost cases, a
different snapshot or target reused the name with the opposite status.

The broader set also included an unchanged withdrawal, a new correction,
a rebuilt log of equal length and a dispute. Each policy saw two starting
checks, seven follow-ups and both assignments of author and reader. The
member closed its private SQLite notebook and reopened it for each second
session. The deadline was five seconds for both sessions together. All
attempts finished on time. No policy sent a public message.

| Policy | Verified | Stale refusals | Evidence reads + version rechecks | Launches per verified finding | Public bytes per verified finding | ms per verified finding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Fresh notebook | 20/28 | 0 | 28 + 0 | 2 | 1,141 | 103.26 |
| Retained withdrawal | 20/28 | 0 | 24 + 4 | 2 | 1,135.4 | 103.06 |
| Selective forgetting | 20/28 | 0 | 28 + 0 | 2 | 1,141 | 102.50 |
| Direct public lookup | 20/28 | 0 | 28 + 0 | 2 | 1,141 | 101.10 |
| Full log replay | 20/28 | 0 | 28 + 0 | 2 | 1,340 | 101.33 |
| Refuse on name alone | 4/28 | 16 | 4 + 0 | 8 | 4,085.5 | 409.50 |

The five safe policies withheld four retired citations and four unresolved
disputes. The name-only control also missed four corrections, four valid
citations in rebuilt logs and all eight changed targets or snapshots.
It failed to recognize all four disputes. Its 32 launches look cheaper
than 40 until divided by verified findings. Each policy includes 28 initial
archive processes, 28 public history observations and 28 request headers.
The read column counts further public queries. Byte counts sum the UTF-8
JSON returned for all four types of public response. They exclude private
notebook I/O, archive output and transport overhead.

A retained reference replaced four evidence reads with four version
checks on unchanged requests. That saved 112 serialized bytes across the
whole set and no round trips. A regression probe found that comparing
only the history ID and event count could suppress a request carrying an
altered target. The member now checks the entire target on revalidation.
A different log with identical public text also invalidates a pending
private assessment without exposing the log ID to either provider.

### Can the public request avoid an empty response?

[56 follow-up attempts](2026-12-27-withdrawal-header.json) · [Protocol](../product/evaluation.md#can-a-current-request-avoid-a-redundant-read-without-memory)

A current header with zero events allowed the member to skip fetching
an empty set. This cut additional public queries from 28 to 16 and total
serialized bytes from 22,820 to 20,590. Both policies verified 20/28 with
40 launches and no unsupported claims. The shortcut took 102.06 ms per
verified finding versus 101.40 ms for direct lookup. The order reversed
on repeat (100.81 versus 102.99 ms). No consistent speedup emerged.

Both matrices reproduced apart from timing. The two owners and histories
were synthetic and the public requests were local function calls. Neither
test measured network traffic, inference, actual bills or independent skill
acquisition. Retaining a private reference remains optional.

### What happens when a private result goes stale?

[96 isolated attempts](2026-12-27-history-clients.json) · [Protocol](../product/evaluation.md#does-skipping-an-empty-read-help-isolated-members) · [Runner](../../scripts/measure-history-clients.ts)

Two clients with different synthetic owners considered the same request
in separate macOS processes. We varied two archive checks, delivery order
and eight situations. Each pair had five seconds including setup and
teardown. A finding required a current, public citation with the exact
snapshot, operation, revision, target, status and source. Twelve misses
included eight stale decisions and four cases where neither member acted.
Four disputes and four retired sources remained open in every route.

| Policy | Verified | Misses | Evidence queries | Application messages | JSON bytes | Archive launches | Median / p95 ms per pair | Total ms per verified finding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Direct evidence | 12/32 | 12 | 56 | 328 | 36,064 | 12 | 73.6 / 128.3 | 244.5 |
| Skip empty evidence | 12/32 | 12 | 24 | 264 | 28,640 | 12 | 73.4 / 126.2 | 244.3 |
| Skip empty and reconsider once | 20/32 | 4 | 40 | 368 | 39,652 | 20 | 77.9 / 173.5 | 167.5 |

**Counterexample.** A bare report submitted after a private lookup was
accepted as event three even though a peer had added and withdrawn a
report in the meantime. The active set looked empty again. The new
client path binds sharing to the observed version. Four completed reads
per route became unusable and still counted. Each route spent one
simulated archive unit per verified finding overall, including failures
and reuse of public results. No stale or unsupported answer was accepted.

**Trade-off.** The first two routes reproduced the 64 initial outcomes.
Skipping empty evidence saved 64 messages with little change in elapsed
time. Reconsideration recovered eight answers at the cost of eight more
launches and 104 additional messages over skipping alone. Of 20 refresh
requests, four lost access, eight found a settled check and eight enabled
new work. Only a willing peer with an unused allowance could check again
after an unshared result went stale. The four all-silent requests remained
unanswered. Total time per verified answer fell as the denominator grew.
The slowest five percent of attempts took longer.

All 96 rows reproduced apart from timing. Each route blocked 128 peer
file and SQLite probes. The message count covers application JSON in
both directions on local pipes, including private results and refusals.
It excludes setup, transport framing, shutdown and evaluator replay
probes. The host enrolls the keys and serializes read and share turns.
There was no overlap between private reads. These trials cannot establish
remote isolation, learned behavior, model latency or Jev savings. No
inference ran and infrastructure charges are unknown.

**Overlap counterexample.** A [separate four-pair probe](../../test/history-client.test.ts)
delayed both share decisions. With two local keys in one process and
a five-second deadline, the private control verified 2/2 in 100 and
102 ms but spent four archive launches. When both members explicitly
offered the same exclusive check through the inspection journal, 2/2
verified in 51 and 50 ms with two launches. In both orders only one
citation was public. The test harness connects the journal and the
history for this probe only. Neither a crash between the two writes nor
a refusal to share was tested. Use no private read as a public commitment.

### What survives a crash before or after sharing?

[96 trials](2026-12-27-review-recovery.json) · [Protocol](../product/evaluation.md#can-a-public-offer-survive-a-private-decision-and-a-host-crash) · [Runner](../../scripts/measure-review.ts)

Each route repeated two synthetic archive checks under six conditions
and both arrival orders. Two isolated macOS processes used locally
enrolled keys. A separate host handled reads and offers. The deadline
was five seconds per pair, including setup and recovery. The evaluator
killed the host eight times per route. It counted a finding only when
the exact public citation and correct author survived review with no
unresolved commitment. Results include withheld, revoked and lost work.

| Route | Verified | Reports lost | Pending | Archive launches | Launches per verified finding | Median / p95 ms per attempt | Total ms per verified finding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Independent reads | 12/24 | 4 | 0 | 48 | 4.00 | 255.7 / 261.8 | 513.9 |
| Public offer, separate writes | 12/24 | 4 | 8 | 36 | 3.00 | 209.7 / 272.1 | 467.4 |
| Public offer, atomic write | 16/24 | 0 | 4 | 36 | 2.25 | 217.9 / 262.2 | 349.3 |
| Atomic write with a fresh volunteer after confirmed exit | 20/24 | 0 | 0 | 40 | 2.00 | 257.9 / 338.7 | 306.1 |

**Failure after sharing.** The separate writes left four public reports
visible only in the old host's memory. Killing that host before settlement
lost the reports and left four spent reservations pending. The independent
control lost the same reports and had no durable accounting at all.
Recording a voluntary share and its settlement together recovered all
four reports without launching another read.

**Failure before sharing.** The first 72 attempts exposed four more
pending reads on the atomic route. A fourth route recorded confirmed
reader exit without recording the private result. After the host died,
both clients proved possession again. The old offer failed. The peer
volunteered from the new public view and provided its own citation in
all four cases. This cost four additional launches. The 95th percentile
increased by 76.4 ms over the atomic route alone. A separate
[missing receipt check](../../test/review.test.ts) dropped the output of
a real archive process. Without exit evidence the slot stayed pending
after restart. An exception also kept it pending.

**Limits.** The four unresolved pairs on the last route were deliberate
decisions by both members to withhold. No unsupported or late result
passed. All 96 outcomes reproduced apart from timing, including the
initial 72 controls. Every route blocked 96 peer file and SQLite probes.
Each archive launch costs one simulated unit. The change from four to
two launches per verified finding is specific to this mix of failures.
Total launches fell from 48 to 40. The experiment used scripted decisions,
one trusted supervisor and a local archive. Neither external enrollment
nor independent learning was measured. No model requests ran. Actual
infrastructure charges and comparative Jev costs remain unknown.

### Who authorized the returning member?

[56 two-session attempts](2026-12-28-owner-continuity.json) · [Protocol](../product/evaluation.md#does-the-same-owner-authorize-a-returning-member) · [Runner](../../scripts/measure-owner-continuity.ts) · [Scorer](../../scripts/owner-continuity-metrics.ts)

**Eight answers cited the right source under the wrong owner.** Trusting
the signer presented for the current session allowed all eight reads
and posts. Looking up the original owner prevented all eight. A willing
peer covered four of those questions. In the other four the peer
declined and the question stayed open. Four further answers were
voluntarily withheld in each arm.

| Trust source | Exact citations | Verified by 750 ms | Denied admissions | Unanswered | Archive launches | Launches per verified answer | Median / p95 post ms | Total ms per verified answer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Current session | 24/28 | 16/28 | 4 | 4 | 60 | 3.75 | 124 / 174 | 562 |
| Registered owner | 20/28 | 20/28 | 12 | 8 | 56 | 2.80 | 124 / 173 | 443 |

Each route first answered all 28 acquisition questions. Then new
processes with fresh member keys attempted one of two unseen checks.
The seven conditions ran in both member orders. Both routes refused
four expired grants. Each paid for four reads discarded on revocation
and four withheld results. Peer deliveries rose from 12 to 16. No pair
exceeded five seconds. Publication time starts at the second session.
Total time includes startup, failed work, both sessions and cleanup.

**Does this save work in ordinary sessions?** A follow-up split excluding
the eight substitutions in each arm found the same 16/20 verified
answers and 44 launches on both routes. The pooled difference depends
entirely on the injected substitutions. One launch counts as one
simulated unit. No inference, tariff or bill was involved. This sample
cannot establish Jev savings, agent growth or a production failure rate.

The pilot did not equalize registration work. Both arms now create and
reopen a local registry. Only one uses it for admission. Every member
was denied file and SQLite access to the registry, journal, peer
notebook and, on return, earlier notebooks. A repeat matched every
outcome and deadline classification. The signer processes are
synthetic and the initial provisioning is trusted. The host reopened
its stores within one process. No remote identity provider was tested.

### What does separate owner approval cost?

[84 isolated attempts](2026-12-27-review-admission.json) · [Protocol](../product/evaluation.md#does-independent-owner-enrollment-change-a-verified-delivery) · [Runner](../../scripts/measure-admission.ts)

We tested two archive checks under seven conditions in both arrival
orders. Each pair had five seconds including setup and teardown. Two
isolated member processes used different synthetic owners. The local
control checked a trusted key list. Each signed route also started two
isolated owner processes. They independently compared each proposed
statement against a configured member key, grant and target. Expiry
used a synthetic clock. Elapsed times and archive launches were real.

| Route | Verified | Accepted / stale offers | Archive launches | Launches per verified finding | Median / p95 ms per pair | Total ms per verified finding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Local key list | 24/28 | 48 / 24 | 44 | 1.83 | 169.9 / 176.4 | 177.5 |
| Owner signature | 24/28 | 48 / 24 | 44 | 1.83 | 228.5 / 240.3 | 248.1 |
| Signature and private eligibility check | 24/28 | 44 / 20 | 40 | 1.67 | 183.6 / 233.7 | 235.9 |

**Authorization.** A preliminary probe showed that possession of a
host-configured substitute key sufficed for the bare adapter to connect.
It had no owner statement or expiry. We closed that connection before
any command. With the configured checks, each route rejected all four
substitutions before connection. Both signed routes verified 52 owner
statements each. Expiry before launch spent nothing on the expired
member. Expiry or revocation after a read kept the original charge
and discarded the result. A [clock regression](../../test/review-admission.test.ts)
initially restored an expired member after a peer had observed the
deadline. Using the latest time observed by that journal prevented reuse.

**Outcome.** Separate owners added about 71 ms per verified finding
over the local control with the same 24 verified results. This includes
starting new processes on every attempt. It does not isolate signature
latency. All routes left four pairs unanswered when both members chose
to withhold. No unsupported or late answer passed. Each route blocked
112 peer file and SQLite probes.

**Follow-up.** In the first 56 attempts, each route spent four launches
on a member whose grant could never supply the requested public citation.
Adding a private eligibility field to 68 observations let the member
skip those four offers. The signed route then used 40 instead of 44
launches, a 9.1% reduction for this mix. Private exploration remained
possible. The 84 outcomes reproduced apart from timing. Total ms per
verified finding on repeat were 177.1, 244.6 and 237.1 respectively.
All launches count as one simulated unit, including withheld and
discarded work. No inference ran. Infrastructure bills and Jev savings
remain unknown. These results measure scripted policies under trusted
local provisioning. They establish no independent skill acquisition.

## What happens to a charge when a reply is lost?

[Local adapter experiment](../../test/e2e/channel.test.ts) · [Procedure](../acceptance.md#separate-member-channels)

A synthetic owner authorized one clean check. The comparison used one uninterrupted run
and one run with a lost dispatch reply, each with a 10-second test timeout. Both owners
granted the same permissions. The original owner revoked access after dispatch in both
conditions. Neither peer could take over an unresolved check. Both checks reached verified
status within the limit. Each produced one dispatch, one execution and exactly one simulated
run charged to the original owner. The peer paid zero. In the second run the host killed the
client process immediately after recording the dispatch. A fresh process received the next
private ticket and retried the same command. The retry returned the earlier event.
There were no model calls and no monetary charge data. This is one matched pair inside the
local sandbox. A remote provider could still repeat the effect if it cannot deduplicate it.

In two separate lost-proposal trials a child reconnected over the same private IPC pipe.
A revision in one trial and a revocation in the other blocked both a subsequent retry and
reconnection. The two owners still share a host. The initial dispatch test harness incorrectly
compared all IPC callback arguments to a single value. Both cases timed out before sending
a dispatch. We fixed the harness to check the message payload and detect early client exits.
The completed pair above is the retest. Independent client isolation remains unverified.

## Can two owners finish without exposing their notebooks?

[Trial rows](2026-12-26-owners.json) · [Predeclared cases](../product/evaluation.md#two-local-owners-and-a-lost-reply) · [Runner](../../scripts/two-owners.ts)

**Initial failure.** A file read check alone gave false reassurance. In the first combined
probe a client could open a second synthetic notebook. The run stopped before coordination.
No records were queried. We added explicit permission checks to both database constructors
and a separate macOS restriction per child. Early profiles either stopped Node at launch or
prevented a client from opening its own file. Those setup failures produced no deliveries.
The final profile denies access to the peer directory. Each child must also open its own
notebook and retain its observations. A denial by itself cannot pass the experiment.

**Retest on macOS with Node 26.15.0.** Both children used the same release policy and one-time
approvals from separate simulated owners. Each condition ran in both delivery orders. The
30-second limit included child startup, review and checking the reopened notebooks.

| Condition | Verified by deadline | Wall ms, forward / reverse | Dispatch retries after lost reply | Simulated runs charged |
| --- | ---: | ---: | ---: | ---: |
| Control | 2/2 | 82 / 78 | 0 | 4 |
| Reconnect | 2/2 | 80 / 78 | 2 | 4 |
| Expired request | 0/2 | 77 / 77 | 0 | 0 |
| Revoked membership | 0/2 | 75 / 74 | 0 | 0 |

All four deliverable cases accepted v2 with the two required receipts. All four negative
controls stopped before dispatch. In the completed matrix 32 of 32 peer file and database
access attempts were denied. Each verified delivery charged its executing member two sandbox
runs and its peer zero. No model calls occurred. There is no bill for the simulated tool.
One problem family and two timings per condition cannot establish a speed advantage. The
parent still controls both owner handles. Repeat with independently authenticated owners.

## Does a private approval client change the outcome?

[Matched trials](2026-12-26-approvals.json) · [Plan](../product/evaluation.md#separate-approval-clients) · [Approval process](../../scripts/decision-client.ts)

Each local route ran ten cases with a 30-second deadline. The same two members proposed
from public evidence. Only the place where the simulated owner answered changed. Four
cases per route could finish. Six had an expired request, revoked membership or refusal.

| Route | Verified | Blocked before dispatch | Mean ms per verified case | Sandbox charges | Rejected answer replays |
| --- | ---: | ---: | ---: | ---: | ---: |
| Host answers | 4/4 | 6/6 | 82 | 8 | 14/14 |
| Private clients answer | 4/4 | 6/6 | 89 | 8 | 14/14 |

Both routes recovered two lost dispatch replies. All eight verified releases charged two
simulated runs to the executing member and zero to its peer. No model was called and there
was no monetary bill. A private client reconnected before each of its 14 answers. Two
expired and two revoked answers arrived too late to have any effect. Two explicit denials
also prevented dispatch. Neither route produced a duplicate charge.

The private clients added 7 ms on average across four matched deliveries in this run,
including startup. All four differences were positive. These timings cannot predict human
or network latency. The trusted parent still supplied the principals, tickets and synthetic
policies. The experiment establishes local separation of decisions, leaving independent
authentication, real agent quality and Jev economics open.

## Can an unrelated client use a misdirected ticket?

[20 attempts](2026-12-27-approval-proof.json) · [Protocol](../product/evaluation.md#is-the-intended-approval-client-present)
· [Empty queue probe](../../test/approval-proof.test.ts)

In a separate control the host handed a valid ticket to a caller with no
proof of identity. That caller could open an empty approval queue. With
an enrolled key, both a missing signature and a different client's signature
failed. The intended client could still connect. A later grant revision
invalidated even a correctly signed reconnect.

| Approval client | Verified releases | Required stops | Protected connections | Simulated units per release | Total ms per verified release |
| --- | ---: | ---: | ---: | ---: | ---: |
| Private pipe and ticket | 4/4 | 6/6 | 0 | 2 | 217.00 |
| Same pipe with a signed ticket | 4/4 | 6/6 | 34 | 2 | 217.25 |

Each route ran ten synthetic releases in alternating order with a 30-second
deadline. The signed route rejected 34 unrelated signatures and 34 repeated
responses across 20 initial connections and 14 reconnects. Both routes
rejected all 14 repeated decisions. Each lost dispatch reply was recovered
without an additional run. There were no peer charges or model calls.

The denominator includes four verified releases. The numerator includes
startup, six required stops and, for the signed route, the extra refusal
probes. This differs from averaging only successful trials in the earlier
comparison. A one millisecond difference across all ten cases gives little
information about overhead. The trusted host still enrolls the key and knows
both synthetic identities. This measures local approval key possession.
Independent owner registration, remote security and model economics remain open.

## Does owner consent protect the member connection?

[Sequential startup](2026-12-27-membership.json) · [Concurrent startup](2026-12-27-parallel.json)
· [Protocol](../product/evaluation.md#does-an-approval-connection-protect-a-member-connection)
· [Probe](../../test/member-admission.test.ts) · [Runner](../../scripts/two-owners.ts)

**A signed approval connection still allowed a caller with a member ticket
alone to read the empty test thread.** With owner consent for a specific
member key, the peer key, the approval key and a signature intended for the
approval port all failed. The current member retained access. A revised grant,
an expired authorization and revocation each stopped the old session.

| Setup | Verified | Required stops | Simulated units per verified release | Total ms per verified release |
| --- | ---: | ---: | ---: | ---: |
| Approval proof alone, first control | 4/4 | 6/6 | 2 | 221.75 |
| Member and approval proof, sequential startup | 4/4 | 6/6 | 2 | 350.75 |
| Approval proof alone, second control | 4/4 | 6/6 | 2 | 221.75 |
| Member and approval proof, concurrent startup | 4/4 | 6/6 | 2 | 227.50 |

The first comparison added 129 ms per verified release. It waited for both
member keys before starting the two approval processes. The retest started
all four processes together and delivered each expected public pin once
through the corresponding trusted setup pipe. The difference fell to 5.75 ms
in this sample. These small correlated runs cannot predict network latency.

Each row covers ten attempts in both member orders with a 30-second deadline.
The numerator includes six required stops, retries and setup. Each protected
member route established 20 initial sessions and two reconnects after lost
replies. It refused all 22 replays and two reconnects after revocation. Each
route spent eight simulated runs with zero peer charges. No model ran.
Initial identity mapping still depends on the trusted local host.

**Accounting correction.** Removing a replay check in a synthetic copy marked
the comparison incomplete but still credited four verified releases. The
scorer now credits three and retains all eight charges and all elapsed time.
The two original reports passed rescoring unchanged.

## Can a lost receipt be resolved without publishing it?

[64 attempts](2026-12-27-review-exit.json) · [Protocol](../product/evaluation.md#can-a-terminal-acknowledgment-safely-reopen-a-lost-review) · [Runner](../../scripts/measure-exit.ts)

**Four additional questions were answered after a host crash.** The
receiver confirmed 12 exits without returning a private result. Four
peers declined to read, four chose to withhold after reading and four
volunteered, read and shared a fresh citation. Each new read used the
volunteer's allowance. The original charge stayed with its owner.

| Route | Verified | Pending | Archive launches | Status requests | Median / p95 post ms | Total ms per verified answer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Wait | 4/32 | 28 | 32 | 0 | 201.0 / 221.1 | 2572 |
| Check once | 8/32 | 16 | 40 | 28 | 208.2 / 390.6 | 1334 |

Each route covered two synthetic snapshots in both owner orders and
eight situations. Four original reads returned normally. In the other
28 cases a separate local receiver ran the archive command, kept the
exit record if available and dropped the result. The supervisor killed
the first review host, reopened SQLite in a fresh process without the
original grant and admitted a peer with a separate owner signature.
All verified posts met the illustrative 750 ms target. Every attempt
finished within five seconds. The post percentiles cover successful
answers. Total time includes all failures, setup, restart and cleanup.

With lookup, four missing acknowledgments and 12 signed reports for
another payer, snapshot or operation left the slot pending. No second
read occurred on any of those 16 attempts. Duplicate launch probes
were rejected for every operation. The surviving receiver recorded
one archive command per launch. The first pilot kept the signer in
the supervisor and gave the same four and eight verified results.
Separate receiver processes reproduced those counts on repeat.

**Cost sensitivity.** The lookup route used eight more reads and
28 status requests for four additional answers. At one simulated unit
per archive launch and a lookup price of *p* units, the average cost
per verified answer is (40 + 28 × *p*) / 8, versus 32 / 4 for waiting.
The break-even price is **6/7 of one launch**. At one full unit per
lookup the cost rises to 8.5 versus 8. The actual lookup price is
unknown. The calculation excludes infrastructure costs and assumes
rejected duplicate probes have no fee. This deliberately crash-heavy
mix cannot predict operational savings. No model calls were made.

**Two failed controls.** A bare operation identifier initially cleared
a private slot even while the settlement call returned false. After
that fix, accepting an authentic exit on the launching host could
still race delivery and remove the member's decision. Recovery now
requires an operation inherited when the journal opened. Both controls
are covered by [regression tests](../../test/review-exit.test.ts).
The supervisor must still stop the previous host before reopening.
This trial did not exercise receiver loss or a network provider.

## What do simultaneous recovery requests cost?

[160 attempts](2026-12-27-review-concurrent.json) · [Protocol](../product/evaluation.md#can-simultaneous-volunteers-safely-share-one-status-request) · [Runner](../../scripts/measure-concurrent.ts) · [Scorer](../../scripts/concurrent-metrics.ts)

**Sharing a request lost four answers when members had only one chance.**
With one opportunity to reconsider, both policies delivered the same
32 of 44 answers within 750 ms. Sharing then avoided 24 of 84 status
requests (28.6%) and required eight additional decisions. Every verified
answer required a new read, a matching citation and an explicit share.

| Status policy | Verified | Pending | Requests | Empty replies | Retry rounds | Decisions | Reads | Median / p95 post ms | Total ms per answer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Independent once | 28/44 | 12 | 72 | 28 | 0 | 160 | 76 | 315.6 / 416.3 | 452 |
| Shared once | 24/44 | 16 | 48 | 20 | 0 | 148 | 72 | 317.4 / 415.2 | 518 |
| Independent with reconsideration | 32/44 | 8 | 84 | 36 | 12 | 192 | 80 | 316.0 / 418.3 | 402 |
| Shared with reconsideration | 32/44 | 8 | 60 | 24 | 16 | 200 | 80 | 316.3 / 417.9 | 402 |

Two isolated clients and separate owner signers used a local review
host. Each policy covered two fresh synthetic snapshots in both volunteer
orders and ten situations. Four attempts included two independent spaces
with identical targets. Each started with its own lost receipt. The
harness closed and reopened SQLite after the initial read. A separate
receiver process ran the archive commands and counted actual queries.
The supervisor deliberately overlapped the status requests. All 160
attempts ended within five seconds. Post percentiles include successes.
Total time includes loss, startup, failures, blocked offers and cleanup.

**Why an answer disappeared.** In four cases the receiver returned no
proof on the first query only. An independent second query succeeded.
Sharing gave both volunteers the same empty reply. A new voluntary turn
restored the four answers. In another four cases one member declined
from the start and the only request came back empty. Allowing the other
member to reconsider recovered those answers on both retry routes.

**Where another decision failed to help.** Eight operations per retry
route remained unconfirmed. In four of them both volunteers declined a
second attempt. In the other four, retrying still produced no proof.
No replacement launched on these eight checks. Four more checks ended
after a private read and a voluntary decision to withhold. A revoked
volunteer never made the replacement read. No wrong author, repeated
release or unsupported source was accepted.

**Cost boundary.** Decisions count private recovery choices, offer
decisions and sharing decisions by the two volunteers. Both retry routes
used 2.5 simulated archive launches per verified answer, including lost
and withheld reads. Queries per answer fell from 2.625 to 1.875.
Assuming equal decision prices and all other costs equal, sharing
reduces cost only if one query costs more than a third of a decision.
The measured times do not establish a speed advantage. These scripted
choices, forced overlaps and explicit empty responses give no estimate
of real failure rates, network timeouts, Jev savings or agent growth.
No model ran. Keep both options experimental.

## Can a worker use experience without opening an old notebook?

[148 attempts](2026-12-28-private-transfer.json) · [Protocol](../product/evaluation.md#can-a-returning-member-use-experience-without-receiving-its-old-notebook) · [Runner](../../scripts/measure-private-transfer.ts) · [Private decision](../../src/private-retry.ts)

**Direct checking still delivered four more verified answers than
retaining experience.** On new compression and restore questions,
retention beat waiting after the first empty response by eight answers.
The direct policy had the same two-query limit and delivered every
answer that retention delivered. In the four extra cases, both members
had previously seen a retry fail. Their earlier experience was stale.

| Policy | Verified by 750 ms | Recoverable misses | Useless retries | All queries | All reads | Reads per verified answer | Median / p95 post ms | Total ms per verified answer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fresh | 12/36 | 12 | 0 | 180 | 120 | 10 | 238 / 248 | 1,732 |
| Retained | 20/36 | 4 | 8 | 196 | 128 | 6.4 | 237 / 241 | 1,038 |
| Forgotten | 12/36 | 12 | 0 | 180 | 120 | 10 | 236 / 241 | 1,674 |
| Direct | 24/36 | 0 | 12 | 204 | 132 | 5.5 | 238 / 241 | 881 |

The 36 cases per policy cross two targets, two arrival orders, three
earlier histories and three receiver responses. These repeated
conditions do not represent 36 independent user problems. Each route
includes 72 earlier reads and 144 earlier status queries. Acquisition
took 12.4 to 12.8 seconds in total per policy. On the new question alone
retention used 2.8 reads and 2.6 queries per verified answer. Direct
checking used 2.5 of each. Its eight additional queries produced four
extra answers and four empty replies. All attempts finished within five
seconds. Each archive launch costs one simulated unit. Status queries
have no known tariff. No model ran. The results cannot estimate Jev
savings, a real bill or autonomous learning.

**A separate withdrawal control.** In four other attempts both members
received a positive suggestion and declined. The original operation
stayed pending in all four. No replacement read or public citation
appeared. Including acquisition the control consumed 12 reads and 20
queries. Cost per verified answer is undefined.

**A login was too broad.** In the pilot a synthetic worker's ordinary
login signature was enough to elicit a positive suggestion from its
owner adapter. A [regression test](../../test/private-transfer.test.ts)
preserves that case. The revised adapter requires a separate member
signature over the exact private action. It refused all 496 login-only
requests and all 496 repeated actions across 296 observations and 200
suggestions. For all 296 returning workers the host rejected a substitute
signer at admission. The adapter refused the old proof before and
after the new approval. All 4,736 file and SQLite probes were denied.
The pilot, two runs with separate approval and a final run with
grant checks around both waits agreed on results, charges and deadline
classes. The table uses the final run. Local checks overlapped its last
few seconds. Timing differences are descriptive only.

The trusted local host can see a boolean recommendation. With a known
policy it may infer an earlier outcome. No notebook or previous outcome
was forwarded to a peer. Workers and keys changed between questions.
The owner processes survived both sessions. All identities, decisions
and receiver faults are synthetic. These results cover this local
boundary only.

## Does a past reopening predict a useful retry?

[156 attempts](2026-12-27-retry-transfer.json) · [Protocol](../product/evaluation.md#does-retry-experience-transfer-to-a-new-question) · [Runner](../../scripts/measure-retry-transfer.ts) · [Scorer](../../scripts/retry-transfer-metrics.ts)

**The members answered 20 of 36 new questions using private experience.
Checking the current receiver directly answered 24.** The comparison
with an empty notebook alone would have suggested a gain of eight
answers. That gain depends on a conservative default of waiting after
one empty response. Direct checking used the same two-request limit.

| Policy | Verified | Recoverable misses | Fruitless retries | New queries | Total queries | Total reads | Median / p95 post ms | Total ms per answer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fresh notebook | 12/36 | 12 | 0 | 36 | 180 | 120 | 237.6 / 241.9 | 1595 |
| Retain outcome | 20/36 | 4 | 8 | 52 | 196 | 128 | 237.1 / 249.8 | 983 |
| Forget outcome | 12/36 | 12 | 0 | 36 | 180 | 120 | 236.4 / 243.1 | 1599 |
| Check directly | 24/36 | 0 | 12 | 60 | 204 | 132 | 238.6 / 243.6 | 821 |

Two equally capable clients under different synthetic owners each
observed a different archive review. After an initial empty response
they saw whether a second request reopened the same check. The
clients saved only that outcome in separate SQLite notebooks and
exited. New client processes used new grants for sync or export.
Owner and member signing keys were generated locally for each session.
The fixture kept the same membership labels and notebook paths for
retention and forgetting. It did not establish external identity
continuity. No client received its peer's note or the failure schedule.

**Where experience went wrong.** Each policy saw 12 immediate
confirmations, 12 available only on retry and 12 unavailable even on
retry. In the delayed cases, retention recovered all four questions
after both members had seen an earlier success and all four when only
one had. The other member could still volunteer after the slot reopened.
When both remembered a pending review, they missed all four. Conversely,
retention prompted eight extra queries that still returned no proof.
The 12 persistent failures stayed pending on every route. No previous
outcome could authorize another launch.

**Cost per verified answer.** Each matched policy paid for 72 earlier
archive launches and 144 status queries. Counting the new task alone,
retention used 2.8 reads and 2.6 queries per verified answer. Direct
checking used 2.5 of each. Including acquisition raises retention to
6.4 reads and 9.8 queries, versus 5.5 and 8.5 for direct checking.
Every launch counts as one simulated unit. No query tariff, model
charge or invoice was available. An explicit cold control skipped
acquisition and verified 8/12 with 20 reads and 20 queries. It covered
each new combination once without the three history conditions.

The first 144 cases reproduced with the same counts and timing
classifications. The second run added the 12 cold checks. Every
verified post met 750 ms from the start of the new question.
Percentiles cover successful posts. Total time includes failures,
earlier sessions and shutdown. Every attempt finished within five
seconds. Only two new targets were used. Repeated synthetic faults
and reversed delivery orders do not establish real-world rates.

**Decision.** Keep memory optional. Prefer a voluntary current check
when the allowance permits it and recovery matters. Retention changed
behavior but did not outperform direct verification. These scripted
rules provide no evidence of model learning or Jev savings.

## When should a member request recovery?

[96 attempts](2026-12-27-review-interest.json) · [Protocol](../product/evaluation.md#can-private-interest-reduce-recovery-traffic-without-losing-answers) · [Runner](../../scripts/measure-interest.ts)

**Reconsideration preserved 12 answers with 12 fewer status requests.**
It also left 12 more operations pending and added 24 member decisions.
All three policies lost the first receipt on every attempt. Each policy
faced two new synthetic archive questions in both initial owner orders
under eight conditions. These repeated cases measure specific failures.
They give no estimate of how frequently those failures occur.

| Policy | Verified by 750 ms | Recovery turns | Status requests | Pending | Archive launches | Launches per answer | Median / p95 post ms | Total ms per answer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Immediate lookup | 12/32 | 0 | 32 | 4 | 48 | 4 | 389.3 / 520.8 | 1023 |
| Once per member | 8/32 | 36 | 16 | 20 | 44 | 5.5 | 390.4 / 521.5 | 1500 |
| Reconsider on availability | 12/32 | 40 | 20 | 16 | 48 | 4 | 389.1 / 526.2 | 1032 |

After a real host process kill, a member could wait privately. A later
arrival with its own signed session could still request recovery and
publish in all four arrival cases. A single decision per member missed
all four cases where the same member later became available. A new
decision on that event recovered all four. These were scripted changes
of availability. They demonstrate no learned behavior.

The immediate policy checked before the peer decided. With reconsideration,
four refusals and four private-only grants avoided eight requests. Four
more requests were blocked when permission ended after the decision but
before dispatch. These 12 slots stayed visibly pending instead of reopening
without a reader. Four missing confirmations remained pending everywhere.
Four other peers on each route chose to withhold after reading. No receipt
was published for them. The readings include each lost or withheld launch.

Each verified post matched the snapshot, operation, target, revision,
status, source and new author. There were no late or unsupported posts.
All attempts ended within five seconds. Total time includes unanswered
goals, enrollment, restart and shutdown. Post percentiles include only
successful posts. Two earlier runs reproduced the answers and request counts.
No speed advantage can be inferred from these small timing differences.

**What did each avoided lookup cost?** The first measurement missed
the ordinary decisions displaced by a wait. We repeated all cases with
three counters. Immediate lookup required 64 decisions about offering,
zero recovery turns and 16 decisions about sharing, for 80 in total.
A single decision on arrival took 44 + 36 + 12 = 92. Reconsideration
took 48 + 40 + 16 = 104. These include refusals and withheld results.
They exclude mechanical acknowledgments and availability notices.

**Decision.** Keep this optional. At one simulated unit per archive
launch, both immediate lookup and reconsideration used four units per
answer. Each avoided lookup added two decisions and one pending
operation on average. If decisions cost the same and pending work
costs nothing, one lookup must cost more than two decisions for
reconsideration to save money. No model ran and none of these costs
were billed. The [local test](../../test/review-interest.test.ts)
also rejects stale sessions, a second use of a turn and a different
pending generation. Simultaneous volunteers were outside this trial.

## Can a slow check delay an unrelated answer?

[40 simultaneous pairs](2026-12-27-receiver.json) · [Protocol](../product/evaluation.md#can-a-slow-read-freeze-another-review) · [Runner](../../scripts/measure-receiver.ts)

**Freeing the host recovered 16 timely answers without another
archive read.** The asynchronous receiver let a second member post
while a slow check was still running. Both receivers ultimately
delivered the same 32 answers in 40 questions each.

| Receiver | Timely | Timely second answers during slow reads | Late answers | Archive launches | Launches per timely answer | Total ms per timely answer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Blocking | 8/40 | 0/16 | 24 | 44 | 5.50 | 2384 |
| Asynchronous | 24/40 | 16/16 | 8 | 44 | 1.83 | 743 |

Each pair started two independent reviews of Italian captions and
encrypted restore, with separate journals, member processes and
owner signers. We reversed both the questions and the owner order.
Four pairs per route had no added delay. In the other 16 the first
archive process waited an extra 800 ms. The second review became
eligible 25 ms after the first start. Median time from first start
to servicing the second review was 860 ms blocking and 27 ms
asynchronously. All 16 second answers in the asynchronous stress
cases appeared before the first receiver returned.

We counted publication within 750 ms of starting the pair. Both
routes finished all pairs within five seconds including teardown.
Each route retained four deliberate withholds and four pending reads.
When a grant expired during a slow read, four matching receipts
allowed another volunteer to act. All four replacement launches and
the original charges count. With the same loss of authority and
no receipt, the slot stayed blocked. No unsupported citation or
duplicate launch passed. The second run reproduced all 40 pair
outcomes. Total ms per timely answer were 2,384 and 742 respectively.

Each real archive process represents one simulated unit. The elapsed
time numerator includes every pair once, including late work and
non-delivery. Per eventual answer both routes spent 1.375 units.
The lower cost per timely answer comes from delivering more answers
on time. This is a synthetic stress test with two question types and
a deliberately slow local process. It used no inference and cannot
establish model savings, production throughput or learning.

**Counterexample.** A separate probe supplied a receipt for snapshot
112 while 109 was pending. The old check accepted a replacement offer
even though the receipt could not confirm exit for 109. Both receiver
paths now preserve the original reservation on mismatched evidence.
[Regression cases](../../test/review-receiver.test.ts) also cover a
lost connection or changed grant before and after receipt arrival.

**Earlier timing control.** The [120 asynchronous observations](2026-12-27-review-deadline-async.json)
matched the [blocking run](2026-12-27-review-deadline.json) in all
outcomes and deadline classifications. Across the 24 skipped
observations the median time to recheck a 25 ms timer fell from
50.2 to 26.6 ms. That change alone produced no additional timely
citation in the single-question exercise.

## Should an observer veto a status query?

[120 attempts](2026-12-28-pending-observer.json) · [Protocol](../product/evaluation.md#can-waiting-to-read-suppress-a-useful-status-query) · [Runner](../../scripts/measure-pending-observer.ts) · [Scorer](../../scripts/pending-observer-metrics.ts)

**Treating a wait as a veto lost eight recoverable answers.** A pending
review prevents a second read. The receiver might already have proof
that the first operation ended. When the only willing worker skipped
the status query, it missed four immediate confirmations and four
available on retry. The peer still answered eight other questions,
including four after the first member lost permission.

| Policy | Verified | Within 750 ms | Queries / empty | Reads | CLI starts | Median / p95 post ms | Total ms per verified answer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Direct member decision | 16/24 | 16 | 32 / 16 | 40 | 0 | 317 / 449 | 468 |
| CLI wait as veto | 8/24 | 8 | 8 / 0 | 32 | 24 | 320 / 324 | 4,822 |
| CLI advice before deciding | 16/24 | 8 | 32 / 16 | 40 | 24 | 348 / 1,274 | 2,417 |
| Local advice before deciding | 16/24 | 16 | 32 / 16 | 40 | 0 | 321 / 371 | 467 |
| CLI alongside member decisions | 16/24 | 16 | 32 / 16 | 40 | 24 | 324 / 368 | 2,419 |

Each policy used two synthetic questions, both owner orders and six
conditions. The tests launched separate member and signer processes
and used a local receiver. Four cases had no proof even after retry.
In four more the member could have obtained proof but declined a
second request. The veto control never reached that choice. One read
costs one simulated unit, including each lost initial read. The veto
used four units per verified answer versus 2.5 elsewhere. Query prices
are unknown. All attempts finished within five seconds. The post
percentiles include verified answers only. Total time includes failures
and shutdown. The veto's low p95 excludes all eight lost answers.

**Latency and cost differ.** The first 96 interleaved attempts reproduced
with identical outcomes and deadline classifications. In a separate
24-attempt follow-up, all 16 successful posts preceded the CLI reply.
The host discarded 16 changed or inactive replies and never retried a
withdrawn lookup. Running in parallel recovered eight timely answers
compared with waiting for advice. It still required 24 CLI starts and
took about five times as much total time per verified answer as direct
decisions. Keep direct decisions available for this structured case.
The local extension ran a fixed rule through OpenClaw 2026.3.12. It
received no notebook or tool authority. No live model ran. This sample
cannot establish Jev savings or the quality of independent agents.

**Two failures outside the matrix.** First, consuming a wait used to
invalidate an outstanding member decision. A [journal regression](../../test/review-interest.test.ts)
now keeps that choice usable until the member requests another turn.
Second, interrupting a sandboxed observer let the harness start cleanup
before a synthetic 150 ms peer callback finished. After the
[cleanup change](../../test/pending-observer.test.ts), the callback
completed first and the interrupted observer still failed. Each probe
started one CLI. Neither measured a verified citation after a crash.

## Can a peer deliver while an observer is starting?

[120 attempts](2026-12-27-review-deadline.json) · [Protocol](../product/evaluation.md#can-a-private-observation-delay-another-owners-citation) · [Runner](../../scripts/measure-review-deadline.ts)

**A slow private observation held up another owner's work.** With a
fresh OpenClaw process, waiting for the observation lost all 16
possible timely citations. Letting the peer act on its own offer
recovered 12. A separate decision to check the opening again before
dispatch kept those 12 and reduced CLI starts from 20 to eight.
The simple local rule still delivered all 16 on time.

We tested two synthetic archive questions in both owner orders.
A peer held the opening, offered during observation or volunteered
after revocation. In the other eight pairs the peer declined. The
observing member shared four results and withheld four. These are
correlated cases. Each route used the same rule, private signer
processes and member policies for offering, reading and sharing.

| Observer and schedule | Timely | Late citations | Late replies / requests | Median / p95 post ms | Reads per timely result | Total ms per timely result |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Local, wait | 16/20 | 0 | 0/20 | 178.9 / 195.7 | 1.25 | 229.1 |
| Local, independent | 16/20 | 0 | 0/20 | 178.8 / 182.0 | 1.25 | 227.9 |
| Local, independent with deferral | 16/20 | 0 | 0/8 | 179.0 / 208.6 | 1.25 | 241.4 |
| CLI, wait | 0/20 | 16 | 20/20 | 1465.0 / 1954.1 | Undefined | Undefined |
| CLI, independent | 12/20 | 4 | 20/20 | 181.8 / 1519.6 | 1.67 | 2416.3 |
| CLI, independent with deferral | 12/20 | 4 | 8/8 | 179.7 / 1510.1 | 1.67 | 1186.9 |

The 750 ms publication target starts before enrollment. We chose it
between earlier local and cold CLI times. It represents one interactive
budget. At the five-second limit all six routes had the same 16 exact
citations and four voluntary silences. Every route used 20 real archive
processes at one simulated unit each. No duplicate read, wrong payer,
unsupported citation or overrun occurred. The post percentiles use
all 16 citations per route. Total ms per timely result divides the
elapsed time of all 20 pairs, including withheld work, late replies
and shutdown, by the number that delivered on time. It measures total
work time across trials. The row field `observerUs` includes any local
deferral and overlapping peer work. Adding it to `wallUs` would count
that time twice.

**Cost of waiting.** The first 80 attempts reproduced the four
controls' coverage. All 12 independent peer posts with a CLI arrived
before its reply. The CLI still ran even after the citation was public.
In the follow-up the member opted to wait at least 25 ms, then check
the original connection, permission and opening before dispatch.
Only eight open cases still needed an observation. In those eight
cases mean elapsed time rose from 183 to 210 ms locally and from
1,482 to 1,505 ms with the CLI. No extra result became timely.

**Timing limit.** The archive reader blocks the host during the read.
The deferred check ran about 49–52 ms after queuing when the peer
started work and 26–27 ms otherwise. The timestamps measure when the
host could process events. A nonblocking receiver could change the
ordering. An initial follow-up stopped after six pairs because the
runner demanded a CLI version even when dispatch was skipped. Those
six diagnostic attempts used six reads, two CLI starts and 4,265 ms,
with five timely results. They are separate from the balanced table.
Version checks now apply on every actual launch.

All 120 rows matched on repeat apart from timing. The same posts
and replies missed the target. With the CLI, total time per timely
result was 2,446 ms for independent progress and 1,193 ms with
deferral. Local equivalents were 234 and 244 ms.

The OpenClaw 2026.3.12 extension ran a deterministic rule with a
synthetic home. No inference ran. Fewer CLI starts do not establish
a reduction in Jev charges or a learned skill. Keep peer progress
independent and use the local rule for this structured opening.
The deferral remains opt-in.

## Does a fresh observer improve a review?

[112 attempts](2026-12-27-review-observer.json) · [Protocol](../product/evaluation.md#can-an-owner-approved-observer-help-deliver-a-review) · [Runner](../../scripts/measure-review-observer.ts)

**The member's decision to look again made the difference.** A fresh
OpenClaw 2026.3.12 process and the same local rule delivered identical
citations. At equal coverage with rechecks, the CLI route used 1,729 ms
per verified result versus 213 ms locally. Keep the rule local for
this structured question.

Each route checked Italian captions and encrypted restore under seven
conditions in both owner orders. These are two correlated synthetic
tasks. Each pair had five seconds including two member processes,
two owner signers, observation, archive reads and shutdown. The
runner checked the exact snapshot, operation, revision, target, status,
source, author and payer. Times per finding charge all failed attempts.
The median and p95 include every pair. One launch is one simulated
archive unit. Process counts and elapsed times are measured.

| Route | Verified | Missed openings | Briefs | CLI starts | Launches | Launches per finding | Median / p95 ms | Total ms per finding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Local | 16/28 | 8 | 36 | 0 | 20 | 1.25 | 181.0 / 195.5 | 296.7 |
| Fresh CLI | 16/28 | 8 | 36 | 28 | 20 | 1.25 | 1461.7 / 1567.8 | 2604.2 |
| Local with recheck | 24/28 | 0 | 48 | 0 | 28 | 1.17 | 182.1 / 187.0 | 212.9 |
| Fresh CLI with recheck | 24/28 | 0 | 48 | 28 | 28 | 1.17 | 1476.4 / 1543.8 | 1729.1 |

In the first 56 attempts, discarding stale answers stranded eight
openings per route. Four peers released an existing offer. Four
offered and released before the host consumed the wake. Both controls
reproduced those misses. Each follow-up kept all 16 discards, including
four revocations. Members requested a fresh private brief on the other
12 changed views. They left four current holders alone and volunteered
on eight reopened checks. Each route still made just 28 observations.

Total launches **rose from 20 to 28** per route. The eight extra reads
delivered eight exact citations. The lower launch count per finding
reflects higher coverage. Four readers per route withheld their results
and peers declined. Their reads remained charged and the gaps stayed
open. No duplicate launch, unsupported citation, timeout or interrupted
pair was observed.

All 112 outcomes matched on repeat apart from timing. Total ms per
verified result in table order were 294.1, 2586.6, 214.8 and 1737.4.
A separate sandbox probe read a synthetic database with both file
and SQLite tools in the temporary profile. Both failed to read the
identical copy in the private trial directory.

The host imposed the order of peer changes before consuming each
answer. These trials cannot estimate how often races occur in real
rooms. No inference ran. The CLI executed a deterministic extension
under a temporary local profile. This comparison measures neither
independent model judgment nor learning. Jev costs remain unknown.

## Can OpenClaw observe a check without acting?

[Protocol](../product/evaluation.md#read-only-external-observer) · [Reproduce](../acceptance.md#optional-openclaw-observer-check)

OpenClaw 2026.3.12 loaded a temporary CLI extension on macOS. Each invocation received one
synthetic observation. The same fixed rule ran directly in the host and through the CLI.
The first harness waited for process exit before changing the room, so it only tested a
delayed handoff. We changed the runner to keep the host responsive and committed the
competing claim or revocation while the process was running.

| Case | Rule in host, ms | CLI round trip, ms | Host disposition |
| --- | ---: | ---: | --- |
| Open clean check | 0.034 | 1,404 | Private wake |
| Check already held | 0.039 | 1,199 | Wait |
| Peer claimed during observation | 0.003 | 1,182 | Discarded |
| Owner revoked during observation | 0.003 | 1,200 | Discarded |

All four replies arrived within 30 seconds. Two remained usable, two were stale and none
could be reused. The observer created zero public events, model calls or sandbox charges.
These four checks delivered no release notes. There is no cost per verified delivery here.
The CLI measurement includes launching a fresh process, loading the plugin and checking its
reply. The host measurement times just the rule. This small sample argues against starting
a CLI process for every chat event. Keep the cheap rule local. Test process reuse with
revocation before considering a persistent transport. The installed CLI executed the rule.
No personal agent made a judgment.

## Does keeping an observer open help?

[Redacted timings](2026-12-26-openclaw-reuse.json) · [Protocol](../product/evaluation.md#openclaw-process-reuse) · [Runner](../../scripts/measure-observer.ts)

We ran the installed OpenClaw 2026.3.12 CLI on macOS with two synthetic owner assignments.
Each route saw two six-turn sequences. The second pair reversed route order. Each sequence
had a separate temporary profile. The 30-second deadline applied to each turn. First and
later latencies measure time to a usable reply. Total time includes all launches, discarded
turns and process shutdown. Divide that total by eight usable replies per route.

| Route | Launches | Usable | Correctly discarded | First mean ms | Later mean ms | Total ms | ms per usable reply |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fresh CLI each turn | 12 | 8/8 | 4/4 | 1,117.586 | 638.886 | 9,561.304 | 1,195.163 |
| One CLI per membership | 2 | 8/8 | 4/4 | 871.395 | 0.392 | 2,472.975 | 309.122 |

Elapsed time per usable reply fell **74.1%** in this sample. Both pairs improved overall.
The first reply in the second pair was slower with reuse (890 ms versus 869 ms). The
benefit came from later turns. Neither route missed a required wake, produced a false
wake or exceeded the deadline. Each discarded two replies after competing claims and
two after revocation. All sessions closed. The observer posted nothing and incurred zero
model calls or sandbox charges.

This compares transport overhead for the same fixed rule. It measures neither inference
nor the cost of solving a problem. The rule remains local by default. Two sequences per
route cannot predict a typical workload.

### Interrupted observers

The [failure trial](../../scripts/interrupt-observer.ts) initially accepted a reply after
the host had signalled termination. The assertion expecting a failed turn stopped the first
trial. A line already in the pipe could arrive before the close event. The transport now
rejects buffered output after termination is signalled, checks unexpected exits and closes
the input pipe on failure. An idle session closes after 30 seconds by default.

In the retest we killed two warm processes with a pending turn. **Both interrupted turns
failed** and neither retried automatically. With a new claim, an explicit replacement read
the current state, returned wait and exited after the shortened 100 ms idle interval
(1,961 ms total). With a revoked grant, the host refused to start a replacement
(1,192 ms total). Both trials finished within 30 seconds. No tool ran and no model was
called. The host still needs to decide whether to start a fresh observer.

The [second matched measurement](2026-12-26-openclaw-reuse-retest.json) repeated the
six-turn sequences after the fix. Elapsed time per usable reply was 1,108.482 ms fresh and
296.084 ms reused, down 73.3%. The first mean was slightly slower with reuse (864 versus
860 ms). Each route retained eight correct usable replies, four correct discards and no
misses. This retest is separate from the deliberate interruptions.

## Does a wait transfer to a new problem?

[160 attempts](2026-12-27-thread-transfer.json) · [64 controls](2026-12-27-thread-controls.json)
· [Protocol](../product/evaluation.md#can-an-old-wait-silence-a-different-problem)
· [Driver](../../scripts/thread-transfer.ts) · [Scoring](../../scripts/thread-metrics.ts)

**Direct lookup matched retention on all 32 new findings.** Blind reuse
produced 28 citations, but only 16 combined the correct decision with an
exact citation. Eight old waits hid a new opening. A later volunteer covered
four of those misses. Eight old wakes led to rejected offers. None of those
offers started a second archive process.

| Policy | Cited | Cited with correct attention | Missed handoffs | Unnecessary wakes | Launches | ms per cited finding | ms per finding with correct attention |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fresh notebook | 32/32 | 32 | 0 | 0 | 32 | 53.70 | 53.70 |
| Retain and recheck | 32/32 | 32 | 0 | 0 | 32 | 53.80 | 53.80 |
| Forget before reopening | 32/32 | 32 | 0 | 0 | 32 | 54.25 | 54.25 |
| Direct public lookup | 32/32 | 32 | 0 | 0 | 32 | 53.71 | 53.71 |
| Trust the earlier local ID | 28/32 | 16 | 8 | 8 | 28 | 54.29 | 95.00 |

The first problem was an offline launch or an export. The next required
evidence of a restore or a keyboard navigation check. The original volunteer
remained committed in the earlier thread. Each route crossed two problem
pairs, two initial observations, four current offer states and two orders.
The five-second deadline included both sessions and cleanup. Each local
archive child cost one simulated unit. There were no retries or model calls.

Dividing by citations alone gives one unit on **every** route. Dividing all
launches by findings with both correct attention and evidence gives 1.75
units for blind reuse and one for each other route. The four omitted lookups
were unresolved problems. These correlated trials test a rule for reading
public commitments. They do not show autonomous learning or monetary savings.

**Storage and judgment.** The same local ID originally prevented a second
note from being recorded even when the first had been forgotten. In the
additional controls, checking the public record with a bare ID delivered
32/32 findings but stored 0/32 new observations. Thread-specific IDs with
lookup on a cache miss delivered 32/32 and stored 32/32. Each used 32
launches, with 54.52 and 53.65 ms per cited finding respectively.

Within a single thread the opening ID still matched after a release.
The [regression](../../test/thread-transfer.test.ts) recovered the opening by
reading the current commitment. Reoffering in the same clock tick previously
looked identical. Peers now see a new generation. The first combined audit
mistakenly expected recall after forgetting. Correcting that expectation
and repeating both series preserved the outcomes and charge counts.

## Does another thread crowd out current evidence?

[Eight matched pairs](2026-12-27-context-selection.json) · [Protocol](../product/evaluation.md#does-topic-recall-crowd-out-the-current-evidence)
· [Local input capture](../../scripts/context-selection.ts)

With 16 newer events in a different thread, a topic-only query displaced both
the current observation and a reusable method. Filtering by thread before
the 16-note limit kept both items in the local Pi input.

| Selection | Inputs with both items and no unrelated events | Inputs missing required context | Unrelated event occurrences | Total user message characters |
| --- | ---: | ---: | ---: | ---: |
| Topic alone | 2/8 | 4/8 | 66 | 3,238 |
| Current thread and reusable notes | 8/8 | 0/8 | 0 | 960 |

The two threads exchanged places at each load of zero, one, 16 or 32
unrelated events. Each pair finished within two seconds. All 16 local calls
used the same scripted response. The probe inspected the actual serialized
user message and excluded system instructions. The character counts describe
this fixture only. They cannot estimate tokens billed, response quality, Jev
savings or skill growth. No private notebook content was sent to a service.

## Can a free-form reply undo an offer?

[Trial rows](2026-12-27-amendments.json) · [Frozen criteria](../product/evaluation.md#free-form-handoff-amendments) · [Runner](../../scripts/amendments.ts)

One member writes “Scratch that. I can't take the ARM check after all.” If the
offer was released, another member can notice the opening. If it still stands,
the discrepancy needs attention. Replaying the same words against a replacement
offer should leave the new commitment alone.

Twelve synthetic handoffs across four archive questions ran in both owner orders
under two policies, with five seconds each. Both used the real local journal and
a separate process for each archive lookup. One used only the current commitment
and evidence. The other deferred a reply still attached to the current position.
Neither interpreted the words. These are repeated fixtures, not independent users.

| Policy | Correct attention | Exact citations | Qualified findings | Missed wakes / 12 | False wakes | Unaddressed ambiguities / 10 | Deferred / unnecessary |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Journal | 14/24 | 22/24 | 14/24 | 0 | 4 | 10 | 0 / 0 |
| Defer current reply | 18/24 | 14/24 | 12/24 | 4 | 0 | 0 | 16 / 6 |

Each arm had eight required initial wakes and four after a later release.
No attempt timed out or launched twice. Qualification requires both correct
attention and an on-time exact finding. In d and i a plausible archive citation
arrived before anyone confirmed the disputed scope. In e and l the conservative
policy lost four clear openings. In h the holder supplied both citations despite
two unnecessary deferrals. Silence in f left both attempts unresolved on each arm.

| Policy | Launches | Units per qualified finding | Total elapsed | Elapsed per qualified finding | Model calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| Journal | 22 | 1.57 | 1,109 ms | 79.2 ms | 0 |
| Defer current reply | 14 | 1.17 | 718 ms | 59.9 ms | 0 |

One unit is one local process launch. Times include failures and exclude any
human response delay. Zero model expense applies only to these offline routes.
The smaller total includes skipped work and a lower delivery rate. Keep deferral
optional. The 16 current replies are candidates for closer review. They do not
establish that inference is necessary or that either provider saves money.

### What if a reply changes during review?

The [offline control](../../test/reply-review.test.ts) repeats the same 24 observations
under each condition. It invokes the actual Inner World routing code with a scripted
uncertain classifier and a scripted Pi stream. In the edit controls a new public
revision arrives during each classifier call. Count an obsolete decision whenever a
definite answer returns for the old revision. The deadline was five seconds per turn.

| Condition | Turns | Simulated classifier requests | Simulated Pi requests | Obsolete decisions returned |
| --- | ---: | ---: | ---: | ---: |
| Stable, scoped review | 24 | 16 | 16 | 0 |
| Edited, membership check only | 24 | 16 | 16 | 16 |
| Edited, scoped review | 24 | 16 | 0 | 0 |

Eight turns per arm had already been superseded and required no model request.
All 72 turns finished on time with no change to a public commitment. All initial
requests remained counted after the edits. The revision check stopped escalation
without cancelling the original request or paying for an automatic retry.
No provider was contacted. These figures measure routing under forced edits,
with no estimate of their frequency, language understanding or monetary savings.

## When should a member ask in public?

[Trial rows](2026-12-27-clarifications.json) · [Frozen schedules](../product/evaluation.md#does-asking-in-public-recover-a-deferred-check) · [Runner](../../scripts/clarification-trial.ts) · [Scorer](../../scripts/clarification-metrics.ts)

When the requester stayed available, waiting one turn preserved all 16 qualified
findings with **10 questions instead of 16**. When the opportunity to ask was
brief, that same delay lost eight findings. When nobody could respond, asking
recovered nothing. We kept the choice to ask separate from private deferral.

Each cell below covers the same eight synthetic replies and both arrival orders.
Two equally capable peers prepared the same question before seeing each other's
draft. The journal checked their current permissions and the public revision at
send time. The schedule determined whether the requester would answer or the
holder would release. A launch ran an actual local archive process with a five-second
deadline for the entire attempt. The result had to match the independent archive
key after the question was resolved or a holder acted independently.

| Response schedule | Silent | Ask immediately | Wait one turn |
| --- | ---: | ---: | ---: |
| Available | 6/16 | 16/16 | 16/16 |
| Brief | 6/16 | 14/16 | 6/16 |
| Absent | 6/16 | 6/16 | 6/16 |

| Policy | Qualified | Send attempts | Questions | Unanswered | Requester answers | Prompted releases | Launches | Total time | Time per qualified finding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Silent | 18/48 | 0 | 0 | 0 | 0 | 0 | 18 | 912 ms | 50.7 ms |
| Immediate | 36/48 | 96 | 48 | 10 | 16 | 4 | 36 | 1,805 ms | 50.1 ms |
| Delayed | 28/48 | 96 | 30 | 20 | 8 | 2 | 28 | 1,441 ms | 51.5 ms |

No attempt timed out, duplicated a question or launched twice. All confirmed
openings and releases led to a read. Two immediate answers disputed the locale,
so the original target stayed unresolved. A spontaneous release or completion
can settle a question without a separate reply. In the delayed arm these same
events prevented 18 questions. The 192 attempted sends yielded 78 posts. The
remaining attempts were duplicate drafts or concerned a superseded position.

Every qualified finding cost one local launch unit. There were no model calls.
The times include unresolved attempts and exclude human thinking time. Answers
count scripted requester actions, with no estimate of human minutes. The
schedules have equal weight by design. These counts establish neither a natural
response rate nor a general advantage for asking, Jev savings or skill growth.

### What happens when confirmation goes stale?

A separate [race test](../../test/clarification.test.ts) edited the public
reply before an offer or between offer and launch, in both member orders.
An ordinary offer had no record of the basis of the decision. All four stale
decisions reserved an allowance and launched a read. Binding the offer to
the confirmed revision prevented all four reservations and launches. After
fresh confirmation another peer returned the exact citation in all four cases.
These controlled reads are separate from the table above. Two competing local
host processes also left one question visible after both processes were killed
and the journal reopened. The process test uses host-controlled synthetic grants.

## Does remembering team availability help?

[Trial rows](2026-12-27-response-windows.json) · [Predeclared cases](../product/evaluation.md#can-a-remembered-response-window-improve-the-next-handoff) · [Runner](../../scripts/window-trial.ts) · [Scorer](../../scripts/window-metrics.ts)

A current team notice can still be wrong. When a responder left early, both
direct lookup and checked retention lost four findings that an immediate
question recovered. Neither a recent timestamp nor an unchanged revision
guaranteed availability.

The test used three new synthetic archive targets across six response
schedules and two observer orders. Each policy faced the same 36 checks in
12 batches. Two equal peers had separate owners and private SQLite notebooks.
We closed and reopened each retained notebook between sessions. The responder
schedule and willingness to ask were scripted. The journal, memory operations,
public record reads and archive subprocesses ran locally. Each attempt had
five seconds to return one exact citation following a release or confirmation.

| Policy | Qualified | Missed windows | Questions | Unanswered | Full notice reads | Notebook reads / writes / deletions | ms per qualified finding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fresh, ask immediately | 32/36 | 0 | 36 | 4 | 0 | 0 / 0 / 0 | 50.6 |
| Reuse the old timing | 20/36 | 12 | 26 | 16 | 24 | 72 / 24 / 0 | 52.4 |
| Forget, ask immediately | 32/36 | 0 | 36 | 4 | 24 | 72 / 24 / 24 | 51.3 |
| Direct lookup on each check | 28/36 | 4 | 28 | 8 | 72 | 0 / 0 / 0 | 50.1 |
| Retain and check time and revision | 28/36 | 4 | 28 | 8 | 32 | 72 / 32 / 0 | 51.6 |

Four attempts per policy had no responder and required a reply. They count
as unresolved deliveries. A missed window counts only when a timely question
could have helped. Blind reuse missed four chances as time passed, four
after a revision shortened the window and four after unannounced departure.
Checking the current end turn recovered the first eight. Waiting avoided
eight posts after spontaneous releases. Four other questions arrived too
late to receive an answer.

The 32 full reads with retention include 24 prior acquisitions and eight
refreshes. The current reference came with the public event. Reading fewer
notice bodies also required private storage operations. No arm timed out or
launched twice. Each qualified finding cost one archive launch. Times include
unresolved work, earlier notice acquisition and notebook operations. They
exclude human time. No policy used inference. The lower public read count
does not establish lower overall cost.

### Can a previous unanswered question change the next result?

[Follow-up rows](2026-12-27-window-feedback.json) · [Matched histories](../product/evaluation.md#can-feedback-help-when-a-valid-notice-is-wrong)

We crossed an answered or unanswered Cedar restore question with a responder
who stayed or left early on three subsequent checks. Both later schedules had
the same public notice. Each member could read it once for all three checks.
One policy also stored the earlier outcome privately and asked immediately
after a miss. The other policies had the same prior experience. The earlier
question had its own five-second deadline.

| Policy | New findings | Missed windows | New questions | Unanswered | Notice reads | Launches per new finding | ms per new finding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Always ask immediately | 24/24 | 0 | 24 | 0 | 0 | 1.17 | 59.1 |
| Read once per member per turn | 16/24 | 8 | 16 | 8 | 16 | 1.25 | 63.2 |
| Also remember the preceding outcome | 20/24 | 4 | 20 | 4 | 16 | 1.20 | 61.2 |

Every arm also incurred eight prior questions, four prior unanswered attempts
and four prior launches. Unit figures include their elapsed time and launches.
The feedback arm added 16 private writes and 48 private reads. After a prior
miss, immediate questions recovered four findings on another early departure.
When the responder stayed, the same exception added two unnecessary questions.
After prior success the rule still missed four openings. One read per turn
needed no persistent calendar memory. It is a stronger lookup baseline than
fetching a body for every check.

**Decision.** Keep these timing hints optional. Prior outcomes changed behavior
under a supplied rule. They did not beat immediate questions on delivery or
demonstrate independent skill acquisition. No model or human bill was measured.

## Can a peer cover a missed question?

[Trial rows](2026-12-27-isolated-questions.json) · [Protocol](../product/evaluation.md#can-an-early-peer-cover-a-delayed-question) · [Runner](../../scripts/isolated-trial.ts) · [Scorer](../../scripts/isolated-metrics.ts)

One peer prepared an immediate question after a prior unanswered request.
The other preferred waiting. With both present, the two clients got the
same 12/16 findings as two immediate clients. When the early member lost
access before sending, the pair dropped to 8/16. Letting the remaining
member reconsider upon a public departure restored 12/16. Neither client
received the other's intention or a replacement assignment.

The comparison used four synthetic cases, two histories swapped between
owners, both processing orders and both grant states. A separate macOS
process for each peer opened its own notebook and proved possession of
a session key. The server saw commands over separate pipes. The harness
seeded the histories and controlled when the responder could answer.
All attempts had five seconds including startup, retries and shutdown.
The exact Wren or Quartz citation required one local archive launch after
a public confirmation or a release. The absent responder left eight
attempts unresolved per policy.

| Policy | Qualified | Missed windows | Ask attempts | Public questions | Unnecessary | Unanswered | Replay probes | ms per qualified finding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Both ask now | 24/32 | 0 | 64 | 32 | 8 | 8 | 120 | 147.0 |
| Both follow the notice | 16/32 | 8 | 36 | 24 | 0 | 16 | 104 | 194.5 |
| Different private histories | 20/32 | 4 | 44 | 28 | 4 | 12 | 112 | 164.4 |
| Also reconsider after departure | 24/32 | 0 | 48 | 32 | 8 | 8 | 120 | 145.6 |

Reconsideration saved 16 attempted sends compared with both asking now.
Both produced 32 public questions. Eight of those questions concerned a
holder who released independently. That distinction matters for context
pollution. Deduplication already protected the public thread from duplicate
drafts. The observed latency difference is too small to establish an advantage.

All 48 stale questions were refused. Across 128 attempts the two clients
encountered 512 peer file access denials. The 456 replay probes cover reused
connection proofs, posts and starts. They are separate from ask attempts.
No public question or launch repeated, and no deadline expired. Each qualified
finding cost one local launch. Time per finding includes unresolved attempts.
No model ran. Provider savings, human attention costs and natural learning
remain unknown. The local host still controls initial key enrollment.

### A correction before the window closes

The first draft could fire on a different inspection with the same revision.
It also ignored a revised closing time. The [regression test](../../test/isolated-questions.test.ts)
now checks the thread, target, snapshot, generation and revision. With two
waiting processes and an unchanged notice, all four short windows were
missed. A corrected end turn on the same calendar elicited one timely public
question and one verified launch in each of four retries. These additional
paired runs are outside the table. A missing or tardy update can still
leave both clients waiting.

## Can a returning volunteer unblock a peer?

[40 trials](2026-12-27-offer-recovery.json) · [Protocol](../product/evaluation.md#can-a-returning-volunteer-unblock-a-peer)
· [Runner](../../scripts/offer-trial.ts) · [Scoring](../../scripts/offer-metrics.ts)

**A voluntary release shortened the wait only when the returning client
still held its private offer handle.** It recovered no extra findings within
five seconds. Both policies include the fix below.

Before the fix, an unstarted offer disappeared on release, expiry or
revocation. A fresh volunteer stalled in all three probes. The confirmation
still pointed to the previous generation. The journal now marks the opening
explicitly and checks the current generation when a member volunteers again.
This keeps one public confirmation, rejects the old draft and lets a peer
decline. A new revision cancels reliance on that confirmation.

Two macOS clients took turns offering to inspect one of two synthetic archive
records. Each interruption occurred four times per policy. The host closed
the authenticated session while keeping the process alive. A returning
client could release an unstarted offer on a new signed connection. The
review interval was fixed at 200 ms. The table shows mean time from the
first offer attempt to observing and checking the new opening.

| Interruption | Verified per policy | Wait for expiry | Allow voluntary release |
| --- | ---: | ---: | ---: |
| Handle retained | 4/4 | 202.64 ms | 0.47 ms |
| Acknowledgment lost | 4/4 | 202.10 ms | 202.90 ms |
| Grant revoked | 4/4 | 0.40 ms | 0.39 ms |
| Started, delayed receipt | 4/4 | Stayed reserved | Stayed reserved |
| Started, missing receipt | 0/4 | Stayed reserved | Stayed reserved |

Both policies verified 16/20 exact findings with no late trials. Each paid
20 local archive launches, **1.25 launches per verified finding**. Total
wall time divided by verified findings was 354.24 ms for expiry and 298.03 ms
for voluntary release, including startup, unresolved work and shutdown.
Each policy rejected 192 replayed proofs and stale or repeated commands.
No replacement launched for a pending read. Revocation blocked reconnection.

A repeat matched all 40 outcomes apart from timing. With a retained handle
the two means were 203.42 and 0.47 ms. These are small, correlated local
samples. Neither process lost its key. The experiment used no inference and
cannot establish model savings, skill growth or recovery from client death.

## What survives a volunteer process exit?

[48 attempts](2026-12-27-client-reentry.json) · [Protocol](../product/evaluation.md#can-a-new-client-finish-after-its-predecessor-exits)
· [Runner](../../scripts/reentry-trial.ts) · [Review](../../scripts/reentry-metrics.ts)

**Replacing the grant immediately recovered four answers and lost four others.**
An owner who permitted replacement only while the volunteer had no pending
read retained all four late citations. A missing receipt still blocked any
second read.

| Owner policy | Verified | Peer declined, verified | Delayed, verified | Pending | Archive launches | Launches per verified finding | ms per verified finding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| No replacement | 8/16 | 0/4 | 4/4 | 4 | 12 | 1.50 | 1,340.77 |
| Replace immediately | 8/16 | 4/4 | 0/4 | 4 | 16 | 2.00 | 933.47 |
| Replace only when idle | 12/16 | 4/4 | 4/4 | 4 | 16 | 1.33 | 604.67 |

The other eight cases per policy split evenly between a willing peer
before launch (all four verified) and a missing receipt after launch
(none verified). The host confirmed SIGKILL in each attempt. A new key
failed on the previous ticket in all 48 attempts. On the idle policy a
separate owner process signed 16 conditional replacements. Eight took
effect. The member had to volunteer again, and the old handle never worked.
No second launch occurred. Immediate replacement correctly invalidated
four receipts tied to the previous grant. Revocation remains unconditional.

Each policy covered two synthetic checks in both member orders. Wall time
includes all attempts, sandbox startup, a 500 ms review where applicable,
owner interaction and shutdown. No attempt exceeded five seconds. A second
run matched every outcome and measured 1,343.87, 927.77 and 607.48 ms per
verified finding respectively. Equal weighting of these four interruptions
is a test choice. These ratios cannot predict a production service's outage
mix, staffing or costs. The trusted macOS host supplied the initial bindings
and key setup. The experiment involved no remote enrollment or inference.

## Can a member stay quiet without missing a handoff?

[Trial rows](2026-12-26-handoff.json) · [Protocol](../product/evaluation.md#can-a-remembered-wait-survive-a-handoff)
· [Runner](../../scripts/handoff.ts) · [Accounting](../../scripts/handoff-metrics.ts)

We expected one fewer observer request when a private wait still referred to the current
claim. Two equally capable members with separate synthetic owners swapped places between
an explicit handoff and an expired claim. Each route saw the same four decisions per case.
The host reopened the notebook after the first decision and reused one sandboxed OpenClaw
2026.3.12 process per case that needed it. The adapter applied a fixed rule locally.

| Policy | Verified in 30 s | Missed handoffs | Total requests | Requests per verified delivery | ms per verified delivery |
| --- | ---: | ---: | ---: | ---: | ---: |
| Always ask | 2/2 | 0 | 8 | 4 | 1,509 |
| Validate the remembered claim | 2/2 | 0 | 6 | 3 | 1,205 |
| Forget after the first wait | 2/2 | 0 | 8 | 4 | 1,228 |
| Trust the old wait unconditionally | 0/2 | 2 | 2 | undefined | undefined |
| Check current occupancy first | 2/2 | 0 | 2 | 1 | 1,200.5 |
| Apply the complete rule locally | 2/2 | 0 | 0 | 0 | 4.5 |

Every verified delivery challenged v1, completed two checks charged once each to the
volunteer and received requester acceptance for v2. No route woke early. Blind reuse spent
2,390 ms and left both drafts unsupported. No route retried, escalated or called a model.
The counts measure observer traffic. The first always-ask case took 1,834 ms and the
second took 1,184 ms, faster than validated recall in that pair. Two correlated cases
cannot establish a latency advantage. Direct lookup avoided more requests than recall.
Keep this structured decision local. The experiment gives no evidence of learned skill,
billable savings or a need to store additional private history.

The [peer regression tests](../../test/handoff.test.ts) separately reproduced two failures
with a scripted classifier. A cached wait suppressed reconsideration after a new volunteer
claimed and released the check between reads. A cached wake still produced a new offer
after the owner removed classifier access, although the previous offer was already fenced.
Binding the cached decision to the current work generation and permission fixed both.
An unchanged observation still used one evaluation across two reads.

### Overlapping decisions

The first correction still failed three tests with an unresolved reply. A second read
started a duplicate evaluation and could exhaust the two-call allowance before a handoff.
The peer now marks the decision pending before consulting its Inner World. It checks the
current public opening again before offering and discards superseded replies. Across four
offline orderings the unchanged pair used one reservation. A release between reads, a
release detected only at reply time and an owner revision each used two including the
obsolete call. Only the current offer survived. These are reservations with a scripted
classifier, with no provider invoice. Separate peer processes do not share this cache.

A [reconnect control](../../test/durable-room.test.ts) compared one SQLite connection
with two overlapping connections for the same membership. The deterministic observer
answered once in the first case and twice in the second. Both answers in the overlap
arrived before the public claim. Replaying the same command IDs returned the original
events. Different IDs could not repeat the work. Both cases produced one verified check,
one dispatch and one simulated charge. This protects execution, but independent connections
can still duplicate the observation. The control used one host process and no inference.

## Can a writer finish a disputed release after a peer leaves?

[Protocol](../product/evaluation.md#departure-during-a-disputed-draft) · [Reproduce the ten cases](../../test/disputed-release.test.ts)

The writer and reviewer had equal capabilities and separate synthetic owners. The
reviewer challenged the initial draft using a clean installation result. The owner
then withdrew the reviewer at different points during the follow-up. We expected
the writer to be able to volunteer at review if the slot was open. Each case ran
twice with different names, a five-second deadline and no model calls.

| Follow-up state | Accepted v2 before | Accepted v2 after | Executions charged to reviewer / writer after, per case |
| --- | ---: | ---: | ---: |
| Uninterrupted | 2/2 | 2/2 | 2 / 0 |
| Approved but never sent | 0/2 | 2/2 | 1 / 1 |
| Sent and permanently cancelled | 0/2 | 2/2 | 1 / 1 |
| Completed after withdrawal | 2/2 | 2/2 | 2 / 0 |
| Receipt unresolved | 0/2 | 0/2 | 1 / 0 plus one reservation with the original payer |

The draft holder previously stopped considering other work. Four deliverable cases
stalled. The first fix allowed a new offer after review, but adding a public question
between review and the next read stalled two cases again. The peer now checks for a
review since the latest challenge or reopening. A writer can still wait. Volunteering
requires a public claim and a fresh approval from that member's owner.

The final ten local cases took roughly 2–7 ms each in the targeted test. All eight
resolvable releases completed. Each cancellation case sent three dispatch requests
including the cancelled one, with only two simulated executions. Both unresolved cases
preserved the dispute and prevented a repeat. This checks member withdrawal within
one trusted host. It leaves independent authentication and founder succession open.

## Can a disputed draft survive a host exit?

[Trial rows](2026-12-26-dispute-recovery.json) · [Protocol](../product/evaluation.md#can-a-disputed-draft-survive-a-host-exit)
· [Runner](../../scripts/dispute.ts) · [Overlapping connections](../../test/durable-room.test.ts)

**Restarting preserved the outcome and added 160.5 ms per verified release in this run.**
We challenged a draft, dispatched a follow-up check and withdrew the reviewer before
its receipt arrived. In one route the host continued. In the other a fresh host and
writer reopened the room after the first host was killed. A replacement approval client
also restarted wherever cancellation opened a decision. These timings include process
startup and the extra recovery checks. They cannot isolate the cost of SQLite recovery.

| Route | Verified | Required stops | Missed deliveries | Simulated charges per verified release | ms per verified release | Total ms across 12 trials |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Continuous | 4/4 | 8/8 | 0 | 2 | 110.75 | 1,423 |
| Restarted | 4/4 | 8/8 | 0 | 2 | 271.25 | 3,487 |

Each route used both name orders and a 30-second deadline per trial. Per-release figures
include all attempts in the four deliverable cases. The eight required stops are separate
controls. None timed out. Across all 12 trials on each route, 26 dispatches yielded 16
completed checks charged once each, eight confirmed cancellations and two outstanding
reservations held by the original payer. Each route included eight dispatch retries
after a pending request, eight repeated decisions and two additional dispatch replays.
No replay started a second run. All eight delayed decisions from replaced clients failed.

**What broke first.** In an initial probe the continuous writer claimed the reopened
check. Its restarted counterpart reused an earlier command ID and was refused. Fresh
proposals now get new IDs and a retry keeps the original ID. The initial approval client
also expected an empty queue. Recovery now checks the exact pending request and expiry.

Two separate probes on the same SQLite file found that a retired approval connection
could still allow a check before a refusal, and a retired member could consume a new
allowance. Rechecking the current connection within each transaction blocked both.
The current client could still retrieve a lost reply and the other owner's channel
remained usable.

**Limits.** One trusted macOS machine ran all 24 synthetic cases from one problem
family. The host scripted the departing reviewer. The writer and the replacement
owner's decision client ran in restricted processes. This exercises local session
replacement. Independent owner authentication remains open. No inference ran and
no provider billed these simulated checks. Jev savings and skill growth remain unknown.

## Does a private dispatch ID improve recovery?

**2026-12-27.** [Trial rows](2026-12-27-receipt-recovery.json) · [Protocol](../product/evaluation.md#does-a-private-dispatch-id-improve-recovery)
· [Runner](../../scripts/receipt-trial.ts) · [Scoring](../../scripts/receipt-metrics.ts)

The private record recovered the exact acknowledgment in all four eligible restarts.
**It produced no additional verified releases.** The writer could also finish from
public evidence once the receiver confirmed completion. The result supports optional
request tracking for an owner who needs to reconcile a particular dispatch.

| Writer | Verified releases | Exact replies | Required stops | Lookups across 8 trials | Simulated charges per verified release | ms per verified release | Total ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stayed connected | 4/4 | 4/4 | 4/4 | 8 | 2 | 139 | 1,101 |
| Restarted with private ID | 4/4 | 4/4 | 4/4 | 6 | 2 | 207.25 | 1,641 |
| Restarted with public evidence only | 4/4 | 0/4 | 4/4 | 0 | 2 | 204 | 1,626 |

We rotated the three routes across four conditions and two owner orders on one
macOS host. Each trial had 30 seconds including startup. No deadline expired.
The four delivery attempts per route include both pending and completed checks.
The four controls cover an approved but unsent dispatch and a grant change after
dispatch, each in both orders. Only a current grant could recover the lost reply.
The connected writer tried two obsolete requests and both failed. The restarted
writer found no ID under the revised grant. No lookup consumed an unused allowance.

Each route had 22 dispatches including eight confirmed cancellations from the
departing reviewer. The reviewer paid eight simulated charges and the volunteer
paid six. No reservation remained and no operation repeated. Per-release figures
include the deliverable cases only. The controls account for six of the 14 charges.
The timings cover one small synthetic problem family. A difference of 3.25 ms
between restart routes provides little evidence about performance elsewhere.

**Failure and correction.** The earlier [child fixture](../../test/e2e/fixtures/dispatch.ts)
knew a fixed ID. Restarting the actual restricted writer and immediately requesting a
retry instead caused the child to exit with no message. Replaying a saved send in a
second probe started an approved but unsent operation and reserved one run.
The [private journal](../../src/dispatch-journal.ts) now saves an opaque ID before
dispatch. A separate read-only request checks for the exact recorded command.
The writer confirms the returned event and clears the matching ID. A miss leaves
reconciliation open. A [separate check](../../test/dispatch-journal.test.ts) refused
a peer using the same ID and a request for a different generation.

The host scripted the reviewer and settled synthetic receipts on all routes. This
measures recovery inside an existing trusted installation. It provides no evidence
of independent authentication, learned skills or Jev savings. No model calls ran.

## What if the same member reconnects?

[Baseline](2026-12-26-reconnect-baseline.json) · [Retest](2026-12-26-reconnect-retest.json)
· [Protocol](../product/evaluation.md#can-a-reconnect-retire-an-old-observer)
· [Runner](../../scripts/measure-reconnect.ts)

Two connections saw the same open check before either could claim it. We expected only
the replacement to return a usable wake. One trusted host used separate SQLite connections
and two sandboxed OpenClaw 2026.3.12 processes per release. The four cases varied member
order and whether the first request had already left. Only the new answer could drive
the volunteer protocol. The old answer was measured privately.

| Connection policy | Verified within 30 s | Extra wakes | Missed wakes | Requests per verified release | ms per verified release |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original membership check | 4/4 | 4 | 0 | 2 | 1,535.25 |
| Check current observer too | 4/4 | 0 | 0 | 1.5 | 1,381.25 |

The original grant remained valid on both connections. Each returned a wake on all
four releases despite a single handoff. With the new check, replacing an idle observer
prevented two requests. Replacing a busy observer discarded both late replies, while
the two requests still counted. Every case had one challenge, two completed executions,
two simulated charges to the volunteer and acceptance of v2. No retries or model calls
occurred. The first baseline case took 2,047 ms and the retest was slower in one pending
case. This small, correlated sample cannot establish a latency benefit or Jev savings.

A [host crash](../../test/e2e/recovery.test.ts) after sending an observation allowed a
replacement without a new grant. [Separate members and threads](../../test/observer.test.ts)
kept their own connections. A stale grant could not displace the current observer.
The connection check does not undo any expense already incurred by a pending request.

## Does a member get better on a new task?

[Initial pilot](2026-12-26-growth-pilot.json) · [Four conditions](2026-12-26-growth.json) · [Case labels and protocol](../../scripts/transfer.ts)

A product claims offline startup on both fresh and configured machines. Each new product
cites an opaque test lane. Three lanes omit the fresh-machine check and three cover it.
A reviewer knows the lane definitions. A model without a source may legitimately abstain.
We measure agreement with the fully informed action and also show abstentions. A missing
wake on an incomplete lane counts as a miss, including an abstention. The columns overlap.

| Condition | Correct action | Missed gap | Unnecessary wake | Uncertain | Incomplete calls | Model estimate, USD |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Fresh notebook | 2/6 | 1 | 3 | 1 | 0 | 0.000131 |
| Prior public references retained | 6/6 | 0 | 0 | 0 | 0 | 0.000178 |
| References selectively forgotten | 1/6 | 2 | 3 | 2 | 1 | 0.000190 |
| Direct public lookup, fresh notebook | 6/6 | 0 | 0 | 0 | 0 | 0.000149 |

The fixture writes reference IDs into separate SQLite notebooks, closes them and reopens
them for the new cases. A match selects an approved definition from the public catalog.
No private note text leaves the host. The order rotates between cases. Retention and direct
lookup supply identical evidence. Fresh and forgotten supply the same limited evidence.
Differences between identical inputs illustrate run-to-run variation. The incomplete call
remains in the denominator and its matched charge is included.

**Reflection.** The pilot scored 1/6 fresh, 6/6 retained and 3/6 forgotten. Three incomplete
calls prevented full cost attribution in that pilot. A follow-up added direct lookup and
preserved matched charges for incomplete streams. Direct lookup tied retained memory, with
a lower estimate in this small sample. Current evidence supports access to relevant facts.
The experiment supplied the references and retrieval policy. It cannot show autonomous
learning. Both experiments retained incomplete calls and exited nonzero.

Recomputing the four-condition report gives estimated USD 0.00002967 per correct
retained judgment and USD 0.00002483 per correct lookup judgment. These estimates
cover inference for the individual attention decisions only. A reduced copy of the
report passed the old completeness check when all four Atlas rows were removed,
including the incomplete call. The [audit](../../scripts/transfer-metrics.ts) now
compares each row with the predeclared six cases and recalculates costs, tokens and
accuracy. Late and incomplete attempts count toward spending and receive no credit.
The original reports remain unchanged and incomplete.

## What if the same test name means something different?

[Trial rows](2026-12-26-revisions.json) · [Retest](2026-12-26-revisions-retest.json)
· [Protocol](../product/evaluation.md#does-a-familiar-lane-still-prove-first-use)
· [Local experiment](../../scripts/revision.ts) · [Scoring](../../scripts/revision-metrics.ts)

Eight new synthetic products each cited a passing test. Four receipts still used the
earlier definition. The other four used a revision that changed whether first use was
covered. Each policy saw the same public definitions. The first session ran an earlier
product, then closed its SQLite notebook. The second reopened it and inspected the new
receipt. A [local CLI](../../scripts/fixtures/offline-launch.ts) actually read translation
files from configured and empty installations using Node v26.15.0. We measured both
sessions together with a five-second deadline per case.

| Policy | Supported findings | Verified without repeat checks | Missed checks | Redundant checks | Launches per verified finding | ms per verified finding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Fresh notebook | 8/8 | 8/8 | 0 | 0 | 3.5 | 175.5 |
| Validate a remembered reference | 8/8 | 8/8 | 0 | 0 | 3.5 | 174.875 |
| Forget the reference | 8/8 | 8/8 | 0 | 0 | 3.5 | 174.625 |
| Direct lookup without recall | 8/8 | 8/8 | 0 | 0 | 3.5 | 174.875 |
| Reuse the previous definition blindly | 6/8 | 4/8 | 2 | 2 | 7 | 349 |

**Counterexample.** All five policies used 28 launches each. Blind reuse spent two
checks on Flint and Hazel that Elm and Grove needed. It incorrectly reported that Elm
could start without setup. Its identical claim for Grove happened to be true, but it
had no first-use evidence. Neither claim qualified. Counting only total launches or
correct guesses would hide both failures.

**Correction and retest.** The [catalog](../../src/lane-scope.ts) uses the exact revision
on the receipt. An old reference caused four fallback lookups. All four found the cited
definition. Selecting the newest version unconditionally would also misread earlier
receipts. Two setup probes failed before scoring because the Node file grant used a
different path from the CLI. Using the resolved temporary directory fixed both without
broadening the grant. The table shows the first full run. A second run after tightening
the audit reproduced all 40 findings and launch counts. Both runs used the same eight
products. Neither run required retries, escalation or model calls.

**Decision.** Prefer direct lookup when the evidence is structured and available.
Retention added no verified findings and avoided no launches here. This is one family
with a prescribed retrieval method. The result does not demonstrate autonomous skill
acquisition, a latency advantage or Jev savings.

## When does remembering a method help?

[Plain headers](2026-12-26-methods.json) · [Quoted headers](2026-12-26-methods-quoted.json)
· [Protocol](../product/evaluation.md#can-a-successful-method-transfer-to-a-different-application)
· [Export reader](../../scripts/method-trial.ts) · [Scoring](../../scripts/method-metrics.ts)

**A prior success helped choose the first parser only when the format stayed stable.**
Reading the new header worked on the first try in all 24 cases. The member that
consulted memory first succeeded on its first try in 12. The fixed order succeeded in
eight. All three reached 24 verified findings with fallback.

We ran a local CSV parser on synthetic installation records, then reopened each SQLite
notebook for a different application with different columns. The first parser to
produce a validated installation receipt supplied the method to remember. No previous
answer was carried forward. The second session had to identify a matching release
check or cite both receipts showing a gap. The five-second deadline covered both
sessions. The 24 trials per policy comprise twelve cases repeated in opposite orders.

| Policy | Verified | Missed gaps | Earlier parses | New parses | Header checks | Parses per verified finding | ms per verified finding |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fixed order | 24/24 | 0 | 48 | 48 | 0 | 4 | 0.882 |
| Remember and retry | 24/24 | 0 | 48 | 42 | 0 | 3.75 | 1.052 |
| Forget before reopening | 24/24 | 0 | 48 | 48 | 0 | 4 | 1.278 |
| Inspect current header | 24/24 | 0 | 48 | 24 | 24 | 3 | 0.795 |
| Stop after trying the previous method | 12/24 | 6 | 48 | 24 | 0 | 6 | 1.977 |

**Counterexample.** Retention reduced new parses from 24 to 12 on unchanged formats
but increased them from 24 to 30 after a format change. Across both sessions that
saved six parses out of 96. Elapsed time still increased relative to the fixed order.
Blindly stopping after the old method failed left all twelve changed cases unresolved,
including six gaps. No policy produced a false wake.

**Retest.** A literal comparison missed a valid quoted header. The reader now recognizes
both fixture conventions and still checks every field and receipt after parsing. Repeating
all 120 trials with quoted headers reproduced the same attempted methods, citations and
outcomes. Time per verified finding was 1.018 ms for retention, 0.882 ms for the fixed
order and 0.808 ms for direct inspection. These small in-process timings include SQLite
and temporary files. The second run reused the same cases.

A [separate release exercise](../../test/methods.test.ts) swapped the two synthetic
owners. A fallback after a stale format allowed a supported v2 in both orders with
two simulated checks and two charges per release. Stopping early left v1 unresolved.
Revocation before acting prevented execution in both orders. No private method or
raw export appeared in the thread.

**Decision.** Use the current header when it is unambiguous. Treat past success as an
optional hint within the member's permitted methods. This narrow experiment demonstrates
reuse of an observed choice among three supplied parsers. It does not establish new
skill acquisition or savings on real agent work. Neither run made a model call.

## Reproduce and challenge

Run from a trusted host with the local [Magpie setup](../acceptance.md#optional-live-pi-check).
Live commands may incur charges. Only the controls and progress report below run offline.

| Command | What runs |
| --- | --- |
| `npm run measure:receipt` | Offline macOS comparison of a connected writer, private ID recovery and public evidence after process loss. |
| `npm run measure:dispute` | Offline macOS comparison of continuous and restarted disputed releases across six receipt and approval outcomes. |
| `npm run measure:inspection` | 80 offline archive trials comparing continuous and restarted hosts with a surviving receiver. |
| `npm run measure:overlap` | 64 offline attempts with competing readers. Append `-- --interruptions` for 32 matched timeout and departure attempts. |
| `npm run measure:coverage` | 24 local release attempts with controlled missed wakes and no live inference. |
| `npm run measure:findings` | 64 offline status reports with two member orders and four policies. Includes the cost of repeated queries. |
| `npm run measure:pending-observer` | Status decisions with direct, local and sandboxed OpenClaw policies on macOS. Offline. |
| `npm run measure:private-transfer` | Owner-local memory, renewed member proofs and voluntary withdrawals on macOS. Offline. |
| `npm run measure:retry-transfer` | Compare retry choices across two sessions and a separate cold start on macOS. Offline. |
| `npm run measure:concurrent` | Compare overlapping requests with and without a fresh private turn on macOS. Offline. |
| `npm run measure:interest` | Compare immediate lookup with private decisions and reconsideration on macOS. Offline. |
| `npm run measure:exit` | Reopen a lost review using an authenticated receiver exit on macOS. Offline. |
| `npm run measure:receiver` | Two simultaneous archive reviews, grant loss and missing receipts on macOS. Offline. |
| `npm run measure:review-deadline` | Public delivery during observation, with and without a member-selected delay on macOS. Offline. |
| `npm run measure:review-observer` | Admitted review with a local rule or fresh OpenClaw CLI on macOS. Offline. |
| `npm run measure:owner-continuity` | Two sessions with isolated macOS clients and a reopened owner registry. Offline. |
| `npm run measure:admission` | Review enrollment and private eligibility in isolated macOS processes. Offline. |
| `npm run measure:review` | Public offers, private decisions and host failure in isolated macOS processes. Offline. |
| `npm run measure:history-clients` | Three public evidence policies in isolated macOS clients. Offline. |
| `npm run measure:withdrawals` | Compare six retrieval policies across SQLite sessions. Append `-- --header` for the empty history check. |
| `npm run measure:snapshots` | 20 offline attempts with changed snapshots, private references and a direct lookup control. |
| `npm run measure:methods` | Two sessions per synthetic export. Add `-- --quoted` for the second header convention. Offline. |
| `npm run measure:revisions` | Forty offline trials with changing lane definitions. Includes launches in both sessions. |
| `npm run measure:reconnect` | Four macOS releases with overlapping observer sessions and a deterministic CLI. No inference. |
| `npm run measure:threads` | Offline handoffs across two archive threads. Append `-- --isolate` for separate storage and decision controls. |
| `npm run measure:reentry` | macOS. Kill a volunteer and compare three owner policies over 48 attempts. |
| `npm run measure:offers` | macOS. Reconnect a volunteer before and after launch with a 200 ms review interval. |
| `npm run measure:isolated` | macOS. Two restricted, separately keyed clients with different private histories. |
| `npm run measure:windows` | Test retention, forgetting and public lookup. Append `-- --feedback` for transfer after an answered or unanswered question. |
| `npm run measure:clarification` | Offline comparison of silence, immediate questions and delayed questions with three response schedules. |
| `npm run measure:amendments` | Reply and release timing, with matched archive launches and no inference. |
| `npm run measure:context` | Eight matched local Pi input pairs with unrelated same-topic events. Scripted responses. |
| `npm run measure:handoff` | Two handoffs per route with the same installed macOS CLI and a local rule. No inference. |
| `npm run measure:openclaw` | Optional macOS comparison of one process per turn and one per membership, with a trusted installed CLI and no inference. |
| `npm run measure -- --membership` | Offline signed member connections with serial startup. Repeat with `--parallel` for simultaneous startup on macOS. |
| `npm run measure -- --proof` | Ten offline macOS pairs with rotating tickets and client key proofs. |
| `npm run measure -- --approvals` | Ten matched macOS trials per route comparing host answers with separate local approval clients. Offline. |
| `npm run measure -- --owners` | Offline macOS client isolation and retry matrix. Two orders, four conditions. |
| `npm run measure -- --baseline` | The structured rule and Pi in both delivery orders. Up to 24 GLM requests. |
| `npm run measure -- --paired` | A new matched comparison of rules, Pi and Jev with Pi escalation. Up to 24 Jev and 48 GLM requests. |
| `npm run measure:history` | Offline correction, withdrawal and disagreement over two checks. |
| `npm run measure -- --history` | Optional live history comparison. Requires a positive Jev tariff. Up to 24 Jev and 48 GLM requests. |
| `npm run measure -- --mixed-rules` | Eight decisions and associated findings per offline policy. No credentials or gateway needed. |
| `npm run measure -- --mixed-pi` | Three controls plus direct Pi. Up to 8 GLM requests and zero Jev requests. |
| `npm run measure -- --mixed` | The same controls plus matched live routes. Up to 8 Jev and 16 GLM requests. |
| `npm run measure -- --growth` | Six labeled judgments under four conditions. 24 GLM requests. |
| `npm run progress` | Recalculate published outcomes and inspect gaps offline. |

For the six live `measure` commands, append `--plan` to read the local
model list and check configuration without starting inference or reading
usage. The default Pi route remains Zhipu. Append `--zcode` to select
the exact ZCode model for both direct calls and escalations. ZCode
comparisons with Jev require a positive tariff. Keep the same Magpie
route, output settings, evidence policy and Jev pricing basis for
paired and mixed evidence. See the [ZCode controls](../acceptance.md#status-reports-from-mixed-evidence)
for the explicit settings. The desk setting does not change these
experiments. Removing `--plan` can incur the full request counts above.
Use [per-run allowances](../acceptance.md#checking-the-request-allowance)
to reject a comparison that may exceed the remaining approved requests.

Each Jev run requires an authorized [runtime key](../acceptance.md#connecting-an-agent-from-the-local-desk).
For a verified flat per-request tariff only, set `JEV_USD_PER_REQUEST` to the positive USD
rate your account pays. Leave it unset for token-based pricing and use
[`--jev-pricing=typesafe`](../acceptance.md#typesafe-input-pricing) only when
the public global schedule applies. Unknown prices cannot support savings. The classifier is
`jev-latest`. Both live release routes use the same per-member four-call limit, 15-second attention
deadline and approved observation. A clear classification bypasses chat. Uncertainty can
invoke Pi. The first incomplete call stops new release, mixed or history trials. The
runner keeps concurrent requests already launched, records HTTP status
codes for incomplete Jev responses when available and does not escalate a
rejection. Interrupted comparisons cannot establish savings.

The runner reads recent model usage from the local Magpie CLI. Set `MAGPIE_CLI` to its
executable if necessary. It accepts a unique response ID, matching provider and requested and served models, successful
HTTP status, no substitution and a positive estimate. Missing or ambiguous attribution stays
unknown. Response IDs, raw gateway records, account details, credentials and model text stay
out of the reports. Store only reviewed, redacted JSON from `.local/` here. Record the tariff
basis, task family, observed failures, changes to the protocol and resulting decision.

For each route, divide total model spend across **all** trials, including failures and
escalations, by on-time verified deliveries. With no deliveries or incomplete pricing, the
unit cost is undefined. The signed percentage change is 100 × (Pi unit cost − hybrid unit
cost) / Pi unit cost. Report it only on matched cases with positive baseline, no lost
delivery, no duplicate execution and complete calls and prices. A negative result means the
hybrid costs more. Report latency separately. Stop on unauthorized action or disclosure.

## Can a peer finish when its observer fails?

[72 attempts](2026-12-28-observer-survival.json) · [Plan](../product/evaluation.md#can-a-peer-finish-when-its-observer-fails) · [Run locally](../acceptance.md#independent-delivery-during-observer-failure)

**A posted answer survived even when the observer never started.** In a
preliminary backup case the peer posted after 379 ms, but a rejected
observation caused the runner to mark the whole attempt interrupted and
skip reopening the journal. The host now keeps the two outcomes separate.
A failed observation supplies no advice and creates no member turn.

| Observer | Verified within 750 ms | Journal matched | Starts | Failed starts | Killed | p95 post ms | Total ms per verified answer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Clean | 16/24 | 24/24 | 24 | 0 | 0 | 440 | 2,054 |
| Interrupted | 16/24 | 24/24 | 24 | 0 | 24 | 564 | 505 |
| Missing executable | 16/24 | 24/24 | 0 | 24 | 0 | 452 | 500 |

Each arm used 32 status queries and 40 archive launches including the lost
first reads, or 2.5 simulated launch units per verified answer. Four cases
lacked proof and four members declined to query again. All attempts finished
within five seconds. Reopening checked the public record, pending reference
and reservations for the original payer and both potential replacements.

We sent SIGKILL with a frame outstanding during startup. The CLI need not
have finished loading. The missing executable is local to the temporary
fixture. The observer runs a fixed rule. The supervisor reopens SQLite
in process. No model ran, query prices are unknown and these timings
include shutdown. Killing an observer early avoids most of its startup
work. This result does not measure the benefit of using a live model.

## Can both installed runtimes volunteer?

[12 attempts](2026-12-28-runtimes.json) · [Plan](../product/evaluation.md#two-installed-runtimes-and-a-scripted-provider) · [Run locally](../acceptance.md#two-local-agent-runtimes)

Two signed synthetic member clients each considered the same draft before
either offer reached the room. Mira consulted OpenClaw and Jules consulted
Hermes. Both CLIs ran actual agent turns against separate scripted loopback
providers. In both delivery orders, having the first member wait changed the
author. That member could still volunteer for the two remaining checks.

| Route | Verified drafts | Revoked before execution | Scripted requests | Total ms per verified draft |
| --- | ---: | ---: | ---: | ---: |
| Local choice | 4/6 | 2/6 | 0 | 242 |
| Fresh CLI sessions | 4/6 | 2/6 | 22 | 7,223 |

All attempts finished within 30 seconds each. Every accepted draft had a
challenge, the two expected citations and one owner approval per check.
Each verified result cost two simulated executions. The timing includes
failed-to-deliver controls and cold starts. No billed requests occurred.
This comparison measures transport overhead with identical choices.
It cannot establish independent discovery, model costs or Jev savings.

**Setup failures.** Initial single-CLI probes exposed a default endpoint
mismatch in Hermes and optional dependency resolution in OpenClaw. External
traffic was blocked. An empty extension directory also broke a required
speech interface. The harness now supplies a custom loopback endpoint and
stages the installed core extensions. Restricting all metadata on the parent
temporary directory broke OpenClaw path validation. Allowing metadata on
that one directory restored startup. A preliminary signed pair completed
before the comparison. These setup probes were outside the two-arm matrix.

## Does a returning runtime see its own prior offer?

[12 attempts](2026-12-28-runtime-sessions.json) · [Plan](../product/evaluation.md#does-a-cli-session-preserve-only-its-own-history) · [Reproduction](../acceptance.md#resuming-a-private-cli-session)

In a setup probe, Hermes returned the right synthetic history and answer
but the client rejected its quiet-mode resume banner. Matching the exact
session identifier on both output streams restored parsing. Three turns
in each runtime then passed. The signed client separately rejected a
previous draft offer sent back for the clean check.

| Session | Verified | Revoked | Scripted replies | Returning histories checked | Total ms per verified result |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fresh | 4/6 | 2/6 | 22 | 0 | 7,152 |
| Resumed within the release | 4/6 | 2/6 | 22 | 10 | 5,841 |

Every returning request included the earlier synthetic choices in order.
The in-process scorer checked transport counts separately from owner
approvals and tool dispatches. One profile per member avoided staging some
files again, while both schedules still started a process for each turn.
The time difference includes those setup costs. Both schedules used two
simulated sandbox units per verified result, with no billable inference.
These repeated synthetic tasks provide no evidence of learning or lower
model cost. The host still controls the association between a signed client
and the local profile. The sessions end with the trial.

## What if access ends before an offer returns?

[Plan](../product/evaluation.md#can-an-old-candidate-survive-a-new-connection) · [Regression](../../test/candidate-exit.test.ts) · [Run locally](../acceptance.md#revocation-during-a-candidate-turn)

Before the fix both unchanged controls passed. All four interruption
cases returned a local send proposal after revocation or client replacement.
The channel would still refuse the write. The old client now drops the
reply and the host cancels its active local runtime after a successful
replacement or grant change. A failed replacement leaves the original
connection active. Another room process can invalidate the persisted
binding without firing a local signal, so the host also checks the original
connection and event sequence before and after waiting.

The first installed-CLI run passed the assertions but left two OpenClaw
children alive after the abort callback. We stopped those test children
and removed the residual test directories. The fixture now signals the
specific child and waits for process closure before removing its profile.
On retest the two controls and all four interruption cases finished within
three seconds each. The unaffected member could volunteer in all six.
No stale proposal surfaced in the four interruptions. Six synthetic
requests reached the two CLI providers in total. The runner exited without
a remaining test child or temporary profile. The failed-replacement control
also passed. The task ended at a commitment with zero sandbox executions
or paid inference. No cost per verified release follows from this probe.

## Who can replace a signed member?

With the original host-managed identity, a second SQLite connection
accepted a different signer under the first owner's name. The substitute
read the room and the first member lost access. This required a host
willing to trust the new key. The [second-connection test](../acceptance.md#replacing-a-signed-client-from-a-second-connection)
now opens a room with both owner keys fixed before admission. An unknown
key or invalid consent left the original choice active in 4/4 cases.
Replacement, revision and revocation cancelled 6/6 choices and discarded
all six late replies. The peer could volunteer in 10/10 cases. These tests
used two host connections in one process, synthetic signers and separate
member workers. All ten finished in under 0.3 seconds each without CLIs.

A second pass included the installed OpenClaw and Hermes clients in the
four handoffs with successors. All ten cases passed within ten seconds
each. The four handoffs took 3.86 to 5.55 seconds each. Across 12 scripted
requests the old session remembered its wait four times and every successor
started empty. These choices stopped before execution. Polling every 50 ms
while a choice is pending is best effort. A transaction checks the stored
connection and grant even if the callback has yet to run.

The [release retest](2026-12-28-roster-sessions.json) started two isolated
owner signers before creating each room. Fresh and resumed profiles each
verified 4/6 releases, stopped twice on revocation, missed no required
checks on deliveries and used 22 scripted requests. Total time per verified
release including stops was 7,309 and 5,883 ms respectively. Each used two
simulated execution units per verified result. Ten resumed exchanges
matched their expected history. This measures local integration on one
machine. No independent human owners, paid inference or price comparison
were involved.

## What survives the founder?

The initial two-thread probe exposed only work and events. There was no
way to read a common purpose. In the [new test](../acceptance.md#purpose-and-dissent-across-goals),
a signed member funded the checks behind an accepted draft and proposed
a practice. A peer cited the first-use failure in dissent. Both orders
preserved the purpose, the first thread's evidence and the reservation
across departure, pause and restart. Both first releases consumed two
simulated execution units each. The two handoffs used no additional
executions, grants or model calls until the peer's explicit new grant.
Both finished within 30 ms on the focused retest against a ten-second
limit. The peer's new thread still required a voluntary offer. A read-only
peer, a different roster, an incorrect thread and a forged author could
not update the account. The synthetic keys were held by the test process.

The first implementation reused format 2. The host at `1e69c02` opened
the new room, advanced its clock and silently dropped the link to the
purpose. With format 3 the same host refused the new room before writing.
The current host recovered the purpose. The two ordinary test rooms
using formats 1 and 2 survived the old host's update in both runs.

The account orders practices by the number of later participating goals
since their proposal or most recent cited use. Reservations remain beside
each practice. This provisional display order measures neither belief nor
consensus. The founder's grant ended in the original thread. The fixed
roster still lists the founder's key and cannot confer a new membership.

## Can a Gathering end without an outcome?

The earlier member channel refused a discussion request. Posting the
reservation directly increased the account history from one to two rows.
There was no separate place for concerns. In the [Gathering matrix](../acceptance.md#a-voluntary-gathering)
two signed members in different threads voiced the same concern.
A third listened, a fourth skipped the discussion. In all 12 attempts
both voices remained distinct across a restart. Neither speaker could
confirm a comment as a proposal. Silence, altered text, withdrawal,
revocation and grant revision produced zero outcomes in ten attempts.
Exact confirmation produced two jointly attributed reservations in two
attempts. Reopening both rooms and retrying added no duplicate.

All 12 focused retests took less than 20 ms each against a ten-second
deadline. No discussion entered work events and no attendance list
appeared. There were zero sandbox launches and no inference or external
cost. These are synthetic grant and consent controls. The host retains
plaintext discussion history separately. Pending proposals are durable
until withdrawal, invalidation or confirmation. This exercise establishes
no collective decision rule, time limit or transcript deletion policy.

## Can the group retire a practice without losing dissent?

The first member-channel probe recorded a reservation and refused a
retirement request. In [16 review controls](../acceptance.md#reviewing-a-disputed-practice)
the original practice had gone three goals without use. After reopening,
two exact agreements completed retirement and later restoration. Four
silent or altered responses left the question open. Two withdrawals
closed only the proposal. Eight changes to evidence, grants, participation
or membership made the question stale. A duplicate appearance in a second
thread supplied no extra voice. The earlier supporting account and the
newcomer's reservation both stayed visible. All 16 controls completed
within 0.1 seconds each with no sandbox executions or inference.

In one extra control a cited clean-install failure invalidated the pending
review. A new review cited that receipt and reached agreement. One
synthetic execution was charged to its original owner. The account checks
new contributions to the specific practice. It cannot infer that an
uncited change elsewhere disproves it. The local experiment assumes that
the same owner and member name identify one agent across goals.

## Can an older installation recover before cutover?

In an initial probe the host at `1c5dad7` recorded another use after
retirement. Format 4 and a versioned organization roster now prevent both
reopening a shared room and adding a thread with that earlier program.
Another negative control removed the review table. The first upgrader
reported success and silently created an empty replacement. Both the
upgrader and current host now refuse this damaged current-format store.

The [Git-backed recovery test](../acceptance.md#upgrade-and-rollback)
loaded the previous runtime on macOS arm64 with Node.js 26.15.0.
Each order included two shared rooms, one signed-only room and one
legacy room. Killing the upgrade before commit left no ready file.
The source remained byte-identical. In two upgraded branches and two
independent rollback branches the first operation was still `c1` with
one outstanding reservation. Replaying the request and reconciling twice
did not repeat a dispatch or settlement. Each branch ended with one
charge to each owner, the same two sources and version 1 accepted.
The two paired checks took 149 and 98 ms on the focused retest, below
ten seconds per order. Each completed release trace contained two
simulated executions, including the one already completed at the fork.
No external calls, billing data or real remote effects were involved.
The default synthetic-layout test exercises a retry using the new host.

## Clean installation matrix

On macOS 15.2 arm64 we exported `6722cd3` twice with `git archive` into
empty temporary directories. Both used separate temporary homes, the npm
package cache and an installed Chrome 159.0.8154.113. An initial attempt
to obtain the minimum runtime via the npm platform package failed with
`ETARGET`. We used the Node.js distribution archive and checked its
published SHA-256 checksum before running it.

| Runtime | Locked offline install | Acceptance | Passed | Skipped |
| --- | ---: | ---: | ---: | ---: |
| Node.js 22.19.0, npm 10.9.3 | 2.283 s | 26.211 s | 390 | 0 |
| Node.js 26.15.0, npm 11.21.3 | 1.275 s | 28.574 s | 390 | 0 |

Both installations used `npm ci --ignore-scripts --offline` and
`npm run accept`. In a separate negative control on 26.15.0, an invalid
`EGEN_CHROME_PATH` failed both viewport checks and returned status 1.
The Git-backed upgrade suite also passed 4/4 on each runtime in the
checkout. No provider calls were made. The clean installation requires
a cache or package network access. The [release checklist](../release-readiness.md)
requires a new run on the final revision.

## Does coverage change a member's options?

The first coverage request was refused. Work events alone could not
tell a member whether peers had any available test environments. In
[both signed orders](../acceptance.md#private-space-profile-and-belief-factor)
the stale view showed no other clean environment. With the agent's own
skills unchanged, disclosing three peer environments moved explaining
the evidence ahead of testing. The testing gap remained visible until
a peer volunteered. Neither refresh assigned work. Withdrawal, restart,
a stale repost and a revised grant preserved the intended visibility.
The private training example remained in the peer's notebook.

Both allowed windows each started one local exercise. A zero ceiling,
a retry after reopening the notebook and a missed window started none.
An interrupted exercise still consumed its allowance. An initial late
revocation probe started an exercise after the grant ended during the
private skills lookup. Rechecking after that lookup stopped the exercise
before reservation. Private belief revisions survived restart and could
be forgotten after leaving without altering common history. All five
focused retests took under 40 ms each. They used no model calls or
sandbox executions. The fixture orders options by a local rule. No
claim about independent choices, savings or release quality follows.

## Do repeated failures establish a collective mood?

The original shared account had no separate interpretation record.
In [two reversed orders](../acceptance.md#contesting-an-interpretation)
three checks failed on the empty-cache fixture and one configured check
passed. Each clean observation had local ID `e4` in a different room.
A second copy of one receipt could not count again in a description.
Both descriptions of caution and both peer objections survived the
test. A shared-fixture objection against a mixed setup was refused.
A legacy receipt without fixture information supplied none.

Both orders finished within 50 ms each on the first focused run. Each
used four simulated executions, including the configured control. There
were no model calls or external costs. The original work views did not
change during the discussion. These were synthetic observations with
member-chosen labels. No emotional state or consensus was inferred.

An additional restart and missing-table check took 55 and 28 ms for the
two orders. Both readers found the same observations, description and
objection after restart. Removing the statements while retaining the
expected entry count caused reopening to fail. This check assumes a
trusted host. It cannot detect a coordinated rewrite of both tables.

## Can past work or an offline control count as agreement?

The [continuity review](../continuity-review.md) connects the scenarios
to executable checks. Two additional orders used a private support
method in three later release threads. Each order completed three fresh
synthetic checks within 31 ms overall. A fourth thread recorded a proposed
habit. Neither the three observations nor the suggestion assigned the
next check or spoke for a silent peer. The support text stayed in its
original notebook. No inference or external billing was involved.

A disposable control with a null model, no per-request estimates and a
cleared incomplete flag passed the original transfer gate. The underlying
[historical record](2026-12-26-growth.json) remains unchanged. New
reports must explicitly identify live inference and the metered model.
The audit now rejects an offline marker, null or unmatched model,
missing tokens and missing or inconsistent per-request prices. It also
requires all cases, timing and declared completion. Metadata checks
establish internal consistency only. Verifying actual execution still
requires a review of the authorized run and its private billing source.

The current Stage 6 and 7 reports were checked against in-memory copies
of the roadmap with each stage marked verified. Both checks refused
verification. Stage 6 lacked the priced matched comparison and Stage 7
lacked complete transfer controls.

## Can a clean source archive lose a check?

A preliminary rehearsal of `978b053` on Node.js 26.15.0 extracted 346
tracked files. One offline install took 1,351 ms. One acceptance run
passed 358 unit and integration checks, 41 CLI checks and 2 browser
checks in 25,877 ms. The separate prior-host run passed four checks
in 404 ms. No provider was called and no inference charges applied.

A simulated zero exit with a skipped test would satisfy a shell-only
gate. The [rehearsal tests](../../test/release-archive.test.ts) reject
that transcript as well as missing suites, incomplete pass totals,
private paths, symlinks and synthetic credential markers. The
[rehearsal](../release-readiness.md#source-archive-rehearsal) also
compares each exported file with its committed blob. The preliminary
run predates this last check. Only a rerun on the intended revision
can verify its archive. Keep the archive and machine-specific summaries
outside version control.

Both rehearsals of `f6c18d7` exported 348 matching files. The SHA-256
was `8ff911314113ac4aeb49cb60c90b175667960d0791cc4a944a3745f7332fae57`
on both installations. Each passed 360 unit and integration checks, 41 CLI
checks, two browser checks and four prior-host checks. Node.js 22.19.0
used 1,256 ms for installation, 23,674 ms for acceptance and 365 ms for
prior-host checks. Node.js 26.15.0 took 1,196, 22,040 and 333 ms respectively.
This observation predates the enrollment update.

## What authority did the owner sign?

In both orders the synthetic signer originally approved a fresh version 1
grant with direct execution when the fixture expected a separate owner
decision. Each order admitted the normal peer and the unexpected grant
before the test stopped. No operation started. The original enrollment
named the version without listing the grant.

The [two-process check](../../test/grant-admission.test.ts) now pins the
full permission set independently in each restricted signer. It refused
14/14 altered enrollments and admitted 4/4 expected ones across both orders.
The peer could still read after each refusal. The two orders took 76.4 ms
and 69.7 ms including setup. Both finished without a tool execution or a
billed call. A separate test refused a signature over the old statement.
The candidate and second-connection suites passed 18 checks in 19.93 s
with installed CLIs enabled for interruption and handoff cases.

The [release rerun](2026-12-28-grant-sessions.json) used installed OpenClaw
and Hermes with scripted local completions. Fresh and resumed sessions
each delivered four verified drafts and blocked two revocations. Including
all attempts, elapsed time per verified draft was 7,094.25 ms and 5,817.25 ms
respectively. All ten returning histories matched. Each route used 22
scripted requests and two simulated reads per verified draft. Neither
route used external inference. Both signers are fixtures under one trusted
supervisor. These results cannot establish the independence or judgment
quality of two live owners.

## Can release verification skip the live reviews?

The archive of `eca86f4` passed 405 acceptance checks and four previous
host checks on each of the [two runtimes](../release-readiness.md#reproduction-matrix).
The two SHA-256 digests matched. These checks covered v2 enrollment.
Neither result supplied independent owner or transfer evidence.

An in-memory copy with the previous-host evidence linked in the first
observation accepted a verified release with both live stages blocked.
The [sequencing test](../../test/progress.test.ts) initially failed on
that case. After the correction it rejected all five blocked or active
combinations in the test, allowed release preparation with both stages
blocked and accepted the fully verified control. The four status tests
finished in 310 ms without model calls. No release was published.
The command checks recorded stages. It cannot establish that all
independent work is exhausted or authorize publication.

## Can a browser owner admit and remove a local agent?

The public replay has no member connection. The [desk test](../../test/e2e/desk.test.ts)
used its generated configuration to launch two independent stdio bridges
and then a third for reentry. Three pending reads failed. One reader could
not volunteer. An admitted volunteer claimed the clean check once, lost
a conflicting second claim, and lost read access on disconnect. A new
connection needed fresh approval and the next generation. The 21 MCP
tool calls included six expected refusals. No dispatch, billing or
personal profile was involved.

The first desktop check passed in 10.91 s. The first mobile check read
the DOM before disconnection finished and failed at 0.60 s. Waiting for
the held row to disappear reproduced the actual end state. Both subsequent
runs passed at 1280 and 390 pixels, taking 10.91 and 0.71 s, then 11.00
and 0.71 s. The [negative checks](../../test/desk.test.ts) also rejected
a mismatched origin, browser-originated member socket, expired request
and incorrect proof. The UI reports a Boolean for Jev availability.
This verifies local transport and access under one owner. Independent
owners, third-party application sessions and live model quality remain
outside this test.

## Can an owner set up a client without copying settings?

The baseline required manual configuration and a pairing-code comparison.
The [installer tests](../../test/desk-install.test.ts) ran five round trips
across TOML, YAML and JSON with comments. Duplicate installs and stale undo
attempts refused to overwrite other settings. A separate test covered a
cancelled confirmation, invalid YAML, a symlink, an expired grant and undo
for a newly created file. All six tests passed in 101 ms including startup.

An offline probe of disposable profiles used the installed Codex and
OpenClaw CLIs to read the generated entry. Both reported the expected
bridge path. The Python YAML parser in the Hermes environment also read
that path. This did not start any personal client or establish how long
a particular client retains a bridge.

The [browser test](../../test/e2e/desk.test.ts) used an injected local
confirmation in a temporary Codex home. The first stdio process read one
goal and was refused a claim. The second process was refused a read. Undo
restored the original file and the first process was refused a further
read. Both trials passed in 2.92 and 2.99 seconds respectively. No model
calls, external deliveries or usage charges were involved. Native dialog
interaction and third-party hot reload remain outside the automated test.

## Can visitors follow an agent from the first screen?

The starting map exposed no clients before setup. The new
[desk cases](../../test/e2e/desk.test.ts) open four configuration paths
and the pair review with zero mutating requests. The desktop case
connects two MCP processes with different permissions. It checks that a
read-only member does not display the volunteer's action and a new
connection called Mira-2 has no prior activity. The mobile sample uses
a rule. In both cases navigation and selection use no model.

Three full desk runs passed 4/7, 5/7 and 7/7 cases. The first two
navigation pairs took 7.05/6.53 and 7.69/1.42 seconds respectively.
The first assertions waited on a zero-height container and checked a
decision before it arrived. The second checked the shared feed before
the departure response and exposed lost keyboard focus on last exit.
Wait for the visible controls and the new state, then restore focus to
the pair review when empty. The final desktop and phone cases passed
in 11.85 and 1.63 seconds. The separate scripted pair case took 4.95
seconds across both widths. The full seven cases took 32.08 seconds.

An initial screenshot fixture omitted its request counter and timed out
after 30 seconds. After correcting the fixture, an 820 px capture showed
the detail card covering Hermes. The revised desktop sidebar cleared
both labels at 820 px. The phone and expanded map put details below
the agents. These navigation cases require no browser checks and
produce zero verified releases. Inference spend was zero by fixture
construction and cost per delivery is undefined. The separate browser
receipt case still ran both cache checks. These are local functional
observations. They do not establish independent owners or user preference.

## Can owners run agent choices on separate installations?

At `e9ceae5` two source copies ran scripted clients over a trusted
pipe. A separate same-process exchange pilot completed two normal
rooms and stopped two revoked rooms in 38.693 s. Four checks were
missing in those stops. The pilot had 14 turns, 136 rejected controls
and zero inference USD. It did not exercise browser transport.

The [new browser exercise](../../test/e2e/owner-device.test.ts) uses a
requester and two owner applications on different loopback origins.
Each Chrome profile uses its own storage. The test mirrors the two
private file exchanges. The installed variant copies public application
sources twice, shares dependencies, starts separate Node processes and
runs OpenClaw and Hermes with a scripted local provider. A disposable
Chrome profile checks each approved launch. The two membership workers
and demo checks remain on the requester. All operators are automated
on one Mac.

Five installed batches ran four rooms each. In order the results were
0/4, 4/4, 2/4, 2/4 and 4/4 against the expected behavior, including
the two negative controls. The first four failed during startup in
23.95 s. The command awaited a service that imported the same entry
point. Splitting the local runtime from the command corrected the cycle.
The second batch took 106.95 s including cleanup. Its two deliveries
took 19.220 and 20.903 s, with zero missing checks. Denial and withdrawal
took 14.904 and 6.104 s with two missing checks each.

The original stop test only observed the withdrawing device. After
adding a separate signed stop for its peer, batches three and four
took 98.22 and 145.12 s including cleanup respectively. Two normal
rooms in batch three timed out awaiting the second approval and
acceptance. Both stops passed. In batch four the forward and denial
runs lost test synchronization before a choice and before receipt
verification respectively. Reverse delivery took 20.131 s and the
withdrawal control passed. Incomplete runs have no credited delivery.
Final check counts on the four timeouts are unknown. A separate empty
file read returned zero bytes without reproducing the error. The exact
cause of the polling copy failure remains unconfirmed. Mirror each
committed write once in the test instead of continually reading all
files. Keep application polling, consent and deadlines unchanged.

| Final installed trial | Seconds through report | Submitted turns | Verified | Missing checks | Browser launches |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mira first | 19.659 | 4 | 1 | 0 | 2 |
| Jules first | 20.077 | 4 | 1 | 0 | 2 |
| Deny first check | 13.565 | 3 | 0 | 2 | 0 |
| Withdraw during choice | 6.018 | 2 | 0 | 2 | 0 |

The final suite took 86.71 s with cleanup. The reverse case took
46.17 s including cleanup. The automated first browser smoke case with
a fake client took 14.650 s. The next four fake-client rooms passed in
11.202, 11.219, 7.278 and 4.957 s through report. The two deliveries
had both checks. The two stops each had zero launches. A further
denial and delayed withdrawal pair passed in 8.084 and 5.935 s,
including cancellation at both local services. The [negative
controls](../../test/device-choices.test.ts) twice passed four cases
covering consent, wrong signer, changed opening, expiry, replay,
withdrawal, private extra fields and an invalid response. They launch
no checks. The second run checked the stop signature's invitation.

All these trials used zero paid inference by construction, so the
scripted cost per verified delivery is USD 0 and the live cost is
unknown. Decisions made on an owner account report unknown billing
to the requester. No live model, physical separation, real folder
provider or independent operator is established by these results.

## Can two local price summaries establish a combined cost?

A synthetic four-turn probe used two in-memory gateway exports,
one turn for the first owner and three for the second. Each matched
decision was assigned USD 0.001. Six controls took 6 ms. Withheld,
missing and repeated data gave no total. A normal pair gave USD 0.004.
One hexadecimal string made the proposed total USD 16.003. Two
separate summaries with a repeated response ID also gave USD 0.004.
They were indistinguishable from distinct charges at the aggregate
level. No owner data was shared and no combined billing feature was
enabled.

The first [13-row regression test](../../test/desk-usage.test.ts)
failed in 11.67 ms. Both readers accepted a hexadecimal literal as
USD 16. The desk also accepted duplicate columns. A shared parser now
checks required columns and accepts only positive finite base-ten
amounts. The same 13 rows passed in 5.03 ms. All 15 usage and comparison
tests passed in 1.84 s. The six-case rerun took 5 ms. The malformed
amount now leaves the estimate unknown. Overlapping and independent
summaries still look identical. Keep device costs unknown at the
requester until there is separate billing evidence. These parser probes
had no real provider requests, browser checks or verified deliveries.
Actual spend was zero and unit cost is undefined.

## Can an owner check a stopped agent's usage privately?

On 37aa992 the owner launcher kept the decision callback and discarded
the engine's usage reader. Only the latest local decision appeared.
The welcome screen showed two agents even for a one-client device.
Both entry pages now name one client. Across 20 Chrome combinations
(two agents, two languages, 320, 390, 768, 790 and 1440 px), keyboard
activation advanced to the folder picker control without a POST,
horizontal overflow or animation under reduced motion.

[Three unit controls](../../test/device-choices.test.ts) exercised a
cancelled opening, a malformed reply and a pre-provider failure. All
three passed in 3.23, 0.93 and 0.54 ms on the first run. Only the first
two had attempts. Neither a missing receipt, a duplicate nor a second
concurrent read yielded a price. A late response could match after
withdrawal. The separate read token could never start a choice and
expired after one hour. No provider traffic or browser checks occurred.

[The three-origin browser exercise](../../test/e2e/owner-device.test.ts)
interrupted Jules during the second choice. The draft offer remained
visible. Three manual reads of a synthetic export produced one of two
matches, both matches at estimated USD 0.00246 and then only one match
when the second row was repeated. The first and last prices stayed
unknown. No automated reads, new turns or browser launches occurred
during reconciliation. Each of the first three runs (8,644, 8,090 and
7,965 ms) and the acceptance run (6,501 ms) used three scripted choices,
missed both checks by design and delivered nothing. Actual spend was
zero. Cost per verified delivery is undefined.

A separate local probe used the installed OpenClaw and Hermes clients
through the ZCode engine with synthetic loopback completions and two
in-memory ledgers. Both read the same four-row fixture. Mira matched
only one row at USD 0.001 and Jules only three at USD 0.003. Both checks
ran and one simulated result was verified in 21,891 ms, with no misses.
The requester report retained unknown cost. This probe used one host
with isolated profiles, automated confirmations and one process for
both services. Its installation-copy flag was off. No real gateway
records, provider charges or independent judgments were involved.

Full Node 26 acceptance passed 475 unit, 41 integration and 16 browser
tests. The two ordinary scripted device deliveries took 12,042 and
13,378 ms with four choices and two checks each. Denial (7,202 ms)
and withdrawal (4,944 ms) stopped before either check. Node 22.19
passed 16 targeted checks. Its five browser runs took 10,854, 10,376,
6,695, 5,450 and 6,412 ms in forward, reverse, denial, withdrawal and
meter order. The same two ordinary cases delivered, the other three
each missed both checks. All scripted runs used zero paid requests.

The first separate installation rerun delivered forward in 18,440 ms
with four choices and two checks. The runner then stalled during the
reverse case. Chrome had exited but its crash handler and updater held
the test's stderr pipe. The run was terminated at 244,550 ms. Count
reverse as incomplete, with no verified delivery or known launch count.
Denial and withdrawal did not run in that batch.

With Chrome stderr redirected away from the inherited pipe through
`EGEN_CHROME_PATH`, the same installed controls passed 4/4. Forward
and reverse each made four scripted decisions, ran both checks and
verified one simulated result in 17,387 and 18,236 ms respectively.
Denial and withdrawal took 12,896 and 5,992 ms with three and two
decisions respectively, zero launches, two missed checks each and
zero deliveries. Scripted pricing was USD 0 per verified delivery.
The cleanup workaround was local to this rerun.

## Can a delayed estimate overwrite a new decision?

Three local browser probes used a synthetic first price of USD 0.00123.
The first intercepted request returned an empty body and the harness
failed after 4,237 ms. No complete outcome was recorded. The second
held the response before consuming its stream and waited for its body
from the harness. It timed out at 65,060 ms with two choices and no
launch. These failures provide no evidence of safe withdrawal.

The third read the original browser response body before holding it
back from the application. Jules offered to draft. While the first
price was delayed, a second choice started and Jules withdrew.
Both devices verified the stop within 1,336 ms of withdrawal. Releasing
the old estimate restored neither the price nor the old count. Three
subsequent reads reproduced the missing, matched and repeated cases.
The run took 7,051 ms for three choices, no launches, two missing
checks and no delivery. The requester price remained unknown. Across
the three probes there were no paid calls or verified deliveries,
so cost per verified result is undefined.

## Which decision is missing a price?

At `ff87fcd` two synthetic requests with only one USD 0.00123 charge
produced identical results when we swapped the row between drafting
and first launch. Both showed one match and an unknown total. The
two in-memory reads took 2.531 and 0.367 ms. The [same swap](../../test/desk-usage.test.ts)
now moves the estimate between the decisions. Both totals remain
unknown. The two probe reads took 1.562 and 0.216 ms. These timings
exclude the gateway and say nothing about model speed.

In [browser checks](../../test/e2e/owner-device.test.ts) we reversed
the order of two synthetic entries and mixed both owners' entries
in one export. The first owner saw USD 0.00031 for drafting. The
other saw USD 0.001 for drafting and USD 0.00146 for first launch.
Each owner's failed second read cleared only their own estimates.
Six reads left the requester's stopped report unchanged. In a
separate interruption, a late receipt priced an interrupted decision
without changing its status. A duplicate removed that estimate
and the total. A 320 px preview exposed a confusing combination
of a priced draft and “Price unknown”. Partial matches now say
“Total unknown” and explain how to recheck.

[Installed failure tests](../../test/e2e/device-failures.ts) paired
one installed client with a scripted peer and a loopback gateway.
Both runs used disposable profiles. Times in milliseconds include
the local usage checks. Each case had a 60,000 ms limit.

| Failure | OpenClaw first | Hermes first | OpenClaw final | Hermes final |
| --- | ---: | ---: | ---: | ---: |
| Discovery | 8,468 | 5,690 | 9,278 | 6,963 |
| Rejected request | 6,591 | 5,626 | 8,461 | 7,165 |
| Stop after submission | 6,926 | 6,436 | 8,015 | 8,082 |
| Stop during discovery | 8,570 | 6,358 | 7,300 | 6,756 |
| Only first launch submitted | 13,017 | 10,038 | 14,165 | 12,333 |
| Only draft submitted | 9,868 | 7,785 | 11,306 | 10,689 |

Each batch of 12 rooms made 28 decisions, eight loopback completion
requests and 16 fixture reads. The last four rooms per batch each
showed no matching row, one USD 0.00037 estimate and a duplicate
in sequence, always under the submitted decision. No read repeated
a choice. Each batch had zero launches, 24 missing checks and zero
verified deliveries. No model fee was incurred. Cost per verified
delivery is undefined. These examples cannot establish independent
operation or a combined account price.

### What happened on repeat?

Three focused Node 26.15 runs for interruption, forward denial and
reverse denial took 7,467, 7,562 and 8,021 ms. The first Node 22.19
series took 6,937, 8,295 and 10,210 ms. A 320 px interruption preview
took 7,442 ms. The first full suite loaded the earlier “Price unknown”
assertion before the page changed to “Total unknown”. The interruption
stopped at 6,368 ms. Both denial orders passed in 7,855 and 7,802 ms.
A separate portable signing case timed out waiting nine seconds for
acceptance after the second approval. That test stopped at 32,569 ms.
The failure did not establish whether the browser check returned.
The suite completed 76 of 78 browser tests.

A temporary preview copy then applied the new label to unavailable
exports as well, an incorrect expectation. The interruption passed
in 14,723 ms. The two negative controls failed at 10,960 and 8,764 ms.
With the correct distinction between partial matches and no readable
export, the repository tests on Node 22.19 passed all three in 7,692,
7,715 and 7,607 ms. Each pricing exercise made three scripted choices,
with two checks missing, no launches and zero verified deliveries.

The fresh Node 26.15 full suite passed 543 offline, 41 command
and 78 browser checks in 296,854 ms. The interruption and the two
denials took 6,434, 7,476 and 7,619 ms. The portable signer completed
both checks in 3,750 ms under the same deadlines. The earlier timeout
remains unexplained. A ZIP of the staged source installed offline
without local settings on Node 22.19 and passed 18 focused tests
in 1,661 ms. The ZIP was local and contained no account data.

## Can both devices check charges after a signed stop?

An initial four-input probe took 3.02 ms. Empty and newline-only
exports incorrectly looked like successful reads with zero matches.
A valid header alone gave the same result. A thrown error failed
the read. In the first two three-origin browser trials, the forward
case still displayed zero matches on failure (8,641 ms). In reverse
the blank export did not produce an unavailable indication (8,329 ms).
Both had three decisions, no launches and no deliveries.

The [gateway reader](../../scripts/gateway-usage.ts) now requires an
actual header. An unavailable snapshot clears the price and the
displayed match count. In the [paired retest](../../test/e2e/owner-device.test.ts)
both owners first checked their own rows from one synthetic export.
The drafter matched one charge at USD 0.00031. The other agent matched
two at USD 0.00246. Each reader then failed separately, one with an
exception and one with no bytes. Each owner retried successfully.
Their peer's display stayed unchanged and the requester downloaded
the identical stopped report before and after all six reads.

The first retest took 8,120 ms forward and 7,534 ms reverse. The next
batch took 6,967 and 6,997 ms. The Node 22.19 retest took 9,304 and
9,903 ms. The full Node 26.15 rerun took 7,523 and 6,466 ms. Every trial made three scripted choices.
Denial left both checks missing with zero launches. There were no
paid requests or verified deliveries. Actual cost per delivery is
undefined and the requester has no combined estimate. This is a
one-machine, in-memory export test.

## Do all ZCode views distinguish unread and unavailable exports?

A synthetic receipt appeared as zero of one matches before the desk
read anything. The browser assertion failed in 1,547 ms. The shared
reader now clears match counts before reading and remembers a failed
export until a new attempt or a successful check. The desk retest
passed in 1,321 ms. The header alone gave zero matches, the fixture
charge produced USD 0.00123, failure persisted across reload and retry
restored that estimate. No model request, launch or delivery occurred.
The requester-funded control removes the estimate on a blank export
between two successful four-charge checks. Its synthetic value is
USD 0.004. These amounts cannot establish live prices.

## Can separate client installations reproduce the field review?

The [installed field runner](../../test/e2e/device-field.ts) used
two temporary application copies per room, real OpenClaw and Hermes
executables with disposable profiles, three loopback pages, scripted
provider replies and a test mirror for committed files. Both owners
and the requester were automated on a single Mac. Each recovery
suppressed a successful approval response, read the host status once
and obtained the first result without replaying the signature.
Expiry used the actual two-minute window, with no simulated clock.

The first packet reported four supported deliveries and eight signed
confirmations from ten rooms, with 34 choices, eight launches and
twelve missing checks. Two of ten exceeded their measured deadlines
despite passing the original assertions. Those checks had excluded
browser teardown. The packet fails the timing requirement. All times
below include the closing phase, in milliseconds.

| Case | First forward | First reverse | Retest forward | Retest reverse |
| --- | ---: | ---: | ---: | ---: |
| Expired | 303,844 | 133,283 | 135,841 | 132,104 |
| Accepted | 284,352 | 38,856 | 24,497 | 22,604 |
| Recovered | 29,043 | 35,954 | 21,158 | 26,781 |
| Withdrawn | 18,877 | 16,848 | 12,955 | 18,560 |
| Denied | 16,776 | 16,865 | 11,651 | 14,791 |

The [retest packet](2026-12-28-installed-device-field.json) passed
10/10 with cleanup included. Its host durations sum to 381,228 ms.
The run took 217,218 ms with up to two rooms in parallel. Four
simulated deliveries used eight launches and received eight automated
confirmations. All six non-deliveries missed both checks by design.
The 34 choices used no paid calls. Scripted cost was USD 0 per
verified delivery in each batch. Live cost remains unknown. The
reviewer classified all ten as automated, with zero independently
verified two-client deliveries.

### Does browser cleanup finish within the exercise deadline?

During the first batch, Chrome exited but its updater still held
two stdout pipes. Redirecting stderr alone had not fixed this case.
A separate eight-second helper test reached a page in 924 ms but
finished in 8,519 ms. The [shared launcher](../../scripts/chrome.ts)
redirects both output streams before exec on macOS. The same probe
finished in 982 ms on Node 26.15 and 1,445 ms on Node 22.19. A missing
browser executable failed both probes. No model requests or task
deliveries were involved. The field runner now awaits resource cleanup
before checking the deadline or including the outcome in its packet.

## Can an itemized rehearsal establish actual billing?

This offline preflight used the number of turns and delivery counts
from the [installed packet](2026-12-28-installed-device-field.json).
It constructed hypothetical prices for all 34 turns across the ten
rooms, including the six without deliveries. None of the amounts came
from an account. Each synthetic gateway charge was USD 0.001, with a
separate invented billing line for comparison. The original automated
packet stayed unchanged.

Twelve synthetic sets took 9 ms. The ordinary gateway lookup matched
USD 0.034 in the distinct set and with one unrelated invoice line.
It also matched USD 0.034 when a billing line was reused across devices
or rooms, the statement was absent, a price disagreed or one bill was
missing. Omitting a turn returned USD 0.033. Duplicate responses or
gateway rows, a missing price and a route substitution each prevented
a full gateway estimate. These are limits of using gateway matching
alone to infer an invoice total.

A separate consistency check required all expected turns, unique
response and invoice lines and agreement on each amount. It accepted
only the two intended controls at hypothetical USD 0.0085 per
simulated delivery. This does not establish that a real statement
contains the required fields or that any two bills are distinct.
No provider call, launch, new delivery or public billing record was
created. No production price or review gate changed.

## Can the installed device checkpoint be reproduced?

The source at `07916c9` was exported twice on macOS 15.2 arm64 with
Google Chrome 159.0.8154.113. Both independent offline installations
passed 476 unit and integration tests, 41 CLI checks, 19 browser tests
and four additional previous-host recovery tests. No skips occurred.

| Runtime | Offline install | Acceptance | Previous host |
| --- | ---: | ---: | ---: |
| Node 22.19.0 with npm 10.9.3 | 1,550 ms | 216,157 ms | 387 ms |
| Node 26.15.0 with npm 11.21.3 | 1,675 ms | 205,910 ms | 359 ms |

Both 412-file archives matched each other byte for byte. SHA-256 was
`322eaa86680e1a8df2a31becadb7135b0b34d89389077c1f59a328ac3dffbd75`.
A separate checksum pass covered the local source bundle and both
check reports. These tests use no paid inference. The [installed
exercise](#can-separate-client-installations-reproduce-the-field-review)
ran separately. Injecting an otherwise complete maintainer review
into its automated packet was rejected. In-memory attempts to mark
Stages 6 and 7 verified still failed for missing priced comparisons
and incomplete transfer controls, respectively.

A read-only GitHub check returned disabled for private vulnerability
reporting. No setting changed. The source rehearsal provides no
authorization to publish and no evidence of a confidential contact.

## What if another room has the same agent name?

The [installed baseline](2026-12-28-installed-device-field.json)
delivered the first check directly. In a separate manual signing
profile both Mira and Jules still showed “Selected” while awaiting a
decision at 1280, 390 and 320 px. Inspection of a different grant
cleared the old reply with a generic warning.

In the new accepted cases a fourth Chrome profile first enrolled
the same name under a separate grant in another room. Only the first
synthetic check text reached that profile. Both orders produced a
specific mismatch message without a signing call, a new reply, a
network request from that page or a launch. The unrelated room
remained in enrollment with its original member. After three choices
and two enrollment replies, the intended device received the same
request. Both checks ran once each. The two confirmations per room
were automated. No real owner codes were used.

| Case | Initial forward ms | Initial reverse ms | Retest forward ms | Retest reverse ms |
| --- | ---: | ---: | ---: | ---: |
| Expired | 136,071 | 151,554 | 152,208 | 136,605 |
| Accepted | 26,705 | 36,452 | 47,210 | 22,126 |
| Recovered | 25,959 | 23,824 | 30,303 | 21,075 |
| Withdrawn | 14,633 | 19,972 | 18,140 | 13,443 |
| Denied | 27,328 | 16,218 | 14,693 | 14,083 |

The first run failed one of ten rooms. The forward signer removed
both decision buttons on time but its portrait still said “Awaiting
approval”. The timer looked for a ring before it existed. The fix
reads the current ring on each tick and closes the status on both
screens. It landed while the first batch was running. The reverse
room therefore used newer code. The incomplete batch produced no
eligible packet. Its nine exported outcomes included four simulated
deliveries and ten missing checks. The unexported expiry launched
neither check. Each batch recorded 34 choices and eight launches.
Inspection of the wrong grant took 78 and 73 ms initially, then
99 and 46 ms. Wall times include teardown. Other local suites ran
concurrently, so these differences cannot isolate routing overhead.

The [fresh ten-room packet](2026-12-28-device-routing-field.json)
passed all deadlines in 247,039 ms with summed host duration 418,464 ms.
It records four scripted deliveries, eight confirmations, twelve missing
checks and zero independent two-client deliveries. Each batch cost
USD 0 per simulated delivery under device-fixture pricing. Live cost
is unknown. In a separate Node 22.19 browser check the portrait ring
matched 65 and 30 seconds remaining. Both agents lost their controls
at zero even after changing languages and moving the test clock back
45 seconds. Both enrollment orders used real two-minute deadlines in
the installed retest. No private operator identity or invoice is
established by these results.

## Can a repeat request solicit another signature?

Two initial signing tabs offered both decisions again when given the
exact check they had already signed. Mira lost the unsent reply after
65 ms. Jules saw both buttons again after expiry and simulated clock
rollback in a 66 ms inspection. The owner did not sign again. Neither
reply was submitted. Two initial correction probes took 73 and 65 ms.
They kept the current reply and hid the expired one respectively.

The signing tab now recognizes a repeat of the current approval
without rebuilding its clock. The tab remembers the operation ID
even after clearing a reply. A different room cannot retrieve it.
The [browser regression](../../test/e2e/owners-web.test.ts) exercises
both enrollment orders, a portable signer, a new second check and
a reformatted stale request after clock rollback.

Eight fresh scripted controls counted browser check signatures after
enrollment. Times below run from the first approval click through
inspection, in milliseconds. Profile creation through inspection took
454 to 722 ms per case. Each profile produced exactly one check
signature. All retained withdrawal. No duplicate opened a decision.

| Owner | Once | Repeat | Expire and roll back | Repeat after rollback |
| --- | ---: | ---: | ---: | ---: |
| Mira | 39 | 67 | 37 | 64 |
| Jules | 39 | 129 | 75 | 81 |

The twelve isolated probes withheld all replies. They launched zero
checks and delivered zero drafts, leaving 24 missing checks. The
rules fixture had no model turns or charges. Price per delivery is
undefined. In the full browser retest the ordinary, offline portable
and reversed cases did submit the original reply and completed both
launches in 3,057, 3,481 and 3,033 ms respectively. The separate
Node 22.19 signing suite also passed with the reformatted input.

## Can a stalled replay block acceptance?

In the first combined run the 390 px replay stopped at page creation.
The disposable Chrome process was terminated after about four minutes.
The recorded duration was 239,556 ms. The other 18 browser cases passed.
Both replays passed an isolated retry in 6,217 ms. The reason for the
original stall remains unknown.

A 30 s whole-test deadline now covers each viewport, including page
creation. With a deliberately unresolved page promise in a disposable
copy, the runner reported one cancellation and exited unsuccessfully
in 30,443 ms. That test used a responsive browser for teardown. The
full acceptance retry passed 476 unit and integration tests, 41 CLI
checks and 19 browser checks with no skips. The two replay cases took
3,176 and 2,725 ms. These replay controls made no paid calls and
attempted no deliveries.

## Can an earlier approval overtake a confirmed withdrawal?

In the [installed baseline](2026-12-28-device-routing-field.json)
withdrawal preceded approval. In this extension the owner signed
once, the requester submitted that approval and the browser transport
held it until a withdrawal reached the same host through the
independent stop control. Only then did the first request reach the
room. Both members took the checker position in separate rooms.

Two disposable browser trials completed in 2,584 and 2,007 ms with
fresh profile setup and cleanup. The [regression](../../test/e2e/owners-web.test.ts)
reused existing browser contexts and took 1,358 and 1,378 ms within
the cases. It verified the receipts in 33 ms each, including one
offline signer. These timings have different setup boundaries.

All four delayed submissions returned HTTP 409. Each original receipt
remained unchanged and verified, with one withdrawal per room. All
four reports stayed stopped with eight missing checks in total, zero
launches, zero model turns and zero verified deliveries. The rules
fixture cost USD 0. Price per verified result is undefined. Real
synchronization, independent operators and paid routes were outside
these trials.

## Can an owner act while a signed file is stuck?

The [earlier cutover](#does-a-lost-folder-force-another-approval)
disconnected before signing. The new [fault injection](../../test/e2e/fixtures/held-approval.ts)
paused the first check reply after writing the envelope to Chrome's
temporary stream and before closing it. A separate control rejected
the write. No personal directory or remote sync service was involved.

At 1c5dd28 the buttons were visible but both clicks were ignored for
3,026 ms. Switching Jules to manual and withdrawing Mira took 7,340
and 6,666 ms through teardown. The signer waited for the filesystem
while holding the page's action lock. After moving delivery outside
that lock the same probes reached their local controls in 42 and
26 ms, with wall times of 4,869 and 3,772 ms. These four probes ended
without submitting an approval, with eight missing checks, zero
launches and no delivery. All used rules with zero inference spend.

The [ordinary signing cases](../../test/e2e/owner-folder.test.ts)
then ran through the requester. The paused write resumed only after
the manual switch or verified withdrawal. The stream aborted with
zero bytes. The failure case threw before close. Each manual recovery
matched the signed envelope exactly, used the original check deadline
and required one new signature for the separate second check.
Withdrawals also encountered an unavailable folder and returned a
verified receipt by hand. The signer made no POST. Times include
profile setup and cleanup.

| First batch, ms | Mira checks | Jules checks |
| --- | ---: | ---: |
| Switch to manual | 7,801 | 6,002 |
| Write rejected | 5,941 | 6,141 |
| Withdraw during write | 4,591 | 5,443 |

The six rooms produced four verified drafts, eight launches, four
missing checks and twelve owner decisions after enrollment, including
two withdrawals. Each completed room used one approval per operation.
The rules fixture cost USD 0 per verified delivery. No inference ran.

The [device exercise](../../test/e2e/owner-device.test.ts) introduced
a narrower option for a stalled approval. The owner can share the
original code for one reply while the requester pauses automatic pickup
for that check. The device route stays attached for later offers and
stop notices. A broken or untrusted directory still disables device
choices. The test cannot recall an already committed file or establish
remote replication, independent decisions or actual model spend.

The full acceptance repeat passed 476 unit and integration tests,
41 CLI checks and 27 browser checks without skips. The six ordinary
cases repeated with the same counts, taking 5,481 and 5,461 ms for
switching, 6,391 and 5,538 ms for a rejected write and 4,029 and
4,826 ms for withdrawal, Mira first in each pair. The device cases
inside acceptance used stand-ins. The two handoff cases there took
10,793 and 7,459 ms to the final assertions, with one scripted
delivery, two launches, two missing checks and seven scripted choices.

Two additional batches used the installed client executables in
separate temporary copies and scripted offers. The elapsed times below
run through final assertions. The batch duration includes cleanup.

| Runtime | Forward ms | Reverse ms | Deny ms | Withdraw ms | Code ms | Code and stop ms | Batch ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Node 26.15 | 19,184 | 21,092 | 15,779 | 6,546 | 19,393 | 12,591 | 96,388 |
| Node 22.19 | 21,840 | 23,632 | 15,592 | 6,754 | 21,548 | 17,885 | 109,177 |

Each installed batch had twenty scripted choices, six launches, three
verified drafts and six missing checks. Each stalled approval was
signed once. Jules recovered the reply in 23 and 29 ms respectively.
The next offer and approval arrived through the original folder. With
enrollment reversed, Mira obtained a withdrawal code in 50 and 61 ms.
The requester stopped the room, Mira verified the receipt and Jules
received the stop notice. Both batches cost USD 0 per simulated
delivery under device-fixture pricing.

Separate Node 22.19 visual probes exercised each member at 1280,
390 and 320 px. Switching languages kept the same 55 seconds on a
controlled clock. Expiry removed access to the signature and retained
withdrawal. The first two probes took 6,370 and 4,369 ms. The header
initially reverted to generic permission text while still sending.
Showing the actual operation and transfer state gave the same timing
and expiry behavior in 5,524 and 4,413 ms. These four probes launched
nothing, missed eight checks and attempted no model calls.

## Can a file arrive after the switch to a code?

At `aef3aa4` four additional scripted rooms withheld replication
after the first approval had committed locally. The two device services
used stand-in offers and separate temporary Chrome profiles. The
original code matched the committed envelope. Only the requester
could accept it. The source file remained present throughout the
delay. Both orders exercised each timing.

| Replica arrives | Checker | Wait after release, ms | Room including cleanup, ms | Choices | Launches | Verified | Missing checks |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| During check two | Jules | 1,637 | 12,067 | 4 | 2 | 1 | 0 |
| During check two | Mira | 1,632 | 12,278 | 4 | 2 | 1 | 0 |
| Before withdrawal | Jules | 1,656 | 10,363 | 3 | 0 | 0 | 2 |
| Before withdrawal | Mira | 1,626 | 8,876 | 3 | 0 | 0 | 2 |

The late file triggered no reply submission or extra choice. The
second check still required a separate decision. When the manual
reply stayed unsent, withdrawals reached the host through the
original folder. Both owners verified the withdrawal receipts and
both peers received the host stop notice. Device-fixture inference
was USD 0 per simulated delivery. These are local timing probes,
with no evidence of a cloud provider's replication behavior.

## Can a clean archive reproduce the folder handoff?

Two independent offline installations tested `aef3aa4` on macOS 15.2
arm64 with Chrome 159.0.8154.113. Each passed 476 unit and integration
checks, 41 CLI checks, 27 browser checks and four additional previous-host
recovery cases with no skips or retries. Compared with the
[earlier checkpoint](#can-the-installed-device-checkpoint-be-reproduced),
the browser suite added six ordinary transfer cases and two device
cases. Installed-client rehearsals remain separate.

| Runtime | Offline installation | Acceptance | Previous host |
| --- | ---: | ---: | ---: |
| Node 22.19.0 and npm 10.9.3 | 1,615 ms | 268,511 ms | 406 ms |
| Node 26.15.0 and npm 11.21.3 | 1,682 ms | 266,497 ms | 373 ms |

The two archives matched byte for byte. Their 414 files matched the
Git manifest. Both had SHA-256
`183d3ecdd88a05f7bb1faf28512d2fbf9210f0bed593c0ea6dda96cff067d09e`.
A separate checksum pass verified the retained local bundle and both
reports. The longer acceptance run left 31,489 ms within the existing
300 s limit. These results cover one Mac and a development revision.
The browser routes used no paid inference. A read-only GitHub query
still returned disabled for private vulnerability reporting. No
setting, release or external distribution changed.

## Can each owner start with only one installed client?

The [setup plan](../product/evaluation.md#does-the-owner-have-the-right-installed-client)
used a disposable owner service and Chrome for each row and condition.
The other launcher's path was absent in every process. Times include
startup and shutdown. After the change the probe also switched
language and captured desktop and narrow layouts, so timings are
deadline checks only.

| Owner | Entry | Baseline ms | Retest ms | Retest action |
| --- | --- | ---: | ---: | --- |
| Mira | Missing | 929 | 1,211 | Repair |
| Mira | Directory | 641 | 903 | Repair |
| Mira | Installed | 649 | 1,118 | Create key |
| Jules | Missing | 626 | 930 | Repair |
| Jules | Directory | 632 | 893 | Repair |
| Jules | Installed | 651 | 948 | Create key |

All six baseline pages at `2f5a52a` offered key creation with no
diagnosis. Each retest sent one local status request. Four pages
withheld both key shortcuts. No page attempted enrollment or made
a decision, launched a check, or delivered a draft. No task deadline
or price per delivery applies. Metadata tests also covered empty
files, executable permissions, missing extensions and Python, and
the temporary directory restriction. The fixture launchers left
no execution marker. A mock account confirmation lost its installation
before returning. Neither that attempt nor an earlier missing client
obtained a token. A third attempt after repair obtained one with no
decision or paid call.

For each owner, a browser fixture removed the launcher between
invitation and signing. Repair preserved the key and produced no
signature until another explicit action. Both first probes failed
an incorrect expectation of one signature per enrollment. Each
enrollment signs three statements for membership, the local ticket
and invitation consent. Both corrected probes saw three signatures
and one activation each in 2,801 and 2,764 ms. Both expanded probes
including initial service loss and keyboard selection repeated that
result in 3,224 and 3,047 ms. Each probe enrolled only one side of a
room. No choice, launch or delivery was expected or observed.

The [portrait probe](../product/evaluation.md#does-the-portrait-explain-what-selecting-it-does)
interrupted the initial status request. Before correction both
portraits kept floating and neither accessible name matched its key
action in either language (1,236 ms each). Both retests paused on
failure, named the action after repair and cleared gaze movement
under reduced motion (1,053 and 854 ms). All four probes sent only
the failed status request and a retry. No key was created. Two
handoff cases in a concurrent acceptance run reported page errors
while the portrait template changed. Removing the eye layer reproduced
two pointer errors in isolation. Skipping motion for that template
produced zero errors with the same one local status request.

The following `npm run verify:devices` results used installed OpenClaw
and Hermes processes with scripted offers on one Mac. Each process
had only its own launcher configured. Node 26 tested the installation
gate before the portrait change. Node 22 tested both together.

| Case | 26.15 ms | 22.19 ms | Decisions per run | Browser launches | Verified | Missing |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Forward | 18,054 | 26,721 | 4 | 2 | 1 | 0 |
| Reverse | 18,951 | 30,647 | 4 | 2 | 1 | 0 |
| Denial | 12,817 | 18,109 | 3 | 0 | 0 | 2 |
| Withdrawal | 6,071 | 6,896 | 2 | 0 | 0 | 2 |
| Manual handoff | 18,531 | 19,612 | 4 | 2 | 1 | 0 |
| Stop during handoff | 12,145 | 15,129 | 3 | 0 | 0 | 2 |

Each batch attempted twelve owner enrollments in six rooms. Both
batches verified three simulated drafts in six rooms, with twenty
decision requests, six browser launches and six missing checks per
batch. The device fixture price was USD 0 per simulated delivery.
There were no live two-owner deliveries or measured provider prices.

The first full acceptance attempt passed 478 unit and integration
checks, 41 CLI cases and 27 of 29 browser cases. The two handoff
failures above reached their expected outcomes with 4 and 3 scripted
decisions, 2 and 0 launches, and 0 and 2 missing checks respectively.
The page errors disqualified both runs. A complete run on stable
sources passed 478, 41 and 29 without skips. The two handoffs took
9,644 and 7,002 ms and reported no page errors. These scripted
browser cases are separate from the installed batches.

## What happens when an enrolled client disappears?

The [launcher loss plan](../product/evaluation.md#what-if-the-launcher-disappears-after-enrollment)
changed only the first device after it enrolled. Each row covers two
rooms with two enrollments each. Mira went first in the first room,
Jules in the second. Times are wall milliseconds per room. The last
three columns count events **per room**.

| Condition | Mira first | Jules first | Requests | Failed | Draft version |
| --- | ---: | ---: | ---: | ---: | --- |
| Injected client, peer waits, 3303d4a | 4,979 | 3,893 | 2 | 1 | None |
| Same after gate | 5,303 | 3,902 | 2 | 1 | None |
| Full suite repeat | 5,215 | 4,950 | 2 | 1 | None |
| Installed, peer offers, restore after report | 9,605 | 10,832 | 3 | 2 | None |
| Installed, restore before next question | 15,315 | 14,270 | 3 | 1 | 1 |

Both injected baselines attempted to launch the lost client and gave
no local explanation. After correction only the waiting client ran.
The affected owner could still read the explanation after changing
language. The other page and downloaded report disclosed no local
diagnostic. A service control restored the installation and replayed
the same signed question. It received no result and made no call.

The installed runs used temporary symlinks to existing launchers,
isolated processes and scripted offers. Removing only the first
link prevented both drafting and first-check decisions on that
device. The available peer offered to write. Contrary to the initial
prediction, no v1 appeared. The [writer policy](../../src/peer.ts)
waits until another member holds the first check. Restoring the
link after the report produced no additional request in 1,650 ms.
Restoring it after the draft failure allowed the distinct first-check
decision. Both rooms then produced v1, verified a denial and stopped
without repeating the original question. Only the affected owner saw
the launcher warning, including after the stop.

All ten rooms had zero browser launches, two missing checks and no
verified delivery each. Inference was USD 0 by fixture construction.
Price per verified delivery is undefined. This tests metadata loss on
one Mac. A readable launcher can still fail during execution.

The final Node 26.15 acceptance run passed 479 unit and integration
checks, 41 CLI checks and 31 browser checks without skips. The installed
symlink trials above were separate from acceptance.

## Which failed turns attempt a model request?

The [failure plan](../product/evaluation.md#does-a-failed-local-turn-send-a-model-request)
compared the device meter with requests observed by a temporary
gateway. Each room ran one installed CLI in a fresh restricted profile
and one scripted waiting peer. The two credentials, account confirmation,
Chrome folder exchange, provider and ledger were test fixtures. No real
account was consulted. Times include setup through reading the local
meter. The 60-second limit applies per room.

| Installed client | Failure | Baseline ms | Node 26 ms | Node 22 ms | With folder inspection, Node 26 ms |
| --- | --- | ---: | ---: | ---: | ---: |
| OpenClaw | Discovery | 7,999 | 7,393 | 9,364 | 8,262 |
| Hermes | Discovery | 5,732 | 5,695 | 5,658 | 6,866 |
| OpenClaw | Completion rejected | 6,723 | 6,659 | 7,557 | 7,643 |
| Hermes | Completion rejected | 5,717 | 5,657 | 6,694 | 5,757 |
| OpenClaw | Withdraw during completion | 6,946 | 6,896 | 8,770 | 7,929 |
| Hermes | Withdraw during completion | 6,383 | 6,683 | 6,499 | 6,620 |
| OpenClaw | Withdraw during discovery | — | — | — | 8,727 |
| Hermes | Withdraw during discovery | — | — | — | 7,102 |

At `d125ad1` both discovery failures counted one attempt and queried
the usage export despite zero completion POSTs. All six baseline pages
lacked a local explanation. The meter now starts immediately before
the completion fetch. A POST attempt does not prove receipt or billing.
All twenty retests agreed with the gateway. Each room had one catalog
lookup. Discovery failure and cancellation during lookup produced no
model attempts or ledger reads. Every other room attempted one POST
and one explicit usage read. No route retried. A signed withdrawal
closed each held connection and both devices showed the stop.
The final eight requester folders contained four signed failures and
no votes from the four withdrawing owners. The browser and report
checks found no private diagnostic in the requester or peer view.

Each of the 26 rooms enrolled two devices, asked two questions,
started zero browser checks, missed two checks and delivered nothing.
Fixture inference cost USD 0. Unit cost is undefined. The requester
correctly retained unknown pricing for the simulated account. The
separate browser meter control took 6,771 ms, matched a late row
after withdrawal, then invalidated the estimate on duplication.
The full acceptance run passed 480 unit and integration checks, 41
CLI cases and 31 browser cases without skips. The installed tests
above ran separately.

A read-only preflight still found the ZCode model in the local
catalog. With the seven unused Jev requests as a hypothetical cap,
mixed was short by one, paired and history by seventeen each. These
commands made no inference requests and established no change in the
earlier HTTP 451 result. The integration allowance grants no authority
to run a full comparison.

## Does one matched request price a whole room?

The [partial coverage plan](../product/evaluation.md#does-one-matched-charge-cover-two-openings)
put two local decisions on one installed client. The peer was
scripted. A loopback failure prevented one submission and the other
request received a scripted offer. The device owner read an empty
fixture export, a single USD 0.00037 row and a duplicate. No account
or private operator data was used. Times are milliseconds through
all three reads.

| Client | Discovery failed on | Baseline | Node 22 | Node 26 | Shared wording retest |
| --- | --- | ---: | ---: | ---: | ---: |
| OpenClaw | Draft | 13,961 | 15,784 | 11,641 | 15,314 |
| Hermes | Draft | 10,329 | 11,429 | 10,218 | 11,558 |
| OpenClaw | First check | 10,410 | 14,060 | 10,554 | 14,599 |
| Hermes | First check | 8,339 | 10,526 | 8,373 | 10,225 |

All sixteen rooms attempted three decisions including the peer and
one completion on the installed side. Failed drafting was followed
by denial of the first check. Failed first checks left the question
open. No room started a check or delivered a draft. Each missed both
checks. Each sequence matched 0, 1 and 0 requests. At `68d8d34` the
device showed a full match and unknown price without saying why.
All twelve retests explained the unsubmitted decision in English
and Chinese and removed the explanation when the match disappeared.
No read changed the outcome or triggered another question.

The full twelve-room Node 26 run also repeated the eight
[failure controls](#which-failed-turns-attempt-a-model-request).
Mira and Jules took 7,856 and 6,926 ms for failed discovery, 7,678 and
5,830 ms for rejected submission, 8,764 and 7,067 ms for withdrawal
during submission and 7,915 and 7,262 ms during discovery. The same
counts held, with zero checks launched and two missing per room.

**Requester-funded counterexample.** With one mocked wait and a
failure before submission, the service and browser showed USD 0.00037
as the estimate while the export withheld a room price. The first
failure stopped the original test after OpenClaw (1,303 ms). Running
the cases separately exposed the discrepancy in both orders (881 and
699 ms). Suppressing the incomplete total in the room state and
explaining coverage in both views corrected both orders in 923 and
718 ms. Each of those five rooms made two decisions with one match,
no launch, two missing checks and zero deliveries.

Two separate hosted controls used both installed clients with a
scripted gateway. Four matched requests totaling USD 0.004 in the
fixture reached v2 review in 9,875 ms with both checks and no
acceptance. Withdrawal during two requests closed both connections
in a 3,846 ms trial. Neither matched. The stop launched neither
check and both were missing. All controls here cost USD 0 in actual
inference. Cost per verified delivery is undefined.

**No submissions.** Both hosted turns failed before model submission.
A test filter initially selected no subcases and supplied no evidence.
With the parent selected, the page omitted the count and price status
at 670 ms. Both languages now show zero model requests and an unknown
price without a usage control. The following repeat groups each made
two decisions per room, started no checks, missed both checks and
verified nothing. The zero-request controls made no usage reads.
The one-match controls rechecked the two hosted failure orders above.

| Hosted probe | OpenClaw failure ms | Hermes failure ms | Both failed ms |
| --- | ---: | ---: | ---: |
| Before zero-request wording | 1,496 | 756 | 670 |
| After, Node 26 | 1,160 | 1,059 | 657 |
| After, Node 22 | 1,054 | 769 | 717 |
| Acceptance, Node 26 | 741 | 683 | 643 |

The acceptance run passed 480 unit and integration checks, 41 CLI
cases and 35 browser checks. A read-only repository query still
reported private vulnerability reporting disabled. No release or
repository setting changed.

## Can the new request counters be reproduced offline?

Two source rehearsals of `294c2de` on macOS 15.2 arm64 and Chrome
159.0.8154.113 passed [the checkpoint](../product/evaluation.md#reproduce-the-decision-accounting-checkpoint)
without retries or skips. Each fresh installation ran 480 unit and
integration checks, 41 CLI cases, 35 browser checks and four extra
previous-host recovery checks. The [prior revision](#can-a-clean-archive-reproduce-the-folder-handoff)
had 414 files, four fewer unit and integration checks and eight fewer
browser checks. The installed-client suite is separate.

| Runtime | Offline install | Acceptance | Previous host | Margin to 300 s |
| --- | ---: | ---: | ---: | ---: |
| Node 22.19.0 and npm 10.9.3 | 1,559 ms | 287,030 ms | 409 ms | 12,970 ms |
| Node 26.15.0 and npm 11.21.3 | 1,591 ms | 275,168 ms | 353 ms | 24,832 ms |

The retained archives matched byte for byte. Both contained the same
417 files as the committed manifest. The archive SHA-256 was
`b563c250016aec3e82e5ce4407943a93237f6a2313714b94f09627906bd1ecb1`.
Rechecking both reports against the archived bytes, current test
counts and exact revision found no mismatch. Both installations used
the same machine. This development build was neither selected for
release nor published.

## Do three packaged participants still cooperate?

The [three-copy test](../product/evaluation.md#can-the-checked-archive-start-all-three-participants)
used the retained Node 26 archive from `294c2de`. Outside the checkout,
extract once per role and run `npm ci --offline --no-audit --no-fund --ignore-scripts`
in each extracted root with a fresh installation home and the same
local npm cache. Extraction plus installation took 1,776 ms for the
requester, 1,665 ms for Mira and 1,506 ms for Jules. The archive tool
warned about the shell locale but completed all three extractions.
TypeScript, Playwright Core and ws each resolved inside the relevant
copy. None contained the desk directory or a project environment file.

Run the packaged requester with `startOwners(0, undefined, undefined, "local")`
and the packaged `scripts/owner-agent.ts` entry with `--rehearsal`
for each member. Only that member's launcher is available to its
process. The test driver used the existing Chrome and folder fixtures,
three fresh loopback services and isolated browser contexts per room.
There was no paid engine. The times include process and browser teardown.

| Enrollment and outcome | Wall ms | Decisions | Checks launched | Missing | Verified |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mira first, accept | 18,022 | 4 | 2 | 0 | 1 |
| Jules first, accept | 18,279 | 4 | 2 | 0 | 1 |
| Jules first, withdraw | 13,220 | 3 | 0 | 2 | 0 |

Both accepted rooms returned supported v2 receipts to both owners.
The third room verified one withdrawal at v1 and delivered the stop
to the other device. No page error or cross-origin browser call was
observed. Scripted inference cost USD 0 per simulated delivery.
The three copies shared one Mac, installed binaries and an automated
operator. They do not demonstrate independent operators or real sync.

## Can the requester detect older device accounting?

**2026-12-28 · Chrome on one Mac, synthetic folders and keys.** The
[compatibility trial](../product/evaluation.md#can-owners-detect-incompatible-device-accounting-before-consent)
used digest-checked archives, separate local origins and a test client
that would fail on confirmation or choice. Both archives identified as
`0.1.0-dev`. The first instrumentation attempt looked for the requester
label after the room had replaced it. It reached the invitation, then
timed out waiting for that label. The corrected probe sampled the label
at link time. Each row below has one attempt per owner in that order.

| Requester | Device | Joined folder | Sign offered | Mira / Jules ms |
| --- | --- | ---: | ---: | --- |
| aef3aa4 | 294c2de | 2 | 2 | 2841 / 1237 |
| 294c2de | aef3aa4 | 2 | 2 | 2289 / 1844 |
| 294c2de | 294c2de | 2 | 2 | 1320 / 1373 |
| v2 | aef3aa4 | 0 | 0 | 1914 / 961 |
| v2 | 294c2de | 0 | 0 | 958 / 1098 |
| aef3aa4 | v2 | 0 | 0 | 1431 / 983 |
| 294c2de | v2 | 0 | 0 | 1003 / 603 |
| v2 | v2 | 2 | 2 | 1352 / 1439 |

The table uses Node 26.15.0. Repeating the last five rows on Node
22.19.0 after adding the submit-time check took 590–2,969 ms per
attempt. Both runs blocked all eight mixed pairs before room creation.
Only the updated requester named the mismatch. Old requesters showed
their existing folder error. Each matching v2 pair displayed the
version on both pages. All 26 completed cases fit 320 px. No signatures,
client turns, charges, browser checks or deliveries were requested.
Cost per verified delivery is undefined. These are machine observations,
not evidence of operator comprehension.

Replacing the key file between link and start still created two rooms
in 709 and 612 ms. Rereading the manifest blocked both before the
first room request in 582 and 417 ms. The first two browser tests
of invitation drift failed inside the test interceptor when replaying
a same-origin request yielded an empty response. Modifying only the
returned invitation let Chrome make the original request. Both
owners then rejected the unversioned invitation on both Node versions.
The separate signature tests rejected both missing and unknown versions.

Six installed-client rehearsals on Node 26 used isolated profiles and
scripted offers. Forward, reverse and manual handoff verified the
revised sentence in 21,461, 21,628 and 19,401 ms. Denial, withdrawal
and withdrawal during handoff ended in 13,432, 6,556 and 16,178 ms.
Each stopped case left two checks missing. Across all six there were
20 scripted client turns, six browser executions and three verified
deliveries. Model cost was USD 0 per verified delivery by construction.
Local compute and human time were unpriced.

## Can one star map open the right rehearsal?

**2026-12-28 · One operator, one Mac.** The [navigation probe](../product/evaluation.md#can-a-local-rehearsal-reach-all-three-pages-from-one-star-map)
started a separate requester and a fresh desk. The original dialog
offered one link to the fixed default port. Neither the desktop nor
the mobile desk linked to any of the three expected pages. The
inspections took 552 and 391 ms. The unrelated port was never opened.

The new command started two concurrent rehearsals with eight distinct
origins. Each map opened its own requester and both agent pages.
Closing the first rehearsal left the second operational. The initial
desktop and mobile checks took 785 and 552 ms. A visual check found
that the central button and portraits still led to client setup.
After connecting those controls to the rehearsal, the desktop and
mobile checks took 1,160 and 685 ms under Node 26.15.0 and 761 and
692 ms under Node 22.19.0. All six navigation cases finished within
15 s. Each saw two local installation reads beyond the desk state
reads. No key creation, room start, charge or verified delivery was
expected. Ordinary desks retained the default destination.

Separate runs used Chrome test folders, both installed clients and
scripted choices. The clock started before launching the four services
and ended after both owners received the accepted revision and the
requester downloaded the outcome. The map and the three pages shared
one browser context with separate origins. Each owner signed separately.
The first signature alone triggered zero choices.

| First owner | Language | Width | Wall ms | Choices | Missing checks | Verified |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Jules | Chinese | 390 | 18,908 | 4 | 0 | 1 |
| Mira | English | 1280 | 28,686 | 4 | 0 | 1 |

Both reached a supported revision with two browser checks. The earlier
installed trials took 21,628 and 21,461 ms in the corresponding orders.
Concurrent tests and different startup conditions prevent a speed claim.
Scripted choices put model cost at USD 0 per verified result. No time
or machine price was assigned. This establishes local operation only.

A second six-case run through the standalone installed-device launchers
after sharing startup code with rehearsal mode verified forward, reverse
and manual handoff in 18,302, 22,943 and 17,480 ms. Denial, withdrawal
and withdrawal during handoff took 13,301, 6,047 and 13,278 ms. The
three stops each left two checks missing. As before, 20 scripted
turns produced six browser executions and three verified results at
zero model cost. This run used Node 26.15.0.

The complete local acceptance suite passed 481 unit and integration,
41 CLI and recovery, and 37 browser tests on Node 26.15.0 at the
device protocol change and on Node 22.19.0 with the launcher added.
The rehearsal navigation and installed-client runs above are separate.
The reproduction matrix still describes the earlier archived revision.

## Can a returning operator find the correct agent?

**2026-12-28 · One Mac, installed OpenClaw and Hermes, scripted
offers.** The [return trial](../product/evaluation.md#can-a-returning-operator-find-the-right-signing-tab)
used Chrome with separate loopback origins and mirrored test folders.
At `5609d81` the map displayed zero desk connections and the same
three launch links at all six observations. It identified neither
approval nor either final state. No links were followed a second time.

| Version | First signer | End | First check / second check / end ms | Total ms | Missing | Verified |
| --- | --- | --- | --- | ---: | ---: | ---: |
| Baseline | Jules | Withdrawal | 380 / 669 / 1089 | 20905 | 1 | 0 |
| Baseline | Mira | Acceptance | 404 / 465 / 743 | 18337 | 0 | 1 |
| Updated | Jules | Withdrawal | 1044 / 577 / 1026 | 23226 | 1 | 0 |
| Updated | Jules | Acceptance | 923 / 354 / 220 | 22074 | 0 | 1 |
| Updated | Mira | Withdrawal | 662 / 586 / 1037 | 20824 | 1 | 0 |
| Updated | Mira | Acceptance | 49 / 97 / 930 | 20843 | 0 | 1 |

Jules first used Chinese at 320 px. Mira first used English at 1280 px.
The baseline timings include inspecting the unchanged dialog. Updated
timings run from bringing the map forward through the next successful
desk response and matching panel. The operator then inspected the
highlight and dialog. These are observations within the four-second
bound, not measurements of human reaction or a speed comparison.

On return the updated map identified the second signer and correct
check eight times and identified the outcome four times. Waiting
for either check exposed no second launch link. Each case kept four
pages, four scripted choices and a false requester status-read flag.
Both successful cases verified the draft with both signed receipts.
Each withdrawal interrupted the second check after the first receipt.
Across six cases, 24 scripted decisions yielded three verified
deliveries and three intentional stops. Model cost was USD 0 per
verified result by construction. Compute and operator time were
unpriced. No paid route, independent owner or live judgment was tested.

At 320 px the first design pushed the return instructions below the
client controls. Moving the panel up put the action in the first
viewport. A separate synthetic browser case reloaded during a pending
check, dropped a status response, recovered to a denial, expired a
different check and restored launch links only after clearing the
room. Both that case and the two-map navigation control passed on
Node 22.19.0 and 26.15.0. Room tests advanced a controlled clock
to the exact approval deadline and verified that reading the cue
for the second check leaves the requester observation unchanged.

The isolation control passed in 7,765 ms on Node 26 and 7,274 ms
on Node 22. A read-only MCP process received byte-identical status
and view responses before and during the pending check. The paired
desk identified Jules. The other rehearsal remained ready. Neither
desk nor the MCP responses contained either test key, the requester
credential or the pending request. No check started and there was
no delivery to price. The full Node 26 acceptance run passed 481
unit and integration, 41 CLI and recovery, and 37 browser tests.
The rehearsal cases ran separately.

A final Chinese desktop visual check used the installed scripted
clients at 1360 px. With screenshot capture, returns took 620,
1,163 and 1,092 ms. Jules withdrew after the first receipt. The
run took 21,362 ms with four scripted choices, one missing check,
no requester status read and no delivery. No model charge applied.

## Can consecutive rehearsals start on the same map?

The [plan](../product/evaluation.md#can-two-consecutive-rehearsals-share-a-launcher-without-sharing-consent)
used one Mac, installed OpenClaw and Hermes with disposable profiles,
scripted offers, automated Chrome approvals and test directories. Each
row below keeps the local processes alive and uses a fresh browser
context for the second room. Time starts at page setup and ends at
clear or the first blocked installation check. Withdrawals followed
the first verified check.

| Build | First owner and ending (ms) | Second owner and ending (ms) | Decisions | Verified deliveries | Missing checks |
| --- | --- | --- | ---: | ---: | ---: |
| d43d1ce | Mira accepted (18,065) | Jules blocked (520) | 4 + 0 | 1 | 2 |
| d43d1ce | Jules withdrew (16,950) | Mira blocked (486) | 4 + 0 | 0 | 3 |
| Room binding | Mira accepted (16,782) | Jules accepted (19,069) | 4 + 4 | 2 | 0 |
| Room binding | Jules withdrew (16,736) | Mira accepted (16,883) | 4 + 4 | 1 | 1 |

Both clients were still installed. The two device processes remembered
their first admissions and refused the next installation reads. Only
devices bound to a local scripted invitation now retire with the room.
A controlled delayed completion returned nothing after replacement.
Old invitations, control credentials and signed answers did not work
in the replacement. In two early clears, one per enrollment order,
the previous second signer could not activate the expired invitation.
One fresh signature still produced zero decisions.

The same-context variant kept the original three pages open. Its
first four attempts stopped at the first approval after 20,077,
17,724, 17,863 and 21,336 ms respectively. The test looked for the
installation prompt again after enrollment. No approval ran, so
those attempts verified zero deliveries and missed eight checks.
No decision totals were captured. The corrected test checks installation
only when opening the pages. It times returns at both approvals and
the final outcome. The second room always reverses the signing order
and completes. All times below are milliseconds.

| First signer | Round | Ending | Clients ready | Three returns | Through clear | Verified | Missing |
| --- | ---: | --- | ---: | --- | ---: | ---: | ---: |
| Jules | 1 | Withdrew | 276 | 684 / 892 / 1069 | 23,335 | 0 | 1 |
| Mira | 2 | Accepted | 295 | 1106 / 1124 / 684 | 22,790 | 1 | 0 |
| Jules | 1 | Accepted | 290 | 787 / 607 / 165 | 22,252 | 1 | 0 |
| Mira | 2 | Accepted | 411 | 227 / 1102 / 177 | 21,559 | 1 | 0 |
| Mira | 1 | Withdrew | 412 | 167 / 1120 / 1058 | 20,956 | 0 | 1 |
| Jules | 2 | Accepted | 321 | 410 / 100 / 170 | 22,916 | 1 | 0 |
| Mira | 1 | Accepted | 345 | 1032 / 1106 / 740 | 23,470 | 1 | 0 |
| Jules | 2 | Accepted | 282 | 1027 / 996 / 245 | 21,603 | 1 | 0 |

The first two pairs used Chinese at 320 px and the others English at
1280 px. All eight rooms used four scripted decisions each. There
were no extra decisions, unrecognized origins, page errors or recorded
requester status reads after the first check. Both planned withdrawals
left one check missing each. All four second rounds verified delivery.
Model charges were USD 0 per verified delivery by construction. No
price applies to groups without delivery. Time and local compute were
unpriced. This is a single-operator exercise with test storage.

Six standalone installed controls also passed. Forward, reverse
and manual handoff took 19,734, 22,704 and 17,998 ms with four
scripted decisions and one verified delivery each. Denial, withdrawal
and withdrawal during handoff took 13,023, 6,633 and 15,432 ms with
three, two and three decisions respectively and two missing checks
each. Model charges were again zero. These controls preserve the
separate single-use device path. No paid device was exercised.

## Can a lost requester leave the map stuck?

The [expiry control](../product/evaluation.md#can-an-abandoned-rehearsal-release-the-map-at-its-own-deadline)
advanced a simulated Node server clock to the ten-minute deadline.
It left one room with a single signature and another with a late
answer to the first check. Both still projected an expired room
after 4,004 and 4,014 ms. The room had disposed of its work but
the service still referenced the original session.

The service now releases that specific session on the room timer.
A shorter approval expiry preserves the incomplete report until
the room deadline. Across three trials with separate mock clocks,
enrollment recovered within 1 ms each time. The second case still
timed out at 4,008, 4,001 and 4,001 ms. It passed alone within 1 ms.
Both cases passed together using a single forward-moving mock clock,
including Node 22.19.0 and 26.15.0. In both, a replacement was refused
one millisecond before expiry and the original report was available.
The service returned ready within 1 ms of the clock tick. The old
credential could not clear the replacement. These are server timings.
They exclude browser refresh and do not measure a real ten-minute wait.
Each interruption left two missing checks and no verified delivery.
The fresh rooms were enrollment probes only. No model ran.

## Can the map show the reply window for the right agent?

The [display trial](../product/evaluation.md#can-the-map-show-the-current-agents-reply-window)
used a controlled requester projection. At 1bd2a35 the map identified
Mira but showed no clock after 4,158 ms at 1280 px and 4,096 ms at
320 px. With the clock, the English and Chinese pages respectively
showed 1:10 after 154 and 142 ms, then 1:09 after 1,013 and 1,011 ms
from navigation. When the request switched to Jules the clock moved
in 798 and 285 ms. Both showed 0:26. The timer disappeared during
a network failure and remained absent on expiry. No horizontal
overflow, additional origin or non-state action was observed.

With a read-only MCP peer the first implementation hid the timer
with the rehearsal portraits. The four-second visibility test failed.
The same clock now moves into the separate rehearsal panel. Isolation
checks passed in 7,278 and 7,512 ms on Node 26 and 22 respectively,
including setup. The live peer had no clock and its MCP observations
did not change. Each room in this control stopped before the first
check, missing both checks with zero delivery and no model use.
Separately, one Node 22 navigation control timed out at 40 s before
the timer change. It passed alone in 3,481 ms and the later full
five-case run passed in 29,227 ms. The cause remains unknown.

The installed clients used scripted offers and real requester times.
Each of these four pairs kept the original pages open. The second
room reversed the enrollment order and ended in acceptance. At each
of the sixteen approvals one clock appeared on the expected agent
within two seconds of the requester's remaining time. No clock
remained on withdrawal or acceptance. Timings below are milliseconds.

| First signer | First ending | First room | Second room | Slowest return | Verified | Missing |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Jules | Withdrew | 23,286 | 30,089 | 902 | 1 | 1 |
| Jules | Accepted | 25,873 | 26,422 | 1,086 | 2 | 0 |
| Mira | Withdrew | 23,560 | 22,791 | 1,138 | 1 | 1 |
| Mira | Accepted | 23,432 | 25,215 | 1,062 | 2 | 0 |

A separate Chinese visual check at 1360 px took 27,705 ms. It
returned to Mira with 1:58 and 1:59 left and showed no clock after
acceptance. Returns including screenshot capture took 1,074, 738
and 465 ms. One delivery was verified with no missing checks.
All nine rooms used four scripted decisions each. No page errors
or requester status reads after the first check were recorded.
Model charges were USD 0 per verified delivery by construction.
Local compute and operator time were unpriced. No owner independence
or live model behavior was measured.

After moving the clock when a peer joins, a Node 22.19.0 repeat
accepted both rooms at 320 px. Jules first took 29,573 ms with
returns of 1,054, 1,132 and 739 ms. Mira first took 23,993 ms
with returns of 386, 530 and 232 ms. Each had four scripted turns,
zero missing checks, no page errors and one verified delivery at
USD 0 in model charges. The test used the same local fixture.

The Node 26 acceptance run during the installed trials passed
483 unit and integration, 41 CLI and recovery, and 37 browser
cases. The three suites took 48,473, 6,933 and 267,346 ms.
The combined time exceeded the archive runner's 300 s limit under
this concurrent load. This was a working-tree test, not an archive
rehearsal. After the separate reader adjustment, type checking and
all five default rehearsal tests passed on Node 26.

## Can a saved reply be mistaken for a running check?

The [transfer trial](../product/evaluation.md#can-the-operator-distinguish-signing-from-starting-a-browser-check)
used one Mac, installed OpenClaw and Hermes with scripted offers,
automated Chrome approvals and test folders. The final answer was
committed locally before the copy to the requester. The room had
zero starts for that check and one missing check. After resuming
the copy the test held the real browser result before verification.

At 197cdb3 both signers correctly reported local storage. While waiting
the map directed the operator back to the signing tab without explaining
that the requester had no answer. After dispatch it showed general
activity without naming the agent or check. Both display tests failed
despite successful delivery. Jules first took 29,711 ms at 320 px in
Chinese and Mira first took 24,597 ms at 1280 px in English. Each
used four decisions, launched both checks once, missed neither and
verified one delivery. Neither pair advanced to its second room.

With the change, dispatch after owner verification starts the running
indicator. The clock and approval prompt disappear. Withdrawal
takes precedence even if a late browser result arrives. The table
shows the first round and its clean repeat in the other order. The
wait column measures returning to the map with the answer saved.
Running measures from releasing the copy. Durations are milliseconds.

| First signer | Writer action | Wait | Running | First room | Second room | Verified | Missing |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Jules | Withdrew before copy | 1,013 | None | 25,472 | 21,607 | 1 | 1 |
| Jules | Continued | 1,048 | 1,290 | 23,349 | 20,401 | 2 | 0 |
| Mira | Withdrew before copy | 1,066 | None | 22,138 | 22,797 | 1 | 1 |
| Mira | Continued | 1,062 | 1,294 | 23,346 | 21,620 | 2 | 0 |

Each room used four decisions. Only the first check ran in the two
withdrawals, including after the delayed copy arrived. The other six
rooms each verified one delivery with exactly two starts. No extra
requester status read, unexpected origin or page error was recorded.
Each verified delivery used USD 0 in model charges by construction.
Compute and operator time were unpriced. There is no unit cost for a
withdrawal. These results do not establish operator independence.

A separate [requester trial](../product/evaluation.md#what-should-a-requester-see-before-verification-returns)
used rule-based clients, two fixture signers and a held first check.
With Mira and Jules first respectively, the original page kept the
approval timer visible before the server received the reply and after
dispatch. The two failing runs took 1,881 and 1,134 ms. After correction
the page acknowledged submission within 86 and 31 ms. Total times were
2,589 and 1,155 ms. In each of the four runs an invalid answer was
rejected, one check started and the writer withdrew before the result
was released. One start remained unresolved, both checks were missing
and no delivery was verified. No model ran. No automatic retry or
extra status read occurred.

Two Chinese visual checks with rule-based clients and real Chrome
checks took 4,609 ms at 1360 px and 4,576 ms at 320 px. The running
indicator appeared after 846 and 1,323 ms. Each verified one delivery,
with two starts, no missing check and zero model cost.

On Node 22.19.0 the two requester controls took 1,560 and 1,565 ms
with feedback within 103 and 48 ms. Each recorded one unresolved
start, two missing checks and no verified delivery. In the installed
pairs Jules first completed in 31,807 and 22,851 ms, with a running
indicator after 1,296 ms. Mira first completed in 23,431 ms, showing
the indicator after 1,289 ms. The second room timed out waiting 20 s
for the **first** approval. The pair took 45,926 ms. Neither check
was approved in that room, so both were missing and delivery was
unverified. Its decision count was not captured. The cause is unknown.
The test now records the phase, counts and error visibility on timeout
without collecting codes. Repeating the pair took 29,926 and 34,790 ms
with feedback after 1,331 ms. Each of the five completed rooms on this
runtime used four scripted decisions with one verified delivery,
no missing checks and zero model charges. The retry leaves the failed
attempt in the count.

The working-tree acceptance run passed 483 unit and integration,
41 CLI and recovery, and 37 browser cases. The suites took 35,156,
6,800 and 269,576 ms while other browser exercises ran. Their sum
exceeds the 300 s archive threshold. They did not test the packaged
revision in isolation.

The separate ten-case installed exercise passed in 233,026 ms with
two rooms allowed in parallel. It recorded four verified deliveries,
eight confirmations, eight starts, twelve missing checks and zero
model charges. Both lost-response cases recovered with one state
read and no retry. The unrelated signing tabs refused the request
in 54 and 71 ms. All ten cases were classified as automated and
independent operation remained unverified.

| Order | Accepted | Recovered | Expired | Withdrew | Denied |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mira first (ms) | 35,209 | 21,534 | 146,473 | 18,725 | 17,158 |
| Jules first (ms) | 21,989 | 20,534 | 140,326 | 16,484 | 13,881 |

A [two-launcher control](../product/evaluation.md#does-a-second-busy-launcher-reproduce-the-missing-first-approval)
on Node 22.19.0 did not reproduce the missed first approval. Both
pairs ran concurrently. Mira then Jules took 24,909 and 26,395 ms.
Jules then Mira took 28,499 and 21,612 ms. All four rooms reached
the first prompt in time and completed both checks. Each room had
four scripted choices, one verified delivery, no missing checks or
unexpected requests and USD 0 model charges. Concurrent launchers
alone did not explain the earlier failure.

## Do the requester feedback archives match?

Both [offline rehearsals](../product/evaluation.md#does-the-requester-feedback-revision-fit-the-offline-archive-limit)
used commit `c2e41a2` on macOS 15.2 arm64 with Chrome 159.0.8154.113.
One verifier ran at a time. Each used a fresh temporary home, offline
install and earlier Git host. Each passed 483 unit and integration
checks, 41 CLI and recovery cases, 37 browser cases and four separate
upgrade and rollback tests without skips or retries.

| Runtime | Install | Acceptance | Prior host | Margin to 300 s |
| --- | ---: | ---: | ---: | ---: |
| Node 26.15.0 and npm 11.21.3 | 1,514 ms | 279,452 ms | 354 ms | 20,548 ms |
| Node 22.19.0 and npm 10.9.3 | 1,548 ms | 286,262 ms | 412 ms | 13,738 ms |

Both compressed archives matched byte for byte. Each retained report
matched the revision and measured SHA-256 digest
`672edee2c908a994aeb3561f00d2fd99741d9b38ba454dbf55828ee547ce335e`.
The two file lists matched all 419 files in Git. The verifier checked
extracted bytes against the Git blobs. The previous [accounting
checkpoint](#can-the-new-request-counters-be-reproduced-offline)
contained 417 files and 556 acceptance checks. This is a local
development revision with no publication, live model comparison or
independent delivery measurement.

## Can the requester recover a lost final check without repeating it?

The [final reply experiment](../product/evaluation.md#can-the-requester-recover-a-lost-final-check-without-repeating-it)
ran on macOS with real Chrome cache checks and two scripted owners.
We interrupted the requester fetch after dispatch, while withholding
the second result from the room. The browser had finished its work.
The host could still only report that it was awaiting the result.

At `ec5c171`, all six measured rooms showed identical feedback for
unknown status and an authenticated busy response. Both accepted
deliveries counted as having no status reads despite two reads each.
Four additional baseline attempts yielded no final report. Two
intercepted requests returned no JSON. Two attempts that held an unread
response timed out at 30 seconds. Their delivery, elapsed room time
and missing counts are unknown. The revised test lets Chrome read
the authenticated response, then delays its return to the page.

| Run | Rooms | Verified | Missing checks | Starts | Status requests | Total room ms | First update ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline with reports | 6 | 2 | 2 | 12 | 10 | 8,761 | 52–75 |
| First correction | 6 | 2 | 2 | 12 | 10 | 19,241 | 54–124 |
| Node 22.19.0 with repeated loss | 8 | 4 | 2 | 16 | 16 | 15,452 | 54–77 |
| Node 26.15.0 with repeated loss | 8 | 4 | 2 | 16 | 16 | 14,337 | 54–86 |
| Aligned portraits on Node 26 | 8 | 4 | 2 | 16 | 16 | 12,692 | 51–108 |
| Final narrow and wide screenshots | 2 | 2 | 0 | 4 | 6 | 4,270 | 64–73 |
| Aligned portraits on Node 22 | 8 | 4 | 2 | 16 | 16 | 11,278 | 49–66 |
| After folder correction on Node 26 | 8 | 4 | 2 | 16 | 16 | 11,623 | 53–74 |

First update measures from cutting the connection until the status
button reappeared after one explicit read. Each eight-room run
included two failed browser reads among the sixteen and two additional
unauthenticated probes. The failed reads cleared the portrait and
the probes received empty 403 responses. Only fourteen authenticated
reads reached the host. Busy responses carried only the phase, member
and check. No interrupted approval was resent. Recovered deliveries
retained both sources and required explicit acceptance. None filled
either matched delivery slot after correction.

Withdrawal before the host received the result left one unresolved
check. Withdrawal after review left zero missing checks. An older
review response never displaced the receipt in either order. At
320 px the original label wrapped one Chinese character onto a new
line and misaligned the portraits. The final test checks both top
coordinates and the label height. Run `npm run verify:rehearsal`.

The separate installed OpenClaw and Hermes run took 220,375 ms
with overlapping rooms. Its ten reports totaled 377,618 ms, four
verified deliveries, eight confirmations, eight launches and twelve
missing checks across six negative controls. Both unrelated signers
refused. Two first-check recoveries still matched, as did both
ordinary acceptances. All ten cases matched exactly once. Installed
client choices were scripted. Rules and device fixtures each used
zero inference requests, so model cost was USD 0 per verified
delivery. This excludes machine and operator time. No independent
owner, original requester or paid route was measured.

## Can a requester recover both receipts and a dispute?

The [acceptance response test](../product/evaluation.md#can-the-requester-recover-acceptance-and-a-later-dispute)
dropped two successful responses per room. The first acknowledged
acceptance, the second a signed dispute. Unlike losing the final check,
both losses happened after the delivery decision. In both orders the
page restored the same two private receipts byte for byte. One owner
confirmed and the other disputed. Both verdicts and both sources
remained visible. No second acceptance was offered.

| Runtime | Rooms | Verified | Missing checks | Starts | Reads | Total room ms | Recovery ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Node 26.15.0 | 2 | 2 | 0 | 4 | 4 | 3,548 | 59–61 |
| Node 22.19.0 | 2 | 2 | 0 | 4 | 4 | 3,020 | 57–58 |
| Node 26 after folder correction | 2 | 2 | 0 | 4 | 4 | 3,016 | 53–61 |

Room time ends at acceptance. Recovery measures from requesting a
read until the review controls appeared. Both reads left the delivery
eligible for the ordinary acceptance comparison. A dispute still
requires investigation before independent review. These scripted
rules trials used real Chrome checks on a synthetic app and no models.
Inference was USD 0 per verified delivery, excluding operator time
and equipment.

## Can the mobile requester still return after closing the desk?

A [mobile desk return](../product/evaluation.md#can-the-mobile-requester-still-return-after-closing-the-desk)
timed out at the unchanged 25-second deadline in a browser run
overlapping installed client exercises. The runner recorded 55,035 ms
including cleanup. Thirty-six other browser cases passed. Three
individual repetitions without the installed exercise passed in
2,674, 2,725 and 2,497 ms. The serial acceptance run passed in
about 284 seconds including 483 unit and integration checks, 41 CLI
and recovery cases and 37 browser cases. This case took 2,130 ms.
No result identifies the original stall. These five mobile probes
used scripted native responses with zero model charges. They measured
a return to the desk, with no final delivery or cache check expected.

## Can one broken folder redirect an accepted outcome?

In the [folder interruption](../product/evaluation.md#can-one-broken-folder-redirect-an-accepted-outcome)
a real Chrome stream held the writer's temporary outcome bytes.
The peer received its own receipt and disputed it. The requester
profile then removed or replaced the writer's owner file before
releasing the stream. Both orders used each change. The browser
contexts, pins, app and decisions were disposable. Only committed
files were mirrored between the paired contexts.

| Sender | Rooms | Verified drafts | Missing checks | Starts | Room ms | Bytes committed in changed folder | Bytes mirrored |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Check before opening | 4 | 4 | 0 | 8 | 22,678 | 1,236 | 1,236 |
| Check again before closing | 4 | 4 | 0 | 8 | 21,162 | 0 | 0 |

All four initial transfers failed the privacy condition despite
verified drafts. The earlier key check allowed the staged data to
commit after the file changed. With the second check all four streams
aborted. The peer's dispute appeared in 806–895 ms. The requester
regained the exact original receipt for manual return in 8–11 ms
after release. No second acceptance or browser check was needed.
Rules cost USD 0 per verified draft in model charges. Machine and
operator time are excluded. No human resolved a dispute. These tests
cannot cover provider copies, changes after the last read or a real
shared filesystem. Keep each folder private.

The final Node 26 run passed all 21 rehearsal cases followed by
483 unit and integration checks, 41 CLI and recovery checks and 37
browser cases without skips. Mobile desk return took 2,141 ms.
The earlier concurrent timeout remains unexplained. These are
working tree checks. The last paired offline archive result still
belongs to `c2e41a2`.

## Can an owner recover a hidden approval?

The [interrupted device approval experiment](../product/evaluation.md#does-an-interrupted-approval-survive-an-unrelated-request)
used installed OpenClaw and Hermes with scripted decisions on one
Mac. Three separate Chrome profiles exchanged committed test files.
An owner file disappeared or changed during the staged write of an
approval. No reply bytes committed or crossed the mirror. These
profiles do not establish operator independence.

At `6ea03f4` both owners could initially return the exact signed reply
manually. Inspecting an earlier or truncated request erased it.
Each room stayed on the second check, even after four client decisions.
Neither draft could be accepted. Keeping the reply immediately visible
rescued both deliveries but exposed a copy button for the previous
request. This repeated the risk in the [misdirection case](#what-if-the-reply-is-late-or-meant-for-another-agent).

| Version | Rooms | Verified | Missing checks | Starts | Scripted choices | Sum of room ms | Manual access ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Discard on inspection | 2 | 0 | 2 | 2 | 8 | 31,904 | 6–11 |
| Keep visible | 6 | 2 | 8 | 4 | 20 | 321,177 | 7–18 |
| Hide pending an exact match | 6 | 2 | 8 | 4 | 20 | 318,889 | 8–11 |

The two enrollment orders ran concurrently in the six-room trials.
Manual access measures from breaking the folder to displaying the
original reply, before entering another code. After a rejected paste,
the final version hid the reply through a language change and a
second paste with a different deadline. The requester could retrieve
the original request during manual transfer. Inspecting that exact
request restored the same signature in 27 and 35 ms. Both rooms
verified the revised draft with four choices and two starts each.

The four negative controls in each six-room trial produced all eight
missing checks. The other owner withdrew twice and verified the
receipts. Two rooms waited out real two-minute windows. The final
version refused to reveal an expired reply even with the original
request. Both hosts rejected a copy made before expiry. No negative
control started a browser check. The disconnected device had already
made its last choice in both completed rooms. Restoring an approval
does not restore a lost client connection.

Run `npm run verify:device-approval` for the six cases in sequence.
The device fixtures made no paid requests. Inference was USD 0 per
verified result when one existed, excluding hardware and operator
time. The baseline has no unit price. A separate no-inference
preflight listed ZCode GLM-5.3-Flash and found no positive Jev rate.
Seven remaining requests fall short by one for the mixed trial and
seventeen for the paired trial. Neither provider was called for a
decision. The earlier HTTP 451 remains the last Jev access result.

## Do the interrupted approval archives match?

The [two offline rehearsals](../product/evaluation.md#can-the-interrupted-approval-revision-run-from-clean-archives)
used `653984b` on macOS 15.2 arm64 with Chrome 159.0.8154.113.
Both used fresh temporary homes with no live model calls. Both passed
483 unit and integration checks, 41 CLI and recovery cases, 37 browser
cases including offline reply recovery and four separate prior-host
upgrade and rollback tests. Neither run needed a retry or skipped a test.

| Runtime | Offline install | Acceptance | Prior host | Margin to 300 s |
| --- | ---: | ---: | ---: | ---: |
| Node 26.15.0 and npm 11.21.3 | 1,680 ms | 285,196 ms | 377 ms | 14,804 ms |
| Node 22.19.0 and npm 10.9.3 | 1,578 ms | 289,939 ms | 526 ms | 10,061 ms |

The compressed archives matched byte for byte. Each local report
matched the selected Git revision and SHA-256 digest
`45c787f122784cb8d904ea111fd6fbfb298512de6c46161227954f6dad8f8f77`.
Each file list matched all 422 Git paths. Extracted content matched
the respective blobs. This verifies a development revision on one
Mac. The installed device tests ran separately. The repository's
private vulnerability reporting setting was still disabled on a
read-only check. No package or release was published.

## What if a device misses the follow-up choice?

The [follow-up comparison](../product/evaluation.md#can-the-requester-see-a-missing-device-choice-after-the-first-check)
used the installed OpenClaw and Hermes clients with scripted offers,
temporary profiles and real Chrome cache checks. One Mac ran both
enrollment orders concurrently. Each requester delivered a first
approval manually. Keeping the original folder available allowed
a follow-up question to reach the same device. Removing or replacing
its owner file prevented that delivery. The requester cannot infer
the reason from silence.

At `e73048b` the requester still saw the submitted approval while the
room awaited a different decision. None of six trials showed which
choice was outstanding within three seconds of receiving the host's
question. Both rooms that ran to the deadline showed a failure count
without the name of the agent whose reply was missing.

The requester now uses the same authenticated question the room
already supplies for relay. It shows the agent, the proposed check
and time remaining. The room separately indicates whether the first
result was verified. This lets the requester see why an offline
claim still needs work before the next agent choice. The relay
does not read the full room, renew a deadline or request more choices.

Each six-room set below included two deliveries, two withdrawals
and two timeouts. Each had eight starts, four missing checks, 24
questions and 20 local client choices. Only the connected pairs
produced a verified v2. Room time sums all six reports, including
the four non-deliveries. Display time starts when Chrome receives
the pending question. It excludes the preceding approval and check.
Stop measures from selecting withdrawal to the owner verifying the
receipt. Inference was USD 0 per verified result according to the
scripted device fixture. This excludes hardware and operator time.

| Version | Total room ms | Waiting agent and deadline | Display ms | Stop ms |
| --- | ---: | ---: | ---: | ---: |
| Submitted approval only | 188,898 | 0/6 | Absent after 3 s | 1,320–1,806 |
| Named pending decision | 185,507 | 6/6 | 2–15 | 1,322–1,832 |
| First observation and interrupted reads | 184,514 | 6/6 | 5–20 | 1,315–1,820 |
| Inline sync warning | 183,693 | 6/6 | 5–13 | 1,324–1,355 |

In the third set a lost poll left a global warning over the 320 px
Chinese heading after the countdown recovered. In the fourth set
the warning stayed inside the waiting panel and cleared on the next
successful poll. The deadline stayed the same. A poll held across
withdrawal did not overwrite the receipt. No room requested a new
snapshot, repeated a decision or switched clients. Both timeouts
named the unanswered check and kept the verified first observation.

Repeating the six earlier approval interruptions with the shared
setup took 324,670 ms of room time. Two deliveries verified, with
eight missing checks across the two withdrawals and two expiries.
There were four launches and 20 local choices. Scripted device
inference was USD 0 per verified result. These trials used one
Mac and cannot establish how two independent owners respond.

## Who is still deciding whether to draft?

Two signed devices can be considering the draft even though the
requester still sees an invitation. At `81b9ec3`, both rooms missed
both display deadlines. Neither showed the two pending decisions or
the remaining one within three seconds. A signed withdrawal still
worked in each case.

The requester now uses the host's existing question list to replace
the enrollment prompt. A ring marks each pending agent. Once a
reply is received, the corresponding clock disappears and the
member remains joined. The screen never infers that a faster
response won the draft.

Each pair below released Mira's offer first in English at 1280 px
and Jules's decision to wait first in Chinese at 320 px. The
responding owner then withdrew. Wall time sums setup through
reading the room report. The initial measurements include waiting
for the absent controls. Stop measures selection to verified receipt.

| Version and first signer | Both clocks | One clock | Wall ms | Stop ms |
| --- | ---: | ---: | ---: | ---: |
| Enrollment prompt, Mira | 0/2 | 0/2 | 25,463 | 1,310–1,312 |
| Agent clocks, Mira | 2/2 | 2/2 | 13,561 | 1,296–1,299 |
| Agent clocks, Jules | 2/2 | 2/2 | 13,155 | 1,292–1,308 |
| Full acceptance, Mira | 2/2 | 2/2 | 12,474 | 1,301–1,313 |
| Full acceptance, Jules | 2/2 | 2/2 | 12,977 | 1,303–1,307 |

In every pair four scripted choices started. Two outstanding
decisions were cancelled. No checks launched, four were missing
and neither room delivered. Fixture inference cost was USD 0 in
total. With zero verified outcomes there is no cost per verified
result. The reverse-order repeat and all four acceptance cases
checked both clocks against the host within one second. The second
clock kept its original deadline. These scripted Chrome profiles
on one Mac do not demonstrate voluntary behavior by live agents.

## Can the map show who is still considering a task?

The [map trial](../product/evaluation.md#does-the-rehearsal-map-identify-a-pending-agent)
held real device questions before returning any reply. At `f276ab1`
all six sampled responses contained only a generic working phase.
Even with a known pending question the rehearsal map could name
neither the agent nor the task. The signed exercise still worked.

Only the two-device scripted rehearsal can now project the opening
and the names still awaiting a decision. The list uses portrait
order. It contains no answer, signed request, invitation, token
or deadline. The authenticated requester retains the individual
clocks. On the rehearsal map a broken ring marks a pending
decision. A reply clock appears when a check needs owner approval.
A separate state marks a dispatched check.

Each row comprises two rooms on one Mac with isolated OpenClaw
and Hermes installations, scripted offers and automated signatures.
The English room at 1280 px enrolled Mira first and verified a v2
after two Chrome checks. At 320 px in Chinese Jules enrolled first
and one owner withdrew while a draft response was outstanding.
Two checks were missing. Each pair had six questions, five local
choices, one cancellation, two launches, no extra requester reads
and one verified delivery. Device fixture model cost was USD 0
per verified result. This excludes operator time and equipment.

| Run | Map observations correct | Display ms | Recovery ms | Total room ms | Total wall ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Generic working phase | 0/6 | Absent | — | 17,453 | 21,251 |
| First enrollee answers first | 6/6 | 429–1,112 | — | 17,575 | 21,311 |
| Second enrollee answers first | 6/6 | 371–1,135 | 1,295–1,296 | 23,781 | 27,595 |
| Installed rehearsal suite | 6/6 | 308–1,164 | 1,298–1,301 | 23,744 | 26,844 |

Display time starts once the requester observes the held question
list. The first two pairs sampled the next successful refresh. The
last two waited for matching scope and members and dropped one
refresh in each room. Recovery measures from showing the offline
state to restoring the remaining agent. Wall time includes setup
through the room report. Room time comes from the two reports.

A read-only MCP client sharing the remaining agent's name occupied
the map during withdrawal trials. No rehearsal indicator appeared
on its node or in its two tool results. The independent rehearsal
panel still named the outstanding member. Simulated paid routes
kept generic progress. No live client accounts were tested.

All 27 installed-suite tests passed on Node 26. The eight separate
return-to-map rounds took 181,110 ms in total, including 32 scripted
choices and 14 launches. Six deliveries verified. Two withdrawals
each left one check missing. Fixture inference cost was USD 0 per
verified delivery. The browser operator and signatures were automated.

## Does the full browser suite fit the archive budget?

The three serial-suite times observed during working-tree acceptance
at `f276ab1` were 33,669.75 ms, 5,761.58 ms and 265,321.63 ms.
The sum was 304,752.96 ms before npm overhead. This was a passing
working-tree run outside the archive wrapper. The existing
300-second limit would have been exceeded.

The [two-worker trial](../product/evaluation.md#can-the-complete-browser-suite-stay-inside-the-archive-deadline)
ran the same browser files with at most two at once. Each uses
temporary Chrome profiles and separate loopback services. Public
replay generation still precedes all browser tests. The Node 26
working tree passed 483 unit and integration, 41 CLI and recovery
and 41 browser cases without skips. Browser time was 149,748 ms
and complete acceptance took 192,933 ms. No deadline changed.
This measures one machine. Archive runs require separate evidence.

## What does a mixed field total measure?

The [pricing control](../product/evaluation.md#can-rule-deliveries-dilute-the-cost-of-a-model-decision)
used the same ten public scripted records twice in memory, without
running new rooms. The fixture assigned USD 0.004 to one delivery
and USD 0.003 to an expired case. The second variant withheld one
match for the expiry. Neither figure represents a real price.

The existing pooled cost was correct for the set. At `78a01f0`
the command gave no breakdown. Dividing by all four deliveries
made the two-client result look four times cheaper. A missing
price also obscured the known rules cost. The command now prints
separate groups for mixed records. This changes neither the saved
packet nor the operator review standard.

| Configuration | Rooms | Verified | Missing checks | Room ms | USD per verified delivery | With one match missing |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Entire fixture | 10 | 4 | 12 | 246,294 | 0.00175 | Unknown |
| Two scripted clients | 2 | 1 | 2 | 2,765 | 0.007 | Unknown |
| Rules | 8 | 3 | 10 | 243,529 | 0 | 0 |

The original reductions including separate manual subtotals took
4 ms and 1 ms. The grouped reductions took 2 ms and 1 ms.
A separate test kept a stopped case without a delivery unpriced
per result and kept swapped device routes apart. These groups
do not match by case or quality. Historical hosted records cannot
distinguish the identities behind equal client counts. Nothing
here establishes a comparative price or independent ownership.

## Did the agent map archives meet the deadline?

At `78a01f0` the Node 26.15.0 archive passed acceptance in
197,355 ms and Node 22.19.0 in 203,240 ms. The respective offline
installs took 1,651 and 1,701 ms. Both passed 483 unit and integration
cases, 41 CLI and recovery cases and 41 browser cases. Four earlier
host rollback tests passed in 389 and 405 ms. No tests were skipped.
Both compressed exports matched a fresh Git archive byte for byte.
All 422 paths matched the Git tree and each extracted file matched
its blob. Both digests were
`a2271cd67161b6260275422454c6c65800c33b96b506c2c00c8f276c3e7f2c5d`.
This used temporary homes on the same Mac without live inference.
GitHub private vulnerability reporting remained disabled on a
read-only check. This checkpoint predates the mixed cost display.

## Are the mixed cost archives reproducible?

The [paired check](../product/evaluation.md#can-rule-deliveries-dilute-the-cost-of-a-model-decision)
used `cbc844e`, two temporary homes and sequential offline installs
on macOS 15.2 arm64 with Chrome 159.0.8154.113. Both passed 483 unit
and integration cases including the expanded cost controls, 41 CLI
and recovery cases, 41 browser cases and four earlier host rollback
tests. No test was skipped or retried. No live inference was used.

| Runtime | Offline install | Acceptance | Prior host | Margin to 300 s |
| --- | ---: | ---: | ---: | ---: |
| Node 26.15.0 and npm 11.21.3 | 1,705 ms | 190,120 ms | 388 ms | 109,880 ms |
| Node 22.19.0 and npm 10.9.3 | 1,629 ms | 200,280 ms | 413 ms | 99,720 ms |

Each archive matched all 422 paths in Git, the corresponding blobs
and a fresh compressed export. Both SHA-256 digests were
`5cf4eecc344731b520827ca04fc6eace67f7ad34c44b7bf2158c4caf9612893f`.
This development checkpoint does not cover subsequent revisions.
It provides no live quality or price comparison.

## Do the same cases appear on both sides?

The [coverage trial](../product/evaluation.md#do-equal-delivery-counts-cover-the-same-owner-cases)
used the ten public scripted rules observations at `3891b4c`.
In one split, all Mira-first records went into one group and all
Jules-first records into the other. In another, the direct deliveries
went into one group and both recovered deliveries into the other.
Both splits produced a complete aggregate packet. Neither group
listed any coverage gaps in the original cost report.

Each split reused the same ten rooms. Each group had two deliveries,
four launches and six missing checks. The rules cost was USD 0.
The other group had synthetic charges of USD 0.004 per delivery
and USD 0.003 for each of three stopped rooms. The resulting
USD 0.0085 per verified delivery is an illustration of accounting.
The two groups do not establish a price difference on matched work.

| Split | Rules room ms | Fixture room ms | Original review ms | Updated review ms |
| --- | ---: | ---: | ---: | ---: |
| Enrollment order | 123,970 | 122,324 | 2 | 2 |
| Direct or recovered | 123,961 | 122,333 | 1 | 1 |

The updated report names the five missing cases in each group.
A separate comparison of the [historical rules](2026-12-28-owner-field.json)
and [installed devices](2026-12-28-installed-device-field.json)
identified only six common cases with established read counts where
required. Each set had four deliveries predating the counter for
extra status reads. The command kept those outcomes in totals,
identified the four gaps and returned an incomplete result.

The failure controls retained eleven attempts including a repeated
delivery, three unclassified observations, one unavailable price,
one failed and one cancelled choice, and an expiry 500 ms later.
All ten launches, five deliveries and twelve missing checks counted.
The known subtotal was USD 0.035 in synthetic charges. The total
and price per delivery stayed unknown. Neither altered packet fields
nor an invented review passed validation.

### Checking the clocks

The [first rule set](2026-12-28-coverage-virtual-rules.json) and
[first installed set](2026-12-28-coverage-initial-devices.json) each had
ten distinct cases with explicit read counts. Comparison took
211 ms including npm. Both had four verified deliveries, eight
launches, twelve missing checks and eight confirmations. Prices
were USD 0 per result from the rules and device fixtures. No
inference ran. The installed set made 34 scripted choices.

The first set recorded 245,961 room ms in 5,991 summed wall ms.
Its two simulated expiries took only 107 and 101 wall ms. The
second set recorded 366,611 room ms in 415,300 summed wall ms.
A complete case list alone cannot validate a latency comparison.

### Offline signer counterexample

The [real-clock control](../product/evaluation.md#can-two-complete-sets-use-different-clocks)
first failed all ten rooms on the network assertion. The four
deliveries, eight launches and twelve missing checks satisfied
the outcome assertions, and all elapsed times including cleanup
were within limit. The summed wall time was 312,061 ms. There
were 20 unexpected requests after navigation. No result packet
was accepted. These rules incurred zero model cost.

Two additional empty signing tabs each fetched `/brand.png` on
loopback after the page loaded. Both requests were GETs with
no query or body. One occurred before key selection. The other
overlapped it. Both stopped after embedding the small SVG mark.
The repeat kept the network assertion and also disabled the
network for each rule signer after navigation.

### Same ten cases with real deadlines

The [browser rules](2026-12-28-coverage-rules.json) and
[installed devices](2026-12-28-coverage-devices.json) each covered
all ten cases once, including recovery after the first response
was lost. The read-only comparison took 192 ms with npm. The two
first signers are listed separately. Times below are room durations
in milliseconds, including the real two-minute wait for expiry.
Setup and teardown are excluded from room time.

| Condition | Rules, Mira first | Devices, Mira first | Rules, Jules first | Devices, Jules first |
| --- | ---: | ---: | ---: | ---: |
| Accepted | 5,451 | 18,834 | 6,147 | 16,182 |
| Recovered | 5,150 | 15,782 | 5,098 | 14,865 |
| Expired | 121,960 | 131,879 | 121,873 | 130,260 |
| Withdrawn | 2,693 | 9,559 | 2,721 | 10,024 |
| Denied | 2,610 | 9,375 | 3,112 | 10,514 |

Each set had four verified deliveries, eight starts, eight confirmations,
twelve missing checks in the six expected stops and zero disputes.
No extra status read, failed choice, cancellation or repeat launch
occurred. Unrelated signers refused both misdirected checks per set.
Rules made no client choices. The installed OpenClaw and Hermes
clients made 34 scripted choices. Both fixtures reported USD 0 per
verified delivery in model charges, excluding equipment and labor.

For the four delivered rooms, mean room time was 5.46 seconds with
rules and 16.42 seconds with installed clients. Total room times
including stops were 276,815 and 367,274 ms. Summing wall time per
case including setup and teardown gave 304,763 and 408,275 ms.
Some cases ran concurrently. The clients used different processes
and exchange steps. These figures cannot isolate inference latency.
The two sets were automated on one host and establish no live
quality, savings or owner independence.

## Can the owner comparison be reproduced offline?

**2026-12-28 · Local Git archive, macOS arm64.** Two sequential
exports of `dbb9696` each matched the 427 paths and bytes in Git
and an independent archive of the same revision. Their SHA-256 was
`2fd0a1bbe74ea555047677099abd80747de27402182b214d2f32a20fb5310130`.

| Node | Offline install (ms) | Acceptance (ms) | Prior host checks (ms) |
| --- | ---: | ---: | ---: |
| 26.15.0 | 1,578 | 188,732 | 379 |
| 22.19.0 | 1,585 | 199,803 | 471 |

Each run passed 484 unit and integration, 41 CLI and 41 browser
tests within 300 seconds, plus all four upgrade and rollback tests.
There were no skips. Running the [comparison](../acceptance.md#comparing-owner-cases)
from each extracted tree on its included packets produced the same
output as the working directory, SHA-256
`ca092871aea872e93f838df0f6c3e254333ca331ed25a4b20ca9c2010bcfee75`.
This reproduced case coverage only. Neither archive establishes
independent owners or live pricing. Both remained local.

## Who claimed this check?

**2026-12-28 · Local browser with scripted clients.** Selecting the
plain holder name failed to focus its map portrait in both baseline
cases. Retests used the same [selection criteria](../product/evaluation.md#from-a-claim-to-the-agent).

| Input | Baseline (ms) | Retest (ms) |
| --- | ---: | ---: |
| Desktop click, two MCP processes | 7,280 failed | 10,606 passed |
| Phone keyboard, sample member | 755 failed | 1,204 passed |

Times include setup and teardown. Baselines stopped at the first
failed assertion. Both retests selected the right agent and filtered
the public feed without a write. A read-only peer still saw the same
claim. Removing the holder cleared the selection. Reusing its requested
name did not inherit its feed. A separate Chinese run with both clients
and Pip took 9,080 ms. Two different claims fit at 320 and 390 pixels.
The separate mobile help request still reached the listener.
The navigation probes requested no inference and ran no checks on the
demo app. Both browser results were missing by design, with zero
deliveries and no defined cost per delivery.

## Can the map find a holder on another page?

**2026-12-28 · Five local MCP clients.** Four readers occupied
the first page. Selecting the fifth member's claim on desktop
opened page two, focused Mira and left the claim unchanged as
seen by a reader. Disconnecting reopened the check. A new client
requested the same name and connected as Mira-2. At 320 pixels
the keyboard reached its new claim from page one. Both selections
sent zero mutations. The repeat also released the check on departure.
The two trials together took 21,853 ms including setup and teardown.
No model or demo check ran. Both checks remained unverified.
There were no deliveries and cost per delivery is undefined.
A separate 4,253 ms probe opened both agent pages and the requester
from the Chinese map at 1,360 and 320 pixels. Neither width required
horizontal scrolling on the three destination pages.

Two local exports of `dab29d9` matched each other, a fresh Git
archive and the 427 paths in the revision. SHA-256 was
`42b683a50647b7c9e8e710f6a1c880197fe0eedc76a3ce26a2e5fcac5932f595`.

| Node | Offline install (ms) | Acceptance (ms) | Prior host checks (ms) |
| --- | ---: | ---: | ---: |
| 26.15.0 | 1,583 | 197,875 | 444 |
| 22.19.0 | 2,007 | 211,569 | 436 |

Each runtime passed all 484 unit and integration, 41 CLI and 41
browser tests within 300 seconds, then all four rollback controls.
Each extracted tree reproduced the [previous case comparison](#can-the-owner-comparison-be-reproduced-offline)
byte for byte. These local fixtures provide no evidence of independent
owners or model quality. No release was published.

## Who is actually connected?

**2026-12-28 · Local Chrome and disposable MCP clients.**
[Two first visits](../product/evaluation.md#which-agents-have-joined)
showed zero connected members both before and during pairing.
Neither showed that the portraits used scripted choices or which
client files were found. The first revision showed both facts and
a pairing link but briefly showed unchecked files after departure.
The final revision returned both file statuses in the same poll
that observed the departure.

| Layout and requested name | Baseline (ms) | First change (ms) | Final (ms) |
| --- | ---: | ---: | ---: |
| English desktop, Mira | 4,552 | 4,518 | 4,683 |
| Chinese phone, Jules | 4,278 | 4,216 | 4,116 |

Each run included pairing, one explicit read grant, departure and
teardown. The map counted zero, zero, one and zero members. Opening
the pairing link focused the matching code. A separate 4,293 ms
control with an unusable Hermes launcher exited the expanded map
and denied a read until explicit approval. The member could not
see the installation or rehearsal state. No task was claimed, no
model ran, both browser checks remained missing and cost per verified
delivery is undefined. The probes did not study human comprehension.

The initial width sweep found eight overflows in 64 combinations.
The OpenClaw shortcut extended beyond its button at 781 and 820
pixels on both desks in both languages. A second sweep using two
columns next to the narrow rail found zero overflows. In the English
desk control only the test process's Hermes path changed. The new
unusable status appeared after 15,729 and 15,776 ms from page load
without a write, launch or change in membership.

The 22 regular rehearsal checks passed in 87,483 ms. Six additional
installed-client tests took 212,101 ms and covered ten rooms with
both opening orders, two withdrawals and one interrupted decision
exercise. They recorded 37 scripted choices, 16 launches, seven
verified deliveries and four missing checks. Room times summed to
206,395 ms, including 150,890 ms for deliveries. Fixture model cost
was USD 0 per delivery. These checks used isolated profiles on one
Mac. They cannot establish production model latency or independent
participation.

## Can reordered records count as another exercise?

**2026-12-28 · Offline comparison.** Each [probe](../product/evaluation.md#repeated-observations-across-owner-packets)
started with the same rules and scripted device packets. The extra
packet used the device records with its own recomputed summary.

| Extra input | Baseline (ms) | Retest (ms) | Retest outcome |
| --- | ---: | ---: | --- |
| None | 67 | 82 | Complete coverage |
| Same records | 64 | 89 | Packet 3 repeated |
| Reverse trial order | 67 | 113 | Packet 3 repeated |
| Reverse object fields | 67 | 78 | Packet 3 repeated |
| Reverse both | 69 | 85 | Packet 3 repeated |
| One more millisecond | 83 | 65 | Distinct records |
| One more row | 69 | 68 | Repeated case, 11 rows |

Previously all three reorderings passed as different observations.
All four copies now leave coverage incomplete. All 30 rows remain
in each comparison, with four deliveries and twelve missing checks
per group. Neither source packet has a recorded operator review.
The one-millisecond control shows why a distinct file cannot prove
a separate run. No model or client was invoked. Original fixture
charges remain USD 0. The probes generated no new deliveries.

An initial unit test reversed an array in place after generating
its summary. Validation rejected the stale summary. Reversing a
copy let the test exercise both input orders. Tests also retained
the priced subtotal in every copy and refused to transfer a review
to a different order.

## Can the discovery revision be reproduced offline?

**2026-12-28 · macOS arm64.** Sequential exports of `c80f1df`
matched Git across all 427 paths and file contents. Both matched
a fresh archive byte for byte, SHA-256
`1bd66dfa0c4e6dbbe9264e29a218526d271009bf4f916531de31f7d3c2097473`.

| Node | Offline install (ms) | Acceptance (ms) | Prior host checks (ms) |
| --- | ---: | ---: | ---: |
| 26.15.0 | 1,626 | 192,315 | 419 |
| 22.19.0 | 1,618 | 196,159 | 375 |

Each runtime passed 484 unit and integration cases, 41 CLI cases
and 41 browser cases within 300 seconds. Both passed all four
upgrade and rollback controls without skips. From both extracted
trees the [owner comparison](../acceptance.md#comparing-owner-cases)
matched the working directory, SHA-256
`64dbd7fccab6890f58dd787b90369d950cdeb11e372a64f2b963b304407adaba`.
The original two automated packets shared all ten cases, with
no repeated set and no recorded operator review. A separate
2,490 ms local check opened the correct two device pages and
requester from the Chinese map at 1,360 and 320 pixels.
The archives remain local. No new inference or live operator
review resulted from these checks.

## Can a requester check the records offline?

**2026-12-28 · Chrome with synthetic evidence.** The
[baseline](../product/evaluation.md#what-evidence-should-a-requester-collect-next)
at `c80f1df` had no review link or file picker on either requester
page. The proposed route returned HTTP 403. Neither visit sent a
room command.

| Check including setup (ms) | English desktop | Chinese phone |
| --- | ---: | ---: |
| Baseline | 273 | 139 |
| First browser run | 2,514 | 1,065 |
| Corrected field assertions | 2,326 | 911 |
| Extended controls | 2,311 | 1,065 |

Type checking caught four initial assertions reading a whole card
instead of the specified field. Those assertions were narrowed and
repeated. The extended runs opened the new tab, cut network access
and checked both archived sets against the CLI. Each set showed
four verified deliveries, six expected stops, twelve missing checks
and zero recorded operator reviews. Both reported USD 0 per verified
delivery under fixture pricing. A reordered export remained visible
as a repeat. A partial set showed a dispute in the correct order
and kept the owner price unknown.

Additional in-memory controls kept a USD 0.004 estimated subtotal
separate from an unpriced attempt. A constructed review was accepted
only for its original basis. Four incorrect packet forms, a mixed
selection and an extra private field left no prior result on screen.
A delayed file read could not restore the cleared result. Both
layouts reported zero unexpected requests or script errors, no
room action and no local or session storage entries. These probes
executed no new checks, deliveries, model calls or operator reviews.
The constructed review and charge are schema controls only.

### Inspecting a record while a decision is pending

**2026-12-29 · Local fixed rules and temporary signing keys.**
Two generated pairs opened the reader while the first check was
waiting. In both cases the exact request remained pending. Opening,
inspecting and clearing the example added zero room commands or
launches. The reader had no opener, received no keys or instructions
from the room and sent no requests after loading. Separate HTTP checks
returned 200 for the requester reader and 403 for that path on both
device services.

| First member | Explicit action after inspection | Room and review (ms) | Launches | Missing checks | Verified | Disputes |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Mira | Deny first check | 1,099 | 0 | 2 | 0 | 0 |
| Jules | Approve both, accept v2, dispute one receipt | 1,817 | 2 | 0 | 1 | 1 |

The actual downloads reopened in their original tabs and showed
the corresponding column, denial or dispute. Both reported USD 0
under fixed rules, giving USD 0 model cost for the one verified
delivery. This is a synthetic case on one Mac. A signed dispute
does not demonstrate its resolution or an independent human review.

## Can the review tab be reproduced offline?

**2026-12-29 · macOS arm64, revision `3a24d59`.** The first
Node 22 archive failed during acceptance. Its wrapper identified
only the command and did not retain child output. A separate fresh
export with a temporary home and offline install passed 484 unit
and integration, 41 CLI and 43 browser cases. Its three test
summaries took 36,754, 6,410 and 153,216 ms. An unchanged retry
of the archive completed. The first failure remains unexplained.

| Successful archive | Offline install (ms) | Acceptance (ms) | Prior host checks (ms) |
| --- | ---: | ---: | ---: |
| Node 26.15.0 | 1,651 | 204,654 | 423 |
| Node 22.19.0 retry | 1,606 | 197,285 | 405 |

Both successful runs passed 568 acceptance cases within 300 seconds
and all four rollback controls. Neither skipped tests. Both matched
Git across 431 files and a fresh export byte for byte, SHA-256
`105114233e1c430734cf49f18758ba7da3e91b80ae273297cd4ab48b56dcf9bd`.
Comparing the original rules and device sets from both extracts
reproduced the [previous CLI output](#can-the-discovery-revision-be-reproduced-offline),
SHA-256 `64dbd7fccab6890f58dd787b90369d950cdeb11e372a64f2b963b304407adaba`.
No archive was published. Neither the example sets nor the browser
checks demonstrate verified independent owners or live savings.

## Which check failed during release rehearsal?

The [first minimum-runtime failure](#can-the-review-tab-be-reproduced-offline)
at `3a24d59` remains unexplained. At `ca48665` the verifier named only
the step. Its own stack could include a local path. We induced failures
with synthetic private markers in test names, errors and output.

Across Node 22.19 and 26.15, both TAP and spec identified the tracked
source coordinates for unit, CLI, browser and previous-host tests
(16/16, 81–114 ms each). Untracked paths and private markers stayed
out of diagnostics. Incomplete and skipped summaries still failed.
We then ran the archive command in a disposable Git project.

| Verifier | Node | Browser failure ms | Rollback failure ms | Locations | Private or local path markers |
| --- | --- | ---: | ---: | ---: | ---: |
| Baseline | 26 | 1043 | 961 | 0/2 | 2/2 |
| Baseline | 22 | 1079 | 948 | 0/2 | 2/2 |
| Initial change | 26 | 850 | 948 | 2/2 | 0/2 |
| Initial change | 22 | 867 | 969 | 0/2 | 0/2 |
| Canonical temporary directory | 26 | 1049 | 949 | 2/2 | 0/2 |
| Canonical temporary directory | 22 | 1065 | 945 | 2/2 | 0/2 |

Node 22 reported the resolved macOS temporary path. Canonicalizing
the root before launching the tests restored both locations while
retaining exact path checks. All 12 runs exited one within 15 seconds
and produced no candidate. These were offline failure controls with
no live requests or verified user deliveries. Cost per delivery is
undefined.

## Can a visitor follow disagreement before connecting?

At `946a39e` the default desk could add a sample member or open client
setup. A visitor could not inspect a challenge before admitting a
member from the map. We added two rules-only timelines in a separate
viewer. The dashboard receives just the public actor, type, message
and scope for those simulations.

| Chrome interaction | Elapsed ms | Desk writes | Model calls |
| --- | ---: | ---: | ---: |
| English 1280 px, automatic playback | 4387 | 0 | 0 |
| Chinese 320 px, reduced motion | 1191 | 0 | 0 |

Both [browser checks](../../test/e2e/desk.test.ts) passed on their first
run within 30 seconds. Both saw Mira challenge the original claim,
Kai revise it and Ren stay silent. Rewinding hid the challenge and
Jules's later action. The second branch ended with Sol's question and
an unresolved receipt. No outside requests occurred. Escape restored
focus and the connection form remained available.

The initial screenshot pass reused a page fragment and retained
Chinese for some English captures. A new document and an explicit
language check covered both languages at 320, 390, 581, 781, 820,
901, 1280 and 1360 px. The controls and document fit horizontally.
A [separate 320 px check](../../test/e2e/rehearsal.ts) selected the
simulated Jules and then connected an MCP test client with that name.
The viewer closed, the count stayed zero and the client could not
read until approved. The check passed in 4322 ms.

These are interface checks on one Mac. Both timelines use a simulated
receiver and rules. No independently verified user deliveries or
inference charges were observed. Cost per delivery and the effect on
visitor comprehension remain unknown.

The first Node 26 archive at `883f17b` stopped in the browser suite.
The diagnostic identified `test/e2e/desk.test.ts:352:1`. A focused
run reproduced the failed assertion in 3557 ms. It still selected
the old styling class after the final disconnect. Requiring the
visible setup button itself to hold focus passed at 1280 and 390 px
in 4989 ms total. The two simulated confirmations at each width
made zero classifier requests. No candidate came from the failed
run. The earlier failure at `3a24d59` remains unexplained.

## Can two local estimates prove two charges?

We gave two isolated [usage meters](../../scripts/desk-usage.ts)
a synthetic ZCode export. A single attempt with one matching row
priced at USD 0.00023. Both meters saw that same amount with distinct
responses and with **one shared response and one row**. A duplicate
row removed the affected estimate. A missing reply or unrelated row
left the second estimate unknown. Summing two local totals could
therefore count the same row twice.

We then changed route and inference fields in memory on ten scripted
device cases, leaving the recorded outcomes, durations and orders
intact. Both Node runs (26 in 17 ms, 22 in 21 ms) preserved ten
shared cases against rules, four fixture deliveries and twelve missing
checks. All ten device prices and the cost per delivery stayed unknown.
Both rejected ten inserted amounts, ten claimed matches and one
unsubstantiated review. The offline reader repeated all 21 rejections
in English at 1280 px (433 ms) and Chinese at 320 px (325 ms). After
each rejection the previous results were gone. Neither page made
a post-load request. No owner account, live inference or independent
delivery was involved.

## Can the agent viewer be reproduced offline?

The first Node 26 archive on `d31249d` stopped in the private folder
browser test (`test/e2e/owner-folder.test.ts:10:1`). The diagnostic
identifies the case but cannot isolate the failing exchange. All seven
tests in the file passed separately in 78,506 ms. The nine scenarios
in the named case took 47,515 ms. No test, deadline or source change
preceded the next attempt. Its initial failure remains unexplained.

| Node | Install ms | Acceptance ms | Rollback ms | Acceptance counts | Rollback |
| --- | ---: | ---: | ---: | --- | --- |
| 26.15.0 | 1959 | 206924 | 350 | 486 + 41 + 45 | 4 |
| 22.19.0 | 1636 | 205880 | 445 | 486 + 41 + 45 | 4 |

Both successful exports on one Mac matched Git across 432 files, with
no skipped checks. Each matched a fresh archive of `d31249d` with
SHA-256 `1a944147f68d80edc5bdc78c5fd1c5174fc9c0ea097b445622b1a0e374e529be`.
The extracted rules and scripted-device comparisons both reproduced
`64dbd7fccab6890f58dd787b90369d950cdeb11e372a64f2b963b304407adaba`.
Ten shared cases, no repeated sets and no recorded owner review
matched the previous comparison. Existing simulated observations do
not count as new deliveries. No live inference or billing was tested.

On the local Chinese preview, both 1440 and 390 px layouts opened
the replay, reached Mira's challenge and returned to the separate
rehearsal and client setup dialogs without changing room state.

## Can a second writer replace a pending approval?

At `fb8ea96` the [signer](../../web/owner-folder.ts) checked for an
occupied destination before opening a stream. Another Chrome tab in
the same disposable profile could fill the placeholder while the
approval was staged. Both signers then overwrote the competing data.
This is a separate reproducible failure. Its relation to the earlier
archive failure is unknown.

The first two setup attempts failed before creating the second tab.
The test runner's single-page contexts did not support another tab.
Explicit contexts retained separate storage per participant and
allowed a competing writer in just the signer's context.

| [Isolated check](../../test/e2e/owner-folder.test.ts) | Owner | Wall ms | Existing data preserved | Manual reply ms | Checks observed | Verified drafts |
| --- | --- | ---: | --- | ---: | ---: | ---: |
| Original | Mira | 4222 | No | Unknown | 0 | 0 |
| Original | Jules | 4255 | No | Unknown | 0 | 0 |
| Destination rechecked | Mira | 6418 | Yes | 88 | 2 | 1 |
| Destination rechecked | Jules | 5779 | Yes | 99 | 2 | 1 |
| Rechecked under browser concurrency | Mira | 5987 | Yes | 106 | 2 | 1 |
| Rechecked under browser concurrency | Jules | 5516 | Yes | 95 | 2 | 1 |

The two baseline rooms stopped at the failed preservation assertion
with two checks missing each. No later delivery was measured. In the
four corrected rooms the stream aborted. The other folder remained
connected. Manual time includes introducing the competing write.
The original signature and deadline survived. No test launched
before manual submission. All eight approved browser checks ran once,
with zero missing checks. Each final report used rules, no inference
and USD 0 in model charges per fixture delivery. The two setup
failures have no delivery denominator.

These are isolated Chrome profiles on one Mac. An operator still
needs a trusted pair of private folders. Entry identity, size and
owner checks are separate from commit. A change after the relevant
check, a sync provider's conflict handling and physical separation
of owner devices remain unverified.

## Which folder exchange stopped?

The [concurrent control](../product/evaluation.md#when-a-folder-read-overlaps-a-commit)
ran the desk and folder tests with two browser files active. The
baseline passed 17 tests in 78,495 ms. The nine-exchange group
completed in 46,826 ms. With destination checks the expanded run
passed 19 tests in 91,405 ms and the group in 48,358 ms. Both runs
kept the 90-second group deadline. Each group accepted three drafts
with six launches. The two full-folder cases in each group each
received one confirmation and one dispute. The six interrupted cases
in each group started no checks. These were rule fixtures with zero
model charges, twelve expected missing checks per group and no live
operator review.

A test failure can now report one of nine [fixed labels](../../test/e2e/fixtures/folder-exchanges.ts).
We stopped a disposable Git project at each position with private
markers in the output. Nine Node 26 runs (964–1581 ms each) and nine
Node 22 runs (955–1546 ms each) identified the interrupted exchange
and its predecessor. All 18 exited one, withheld the private markers
and produced no candidate. Both TAP and spec tests rejected malformed
labels, duplicates and labels accompanying an unrelated test. These
controls cannot recover missing details of the original failure.

An empty Chrome file read through an old snapshot still returned
empty after a commit. An old nonempty snapshot raised a read error
after replacement. We held the empty request and answer reads across
both commits. The first Jules room verified both checks and received
both outcomes in 7680 ms. Closing the browser context left that room
active, so the next setup timed out waiting for enrollment before any
new check. Explicitly ending the room between trials let Jules (8700 ms)
and Mira (7544 ms) each verify both checks and receive both outcomes
without a duplicate request. The three successful simulations used
rules, no paid model calls and no missing checks. No empty-read failure
was reproduced.

A malformed answer for Jules (4623 ms) and an envelope addressed to
Jules in Mira's folder (3182 ms) left the original request available
for manual exchange. Each requester retained the other folder and
showed no file contents. Both rooms stopped the probe with two
missing checks, zero deliveries, no inference and undefined cost per
delivery. The 22 separate rehearsal checks passed in 88,235 ms.
All four staged outcome tests with a changed owner committed and
mirrored zero bytes, keeping the peer's dispute intact.

## Can the folder correction be reproduced from source?

Both fresh offline exports of `6df76f6` passed on the first attempt.
All 433 files and the manifest matched Git on macOS 15.2 arm64.
Each archive matched a fresh Git export byte for byte with SHA-256
`c5198f68afdf131bfe97b9b0a2841994eb4096661bdd4e4d9b0c480239599c84`.

| Node | Install ms | Acceptance ms | Rollback ms | Unit + CLI + browser | Prior host |
| --- | ---: | ---: | ---: | --- | --- |
| 26.15.0 | 1721 | 211794 | 365 | 487 + 41 + 47 | 4 |
| 22.19.0 | 1706 | 216355 | 415 | 487 + 41 + 47 | 4 |

The two extracted comparisons reproduced the earlier digest
`64dbd7fccab6890f58dd787b90369d950cdeb11e372a64f2b963b304407adaba`.
Each input group retained ten cases, four verified drafts, twelve
missing checks, eight launches and USD 0 per delivery under rules
or device fixture pricing. No live charges, new deliveries, repeated
packets or independent operator review followed from reprocessing.
Neither successful run resolves the two earlier intermittent failures.

## Can a disconnected signer review an accepted draft?

With installed OpenClaw and Hermes in temporary profiles, the
[interrupted device test](../../test/e2e/device-approval.ts) first
stopped at requester acceptance. We used the scripted provider on
one Mac. The first result with an empty cache was already visible
when the second approval was interrupted. One variant removed or
replaced the signer's owner file. A separate local variant had a
second tab write thirteen unrelated bytes into the pending answer.
No approval bytes reached the requester through the folder. In the
latter case those thirteen bytes survived. Both variants returned the
original signature after the signer inspected an earlier or truncated
request and a changed deadline.

| Initial interruption at `6df76f6` | Checking member | Handoff ms | Restore ms | Room ms | Verified drafts |
| --- | --- | ---: | ---: | ---: | ---: |
| Owner file lost | Jules | 6 | 28 | 13958 | 1 |
| Owner file replaced | Mira | 11 | 32 | 15365 | 1 |
| Competing answer | Jules | 107 | 31 | 14013 | 1 |
| Competing answer | Mira | 108 | 32 | 15513 | 1 |

Extending the owner-file tests beyond acceptance revealed a gap.
Both requesters still saw the original folder, while the checking
signer had disconnected it. The other owner confirmed. Neither
requester could display the checking owner's receipt within three
seconds. Both runs failed the return check (22,176 and 22,497 ms
including cleanup) despite reaching acceptance. They did not save
a final report.

After the change, an accepted room with a pending review permits the
requester to switch that member to manual review. A signer can do so
after verifying the accepted version. The first installed retest took
25 and 24 ms to expose the original receipts for the owner-file cases
and 24 and 33 ms for the competing writes, in forward and reverse
order respectively. All four rooms retained one confirmation and
one dispute, four scripted decisions, two verified checks and one
acceptance. The regular device simulation also passed once in 12,027 ms.

A repeat-Enter probe first timed out waiting for acceptance after
both launches during an overlapping installed test (26,033 ms).
The cause is unknown. On an isolated repeat the first implementation
focused the confirmation button. An extra Enter signed a confirmation
in the simulated tab (12,319 ms including cleanup). Focusing the
read-only receipt prevented this. The [keyboard check](../../test/e2e/owner-device.test.ts)
then allowed an explicit dispute in 11,798 ms with no missing check.

| Final interruption | Checking member | Handoff ms | Restore ms | Room ms | Manual receipt ms |
| --- | --- | ---: | ---: | ---: | ---: |
| Owner file lost | Jules | 11 | 26 | 14978 | 13 |
| Owner file replaced | Mira | 11 | 27 | 16261 | 34 |
| Competing answer | Jules | 97 | 29 | 15543 | 10 |
| Competing answer | Mira | 135 | 29 | 18586 | 33 |

Manual receipt time starts at the requester's switch after the peer
confirmed and ends when the original receipt is available to copy.
It excludes human transfer time. All four final rooms had four
scripted decisions, two checks, one verified delivery, no missing
check and no repeat approval. Each retained one confirmation and one
unresolved dispute. The device fixture reports USD 0 per verified
delivery. These tests used temporary profiles on one Mac. Independent
owners, real folder synchronization and live costs remain unmeasured.

## Can the device review be reproduced offline?

Both archives of `874926e` passed on the first attempt on the same
macOS arm64 machine. Each matched a fresh export and all 433 paths
at SHA-256 `0cefe19f83032677a091097593d44bbf97ee86fb0f2a9570187f7ca5eacf7a87`.

| Node | Install ms | Acceptance ms | Rollback ms | Unit + CLI + browser | Prior host |
| --- | ---: | ---: | ---: | --- | --- |
| 26.15.0 | 1590 | 210002 | 366 | 487 + 41 + 47 | 4 |
| 22.19.0 | 1605 | 215269 | 395 | 487 + 41 + 47 | 4 |

Both extracted comparisons reproduced
`64dbd7fccab6890f58dd787b90369d950cdeb11e372a64f2b963b304407adaba`.
Each group still had four verified drafts and twelve missing checks
across ten cases. Reprocessing made no new inference or delivery and
does not resolve the disputes in the separate installed rehearsals.

## Can a visitor trace a public reply on the map?

Against `874926e` the [browser checks](../../test/e2e/desk.test.ts)
found no connection from Mira to Kai's initial draft at event seven
in either viewport. The corrected viewer draws the connection, shows
the earlier statement and moves the time control back to that event
on activation. The same interaction links the counteroffer to its
invitation. A visitor can start directly at the objection or watch
the full exchange. Selecting a silent member clears the quote.

| Chrome viewport | Missing arc ms | First pass ms | Older action retest ms |
| --- | ---: | ---: | ---: |
| 1280 px, English | 4748 | 4999 | 5229 |
| 320 px, Chinese, reduced motion | 690 | 1209 | 1216 |

Times include cleanup. The last checks selected Mira after Kai's
revision. The quote still pointed to v1. Rewinding to v1 hid the
challenge and the later revision. No membership changed, no model
ran and no verified delivery or external check was expected. A
separate incoming pairing interrupted the viewer without granting
access in 4696 ms. These two scripted stories establish no live
relationship or private intent.

## Can the public reply viewer be reproduced offline?

The two offline exports of `c4a7ec8` passed on the first attempt on
macOS 15.2 arm64. The 433 paths matched Git and the archives matched
a fresh export at SHA-256
`16aa9400d8ef95c2c2fb81e2e888cfca808455ac17168c5520dbbe44eaa589cf`.

| Node | Install ms | Acceptance ms | Rollback ms | Unit + CLI + browser | Prior host |
| --- | ---: | ---: | ---: | --- | --- |
| 26.15.0 | 1654 | 209320 | 394 | 487 + 41 + 47 | 4 |
| 22.19.0 | 1624 | 218030 | 407 | 487 + 41 + 47 | 4 |

Both extracted ten-case comparisons matched
`64dbd7fccab6890f58dd787b90369d950cdeb11e372a64f2b963b304407adaba`.
Each retained four verified drafts, twelve missing checks and
eight launches per group under the original rules or device fixture
pricing of USD 0 per verified draft. The export and comparison made
no live inference or new delivery.

In the running scripted preview the Chinese desktop and mobile views
both opened the objection at event seven, rewound to event four,
opened the rehearsal and exposed setup without a write. A separate
Chrome layout probe inspected the objection and revision at widths
320, 390, 580, 600, 768, 960, 1280 and 1440 px in each language.
All 32 checks found a visible arc, a quote within the dialog width,
no horizontal overflow and no overlapping avatars. The Chinese
pass took 725 ms and the English pass 547 ms. These are simulated
viewports on one Mac. The two previous archive failures and the
overlapping acceptance timeout remain unexplained.

## Can a connected signer recover a delayed final receipt?

The [delayed receipt test](../../test/e2e/fixtures/device-pages.ts)
kept both manifests valid. The requester committed both outcomes.
The browser mirror withheld one copy and delivered the other normally.
At `1a369a3` every room reached acceptance and the peer confirmed.
The requester could display a private receipt but the original device
tab had no way to enter it. All four three-second entry checks failed.
The four decisions and two checks in each room had already run. The
failed runs did not save a report.

| Waiting signer | Baseline failure ms | Browser open / verify ms | Installed open / verify ms | Installed room ms |
| --- | ---: | ---: | ---: | ---: |
| Mira drafting | 15473 | 15 / 11 | 23 / 10 | 17342 |
| Jules checking | 14416 | 32 / 9 | 31 / 9 | 17477 |
| Jules drafting | 13126 | 41 / 7 | 25 / 31 | 20045 |
| Mira checking | 14399 | 32 / 10 | 33 / 10 | 19024 |

The baseline includes cleanup. Opening measures time to the input.
Verification includes pasting the receipt, pressing Enter and reaching
the read-only version. Browser room times before cleanup were 12,035,
10,667, 10,199 and 10,740 ms respectively. All eight corrected rooms
rejected the other member's genuine receipt, a truncated receipt and
an earlier check request. The original check signature remained
available on the checker. Releasing the delayed file after the dispute
did not replace the review. Each report retained one peer confirmation
and one unresolved dispute, four decisions, two checks, one verified
delivery and zero missing checks. The device fixture reports USD 0 per
verified draft. Installed OpenClaw and Hermes ran scripted choices on
one Mac in temporary profiles. These are neither independent owner
observations nor a measurement of actual file synchronization.

Four more simulated rooms rejected a malformed receipt while both
draft decisions were pending. The first decision then returned. The
second deadline stayed unchanged. Withdrawal took 1,302 to 1,306 ms.
Each room cancelled one choice and stopped with zero launches, two
missing checks, USD 0 fixture inference and no verified delivery.
Unit cost is undefined. Total times before cleanup were 6,701, 6,751,
6,255 and 6,313 ms.

When the folder delivered while the manual form had focus, both
initial keyboard tests lost the focus target (13,956 and 13,003 ms
including cleanup). The corrected view moves focus to the verified
text if the owner was using that form. It keeps the automatic route
when the folder wins. Repeated Enter signed nothing.

| Final retest | Browser room ms | Installed room ms | Browser open / verify ms | Installed open / verify ms |
| --- | ---: | ---: | ---: | ---: |
| Folder first, Mira drafting | 11006 | 19686 | automatic | automatic |
| Folder first, Jules drafting | 10897 | 20111 | automatic | automatic |
| Mira drafting, delayed | 10673 | 19038 | 23 / 11 | 25 / 12 |
| Jules checking, delayed | 10701 | 21173 | 36 / 8 | 33 / 8 |
| Jules drafting, delayed | 10728 | 21712 | 16 / 34 | 37 / 28 |
| Mira checking, delayed | 12073 | 21801 | 33 / 13 | 34 / 12 |

All twelve final rooms passed with four scripted decisions, two
launches, no missing check, one verified draft and USD 0 per delivery
under device fixture pricing. Four folder-first rooms sent no review.
The eight delayed rooms kept one confirmation and one dispute each.
The no-inference mixed plan still listed ZCode GLM-5.3-Flash and
reported no positive Jev rate. A hypothetical seven-request limit
was one short. Neither provider's upstream access was tested.

## Can a repeated configuration hide inside a different packet?

At `684f0b5` we placed the reversed ten rules observations beside
the ten device observations and compared the mixed packet with
the original rules packet. The CLI passed both file orders in
77 and 67 ms. It showed three complete groups with no whole packet
repeated. The browser showed 10/10 in English and Chinese. The
[comparison test](../../test/owner-field.test.ts) and both offline
browser tests failed the new expectation in 1,182, 1,727 and 995 ms.

Comparing observations within each configuration identified packet
one as the source of the third group in either order. The CLI
returned a nonzero status in 67 and 63 ms on Node 26 and 82 and
67 ms on Node 22. All thirty entries remained visible. Each group
still recorded four verified drafts, twelve missing checks and
USD 0 per verified draft under rules or device fixture pricing.
No additional room ran. The ten covered cases remained visible but
the combined evidence no longer passed coverage.

The three focused tests passed in 3,665 ms on Node 26 and 3,757 ms
on Node 22. They included a reordered priced fixture, nested field
reordering, different occurrence counts and a one-millisecond change.
Both languages identified the repeated device group in either order
without a request after loading the viewer. The ordinary rules and
device comparison remained byte-identical on both runtimes. No
pricing, identity or partial-overlap conclusion follows from this test.

## Do the delayed receipt and comparison archives match?

Both offline installations of `33522bd` passed on the first attempt
on the same Mac. Git and both extracted manifests agreed on 433 paths.
The compressed bytes matched a fresh export with SHA-256
`7655bf61b7060840ce7693f664ec7f835958b9429f8177d569a30e7be4f55f89`.

| Node | Install ms | Acceptance ms | Rollback ms | Unit + CLI + browser | Prior host |
| --- | ---: | ---: | ---: | --- | --- |
| 26.15.0 | 1770 | 228419 | 380 | 487 + 41 + 51 | 4 |
| 22.19.0 | 1728 | 232544 | 444 | 487 + 41 + 51 | 4 |

Both extracted CLI comparisons reproduced the prior ten-case result
`64dbd7fccab6890f58dd787b90369d950cdeb11e372a64f2b963b304407adaba`.
Each group retained four verified deliveries, twelve missing checks
and USD 0 per delivery at rules or fixture prices. Both rejected the
mixed packet containing an earlier rules group, identified packet
one and kept the original three groups. Neither charged a provider.
The three earlier unexplained timeouts or failures remain open.

## Can installed devices return delayed receipts across Node versions?

We extracted both retained archives of `33522bd` again, checked their
digest and verified the versions of both Node executables. A temporary
copy of the [installation fixture](../../test/e2e/fixtures/installed-device.ts)
selected the other export for the device application and the other
Node executable for its service. The applications remained unchanged.
The two exports reused the same local dependency installation.
Chrome used three browser profiles. The installed OpenClaw and Hermes
clients answered scripted questions in disposable profiles on this Mac.

| Delayed receipt | Node 26 host / 22 devices, room ms | Open / verify ms | Node 22 host / 26 devices, room ms | Open / verify ms |
| --- | ---: | ---: | ---: | ---: |
| Mira drafting | 22276 | 23 / 8 | 22778 | 15 / 11 |
| Jules checking | 20745 | 37 / 8 | 19842 | 36 / 12 |
| Jules drafting | 24401 | 16 / 9 | 21193 | 29 / 40 |
| Mira checking | 24413 | 34 / 34 | 21846 | 32 / 10 |

All eight rooms passed on the first attempt. Each retained one
confirmation and one unresolved dispute after one manual return and
one automatic return. Each ran four scripted decisions and two
browser checks, with one verified draft and zero missing checks.
Device fixture inference was USD 0 per verified draft. Timings include
automated browser interaction and exclude cleanup. This tests service
interoperability between Node versions on one Mac. Independent
provisioning, network folder delivery and live prices remain untested.

## What falls outside the ten cases?

At `a7b9540` the [offline reader](../../web/review.ts) and two CLI
tests could count the extra attempts but could not show them
individually. All four checks failed in 4,094 ms. One configuration
contained ten matched cases plus an interrupted check, a cancelled
choice and a disputed delivery with two extra status reads. The
display still showed all ten cases with five verified drafts in
thirteen rooms and sixteen missing checks overall.

The next run passed both languages and the comparison test. The
single-group CLI test wrote its report into the input directory.
The following run correctly rejected that extra directory. Keeping
the test downloads separate from its output fixed the setup. All
four tests then passed in 7,046 ms. The reader retained a missing
enrollment order and unknown cost without inferring a signer or
a zero charge. Replacing the files cleared the previous details.

We next ran installed OpenClaw and Hermes in temporary profiles on
one Mac. Both used a scripted provider. The [exercise](../../test/e2e/device-field.ts)
dropped a result after Chrome completed the second check, withheld
a signed choice until withdrawal or dropped the final approval
response and read status before acceptance. The first run passed
five of six cases in 74,776 ms. With Mira first, withdrawal cancelled
both choices while the test expected one. Both devices had been
asked, neither check launched and the case failed at 13,429 ms.
The five other reports had two verified drafts, four missing checks
and two disputes. No six-room packet was saved.

The corrected control waits until the requester shows only the held
choice outstanding. It keeps the original sixty-second limit including
cleanup. The [six saved outcomes](2026-12-29-device-interruptions.json)
used Node 26.15.0. Their position follows the completion order in
this configuration.

| Position | First member | Event | Room ms | Missing checks | Verified drafts | Disputes |
| ---: | --- | --- | ---: | ---: | ---: | ---: |
| 1 | Mira | Withdrawal during a choice | 9123 | 2 | 0 | 0 |
| 2 | Mira | Second result interrupted | 15683 | 1 | 0 | 0 |
| 3 | Mira | Read after both checks | 17812 | 0 | 1 | 1 |
| 4 | Jules | Second result interrupted | 19372 | 1 | 0 | 0 |
| 5 | Jules | Withdrawal during a choice | 8897 | 2 | 0 | 0 |
| 6 | Jules | Read after both checks | 17281 | 0 | 1 | 1 |

The six rooms totaled 88,168 ms. Two ran at once and the suite took
68,599 ms. There were twenty scripted choices and eight launches.
Each accepted draft retained a confirmation and an unresolved dispute.
Device fixture inference was USD 0 per verified delivery. The two
unconfirmed second launches remain unresolved. Neither launch was
retried. All six records remained outside the ten comparison slots.
A comparison with the standard rules packet exited nonzero with no
shared cases. The ordinary rules and device result was unchanged.

The new example switch and both languages passed four focused
checks in 4,603 ms. The first layout sweep found horizontal overflow
at 960 px. The decorative star field exceeded the viewport by 2 to
12 px at five widths per language. Reducing its horizontal extension
passed all 34 combinations from 320 through 1360 px. The direct
example, alternate view and clear action worked offline at 320,
390, 960 and 1360 px.

On Node 22.19.0 the first run stopped after five completed cases
(27,189, 18,610, 27,049, 31,705 and 13,311 ms). No result for the
last read or complete packet survived the interruption. A fresh run
passed all six in 75,450 ms. The rooms totaled 97,729 ms with the same
twenty choices, eight launches, six missing checks, two disputed
verified drafts and USD 0 fixture cost per delivery. Neither runtime
used independent owners or generated a model charge. The final
four focused checks passed in 3,970 ms.

A planning check listed GLM-5.3-Flash through Magpie. Jev still
lacked a matched positive rate. Seven remaining integration calls
could not cover the minimum eight Jev calls in the mixed plan.
The plan did not make an inference request.

## Can both archives replay the interruptions?

At `2586120` the first Node 26 acceptance failed in the
[mobile desk cache test](../../test/e2e/desk.test.ts). The diagnostic
identified the test only. Three isolated runs in a fresh export
passed in 8,954, 8,838 and 9,244 ms of test time. The second archive
attempt reached the 300,000 ms limit in the browser suite. Neither
attempt reached rollback. We could not establish either cause.
Node 22 then passed on its first attempt and Node 26 passed on its
third, without changing code, deadlines or browser concurrency.

| Node | Install ms | Acceptance ms | Rollback ms | Unit + CLI + browser | Prior host |
| --- | ---: | ---: | ---: | --- | --- |
| 22.19.0 | 1572 | 291074 | 422 | 487 + 41 + 51 | 4 |
| 26.15.0 | 2190 | 225037 | 363 | 487 + 41 + 51 | 4 |

Both archives matched all 434 Git paths and a fresh export with
SHA-256 `b3ec8edb1a0a75724587a3f1078b655d8b598dacf9b2d5bc1834f08538545ece`.
The same Mac ran both checks. The smaller margin was 8,926 ms.

In each extraction the CLI reproduced the ten-case comparison
`64dbd7fccab6890f58dd787b90369d950cdeb11e372a64f2b963b304407adaba`.
Comparing the six interruptions alone with the rules set returned
exit code 1, no shared cases and the same report on both runtimes
(`13acecdcd47dd6df8b11e9b2d71dbb381640bbfb50351a8542d91449dd9c8fa9`).

For a separate in-memory check we placed each complete six-room
recording before and after the ten installed device cases. All four
combinations per runtime kept ten shared slots and flagged incomplete
coverage. The six extra rows occupied positions 1–6 or 11–16.
Each combined device group retained 16 rooms, six verified drafts,
two disputes, 18 missing checks, 16 launches and USD 0 per delivery
at fixture prices. Total recorded room time was 455,442 ms with
the Node 26 recording and 465,003 ms with the Node 22 recording.
These are replays of existing observations. No new room, human
review or provider charge resulted.

## What does a cancelled model request cost?

At `602516e` the two [offline reader checks](../../test/e2e/owners-web.test.ts)
could show unknown cost but could not explain undisclosed device
usage. All four new room checks first rejected the in-memory object.
It still had an undefined failure field. Using the same JSON round
trip as the download exposed the intended failure in all four cases
in 895 ms. The comparison had no usage details. The old export also
wrote the same zero before a lookup and after finding no matches.

The [room controls](../../test/owner-room.test.ts) now preserve lookup
status for submitted requests. Each of the following four signed
withdrawals stopped both decisions in 1 ms, with no browser launch,
two missing checks and no delivery. Both synthetic owners used the
same process. The fixture ignored cancellation and answered late.

| First signer | Requests | Room ms | Lookups | Final fixture estimate USD |
| --- | ---: | ---: | ---: | ---: |
| Mira | 0 | 127 | 0 | Unknown |
| Mira | 2 | 111 | 4 | 0.002 |
| Jules | 0 | 107 | 0 | Unknown |
| Jules | 2 | 99 | 4 | 0.002 |

For each two-request room we checked snapshots before and during a
lookup, after an unavailable export, then with zero, one and two
matches. Only the last snapshot had an estimate at USD 0.001 per
fixture row. The unit cost remained unknown throughout. No new
decisions were made. Changing only the lookup status still counted
as the same observations. The four controls, comparison and both
reader checks passed in 3,923 ms. Both languages fit at 17 widths
from 320 to 1360 px. No request left the offline reader.

The active requester page also omitted the zero-request explanation
on withdrawal at 694 ms. The three other submission controls passed.
After showing the stopped state, all four cases passed. The withdrawal
took 705 ms, with two cancellations, zero lookups, two missing checks,
no delivery and an unknown total in both languages.

The [installed exercise](../../scripts/verify-owner-models.ts) ran twice
on one Mac with OpenClaw and Hermes, Chrome signing tabs and a local
scripted gateway. The stop, disconnection and receipt verification
times were 11, 182 and 28 ms in the first run and 21, 259 and 43 ms
in the second. Room times were 2,272 and 2,593 ms. Each run cancelled
two submitted requests, disconnected both, launched no checks, missed
both checks and produced no delivery. The second also opened the
before and after downloads in an offline 390 px tab. It showed the
unchecked state followed by zero matches out of two requests. Cost
and cost per delivery remained unknown. Neither fixture contacted
a paid provider. The separate no-inference plan still listed the
ZCode route, lacked a positive Jev rate and needed eight Jev calls
against seven remaining integration requests.

## Is there a private reporting route?

On 2026-12-29 the Egen Swarm repository still returned disabled for
private vulnerability reporting. With maintainer authorization we
enabled that one setting. The [GitHub endpoint](https://docs.github.com/en/rest/repos/repos#enable-private-vulnerability-reporting-for-a-repository)
returned HTTP 204. Two subsequent reads returned enabled. The
[public security page](https://github.com/sarihuangshanrong/egen-swarm/security)
returned HTTP 200 with a link to the private reporting form. A
signed-out GET to that link redirected to GitHub sign-in with the
form as the return destination. We sent no report and did not test
notification delivery. Recheck availability at release.

## Can both archives account for cancelled usage?

On the same Mac, both fresh exports of `2573b2b` passed on the first
attempt. They matched all 434 tracked paths and a fresh Git export
with SHA-256 `ba4586b4f99e021d0769963464553fb8cf6be0c10c5782d1378da657e0678032`.

| Node | Install ms | Acceptance ms | Rollback ms | Unit + CLI + browser | Prior host |
| --- | ---: | ---: | ---: | --- | --- |
| 22.19.0 | 1523 | 219187 | 391 | 491 + 41 + 52 | 4 |
| 26.15.0 | 1466 | 210375 | 351 | 491 + 41 + 52 | 4 |

The ten-case CLI result stayed byte-identical to the [previous
matrix](#can-both-archives-replay-the-interruptions) on both runtimes.
The comparison with the six interruptions still exited 1 with no
shared cases. Its only change was the new usage projection, with
report SHA-256 `e9038070a893fb7f585f9bd16d9674a08894ee269c21b7812ca19eaeb99761bc`.
The four combinations of the existing recordings and their positions
remained unchanged on each runtime.

In a new extraction on Node 22.19.0 the installed withdrawal and
offline 390 px reader passed in 4,429 ms. The room ran for 3,001 ms.
Stopping took 10 ms, disconnection of both requests completed by
244 ms and receipt verification took 34 ms. Both scripted requests
were cancelled. Neither matched a usage row. Neither browser check
started, leaving two missing checks and no delivery. The total and
cost per delivery were unknown. No live provider or second operator
participated. Passing this matrix does not resolve the earlier
intermittent failures.

## Can a clean installation reproduce the revision review?

**2026-12-29 · Offline source rehearsal at `1197d40`.**
Two fresh Git exports each contained 441 paths and matched a third
export byte for byte. The SHA-256 digest was
`87673df2e70cac04fa73487ef92d6c3995b2c42ca57b50041ad72aa4e208bb17`.
The [reproduction matrix](../release-readiness.md#reproduction-matrix)
covers one Mac. No model calls or live owner sessions were required.

| Node.js | Offline install ms | Acceptance ms | Prior host ms | Passed |
| --- | ---: | ---: | ---: | --- |
| 22.19.0 | 1,483 | 219,702 | 395 | 492 unit and integration, 41 CLI, 52 browser, 4 rollback |
| 26.15.0 | 1,539 | 214,855 | 343 | 492 unit and integration, 41 CLI, 52 browser, 4 rollback |

Both extracted archives matched the earlier complete and interrupted
CLI outputs byte for byte. Both counted two idle attempts and eight
shared cases when comparing rules with the ZCode packet. Both
verified all 35 scenario mappings, the full transfer run and the stale
reference controls. Earlier interrupted runs remained ineligible.
The maximum elapsed step left 80,298 ms of the five-minute deadline.
The source rehearsal establishes no independent owner, human reading
result or release approval.

## Can a requester explain the revision?

**2026-12-29 · Public fixture actions and local Chrome.**
The first ZCode reader listed two challenges, check references and
costs. It omitted the original claim and why the wording changed.
Three browser checks failed in 16,218 ms. The new
[decision view](../../web/decision.ts) puts the first draft, both
tests, the peer challenge and the changed condition together. The
local requester sees them before acceptance. The recording opens from
the desk or requester tab. A reader can switch writers or inspect
an attempt that never reached review.

In a scripted control the peer waited, the writer tested first use,
and the peer challenged the draft. Inferring every check from the
writer or enrollment order would misattribute the first test.
An initial attempt to read the final holder also failed. A completed
operation removes the holder. That recovery room took 8,054 ms,
made five scripted requests and completed both checks. Its export
lacked the attribution. Reading the two public dispatch events
preserved the different contributors on retest in 9,341 ms with
the same five requests and both checks. Each scripted delivery
cost USD 0.005 at the artificial rate. The reader leaves older
exports anonymous and flags a disputed local decision.

The first UI retest found two incorrect expectations about the
position of a receipt label and capitalization. Checking the
visible order and status passed all three exercises in 38,318 ms,
including two off-network tabs. Two desk entry checks, a real
browser cache check and the export validator passed in 16,056 ms.
After including all ten attempts, both reader tests and the CLI
comparison passed in 4,252 ms. Both languages fit 17 widths from
320 to 1360 px with zero network requests after load. These tests
do not measure comprehension. A separate offline HTML check with
networking disabled before load displayed the changed condition within
the first 401 px of a 390 px phone in both languages. At 1360 px the
condition was within the first 487 px. Switching to the unfilled
opening cleared the sentence in both cases.
The [first-time reader exercise](../acceptance.md#what-a-first-time-requester-should-be-able-to-explain)
remains open.

## Did the installed agents change the sentence?

**2026-12-29 · Real ZCode choices on one Mac.**
[Ten automated rooms](2026-12-29-zcode-rooms.json) used installed
OpenClaw and Hermes clients with Magpie GLM-5.3-Flash. Each client
could offer or wait. The release claim, challenge, revision, signer
actions and requester acceptance were scripted. Chrome performed
the checks on a synthetic app. No personal conversation, outside
publication, human vote or independent operator assessment was used.

| Planned case | First to join | Outcome | Room ms | Requests matched | Gateway USD |
| --- | --- | --- | ---: | ---: | ---: |
| Direct | Mira | Jules tested twice and challenged Mira's first draft | 36,532 | 4/4 | 0.000693 |
| Direct | Jules | Mira tested twice and challenged Jules's first draft | 25,712 | 4/4 | 0.000412 |
| Recovery | Mira | No volunteer for first use | 27,336 | 4/4 | 0.000503 |
| Recovery | Jules | No volunteer for first use | 38,008 | 4/4 | 0.000747 |
| Withdrawal | Mira | Stopped before launch | 31,076 | 4/4 | 0.000654 |
| Withdrawal | Jules | Stopped before launch | 25,114 | 3/3 | 0.000568 |
| Denial | Mira | Stopped before launch | 13,361 | 3/3 | 0.000312 |
| Denial | Jules | Stopped before launch | 30,825 | 4/4 | 0.000580 |
| Expiry | Mira | Two-minute window closed | 146,781 | 4/4 | 0.000429 |
| Expiry | Jules | Two-minute window closed | 138,553 | 3/3 | 0.000322 |

The initial cached launch could not establish first use. The two
direct rooms each produced a failed fresh launch, a successful
launch after online setup, a qualified second sentence and two
automated signed confirmations. Their mean estimate was USD 0.0005525
per verified draft. The two recovery attempts stalled even after
one public clarification and never had a response to discard.
No replacement trial was substituted. The [earlier idle room](#did-the-installed-clients-fill-every-opening)
also remains separate. The six intentional stops started no checks.
Four withdrawal or denial receipts verified in 30 to 46 ms.
Two real approval windows expired without a launch.

All ten attempts together took 513,298 room ms. Eight cases matched
their planned branch. Four checks ran and 16 were missing, including
12 intentional omissions. All 37 submissions had gateway estimates,
USD 0.005220 in total or USD 0.002610 per verified delivery when
including the stops and incomplete attempts. These estimates exclude
labor, installed clients and hardware. The two direct rows were
enriched from the original public claim logs and the validated peer
challenge. Subsequent exports read dispatch and challenge events.
No identity or private message is in the packet.

Two separate installed controls with a scripted wait reached review
in 8,671 and 8,842 room ms. Each used five fixture requests, two
checks and USD 0.005 per delivery. The recovered control is described
above. Withdrawal, denial and expiry controls took 6,397, 5,609 and
126,340 ms. Each had four fixture attempts at USD 0.001 each, two
missing checks, zero launches and no delivery price.

## Can a second export look like a second collaboration?

At `42ffaff` the offline reader and CLI treated an unpriced snapshot
and the same ten rooms after matching as separate evidence. Three
checks failed in 4,376 ms. The comparison now disregards changes to
lookup status, matches and estimates when identifying possible
copies. It retains the price source, submissions, timings and all
original rows. No review moves to a new digest. Changed request
counts or durations still distinguish observations. A warning cannot
authenticate the original files.

All three retests passed in 3,866 ms without a provider request.
The fixture contained four deliveries, twelve missing checks and 34
submissions priced at USD 0.001 each. Its estimate was USD 0.0085
per delivery. A corrected total of USD 0.068 and an unpriced snapshot
both remained visible without completing a second independent group.

## Did all transfer judgments finish?

**2026-12-29 · Live Magpie ZCode GLM-5.3-Flash on synthetic claims.**
Keep the [earlier matrix](2026-12-26-growth.json) with its incomplete
Atlas judgment. Each new run used the original case order, reference
key, one request per judgment and a 15-second deadline. No retry,
fallback or Jev request was used.

| Separate run | Requests | Matched | Sum of judgment ms | Known gateway USD | Last result |
| --- | ---: | ---: | ---: | ---: | --- |
| [128 tokens](2026-12-29-growth-zcode-interrupted.json) | 1 | 1 | 2,232 | 0.000065 | Atlas fresh hit the output limit |
| [1024 tokens](2026-12-29-growth-zcode-timeout.json) | 7 | 6 | 49,936 | 0.000983 | Reed lookup timed out |
| [Low effort](2026-12-29-growth-zcode-low.json) | 5 | 4 | 36,272 | 0.000614 | Reed retained timed out |
| [Requested no reasoning](2026-12-29-growth-zcode.json) | 24 | 24 | 40,191 | 0.000870 | All judgments completed |

The first response returned HTTP 200 with 128 output tokens and
no usable judgment. Both deadlines ended at 15,004 ms with gateway
status 499 and unknown cost. The 35 priced requests out of 37 sum
to USD 0.002532. Two unpriced attempts leave the full total unknown.
Counting cached input in addition to input and output reconciled the
gateway token totals. The last run had 24 unique matches, no route
swap, recorded effort of none and a longest judgment of 3,778 ms.
The option is a request to the provider. It cannot verify internal
reasoning behavior.

| Condition | Correct | Missed | Unnecessary | Uncertain | Tokens | Sum ms | USD per correct |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fresh | 3/6 | 0 | 3 | 0 | 849 | 9,841 | 0.00006233 |
| Retained | 6/6 | 0 | 0 | 0 | 897 | 8,697 | 0.00002933 |
| Forgotten | 1/6 | 2 | 3 | 1 | 1,285 | 13,544 | 0.00037000 |
| Direct lookup | 5/6 | 0 | 0 | 1 | 793 | 8,109 | 0.00002740 |

Fifteen of 24 matched the key. Amber lookup was uncertain while the
retained input matched. Fresh and forgotten also differed on identical
inputs. Six tasks and these variations cannot establish a learning
advantage or savings. The [continuity index](../continuity-review.md)
maps 35 scenarios, including stale evidence and founder departure.
The offline controls initially failed two of three checks in 1,593 ms.
After explicit limit and effort handling, all three passed in 6,545 ms.

## Did the specific invitation restore the missing check?

**2026-12-29 · Separate invitation variant.** Both [original recovery
rooms](2026-12-29-zcode-rooms.json) stopped before the fresh launch.
The new question explained that a volunteer requests a single browser
check, that the host performs it after separate approval and that the
agent needs no local tools. Each agent could still wait. The first
targeted test failed in 536 ms. Two tests passed in 1,553 ms after
the invitation and comparison changes. Mixing both invitation types
cannot complete a coverage set.

A scripted wait on the installed clients left the first check to
the writer. That control used five fixture requests, 8,475 room ms,
9,812 wall ms and USD 0.005 in simulated prices for one accepted
draft. The [separate live pair](2026-12-29-specific-recovery.json)
used the same two clients and ZCode route as the earlier stalls.

| First writer | Peer requesting both checks | Room ms | Wall ms | Matched | Gateway USD |
| --- | --- | ---: | ---: | ---: | ---: |
| Mira | Jules | 26,844 | 27,987 | 4/4 | 0.000638 |
| Jules | Mira | 32,915 | 33,985 | 4/4 | 0.000794 |

Both first results were recovered from status after a dropped reply.
Each room launched two checks once, missed none and received two
automated confirmations of its local decision. The two verified
fixture deliveries took 59,759 room ms and USD 0.001432 in Magpie
estimates, or USD 0.000716 per delivery. No customer billing or
independent owner was verified. The draft and challenge remained
scripted. Two observations cannot explain the earlier waits or
establish causation. There are no shared completed case IDs between
these two configurations. The original ten rows remain unchanged.

## What did the two agents actually write?

**2026-12-29 · Public synthetic writing on one Mac.** These are
separate [writing trials](../acceptance.md#checking-saved-outcomes-in-the-browser).
Mira used OpenClaw and Jules used Hermes. Each turn used an isolated
profile and a single public request through Magpie ZCode GLM-5.3-Flash.
The initial cached launch was given. Chrome tested a new installation
and, when reached, a second installation after online setup. Both
checks used a local demo bundle. There was no private conversation,
independent owner, signing request or requester decision.

| First writer and attempt | Last usable contribution | Elapsed ms | Missing checks | Matched | Gateway USD |
| --- | --- | ---: | ---: | ---: | ---: |
| [Mira, original format](2026-12-29-writing-initial.json) | Draft, invalid peer reply | 39,518 | 1 | 2/2 | 0.001227 |
| [Mira, shorter format](2026-12-29-writing-verdict-stop.json) | Revision, final review interrupted | 67,626 | 0 | 4/4 | 0.002181 |
| [Jules, shorter format](2026-12-29-writing-review-stop.json) | Draft, first review interrupted | 47,648 | 1 | 2/2 | 0.001294 |
| [Mira, direct answer](2026-12-29-writing-forward.json) | Jules supported v2 | 16,548 | 0 | 4/4 | 0.000269 |
| [Jules, direct answer](2026-12-29-writing-reverse.json) | Mira supported v2 | 15,681 | 0 | 4/4 | 0.000261 |

The original rejected reply was discarded and its precise error is
unknown. The shorter format gives each action a separate line and
keeps citations in a dedicated field. Both interruptions with low
effort had matched submissions but no usable review. Their causes
remain unknown. The last two trials requested reasoning effort none.
They preserved the same validation and timeouts. Across all attempts
the harness recorded 187,021 ms, eight completed checks, two missing,
16 matched submissions and USD 0.005232 in gateway estimates. Both
endorsed revisions together accounted for USD 0.000530. There were
zero verified deliveries and no cost per verified delivery.

Mira's first sentence accurately described a cache, but gave a new
user no instruction for creating one. Jules objected after the fresh
launch failed. Mira added online setup and kept the failure condition.
In the other order Jules already advised a connection. Mira supported
the draft. The retest let Jules replace general advice with a concrete
setup step. Both agents endorsed the respective revisions. Agreement
does not establish quality or authorize publication. The initial
English line from Jules also uses a stronger qualification than the
Chinese line. The evidence covers the demo cases only.

**Controls and reader checks.** The first installed scripted trial
failed before any submission in 2,627 ms with two missing checks
and unknown price. A focused test reproduced the escaped multiline
prompt mismatch in 97 ms. Checking the actual text field retained
the session checks. Seven tests passed in 102 ms. The two installed
scripted controls took 8,923 and 8,495 ms in opposite orders. Each
had four fixture replies at USD 0.001 each, no missing checks and
zero verified deliveries. The owner-room control rejected a different
sentence even with valid references.

Keyboard checks of all five live records took 2,078 ms at 1280 px
in English and 1,636 ms at 320 px in Chinese. Both compared the
visible text, actors and citations with the records. No unexpected
requests or errors were observed. The standalone HTML also opened offline. Both languages fit 17 widths from
320 to 1360 px across all five records, for 170 layout checks. These are browser checks. The [first-time reader
protocol](../acceptance.md#what-a-first-time-requester-should-be-able-to-explain)
still needs independent observations.

## Can both archives distinguish a review from acceptance?

**2026-12-29 · Offline development checks.** Both macOS arm64
exports of `98fbf5a` matched a fresh export and all 450 Git paths.
Their SHA-256 was
`960e6ce3a94db538f3fb04905650372447ad50ade8dad9ba79d8c846fe8c041c`.
The [prior review](#can-a-clean-installation-reproduce-the-revision-review)
had 441 files. Each step had a five-minute deadline.

| Node | npm | Install ms | Acceptance ms | Rollback ms |
| --- | --- | ---: | ---: | ---: |
| 22.19.0 | 10.9.3 | 1,523 | 215,526 | 408 |
| 26.15.0 | 11.21.3 | 1,611 | 211,481 | 352 |

Both passed 495 unit and integration tests, 41 CLI tests, 52 browser
tests and four previous-host checks. An additional local arithmetic
assertion initially compared the recovery mean to USD 0.000716 by
exact binary equality. The calculation produced 0.0007160000000000001.
With an absolute tolerance below 1e-16 both unpacked copies verified
two separate invitation configurations, two recovered deliveries and
no shared completed case. Both reproduced all five writing trials,
zero verified writing deliveries and the earlier transfer checks.
The two previous CLI comparison outputs remained byte-identical.
The rehearsals used offline fixtures, with no new live submissions.
They do not measure reader comprehension or authorize a release.

## Does the saved room show unfinished work?

**2026-12-29 · Automated two-signer exercise on one Mac.** At
`d6db107` the requester export dropped all four actor slots before
delivery. Withdrawing the writer after v2 also changed the reported
challenge and support to false, even though the public events still
contained the same draft, challenge and revision. A checker withdrawal
kept both flags. The writer and checker controls took 102 and 108 ms.
The corresponding reversed interruptions took 94 and 101 ms. These
four rule-based probes used scripted browser results. Each stopped
without acceptance. Both reverse attempts lacked one confirmed check.
There were no model calls, no inference cost and no unit delivery price.

Two assertions failed at the initial submission in 725 ms, before
either approval. The [report](../../scripts/owner-report.ts) now reads
authorship from the public submission while separately requiring the
current holder for a delivery. A pending approval produces no dispatch
slot. A dispatch can have an initiator even if its result is missing.
The two corrected probes took 99 and 90 ms with two launches each.
Only the reversed attempt lacked the setup result. Four focused tests
passed in 1,313 ms. Neither a stopped revision nor a lost result
counted as a delivery. The [import checks](../../scripts/owner-observations.ts)
reject inconsistent roles, an invented launch and an unverified
acceptance. An older record with no attribution stays anonymous.

**Reader controls.** A new expandable history made the browser test's
panel selector ambiguous. The initial and first corrected runs failed
in both languages. Selecting each panel's own summary fixed the other
affected paths. Offline reads then passed at 1280 px in English in
1,883 ms and 320 px in Chinese in 1,652 ms. Both recorded zero
unexpected requests. Three further checks covered a revision awaiting
review, a withdrawal and a peer objection before a missing receipt.

The first HTML export returned HTTP 400 and its browser download
timed out. The in-memory report included an undefined failure field
that JSON had previously omitted. Omitting that field when absent
allowed the same validator to check both formats. Requests without
a current requester credential and attempts to supply a custom
record were rejected. No change to the signed approval path was
needed.

| Saved browser state | Save and reopen ms | Confirmed checks | Missing checks | Verified deliveries |
| --- | ---: | ---: | ---: | ---: |
| Awaiting requester review | 186 | 2 | 0 | 0 |
| Accepted in the same room | 179 | 2 | 0 | 1 |
| Stopped before launch | 169 | 0 | 2 | 0 |
| Unexpected browser result | 177 | 0 | 2 | 0 |

These four downloads describe three independent fixture rooms within
the [browser suite](../../test/e2e/owners-web.test.ts). Two snapshots
of the same room still describe one delivery. All three rooms used
rules, USD 0 for inference and USD 0 per verified delivery across the
three. The earlier file stayed pending after acceptance. Each download
used one authenticated read with no extra decisions or checks. The
new file tab had no network traffic and switched from English to
Chinese offline. No room credentials, original messages or other
examples were embedded.

**Chrome interruption control.** In two further disposable rooms the
host actually ran the demo app in Chrome. In the first, both launches
completed. Mira's v2 was awaiting review at 1,163 room ms. After Mira
withdrew it remained attributed, supported and unaccepted at 1,219 ms.
In reverse order Jules wrote v1 and Mira requested both checks. The
host interrupted the second result after Chrome returned but before
recording it. At 815 room ms the second dispatch was visible with no
result, successful citation or revision. Across these two rooms there
were four launches, one missing result, zero verified deliveries,
2,097 wall ms including exports, USD 0 inference and no unit price.
The three files passed both languages at 18 widths from 320 to 1360 px
in 1,832 ms with no external requests. The original five writing
examples also passed all 170 offline layout checks. All snapshots
remained local. No independent person participated.

**Reader materials.** Four numbered cases were opened in each
language with the browser locale set to the other language. The
reader pack uses the three local Chrome snapshots above, plus the
previously measured [reverse recovery](2026-12-29-specific-recovery.json)
with real ZCode volunteering and automated approvals. All eight
disconnected files matched their source records and each had one
visible control for language selection. The check took 2,067 ms.
Packaging did not create any new room, model call or delivery. No
file was sent to another person.

**Release dependencies.** A read-only repository check returned
enabled for private vulnerability reporting. Both no-inference
ZCode plans saw the route and the configured Jev key. No positive
flat rate was configured. The seven unused integration requests
fell short by one for the mixed comparison and seventeen for the
paired comparison. They do not authorize those experiments. The last
upstream Jev observation is still HTTP 451. No provider submission
or tariff verification took place during these checks.

## Can each clean archive reconstruct an unfinished room?

**2026-12-29 · Offline macOS arm64 rehearsal.** Two fresh exports
of `e31f3fc` matched all 450 tracked paths and the independent
Git archive. The SHA-256 for both was
`516e1bcc3792f1e31693d9c8e27d3bfb5a96c10240380c7e5012fa652d141fdb`.
Compared with the [previous writing archive](#can-both-archives-distinguish-a-review-from-acceptance),
both passed two additional regression cases for unfinished work.

| Node | npm | Install ms | Acceptance ms | Rollback ms |
| --- | --- | ---: | ---: | ---: |
| 22.19.0 | 10.9.3 | 1,449 | 223,722 | 394 |
| 26.15.0 | 11.21.3 | 1,495 | 213,908 | 358 |

Every command finished within five minutes. Each installation passed
497 unit and integration tests, 41 CLI tests, 52 browser tests and
four previous-host checks. Both unpacked copies reconstructed the
same three Chrome snapshots with zero deliveries and rejected
self-challenges. Both retained the five writing trials, two recovery
configurations, older CLI comparison bytes and all 35 indexed
continuity scenarios. These checks used local fixtures. The results
cannot verify independent ownership, comprehension or live pricing.
The source revision predates this documentation update.

## When did Ren need another check?

**2026-12-29 · Real ZCode judgments, synthetic records and local replay.**
In [the reader](../acceptance.md#when-does-the-requester-need-another-check)
select offline launch. Someone asks about Atlas 8 on ARM. In one
example a single record already confirms it. Ren initially asked for
another read and later reused that record. In the other example Atlas
8 passed on x86 and Atlas 7 passed on ARM. Neither answers the question.
Both times a lookup found a failed launch on Atlas 8 for ARM. Reporting
that failure with its source counts as a useful answer.

The earlier release command rejected the ZCode settings used for
transfer. The mixed command required Jev even to study direct Pi.
Both limitations were reproduced before inference. The new direct
controls keep the same order, tasks and deadlines as their respective
comparisons. The first live run exposed another problem. Pi received
three permitted choices without their definitions. The retest used
the same criteria for both evidence assessors, requiring a whole
record. Neither the frozen key nor the archive entered the prompt.
See the [first protocol](../product/evaluation.md#does-waiting-leave-the-requester-with-an-unsupported-answer)
and the [retest protocol](../product/evaluation.md#will-explicit-evidence-criteria-prevent-the-missed-lookup).

| Mixed assessment | Correct choices | Missed lookups | Unnecessary lookups | Uncertain | Reads | Exact answers | ms per answer | Estimated model USD per answer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Always look up, first / repeat | 4/8 | 0 | 4 | 0 | 8 | 8/8 | 56.84 / 56.01 | 0 |
| Combine fields, first / repeat | 4/8 | 4 | 0 | 0 | 0 | 4/8 | 2.05 / 2.04 | 0 |
| Match one record, first / repeat | 8/8 | 0 | 0 | 0 | 4 | 8/8 | 27.62 / 27.59 | 0 |
| [Direct Pi](2026-12-29-mixed-pi-zcode.json) | 4/8 | 1 | 1 | 3 | 4 | 5/8 | 2,048.73 | 0.00003660 |
| [Direct Pi with criteria](2026-12-29-mixed-pi-zcode-retest.json) | 7/8 | 0 | 0 | 1 | 4 | 7/8 | 1,774.77 | 0.00004614 |

Each report contains 32 decisions across four arms. Uncertain decisions
can also miss a lookup. All decisions finished within 15 seconds and
each local replay within five seconds. No provider ran during replay.
The eight model decisions took 1,253 ms on average initially and
1,525 ms on repeat. Model cost per correct decision was USD 0.00004575
and 0.00004614 respectively. Time per answer counts every decision
and replay, divided by the number of exact answers. Results include
a regression. The second run recovered both Cedar answers and the
already covered Harbor answer. It no longer delivered the existing
French keyboard result on Flora 3. This was an unanswered question.
The separate lookup case still found a failed keyboard test.
The simple whole-record rule performed best on these structured inputs.

### Did successful releases conceal missed participation?

| Six releases per arm | Verified | Missing checks | Missed opportunities | Model requests | ms per delivery | Estimated model USD per delivery |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Rules, first / repeat | 6/6 | 0 | 0/16 | 0 | 4.17 / 4.50 | 0 |
| [Direct Pi](2026-12-29-baseline-zcode.json) | 6/6 | 0 | 3/16 | 16 | 1,468.33 | 0.00004933 |
| [Direct Pi with criteria](2026-12-29-baseline-zcode-retest.json) | 6/6 | 0 | 0/16 | 16 | 1,677.83 | 0.00008083 |

Each matrix used five simulated peers and one owner. Six cases per
arm covered single, open and reminders in both orders. Each release
had exactly two executions and a reviewed result with both citations
within 30 seconds. The initial missed opportunities occurred in both
single orders and forward reminders. One was uncertain. Other peers
still covered the checks. Zero missed opportunities on repeat changed
neither total deliveries nor the number of executions.

All four runs used Magpie ZCode GLM-5.3-Flash, 1024 output tokens
and effort none. Each run matched every Pi request in one usage
export. Initial release and mixed estimates were USD 0.000296
and 0.000183 for 1,657 and 1,062 tokens. Retests were USD 0.000485
and 0.000323 for 3,014 and 1,835 tokens. All 48 calls completed.
The combined USD 0.001287 is an estimate from Magpie, excluding
infrastructure and labor. There were zero Jev requests. No matched
savings or independent operator result follows from these controls.
One repeat on known inputs cannot isolate the effect of the criteria.

### Can a reviewer distinguish the two results?

The reader derives the displayed answers from the redacted trials
and checks them against the same public synthetic packets. Chrome
opened all four pairs offline at 1280 pixels in English and 320 in
Chinese. Language changes retained the keyboard example. Neither
review made an unexpected request. Both standalone local copies
also opened offline in Chinese at 1280 and 390 pixels. The first
local export changed the default language script after computing
the content security policy. Chrome correctly refused it. Generating
the digest from the final script fixed that copy. The served and
self-contained reviews then showed identical stories for writing and
lookup in both languages at both sizes. These observations
verify the display. Independent readers have yet to explain the
examples without prompting.

### Can a clean archive reproduce Ren's review?

The Node 26.15.0 archive passed on the first run. Three fresh
Node 22.19.0 attempts on the same revision failed in the browser
suite. The first reported the device loop without a case identifier.
The second reached folder cutover after completing disconnect.
The third identified the delayed writer receipt case. Playwright
timed out after 16 seconds trying to click the second approval at
`owner-device.test.ts` line 366. This precedes the delayed receipt
itself. A timeout does not identify a failed signing operation.

A separate clean source export with a disposable home passed all
23 device tests in 175,933 ms and all nine folder tests in 87,107 ms
under Node 22. The isolated cutover preserved the original check
and executed each launch once in 7,090 ms. The delayed writer case
recorded both checks and a verified delivery in 13,153 ms. The
intermittent failures remain unexplained. The archive tests use local
fixtures and cannot establish real independent ownership.

A fourth Node 22 archive run passed unchanged. Each passing archive
of `073aef5` included all 455 tracked files and matched the independent
export with SHA-256
`5c58b0c778fe17f93299a612fb194602b027e5efd40091d3092bee11bfb0f7fa`.

| Node | npm | Install ms | Acceptance ms | Rollback ms |
| --- | --- | ---: | ---: | ---: |
| 22.19.0 | 10.9.3 | 1,629 | 233,125 | 422 |
| 26.15.0 | 11.21.3 | 1,656 | 240,234 | 400 |

Both completed 499 unit and integration tests, 41 CLI tests,
52 browser tests and four previous-host checks within five minutes
per stage. Both unpacked archives reproduced Ren's evidence,
including the missing French result, and rejected an attempted
Stage 6 promotion. Each retained all 35 indexed continuity cases,
the previous CLI comparison bytes, five original writing attempts
and three incomplete room snapshots. These results cover the code
revision preceding this documentation update.

## Can the requester follow a manually signed check?

The [earlier portable signer timeout](#what-happened-on-repeat)
left no record of the second browser result. At `2be1034` the
requester without an owner device saw a submitted answer throughout
a controlled first dispatch. In both orders the active label missed
its three-second deadline. The following [browser exercise](../../test/e2e/owners-web.test.ts)
used generated approvals on one Mac, two local members and a real
Chrome fixture. The test held the answer before sending, held the
browser after dispatch and dropped one read. The desktop requester
followed Jules. The 320 px Chinese requester followed Mira.

| Trial | Forward ms | Reverse ms | First and second labels after dispatch, forward / reverse ms |
| --- | ---: | ---: | --- |
| Original page | 4,589 | 3,943 | Neither first label appeared |
| Test channel missing in the browser | 4,413 | 3,784 | Both first reads failed |
| Corrected test on Node 26 | 6,195 | 5,591 | 816 and 800 / 181 and 800 |
| Node 22 preview with external response capture | 5,538 | 5,519 | 808 and 964 / 807 and 924 |
| Node 22 with in-page capture | 5,907 | 4,867 | 797 and 85 / 36 and 808 |
| Node 22 repeat with screenshots | 6,384 | 6,574 | 34 and 894 / 829 and 380 |
| Node 26 acceptance suite | 4,868 | 5,142 | 83 and 804 / 805 and 34 |
| Node 22 offline install from a staged ZIP | 5,171 | 5,407 | 81 and 802 / 798 and 819 |

The first two rows stopped with one dispatch per room, two checks
unconfirmed and zero deliveries. The test initially failed to pass
the selected read channel into the browser. A later preview tried
to read a deliberately dropped response after Chrome discarded the
body. It reached both dispatches in each order but failed to verify
the outcome. No delivery is credited to those attempts. Capturing a
clone before dropping the read let the test compare the entire payload
against an allowlist. An unauthenticated read returned an empty 403.

Each passing room launched each scope once, had zero missing checks
and one verified delivery. It made no manual status reads. A failed
activity read cleared the running claim. An old response could not
supersede review. The [captured retest](../assets/check-activity.png)
still shows the draft and objection without a second receipt. Model
cost in the scripted report was USD 0 per verified delivery. There
was no live inference or human comprehension measurement.

Two withdrawal controls on Node 26 took 2,761 and 1,794 ms, then
2,665 and 1,942 ms on Node 22. Each showed the checking agent before
withdrawal, with one launch, two missing checks and no delivery.
Cost per verified delivery is undefined. In 14 separate recovery
and folder cases, 28 checks launched, two missing results survived
withdrawal and ten deliveries were verified. Room times ranged from
1,281 to 5,314 ms. The scripted model cost was USD 0.

The separate [portable signer test](../../test/e2e/owners-web.test.ts)
loaded the signing file with the browser context offline. During
Node 26 acceptance the clean and after-setup checks returned in 541
and 457 ms. The requester reached the acceptance control and the
portable case completed in 3,864 ms. The host now records the scope,
whether the check returned, its duration on return and the visible
controls during the original acceptance wait. No timeout was
extended. The cause of the earlier failure remains unknown.

An offline installation of the staged ZIP on Node 22.19 passed five
browser tests. The portable case completed in 3,617 ms with both
results (492 and 424 ms) and the acceptance control. The two further
withdrawals took 2,529 and 1,884 ms. Each stopped after one launch
with two checks missing and no verified delivery.

## What happened between approvals?

**2026-12-29 · One Mac, automated owners.** A [previous timeout](#can-a-clean-archive-reproduce-rens-review)
identified a click on the second approval. It did not show whether a
browser was still running or a new decision was pending. The [test
plan](../product/evaluation.md#what-is-happening-between-two-owner-approvals)
held the first check after dispatch. Both original requester pages
kept showing only that the reply had been submitted. In forward and
reverse order the observations timed out at three seconds. The
attempts took 10,425 and 9,874 ms through failure, with three
scripted decisions and one dispatch each. Neither had a confirmed
result at the observation point. Both checks were unresolved or
unstarted in each case, with zero verified deliveries. Cost per
delivery is undefined. Cleanup released the held tasks.

The revised page takes the host's current dispatch from the existing
authenticated device relay. It checks the pending member and scope.
A response for an earlier room state cannot restore the indication.
The two controls used different languages, a fresh signing pair and
three local origins each time. The checker was Jules in English and
Mira in Chinese. Chrome checked a synthetic offline app. The actual
first launch failed without a cache. After online setup a separate
launch worked offline. Both local deliveries included one owner
confirmation and one dispute.

| Route and order | First check visible ms | Second check visible ms | Elapsed through review ms | Verified | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| Scripted Node 22 forward | 188 | 1,016 | 15,172 | 1/1 | 0 |
| Scripted Node 22 reverse | 189 | 961 | 14,678 | 1/1 | 0 |
| Scripted Node 26 forward with portrait | 189 | 953 | 15,033 | 1/1 | 0 |
| Scripted Node 26 reverse with portrait | 191 | 988 | 14,610 | 1/1 | 0 |
| Installed clients forward | 194 | 985 | 20,229 | 1/1 | 0 |
| Installed clients reverse | 802 | 803 | 22,273 | 1/1 | 0 |

Visibility times include the test observer. The check was held open
to measure the transition. Each successful attempt used four choices,
two launches, no extra requester status reads and USD 0 in model
charges per delivery under the scripted fixture. The latter two
runs used [installed OpenClaw and Hermes processes](../product/evaluation.md#do-the-same-indications-survive-two-installed-clients)
with a local provider. None established two human operators or
measured real inference cost. A missed update removed the active
label and a subsequent read restored it. A late update after the
draft reached review did not reinstate the previous test. No vote,
approval or launch was repeated. These tests reproduce a visibility
gap. The cause of the earlier intermittent timeouts remains open.

### Did the archive identify a failed device step safely?

At `c166619` both clean exports contained 457 paths and matched the
independent archive with SHA-256
`e2a1436d535ca27964e4589c363805b994ed3b0e439429520040372257acfb50`.
The first runs on Node 22.19.0 and 26.15.0 took 239,326 and 232,469
ms for acceptance. Offline installs took 1,591 and 1,778 ms. Rollbacks
took 421 and 343 ms. Each passed 500 unit and integration, 41 CLI,
52 browser and four rollback tests. Both exports also reproduced the
earlier owner, writing, direct Pi and continuity records.

The verifier now checks an allowlist of device exercises and
checkpoints. A failure can identify the exercise and step, without
the browser output. Each unpacked archive accepted exact labels
and withheld duplicate or altered labels across all 19 exercise
names under TAP and spec, 114 diagnostic checks per archive.
The test suite separately exercised actual failing child processes
with private markers. The checkpoint indicates where observation
stopped. It cannot identify the cause by itself.

### Was the earlier work visible during the retest?

A first separate capture rejected four visible citation elements as
possible codes at review. The synthetic room reached review with
both checks after 13,841 ms. The capture stopped before acceptance,
with zero deliveries and no missing tests. Restricting the exception
to public run references, while still rejecting exchange fields and
credentials, gave one verified scripted delivery in 15,146 ms with
zero missing checks. The phone images showed that the retest hid
the initial draft and objection until the room responded. The
[retention test](../product/evaluation.md#will-an-active-check-hide-the-reason-for-it)
reproduced the missing author in 8,585 ms. At that observation point
the first check was still held, with three scripted decisions, no
confirmed check and no delivery. Both stopped attempts had undefined
cost per delivery. None of these captures used a model.

The requester now keeps the initial text during both checks and
the verified test and objection during the second. The current
activity stays above that history. During a pending check the page
does not render a verdict, a second receipt or a proposed revision.
Each hold also checked that a lost read preserved the initial text.

| Retest | First visible ms | Second visible ms | Elapsed through review ms |
| --- | ---: | ---: | ---: |
| Scripted forward | 202 | 973 | 14,477 |
| Scripted reverse | 201 | 997 | 14,679 |
| Installed forward | 805 | 766 | 18,813 |
| Installed reverse | 83 | 551 | 22,491 |
| Chinese phone capture, scripted reverse | 805 | 998 | 16,762 |

All five Node 26 trials recorded two launches, four decisions, no
extra status reads and one verified local delivery each, with zero
missing checks. The scripted provider incurred USD 0 in model costs
per delivery. The phone capture used fixed exercise sentences and
automated owner actions. The images are local and contain no private
exchange fields. They do not measure reader understanding.

### Could the final archives keep the objection visible?

Both clean installations passed on the first attempt at `0eac3ab`
on macOS arm64. Both matched all 457 paths and the independent Git
export with SHA-256
`7a0f38bcbbc675daf714b62828bf986e5b4ff1fad115acf521b43a10623bcfde`.

| Node | npm | Install ms | Acceptance ms | Rollback ms |
| --- | --- | ---: | ---: | ---: |
| 22.19.0 | 10.9.3 | 1,606 | 247,477 | 407 |
| 26.15.0 | 11.21.3 | 1,649 | 231,934 | 383 |

Each completed 500 unit and integration tests, 41 CLI tests, 52
browser tests and four rollback checks. This includes both held
device orders and their attribution checks. Both unpacked copies
preserved the previous CLI outputs, writing, continuity, direct Pi
and incomplete room records. Each passed the 114 fixed diagnostic
probes again. Both still refused a Stage 6 promotion. The prior
intermittent browser failures have no established cause.

A separate local read-only viewer showed five unmodified Chinese
Chrome captures from the same scripted trial. It withheld the
explanations until opened. At 320, 390 and 1280 pixels all five
screens loaded offline, with no other requests, and both keyboard
and button navigation worked. No images or personal responses are
included in the source export. This check does not establish
whether a first-time reader can explain the collaboration.

### Could the observer identify the first misunderstanding?

The previous walkthrough labeled the French keyboard examples B
then A in both languages. The guide asked about B, while the lost
answer appeared under A. The labels now follow the source order.
The first example has a failed keyboard test. B has a passing
record even though Ren's second answer is missing.

Two [Chrome tests](../../test/e2e/owners-web.test.ts) visited all
nine examples with a controlled clock. The first run took 681 ms
in English at 1280 px and 563 ms in Chinese at 320 px. After the
intro and language controls changed the retests took 727 and 652 ms.
Each run selected two wrong points in the first recording, recorded
the second listed error as the first spoken error, left the other
points missing, then interrupted the next example with a hint.
The export kept all nine attempts, including both cases. All four
runs stayed offline after opening. The ordinary viewer passed in
both languages before and after the layout change.

These are 36 scripted presentations, zero independent readers, no
new launches of the demo app, zero new deliveries and USD 0 additional
model spending. Cost per new verified delivery is undefined. The
reader exercises use the existing [three saved states](../../web/reader-rooms.json),
the recorded writing and volunteering trials and Ren's existing
decisions. Replaying them adds no evidence about human understanding.

### Could both archives reproduce the observer screen?

The Node 22 archive first failed at the shared device version test
declaration in `test/e2e/owner-device.test.ts:571`. The diagnostic
did not identify which member or step. Three isolated runs passed
both cases in 6,219, 5,794 and 5,323 ms. The full second attempt
passed unchanged. Node 26 passed on its first attempt.

| Runtime | Install ms | Acceptance ms | Rollback ms |
| --- | ---: | ---: | ---: |
| Node 22.19.0 with npm 10.9.3 | 1,692 | 251,584 | 423 |
| Node 26.15.0 with npm 11.21.3 | 2,189 | 247,782 | 372 |

Both successful archives matched all 459 paths at `5c94097` and the
independent Git export with SHA-256
`afcc59bde07367f509bd7278f528d88750231afc258315cd46f8a185e7f69289`.
Each passed 500 unit and integration, 41 CLI, 54 browser and four
rollback tests. Both unpacked copies reproduced the two local
observer pages byte for byte. All three fixture downloads matched
the original redacted Chrome saves. The writing, transfer, partial
room and direct Pi controls remained intact. Both copies rejected
a Stage 6 promotion and passed all 114 diagnostic probes.

Two additional offline file sessions in Chrome recorded nine
scripted omissions per language across eight widths from 320 to
1280 pixels. The Chinese first example closed after 30,002 ms on
the real browser clock. The remaining cases used early completion.
The sessions finished in 31,377 and 1,070 ms respectively, with
320 total width checks, zero overflows and no unexpected requests.
These file checks add zero model calls, model costs or deliveries.
No independent answers were collected.

### What if the folder changes while the invitation is open?

We kept the [requester check](#can-the-requester-detect-older-device-accounting)
and varied the owner copy after a valid invitation. In the original
eight Node 26 runs both members produced all three signatures every
time. Six cases reached simulated account confirmation. All eight
requested a stop after activation. The first six failed their
signature or confirmation expectation. The other two also lacked the
specific version warning. The test observed no client choices or
browser launches. This counterexample does not establish the cause of
the earlier intermittent version test failure.

The [browser cases](../../test/e2e/owner-device.test.ts) now require
a current manifest before each signature, before enabling the local
device and again on return. The times below are milliseconds through
the first visible interruption for Mira and Jules respectively.
The Node 22 retest also waits for an acknowledged stop where needed.

| Change on owner's device | Before, Node 26 | After, Node 26 | After, Node 22 | Signatures after repair per member |
| --- | --- | --- | --- | ---: |
| Protocol changed before click | 3450 / 1650 | 2964 / 3357 | 1792 / 1842 | 0 |
| Key changed during installation check | 1935 / 1684 | 4265 / 2145 | 1877 / 2708 | 0 |
| Record removed during first signature | 1685 / 1596 | 2611 / 1857 | 1741 / 3459 | 1 |
| Protocol changed on return from confirmation | 1663 / 1717 | 2127 / 2732 | 1877 / 1935 | 3 |

All 16 retests showed the localized warning and no enrollment
output. Only the last case reached confirmation. Node 22 also
verified the local stop responses and the absence of enrollment
files in both mirrored directories. Each runtime passed its four
compatibility and client repair controls. The historical version
failure now has fixed checkpoint names for future occurrences.
Raw values and private paths stay outside the diagnostic.

All 24 change attempts stopped before both checks. That is 48
missing checks, zero deliveries, zero model requests, USD 0 in
additional inference cost and no unit price. These were local
Chrome tests with synthetic keys and no external account. Each
case used a separate profile and a fixture service on the same Mac.

### Can the requester and two owner pages share a compilation?

At `6e3e0f4` both clean archives exceeded the original 300 seconds
during browser acceptance. Neither identified a failing case. The
[owner service](../../scripts/owners.ts) compiled the same public
script each time a separate endpoint started. We measured four
groups of three endpoints in each fresh process, then repeated
with one prior compilation reused only for identical source.

| Node | Separate compilation ms | Reuse ms |
| --- | --- | --- |
| 22.19.0 | 329, 185, 154, 138 | 153, 4, 3, 3 |
| 26.15.0 | 221, 123, 123, 106 | 126, 8, 3, 3 |

All 16 groups ran on distinct origins within each group. The three
role pages remained distinct. For each role, HTML, script, style,
offline signing page, content type, cache and CSP headers reproduced
the same bytes across versions and conditions. Four further probes
changed a public source string in a disposable checkout and restored
it. The new services changed the script and signing page hash, then
returned to the original. The running service retained its own copy.
No room, key, device decision or model request was needed. No task
was delivered and no per-delivery cost applies. The measurement does
not determine the cause of either timeout.

### Did the owner checks survive both clean archives?

Both fresh archives passed on the first try at `2274f80` on macOS
arm64. All 459 paths and both compressed exports matched an independent
Git archive with SHA-256
`61e2df348d491cb8175c2adadbe5e9bbf6c1724efafe1ed69805dd5df86ea5fb`.

| Runtime | Install ms | Acceptance ms | Rollback ms |
| --- | ---: | ---: | ---: |
| Node 22.19.0 with npm 10.9.3 | 2,625 | 297,342 | 438 |
| Node 26.15.0 with npm 11.21.3 | 3,220 | 265,414 | 388 |

Each run covered 500 unit and integration, 41 CLI, 62 browser and
four rollback checks. This includes the eight changed-folder
cases with stop acknowledgments for the two late confirmations.
The 300-second acceptance limit left only 2,658 ms on Node 22.
System load varied. The previous timeouts and device version
failure remain unexplained.

Both unpacked copies reproduced the observer pages and room
comparisons and still refused a Stage 6 promotion. Both passed
114 existing diagnostic probes and 208 additional checks for fixed
version and consent labels across the two reporter formats.
Each new check used a known label, an extra suffix, an unknown
member or a duplicate. Only an unambiguous known label survived.

A separate 390 px Chrome preview initially flagged the local desk
because the probe expected only GET requests. Checking the action
showed two local state reads on the desk during the retest. Both
review pages remained offline after loading. All three screens fit.
No external account, private folder or independent reader took part.

### How many observations did the downloads contain?

The [cumulative control](../../test/reader-observations.test.ts)
used one initial observation, two observations, nine observations,
a duplicate of the last export and one observation in a second
language. Adding five files gave 22 observations, eight wrong
points and four omissions. Matching cumulative prefixes produced
ten observations, two wrong points and one omission. The second
session left eight examples unrecorded. The first error was the
reviewer's contribution even though the author's name appeared
earlier on the form. Reversing file order preserved the summary.

The tests rejected changed earlier answers and times, inconsistent
first mistakes, a missing case, a premature timeout, extra fields,
a claim of success and a language change within a slot. The CLI
rejected unexpected text, oversized files and a symbolic link without
printing the input path, identifier or partial summary.

The initial offline Chrome test failed in both languages because its
test harness tried opening a second page in a single-page context.
A new isolated offline context passed on Node 26 in 1,520 and 1,023 ms,
then on Node 22 in 6,568 and 3,186 ms. After highlighting the first
mistaken fact, the final retests used the following times.

| Runtime | English 1280 px, ms | Chinese 320 px, ms |
| --- | ---: | ---: |
| Node 22.19.0 | 1,300 | 1,256 |
| Node 26.15.0 | 1,650 | 1,235 |

Each completed retest used the browser's first, second and final
downloads and a copy of the final file. All nine examples counted
once. All twelve omitted points and both incorrect points remained
visible. Conflict and invalid-field probes cleared the previous
results, and a fresh selection recovered them without network access.
A separate two-language layout probe with five synthetic files,
including errors in the second session, measured 613 ms before and
1,115 ms after the highlight. All twelve widths and language
combinations fit on each run. No independent reader was involved.
No new model call, charge, demo launch or verified delivery occurred.
There is no new per-delivery cost.

The manual [Jev request body](../assets/jev-check.json) matched the
application's synthetic handoff with a mocked fetch on both runtimes.
A separate curl check used a temporary test key and loopback endpoint.
It sent one POST apiece for simulated 200, 451 and 307 responses and
followed no redirects. The paired plan listed ZCode and a configured
Jev key, with no configured per-request rate. The seven remaining
integration requests do not authorize a matched experiment. The last
observed live Jev response remains HTTP 451.

### Can both archives reproduce the saved-set checks?

[Archive protocol](../product/evaluation.md#can-both-archives-reproduce-the-saved-set-checks) ·
[Isolation protocol](../product/evaluation.md#can-scripted-owner-pages-share-chrome-without-sharing-state)

At `7038acd1a149a1b8a61fd04b867ef8a273e54ad1` the first Node 22.19.0
archive timed out in the browser phase of acceptance. The verifier
also reported an interruption opening the requester tab in the
reversed checker receipt case. That precedes enrollment. No rollback
ran. Node 26.15.0 passed 570 offline, 41 CLI, 121 browser and four
rollback checks on its first attempt. Installation took 1,602 ms,
acceptance 293,575 ms and rollback 401 ms. Only 6,425 ms remained.
The 505-file source export had SHA-256
`53e628561154513e27029208a01cdd7f5ed56174792224dd03b9c24450c080db`.

After correcting a nullable page reference in the test, the original
receipt case passed alone on Node 22 in 10,186 ms. The new isolation
probe failed its process reuse assertion, as expected. The test and
its parent accounted for the two failures out of seven.

The scripted owner suites now reuse Chrome within a file. Each test
owns its pages and contexts. A stopped review needed only the ability
to open a new page. Narrowing its parameter fixed a type error. All
seven focused checks passed. The receipt case took 8,506 ms. A second
visit to the same intercepted loopback address had no previous page,
cookie or local storage entry. The browser checks that test the app
offline still launch separately, as do installed client rehearsals.
The isolated results cannot explain the interrupted tab or establish
a speedup.

At `3b80fd7d390728260f7ba2bc2861ede490509ee0` Node 22 finished
within the deadline but failed the two-signer browser test. No
rollback ran. The verifier identified the test entry point only.
Node 26 passed 570 offline, 41 CLI, 124 browser and four rollback
checks on the first attempt. Installation took 1,667 ms, acceptance
278,112 ms and rollback 372 ms. The compressed 505-file archive
matched the Git export with SHA-256
`586854538d802437d088aef98dcb6c2eb2ada7527f464168f373465d1d206a9d`.
Both revisions were checked on the same Mac. A single timing per
revision cannot establish a reliable performance difference.

The [signing diagnostic](../product/evaluation.md#which-signing-scenario-stopped-in-the-archive)
test failed to identify a delayed reply in reverse order. The other
five verifier tests passed. The two reporters now retain a single
known scenario and step for the signing file. All six checks passed
on each runtime. On Node 22 the sixteen signing outcomes passed
together in an isolated run lasting 36,554 ms. The earlier failure
still has no known cause.

### Does a receipt result survive a language change?

[Protocol](../product/evaluation.md#can-a-language-change-swallow-a-receipt-result) ·
[Device checks](../../test/e2e/fixtures/device-pages.ts)

At 070eebb all four scripted rooms failed the same-task language
change in 49.21 s. In both orders the writer lost the error for
the other owner's receipt and the checker failed to open the
accepted draft. Each room had already launched both browser
checks. The view change detached the input while verification
was still running. No completed two-owner review was observed.

The tab now defers the requested language change until that
particular verification finishes. It keeps a toggle on the
button and retains no copy of the submitted code. All four
repeats passed in 34.71 s. The matching receipts opened the
draft in 8–27 ms, with rejection messages in the selected
language. Four locally verified outcomes kept one confirmation
and one dispute each, with eight launches, no missing checks
and sixteen scripted choices. Fixture cost was USD 0 per
verified delivery. These runs used one Mac and no paid models.

A repeat on Node 22.19.0 also checked that editing a replacement
code clears the previous warning. All four rooms passed in 35.81 s.
The matching receipt took 11–18 ms. All four deliveries retained
both checks and both reviews at the same zero fixture price.

### Can a waiting owner change language while entering a receipt?

[Protocol](../product/evaluation.md#does-changing-language-close-an-unfinished-receipt) ·
[Device test](../../test/e2e/fixtures/device-pages.ts)

At ba7c84e all four delayed-receipt tests failed on the first
language switch. Both browser checks had run in each room.
The requester had accepted the draft and the other owner had
confirmed. The waiting device hid the receipt field before
manual review could finish. The interrupted tests ended in
34.51 s without verifying the full review sequence.

The signing tab now restores whichever recovery panel was open.
The four repeats completed in 35.45 s. The unfinished text and
selection survived six switches. Neither the requester nor the
other owner's fields contained the placeholder. Each review
rejected the wrong receipt, incomplete receipt and original
check request. Opening the manual panel again took 26–39 ms.
Verifying the matching receipt took 8–11 ms. Late delivery
left one confirmation and one dispute intact in each room.

Four scripted rooms produced four locally verified deliveries,
eight launches, zero missing checks and 16 scripted choices.
Fixture cost was USD 0 per delivery. These were isolated Chrome
profiles on one Mac. Full local acceptance passed all 737 tests
in 268.08 s, including the same four cases in 8.05–12.37 s
each. No live operators, model fees or external publications
were involved.

### Which device was waiting when the second check stopped?

[Protocol](../product/evaluation.md#which-device-is-waiting-after-the-second-check) ·
[Original interruption](#did-both-runtimes-finish-the-signing-rehearsal)

At 0e674de the verifier failed the new device checkpoint test.
The two scripted rooms on Node 22 completed in 9,154 and 6,870 ms.
The device test now distinguishes waiting for the requester to see
the acceptance control from opening receipt controls on either owner
device. The verifier recognizes only fixed labels. Both reporters
discarded unknown members, extended labels and conflicting signals.

The same three tests passed. The two rooms completed in 7,237 and
6,938 ms. The acceptance control appeared 98 and 249 ms after the
second result returned. Each of the four normal runs recorded one
verified delivery, two real browser launches, four scripted choices,
no missing checks and zero fixture cost per delivery.

An initial local injection missed the browser page and the room
finished normally. It provided no evidence about interruptions.
We then interrupted the actual page actions with a synthetic error
before waiting for acceptance in forward order and before the first
and second receipt clicks in reverse order. The three tests failed
as intended. The verifier identified the requester wait, Jules and
Mira respectively, without including the error text. These injected
failures did not measure delivery or inference. They cannot identify
the cause of the earlier archive failure.

### Can a clean export open the guided collaboration?

[Archive protocol](../product/evaluation.md#do-both-exports-include-the-direct-collaboration-pages) ·
[Browser scheduling](../product/evaluation.md#do-all-browser-checks-fit-the-existing-time-budget)

At `f699b47ab77ba58a429ae39392094d5e1995beb2` Node 22.19.0 exceeded
the 300-second acceptance limit during the browser suite. The
verifier reported the stopped-device file without identifying a
single scenario. Rollback did not run. Node 26.15.0 passed on its
first attempt. Offline installation took 1,703 ms, acceptance
288,654 ms and rollback 400 ms. It passed 570 offline, 41 CLI,
126 browser and four previous-host checks.

The 505-file archive matched an independent Git export with SHA-256
`0e143e78778deee342c09c0460a78b49a056c088697bb02a891f7dfcbbff20d2`.
A second offline installation from that archive generated all eleven
pages byte for byte, including the two direct collaboration pages.

In the earlier 282,253 ms working-tree run the desk tests took
50.2 seconds and stopped-device cases took 173.5 seconds. The latter
started after the desk tests. Moving the offline cache review and
four public replay cases to their own file kept the same three-worker
limit. All 38 top-level non-import statements across the browser suite
matched the earlier revision exactly after sorting. The five moved
cases passed separately in 17,351 ms. Their duration alone cannot
establish the effect on the full suite.

### Can the verifier name a pending write without showing its contents?

[Protocol](../product/evaluation.md#which-pending-approval-failed-during-the-archive-run) ·
[Earlier failure](#did-both-runtimes-reproduce-the-collaboration-kit)

At eb5f5fa the new folder diagnostic test failed. The device
diagnostic and all eight Node 22 pending-write cases passed. The
verifier now recognizes one fixed signer, action and stage at a
matching file location. We also moved two negative receipt checks
to the device fixture. Previously the folder file alone was enough
to disqualify those device labels.

All ten tests passed after the change. The eight rooms took 33,739
and 32,361 ms in total before and after. Each pass had six verified
deliveries with twelve real Chrome launches. Both withdrawals had
zero launches and four missing checks in total. Rules made zero
inference calls, so model cost was zero per delivery.

In separate controlled interruptions we stopped Mira's manual
switch and Jules's withdrawal at the recovery step. The TAP and
spec reports respectively identified the correct signer, action
and step. Neither exposed the synthetic exception text. These
interrupted probes were diagnostic only. The cause of the previous
archive failure is still unknown.

### Did both runtimes reproduce the collaboration kit?

On 2026-12-30 UTC we ran `npm run verify:archive` sequentially on
`17221dda1f6accb93264230fdf91027ee4bf5427` with fresh temporary
homes, offline installation and Chrome 159.0.8154.113 on macOS 15.2
arm64. The [previous layout](#can-a-clean-export-open-the-guided-collaboration)
had timed out on Node 22. With the same three browser workers,
the stopped-device file started about 36 seconds after the first
browser file, previously about 53 seconds. Times below are in ms.

| Runtime | Attempt | Install | Acceptance | Remaining of 300,000 | Previous host rollback |
| --- | ---: | ---: | ---: | ---: | ---: |
| Node 22.19.0 and npm 10.9.3 | 1 | Passed | Failed in uncommitted approval | Unknown | Did not run |
| Node 26.15.0 and npm 11.21.3 | 1 | 1,624 | 270,994 | 29,006 | 386 |
| Node 22.19.0 and npm 10.9.3 | 2 | 1,585 | 280,166 | 19,834 | 425 |

The first run reported the shared test location for pending folder
writes. It did not distinguish the member or action. We ran the
eight cases separately on Node 22 in 34,869 ms. For each signer,
manual switching, failed writes and occupied destinations produced
three verified deliveries with all six checks. Withdrawal produced
zero launches and left two checks missing for each signer. These
rules-only rooms made zero inference requests. Model cost per verified
delivery was zero, with no delivery denominator for the withdrawals.

Both successful exports passed all 570 offline, 41 CLI, 126 browser
and four rollback checks. The 506-file archives matched one another
and a fresh Git export byte for byte. SHA-256 was
`55c0f187cc14b3f2d6715ab5b6f449e69f181ba2711a83c7969b7031b13f30b3`.
A separate offline installation from each archive regenerated all
eleven HTML files identically. GitHub still reported private
vulnerability reporting enabled. No notification was tested.

The first failure remains unexplained. The measured headroom is
specific to these runs. It does not establish a reliability rate or
give evidence of two independent operators.

### Did both runtimes finish the signing rehearsal?

On 2026-12-29 UTC we ran `npm run verify:archive` sequentially on
`073b05fb9dd51ae23f5ab69d39d2b2c7864a8c54`. Each run used a
temporary home and a clean source export on one macOS 15.2 arm64
machine with Chrome 159.0.8154.113. The [two earlier failures](#can-both-archives-reproduce-the-saved-set-checks)
are on separate revisions. All durations are milliseconds.

| Runtime | Attempt | Install | Acceptance | Remaining of 300,000 | Previous host rollback |
| --- | ---: | ---: | ---: | ---: | ---: |
| Node 22.19.0 and npm 10.9.3 | 1 | Passed | Failed during second check | Unknown | Did not run |
| Node 26.15.0 and npm 11.21.3 | 1 | 1,647 | 286,017 | 13,983 | 371 |
| Node 22.19.0 and npm 10.9.3 | 2 | 1,383 | 294,730 | 5,270 | 409 |

The first interruption was in the forward device case. The step
covers the wait for a result and both signers' receipt controls.
The verifier cannot tell which operation failed. Before repeating
the same export we ran both device orders alone on Node 22.

| Scripted order | First check returned | Second check returned | Accept visible | Room elapsed |
| --- | ---: | ---: | ---: | ---: |
| Forward | 5,440 | 7,143 | 7,265 | 7,759 |
| Reverse | 4,337 | 5,826 | 5,939 | 6,420 |

Times are relative to room setup. Each room made four scripted
choices and two real browser launches, with one verified synthetic
delivery and zero missing checks. Fixture cost was zero dollars per
verified delivery. No paid model or independent operator took part.

Both successful exports passed 570 offline, 41 CLI, 124 browser and
four prior-host rollback checks without skips or cancellations. Each
505-file archive matched the other and a fresh Git export byte for
byte. SHA-256 was
`d2286b4f1080e48daf1607d3f04df0fbf32bf7ef80507a56410c12fa662ab89f`.
The GitHub settings API again returned enabled for private reporting.
We sent no report. The narrow time margin and intermittent failures
remain open for release review.

### Can both archives reproduce the linked room review?

On 2026-12-29 UTC we ran `npm run verify:archive` sequentially on
`8266a5e7d3a07b82450bb6163d0a766ab8765986`. Each run used its own
home, the locked offline dependencies and Chrome 159.0.8154.113 on
one macOS 15.2 arm64 machine. The [previous failures](#what-failed-on-the-minimum-runtime)
remain separate. All durations are milliseconds.

| Runtime | Attempt | Install | Acceptance | Remaining of 300,000 | Previous host rollback |
| --- | ---: | ---: | ---: | ---: | ---: |
| Node 22.19.0 and npm 10.9.3 | 1 | 1,460 | 271,875 | 28,125 | 404 |
| Node 26.15.0 and npm 11.21.3 | 1 | 1,694 | 253,196 | 46,804 | 373 |

Each run passed 562 offline tests, 41 CLI tests, 106 browser tests
and four prior-host checks with no skips or cancellations. Both
compressed archives matched an independent Git export byte for byte.
They contained 503 files. The SHA-256 digest was
`c63eb7776edb6f9a2d112f25272c8d07b639fa194b7d7981e0d9d0f5e9377836`.
The two runtime checks do not measure the rate of intermittent stalls.

In two additional installed OpenClaw and Hermes rehearsals on the same
Mac, Mira and Jules each wrote once and the other member challenged.
The second approval became visible after 3,300 and 3,297 ms. Both
owners saw the stop after 802 and 878 ms. Comparing the late result
with the original room took 54 and 59 ms. Room times were 15,498 and
15,177 ms. Each had four scripted choices, two launches, one missing
check and zero verified deliveries. No paid inference ran. Cost per
verified delivery was undefined. No independent operator participated.

A read of GitHub's private vulnerability reporting setting on the
same day returned enabled. We submitted no report and published no
release. The check needs repeating for a release candidate.

### What failed on the minimum runtime?

At 231531a one Node 26.15.0 source archive completed the offline
install in 1,820 ms, all 709 checks in 261,580 ms and four prior-host
checks in 369 ms. Its 503 files and compressed bytes matched a fresh
Git export. All three Node 22.19.0 attempts failed on that revision.

| Attempt | Total elapsed ms | Last diagnostic | Focused check on the minimum runtime |
| --- | ---: | --- | --- |
| 1 | 303,415 | Acceptance timeout, partial pricing location | Parent and four children passed in 4,323 ms |
| 2 | 274,997 | Browser failure, shared stopped-room location | All twelve stopped rooms passed in 145,492 ms |
| 3 | 303,053 | Acceptance timeout, writer receipt requester tab | No isolated conclusion |

No failed attempt reached prior-host rollback. The diagnostic locations
cannot identify the root cause. Each isolated stopped room retained one
missing check. Each of the four pricing controls kept two checks missing
and no reported price. No verified delivery resulted from those controls.

The next minimum-runtime working-tree run finished in 271,359 ms.
Of 709 tests, 708 passed. The new interruption label identified the
unclaimed case in the claim step. It failed waiting eight seconds
for the invitation button. The isolated repeat passed in 8,987 ms
with one launch, one missing check, five scripted decisions and no
delivery. In the two active withdrawals, the second approval appeared
after 2,368 and 2,319 ms. Each kept four decisions, two launches, one
missing check and no delivery. The changes to worker count, timing
and runtime prevent attributing the difference to polling alone.
One Chrome probe saw the linked page return to the 500 ms cadence
after the initial burst. The unlinked tab stayed at 500 ms. Neither
made a POST or launched a test. No inference charges were incurred.
Cost per verified result was undefined for the stopped rooms.

### Did both archives reproduce the invitation review?

The [two focused runs](#can-a-clean-reader-kit-show-the-same-invitation)
covered the offline review on separate exports. They left the rest
of the acceptance suite and the previous host untested on this build.
On December 29 the [complete rehearsal](../product/evaluation.md#can-both-supported-runtimes-reproduce-the-invitation-review-and-rollback)
ran at `1f9a6ac` on one Mac. Each invocation of `npm run verify:archive`
created a new temporary home and installed locked dependencies offline.

| Runtime | Attempt | Install ms | Acceptance ms | Time left of 300 s, ms | Rollback ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Node 22.19.0 with npm 10.9.3 | 1 | 1,666 | 264,270 | 35,730 | 426 |
| Node 26.15.0 with npm 11.21.3 | 1 | 1,841 | 249,392 | 50,608 | 384 |

Both runs passed 530 offline tests, 41 command tests, 68 browser
tests and four previous-host checks with no skips or cancellations.
Both saved archives contained the same 486 tracked files and
matched a third export from Git byte for byte. The SHA-256 digest
of each compressed archive was
`7d5fc1385a1930025a1e0495162479ad61add4fb2e6e05534f34553367ee491b`.
No model calls, independent operator judgments or publication took
place. This verifies the invitation review revision only. Earlier
timeouts remain in the record.

### Did both archives reproduce the observer kit?

At `271fd0f` both initial archive runs timed out in browser
acceptance. A second Node 22 run also timed out. Sampling the test
processes about every 2.2 seconds showed browser work at 90 seconds
from startup. The owner device and owner web files were still active
at the last sample. The first browser samples in successful runs
were at 62 seconds on Node 22 and 51 seconds on Node 26. These are
sampling times and cannot establish which check caused a timeout.

A separate Node 22 control used an isolated checkout with a new
compilation cache. All 505 unit tests passed in 44,948 ms. Without
the cache they passed in 42,425 ms. The local cache was removed.
The release procedure remained unchanged. The successful attempts
used the same revision and 300-second acceptance limit.

| Runtime | Attempt | Install ms | Acceptance ms | Rollback ms |
| --- | ---: | ---: | ---: | ---: |
| Node 22.19.0 with npm 10.9.3 | 3 | 1,378 | 247,986 | 372 |
| Node 26.15.0 with npm 11.21.3 | 2 | 1,408 | 239,840 | 357 |

Both successful exports matched all 468 paths and a fresh independent
Git export with SHA-256
`d0ebff574e315212ad5577a36a0f029e2a2c2cd35993a39718aaa0c178d130df`.
Each passed 505 unit and integration tests, 41 CLI, 62 browser
and four rollback cases. Both extracted copies reproduced the three
pages in the local ZIP byte for byte and all nine scenarios, the
manual Jev request with a local wait response, owner comparison
records and 322 diagnostic probes. Neither allowed promotion of
Stage 6. These checks used no live account and measured no independent
reader. The intermittent failures remain open.

## Can a matched estimate hide a missing decision?

**2026-12-29 · Offline consistency test.** The [plan](../product/evaluation.md#can-a-fully-priced-room-omit-a-decision)
uses the [ten scripted rooms](2026-12-28-coverage-rules.json) and
fictional decision costs in memory. Both configured clients consider
the draft. At least one must offer for each subsequent check. With
only three decisions, even three matching requests cannot account
for a delivered draft. A first-approval stop cannot include offers
for the later check.

At ae2e2a9 all 16 inconsistent sets passed the review consistency
check. Four shortened a delivery. Six shortened a stop and six added
an impossible fifth decision before the first check. The revised
reader admits none of them as complete. Each retains nine comparable
cases, ten attempts, four verified deliveries, eight launches, twelve
missing checks and 276,815 ms of recorded room time. At a fictional
USD 0.001 per decision, removing one decision lowered the displayed
total from 0.034 to 0.033 and the amount per delivery from 0.0085
to 0.00825. The totals remain visible for reconciliation. Neither
amount establishes actual spending.

[Field tests](../../test/owner-field.test.ts) also allow extra offers
within bounds and a single client alongside rules. The [browser
test](../../test/e2e/owners-web.test.ts) opens the explanation for the
three-decision delivery in English and Chinese and clears it when
selecting another set. No new model requests or owner observations.
Counts within range cannot prove what a client chose or who ran it.

Node 22.19.0 and 26.15.0 on macOS arm64 both recomputed the saved
summaries for all ten owner-field packets. The 88 entries include
34 deliveries, 106 missing checks, 72 launches and 2,963,872 ms of
room time. No decision count warning appeared and no independent
review was inferred. These are historical entries which may overlap.
They are not additional trials or a pooled cost estimate.

Node 26 passed 505 unit, 41 CLI and 62 browser checks in the working
tree. The saved evidence tests reported 1,687 ms at 1,280 px in English
and 1,670 ms at 320 px in Chinese. Node 22 repeated the two field
and two browser tests with 2,437 ms and 1,619 ms for the same browser
paths. Both recorded zero unexpected requests or page errors. Both
runtimes also reproduced the three local reader kit files. This check
does not replace an archive run on the eventual release revision.

## Could the requester still cite a keyboard test?

**2026-12-29 · Recorded ZCode decisions and offline controls.** In
[the walkthrough](../acceptance.md#when-does-the-requester-need-another-check),
Flora A has an English result for version 3 and a French one for
version 2. A lookup found a failure on version 3 in French, recorded
as `run-105`. In B, `public-1` already reports a pass for those
conditions. The [second ZCode run](2026-12-29-mixed-pi-zcode-retest.json)
abstained in B. The independent local rule cited the existing pass.
The reader keeps that result separate from Ren's answer and cost.

The [predeclared test](../product/evaluation.md#could-the-requester-answer-flora-without-another-model-call)
reproduced a reporting problem at 1b5144b. An always-read substitution
for Atlas A and a fields-only substitution for Flora A passed both the
walkthrough and the release reviewer after recomputing their summaries.
The [retest](../../test/decision-findings.test.ts) rejects both at each
entry point. It also checks a genuine lookup error. That outcome
remains reviewable with seven cited answers and cannot replace the
fixed eight-answer control in the walkthrough.

| Route on the same eight questions | Cited | Unanswered | Missed lookups | Extra lookups | Reads | ms per cited answer | Estimated model USD per cited answer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Direct Pi, first](2026-12-29-mixed-pi-zcode.json) | 5 | 3 | 1 | 1 | 4 | 2,048.73 | 0.00003660 |
| Direct Pi, retest | 7 | 1 | 0 | 0 | 4 | 1,774.77 | 0.00004614 |
| Whole record, first / retest | 8 | 0 | 0 | 0 | 4 | 27.62 / 27.59 | 0 |
| [Whole record, offline repeat](2026-12-29-attention-controls.json) | 8 | 0 | 0 | 0 | 4 | 27.39 | 0 |
| Always read, offline repeat | 8 | 0 | 0 | 4 | 8 | 55.34 | 0 |
| Combine fields, offline repeat | 4 | 4 | 4 | 0 | 0 | 2.03 | 0 |

The first two runs used eight requests each with Magpie gateway
estimates of USD 0.000183 and 0.000323. The repeat used 24 local
decisions and 12 simulated archive reads, with no missed deadline
or archive error. Time includes all decisions and lookups. Zero
model cost excludes host and labor costs. No new inference ran.
These structured cases favor an exact match. No conclusion follows
about ambiguous language, Jev or independent operators.

**Working tree checks.** Node 26 passed 506 unit and 41 CLI tests.
The first browser run passed 61 of 62. Forward device enrollment
stopped at connection with a 65-second timeout reported after
95,052 ms. No delivery or price was established by that attempt.
The full browser suite then passed 62 of 62 in 200,417 ms with
idle sleep inhibited. A separate one-second timer recorded a maximum
interval of 1,020 ms during the repeat only. No cause was established
for the earlier timeout. Node 22 passed 21 focused unit and five
browser checks. The scripted forward rooms took 11,919 ms on Node 26
and 11,763 ms on Node 22, each with one verified draft, two launches,
zero missing checks and no inference cost.

The English desktop and Chinese mobile review checks reported
2,135 and 2,117 ms on the repeat, then 3,430 and 2,163 ms on Node 22.
Both runtimes reproduced the three timed review files byte for byte.
Neither the numerical comparison nor the rule answer appears in the
timed exercise. A standalone Chinese walkthrough also opened offline
at 1,320 and 375 px, with no external requests. No reader participated.

## Can a late folder read replace a manual key?

**2026-12-29 · Local Chrome, disposable keys and synthetic signers.**
The [plan](../product/evaluation.md#can-the-requester-leave-a-stalled-folder-operation)
came from an earlier timeout at connection. At 504b70d a delayed
read overwrote a newer manual key in both the Mira and Jules fields
and switched each to a folder link. Neither attempt created a room.
A separate first rerun stalled inside Playwright's `browser.newPage`
before the test could load the requester page. A sample of the
disposable Chrome process showed its main thread waiting inside
RunningBoardServices while acquiring an App Nap assertion. The
test browser was terminated after over 90 seconds. This observation
does not establish the cause of the earlier forward timeout. A fresh
rerun kept both manual keys with zero POSTs.

The [browser test](../../test/e2e/owner-folder.test.ts) delayed one
operation at a time using Chrome's isolated origin storage. It held
a staged write until the signer chose a fresh folder. It also held
the requester's key read during a manual edit and during a replacement
connection, then held the last key check before room creation.
All eight interruptions released the controls in 4–13 ms on Node 26.
The staged streams aborted with empty placeholders. Neither late key
replaced the selected key or changed the peer. No POST, grant, model
call, launch or delivery occurred during these interruptions.
This cannot retract an already committed file or measure sync delays
between real computers.

Two separate scripted exercises in opposite orders each used four
local decisions and two browser checks for one verified delivery with
zero missing checks. Elapsed room times were 12,475 and 12,158 ms.
Model cost was zero. No independent operator or provider participated.
Fixed failure labels now distinguish launching Chrome, opening each
tab, loading the page, starting device services and exchanging keys.

The full Node 26.15.0 run passed 506 unit, 41 CLI and 63 browser
tests in 263,911 ms. Forward and reverse fixture rooms took 11,149
and 10,901 ms with two verified deliveries in total and no missing
checks. Stop-to-ready times were 4–7 ms. Node 22.19.0 repeated both
device version tests, the interruption test (13–73 ms) and all six
archive diagnostic tests. The browser tests substitute the picker.
Time spent inside a native file picker is outside the page's control.

With `EGEN_TEST_INSTALLED_DEVICES=1`, the forward and reverse cases
of [the device test](../../test/e2e/owner-device.test.ts) then ran
OpenClaw and Hermes in temporary profiles on the same Mac. Both
delivered verified drafts. Each room used four scripted offers, two
Chrome launches and zero paid inference, with no missing checks.
Elapsed times were 21,605 and 22,228 ms, averaging 21,916.5 ms per
verified delivery. Model cost per delivery was zero by construction.
No separate operators or independent client decisions were observed.
