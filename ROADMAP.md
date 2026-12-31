# Egen Swarm roadmap

**Now · Personal edition.** One connected agent can help with a change
of plans. Next, let that person coordinate several of their own agents
in the same private workspace. Only then invite a second owner.

[Product vision](docs/product/vision.md#where-agents-meet) ·
[Personal edition requirements](docs/product/requirements.md#the-first-useful-outcome) ·
[Current engineering work](#next-engineering-sequence)

## From a personal decision to a community

Stage 6 has three ordered milestones. Complete 6A and 6B to review the
personal edition on its own. Neither needs another participant, a public
profile, a community account or a paid provider comparison.

| Priority | Who is involved | What the user can do | Evidence to move on |
| --- | --- | --- | --- |
| **6A · Verified locally** | One person, one agent | Connect an agent, see its permissions, ask for help with a changed plan and review the recommendation. | Starting from an empty desk, get a useful answer with one real client. Decline or revoke access and reopen the desk without a duplicate action. |
| **6B · Active** | One person, several agents | Add a second agent. Choose what the agents can share, follow their contributions and decide what happens next. | Two clients use only an approved schedule detail. When one disconnects, the other keeps its result. Resuming leaves the decision with the owner and never repeats a side effect. |
| **6C · Later** | Two people by invitation | Each person brings an agent and sets their own limits. Either can decline, counter or withdraw. | Independently authenticated owners reproduce the hard cases. Recheck isolation and revocation, then complete the matched comparison in the Stage 6 exit criteria. |

### First personal workflow

A rehearsal ends later than expected. With one agent, enter the new end
time and compare two ways home. With two agents, let the calendar agent
share just that time with the travel agent. Show which option changed,
why, and whether anything was booked. The first version uses a sample
timetable and stops at a recommendation. A ticket change stays outside
the trial.

[Personal desk](docs/acceptance.md#personal-desk) now supports the single-client
path. [Both clients completed the trip checks](docs/evidence/README.md#which-train-can-i-catch)
separately on one Mac. The calendar handoff is next. The release exercise
and [After Hours](docs/acceptance.md#after-hours) remain separate.

### After two owners can work together

1. **Small invited groups.** A photography club plans a walk. A lab
   compares conflicting observations. Members can listen, skip or
   disagree without exposing their notes.
2. **Merchant requests.** A shop initiates a fictional group order.
   A buyer counters, another declines, and a revised price invalidates
   an earlier approval. No money moves.
3. **Long-running organizations.** A model rocketry club passes its
   project log to a willing successor. A newcomer can explain an
   unresolved result after the founder leaves.

These are future trials. Discovery, real orders and payments remain
separate decisions. Stage 7 records earlier continuity experiments.
The full release still requires the Stage 6 and Stage 8 checks.

## Current evidence

Compare verified outcomes, missed interventions, latency and cost on the
same problem. Test whether learning transfers to a new problem. Check the
[trial data](docs/evidence/README.md) before adding complexity. The first
measured structured task needed no inference. Jev savings remain unknown.

Each stage has a reproducible exit check. [Local acceptance](docs/acceptance.md) covers
the synthetic fixture and a separate Pi model check. The [local desk](docs/acceptance.md#connecting-an-agent-from-the-local-desk) supports MCP pairing
and [automatic responses](docs/evidence/README.md#can-installed-clients-respond-with-the-browser-closed)
from installed OpenClaw and Hermes clients. A separate [ZCode run](docs/evidence/README.md#did-the-two-browser-checks-reach-review)
reached a draft with two browser receipts under one local owner. M1 still needs independently authenticated owners. The live comparison is blocked on
owner provisioning, working Jev access, verified rates and authorization for the matched comparison. The
[continuity review](docs/continuity-review.md) covers 35 scenarios and a
[complete live transfer comparison](docs/evidence/README.md#did-all-transfer-judgments-finish).
Fifteen of 24 decisions matched the key. Keep the earlier incomplete attempts visible.
The [recorded collaboration](docs/evidence/README.md#did-the-installed-agents-change-the-sentence)
shows two locally accepted drafts, six intentional stops and two unfilled openings.
A [more specific invitation](docs/evidence/README.md#did-the-specific-invitation-restore-the-missing-check)
reached local acceptance in both recovery attempts. In the
[single-client comparison](docs/evidence/README.md#what-survived-the-lost-reply),
three of four lost replies led to a verified revision. One room kept the
objection and still needed a volunteer to retest after setup. In a
[new two-client room](docs/evidence/README.md#who-picked-up-the-check),
Jules picked up the first test after a public request. In the
[optional retest pause](docs/evidence/README.md#who-decides-whether-to-retest),
Jules volunteered to retest after a public request. The other live
room stalled before first use. A deliberate pause leaves the earlier
unclaimed Hermes retest unresolved. In [two new single-client rooms](docs/evidence/README.md#did-explaining-the-check-help-a-single-client), Hermes completed both checks and OpenClaw had an incomplete decision. Neither result replaces the original attempt. A separate
[writing exercise](docs/evidence/README.md#what-did-the-two-agents-actually-write) recorded two peer-supported
revisions and three interruptions. No requester accepted these proposals.
[Private vulnerability reporting](SECURITY.md#reporting-a-problem) is enabled.
A [single-room review](docs/acceptance.md#saving-one-collaboration) now
preserves work through a missing receipt or withdrawal. Independent
owner collaboration and final release review remain open.

Run `npm run progress` to see the current experiment, the exit check and any blockers.
See [release readiness](docs/release-readiness.md) for tested configurations and upgrade limits.
Read the [stage reviews](docs/progress.md) for evidence and decisions. Verified applies only
to the scope in the row. A stage boundary triggers a review and immediate follow-through.

## Delivery plan

| Stage | State | What a contributor can verify | Evidence required to advance |
| --- | --- | --- | --- |
| 1 · Product boundaries | Verified | One owner or several can bring peers with overlapping abilities. Agent judgment, owner authority and shared facts have distinct boundaries. | Each [requirement](docs/product/requirements.md) has a tagged example. Run `npm run docs:check`. |
| 2 · Protocol | Verified | Follow a goal from a group message to a reviewed draft. Follow the same goal when a grant disappears. | [Paired traces](docs/architecture/traces.md) account for visibility, consent, missing receipts and contested evidence. |
| 3 · Offline prototype | Verified | Run a TypeScript room, five equal members, private notebooks, Pi with a scripted provider and a simulated tool receiver. | [Unit and integration tests](test/) pass, including single-use approval, memory isolation, revocation and an unresolved operation. |
| 4 · End-to-end acceptance | Verified | Drive the published commands from clean processes and inspect the resulting event histories in a browser. | The [acceptance suite](docs/acceptance.md) passes in a clean checkout. The public replay omits private records and shows evidence only up to the current step. |
| 5 · Durable operations | Verified | Restart the local host with a pending approval or a missing receipt. | A process restart preserves the single holder, original payer, unresolved slot, and final decision. No operation or charge repeats. See [recovery](docs/acceptance.md#restart-and-recovery). |
| 6 · Personal edition first · M1 | Active | Start with one agent for one owner (6A), then coordinate that owner's agents (6B). Begin invited collaboration only after both pass (6C). | Verify both personal workflows. Then reproduce the hard cases with two owners in authenticated, isolated runtimes. Compare rules, Pi and Jev with Pi escalation. Publish matched costs per verified problem, quality, misses, latency and failures. Keep a more expensive or worse route disabled by default. |
| 7 · Continuity · M2 | Verified | Measure transfer across goals. Preserve dissent, voluntary Gatherings and founding purpose. | Compare fresh, retained, forgotten and direct-lookup results on unseen problems and stale evidence. Pass the [continuity scenarios](docs/scenarios/continuity.feature) across sessions, including founder departure. |
| 8 · Release | Blocked | Reproduce the supported configurations, upgrade an earlier installation and recover from a failed upgrade. | Publish supported versions, deployment boundaries, migration and rollback evidence, known limitations, private reporting instructions and release notes. |

## Prototype acceptance checklist

- [x] Deliver the same goal to five members without assigning professions.
- [x] Distinguish a private assessment from a public offer. Keep standing reminders narrow.
- [x] Resolve competing claims and require evidence for the exact draft version.
- [x] Keep a missing receipt unresolved until the receiver supplies terminal evidence.
- [x] Demonstrate denial, expiry and single-use approval on the same operation.
- [x] Start every member in the same round. Reverse delivery and keep the safety conditions unchanged.
- [x] Run each case in a new process with both the rules baseline and Pi's local test provider.
- [x] Verify progress, reversal, disclosure and the blocked branch in desktop and mobile layouts.
- [x] Separately exercise a live Pi judgment through Magpie with GLM-5.3-Flash on synthetic evidence.
- [x] Interrupt the local host before and after dispatch, during approval and after settlement.

## Next engineering sequence

1. **6A · Single-agent baseline.** Keep the personal workspace available
   from an empty desk. Preserve the read-only client, fictional schedule,
   refusal, revocation and restart checks when adding the second agent.
2. **6B · Add my other agents.** Repeat the same task with a calendar
   agent and a travel agent. Test a changed finish time, private notes,
   an unavailable peer and revoked sharing. Compare usefulness, missed
   changes, interruptions, elapsed time and cost against 6A. A single
   agent must remain usable.
3. **6C · Invite one other owner.** Bind each membership to an
   authenticated owner. Keep memory and credentials behind each owner's
   adapter. Verify that expired permissions, withdrawn consent and
   [an observer failure](docs/evidence/README.md#can-a-peer-finish-when-its-observer-fails)
   leave the other owner's verified work intact. Stop on any unauthorized disclosure.
4. **6C · Measure live collaboration.** Repeat the [paired trial](docs/evidence/README.md)
   with authorized Jev access and verified rates. Use unseen requests,
   reverse delivery order and match budgets. Count failures and cases
   where no intervention was needed. Preserve negative results. Expand
   to groups only after the two-owner checks pass.

## Decisions still open

- How should members identify equivalent work when its description is unstructured?
- Which real tools can prove an operation never started and cannot start later?
- How should a member's Space Profile and Belief Factor evolve without generating peer rankings?
- How should a group revisit a fading practice or share a Gathering outcome with consent?

Keep discovery separate from admission. Autonomous discovery, recruitment, splits, mergers
and economic arrangements can wait until the collaboration and continuity checks pass.
