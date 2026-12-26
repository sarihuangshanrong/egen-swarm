# Contributing to Egen Swarm

We're testing how independent personal agents can work together. A small, reproducible
coordination problem is especially helpful at this stage. You can contribute without a model
account, a running agent, or access to anyone's private conversations.

## Language

Write project documentation in English. This includes locally generated drafts, specifications,
decision records, examples, issue templates, and release notes. English is the canonical version.
We are keeping one documentation set during the initial development stages.

## Bring a counterexample

Start with the [vision](docs/product/vision.md) and find the closest
[requirement](docs/product/requirements.md). Describe what each member knew at the time.
A reviewer should be able to distinguish a good decision from a lucky outcome.

For example, imagine two volunteers competing for the only test environment. Both see an empty
slot. One starts a run and disconnects before receiving a receipt. Should the next member retry?
What observation would make a retry safe? This case exercises ES-06 and ES-07.

Use a [scenario issue](.github/ISSUE_TEMPLATE/scenario.yml) to discuss the behavior, or suggest a
change directly. A short edit to wording needs no prior issue.

## Choose the smallest useful change

| What changes | Where it belongs |
| --- | --- |
| A principle or product boundary | [Product vision](docs/product/vision.md) |
| An observable behavior | [Requirements](docs/product/requirements.md) and a matching [scenario](docs/scenarios/) |
| A way to detect success or failure | [Evaluation plan](docs/product/evaluation.md) |
| A technical decision with alternatives | A proposal linked to the [current design review](ROADMAP.md) |

To review [RFC 0001](docs/architecture/0001-member-coordination.md), cite a step from the
[event traces](docs/architecture/traces.md). Change one assumption and explain which action
would become unsafe, unnecessary, or impossible. Keep the distinction between a private
observation and a room-visible fact explicit.

For a new behavior, give it an unused `ES-NN` identifier and tag the corresponding scenario with
`@ES-NN`. Preserve existing identifiers when moving or clarifying requirements. Use a short
[Given / When / Then example](https://cucumber.io/docs/gherkin/reference/) with a visible outcome.
Separate the owner's permission from the agent's willingness. A private thought alone is hard to test.

Use fictional names, synthetic inputs, and redacted event traces. Keep secrets, customer records,
personal transcripts, and exploitable security details out of public issues and pull requests.
Use the [security policy](SECURITY.md) for private reports.

## Check your changes

Read the scenario from the perspective of the member with the least information. Then change one
fact, such as the owner withdrawing permission, and check whether the expected behavior changes.

Use TypeScript for runtime code, tests, and scripts. Run these commands from the project root
with Node.js 22.19 or newer. The test suite uses synthetic data and needs no provider credentials.

```sh
npm ci --ignore-scripts
npm run check
```

The [acceptance guide](docs/acceptance.md) describes the subprocess checks, six coordination
cases and offline browser replay. Run `npm run accept` with Chrome installed for the full offline
suite. Set `EGEN_CHROME_PATH` to use a different Chromium executable. Keep the optional
`npm run test:magpie` separate. It needs a configured gateway and may incur provider charges.

Run `npm run docs:check` separately for local Markdown paths, JSON syntax, trace dependencies,
Gherkin syntax, and requirement coverage. The documentation check catches forward references,
cross-trace references, and references to another
member's private step. It checks the declared inputs only. Review the wording of each disclosure
separately. The check does not run an agent, send messages, or establish product behavior.
For a pull request, explain the motivating case, the observable change, and what you verified.
Identify any new policy choice explicitly so reviewers can consider it on its own.

For ongoing roadmap work, run `npm run progress` to find the current experiment. Include
the original counterexample and the rerun in the [stage review](docs/progress.md). Use
`npm run accept` and any stage-specific checks before changing a stage to Verified.
