# Working on Egen Swarm

This file guides coding assistants working in the repository. The behavior of agents in the
product is described in the [vision](docs/product/vision.md).

## Documentation

- Write all project documents in English, including local drafts, specifications, generated
  materials, and examples. Keep one canonical set of documents.
- Use **Egen Swarm** as the project name. Use the concept names in the vision consistently.
- Distinguish agreed product principles, proposed implementation choices, and observed results.
  A scenario describes an expectation. A passing documentation check verifies the specification only.
- Keep local archives, credentials, real personal conversations, and customer records out of
  the repository history.

## Changing a behavior

Start with the [requirements](docs/product/requirements.md) and the relevant milestone in the
[roadmap](ROADMAP.md). Use TypeScript for the runtime, tests, and repository scripts.
Preserve requirement identifiers and update matching examples in
[docs/scenarios](docs/scenarios/). Consider how a change affects two members with identical
capabilities and different owners.

The [contributing guide](CONTRIBUTING.md) explains the review process. Run `npm run check` for
types, offline tests, and documentation. Use `npm run docs:check` for documentation alone.

## Continuous development

For ongoing roadmap work, inspect the working tree and run `npm run progress`. Follow the
[review procedure](docs/progress.md) and [roadmap](ROADMAP.md). Compare evidence with the
expected outcome at every stage. Record a counterexample, correction, retest and next case.
Fix discrepancies and repeat the checks. Once verified, immediately start the next actionable
case without waiting for a routine stage approval. Carry unresolved dependencies forward
explicitly and continue independent work. Preserve user changes and avoid duplicate work.
Do not turn engineering checkpoints into authority over swarm members.

Measure progress against [observed user outcomes](docs/evidence/README.md). Predeclare a
baseline, task family, deadline, failure condition and counterexample. Count all attempts.
Report verified deliveries, missing checks, latency and cost per verified result with the
pricing source. Separate live observations, estimates, simulations and missing data. For
growth, compare new tasks after retention, forgetting and direct lookup. Preserve negative
results. Avoid spending on unchanged live trials just because a scheduled run started.
