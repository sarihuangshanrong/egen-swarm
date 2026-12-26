# Security policy

Egen Swarm is a local research prototype. Use synthetic data and the offline sandbox.
The member and owner handles share one trusted Node.js process. Do not expose them to
untrusted clients, use production credentials, or treat the simulated owners as separate tenants.

## Reporting a problem

Use **Security → Report a vulnerability** on GitHub if available. Otherwise contact the
repository maintainer privately. If you need a contact channel, request one without posting
sensitive details. Keep credentials, personal conversations, private memories, and reproduction
details out of public issues.

Include the affected revision, Node.js version, expected authority, observed action, and the
smallest synthetic example that demonstrates the issue. Replace any real data before sharing.

## What the sandbox checks

- An action must be in the owner's grant and pass the space policy.
- A one-time approval is scoped to a membership, grant version, check, generation and deadline.
- Model responses can influence attention. They have no tool or approval interface.
- The room publishes a fixed set of facts. A member's private audit contains reason codes.

[Implementation and limits](docs/architecture/security.md) · [Tests](test/security.test.ts)
