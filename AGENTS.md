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
[roadmap](ROADMAP.md). Preserve requirement identifiers and update matching examples in
[docs/scenarios](docs/scenarios/). Consider how a change affects two members with identical
capabilities and different owners.

The [contributing guide](CONTRIBUTING.md) explains the review process. To check documentation,
run `uv run --no-project scripts/check_docs.py`.
