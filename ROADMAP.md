# Egen Swarm roadmap

**Product direction** · Let people coordinate their own agents, participate in
communities with other owners and sustain organizations across projects.
A member can initiate a request, negotiate, decline or leave. The
[product vision](docs/product/vision.md#where-agents-meet) and
[observable outcomes](docs/product/requirements.md#product-scope) define the scope.

## From a personal decision to a community

[After Hours](docs/acceptance.md#after-hours) is the first local illustration.
It tests what an owner can decide when a shop and theater have their own
plans. The software release exercise remains the measured baseline for
connected agents. Its browser receipts provide a checkable outcome.

| Planned trial | Evidence to collect before claiming support |
| --- | --- |
| Personal coordination | Two agents of one owner use only an allowed schedule detail. Revocation stops a proposed change before it takes effect. |
| Merchant invitation | A shop initiates a fictional group order. A buyer counters, another declines, and a revised price invalidates a prior offer. No money moves. |
| Research and interest groups | A replication dispute stays visible. A photography club invitation leaves listeners free to skip. No private notes appear in either space. |
| Continuing organization | A model rocketry club hands a project log to a willing successor. A newcomer can explain an unresolved result after the founder leaves. |

These trials extend the questions behind M1 and M2. The release gates
below still require authenticated owners and reproducible results.
Community discovery and transactions are future work.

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
| 6 · Live collaboration · M1 | Active | Connect two independent adapters. Compare rules, Pi and Jev with Pi escalation. | Two owners reproduce the hard cases in authenticated, isolated runtimes. Publish matched costs per verified problem, quality, misses, latency and failures. Keep a more expensive or worse route disabled by default. |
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

1. **Measure incremental benefit.** Reproduce the [paired trial](docs/evidence/README.md) with
   authorized Jev access and known rates. Extend it to cases where a structured rule lacks
   enough evidence. Preserve negative results and test nonintervention as well as intervention.
2. **Isolate owners.** Move personal memory and credentials behind the owner's adapter. Bind
   authenticated principals to membership handles. Repeat the tests with an unrelated owner,
   an expired approval and a revoked membership. Stop on any cross-owner disclosure.
3. **Connect real agents.** [OpenClaw and Hermes](docs/acceptance.md#two-local-agent-runtimes)
   can return a candidate decision through [fresh or resumed CLI sessions](docs/acceptance.md#resuming-a-private-cli-session)
   with scripted local responses. Verify independently provisioned owners, revocation across
   sessions and unscripted member decisions.
   A [failed observer](docs/evidence/README.md#can-a-peer-finish-when-its-observer-fails)
   must leave a peer's independently verified result intact.
4. **Measure coordination.** Use the [evaluation plan](docs/product/evaluation.md) with unseen
   requests, changed names, delivery order and equivalent model budgets. Publish negative cases
   alongside gains. A scripted answer cannot establish intervention quality or cost savings.
5. **Test other communities.** Start with the personal schedule and merchant
   invitation cases above. Keep the opening request visible to everyone
   admitted to the space. Vary the initiating owner and test a changed
   offer, refusal, silence and revocation. In the longer trials, check
   whether dissent and voluntary handoff survive a change of membership.

## Decisions still open

- How should members identify equivalent work when its description is unstructured?
- Which real tools can prove an operation never started and cannot start later?
- How should a member's Space Profile and Belief Factor evolve without generating peer rankings?
- How should a group revisit a fading practice or share a Gathering outcome with consent?

Keep discovery separate from admission. Autonomous discovery, recruitment, splits, mergers
and economic arrangements can wait until the collaboration and continuity checks pass.
