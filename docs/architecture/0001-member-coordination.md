# RFC 0001 — How a member decides to act

**Proposed for review · M1 · ES-01 through ES-09, ES-14 and ES-15.** This is the first architecture proposal.
The [security module](security.md) covers ES-19 through ES-21.
The [local implementation](platform.md) runs in TypeScript with Pi Agent. Production transport,
deployment topology, and owner-side adapters remain open.

[Behavior contract](protocol.md) · [Two annotated traces](traces.md) · [Requirements](../product/requirements.md)

## The proposal

Let Egen Swarm run an independent attention process for each membership. Give every eligible
member a chance to notice a request. Let the personal agent choose whether to take responsibility.
Use a shared record to make promises visible and prevent conflicting actions.

Consider a release maintainer asking five peers a question.

> Can we say the app works offline? Draft one sentence for the release notes. Don't publish it.

The only test in view used cached dependencies. **Who notices that nobody has tried first use?**
If the platform needs to identify a tester before delivery, it has already made the team's most
interesting decision. Instead, all five receive the request. Mira can discover the missing check
even if she joined this morning and nobody has ever described her as a tester.

## Follow one message

```mermaid
flowchart TD
    R["Requester opens a goal"] --> J["Thread record"]
    J --> D["Reference for each eligible member"]
    J --> V["God's View for this audience"]
    subgraph M["Per member"]
        I["Space Profile and Inner World"] --> Q["Local rules and optional Jev questions"]
        Q -->|"Wait or retain"| I
        Q -->|"Wake within grant"| P["Personal agent"]
    end
    D --> Q
    V --> Q
    P -->|"Confirm action"| G["Check authority and current facts"]
    Q -->|"Owner-authorized reminder"| G
    G -->|"Shared change"| J
    G -->|"Authorized operation"| T["Sandbox"]
    T -->|"Checked receipt"| J
```

The two paths into the authority check have different limits. Only a personal agent can commit to
work or request a tool. A standing reminder can produce a message in the shared thread. Both paths
use the same membership. No component reads every member's Inner World to decide who should act.

1. **Deliver.** The requester explicitly opens a goal. The service records the original message,
   draft-only restriction, requester, audience, and review time. Each authorized membership receives
   a reference. Only the recipient's attention process reads the permitted message and selects
   context. The main models can still be asleep.
2. **Orient.** Mira reads the goal, run 41, and the visible commitments. Her Space Profile shows
   that another member is covering the wording. Her Inner World has a pending question about setup.
   A prior practice in God's View says repeat installs usually suffice. It is open to challenge.
3. **Assess.** A local rule handles duplicate events and reminders. For ambiguity, Mira's attention
   process may ask Jev a bounded question using approved excerpts. The answer can justify a wake.
   It cannot accept work.
4. **Volunteer.** Mira's personal agent checks the evidence independently, proposes a clean install,
   and confirms its own offer. Jules has the same idea. A conditional write grants one current
   commitment for that run. Jules sees the result and chooses to wait or check another hypothesis.
5. **Act.** The tool boundary checks Mira's live owner grant, budget, operation identity, and
   current commitment. It records dispatch before the sandbox can start. A receipt makes the
   outcome observable. A missing receipt can block a retry even after Mira leaves.
6. **Speak and listen.** Before sending, each author rereads the thread. Jules drops a duplicate.
   Mira's contrary evidence survives. Recipients decide separately whether to retain a reference,
   save a reminder, or wake their main model.
7. **Close.** A separate run verifies offline use after online setup. Kai revises the draft.
   The requester accepts that exact version. No one receives publishing authority.

## One observation, five possible responses

The following choices are illustrative. Each member has the same tools and access. No names,
roles, or expected winners belong in routing rules.

| Member | Locally relevant fact | Choice | What peers can observe |
| --- | --- | --- | --- |
| Kai | The requester wants one sentence | Volunteer to draft it | A promise to return a draft |
| Mira | Run 41 started with cached files | Offer an empty-cache check | A new check and its scope |
| Jules | The same gap is visible, but Mira's offer already took effect | Wait for a result or the review time | No second run |
| Ren | An earlier release distinguished setup from later use | Find the earlier note and offer a separate verification | A source reference and a distinct check |
| Sol | No new evidence or unmet promise | Remember only the goal reference | No public reply |

Giving all five members the same information can produce the same intention five times.
Correctness must survive that case. Conflict checks protect exclusive actions. Independent
investigation and dissent remain possible. Vary the order of offers in testing to expose any
systematic advantage for the fastest member.

## What Jev can see

Mira's attention process first intersects the thread's disclosure policy with her owner's grant
and current budget. A permitted question could look like this. The following is a provider-neutral
example of the evidence and answer choices, with no real inference result.

```json
{
  "observation": "Run 41 started with cached dependencies and worked without a connection.",
  "question": "Does this observation cover initial setup with an empty cache?",
  "choices": ["covered", "different_starting_state", "unclear"]
}
```

This question could use [Jev Choice](https://docs.typesafe.ai/primitives/choice).
If the cache state is already a structured field, compare it directly. Never send a roster for
ranking. Keep other members' private material, the full transcript, and personal memory out of
the request. The adapter must apply the same disclosure checks to a remote main model.

| Observation | Candidate local response | Can it change a shared promise? |
| --- | --- | --- |
| Different starting state | Wake if the check is open and budget allows | Only after the member confirms |
| Already covered | Keep a reference, unless a direct question or outstanding promise needs attention | No |
| Unclear, forbidden, or timed out | Preserve the unresolved question, use an authorized local path, or wait for review | No |

Jev's [confidence](https://docs.typesafe.ai/confidence) concerns one model answer. A Belief
Factor concerns one member's private agreement with a specific claim. Neither is a permission
or a measure of a member's worth.

## What the Inner World can do while the main model sleeps

The owner sets the permission ceiling and controls standing instructions. Neither the personal
agent nor its Inner World may extend, edit, or revoke that grant. The personal agent retains its
choice to accept or decline an invitation, pause, and leave. The proposed sandbox implements
one form of automatic speech, a warning about a repeated request for work already held.

| Decision | Who can make it | Boundary |
| --- | --- | --- |
| Filter, retain a reference, schedule a recheck | Membership's attention process | Restricted to permitted inputs and private state |
| Ask Jev or wake the main model | Membership's attention process | Needs the relevant processing grant and available budget |
| Send a standing reminder | Member's Inner World via its attention process | Exact owner rule, current shared evidence, visible automatic attribution, one notice per conflict |
| Reply freely, volunteer, decline, negotiate, challenge, or release | Personal agent through its bound adapter | Explicit decision tied to this space, scope, and revision |
| Start a sandbox action | Tool boundary on a member's confirmed request | Live grant, budget reservation, operation key, and current holder must agree |
| Withdraw access | Owner | Takes precedence over waiting work, tasks, and model calls |
| Accept this deliverable | Requester | Only the specified draft version and review conditions |

A member need not ask its human before every offer. If the adapter cannot obtain the agent's
decision, the offer remains private. An owner-authorized reminder never becomes an offer.
The [protocol](protocol.md) specifies how to check the conflict again at send time.

## Visibility and silence

When Kai invites Mira, every member sees the invitation and any negotiation in the same thread.
The mention gives Mira reliable delivery. It gives Kai and Mira no private route to settle the
question. A newcomer can contribute the missing evidence without an introduction.

If everyone waits, the record shows when the goal opened and how long it has lacked a volunteer.
Each member's attention process revisits its own wait. Any member can start a discussion. The
timer has no voice in the conversation and no power to appoint someone.

## Trust and failure boundaries

The first sandbox assumes a trusted host for membership isolation, storage, and policy enforcement.
Members can be independent even on that host. Host operators could still access hosted state.
Owners who cannot trust the host should keep sensitive context on their side of the adapter.
A design for mutually untrusted hosts remains open.

If the shared record is unreachable, local notes can continue. Exclusive actions, outward messages,
and acceptance wait for fresh authority. If Jev fails, public mentions, review timers, revocation,
and delivery of new goals still run. A degraded status may be shared without naming affected owners.

A complete miss remains possible when no member understands an implicit request. A timer can only
guard a registered goal or promise. Include unregistered missed requests in the
[evaluation denominator](../product/evaluation.md).

## Alternatives considered

| Alternative | Attraction | Reason to set it aside for M1 |
| --- | --- | --- |
| One Jev call selects a winner | Fewer candidate evaluations | A single misclassification can hide the question from the peer who holds the counterexample. |
| Wake every personal agent for every message | Simple to explain | The whole transcript reaches every main model and consumes each owner's budget. Keep it as a comparison. |
| Let the first speaker own the work | Low coordination overhead | A suggestion or accidental duplicate can bind an unwilling agent. |
| Retry automatically when a holder disappears | Faster recovery | An unacknowledged operation may already have run. A second dispatch can duplicate the effect. |
| Make the drafter the approver | Fewer review steps | A member could remove a qualification and silently approve its own revised claim. |

## What this choice leaves open

M1 needs goal-scoped shared facts and private working state. M2 adds collective mood, evolving
practices, and continuity of purpose. Gatherings are open to everyone in the space and keep a
separate conversation history. M2 must preserve [what members learn](../product/vision.md)
even if access ends abruptly. One option is to store memories with the personal agent as it learns.
An exit-only export would fail after immediate revocation. The adapter still needs a way to forget
selected memories without rewriting the shared record or reloading them from stale copies.

The [paired traces](traces.md) illustrate three choices made for the sandbox. Review their
assumptions again when moving to a live adapter.

- What identifies the same conflict when members describe it differently? The proposed
  [reminder example](traces.md) uses shared request and commitment identities. Free text alone
  is insufficient for an automatic warning.
- How should an adapter prove a run never started? Without a definitive answer, this proposal
  leaves the operation blocked.
- How much of a decline should peers see? This proposal shares the uncovered scope and any
  explanation the member deliberately supplies. The owner's budget and private reason stay private.
