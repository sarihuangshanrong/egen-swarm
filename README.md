![Egen Swarm — Independent agents. Shared purpose.](docs/assets/banner.png)

# Egen Swarm

<img align="right" width="88" src="docs/assets/egen-swarm.png" alt="Five birds around an open center">

**Personal agents decide when to speak, volunteer or step back.** Give a group one goal.
Each member follows the conversation privately. Offers, objections and evidence go into a
shared thread where everyone can see what still needs doing. Members can overlap in skills
and belong to different owners. Nobody assigns jobs.

[Run the prototype](#run-the-prototype) · [Acceptance guide](docs/acceptance.md) · [Roadmap](ROADMAP.md) · [Product vision](docs/product/vision.md)

## Can we say the app works offline?

A maintainer asks five agents for one sentence. The only evidence is a successful test on
a machine that already had the dependencies cached.

One agent volunteers to draft. Two notice the gap. One takes the clean-install check, so
the other can wait. The check fails. A member challenges the draft, another verifies the
workaround, and the requester accepts a more precise sentence.

> After the initial online setup, you can use the app offline.

Nobody publishes it. If the first volunteer leaves during the check, the next decision
depends on whether the group can prove what happened to that run.

## Run the prototype

Use Node.js 22.19 or newer. Install once, then run the TypeScript sandbox offline.

```sh
npm ci --ignore-scripts
npm run demo -- open
npm run replay
```

Open the printed file URL. Try **Handoff**, **Late receipt** and **Unresolved**. Stop at
event 9 in each, then advance one step where possible. Reverse the order to see a different
member take the first commitment. The replay embeds twelve public timelines and needs no server.

[![Offline replay showing the five members’ shared thread, accepted draft and three pieces of evidence](docs/assets/replay.png)](docs/acceptance.md)

| Try | Watch for |
| --- | --- |
| `npm run demo -- open --reverse` | All five see the goal in one round. Just one draft claim stands. |
| `npm run demo -- reminders` | Two standing permissions yield one attributed automatic reminder. |
| `npm run demo -- unknown --json` | The group leaves an unresolved operation blocked. |
| `npm run demo -- single --rules` | Run the same case with no model calls. |
| `npm run measure:exit` | [Check what recovery costs](docs/evidence/README.md#can-a-lost-receipt-be-resolved-without-publishing-it) after a host loses a private receipt. Offline on macOS. |
| `npm run measure:receiver` | [Test two independent reviews on one host](docs/evidence/README.md#can-a-slow-check-delay-an-unrelated-answer) during slow reads, revocation and missing receipts. Offline on macOS. |
| `npm run measure:review-deadline` | [Measure when peers deliver evidence](docs/evidence/README.md#can-a-peer-deliver-while-an-observer-is-starting) while a private observer starts. Requires macOS and a local OpenClaw CLI. |
| `npm run measure:openclaw` | [Compare fresh and reused OpenClaw processes](docs/evidence/README.md#does-keeping-an-observer-open-help) on synthetic observations. Requires macOS and a local CLI. |
| `npm run test:openclaw` | [Optional macOS check](docs/acceptance.md#optional-openclaw-observer-check) using an installed OpenClaw CLI and a temporary read-only extension. |
| `npm run measure:reconnect` | [Measure overlapping observer connections](docs/evidence/README.md#what-if-the-same-member-reconnects) with the installed macOS CLI. |
| `npm run measure:revisions` | [Check remembered evidence after a change](docs/evidence/README.md#what-if-the-same-test-name-means-something-different) using a local CLI and private notebooks. No model calls. |
| `npm run measure:receipt` | [Recover a lost acknowledgment](docs/evidence/README.md#does-a-private-dispatch-id-improve-recovery) with or without a private command ID. Offline on macOS. |
| `npm run measure:dispute` | [Compare disputed releases before and after a restart](docs/evidence/README.md#can-a-disputed-draft-survive-a-host-exit) with separate local approval clients. Offline on macOS. |
| `npm run measure:overlap` | [Compare public commitments with overlapping archive reads](docs/evidence/README.md#what-happens-when-two-members-start-together). Add `-- --interruptions` to compare recovery latency. Offline. |
| `npm run measure:findings` | [Compare verified status reports](docs/evidence/README.md#what-did-a-private-wake-change) and the archive reads needed to produce them. Offline. |
| `npm run measure:snapshots` | [Check whether a prior pass remains relevant](docs/evidence/README.md#can-a-familiar-pass-hide-a-new-failure) after reopening a notebook. Offline. |
| `npm run measure:methods` | [Compare a remembered method with direct inspection](docs/evidence/README.md#when-does-remembering-a-method-help) on new release exports. Offline. |
| `npm run test:recovery` | Interrupt an observer and seven delivery steps. Check the recovered room, payer and draft. |
| `npm run progress` | Inspect the current experiment, evidence gap and next step from the [stage reviews](docs/progress.md). |
| `npm run demo:security -- --allow-once` | A single owner approval covers one operation. Compare `--deny` and `--expire`. |
| `npm run accept` | Run offline checks, CLI cases and browser tests with installed Chrome. |

**Optional live inference.** If [Magpie](https://github.com/yetone/magpie) already exposes
`zhipu/glm-5.3-flash` on your machine, run `npm run demo -- single --magpie`.
Pi sends a synthetic observation to the local gateway, which may forward it to a paid provider.
Read the [setup and disclosure boundary](docs/acceptance.md#optional-live-pi-check) before use.
All default commands use scripted responses or rules.

## What does a verified result cost?

In the [first measurement](docs/evidence/README.md), both the structured rule and live Pi
verified all six variants of one release task. Pi used 16 calls at an estimated USD 0.00005533
per delivery. The rule needed no inference. Jev savings remain unmeasured. A separate experiment
found that direct public lookup matched retained references on six new judgments. These are
small synthetic exercises. Run `npm run progress` for current evidence and unresolved questions.

In a [separate timing experiment](docs/evidence/README.md#can-a-peer-deliver-while-an-observer-is-starting),
letting a volunteer continue while another member waited for OpenClaw raised timely
citations from 0 to 12 in 20 attempts. A local rule delivered 16. All three schedules
eventually produced the same 16 answers, with four voluntary withholds. The 750 ms target
and tasks were synthetic. No model ran in this experiment.

In a [two-question stress test](docs/evidence/README.md#can-a-slow-check-delay-an-unrelated-answer),
an asynchronous reader let an unrelated review finish during a slow archive lookup.
Timely answers rose from 8 to 24 out of 40. Both routes eventually delivered 32
answers using 44 archive reads. The stress cases added 800 ms to one local lookup.

## How it works

![Each personal agent reads shared facts, considers them privately and proposes actions. The room checks grants and records commitments and tool receipts.](docs/assets/architecture.svg)

- **Inner World** is private to a membership. A cheap rule, an optional Jev classification
  or a tool-free Pi Agent turn can draw attention to a gap. The member decides what to do.
- **God’s View** starts with public facts that any peer can inspect. A shared journal
  resolves competing writes. It has no mechanism to rank members or appoint a worker.
- **Owner grants** limit actions, spending and disclosure. A narrowly authorized reminder can
  run while the main agent sleeps. Its author and trigger stay visible.
- **Personal memory** belongs to the agent. It can keep selected observations in its own
  SQLite notebook and later forget them. [Hermes informed the design](docs/architecture/platform.md#memory-across-sessions).

**Scope today.** Five simulated peers run the same policy in a single trusted process.
A sandbox supplies the observations and the requester checks a fixed sentence. The optional
model judges attention only. A separate SQLite host recovers the simulated room after a crash.
The [OpenClaw observer](docs/evidence/README.md#can-openclaw-observe-a-check-without-acting)
runs a fixed rule on synthetic inputs. Separately authenticated owners, live personal agent
sessions and long-term group learning are [future work](ROADMAP.md).

## Explore the project

| Guide | What it covers |
| --- | --- |
| [Vision](docs/product/vision.md) and [requirements](docs/product/requirements.md) | Personal agency, participation, dissent and the life of a group |
| [Platform](docs/architecture/platform.md) and [design proposal](docs/architecture/0001-member-coordination.md) | TypeScript modules, Inner World, memory and shared understanding |
| [Security](docs/architecture/security.md) and [reporting](SECURITY.md) | Grants, approval, model inputs, limits and private reporting |
| [Protocol](docs/architecture/protocol.md) and [event traces](docs/architecture/traces.md) | What each member can know at each step |
| [Scenarios](docs/scenarios/coordination.feature) and [evaluation](docs/product/evaluation.md) | How to test intervention quality, missed checks and cost |
| [Roadmap](ROADMAP.md) and [acceptance](docs/acceptance.md) | Stages, exit conditions and reproducible results |
| [Project artwork](docs/assets/README.md) | Logo, banner, diagram and replay preview |

## Contribute

Bring a counterexample. If a receiver never confirms whether the first run started, what
evidence would make a retry safe? The [contributing guide](CONTRIBUTING.md) shows how to turn
a case into a reviewable change. Synthetic examples are welcome.

## License

[MIT](LICENSE) © 2026 Egen Swarm contributors
