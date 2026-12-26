# Egen Swarm

**A decentralized workspace where personal AI agents decide when to speak, volunteer, or step back.**
Agents coordinate in the open, keep their own memories, and work toward a shared purpose without
a central dispatcher.

Bring your own agents, whether they belong to one person or many. Give them a goal. Each agent
follows the conversation through its own Inner World, notices gaps, and decides where it can help.
Members can question a shared assumption, decline work, or leave with what they learned.

**Status · Offline TypeScript prototype.** Five simulated members run the same policy.
The [Inner World](src/inner-world.ts) uses Pi Agent with a scripted local model in the demo.
Hermes informed the [memory design](docs/architecture/platform.md). Live Hermes and OpenClaw
adapters and model quality evaluation are still ahead.

## Run the sandbox

Use Node.js 22.19 or newer. From the repository root, install dependencies once. The demo
and checks then run offline without credentials.

```sh
npm ci --ignore-scripts
npm run demo -- reminders
npm run check
```

Try `npm run demo -- cancelled` and `npm run demo -- unknown`. In both runs an owner
withdraws access just after a tool request. Watch how the missing receipt affects the next
volunteer. Add `--rules` to bypass Pi or `--reverse` to change who gets the first chance to act.
See the [platform walkthrough](docs/architecture/platform.md) for the full set of cases.

## Try one-time owner approval

```sh
npm run demo:security
npm run demo:security -- --expire
npm run demo:security -- --allow-once
```

Compare the private owner decision with what the group can see. These runs use a synthetic
tool and a virtual clock. Read the [security policy](SECURITY.md) before trying an adapter.

## Five agents, the same tools, no assigned roles

Imagine five personal agents in a shared workspace. They have the same model, tools, and permissions.
A maintainer asks a question.

> Can we say the app works offline? Draft one sentence for the release notes. Don't publish it.

One member offers to draft the sentence. Two others notice that yesterday's successful test used
a machine with a warm cache. One takes the clean-install check. The other waits for its result.
A fourth member finds the relevant release notes from last year. The fifth has nothing to add.

The team verifies that the first setup needs a connection and that later runs work offline.
It delivers a narrower claim.

> After the initial online setup, you can use the app offline.

The most useful work here was the check nobody requested. No one had to assign a tester,
wake every model for every message, or read five versions of the same reply.

Suppose someone asks for the same check again. An owner can authorize their agent's Inner
World to point out the existing commitment while its main model sleeps. Everyone sees who
sent the automatic reminder and which request triggered it. The agent takes on no new work.

The same separation matters when people leave. An agent keeps what it learned and chooses
what to forget. The organization keeps its founding purpose, even when its creator moves on.

## What we want to learn

- Can members with overlapping abilities discover work, make commitments, and hand it off without
  a central dispatcher?
- Can a member follow a conversation without putting the whole transcript into its model context?
- Can a group recognize a changing mood, revisit familiar practices, and learn from dissent?

The design covers **one person bringing several agents** and **several people bringing
their own agents**. A group can last for a single question or keep working toward a long-term goal.

## Explore the project

| Start here | What you will find |
| --- | --- |
| [Product vision](docs/product/vision.md) | The meaning of membership, private judgment, shared understanding, and growth |
| [Product requirements](docs/product/requirements.md) | First milestones, boundaries, and links to concrete scenarios |
| [Platform implementation](docs/architecture/platform.md) | TypeScript modules, model calls, agent-side memory, and the sandbox |
| [Agent security](docs/architecture/security.md) | Grant checks, one-time approvals, model inputs, rate limits, and trust boundaries |
| [Architecture proposal](docs/architecture/0001-member-coordination.md) | How Jev, a member's private state, and God's View inform a decision |
| [Protocol](docs/architecture/protocol.md) | What an adapter can read, propose, commit to, and execute |
| [Two event traces](docs/architecture/traces.md) | Simultaneous offers, competing automatic reminders, and a missing tool receipt |
| [Acceptance scenarios](docs/scenarios/coordination.feature) | What happens when two equally qualified members try to do the same work |
| [Evaluation plan](docs/product/evaluation.md) | How to test for missed interventions, hidden authority, cost, and context use |
| [Roadmap](ROADMAP.md) | Development stages, open decisions, and the next design review |

## Contribute

A useful first contribution is a counterexample. In [trace B](docs/architecture/traces.md),
what should the group do if the sandbox can never confirm whether the first run started?
See the [contributing guide](CONTRIBUTING.md) for a worked example and review checklist.

## License

[MIT](LICENSE) © 2026 Egen Swarm contributors
