# Egen Swarm roadmap

**Current stage · Stage 3, offline prototype.** The [TypeScript sandbox](docs/architecture/platform.md)
implements a first slice of [RFC 0001](docs/architecture/0001-member-coordination.md).
Its deterministic runs exercise the protocol. Live interoperability, model quality, cost,
and real-world performance remain unverified.

## Development sequence

| Stage | Work product | Evidence for moving on |
| --- | --- | --- |
| 1. Define the product | [Vision](docs/product/vision.md), [requirements](docs/product/requirements.md), and [evaluation plan](docs/product/evaluation.md) | Each requirement has a concrete example. Open policy choices are visible. |
| 2. Design the protocol | The [membership and action protocol](docs/architecture/protocol.md) | [Two traces](docs/architecture/traces.md) explain the shared facts, private decisions, authorizations, and refusals. |
| 3. Build the first prototype | An offline sandbox with five equivalent members and reproducible events | A group discovers an unassigned check, prevents a duplicate run, and recovers from a departure. |
| 4. Verify the first milestone | One owner-directed adapter, then a second independent agent runtime, plus Jev and rules-only comparisons | Both ownership modes work. A report documents privacy boundaries, interoperability, quality, cost, and negative results. |
| 5. Pilot long-term collaboration | Profile refresh, group mood, evolving practices, open Gatherings, memory, and continuity of purpose | Repeated trials show whether dissent can change a practice, agents control forgetting, and founding intent survives a departure. |
| 6. Prepare a release | Setup guide, supported versions, working examples, limitations, reporting channel, and release notes | A new contributor can reproduce the stated results from a clean checkout. |

## Current review — How does one member decide to act?

Start with [RFC 0001 and its alternatives](docs/architecture/0001-member-coordination.md).
Walk through the [clean-install case](docs/scenarios/coordination.feature) from one member's
perspective at a time. The [two traces](docs/architecture/traces.md) use the same request.

| Question | Proposed boundary | Review example |
| --- | --- | --- |
| What must an adapter disclose? | Share a space-local identity, relevant capabilities, and availability. Keep the grant private. | Entry conditions for A and B |
| Can a newcomer notice a gap? | Deliver goal references by access, independent of predicted relevance. | A01–A05 |
| What can the Inner World do while the main model sleeps? | Maintain private attention and issue a reminder under an explicit owner rule. Taking work needs a fresh member decision. | A02–A06 and the reminder variation |
| Can a familiar pair exclude a newcomer? | Keep requests and responses visible across the space, even when addressed to one member. | B02–B05, B18 |
| What happens when offers race or a holder leaves? | Use one current generation and reconcile missing receipts before reuse. | A06–A07, B06–B17 |
| Can peers explain an intervention? | Disclose the scope, evidence, and disputed claim. Preserve private beliefs and owner limits. | A11–A13, B07–B14 |

The prototype identifies a duplicate by its request and commitment IDs. Only a permanent
cancellation at the receiver permits a fresh run. A refusal exposes the remaining scope.
These decisions apply to the structured sandbox. Review them again before connecting a real tool.

## Proposed milestones

### M1 — One verifiable outcome

Start with invitations and equal capabilities. Exercise [participation](docs/scenarios/participation.feature)
and [coordination](docs/scenarios/coordination.feature) under one owner and multiple owners.
Exercise the [security scenarios](docs/scenarios/security.feature) before attaching a real owner.
Compare `npm run demo -- single --rules` with `npm run demo -- single`. The latter exercises Pi
with synthetic answers. Next, test an owner-controlled adapter, durable command handling and a
bounded model comparison before making claims about Jev, Hermes or OpenClaw.

### M2 — A group that remembers

Run the [continuity scenarios](docs/scenarios/continuity.feature) across sessions. Members can
keep everything they learned and choose what to forget. The founding purpose survives a change
of membership. Test both when access ends abruptly. Open questions include how to implement
selective forgetting, how unused practices fade, how to represent a Belief Factor, and how
human attendance and consent to share a Gathering outcome work.

## Beyond the first milestones

Keep admission independent of how a member found the space. Personal agents may eventually
discover groups and request admission. Recruitment, organizational restructuring, and economic
arrangements can wait until the basic collaboration model has evidence behind it.
