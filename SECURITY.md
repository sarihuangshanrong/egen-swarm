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

Automatic setup on macOS writes a local program path into your client.
Only install from a checkout you trust and keep that location protected.
Check the native dialog before confirming. The default profile receives
a single-use `EGEN_FIRST_PAIR` value. Keep the client settings confidential.
Anyone with the value and matching name could use the first grant during its
five-minute lifetime. It expires on use or desk shutdown. A successful
connection still needs proof of the bridge key. The desk retains only a
digest for comparison. The spent value stays in the settings until removal.
Undo is session-local and refuses to overwrite a changed file.

The CLI desk saves public history, membership records and the host signing
key in the ignored `.local/desk` directory. It requires a private directory
and key file. Anyone with access to this Mac account or its backups may
access that data. The host revokes old memberships on startup. Keep only
one host on this store. Stop it before moving the entire directory.

Automatic responses launch trusted CLI installations. Local Qwen3 mode
also uses an inference executable and local weights. The temporary CLI profiles
have tools disabled, use a private loopback endpoint and receive no Jev
credentials. The MLX process runs with networking disabled. Selecting
`EGEN_DESK_MODEL=zcode/GLM-5.3-Flash` grants remote decisions on the
next explicit connection. The host rebuilds the public task from its
scope and generation and sends it to Magpie. The local gateway can
forward it to a paid provider. Check its routing and usage separately.
No client transcript or gateway credentials go into the task. Only synthetic
release checks are supported. These controls assume trusted executables,
model files and a trusted OS account. If the current Node executable lives inside
a tree denied to OpenClaw, the launcher copies that executable into a
fresh temporary directory for the client. The sandbox denies writes
there. It gains no access to the original tree. Normal cleanup removes
the temporary copy. A forced exit can leave temporary files.
The optional Jev filter sends a
fixed public label and task state to TypeSafe after separate enablement
and owner confirmation. Direct requests bypass the filter. A connection
has at most four decisions and four optional filter attempts.

The optional usage check reads the local Magpie CLI export for the last
hour on the host. It keeps only keyed response digests in memory and
returns aggregate counts and an estimate. No raw export, account label
or provider response identifier is stored by the desk. Use a trusted
`MAGPIE_CLI` and restrict access to the local account.

A native holder may request a fixed browser check. The desk owner
reviews the exact claim, check and generation for two minutes. The member
must dispatch again after approval. The shared slot accepts one run at
a time. A disconnected member cannot start a new check. A dispatched
check may finish and its receipt remains bound to the original request.
Only the host launches a fresh Chrome profile on an ephemeral loopback
origin. The browser UI cannot supply a target URL, command or result.
The owner may approve a submitted draft version for local review only.

## Reporting a problem

Sign in to GitHub and [report a vulnerability privately](https://github.com/sarihuangshanrong/egen-swarm/security/advisories/new).
You can also select **Report a vulnerability** on the repository's
[Security page](https://github.com/sarihuangshanrong/egen-swarm/security).
If the form is unavailable, request a private channel from the maintainer
without posting sensitive details. Keep credentials, personal conversations, private memories, and reproduction
details out of public issues.

Include the affected revision, Node.js version, expected authority, observed action, and the
smallest synthetic example that demonstrates the issue. Replace any real data before sharing.

## What the sandbox checks

- An action must be in the owner's grant and pass the space policy.
- A one-time approval is scoped to a membership, grant version, check, generation and deadline.
- Model responses can influence attention. They have no tool or approval interface.
- The room publishes a fixed set of facts. A member's private audit contains reason codes.

[Implementation and limits](docs/architecture/security.md) · [Tests](test/security.test.ts)

## Separate owner exercise

`npm run owners` starts a separate loopback service on port 4318.
Use a trusted Mac, a trusted requester and synthetic data. Both
members are restricted local processes on the requester's Mac.
Rules are the default. Optional installed clients use isolated temporary
profiles. The host must confirm the account use in macOS. Each owner
signs the complete invitation with the room's temporary receipt key.
For selected clients this also binds the client, disclosure, ZCode
model and three-call limit. Only a fixed public
task and generation can reach the gateway. Opening the page or selecting
an avatar does not authorize inference. The requester retains administrative access. Verify each public key,
invitation and reply over an authenticated private channel. Distinct
keys alone cannot establish two independent people.

**One-person rehearsal.** The rehearsal desk can read the phase,
a fixed member name, a check type and the remaining approval interval
from its own requester in the same process. This view is advisory.
The map has no room credential, signs no messages and records no
requester status read. Keep the original signing tabs open. The
ordinary desk and MCP transport receive no rehearsal projection.

Only the in-process scripted clients can enroll again on the same
launcher. Each needs its own outstanding invitation from the current
room and fresh signed consent. Closing the room or recording withdrawal
cancels outstanding turns and retires both device credentials. A late
completion is discarded. The map cannot reset a device. Standalone
services, including paid devices, remain single-use.

**Owner-operated choices.** A separate `npm run owner-agent` process
exposes a single-member loopback service. Its page can call that local
origin. The offline signing file and `/sign` still prohibit connections.
The device manifest, room creation request and signed device route
must agree on `egen.owner.device.v2`. A version advertises expected
behavior. It does not authenticate a build, prove the installation
or verify a charge. Recheck the full key independently. A change
after the requester's final file read can still interrupt delivery.
The device rejects a mismatched route before enabling decisions.
The plain offline key exchange retains its own format.

Before activation the page can request a fixed installation status
for this member. The check takes no path, reads filesystem metadata
only and returns no paths or file contents. It cannot establish client
integrity or model availability. Activation checks again, including
after paid confirmation. Each device verifies its owner's invitation
consent and pins the room key. Paid mode requires explicit startup,
enrollment and local macOS confirmation. Only a fixed public task and generation reach Magpie.
Questions bind the full invitation, public scope, turn and deadline.
The signed choice includes the original signed question. Each opening
is consumed before the final local file check and client launch.
A failed file check returns a local flag. After an unsuccessful
turn the owner can see whether a completion was attempted when the
local meter has that information. Only the signed failure leaves
the device. Withdrawal can interrupt a turn without sending a vote. A time limit or client error cannot
create an offer. The local capability and provider credentials never
belong in a folder. No client can submit an arbitrary command.

Paid enrollment also returns a separate, tab-local read credential.
For one hour after enrollment it allows explicit inspection of that
process's aggregate usage, even after the action credential stops.
It cannot authorize another decision, specify an ID or choose a route.
The local CLI reads the past hour of ZCode rows on demand. The matcher
keeps process-keyed digests of response IDs. Only counts, match status
and a possible estimate reach the owner tab. Do not sum estimates
across devices. Two exports may include the same charge.

Use an authenticated, trusted requester and a private directory for each
pair. The host still controls the room and could misrepresent its state.
A host stop invalidates pending replies immediately. A separate signed
notice tells the other device to request cancellation after synchronization.
Lost or delayed files can leave an issued turn running until its deadline.
Earlier calls may still be billed. Restart each local service for the next
exercise. Neither the requester nor the summary can certify physical
separation, operator identity or device-side costs.

The signer creates a temporary non-exportable Ed25519 private key
in its browser tab. Use only a trusted copy of the signer. The offline
HTML includes its own code and styling. Its content policy limits
resources but cannot authenticate a file supplied by someone else.
Do not paste unrelated secrets, post private exchanges in the shared
room, expose either service externally or forward these ports.

Each approval covers one member, check, generation, request and deadline.
Delivery is manual unless both sides opt into a private folder. A signed denial or withdrawal takes effect when
verified by the host. Either owner's withdrawal can interrupt a
pending turn. This stops both workers in the disposable room and
requests cancellation of local inference and browser activity. It
cannot undo a previous launch, guarantee cancellation at a provider
or erase a charge. An outcome without a confirmed receipt remains
unknown. Closing a signing tab loses the key and does not revoke an
earlier grant.

The trusted host generates one ephemeral Ed25519 key per room. Its
public key travels inside each private invitation. Authenticate that
invitation independently of any receipt. A verified withdrawal gets a
host signature covering the exact invitation, the signed withdrawal
and the stopped state. A verified denial uses a distinct receipt
covering the invitation, exact check request, signed denial and stopped
state. The original tab can verify it after the reply deadline. That
does not extend the deadline or allow a new reply. Only the denied
check type can appear in an exported outcome. Each code goes only to its intended owner
through the requester. No proof enters the shared discussion. The
original signing tab verifies locally. An untrusted host can misstate
its own behavior. The receipt makes no claim about provider billing,
remote cancellation or the identity of the person at the keyboard.
After local acceptance, the host signs the invitation, agent roles,
two fixed observations, version, draft and decision for each signer
separately. A review binds one verdict to that invitation and receipt.
The room accepts one verdict per key until expiry. Duplicate delivery
cannot change the verdict. A review grants no access and starts no
work. Only aggregate review counts enter the saved summary. They
cannot prove the independence of the operators or replace an audit.
This disposable exercise has no restart recovery.

**Optional folder transport.** Each participant must choose a new
dedicated folder accessible only to the requester and one owner.
Verify the key and identity separately. A folder is a trusted private
transport. Anyone with access can read its contents, delay delivery
or interfere with the exercise. The files contain a public key, private
invitation, grant, individual requests, signed replies, any stop receipt,
accepted text and any signed review. No signing private key or room bearer token belongs there.
The requester submits received answers automatically for validation.
The sender checks the owner file before opening an envelope and again
before committing the staged write. A detected change aborts delivery.
The two files cannot be updated atomically. A change after the final
read or a copy made by a provider may go undetected.
Signatures and the host deadline still apply. A file write cannot
confirm that the host acted. Do not use a public folder, a shared
team directory or a provider you do not trust. Files persist after
disconnection and room clearing. Remove them and any synced copies.
The signer itself makes no network request to replicate a folder.
Sync providers can transfer the files and retain their own copies.

Only the requester session can download a room outcome. The HTML
and JSON exports include public exercise roles, observation references,
elapsed time, counts and cost estimates. The HTML embeds one snapshot
and a local viewer. Only open HTML from a trusted source. A modified
copy could replace both the data and the viewer. The file contains no
room credential and cannot submit a decision. Keep both formats private
if roles, usage or timing are sensitive. A saved file survives room
deletion, is unsigned and cannot establish identity, independent
control or actual charges.
