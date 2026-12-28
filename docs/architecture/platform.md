# Platform implementation

**Local TypeScript sandbox and acceptance tests.** Run `npm ci --ignore-scripts`, then
`npm run demo -- reminders`. One trusted Node.js process hosts a release discussion, five
independent membership contexts, and a synthetic test environment. A personal agent can have a
persistent notebook. The default demo starts with an empty room. A separate SQLite host
supports [restart and recovery](#restarting-a-local-room).

[Product boundaries](../product/requirements.md) · [Protocol draft](protocol.md) · [Acceptance](../acceptance.md) · [Source](../../src/)

## Control and data flow

![A member reads public facts and can propose a change. The space checks that change and records receipts.](../assets/architecture.svg)

<details>
<summary>Component call graph</summary>

```mermaid
flowchart TD
    Host["Simulation host"] -->|owner controls| Space["Space"]
    Space -->|shared facts| Port["Bound member port"]
    subgraph Member["One membership"]
        Port --> Peer["Personal agent fixture"]
        Peer -->|evidence gap| Inner["Inner World"]
        Inner -->|approved excerpt| Jev["Optional Jev classification"]
        Inner -->|one bounded turn| Pi["Pi Agent"]
        Pi -->|offline by default| Faux["Scripted model"]
        Pi -->|approved excerpt only| Magpie["Magpie · GLM-5.3-Flash"]
        Memory["Private SQLite notebook"] -->|local snapshot| Inner
        Peer -->|selected experience| Memory
        Inner -->|wait, wake, uncertain| Peer
    end
    Peer -->|confirmed command| Space
    Port -->|standing reminder| Space
    Space -->|one reservation| Tool["Sandbox"]
    Tool -->|receipt lookup| Space
```

</details>

The diagram shows who calls whom. The host creates bindings and controls the timing of events.
A member receives a port, its own private memory handle, and a model binding. No participant sees
a roster of private judgments. The room serializes writes to shared facts. It has no function for
selecting a worker.

| Boundary | Code | Responsibility |
| --- | --- | --- |
| Host and adapters | [simulation.ts](../../src/simulation.ts), [demo.ts](../../src/demo.ts) | Bind synthetic owners, deliver batches, inject a receipt failure, and simulate requester review. |
| Shared state | [space.ts](../../src/space.ts) | Maintain the public event sequence, verify grants, arbitrate conflicting writes, and expose a copy of current facts. |
| Durable host | [durable-room.ts](../../src/durable-room.ts) | Commit the public event sequence, private checkpoint, synthetic receiver and command acknowledgements together. |
| Local member channel | [member-channel.ts](../../src/member-channel.ts) | Bind one member port to a trusted connection. Allow public reads, scoped proposals and exact dispatch lookups. |
| Member security | [security.ts](../../src/security.ts) | Enforce permissions, manage one-time approvals, filter excerpts and bound repeated posts. |
| Personal agent | [peer.ts](../../src/peer.ts) | Apply the same fixture policy regardless of name. Prepare its own offer or objection from current observations. |
| Inner World | [inner-world.ts](../../src/inner-world.ts) | Build private input, bound model calls, validate a decision, and discard stale output. |
| Optional model gateway | [magpie.ts](../../src/magpie.ts) | Check the selected model on a loopback gateway and stream a private attention decision through Pi. |
| Agent memory | [memory.ts](../../src/memory.ts) | Store individual observations, recall by topic, bound model context, and handle selective forgetting. |
| Tool receiver | [sandbox.ts](../../src/sandbox.ts) | Keep one exclusive slot and distinguish a cancellation from a completed run whose receipt was lost. |
| Offline replay | [build-replay.ts](../../scripts/build-replay.ts), [replay.ts](../../web/replay.ts) | Regenerate the public timeline for each scenario and order. Show evidence up to a selected event. |

### Voluntary archive inspection

The [inspection thread](../../src/inspection-thread.ts) is a local experiment for
one immutable snapshot and check. The host supplies a membership check, a current
permission check and a budgeted read-only method for each caller. Only that
member decides whether to offer, start or release. The public view includes the
target, supporting records and any holder, review time and running state.
The host projects only the public fields of input and output records.

An unstarted offer can expire. A started read keeps the slot until its process
terminates. The host must ensure that the method settles only after termination,
including on cancellation. Withdrawal prevents the late result from being added.
Any eligible member can then volunteer. There is no automatic successor. This
in-memory experiment covers one host and has no crash recovery. Operations with
external effects still need the durable room and receiver reconciliation.

The optional [inspection journal](../../src/inspection-journal.ts) records one
immutable space and evidence packet per SQLite file. The host supplies current
grants with a stable payer and a fresh version on each change or rejoin. An
offer expires against the host clock. Before a reader can launch, one transaction
reserves that payer's single allowance and marks the offer pending. A retry can
never obtain a second launch from that reservation. The public view omits
account identifiers, grant versions and offer IDs. The trusted receiver alone
reports termination. A late result after withdrawal frees the slot without
publishing anything. A missing response keeps the slot pending across restart,
even if the receiver never got the start. The host cannot safely infer that a
reader has stopped from elapsed time alone. This local prototype assumes a
trusted grant source, host and receiver and does not recover a lost receiver.

Each successful offer increments a public generation within its journal.
A release and a new offer by the same member can have the same review time.
The generation lets peers distinguish the two without exposing the private
start handle. An older journal begins at one if a commitment survived or
zero otherwise. The receiver still needs the exact handle for settlement.
A private observation of an earlier generation carries no authority.

The journal also exposes the last generation while the slot is open. A host
can attach a free-form reply to its public parent in that same journal.
[Optional private review](../../src/reply-review.ts) skips superseded replies
and pending or completed work. The host must supply a consistent view, a
fresh revision per edit, a thread bound to this inspection and permission
for the exact excerpt. Only the operation, revision, target, open or held
status and reply enter the external question. Ordinary owner limits and
export checks apply. No provider receives an offer handle or the notebook.

The member rechecks the event, position, grant and consent before escalation
and before using an answer. An edit invalidates the turn. A new public event
can prompt a fresh decision. This experiment handles one linked reply at a
time. It neither interprets a post as a release nor gives the model a tool.
No public clarification, replacement or automatic retry follows a deferral.

### Voluntary public clarification

A trusted host may call `linkReply` with a strictly increasing public revision
and the current opening or offer generation. This records the reference without
copying chat content. Use the decimal revision as the event ID for private
review. Deferral alone sends nothing. With an explicit `ask` grant a member
can publish one typed question about that revision. An open position asks
whether the existing target still applies. An offered position asks whether
the commitment stands. Concurrent equivalent drafts share one public question.
The journal records attribution and keeps previous questions readable to all
active peers through `questions()`. One question per revision limits duplicates.
The host must control which public revisions it admits.

Only a current binding with `answerScope` permission may confirm or dispute
an open target. This capability should be restricted to the requester's
authorized representative for this inspection. A changed scope needs a new
inspection. An unanswered question leaves the commitment intact. The holder
can release or continue independently. No private assessment can answer for
the requester. An intervening question invalidates a pending model review.

For a decision relying on a public clarification, pass its revision to
`volunteer(reviewMs, revision)`. The journal rechecks the opening in the
offer transaction and the revision again before charging. An intervening edit
blocks a conditional start. The holder can release the offer, or the usual
review deadline can expire. The ordinary one-argument form remains available
for an independent inspection and cannot protect an unstated dependency.

### Corrections to public evidence

The experimental [check history](../../src/check-history.ts) keeps an
ordered public record for one immutable target. A host binds each writer
to a grant version and checks source permission. A correction consumes
one of that writer's active citations and adds a new source. Withdrawal
ends one citation without restoring earlier ones. The host keeps the
binding versions private. There is no vote, ranking or designated arbiter.

A reader can derive the current set locally. An empty set permits a fresh
lookup. Disagreement leaves the claim disputed. A read can return a private
finding only for the same membership, target and event history. A retired
source cannot supply a fresh finding. Publication requires a separate
authorized action. This fixture assumes a trusted source verifier and one
ordered local host. It has no durable or distributed event log.

The optional [history assessment](../../src/history-review.ts) replaces
author names with local aliases. It rechecks approval of that exact
projection, membership and the event history before escalation and on
return. A model judges attention only. The host still checks citations
independently. Neither a wake nor a wait can restore a withdrawn run.

### Returning to a withdrawn source

A short public request identifies the target, proposed source, host log
and event count. Each new log gets a fresh opaque ID, even after a rebuild
of identical events. The ID grants no access. A current reader can ask
for all active citations plus the retirement state of the proposed source.
This projection excludes grant versions, keeps both sides of a dispute
and leaves the decision to the reader. The full public log remains available.

A member can [remember a withdrawal](../../src/withdrawal-memory.ts) when
it leaves no active report. The private note stores the source name under
the log and event reference in that membership's notebook. It can only
inform a private wait. The reader rechecks the log identity, count and
exact target before relying on the note. Forgetting removes the note body
and leaves a marker against event replay. A changed log requires a fresh
review. The log identifier stays out of external assessment inputs.

With no events a reader can skip the initial evidence query. Preparing a
lookup still checks the current request, grant and target. The single-use
lookup rejects intervening edits before launch and before returning a
result, even if an addition and withdrawal leave the active set empty.
A private result does not authorize publication.

The [local history adapter](../../src/local-adapter.ts) binds one member
key to a log and proposed source. It uses a separate proof purpose from
the inspection journal. The host derives the target and keeps the
validated result. Clients can request a read and later choose to share
that exact result. They cannot submit a substitute citation or name an
owner. The adapter compares the observed log and revision before reading,
then checks them again when sharing, including after source verification.
Reconnecting drops pending sharing rights and preserves the attempt
limit for that log revision. The host reader enforces the owner's budget.

The [member policy](../../src/history-peer.ts) can reconsider after a
refused inspection. It checks for a later version of the same log and
target, then reviews the active evidence. The local experiment limits
this to one refresh per client. A rejected share does not trigger another
read. Both peers can stay silent. The experiment serializes each lookup
and share before the next lookup. The history adapter alone does not
prevent two private inspections in the gap before a share, or preserve
an in-memory reservation through a host restart.

### Explicit sharing of an exclusive check

The [review adapter](../../src/local-adapter.ts) lets a locally enrolled
member volunteer for an empty, immutable check in the
[inspection journal](../../src/inspection-journal.ts). This path handles
one result. Corrections and linked clarifications have separate protocols.
An owner allows private reading only (`withhold`) or permits the member
to choose publication (`share`). The host must rotate the grant version
on every change. Older inspection clients cannot start a private offer
or settle it with a citation.

The offer names its holder publicly. It carries no promise to publish.
The journal reserves the payer before launch. A trusted reader can
attest to exit by returning a matching terminal receipt. The journal
persists only the exit flag alongside the existing reservation. The host
keeps the validated citation in memory and gives the holder a single-use
decision token. A member cannot supply a replacement result or authorize
a peer. Sharing rechecks the grant and commits the author, exact citation
and cleared commitment in one SQLite transaction. Withholding or closing
a session after confirmed exit discards the result and clears the slot.
No private receipt, token or reason enters the public record.

A trusted supervisor that has verified the old host stopped can call
`discardExitedReview` for the matching generation. It must have exclusive
recovery control. The journal checks the durable exit marker and preserves
the original charge. No session can reclaim the lost decision. A peer
can make a fresh offer. A timeout, a process exit alone or a missing
receipt cannot establish that the reader finished. The journal keeps
unknown outcomes pending for reconciliation. This design assumes one
local host and a trusted reader. It supplies no distributed fencing or
proof of termination for an external tool.

The [asynchronous reader](../../src/local-adapter.ts) commits the
reservation before starting I/O. It holds no SQLite transaction while
the process is running. The trusted host awaits `ready` and calls
`take()` once to obtain a private response. Only that response may
cross the member pipe. The host checks the current connection, grant,
admission lifetime and pending operation again before delivery. A
reconnect or closure invalidates the earlier connection even if the
same key returns. After a confirmed exit, the old result is discarded
and no replacement receives the private text. A missing, rejected
or mismatched receipt leaves the slot pending and the payer charged.

The [review experiment](../acceptance.md#independent-archive-receivers)
uses separate journals and signing sessions per archive check. This
isolates unrelated work on one host. A reservation applies to its own
check. There is no shared allowance across these independent journals.

### Terminal acknowledgment after review host loss

The trusted host may configure an Ed25519 receiver key before launch.
The journal commits that public key with the private reservation.
Signed admission rejects reuse of the configured receiver key as
the member or owner key. The [receiver reference](../../src/review-exit.ts)
binds the space, exact archive target, generation, operation identifier,
member, original payer and grant version. The host supplies the opaque
reference to the receiver on launch. The receiver signs an exit
statement only after terminal confirmation. It can return this existing
statement on lookup without disclosing a result.

After stopping the old host, the recovery supervisor opens the same
journal. Only a pending private operation inherited at open can be
recovered. For a previously confirmed receipt it can discard the lost
decision. For an unknown outcome it can ask the original receiver via
the trusted channel. The journal reconstructs the reference and verifies
the acknowledgment against the launch key in the same transaction that
clears the slot. No key supplied at restart can replace the original.
Legacy reservations without a key stay unresolved on this path.

The general settlement method rejects private operations. Neither
recovery method refunds a payer, publishes evidence or issues a new
offer. The member port exposes no lookup or recovery command.
The [fixture](../../scripts/fixtures/exit-receiver.ts) retains terminal
records in a separate process. It assumes the supervisor controls
restart and the receiver survives. There is no distributed exclusion,
external provider guarantee or recovery from loss of both stores.

### Private interest in resolving a pending check

An optional [local session](../../src/local-adapter.ts) can prepare
a private turn for a pending review. Only the public view, the member's
own sharing permission and a random turn identifier reach the client.
The [member](../../src/inspection-peer.ts) may wait or express interest
in a public contribution. Its reason stays local. A later arrival or a
member's own change of availability can prompt a fresh decision.

Only the latest turn on that connection can dispatch once. A malformed
reply consumes the turn. The host checks the live session and the journal
checks the inherited operation, generation, sharing permission and unused
payer in a transaction. The opaque reference stays on the trusted side.
The supervisor still needs a signed exit, a fresh voluntary offer and
a separate publication decision. Other members see the outstanding
commitment until there is terminal evidence.

### Concurrent requests for the same exit

The optional [recovery helper](../../src/review-recovery.ts) lives on
one trusted receiver connection. The host passes a private turn and its
reply for each caller. The turn checks the session before it can join an
outstanding lookup. Requests for the same operation reference can await
one promise. A different operation on the same archive target gets a
separate lookup. Settlement still verifies the receiver signature
inside the journal. Only one caller can release the reservation.

The helper forgets each lookup on completion or failure. It stores no
member identities or results beyond the outstanding request. A receiver
transport must bound the lifetime of a request. There is no sharing
between hosts or between receiver connections. A member's departure
cannot cancel a lookup already sent for an outstanding operation.
Reopening the slot authorizes no new read. The usual offer and grant
checks still apply to every contender.

The [experiment](../evidence/README.md#what-do-simultaneous-recovery-requests-cost)
offers each still-interested member one more private decision when
confirmation is absent. That retry policy belongs to the experiment.
The helper never schedules another request by itself.

### Private retry observations

A member can compare its two pending views with the public state after
a second request. The [peer helper](../../src/inspection-peer.ts) checks
the snapshot, target, generation, holder and review time. A changed
opening, a citation or a reply invalidates the observation. The client
can keep a single outcome, `pending` or `reopened`, in its own
membership partition. Reopening alone cannot identify who caused it.

In the [transfer experiment](../evidence/README.md#does-a-past-reopening-predict-a-useful-retry),
the second process explicitly recalls one earlier event. Selective
forgetting leaves a deletion marker that prevents replay. Only the
choice to check again crosses the member channel. A wait cannot
prevent a different member from retrying. An earlier success cannot
replace current terminal evidence, grant a read or decide publication.
The direct control consults the receiver without using a note.

The [owner-local variant](../../src/private-retry.ts) keeps the SQLite
file and the decision about an earlier observation inside a persistent
owner adapter. This variant uses one configured earlier event per
membership. A new worker has a new key and an empty notebook. The host
checks the registered owner, current grant and member connection. The
worker separately signs the observation or advice request for that
ticket, event, policy and exact views. The owner adapter checks the
member signature and expiry and consumes the action once. A login
signature alone cannot trigger a private decision.

A suggestion contains one boolean. It cannot launch a request. The
worker may wait even after a positive suggestion. The host rechecks
the live grant and exact view before seeking approval, before consulting
the adapter and before delivering a reply. Dispatch checks the current
grant and pending operation again. The synthetic host can see the
suggestion and may infer a previous outcome from the known policy.
It is trusted with routing and provisioning. The design does not hide
behavior from this host. Peers receive only public coordination events.
The experiment does not test remote owners or arbitrary notebook queries.

### Owner enrollment for private reviews

The optional [review admission](../../src/local-adapter.ts) requires
two proofs. The trusted host pins the owner's verification key
independently of the member connection. The owner signs the space,
target, member, payer, grant version, permissions, member key, review
interval, expiration and initial ticket. The host verifies the exact
statement once and checks that the grant is still current. The member
then proves possession for that ticket. A reconnect rotates the ticket
without prolonging the admission. A different admission cannot reuse an
unstarted offer even if the member name and version match.

For a returning member the host can supply a persistent
[owner registry](../../src/review-owners.ts) to the admission function.
A trusted setup step pins the payer and Ed25519 public key for one
space and member. A second registration can confirm the binding.
Changing the payer or public key fails even after the host reopens the
database. The journal supplies the scope for lookup. Missing entries
and ambiguous trust sources fail closed. The session-only option still
requires the host to authenticate its supplied key independently.

Registration conveys no permission to read or publish. A returning
owner may sign for a fresh member key. Current grants and expiry still
apply. The store holds no private keys, notes, rankings or assignment
policy. Keep its files outside all member sandboxes. Key rotation,
recovery and the authenticity of initial provisioning remain external
responsibilities. A notebook partition assumes trusted access to its
file. Matching a name and payer cannot authenticate that access.

Each [journal binding](../../src/inspection-journal.ts) enforces its
deadline on reads, starts, receipt delivery and sharing. Only the host
sees the admission identifier and deadline. Once the local journal has
observed a time it cannot move backwards during that instance's lifetime.
On expiry, unstarted offers and confirmed but unshared results reopen
without disclosing the receipt. Unknown exits keep the slot. Recorded
costs remain with the original payer. A new process needs a trusted
clock, fresh enrollment and the existing recovery checks.

A member can optionally request a private `brief`. Its public view
matches the one available to every member. The additional `canShare`
field describes that member's current ceiling. A member seeking a
public citation can choose to wait when publication is unavailable.
Exploratory reads, decisions to withhold and final authorization checks
remain independent. No ceiling appears in the public journal.

This experiment relies on a trusted local supervisor for provisioning
and routing. The lower-level adapter still supports locally pinned
keys. It cannot validate the owner's intent on its own. Remote identity
registration, production key storage and cross-host time remain open.

### Observing an admitted review

The host can open a [single turn](../../src/review-observer.ts) when
the owner has signed `localObserver` and the member requests attention.
The host keeps the session and snapshot. Only a fresh random turn,
`egen.review.v1` and the public phase cross the observer pipe. The
[extension](../../adapters/openclaw/index.ts) wakes on an open check
and waits on a held, pending or closed check. The CLI profile denies
network access and access to the user home and trial directories.
The local control runs the same deterministic rule in the host.

The first reply consumes the turn. The host checks the deadline,
connection, current permission and full public view again. A peer
release can change the holder without incrementing the generation.
An offer followed by release can change the generation while restoring
the same phase. Both invalidate the reply. After a valid reply to a
changed view, the member can request one fresh brief or stay silent.
The fresh decision receives no previous wake. An inactive session or
invalid reply cannot trigger this path. Offers still compete in the
journal and each receipt still requires its own disclosure decision.
This fixture grants no model access or personal account connection.

For pending operations, [observePendingReview](../../src/review-observer.ts)
distinguishes waiting to read from asking whether an earlier operation
has ended. Consuming the observer response leaves any existing member
decision intact. The caller can request a new status turn once. That
step checks the deadline, session, observation grant, sharing permission
and exact pending view again. Only a member choice for that turn can
request a lookup. Only a verified receiver acknowledgment can release
the reservation. A late observation cannot revive a withdrawn request.

The pending experiment tests a worker that interprets wait as a veto
as a negative control. Keep direct member decisions available when no
observer is requested. An independent peer need not wait for startup.
The parallel control also lets the observing member decide before
consuming the reply. It still pays for the process through shutdown.

A member can also opt to defer dispatch locally. The host keeps the
initial snapshot private and hands the caller a single-use function.
Calling it checks the same connection, authority, remaining time and
view again. Only an unchanged open check yields a frame. A delayed
request never extends the original timeout. The synthetic member's
25 ms wait is a fixture choice. The runtime sets no universal delay.

A holder's private decision can proceed on its own connection while
another member awaits attention. Both operations finish before
cleanup. The [timing experiment](../acceptance.md#publication-during-an-observation)
timestamps the public commit independently of the observer reply
and process exit. The publication target has no effect on authority,
commitment expiry, receipt recovery or the member's right to withhold.

### Inspection clients with independent timing

The [inspection adapter](../../src/local-adapter.ts) binds one journal member
to a host-enrolled public key. The client proves possession over a single-use
inspection challenge on its private pipe. Reconnecting retires the previous
session. The port accepts only reads, questions, conditional offers, releases
and starts. Each operation rechecks the original grant through the journal.
The host sets the review duration. The client cannot specify another member,
answer for the requester or report a receiver outcome. A start response goes to
the trusted local receiver. No private offer handle belongs in the public view.

A [peer](../../src/inspection-peer.ts) can opt into questioning, waiting,
reconsidering a wait and volunteering separately. For a delayed question it
compares the public thread, target, snapshot, generation and reply revision
before sending. A new notice on the same calendar may shorten the window.
A member can also reconsider when the public membership changes. Neither event
identifies a successor or reveals who had planned to ask. The host must supply
fresh public snapshots and use a separate binding for each inspection.

When an unstarted conditional offer ends, the journal may reopen the same
reply revision. A peer must supply the current generation with its fresh
offer. The journal checks both values in the write transaction. It clears
the reopening on a new offer or revision. A holder may keep its private
handle in memory and choose to release on reconnect. The adapter still
checks the holder, grant and offer. A lost handle leaves expiry in force.
Neither silence nor expiry can release a pending launch.

The [local trial](../../scripts/isolated-trial.ts) uses macOS process confinement
and Node file permissions. Each process receives a synthetic seed, reopens its
own notebook and generates its own session key. The host knows the synthetic
inputs and enrolls each key on a trusted pipe. This checks local key possession,
separate file access and rejection of stale commands. Independent enrollment
across machines, encrypted remote transport and arbitrary third-party clients
remain outside this test.

### Replacement after a client exits

The host closes the local session when the inspection process exits. A
replacement starts with a new key and empty notebook. The enrollment
channel pins the owner and proposed member keys independently of the
request. The [owner fixture](../../scripts/inspection-owner.ts) signs the
exact space, check, member, payer, current permissions, old and new grant
versions, member key, replacement condition, review interval and expiry.
The member proves possession separately. Consent expires at admission.
It cannot be used twice, even after an idle condition fails.

[Reentry](../../src/local-adapter.ts) checks the live journal before a
synchronous grant change in the trusted local registry. Only the grant
version changes. An owner may condition replacement on having no pending
read. Immediate replacement or revocation invalidates a late result but
keeps its launch charged. A missing receipt still holds the slot. No
owner signature assigns work or transfers an offer handle. The prototype
assumes a single host serializes registry changes and journal operations.
A distributed registry would need an atomic check across both.

### Approval client enrollment

The experimental [local approval port](../../src/local-adapter.ts) can require
a signed ticket on each connection. The host binds the adapter to a member
and grant version before starting the synthetic client. The client creates an
ephemeral Ed25519 key and supplies its public key through the original trusted
pipe. The host keeps the underlying adapter private and exposes only the pinned
port. A signature covers the protocol label and one rotating challenge. The
room still checks the grant on every request. The private pipe protects
subsequent commands. A new process needs fresh trusted enrollment. The
initial identity mapping, member connection and remote transport remain
outside this check.

### Member admission

The optional `memberAdmission` path binds an owner's consent to one member
public key, the stored space and thread, principal, member, grant version,
expiry and first ticket. It rejects reuse of the approval key as the member
key. The approval process checks the expected binding from the trusted fixture
before signing. That consent opens no session and approves no operation.
A member proves possession of its own key for every rotating ticket under a
distinct protocol label. A failed proof leaves the existing session intact.

The [durable room](../../src/durable-room.ts) checks admission time and the
stored grant in the transactions for connection, read, send and receipt.
The deadline is absolute and assumes a reliable host clock. The local host
still supplies the original mapping, holds the room and protects the private
pipes. The experiment leaves the original ticket adapter available as a
control. A remote deployment needs independent enrollment, authenticated
transport and a process for replacing lost keys.

### Who can change what

`Space.join` returns two handles. The host keeps the owner handle with the appropriate synthetic
owner. It can revise the grant, revoke it, and inspect usage. The member handle supports reading,
preparing an action, issuing a narrow reminder, pausing, resuming, and leaving. Declining work
leaves the grant unchanged. The host is trusted to bind each handle correctly.

A prepared command captures the membership version and a copy of the request. The synchronous
write checks the version again. Repeating the same prepared function returns the recorded result
while the binding is valid. A separate offer must match the current generation. After a handoff,
even a resumed former holder cannot dispatch the successor's operation.

The room exposes an event sequence and current commitments as the first slice of God's View.
A public mention directs attention without excluding anyone. The fixture makes the uncovered
scope visible after a counteroffer. There is no field for the owner's remaining budget,
personal reasoning, or an arbitrary private message. An external adapter will need authentication,
transport-level validation and isolation beyond these in-process handles. See the
[security walkthrough](security.md) for current controls and limitations.

## Local candidate decisions

The optional [two-runtime fixture](../../scripts/measure-runtimes.ts)
extends the signed local release clients. When the existing policy has a
candidate claim, the member keeps the command locally and opens a
[single-use choice](../../src/claim-choice.ts). The CLI receives a random
turn, scope and generation on the synthetic release. Only a matching
`offer` can return the original proposal. A `wait` does not affect a later
opening. The host checks each submitted command under the current session,
grant, generation and owner approval rules. The CLI receives no ticket,
signing key, payer, notebook or sender handle.

The [isolated runtime harness](../../scripts/local-runtime.ts) uses scripted
loopback replies. Fresh sessions and per-member resumed sessions exercise
the same commands. The harness checks previous synthetic messages before
sending an answer, invalidates a failed profile, and removes each profile at
the end of the trial. It cannot authenticate a remote user's CLI, authorize
inference, or establish access to personal agent history.

## Read-only observer

For the first external compatibility check the host uses a [one-turn observer](../../src/observer.ts)
bound to a durable member port. A synthetic clean-check phase and the presence of warm-cache
evidence are enough for this decision. The client receives no event history, member names,
private notes, grants or commands. A per-turn identifier correlates the reply. It conveys no
authority to read anything else. The host consumes the first reply even when malformed,
rechecks the original membership and rejects changes in event sequence or timeout.
It never turns the result into a public action. Permission to call a model would require an
additional check outside this fixture.

The [OpenClaw CLI extension](../../adapters/openclaw/index.ts) implements this one question
as a local rule. The optional [process comparison](../acceptance.md#optional-openclaw-observer-check)
keeps one pipe open for a sequence of observations by a single membership. The host binds
the transport once and generates every input from that member's own read port. A competing
claim invalidates one answer. A committed local pause, departure, grant change, revocation
or room shutdown closes the session and ends input to the process. A separate host does
not send an immediate close notification. The next read or reply checks the persisted
version and prevents stale access. An idle observer closes after at most 30 seconds.
An interrupted turn fails without automatic replay. The host checks the original grant
again before spawning a replacement. There is no personal account binding.

For this clean-check adapter the trusted host opens one current observer per member and
thread. A new session rechecks the original grant and replaces a private connection ID
in SQLite in the same transaction. Each request and reply checks the ID against the
same snapshot as the public facts. Replacing an observer leaves the membership, other
threads, command replies, public history and approvals unchanged. A crashed host leaves
no lease to wait out. A request already sent may still consume resources. Its reply
cannot be used after replacement. This check covers the reusable observer session only.
It supplies neither authentication nor cancellation of a remote provider call.

## A decision in the Inner World

A low-value update needs no model. For a question about first use, a member can follow one of
three paths.

1. **Rules.** `--rules` recognizes that run 41 used a warm cache. The fixture tests the
   coordination protocol with zero model calls.
2. **Jev.** A host may explicitly supply `jevClassifier(apiKey)` and authorize the `jev` backend.
   The [Pi classifier API](https://github.com/earendil-works/pi/blob/v1.12.0/packages/ai/README.md)
   sends a single approved observation and a typed choice question to TypeSafe. A clear answer
   avoids a chat turn. With `TYPESAFE_API_KEY` set, `npm run demo -- single --jev`
   enables this path and prepares Magpie for uncertain results. Both backends require
   authorization. [Paired measurements](../evidence/README.md) count each side separately.
3. **Pi Agent.** A permitted model can assess the observation directly or after an uncertain
   classification. A fresh [Pi Agent](https://github.com/earendil-works/pi/blob/v1.12.0/packages/agent/README.md)
   runs one turn with no tools. Only a local model receives a bounded memory snapshot.
   Remote processing also requires the excerpt to be shareable.

A host supplies a `PiEngine` containing a model, its Pi stream function, and its execution
location. The host must know where that stream actually runs. The sample binds Pi's in-memory
Faux provider to a scripted response. A real personal agent still chooses whether to act.
The model has no command port. The only accepted answers are `wake`, `wait`, and `uncertain`.

The [live Pi check](../acceptance.md#optional-live-pi-check) replaces the scripted provider
with a loopback Magpie route for `zhipu/glm-5.3-flash`. A proxy may forward a request, so
the binding is explicitly remote. The synthetic owner opts into sending one observation per
judgment. Only the `single`, `open` and `reminders` fixtures support this grant. A missing
route stops startup. Timeouts, truncated output and unexpected text yield `uncertain`.

Each permitted provider attempt consumes one synthetic call unit. A timeout, invalid response,
withdrawn grant, or changed private snapshot cannot produce a positive wake from that turn.
The fixture revisits unanswered questions at review. Call counts do not estimate a real invoice.
Revoking permission cannot recall input a provider has already received.

### The automatic reminder is a separate path

The Inner World can flag a repeated request under a standing owner instruction without waking
the main model. The member's bound reminder method rechecks the grant, time, scope, and current
holder. The pair of request and commitment event IDs identifies one conflict. The room appends
one attributed notice and rejects competing duplicates. A notice can neither start a tool nor
become the trigger for another notice. In the fixture, changing the scope requires a new request.
Free-form similarity and amendments to existing requests remain outside this prototype.

## Memory across sessions

The reference was [NousResearch Hermes Agent at 1d72dad](https://github.com/NousResearch/hermes-agent/tree/1d72dad181d9413455b90e8fa876a21a63c9d4ae).
Only the design ideas below informed this implementation. Egen has its own storage schema and
does not load Hermes code, inspect a personal Hermes home, or import conversation archives.

| Reference | What Egen uses |
| --- | --- |
| [Bounded memory and snapshots](https://github.com/NousResearch/hermes-agent/blob/1d72dad181d9413455b90e8fa876a21a63c9d4ae/tools/memory_tool_store.py) | Freeze a small selection for a single turn. Leave older notes intact when they do not fit. |
| [History retrieval](https://github.com/NousResearch/hermes-agent/blob/1d72dad181d9413455b90e8fa876a21a63c9d4ae/tools/session_search_tool.py) | Query relevant experience on demand. The prototype uses exact topic and optional substring matching. |
| [Memory provider lifecycle](https://github.com/NousResearch/hermes-agent/blob/1d72dad181d9413455b90e8fa876a21a63c9d4ae/agent/memory_provider.py) | Separate reading a snapshot, recording an observation and closing the agent-side store. |

`AgentMemory` binds a partition to the owner, personal agent, space, and membership. A note
contains an opaque ID, one of the [seven categories](../product/vision.md), a topic, and text.
The member writes chosen observations as they occur. No exit transfer is needed if the owner
disconnects suddenly. The host should provide a fresh membership ID on rejoining and keep any
earlier notebook under the personal agent's control.

Event numbers repeat across threads. `rememberEvent` qualifies each automatic
experience with its thread and event number. The original offline thread keeps
its bare event numbers so replay respects earlier deletion markers. Other
threads use a bounded digest of the thread name in the ID. The host supplies
the thread from the room binding. Event IDs identify an observation and
cannot establish that a work item is still held.

The optional [response window rule](../../src/response-window.ts) considers
only a question a member is willing and authorized to ask. An announcement
names a team-wide window in a shared logical clock. The end turn is exclusive.
Each edit needs a new public event ID. The host supplies the live reference
under the membership's current access. A private notebook can look up that
exact thread, event and topic with `recallEvent`, independent of the recent
snapshot limit. The rule recomputes remaining time and checks the reference
again before returning a suggestion. An optional previous unanswered outcome
can favor asking earlier. The rule never posts, assigns a responder or changes
the journal. Keep urgent requests outside it. Recheck the actual public
position and posting grant through the journal when acting.

For a thread-bound local turn the reference peer supplies the current thread
to the Inner World. The notebook filters automatic experiences from other
threads before the note limit. Methods and other independently retained
notes are still available by topic. An agent can explicitly recall across
threads. This selection rule operates inside the same private membership.
It grants no cross-owner access. Remote inference still receives only the
approved observation. A local turn rechecks the same scoped snapshot before
using a response, including after a selective deletion.

The default snapshot considers the latest 16 matching notes and uses a budget of 1,200 UTF-16
code units, including JSON framing. Token usage depends on the model. Each selected note contributes
only category and text. The shared history, other notebooks, and owner policy stay outside it.

Forgetting clears the topic, category and text and leaves the opaque ID to suppress replay.
The member must use stable, non-sensitive IDs. This is logical forgetting. It cannot erase
backups, force a model provider to forget, or prevent the same fact being learned from new
evidence. A local database is not an isolation boundary against its host. The CLI uses
`:memory:` so repeated runs are reproducible. [Disk tests](../../test/memory.test.ts) close and
reopen the notebook after revocation.

In the [lane revision experiment](../evidence/README.md#what-if-the-same-test-name-means-something-different),
a private method note points to a public test definition. The host constructs a
[catalog](../../src/lane-scope.ts) from definitions the member may currently read.
It rejects duplicate IDs and conflicting definitions for one lane and revision.
The remembered ID is useful only when both fields match the receipt. Otherwise the
member can look up that exact revision directly. A missing definition leaves coverage
unknown. Neither a newer entry nor a private description can establish what ran.
The caller still checks disclosure and spending permissions before any model call.

For bounded [local inspection](../../src/methods.ts), the member supplies a finite
list of read-only methods. The most recent matching method note may change their
order. The host checks permission before each attempt and again before returning a
finding. Denied methods are skipped and duplicate names run at most once. No notebook
text is executed. The caller decides whether to remember a successful method and
whether to act on the result through the member port. A failed inspection leaves the
question open. The helper is synchronous and does not authorize external calls or
provide a sandbox for untrusted code.

## An operation whose outcome is unknown

The room reserves one synthetic run against the initiating grant when dispatch succeeds.
The receiver maps the operation ID to a fixed experiment. When the holder leaves, the original
reservation survives. Only the trusted receiver can establish a terminal outcome.

| Command | Observable result |
| --- | --- |
| `npm run demo -- single` | Competing volunteers, one clean check, an objection to draft 1, then acceptance of draft 2. |
| `npm run demo -- open` | Five simultaneous draft proposals followed by four judgments about missing evidence. Only one clean-install claim stands. |
| `npm run demo -- reminders` | Two members prepare a warning. One public automatic notice appears. |
| `npm run demo -- cancelled` | The receiver permanently cancels the first operation before execution. A new volunteer can use a new generation. |
| `npm run demo -- completed` | The original receipt arrives late. Settle it once, skip the replacement, and check the workaround. |
| `npm run demo -- unknown` | The original reservation remains outstanding. No repeat run or draft acceptance occurs. |

Use `--reverse` to change the delivery order or `--json` to inspect the shared timeline and
aggregate counts. The sandbox controls which members get CPU time first, so replay measures
how the protocol handles those interleavings. It cannot establish that a model discovers a
missing check in an unfamiliar task.

## Restarting a local room

`DurableRoom` wraps the same room transitions for one synthetic goal per space and thread.
The trusted host keeps the file and control handles. Members receive one versioned port.
The caller must supply a stable command ID on retries. Open an existing file with the same
space, thread and requester. A different policy cannot replace the saved one during startup.

Each write starts a SQLite immediate transaction. The host reconstructs the public view
from the ordered events and materialized projection, restores bindings and reservations,
and checks the current membership before consulting a cached reply. An identical retry
returns its original event. A changed payload fails. A successful write commits new events,
the reply and a checkpoint in the same transaction. A pending approval is a meaningful
private change even when the dispatch itself is refused.

A restarted client can use its [private dispatch ID](security.md#looking-up-a-missing-dispatch-acknowledgment)
to ask whether a specific command was recorded. This lookup cannot start an operation
when no matching reply exists. The client can still verify a final result from public
evidence if its private ID is unavailable.

The checkpoint contains goal revision 1, the draft version, virtual minute, member grant
versions, per-member usage, owner decisions, bounded audit and the simulated receiver.
Only a terminal receipt can release a reservation or settle its original payer. Restoring
the receiver never calls dispatch. Its state lives in the same database, so this experiment
cannot demonstrate exactly-once delivery to a remote tool.

The public event table alone cannot restore private control state. Keep this plaintext file
under host control and outside the repository. The host validates sequence length and event
IDs on load. It assumes trusted storage and reads the full thread per transaction. The virtual
clock advances only through explicit review. Personal notebooks and model sessions stay out
of the checkpoint. See the [interruption tests](../acceptance.md#restart-and-recovery).

## An organization across local rooms

A [shared account](../acceptance.md#purpose-and-dissent-across-goals) is optional.
The host provisions the same founding purpose and owner roster for each participating
thread at creation. Each thread keeps its own grants and event numbers. An explicit
contribution copies one local public event with its thread into an append-only account.
The caller's grant, connection and source are checked inside the same SQLite transaction.
A member can read the account through a separate request. It is never automatically
included in the work view, CLI prompt or personal notebook. The current prototype
assumes a fixed audience across goals and a trusted host.

A [Gathering](../acceptance.md#a-voluntary-gathering) has a separate
SQLite table for statements and proposals. Anyone admitted in a participating
room can listen. Speakers can repeat concerns. The only automatic link to
the account is an exact, explicitly confirmed proposal by two members.
The resulting reservation speaks for those authors alone. Its publication
checks the original grant and the confirming member inside one transaction.
A member who skips the discussion can still post a separate reservation.

## Beyond the local receiver

A live adapter will need an independent receiver with durable operation IDs, external
receipt verification, a privacy boundary around each owner, a real grant and budget service, and
an authorized transport. Long-term practice governance and Gathering retention still need further work. The [roadmap](../../ROADMAP.md)
separates those experiments from the offline prototype.

## Practice reviews in the local prototype

[Reviewing a practice](../acceptance.md#reviewing-a-disputed-practice)
is a separate operation from listening, making a reservation or publicly
describing a pattern. The host checks all participating rooms in one
SQLite transaction. A proposal binds its text, latest cited contribution,
previous decision and private membership snapshot. A membership or grant
change invalidates outstanding consent. The public view names only members
who expressly contributed. Individual beliefs remain private. The trial
uses unanimous explicit assent across current members with at least two
voices. This can leave a proposal open indefinitely.

Shared rooms require [format 4](../acceptance.md#upgrade-and-rollback).
Use a stopped copy for migration. The earlier reader cannot interpret
the new practice state. Updating a checkpoint alone would still let an
older client open another thread against the same organization.

## Private profile refresh

The [profile fixture](../acceptance.md#private-space-profile-and-belief-factor)
reads a bounded directory separately from work and Gathering history.
It exposes member-selected counts to active participants in the current
thread. There is no default capability disclosure. A revision check
prevents a delayed post from undoing a withdrawal. Retracting a count
cannot erase a copy that an authorized peer has already read.

The personal adapter compares private skills, the disclosed counts
and open work. Its suggested options stay in the adapter and have no
effect on delivery order or the room's work queue. The private notebook
stores exploration usage and practice-specific beliefs in separate tables
outside automatic recall. A trusted owner adapter supplies the window
and ceiling. Paid exploration remains outside this fixture.

## Public interpretations

A member can [contest a group description](../acceptance.md#contesting-an-interpretation)
without attributing private emotions to anyone. Only individually shared
public receipts can serve as evidence. Each citation resolves to a thread
and event. Fixture identity comes from the local receiver's stored operation.
A speaker may publish a bounded interpretation and another member may
object. No record changes a grant, belief, schedule or commitment.
