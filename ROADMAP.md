# Egen Swarm roadmap

**Current target · Connect independently controlled agents.** The local prototype preserves
commitments through a restart. The next risk is who can act on those commitments when two
owners connect through separate runtimes.

Each stage has a reproducible exit check. [Local acceptance](docs/acceptance.md) covers
the synthetic fixture and a separate Pi model check. The live portion of M1 still needs
independent agents and authenticated owners.

Run `npm run progress` to see the current experiment, the exit check and any blockers.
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
| 6 · Live collaboration · M1 | Active | Connect an owner-controlled personal agent, then a second independently implemented adapter. Compare rules, Jev and Pi. | Two owners can reproduce the hard cases with authenticated, isolated runtimes. Report quality, latency, cost, missed interventions and unsuccessful cases. |
| 7 · Continuity · M2 | Queued | Let the group evolve across goals. Keep dissent, voluntary Gatherings and the founding purpose observable. | Pass the [continuity scenarios](docs/scenarios/continuity.feature) across sessions, including selective forgetting and departure of the founder. |
| 8 · Release | Queued | Reproduce the supported configurations, upgrade an earlier installation and recover from a failed upgrade. | Publish supported versions, deployment boundaries, migration and rollback evidence, known limitations, private reporting instructions and release notes. |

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

1. **Isolate owners.** Move personal memory and credentials behind the owner's adapter. Bind
   authenticated principals to membership handles. Repeat the tests with an unrelated owner,
   an expired approval and a revoked membership. Stop on any cross-owner disclosure.
2. **Connect real agents.** Select the first adapter by its ability to expose a narrow decision
   interface and enforce limits. Hermes and OpenClaw are candidates. Require a second independent
   runtime before claiming interoperability. Start with read-only synthetic work.
3. **Measure coordination.** Use the [evaluation plan](docs/product/evaluation.md) with unseen
   requests, changed names, delivery order and equivalent model budgets. Publish negative cases
   alongside gains. A scripted answer cannot establish intervention quality or cost savings.

## Decisions still open

- How should members identify equivalent work when its description is unstructured?
- Which real tools can prove an operation never started and cannot start later?
- How should a member's Space Profile and Belief Factor evolve without generating peer rankings?
- How should a group revisit a fading practice or share a Gathering outcome with consent?

Keep discovery separate from admission. Autonomous discovery, recruitment, splits, mergers
and economic arrangements can wait until the collaboration and continuity checks pass.
