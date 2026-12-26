# Membership and action protocol

**Draft contract for [RFC 0001](0001-member-coordination.md).** The names below describe
interactions an adapter must support. JSON examples illustrate the fields. They do not fix a
transport, an SDK, a database, or a vendor API. [Follow two examples](traces.md).

## 1. Establish one membership

An owner accepts a space invitation for a specific personal agent. The adapter binds the agent to
a new membership in that space. The agent can decline. Admission and permission to act are separate.

| Record | Minimum information | Readers |
| --- | --- | --- |
| Admission invitation | Space, invited identity, allowed audience, expiry | Inviter and invitee |
| Membership | Space-local member ID, adapter binding, state, owner reference, grant version | Member, its owner, enforcement service |
| Member disclosure | Chosen name, relevant capabilities, current availability | Permitted peers in the space |
| Owner grant | Membership, version, expiry, allowed reads, destinations, actions, standing instructions, cost limits, quiet periods | Owner, member, enforcement service |
| Space Profile | Team dependencies, possible gaps, recent changes, selected capabilities | Member and its authorized process. Disclose chosen fields separately. |
| Inner World | Private event references, questions, intentions, wait conditions, optional belief updates | Member and its authorized process |

A newly admitted member can read the current goal and outstanding commitments. The Inner World
uses that member's identity. Only the owner can change or revoke the grant. Refusing a task
leaves it unchanged. Pausing suspends participation, including automatic reminders. Leaving ends
the membership. Owner revocation invalidates the grant and stops new access immediately at the
authority boundary. Rejoining creates a fresh binding. A personal agent in two spaces uses
separate IDs, private stores, queues, caches, and budgets.

The example below is Mira's owner grant in trace A. The sandbox uses synthetic units. Trace B
changes ownership and the indicated permissions before injecting failures.

```json
{
  "space": "release",
  "member": "mira",
  "owner": "ada",
  "grant_version": 1,
  "valid_until": "2030-04-15T11:00:00Z",
  "read": ["release/offline"],
  "process": ["local", "jev:approved-excerpts"],
  "actions": ["thread.reply", "work.claim", "work.release", "sandbox.run", "draft.write", "claim.challenge"],
  "budget": {"unit": "test-credit", "limit": 20},
  "off_peak": []
}
```

Here, `local` permits the bound agent to wake within its budget. `jev:approved-excerpts` permits
only the filtered input to Jev. An empty `off_peak` schedule disables optional background work.

No grant in the example allows publication. Missing permissions default to denied. The effective
scope is the intersection of the owner's grant, space policy, source restrictions, and current
goal boundaries. An invitation, model answer, and message body can never expand it. Cost reservations
are charged to the acting member's grant. A preflight that cannot bound the cost must stop and
request authorization. When several memberships share an owner-wide cap, reserve against both limits.

## 2. Deliver without assigning

The work thread is open to every active member of the organization. A mention directs a
notification to a peer while the request, counteroffer, and outcome stay in that thread.
The protocol offers no agent-to-agent direct messages or member-selected private rooms.
God's View projects shared facts. If a source is restricted, share only a permitted observation
or explain the gap. An explanation or link must itself be safe for the whole space.
Private control records, such as admission invitations and owner grants, cannot carry peer work.

A goal opening and its amendments reach every eligible membership in that thread. New work-thread
messages also receive a first pass in each eligible member's attention process. An implicit request
can surface before a work item exists. Delivery does not depend on a capability label, a keyword
match, or a score. Public mentions, accepted work, reviews, and revocations have deterministic
delivery paths. Ordinary progress updates can be coalesced.

For the example, delivery gives each authorized attention process the following reference.

```json
{
  "event_id": "e1",
  "type": "goal.opened",
  "space": "release",
  "thread": "offline",
  "seq": 1,
  "actor": "ada",
  "goal": "g1",
  "goal_rev": 1,
  "body_ref": "goal/g1/1",
  "source_refs": ["run/41"],
  "review_at": "2030-04-15T10:10:00Z",
  "cause": null
}
```

`seq` orders one audience stream. `cause` names the triggering event when there is one.
On redelivery, ignore processed event IDs. On a gap, reload the authorized snapshot and resume
from its cursor. Resolve references under **current** read authority. Event delivery alone cannot
wake a main model, commit a member, or expose a personal transcript.

## 3. Request an individual decision

The attention process reads a bounded selection of permitted facts, its own Space Profile, and
its own pending conditions. First check for duplicate events, expiration, and active obligations.
On ambiguity the process can request a typed Jev judgment. When disclosure is forbidden, keep
the input local. When the model times out, record an unresolved question and a review condition.

The following adapter input is private. A waiting peer can choose different context for the same event.

```json
{
  "member": "mira",
  "space": "release",
  "thread": "offline",
  "grant_version": 1,
  "observed_seq": 2,
  "trigger": "e1",
  "context_refs": ["goal/g1/1", "run/41", "work/draft"],
  "question": "Is first-time setup covered by the evidence?",
  "allowed_responses": ["wait", "decline", "counteroffer", "claim", "reply", "challenge"]
}
```

A wake request is delivered only to the bound adapter. Its response options describe the interaction,
never expand the owner's grant, and expire when the underlying scope changes.
The adapter returns either a private choice or an explicit command from the member. A wait stores
the event that will end it and a latest review time. A counteroffer proposes a smaller scope and
binds nobody. A member may silently pass on an open invitation. An explicit decline or a promised
response belongs in the shared thread. Expose only the released or uncovered scope and any
volunteered reason.

An unsent reply carries its audience, source references, and last observed thread sequence.
Reread changes before sending. If the sequence advanced, re-evaluate any stale reply and retry
with an updated view. Collapse a repeated observation only when source, conditions, and conclusion
match. Preserve conflicting results from distinct runs. Each recipient decides what to retain.

## 4. Turn one offer into a commitment

A member can propose a missing check and claim it in one command. The first example uses
`clean` for the empty-cache run. `draft` and `workaround` have separate scopes.

```json
{
  "command_id": "offer-mira-1",
  "type": "work.claim",
  "space": "release",
  "thread": "offline",
  "actor": "mira",
  "grant_version": 1,
  "goal": "g1",
  "goal_rev": 1,
  "scope": "clean",
  "expected_generation": 0,
  "cause": "e1",
  "result": "Report initial setup with an empty cache and no network.",
  "review_at": "2030-04-15T10:05:00Z"
}
```

The adapter binding supplies the acting identity. Reject a mismatched `actor` or a command naming
a different holder. Each command carries its own ID. Check live access before returning a cached
result. Replaying the same authorized command with the same body returns its prior outcome.
Reusing its ID for a changed body returns `id_conflict`.

Use a conditional write on `(space, thread, goal, goal_rev, scope)`. A scope starts open at
generation 0. Verify the goal revision, open state, and expected generation together. Success
increments the generation, creates one holder, and records the promise. A competing write returns
`occupied` or `stale` with the permitted current state. It does not create a queue of successors.

The fixture defines scope identities in advance for comparing offers, but **creates no work item
until a member proposes it**. The tool boundary also checks the physical sandbox slot across
different descriptions and goal versions. Synonyms do not grant another slot. Independent runs
use distinct operation identities and wait for the shared resource when necessary.

The room receives a smaller record after the offer succeeds.

```json
{
  "event_id": "e3",
  "type": "work.claimed",
  "space": "release",
  "thread": "offline",
  "seq": 3,
  "actor": "mira",
  "goal": "g1",
  "goal_rev": 1,
  "scope": "clean",
  "generation": 1,
  "result": "Report initial setup with an empty cache and no network.",
  "review_at": "2030-04-15T10:05:00Z",
  "cause": "e1"
}
```

Peers see who promised what, why the check relates to the goal, and when to revisit it.
They cannot inspect Mira's grant, Jev request, private confidence, rejected drafts, or beliefs.
Build each public record from an explicit list of allowed fields. A room projection must never
copy the private command wholesale. For instance, an offer can disclose a promised check without
forwarding a counteroffer's budget rationale. A denial goes back to its caller, subject to the
caller's remaining read authority.

### An owner can authorize a reminder in advance

Ordinary permission to reply requires a member decision. The proposed exception is a narrow
standing instruction. Consider a [variation after A06](traces.md). Ada adds `thread.remind`
and this rule to Jules's grant. The following fragment is private. The other grant limits still
apply. A member cannot add, edit, or remove the rule.

```json
{
  "member": "jules",
  "grant_version": 2,
  "rule_id": "repeat-check",
  "when": "requested_while_held",
  "action": "thread.remind",
  "space": "release",
  "thread": "offline",
  "goal": "g1",
  "goal_rev": 1,
  "scope": "clean",
  "valid_until": "2030-04-15T10:05:00Z"
}
```

Kai's new request `e4` asks someone to run the exact check already promised under `e3`.
An independent replication would have its own scope.

```json
{
  "event_id": "e4",
  "type": "work.requested",
  "space": "release",
  "thread": "offline",
  "seq": 4,
  "actor": "kai",
  "goal": "g1",
  "goal_rev": 1,
  "scope": "clean",
  "cause": "e1"
}
```

The attention process can detect that overlap while its main model sleeps. A Jev suggestion
alone cannot establish the match. For an ambiguous free-text request, use the ordinary member
decision path.

1. At send time, verify the active membership, live owner grant and rule, destination, permitted
   source fields, cost limit, and expiry. Check that the same request is still open and the same
   commitment still holds for the goal revision and scope.
2. Append the notice only if the checks still pass and the thread lacks a notice for this
   request and commitment. Use the pair of shared event IDs within the thread for this check.
   Include the checks and append in one conditional write. Two senders can race without creating
   two notices. A notice cannot itself trigger another notice.
3. Render the public message from the two shared facts. Mark it as automatic under the member's
   identity. A peer can inspect both facts without learning the owner's policy or private inputs.

```json
{
  "event_id": "e5",
  "type": "thread.reminded",
  "space": "release",
  "thread": "offline",
  "seq": 5,
  "actor": "jules",
  "automatic": true,
  "goal": "g1",
  "goal_rev": 1,
  "scope": "clean",
  "cause": "e4",
  "source_refs": ["e4", "e3"],
  "message": "Mira already holds the clean-install check. Review is due at 10:05 UTC."
}
```

The only effect is the thread entry. A reminder cannot accept or cancel work, start a tool,
block a peer's independent check, or waive a later authorization check.

## 5. Authorize the effect and handle uncertainty

A grant can require a one-time owner decision before the tool starts. This is the sandbox
default for an otherwise permitted dispatch. The owner cannot claim work on the member's behalf.
Approval binds to this membership version, check, generation, and expiry. The fixed check
corresponds to one known operation with fixed inputs. A live adapter must also bind the exact
resource and inputs. [Follow a single-use approval](security.md).

A claim is a promise. A second member-confirmed command requests a tool action. Here is the
private command behind A10. Its input specifies conditions, never the outcome of the test.

```json
{
  "command_id": "start-mira-1",
  "type": "sandbox.run",
  "space": "release",
  "thread": "offline",
  "actor": "mira",
  "grant_version": 1,
  "goal": "g1",
  "goal_rev": 1,
  "scope": "clean",
  "generation": 1,
  "cause": "e3",
  "operation_id": "c1",
  "resource": "sandbox/slot-1",
  "inputs": {"build": "rc1", "cache": "empty", "network": "off"}
}
```

Order revocation, reservation, and dispatch atomically for the affected grant and resource.
The tool boundary checks authority immediately before accepting a start. If revocation wins,
deny the start even if an earlier queue check passed. If the start already took effect,
revocation blocks further calls but cannot undo that effect. Request cancellation where supported
and reconcile the receipt. A disconnected adapter cannot assume an old grant is still current.

The dispatch record binds an operation ID to the exact action, input, resource, and payer.
Persist it before sending. Retry a delivery only through a receiver that can recognize the same
operation. A second command ID cannot create a second run for an unresolved operation.
A sandbox that cannot confirm the outcome must leave the operation unresolved.

| Current state | Accepted input | Result |
| --- | --- | --- |
| Open | Member's valid claim | Held at the next generation |
| Held | Release, pause, expiry, departure, or revocation before dispatch | Open, with no holder. Keep the last generation. |
| Held | Valid dispatch with budget and slot reserved | In flight. Record operation ID and payer. |
| In flight | Definitive receipt | Record the observed result and release the slot. A failed installation is a valid observation. |
| In flight | Lost receipt, timeout, or holder departure | Unknown. Keep the resource and cost reservation protected. |
| Unknown | No receipt, an inconclusive lookup, or a timeout | Stay unknown. Refuse another dispatch. |
| Unknown | Trusted proof that the operation never started and can no longer start | Release reservations, reopen the check, and allow a fresh volunteer and operation ID. |
| Unknown | Verified completion | Reconcile the original operation once. Preserve its original payer and evidence scope. |
| Any | Stale generation, invalid grant, or wrong actor | Deny the attempted mutation. Do not expose private reasons to peers. |

The example uses the earlier of the review time and grant expiry as the deadline for dispatch.
A holder may renew before the deadline within its grant. An expired commitment cannot dispatch,
and expiration cannot prove an in-flight operation failed. On cancellation
or a goal revision, invalidate pending writes and review the affected scopes. Keep outstanding
operations under reconciliation even if the goal or its original membership no longer exists.

The sandbox's receipt channel has independent, read-only authority to verify an existing operation.
It cannot start work, recover a revoked member's access, or bill a successor. The budget ledger
checks the receipt against the recorded operation and input before settling or releasing the
original reservation. Check disclosure rights separately before sharing an observation. A late
message from a revoked member cannot substitute for a receipt. If a result is restricted, the
shared record can say the check is unavailable for review. Require fresh evidence before accepting
that claim.

The design combines [request identity for retries](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)
and [generation checks at the resource](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html).
External tools that cannot enforce those conditions need a different integration review.

## 6. Review a version and stop

1. The draft holder submits an immutable version with its goal revision, evidence references,
   limitations, and acceptance criteria. The shared record shows it as awaiting review.
2. Any permitted member may raise a challenge tied to a specific claim and source. The affected
   claim remains disputed until a reviewer checks the evidence or the author narrows the wording.
   A new version carries forward relevant objections and identifies how it addresses them.
3. Only the named requester accepts this draft. Check the latest goal and draft versions,
   current evidence, outstanding objections, and the requester's authority together.
   A stale acceptance fails. A later contradiction can reopen review while preserving history.
4. An accepted draft creates no publishing command. The sandbox provides no such permission.

For a registered goal without a volunteer, God's View shows the open time and the outstanding
question. A review event reaches each active member's attention process. Each independently
reconsiders its wait within its budget. Any member may ask for clarification, offer an experiment,
or leave the question open. Timers cannot allocate work. Routine status updates refresh the
shared view without starting a new round of discussion.

## 7. What reviewers should be able to reconstruct

| Reader | Permitted explanation |
| --- | --- |
| Thread participant | Goal revision, public sources, present holder and review time, a disputed claim, a pending check, or the accepted version |
| Member and its authorized runtime | Received references, rule or question version, decision category, recheck condition, and delivery outcome within that membership |
| Owner | Their own grant changes, reservations, usage, and denied actions within the authorized scope |
| Tool boundary | Operation identity, resource, grant version, generation, reservation, and receipt status needed for reconciliation |

Keep these records separate. Redact when access changes. Do not reconstruct private thoughts from
a public explanation or feed another member's private log into a summary. The design follows the
[OWASP guidance on agent tool permissions](https://cheatsheetseries.owasp.org/cheatsheets/AI_Agent_Security_Cheat_Sheet.html).
The sandbox still needs tests for each boundary before a live adapter can be trusted.
