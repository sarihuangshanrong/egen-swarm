# Security policy

Egen Swarm is a local research prototype. Use synthetic data and the offline sandbox.
The member and owner handles share one trusted Node.js process. Do not expose them to
untrusted clients, use production credentials, or treat the simulated owners as separate tenants.

The [optional Magpie check](docs/acceptance.md#optional-live-pi-check) sends a synthetic
observation through a local proxy that can contact an external provider. Only enable it for
a trusted gateway and an authorized account. Keep gateway credentials outside the project.
The default demo and `npm run accept` require no external model.

The optional `--jev` route and paired measurements send the same approved synthetic
observation to TypeSafe and can escalate to Magpie. Use an authorized runtime credential.
Do not commit response identifiers, account details, original usage exports or personal
notebooks. Review the [measurement boundary](docs/evidence/README.md) before live trials.

## Local browser access

The [desk](docs/acceptance.md#connecting-an-agent-from-the-local-desk)
listens on IPv4 loopback only. Run it on a trusted single-user machine.
Anyone able to operate the local browser or run local programs may be
able to act as the desk owner. Browser origin checks do not authenticate
an OS user. Do not forward the port, expose it through a proxy or use it
on shared infrastructure. Approve only codes you recognize. The bridge
gets one connection and may only read or volunteer within its grant.
Disconnecting cannot recall content already read. Keep the project
`.env` private. Never put a provider key in client configuration.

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
