# Egen Swarm release readiness

**Unreleased · 0.1.0-dev**. The current deliverable is a local research
prototype. The [roadmap](../ROADMAP.md) still requires live collaboration
and continuity evidence before a release decision.

## Draft release notes

- The release-note demo lets volunteers compete for the same check,
  challenge a misleading draft, and recover a missing receipt. The
  [replay](acceptance.md#reproduce-the-offline-checks) includes desktop
  and mobile checks.
- A host can provision two owner public keys, admit signed local clients,
  refuse a substituted signer and cancel a candidate after replacement.
  The v2 [enrollment statement](acceptance.md#checking-the-grant-before-signing)
  requires the owner to sign the permissions along with the grant version.
  Upgrade both ends together. Existing v1 signatures cannot be reused.
  Enrollment rehearsals used scripted completions. A separate
  [single-owner desk trial](evidence/README.md#did-the-two-browser-checks-reach-review)
  used installed OpenClaw and Hermes, ZCode decisions and two Chrome
  checks of a synthetic app. Independent production owners remain unverified.
- Owners can opt into [private folder exchange](acceptance.md#optional-private-folder-exchange)
  for the signed exercise. Separate private folders and independent key
  verification are required. Manual exchange remains available. Chrome
  test storage cannot establish cross-device delivery. Owners can run
  [local client decisions](acceptance.md#running-a-client-on-the-owners-mac)
  on separate installations. The browser trials use scripted offers.
  Each owner can check a local estimate, including after a signed stop.
  The requester has no evidence of distinct charges. The [installed
  rehearsal](acceptance.md#rehearsing-the-ten-owner-cases) uses automated
  approvals and includes real expiry deadlines. The [owner
  exercise review](acceptance.md#reviewing-the-owner-exercise) checks
  the reported outcomes in both orders. Operator independence requires
  separate review even when every recorded opinion is positive.
- Participating goals can share a founding purpose, cited practices
  and reservations. A Gathering keeps discussion separate from jointly
  confirmed outcomes. The prototype supports [retirement and restoration](acceptance.md#reviewing-a-disputed-practice)
  with explicit agreement and preserves the evidence through restart.
- Shared rooms now require format 4. [Upgrade a stopped copy](acceptance.md#upgrade-and-rollback)
  before opening a format 3 store. Keep the old program and store until
  cutover. Returning to an earlier copy after new operations may lose
  receipts or repeat work.

## Reproduction matrix

The [earlier rehearsal](evidence/README.md#can-release-verification-skip-the-live-reviews)
covered `eca86f4`. The current table covers `837446a` on macOS 15.2 arm64 with Google Chrome 159.0.8154.113.
Each row used a fresh export, temporary home and locked dependencies.
These observations cover the indicated versions only. This checkpoint
includes owner field review. Both exports contained 397 files and
matched byte for byte. The optional [installed client check](evidence/README.md#can-a-home-installation-start-both-clients)
found a separate startup issue after that rehearsal. Its correction
postdates this table. Consult the local archive summaries for the exact
revision under test.

| Node.js | npm | Unit and integration | CLI and recovery | Browser | Previous host rollback |
| --- | --- | --- | --- | --- | --- |
| 22.19.0 | 10.9.3 | 466/466 | 41/41 | 11/11 | 4/4 |
| 26.15.0 | 11.21.3 | 466/466 | 41/41 | 11/11 | 4/4 |

Run `npm ci --ignore-scripts` and `npm run accept` from a clean directory.
The separate Git-backed upgrade test needs the earlier revision in Git
history. The offline test suite uses a synthetic migration fixture by
default. Browser checks need installed Chrome or `EGEN_CHROME_PATH`.
On macOS, the launcher uses the installed Google Chrome application
or the configured executable. It redirects browser output before launch
to keep helper processes from delaying cleanup. The restricted
subprocesses require macOS. Linux, Windows, other hardware,
other browser builds and other Node.js versions are outside this matrix.
A skipped platform test leaves that configuration unverified.

## Source archive rehearsal

Run `npm run verify:archive` once under each Node.js version above.
Use a full Git checkout containing the prior host and populate the local
npm cache with `npm ci --ignore-scripts` first. The command checks committed
HEAD. It excludes uncommitted changes and local state. It checks file modes,
paths, selected credential patterns, extracted bytes against Git blobs and
the npm registry and integrity fields. Review the contents manually too.
Pattern checks cannot establish that an archive contains no private material.

Each run uses a fresh temporary home and offline install, requires three
complete acceptance summaries and runs the earlier host recovery separately.
On success it saves `source.tar.gz` and `checks.json` under a new ignored
`.local/rehearsal-*` directory. Compare revision, SHA-256 digest, test
counts and the digest of each file with `shasum -a 256`. Discard a candidate
on any mismatch or skip. A passing archive remains local and unreleased.

## Deployment boundaries

Use synthetic records on one trusted local host. Keep plaintext databases,
signing clients and personal notebooks outside the public project. The
receiver and virtual clock are local. There is no remote delivery guarantee,
owner key rotation or remote tenant isolation. Administrative handles bypass
the member transport. Do not distribute them to adapters.

No measured Jev cost advantage is available. Keep optional paid paths off
until independently authorized. A scripted candidate, a simulated read
and a model judgment have separate evidence. See the [measurements](evidence/README.md).

## Before any public release

- Recheck [Stage 6 and Stage 7](progress.md) against their full exit conditions.
- Confirm an available [private reporting route](../SECURITY.md) without
  posting vulnerability details publicly.
- Rerun the two installation checks and the prior-version upgrade test on
  the exact release revision. Audit the tracked files and deployment scope.
- Review the final notes, version and publication destination with the maintainer.
  This document publishes no package, tag or GitHub release.
