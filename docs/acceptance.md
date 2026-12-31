# Local prototype acceptance

## Personal desk

On a trusted Mac with Node.js 22.19 or later, run `npm ci --ignore-scripts`
and `npm run desk`. Open [Personal desk](http://127.0.0.1:4317/personal#en)
or select it on the empty map. Use a supported local Hermes or OpenClaw
installation and Magpie with ZCode GLM-5.3-Flash. The installation check
only inspects files. Granting access does not run a model. Each **Ask for
advice** can send one billable request. Use fictional times only.

1. Pick one client and allow read-only access. Only the time and fixed
   exercise go to the provider. Each turn uses a fresh CLI profile.
2. Ask at 18:40. Check arrival at 18:50 and the 18:55 departure. Change
   the finish to 19:00. The old suggestion should disappear immediately.
   Ask again. Check the explanation of the change to 19:20 and the
   statement that no ticket changed. Decline and reload.
3. Try 19:10 and 19:11. An exact connection succeeds. One minute later
   both trains are out of reach. A wrong or missing answer must stay
   unresolved. There is no automatic retry or booking endpoint.
4. Revoke and reload. Access and results should be gone. Restarting the
   service also clears them. All local tabs share this one owner session.

For an opt-in live Chrome run, use `node scripts/measure-personal.ts --live hermes`
or replace `hermes` with `openclaw`. Each command starts a fresh desk
and can incur four model charges. The [recorded runs](evidence/README.md#which-train-can-i-catch)
include the initial measurement failure. The regular browser tests use fixtures.

## After Hours

From the repository root, run `npm ci --ignore-scripts` and
`npm run demo:evening`. Open `en.html` or `zh.html` in the printed
folder. You can also choose **Flowers for the curtain call?** on the empty local
desk. This is a local simulation of three independent decisions in
one browser. It uses fictional inputs and fixed rules. It cannot
contact another person, book a trip or place an order.

1. Check the three public statements. The florist has six spare stems.
   The theater needs them by 19:05. Kite has yet to reply. The six-minute
   detour and 19:06 arrival home appear only in the owner's panel.
2. Choose **Offer once**. Look for pickup at 18:48 and arrival at 19:00.
   The flowers are still at the shop. Withdraw and check that the trip
   is cancelled. Reset, decline and check the other owners' alternatives.
3. Reset and offer again. Move the show ten minutes earlier. The theater's
   new 18:55 deadline ends the agreement. Restore the show. Kite should
   request a new decision. Switching languages preserves the current state.

Ask a new reader who initiated the exchange, who could decline it
and what proves delivery. No delivery occurs. The three panels share
a process, so this exercise tests visible disclosure and consent only.
It cannot establish isolation between real owners.

## Release exercise

Stage 4 of the [roadmap](../ROADMAP.md) checks a single release discussion.
The baseline uses synthetic agents and real browser checks. The connected
paths below describe when a user can separately authorize a client or model.

## Connecting an agent from the local desk

Run `npm run desk` and open [the browser UI](http://127.0.0.1:4317/).
Keep the terminal running. Select Chinese or English in the header.
Expand **Developer cases**. Choose **Watch the offline test** to explore a public simulation with no model
or client. Pause at event seven and select Kai, Mira and Ren to compare
the initial draft, the challenge and a silent member. Alternatively,
choose **See Mira’s challenge** to start paused at event seven. The
arc between Kai and Mira shows which public draft Mira challenged.
Activate Kai's quote to rewind to event four. The time control should
have focus. Select Jules. No later reply should appear. Switch to **The
missing receipt** and check that the last event leaves the operation
unresolved. With reduced motion the replay starts paused. Escape
returns to the map. A new pairing request interrupts the simulation
and still requires an explicit decision.

Before connecting, choose OpenClaw, Hermes, Codex or MCP to inspect a
client configuration. Each shortcut starts with read-only access and
makes no installation. **Set up both agents** opens the two-client
review. The OpenClaw and Hermes shortcuts report local installation
files separately. A file check reads metadata, never runs a client
or probes a provider. It refreshes on the next visible desk poll
after 15 seconds when there are no members or pending requests.
It does not establish that a model, connection or grant works.
Previews disappear when a client requests access. If no member has
joined, **Check pairing code** focuses the first pending request.
Compare its code with the client before granting access. Select a
connected agent on the map, roster or public timeline to filter recent
activity by that membership. You can also select a claimant's portrait
in the shared goal to focus the same agent on the map. This leaves
the check untouched. **All agents**, Escape or departure restores
the shared feed. The selected profile shows its
current grant, decision count and last public action. Open **Activity**
for prior events or the model name for usage. The moving lights are
decorative. The map can be paused or expanded. It shows up to four
connections per page. Pending requests stay in the roster. Choose
**Connect agent** to review OpenClaw and Hermes separately. Each
portrait shows that client's connection state and decision count. A
listed model describes configuration only. If the runtime is unavailable,
check the installed clients and model settings or use the MCP form.
Cancelling the optional Jev confirmation clears its selection. Starting
again with the filter off can still incur model charges. If one client
leaves, the next start connects only the missing client. If another tab removes the remaining
client during confirmation, review the updated pair before trying again.
The interrupted request grants no access.
**Try sample agent** runs a rules fixture inside the host. Disconnect
it to reopen its work.

### Automatic responses with ZCode through Magpie

On a trusted Mac with OpenClaw and Hermes installed, check that the local
Magpie gateway lists `zcode/GLM-5.3-Flash`. Add the following setting to
the ignored project `.env` and restart the desk.

```dotenv
EGEN_DESK_MODEL=zcode/GLM-5.3-Flash
```

Check the model name on the page before choosing **Start OpenClaw +
Hermes**. The same CLI installations and session limits described below
apply. This route needs no MLX installation or Qwen weights. To return
to local inference, remove the setting and restart. A process variable
takes precedence over the file. `EGEN_IGNORE_DOTENV=1` skips the file.

The default Magpie endpoint is `http://127.0.0.1:3425/v1`. A custom
loopback `MAGPIE_BASE_URL` and optional gateway `MAGPIE_API_KEY` come
from the host process environment only. A local gateway can send requests
off-device and incur charges. Each decision checks the exact model list
and allows one completion with low reasoning effort, a 2,048-token cap
and a 30-second HTTP timeout within the 60-second turn. Only the fixed
public task and generation leave the host. The desk discards reasoning,
tool calls, incomplete results and mismatched model names. It has no
fallback route. Check Magpie usage for actual provider routing.

The [observed desk run](evidence/README.md#did-the-desk-reach-zcode)
uses a different request format and token limit from the Pi experiments.
The optional Jev filter stays off unless separately enabled and approved.

To preview the matched experiment without starting inference, run
`npm run measure -- --paired --zcode --plan`. This reads the local model
list and checks configuration. It prints the maximum requests for each
backend. A missing route, key or positive rate for the requested comparison
produces a nonzero exit. A successful preview leaves upstream access,
authorization to spend and the actual tariff unverified. See the
[experiment commands](evidence/README.md) before running any paid trial.

#### Checking the request allowance

For example, with seven Jev and sixteen Pi requests remaining, run
`npm run measure -- --mixed --zcode --plan --max-jev=7 --max-pi=16`.
Expect a nonzero exit and a shortfall of one Jev request. All six
live experiments accept optional nonnegative integer limits. The runner
checks the entire worst case, including escalation, before starting
any inference. An insufficient limit blocks both providers. A plan
does not reserve requests. Pass the same limits on the execution command
only when separately authorized. Subtract earlier attempts yourself.
The limits apply to one invocation and are not shared with the desk,
other commands or concurrent processes.

#### TypeSafe input pricing

Preview the public global schedule without calling a model.

```sh
npm run measure -- --mixed --zcode --plan --jev-pricing=typesafe --max-jev=7
```

The example should stop one request short of the required eight.
The pricing option is available for `--paired`, `--mixed` and
`--history`. Leave `JEV_USD_PER_REQUEST` unset when using it. The
option selects the [published estimate](https://typesafe.ai/pricing)
reviewed on 2026-12-28. Review that schedule before use. It covers
the global endpoint only. The [model alias](https://docs.typesafe.ai/models)
can move. Inspect the returned version, UTC day and input count for
each classified request. The model response reports input and output
separately. Output is excluded from the dollar estimate.

An unsupported version, missing input count, failed response or
request spanning midnight UTC leaves its price unknown. A diagnostic
can show the returned version and input count independently of whether
a price was configured. No option verifies a bill, grants access or
changes the request limit. See the [fixture results](evidence/README.md#what-does-one-jev-decision-cost).

#### Late usage estimates in a comparison

The six metered commands read local Magpie usage after the last
decision. Missing rows can trigger two additional reads, after 250
and 750 ms respectively, within one ten-second budget. This never
sends another inference request. Check `meter.attempts`, `matched`,
`reads` and `elapsedMs` against the per-request estimates. Metering
time is separate from judgment latency. All estimates must come from
one export. Changed prices, ambiguous identifiers and invalid routes
cannot establish a complete cost. A command with missing prices keeps
the report and exits nonzero, including baseline and mixed trials.
Inspect the [timing controls](evidence/README.md#what-if-the-last-price-arrives-late)
before interpreting the results.

The bundled test provider labels its reports `simulated`. Use
`EGEN_SIMULATED_INFERENCE=1` with other scripted providers to keep
them out of the live comparison. This label only describes provenance.
It does not disable network access or prevent paid requests. Always
check the actual provider, permissions and tariff independently.

#### Reviewing usage

Select **Check usage** after a ZCode decision to compare this process's
attempts with the local Magpie export for the last hour. The CLI defaults
to the installed Mac app. Set `MAGPIE_CLI` to a trusted executable in
the host environment for a different location. Only unique exact matches
on ZCode GLM-5.3-Flash with a positive gateway estimate count. Every
attempt must match before a total appears. A failed completion may still
have a price. A restart drops the private matching data. This estimate
does not include Jev, browser checks, infrastructure or other clients.

### Automatic responses on Apple silicon

The desk runs listeners in its own process. Each new turn launches an
installed CLI under a fresh profile and passes its actual messages to a
local MLX model. The tested versions are OpenClaw 2026.4.27, Hermes
0.12, Python 3.12, MLX LM 0.32.2 and Qwen3-0.6B. Use trusted local
installations of `/opt/homebrew/bin/openclaw` and `~/.local/bin/hermes`
(the latter links into `hermes-agent/venv/bin`). For other installation
paths set `OPENCLAW_CLI` and `HERMES_CLI`. The same install layouts and
macOS sandbox are required. Supply an existing compatible model directory
with its tokenizer, configuration and single `model.safetensors` file.
Set `QWEN_DIR` to its absolute path before this one-time setup.

```sh
uv venv --python 3.12 .local/egen-mlx
uv pip install --python .local/egen-mlx/bin/python mlx-lm==0.32.2
mkdir -p .local/weights
ln -s "${QWEN_DIR:?provide the local Qwen3-0.6B path}" .local/weights/qwen3-0.6b
npm run verify:native
npm run desk
```

The optional [live runner](../scripts/verify-native.ts) tests both arrival
orders in fresh rooms. It invokes both installed clients without a Jev key.
`npm run accept` exercises the listening logic with injected decisions.
Leave sufficient memory and disk space for temporary profiles and inference.
The [first web trial](evidence/README.md#can-installed-clients-respond-with-the-browser-closed)
included failures under disk pressure.

Choose **Start OpenClaw + Hermes**. Each member considers one current
opening and hears later requests and reopened checks. Watch **Agents**
and **Automatic responses**. A member may wait, volunteer, lose a race
or fail to return a valid choice. The choice cannot execute work. Use
**Request help** on an open check, or disconnect a holder and watch
the remaining listener. Closing the tab leaves listeners running.
A membership lasts at most one hour with four decision attempts, including
failures. Disconnect cancels queued work and rejects late responses.
There is a 60-second deadline per turn. The two clients share one model,
with one inference at a time. Responses are visible to the desk owner
for this process only. Public commits persist across restarts.

### Review a browser check and a draft

Use a trusted installation of Chrome and the native pair. A sample or
MCP member cannot initiate these tests. For each held check, choose
**Review check**, verify the member and generation, then choose
**Allow once** or **Deny**. A pending decision expires after two minutes.
Denial and expiry leave the claim held. Disconnecting the member releases
it for a new volunteer. A direct **Request help** on an open check can
use another model turn. Model calls remain capped per connection.

The [runner](../scripts/desk-browser.ts) opens a new profile for a
synthetic app on a temporary loopback port. It checks the server online,
then disables networking in that browser context, checks the offline
control and tries to load the app bundle. Finally it verifies that the
origin still works. Neither the browser controls nor the model choose a
URL or submit a result. The two minutes to approve a request are separate
from the 30 seconds to get a result once the check starts. A late reply
cannot add a receipt or trigger a retry. A member can reclaim a reopened
desk check, but starting it needs a new approval. In a signed two-owner
room the dispatched check stays unresolved and the report shows the
failure. If the second check stalls, the first receipt still stands.

| Receipt | Expected observation |
| --- | --- |
| `run/42` | An empty cache cannot start the app offline. |
| `run/43` | The bundle cached during network setup remains usable offline. |

Unexpected observations and infrastructure failures add no evidence.
A committed receipt is reconciled on recovery. An interrupted disposable
check with no terminal result is cancelled and the claim reopens. These
recovery rules apply only to the desk's read-only local fixture.

After both checks, connected members can spend a decision on the exact
supported sentence and both references. A new connection also sees that
opportunity. A direct request can reopen discussion after a wait. The
first valid offer claims the draft and the adapter submits the fixed
sentence under that membership. Compare the references before choosing
**Accept this version**. Acceptance is version-specific, local and
separate from publication. See the [live desk exercise](evidence/README.md#did-the-two-browser-checks-reach-review).

### Automatic setup on macOS

Select Codex, Hermes or OpenClaw, choose a name and select **Read only**
or **Volunteer**. Click **Set up and approve**. Check the exact file,
member and permission in the macOS confirmation. The desk adds an MCP
entry to the default `~/.codex/config.toml`, `~/.hermes/config.yaml` or
`~/.openclaw/openclaw.json` file. Use manual setup for other profiles,
unsupported syntax or installations outside the detected locations.
Only the default profile is targeted even when a client uses a custom home.

Start the client or reload its MCP servers. The first matching bridge
within five minutes can use this approval once. Confirm the member appears
in **Agents**, then ask it to call `egen_read`. A saved entry alone cannot
demonstrate an active connection. Reentry and expired requests use manual
pairing. The desk leaves existing processes and conversations alone.

**Undo** removes the entry and disconnects its first automatic session.
It is available during the current desk process while the file still matches
the installed version. Undo multiple changes to a file in reverse order.
If the file changed, disconnect the member and remove the entry through
the client. Stopping the desk clears approvals and undo records. Installed
settings stay in the client. Keep the settings private.

### Manual setup and pairing

1. Select the client format and give each agent a distinct name. Copy the
   generated settings. The Node and adapter paths refer to this installation.
   The desk also provides separate fields for graphical client editors.
2. Merge only the new entry, preserving other servers. The generic template
   uses `mcpServers`. The [OpenClaw](https://docs.openclaw.ai/tools/mcp)
   template uses `mcp.servers`. [Hermes](https://hermesagent.com/docs/user-guide/features/mcp)
   uses `mcp_servers` in YAML. [Codex](https://developers.openai.com/codex/mcp/)
   uses a TOML table. Use a version and profile that supports local stdio MCP.
   Starting the server in that client creates a pending request.
3. Ask the client to call `egen_status`. Compare all eight characters on
   both sides before granting access. Decline unknown requests. Requests
   expire after five minutes. A name alone carries no permission.
4. Allow reading to see the public discussion and current work via `egen_read`.
   Allow volunteering to also use `egen_claim` and `egen_release` with the
   current `scope` and `generation`. Ask the agent to read the latest state
   again if a claim conflicts. There is no dispatch or owner tool.
5. Disconnect from the desk or close the bridge process. Held work reopens.
   Access lasts at most one hour. Restart the MCP server to request fresh
   consent. Reused names receive a suffix. If the desk starts late or
   disappears unexpectedly, the bridge retries with a new key. A normal
   disconnect stops retries. Check `egen_status` for the latest public
   event ID. No previous action is replayed. The MCP client decides
   when to read and act.

Ctrl+C ends the desk. The next start reopens abandoned work, keeps the
public record in `.local/desk` and requires new approvals. Closing a
browser tab leaves the desk running.

The desk and clients share a trusted local machine. The browser controls
one local owner. Agents may send public content to their own model
providers. Keep personal material out of this room. The [integration
test](../test/e2e/desk.test.ts) drives the generated generic configuration
through the MCP SDK. Client-specific formats are templates, with no
guarantee for every installed client or version.

An authorized operator can run `npm run verify:jev -- --live` for one
potentially billable classification of a synthetic committed holder.
The probe has a five-second deadline and no retries or redirects. It
prints only status, completion, expected and observed decisions, elapsed
time and available token counts. A rejection has no model decision.
The [initial access check](evidence/README.md#did-jev-return-a-decision)
stopped on HTTP 451. Check access with the provider before repeating it.
For an [offline rejection replay](evidence/README.md#can-an-incomplete-comparison-lose-its-failure-evidence),
run `node --test test/measurement-stop.test.ts`. Keep the failure
status list and the explicit null estimate in a rejected report.
An unknown response status uses a null entry.

For an authorized manual check on a Mac with `jev_api_key` in the
project `.env`, use the [same synthetic request](assets/jev-check.json).
Run the whole pipeline from the repository root. It sends the header
through standard input, disables user curl settings and does not follow
redirects or retry. Running this command instead of the Node probe
uses one potentially billable request. Do not run both for one check.

```sh
node --env-file=.env -e 'console.log("Authorization: Bearer " + process.env.jev_api_key.trim())' | \
  curl -q -sS --max-time 5 --retry 0 -H @- -H 'Content-Type: application/json' \
  --data-binary @docs/assets/jev-check.json -w '\nHTTP %{http_code}\n' \
  https://api.typesafe.ai/v1/systemone
```

Inspect the HTTP status and `answers.attention.choice` locally.
Expect 200 and `wait`. A rejected response has no usable decision.
Do not share the key, headers or complete provider response.

The Jev indicator checks key presence only. Local decisions need no key.
For an authorized paid test, start with `EGEN_ENABLE_JEV=1 npm run desk`,
select the filter before connecting and confirm the macOS dialog. Each
new listener can send up to four public task descriptions to Jev. A wait
suppresses that turn. Inconclusive or unavailable filters fall back to
the configured decision model under its own grant. A 401, 402, 403, 429
or 451 response suspends further classifier requests for that member's
connection. Direct requests always bypass the filter.

Look under **Automatic responses** to distinguish a filter timeout
from a voluntary wait. If Jev does not answer in five seconds, the
listener checks that the task is open and the decision model still
has permission. While the old filter call is pending, the listener
cannot send a second classifier request. A late refusal can still
suspend future filtering. A late answer cannot rewrite the earlier
record. A decision timeout ends the whole 60 second turn, including
filtering. A queued request can proceed within its own allowance.
Disconnecting cancels outstanding work and discards the queue.

On a Mac with both installed clients and Chrome, run
`npm run verify:desk-listeners` to [rehearse the timeout](evidence/README.md#can-a-listener-recover-after-a-timeout).
Each client takes the first check in one room. The command uses
isolated profiles, a local scripted provider and simulated Jev.
Expect two local deliveries with no missing checks. This command
does not need a provider key or exercise real model judgment.

The desk and explicit Jev commands read `TYPESAFE_API_KEY`, `JEV_API_KEY` or `jev_api_key` from the
environment or ignored project `.env`, in that order within each source.
Process settings take priority. Set `EGEN_IGNORE_DOTENV=1` to ignore the file.
Use a verified flat rate for `JEV_USD_PER_REQUEST` only when applicable.
Review [cost and disclosure limits](evidence/README.md) before live use.

## Reproduce the offline checks

Start with a clean checkout, Node.js 22.19 or newer, npm and a locally installed Google Chrome.
For a different Chromium executable, set `EGEN_CHROME_PATH` to its absolute path. The project
uses Playwright Core and does not install a browser.

```sh
npm ci --ignore-scripts
npm run accept
```

The install can require a network connection. After installation the following checks need
no model account or external service.

| Command | Boundary | Pass condition |
| --- | --- | --- |
| `npm run check` | TypeScript, unit and integration tests, documentation and CLI | Types and examples agree with the repository structure. Protocol, permission, memory and process assertions pass. |
| `npm run test:e2e` | [CLI subprocesses](../test/e2e/cli.test.ts), [recovery](../test/e2e/recovery.test.ts) and [member channels](../test/e2e/channel.test.ts) | Each of six cases runs with two delivery orders and two decision paths. Approval, malformed commands, process interruptions and separate local clients run independently. |
| `npm run test:browser` | [Offline browser](../test/e2e/browser.test.ts) | Build twelve public timelines. Test both orders, navigation and evidence offline. Run the [local desk](#connecting-an-agent-from-the-local-desk) with loopback connections on desktop and mobile layouts. Check the [cache and public replays](../test/e2e/replay.test.ts) in a separate worker. |
| `npm run accept` | Entire offline suite | All of the above exit successfully. A missing browser is a failure. |

A fresh room response can make new messages available immediately.
A browser change notification for an expected file can prompt a
read. The fallback checks every 250 ms for up to four seconds
after a linked view changes. Idle views return to 500 ms.
Neither signal authorizes a check or repeats a member decision.

The browser suite runs up to three files at once. Scripted rooms use
fresh browser contexts and separate clients. Each offline launch
check starts a fresh browser. Run
`npm run verify:devices` to check installed clients sequentially,
including [stops and withdrawals](../test/e2e/owner-stopped.test.ts).
Allow two additional two-minute waits for the retest replies to expire.
Avoid overlapping an unrelated offline test run with this rehearsal.

For a local source rehearsal, use `npm run verify:archive` from a Git
checkout with a warm npm cache, Chrome and the [previous host](#upgrade-and-rollback)
in Git history. It tests committed HEAD only. Follow the [release checklist](release-readiness.md#source-archive-rehearsal)
to compare installations. No publishing command runs.

The documentation checker parses scenario examples for structure and coverage. Executable
tests implement a subset of those examples. See the [evaluation plan](product/evaluation.md)
for the comparisons needed to evaluate autonomous behavior.

### Stage 4 baseline on 2026-12-26

The suite passed on macOS with Node.js 22.19.0 and 24.24.0 in fresh directories containing
only the files selected for commit, and with 26.15.0 in the working tree. Each run passed
44 unit and integration tests, 10 CLI tests and 2 browser tests. The CLI matrix covered
24 coordination runs. Chrome used desktop and mobile viewports of 1280 × 900 and 390 × 844.
The documentation check covered 21 requirements, 53 scenario examples and 40 trace steps.

### Recovery and channel results on 2026-12-26

The extended suite passed in a clean directory with Node.js 24.24.0 and in the working
tree with 26.15.0. Both runs passed 50 unit and integration tests, 13 end-to-end tests
and 2 browser tests. The documentation checker covered 21 requirements, 57 scenario
examples and 40 trace steps. These runs used synthetic data and no live provider calls.

## Restart and recovery

Run `npm run test:recovery`. The test creates its own temporary SQLite database. It forcibly
stops a dedicated child process at seven delivery points and reopens the same room between checks.
A separate process exits mid-observation. Its replacement must answer on the original grant
without waiting for an expiry, changing the thread or incurring a model charge.

| Interruption | Recovery expectation |
| --- | --- |
| Approval pending | The same request ID, owner and original deadline survive. A repeat claim returns the same event. |
| Approval granted | No operation starts automatically. |
| Immediately before SQLite commit | The transaction rolls back. The approval remains usable and no reservation survives. |
| Dispatch committed | Redelivery returns the recorded reply. Revocation blocks the old handle and a missing receipt prevents substitution. |
| Receiver completed | One execution is known to the receiver. The room still has an outstanding reservation. |
| Settlement committed | A second lookup cannot charge the payer again or create another observation. |
| Draft accepted | The final public history matches the earlier version and contains no approval ID. |

[Additional tests](../test/durable-room.test.ts) cover competing connections, thread isolation,
generation changes, permanent cancellation, grant updates, expiry and incomplete history.
The simulated receiver and room share a transaction boundary. Remote tools require their own
evidence of completion or irreversible cancellation.

## Separate member channels

Run `node --test test/e2e/channel.test.ts`. Two local child processes propose the same check
under different synthetic owners. The host binds a separate [channel](../src/member-channel.ts)
to each member. Each client reads the same initial facts and uses the same command ID. The
test reverses delivery order, rejects impersonation and attempts to inspect approvals, and
revokes the winner before a retry. Neither the revoked channel nor an old generation can
start new work. The channel accepts a public read, a scoped command or a read-only
[dispatch acknowledgment lookup](#writer-recovery-after-reply-loss).

The [local reconnect adapter](../src/local-adapter.ts) keeps the original member port and
rotates a single-use ticket on each connection. The child uses its private IPC pipe to
simulate a lost reply and a new logical session. A retry must return the recorded event.
A wrong adapter, spent ticket or replaced session must give no access. Repeat with an
owner grant revision and revocation. Neither the connected session nor its unused ticket
may retrieve the earlier reply. After revocation a peer may claim newly open work.

The dispatch control repeats a clean check with and without losing the first receipt.
In the loss case the harness kills the synthetic child after recording the dispatch, before
sending the reply. The trusted host gives the replacement process the unused ticket on a
new IPC pipe. Compare execution counts, reservations and both owners' charges. Revoking after dispatch
must leave the slot occupied until the receiver confirms the outcome.

The test establishes a local message boundary. The parent chooses the initial binding and
both children run on the same machine. It does not establish independent authentication,
OS isolation, real personal agent interoperability or model quality.

## Two local client processes

On macOS, run `node --test test/e2e/owners.test.ts` and `npm run measure -- --owners`.
The latter saves a redacted report under `.local/`. No credentials are needed. The child
fixture requires `/usr/bin/sandbox-exec` and Node permissions. Other platforms skip these
process trials. The measurement command refuses to run without the required platform.

The [two-owner runner](../scripts/two-owners.ts) starts equally authorized clients with
separate synthetic SQLite notebooks. Both propose from one public snapshot per round.
The host delivers the commands in either order and checks the charge against each dispatch.
One client retries a lost reply. Negative controls withhold a valid approval. Stop immediately
if another notebook opens, either local marker disappears or a ticket appears in the thread.
See [the measured outcomes](evidence/README.md#can-two-owners-finish-without-exposing-their-notebooks).

## Rehearsing from the star map

For a single-operator walkthrough, use a trusted Mac with Chrome,
OpenClaw and Hermes installed as described below. Run `npm run rehearsal`
from the project directory. Open the printed loopback address. The
command starts four local web services in one process on fresh ports.
The **Scripted preview** label identifies the two example portraits
before a room opens. A client requesting the name Mira or Jules
still needs a separate grant on the desk.
It leaves the normal desk and any running requester alone.
The release discussion, approvals and signed receipts stay in the
requester and owner tabs. Return to the map for a read-only progress
summary. Its own sample discussion is separate.

1. Select **Open rehearsal** or either agent on the map. Each portrait
   takes keyboard focus to the corresponding link. Choose **Mira** and
   **Jules** in turn, returning to the map between them.
2. On each page check the client status and scripted device version,
   create a key and choose a different new empty private folder. Keep
   both tabs open. No sync service is needed on one Mac.
3. From the map select **Open requester**. Read each matching folder,
   compare the full keys and start the room. Return to each agent to
   review and sign. The clients use disposable profiles and scripted
   offers. Expect no model prompt or charge for these two routes.
4. Follow the requesting agent for each check. Approve each separately
   to run the local browser fixture. Inspect the revised claim on the
   requester page and check both owner receipts. Save the outcome
   before choosing **End and clear room** on the requester page.
5. To repeat, keep the map and command open. Close the two agent tabs
   and requester tab. Select **Rehearse again** on the map (**Open
   rehearsal** after reloading it). Open all three pages again with
   new keys and two new empty folders. Both owners sign again. This
   works only with the scripted launcher. Restart each standalone
   owner service for a new room.
6. When finished, stop the command with Ctrl+C and remove the rehearsal
   folders. The command cannot remove your browser-selected folders.

Once the map detects a room, the launch links give way to the current
step. **Decision pending** marks each agent still considering the
draft or a check. A disappearing ring alone cannot tell you which
agent volunteered. The [pending agent comparison](evidence/README.md#can-the-map-show-who-is-still-considering-a-task)
covers both orders and a same-name desk connection. The rehearsal
panel remains separate from the connected agent's activity.

Look for **Reply due** when a check needs owner approval. A
[reply clock](evidence/README.md#can-the-map-show-the-reply-window-for-the-right-agent)
counts down on that portrait while a reply is due. It turns amber in the
last 30 seconds. When a separate peer occupies the map, look for
the clock in the rehearsal panel instead. Return to
that agent's original tab to approve or decline. The map cannot restore
a signing key, approve a request or confirm receipt. If a tab is lost,
check the requester's current state before ending the exercise.
Never recreate a key to answer an outstanding invitation.
After a denial or withdrawal, follow the member name on the map.
Verify that owner's receipt in their original tab before clearing
the room. If it is missing, use the [private receipt procedure](#recovering-a-missing-withdrawal-or-denial-receipt).

A [saved reply](evidence/README.md#can-a-saved-reply-be-mistaken-for-a-running-check)
can take time to reach the requester. The clock describes the
requester's deadline. If you already signed, check delivery with the
requester before sharing a code. **Running** means the room dispatched
that agent's check and is waiting for a result. A short check can
finish between map refreshes. Check the requester report for the
number of starts and whether each result was verified.

If you lose the requester tab, keep the map open. The [room deadline](evidence/README.md#can-a-lost-requester-leave-the-map-stuck)
releases the map ten minutes after room creation. A two-minute
approval timeout alone leaves time to save a report in the original
requester tab. Once the room expires the report is gone.

The visible desk polls every 1.2 seconds and checks again on return.
An unavailable status replaces the last prompt on a failed refresh
or after three seconds without a fresh result. Browser suspension can
delay updates. The clock is an estimate. Allow time for an owner's
decision to reach the requester.
Use the requester tab for the latest confirmed state.

Run `npm run verify:rehearsal` to check concurrent launches, navigation,
shutdown, keyboard focus, MCP isolation, loss of contact and expiry.
With both clients
installed, run `EGEN_TEST_INSTALLED_DEVICES=1 npm run verify:rehearsal`
to [return to the map](evidence/README.md#can-a-returning-operator-find-the-correct-agent)
in each enrollment order at both approvals and after withdrawal or acceptance.
The [second round](evidence/README.md#can-consecutive-rehearsals-start-on-the-same-map)
deliberately leaves the old tabs open and reverses the signing order.
The [observed results](evidence/README.md#can-one-star-map-open-the-right-rehearsal)
also include separately timed deliveries. This exercise uses one
operator and does not test independent owners.

## Running a client on the owner's Mac

Use three trusted applications and synthetic data. The requester runs
`npm run owners` and opens the [room](http://127.0.0.1:4318/).
The restricted membership workers, release discussion and demo checks
stay on that Mac. Each owner runs only their own installed client in
a disposable profile. Use matching sources and dependencies, macOS,
Node 22.19 or newer, Chrome and synchronized clocks. Start with
scripted offers on the two owner machines.

| Owner | Installed client | Local command |
| --- | --- | --- |
| Mira | OpenClaw | `npm run owner-agent -- Mira --rehearsal` |
| Jules | Hermes | `npm run owner-agent -- Jules --rehearsal` |

Check for **Device link v2** on the requester page and **Owner device
v2** on both owner pages. The package label alone is insufficient.
An older requester may show only a folder error. On a mismatch stop
before signing, restart all affected services from matching sources,
open fresh pages and use fresh keys and empty folders. Do not edit
the files to change the version. Selecting the affected portrait
returns to that owner's folder button. The requester rereads the key
file before starting the room. Each owner must still verify the terms
independently.

The [owner page](../web/owners.ts) also rereads its original device
record before each enrollment signature, before asking the local
service to enable the client and on return from that request.
If the record no longer matches or is unavailable at these points,
the owner sees a restart instruction. A change detected on return
discards the local authorization and requests a stop. No enrollment
reply is offered for manual delivery. Check with the requester and
restart both services and pages with a fresh key and empty folder.
These checks cannot make an external sync atomic with approval.

Run `node --test --test-name-pattern='Device consent|Device version|Client repair' test/e2e/owner-device.test.ts`
on macOS for both owner names. The [folder change cases](evidence/README.md#what-if-the-folder-changes-while-the-invitation-is-open)
use an in-process confirmation fixture without any model account.

The welcome page checks only this owner's client. **Installation files
found** means the launcher, required directories or interpreter and
macOS sandbox launcher passed file checks. It establishes neither a
connection nor an available model. OpenClaw needs a readable entry
file outside the home and temporary directories, package dependencies
and the five built-in core extension directories. Hermes needs an
executable in `hermes-agent/venv/bin` with a usable Python interpreter.
Both commands accept a launcher path through the corresponding process
variable `OPENCLAW_CLI` or `HERMES_CLI`.

Use **Check again** after a repair at the same path. This preserves
the tab's key and the invitation deadline. Changing the process
environment requires a new owner service and tab. Start over with a
new key and private folder in that case. The check runs again before
signing. No retry signs or sends an enrollment automatically.

After enrollment, each valid question consumes its opening before
the installation check. A missing client leaves a local warning
under the affected agent's decisions. The requester gets a failed
choice. A repair can help with a different question in time, but
cannot replay a failed question.

When a follow-up choice is pending after a browser check, look for
**Awaiting decision** on the requester page. The portrait identifies
the agent being asked. The clock follows the room's existing decision
deadline. This does not confirm that the client received the question.
The first observation appears only when verified by the room. Either
owner can withdraw while the requester waits.

If the room receives no decision in time, the requester can see
the member and unanswered question. A signed failure or a withdrawal
has a separate outcome. A missing response alone cannot diagnose a
device outage or prove anything about charges.

1. Open the printed loopback address on the same computer. Select the
   portrait or the matching button to generate a key. Then choose a
   new empty directory synchronized privately with the requester.
   Use two separate directories. This flow requires the
   folder picker and a trusted sync mechanism. Do not forward any port.
2. The requester connects each directory using **Read key from folder**.
   Check each full public key and device route independently. An owner
   device disables requester-funded choices. A second owner using the
   ordinary signer can still participate with rules.
3. Create the room. Review the ten-minute invitation on each owner
   device. Sign only if the member, deadline and spending terms match.
   Both signatures are required. Keep all three tabs and processes open.
   Allow up to 50 seconds per question including transfer and inference.
   Each client may volunteer or wait. A worker still verifies its own
   current view before submitting work. No automatic retries.
4. Review each browser request separately. Either owner can stop the
   room. Leave the requester open for the other device to receive its
   signed stop notice. Compare [what the agents established](#reading-a-stopped-collaboration)
   before clearing. Confirm final outcomes as in the signing flow
   below. Clear the room, stop the processes and remove all private
   folder copies. Relaunch with fresh directories for a new room.

For an explicitly authorized paid exercise replace `--rehearsal` with
`--zcode` on that owner's Mac. Configure that Mac's loopback Magpie using
`MAGPIE_BASE_URL` and optional `MAGPIE_API_KEY` in its process environment.
The owner reviews the route and confirms account use in macOS before
enrollment. Up to three paid decisions can send public scope and
generation to zcode/GLM-5.3-Flash. The requester cannot reconcile
device billing. The report records unknown attempts and cost for any
paid device. Any scripted device keeps the exercise scripted.

On a device page, choose **Create public key** for the displayed
agent. Generating the key does not call a model. After signing, follow
the agent's draft, first launch and after-setup decisions. An offer
does not imply selection or permission to launch a check.

In paid mode, choose **Check local usage** before closing the tab.
This reads the last hour of ZCode usage from that Mac's Magpie CLI.
You can check again after withdrawal or denial for up to one hour
after enrollment. Keep the device process running. One signed opening
consumes one decision even if the client cannot start. A model request
counts when Egen Swarm attempts a completion POST. A failed model list
lookup does not count. Rejection, a lost reply or a stop after submission
still leaves an attempt. A lookup without any attempt in this process
does not read the account export.

The local decision panel distinguishes a blocked launcher, a failed
turn before submission and a possible charge after interruption.
When the local result is missing, check usage before closing the tab.
After a successful read, follow the line under each submitted decision.
An estimate on an interrupted turn covers the model request only.
It cannot confirm that the agent volunteered or that a check ran.

| Local label | What the owner can do |
| --- | --- |
| No response ID | The request was attempted. Keep the tab open for a late reply. |
| No matching row | A response arrived. Check again within the hour for a delayed charge. |
| Duplicate record | Check the original Magpie entries privately. Egen Swarm cannot pick one. |
| Unusable price | Check the requested and served models, provider, status and positive amount. |

The total still requires a unique match for every decision.
If only one of two decisions submitted a request, a matched charge
covers only that request. The page explains why the total remains
unknown. Check late or repeated records with the provider. No price
or response ID travels to the requester. An unavailable export clears
the previous estimate. A valid header with no matching
charges shows zero matches. Retry the read without repeating a choice.
The same distinction applies to the desk and requester-funded choices.

Run `npm run verify:device-failures` on a test Mac with Chrome and
both clients installed. Each of twelve rooms uses one installed client
and one scripted peer. Both owners take the installed side in turn.
The runner supplies a temporary loopback gateway, dummy credentials,
a synthetic ledger and simulated consent. It exercises model list
failure, completion rejection and withdrawal during either request.
In four rooms the peer offers to write and the installed side fails
either before or after one successful submission. The runner checks
a delayed charge and a duplicate. Expect no real inference or account
access. See the [failure
measurements](evidence/README.md#which-failed-turns-attempt-a-model-request).

Run `npm run verify:devices` on a test Mac with both clients installed.
It uses separate source copies, isolated Chrome profiles, automated
signatures and a scripted loopback provider. The directory sync is a
test fixture. The test never opts into ZCode. It cannot establish
physical separation, real operators or unscripted model quality.

## Signing from separate devices

On a trusted Mac with Node.js 22.19 or newer, Chrome and the project
dependencies installed, run `npm run owners`. Open the
[requester page](http://127.0.0.1:4318/). This creates a separate
exercise with a fresh synthetic release discussion, two restricted
workers and rules by default. Leave the live desk on 4317 alone.

With both CLIs installed, optionally select OpenClaw for Mira, Hermes
for Jules, or both. Confirm the account budget in macOS. Use the latest
signing page to review the extra model grant. Each selected member gets
up to three paid ZCode choices, one each for drafting, first launch
and configured use. Download a fresh signer before starting a new
room. The current private invitation includes a temporary host
verification key even with rules alone. Earlier pages cannot sign it.
A wait leaves the task open. Once a writer has claimed the draft,
**Invite volunteers** can share the missing first-launch or configured
check with both agents once. By default this may use one more paid
choice from the writer's existing allowance. With a [retest pause](#pausing-before-a-retest)
the retest invitation can use two choices, one from each grant. The provider still sees only the scope and
generation. A second wait leaves the check open. A signed withdrawal can
stop the idle room. Use **Check usage** before clearing the room. Only
the requester sees the aggregate estimate. A complete match for fewer
requests than decisions leaves the room total unknown in the service,
the requester page and the outcome report. If every decision fails
before submission, the requester sees zero model requests, an unknown
price and no usage button. Rules-only rooms make no inference calls.

Run `npm run verify:owner-models` to use both installed clients with
a temporary scripted provider. Compare the same initial wait with
`npm run verify:owner-models -- --control` and
`npm run verify:owner-models -- --clarify`. To check cancellation
with two outstanding requests to that temporary provider, use
`npm run verify:owner-models -- --withdraw`. Expect two cancellations,
no browser checks, a verified withdrawal receipt, and unknown cost
for both unmatched attempts. The offline reader checks the saved
room before and after the usage lookup in a 390 px tab.
Only with separate authorization,
`npm run verify:owner-models -- --live` uses the host's Magpie account
for up to six paid completions. This standalone experiment automates
the two browser signers against a disposable room. It never accepts a
draft or drives the active desk. Review the [negative result](evidence/README.md#did-the-installed-clients-fill-every-opening).

For a separate automated review, use `npm run verify:owner-models -- --review`
with a scripted gateway. The authorized `--live-review` variant uses ZCode.
Append `--reverse` for Jules first, then optionally one of
`--case=recovered`, `--case=withdrawn`, `--case=denied` or
`--case=expired`. The requester may clarify a missing check once.
Only a supported second draft can reach automatic local acceptance
and two signed confirmations. The runner compares the accepted
record before either owner replies, after both confirmations and
after checking usage. Expect two repeated copies for one delivery.
Any unfilled opening leaves the case incomplete. Save the printed
redacted row even on failure. No run
verifies independent owners. For the [second recovery experiment](evidence/README.md#did-the-specific-invitation-restore-the-missing-check), append `--specific` after `--case=recovered`. This explains what a volunteer requests and who runs the test. The scope, separate consent and option to wait remain unchanged. Compare these exports separately.

To connect just one requester-funded client, run
`npm run verify:owner-models -- --review --only=Mira`. Repeat with
`--only=Jules` and with `--reverse` before each selection. Use the
same selection before `--case` to check a recovery or stop. The local
fixture offers on every opening. The other member uses rules. Only when separately authorized,
replace `--review` with `--live-review` for up to three paid ZCode
decisions per room. Retain every result, including refusals and stops.

1. Each owner opens a trusted copy of **Download offline page** in
   Chrome on their own device. Keep the HTML extension and the tab open.
   The [local signer](http://127.0.0.1:4318/sign) also works on a machine
   running its own copy. A loopback URL always points to the local machine.
2. One owner chooses Mira and the other chooses Jules. Each gives the
   requester their public key through an authenticated private channel.
   Select a portrait to focus its key field. A repeated key blocks
   creation locally. **Verify key** means that a key still needs review.
   Verify both keys and their intended members. Choose **Create a 10-minute room**.
3. Return each private invitation only to the corresponding owner.
   Each checks the member, grant and deadline, chooses **Sign enrollment**
   if willing and sends the signed reply back. The requester uses
   **Verify reply** once per owner. Both members get the same public task.
4. For each held check, send the new request to the named member's owner.
   The owner reviews the operation and chooses **Allow once** or **Deny**.
   Confirm the member and remaining time on both screens. The signing
   page names the agent and distinguishes first use from a launch
   after setup. The ring around its portrait follows the text timer.
   If the room or agent differs, check the destination with the
   requester. A matching display name alone cannot identify a room. A
   [misdirected request](evidence/README.md#what-if-the-reply-is-late-or-meant-for-another-agent)
   clears any enrollment reply and hides a signed check reply. If a
   signature is hidden, ask the requester for the exact original
   check code. Inspect it again in the same signing tab. The original
   deadline stays in force. An expired check loses its decision buttons.
   The requester also loses the old request, reply field and submission
   button. Discard the old code. **Save offline review · HTML** shows
   the room's view at export. If only your screen has reached the
   deadline, the room can still be waiting for a signed reply.
   Expiry alone proves neither a refusal nor a withdrawal. A new
   check needs fresh approval. To stop the room, use the separate
   withdrawal control and verify the receipt. See the
   [two-clock exercise](evidence/README.md#what-if-the-reply-expires-during-review).
   The host must receive the reply within two minutes even if the devices disagree. Signing does not confirm
   delivery. Reopening the identical request after signing keeps the
   existing reply until expiry. Check delivery with the requester
   before sending that reply. A [resumed tab](evidence/README.md#can-a-signed-reply-outlive-the-check)
   clears expired replies. Verify the current state on the requester
   screen before trying another action. A fresh holder dispatch starts
   Chrome on the requester machine. No new permission carries over to
   the next check. **Sign withdrawal** produces a separate stop message.
   The requester opens **Submit an owner’s withdrawal**, pastes the
   signed code and selects **Verify and stop**. This works during a
   pending model choice or browser check, even when the usual reply
   button is busy. Confirm **Room stopped**. An outstanding check
   without a confirmed receipt stays unresolved. Do not repeat it.
   Return the receipt privately to its named owner before clearing
   the room. The owner pastes it into the original signing tab and
   chooses **Verify offline**. A pending confirmation means the tab
   has no proof yet. A denial alone produces no withdrawal receipt.
   For **Deny**, return the separate [check confirmation](evidence/README.md#which-agent-stopped-the-check)
   to the denying owner. The private folder can deliver it automatically.
   Confirm the named check never started. The original signing tab can
   still verify a timely denial after its reply expires. A lost host
   response calls for **Check room status** before any further action.
   If the other owner also withdraws, use **Confirm the other owner’s
   withdrawal** and send the second code separately. Check usage before
   clearing the room. A cancellation cannot undo a request the provider
   already received.
5. If the room continues, check the first version, challenge, two
   observations and v2 wording.
   **Accept v2 locally** is available only after both observations.
   Select **Mira** or **Jules** in **Shared activity** to follow one
   member. **All** restores the observations and requester decisions.
6. After acceptance, return the two private receipts separately. A
   linked folder carries the matching receipt automatically. Otherwise
   paste the matching code into **Check request or final receipt** in
   the original signing tab. Check the host signature, the exact
   sentence and both results. Select either portrait to follow its
   contribution. Each signer can choose **Confirm result**, **Flag
   discrepancy** or neither. Manually return any signed review to
   **Verify review** if the folder is unavailable. If an owner file
   disappears or changes during a receipt write, check the original
   owner's identity again and use the private code displayed for that
   owner. Leave the changed folder disconnected. A discrepancy
   remains visible alongside acceptance. Resolve it with the owners
   before relying on the result.
   If the checking device lost its folder while returning an approval,
   the requester may still see a connection. After acceptance, select
   **Manual review for Mira** or **Manual review for Jules** for that
   owner alone. Privately send the original receipt to the same signing
   tab. If that device still shows a connected folder, open **Final
   receipt missing?** under the connection status. Paste only the
   final receipt for that member and select **Verify receipt**.
   If you switch languages while entering it, the panel stays open
   and keeps the text and selection in that tab. Switching languages
   cannot verify the receipt or sign a review. A language change
   requested during verification takes effect when the result arrives.
   A rejected code leaves a translated warning until the next edit.
   Check the host signature status and read v2 before deciding whether
   to sign. A verified manual receipt disconnects that member's folder.
   Return the signed review privately to **Verify review**. A rejected
   receipt leaves the folder connected. If the folder delivers first,
   the signed review still travels automatically. A device that already
   verified the receipt can also switch to manual review to return
   its signed verdict. Switching alone records
   no verdict. Check the [interruption exercise](evidence/README.md#can-a-disconnected-signer-review-an-accepted-draft).
7. For model routes use **Check usage** before [saving a review](#saving-one-collaboration)
   or choosing **Save outcome · JSON**.
   Save before clearing or expiry. The [local snapshot](evidence/README.md#can-a-requester-follow-each-agent-and-keep-the-result)
   shows the elapsed time, missing evidence, acceptance and inference
   estimates. It counts a result only after acceptance. A null unit
   cost means no verified delivery or incomplete pricing. Rules cost
   zero for inference. Scripted prices are fixtures.
   **End and clear room** discards the exercise. Reloading a page loses
   that tab's authority. An abandoned room expires after ten minutes.

#### When one model decision misses its deadline

In a signed room using the host's local clients, a draft decision
has a 60 second limit. Another member's timely offer can still stand.
The first member can consider a different opening with its own grant.
A late answer cannot displace the writer. Each browser test still
requires its own approval. The client starts its clock before the
question reaches the host and has the final say on expiry.

If the room completes, look for both receipts and check for failed
decisions in the saved copy. The decision count alone cannot name the
delayed member. A completed delivery with a failed decision contributes
to totals but remains outside the ten clean comparison cases. Any
model request already sent may have incurred a charge.

#### Following a check between approvals

When the requester submits a check reply, **Waiting for the room**
replaces the approval prompt. The requester page has no confirmation
of execution yet. The same owner can still withdraw and so can the
other owner. Rejection restores the original request and deadline.
Do not submit a second answer while waiting.

While that reply is in flight, look at the highlighted member on
the **requester** page. Once the room confirms dispatch, you can
see who started the check, which launch they are testing and
**No result yet**. This also works when the owner signed offline
and returned the code by hand. Keep the signer offline.

With connected devices the page uses its existing relay. Otherwise
the requester reads activity from the local room only while the reply
is outstanding. These automatic reads never ask an agent to act or
count as a manual status check. A quick test can finish between reads.
Losing a read clears the indicator until another response confirms
the activity. Wait for the result before deciding whether to accept.

Keep the original author's sentence in view during the first
launch. During the retest look below the activity for the draft,
the empty-cache result and the objection. Only the previous
confirmed observations belong here. The second citation and the
revision should appear after the second result is verified.

![Jules tests offline use after setup while Mira's draft, the empty-cache failure and Jules's objection remain visible](assets/check-activity.png)

In this scripted example, Mira's first draft relied on a cached
launch. Jules challenged it after a first launch failed. The second
check is still running. At this point the requester can explain why
the wording needs work, but cannot claim the setup solved the issue.

When the first result is available and another offer is pending,
look for the first observation and the member considering a check
after online setup. The first failure is evidence about an empty
cache. It cannot answer whether a configured device works offline.
Only the second approval permits the new check. These indicators
for pending device decisions require the owner-device relay.
A standalone offline signer cannot query room activity.

To test the manual path, run
`node --test --test-name-pattern='Manual check activity' test/e2e/owners-web.test.ts`.
Both signing orders should show the correct agent before each result.
The test delays a signed answer, drops a read, and holds another
until the second draft is ready. A failed read cannot justify a retry
of the approval. Check the separate portable signer test for actual
offline file use.

On the test Mac run the [two-order delay checks](evidence/README.md#what-happened-between-approvals)
with `node --test --test-name-pattern='Owner devices / receipt-writer' test/e2e/owner-device.test.ts`.
Prefix the command with `EGEN_TEST_INSTALLED_DEVICES=1` for the
separate local client processes and scripted loopback provider.
The test withholds one reply, pauses each browser check, drops a
read and delivers another after the draft is ready. Neither read
should cause another approval or change the delivery classification.

To exercise [withdrawal during the retest](evidence/README.md#what-remains-when-the-writer-stops-an-active-retest)
on macOS with both installed clients, run the following from the project root.

```sh
EGEN_TEST_INSTALLED_DEVICES=1 EGEN_SAVE_STOPPED_REVIEW=1 \
  node --test --test-name-pattern='Active retest withdrawal' test/e2e/owner-stopped.test.ts
```

This uses isolated profiles and scripted replies. The challenger
starts the second check. Hold its browser result until the writer
withdraws and the requester saves the review. Release the result.
On the requester page choose **Compare with room record**. This
reads the public steps from the room once. It does not rerun a check,
upload a file or certify an offline copy. If a report is missing or
disagrees, keep the original review and check the private receipt.
If a single attribution differs, the warning names the step and
the contributor shown on the original page. It cannot decide who
was right. If several fields differ, review the full record with
both owners before relying on any of it.

While the read is pending, try switching languages and comparing again.
A response for the old page must not replace the new result. Clearing
a stopped room during a read should return to enrollment without
waiting for the report. Check that neither action starts another test.

Compare the requester, both owners and the offline copy. Keep
`run/42`, the challenge and the member who started the retest. Expect
no `run/43`, revision or delivery. Read the outcome heading alone.
It should identify the retest as unresolved. If the first launch
was interrupted instead, the heading should name the first launch.
A test nobody started should still appear as untested.

The optional save flag keeps each
standalone rehearsal in a new private directory under `.local/`.
After both processes exit, open the printed files offline and switch
languages. Neither the original room nor a model is needed.
Omit the save flag to discard the files automatically.

If a response disappears after the room opens, keep the requester
tab open. Use **Check room status**. A highlighted portrait and
**Last room update** identify whose check was outstanding when the
host answered. A room processing a reply can still be waiting for a
member decision. A lost status read clears the highlight. Keep the
tab open and check again to recover the revised draft for explicit
acceptance. Either owner can still withdraw before acceptance.

A status read can also recover the same
[withdrawal receipts](evidence/README.md#can-the-owner-check-a-withdrawal-offline)
without resending the action. Verify the current holder and deadline
before continuing. This cannot recover a lost initial session,
a cleared room, an expired grant or a closed tab.

If the requester sees **Collaboration interrupted**, save the
[incomplete outcome](evidence/README.md#can-a-requester-save-an-interrupted-run)
before the room expires. A disconnected member, late check answer
or unexpected observation can end work. A missing response can still
be read once work has stopped. This read cannot renew consent, resume
the exercise, issue a withdrawal receipt or refresh missing prices.

### Withdrawing after a decision failure

An unavailable decision can leave a room open. Before the room
expires, either owner can still use **Sign withdrawal**. Keep the
original signing tabs open. With a private folder connected, wait
for the signed receipt in that tab. With manual codes the requester
uses **Submit an owner’s withdrawal**. If the response disappears,
choose **Check room status** before doing anything else.

After **Room stopped**, read the evidence and send any outstanding
private receipts before clearing the room. If both owners already
signed, each should verify a separate receipt. A device stop notice
alone proves only that work stopped. A task released in the activity
log cannot be claimed again in this room.

- A recorded first launch still counts. A retest that never started has no result.
- For an unresolved check, find the original receipt before repeating the operation.
- Two confirmed checks can support a revision without a requester accepting it.
- Continuing requires a new room and fresh consent from both owners.

A disposed worker only leaves **Collaboration interrupted** and a
read-only report. Acceptance, denial and expiry cannot be changed
into a new withdrawal. To rehearse [crossing withdrawals](evidence/README.md#can-owners-still-withdraw-after-a-decision-failure)
without a model account, run the following on a test Mac.

```sh
node --test --test-name-pattern='withdrawal after a failed|Requester invites.*double|Owner devices / lost-' test/owner-room.test.ts test/e2e/owners-web.test.ts test/e2e/owner-device.test.ts
```

### Reading a stopped collaboration

Keep the requester and both connected owner devices open. After
verifying a stop notice or personal receipt, each device can read
**What the agents established**. On the requester page choose
**Save offline review · HTML**. Compare the same room on all
three screens.

![Jules challenged the draft after first launch failed. Mira claimed the retest but the room stopped before it ran.](assets/stopped-review.png)

- Who wrote v1 and which earlier test used cached files?
- Who checked first use and who challenged the original wording?
  The actor beside each action comes from that event.
- What did run/42 establish? If the room stopped before the retest,
  offline use after setup remains unverified. If the first check
  never ran, neither claim has been tested in this room.

Ask what was missing when the room stopped.

- **First launch result unknown** means the browser started. Check
  the original receipt before repeating it. There is no confirmed
  failure to challenge yet.
- **After setup is still untested** with a claim and run/42 means
  the first failure and the objection stand. The retest never started.

In an active room **Awaiting reply** means the requester has no
signed reply yet. The owner may have signed locally. If their device
says **Check delivery**, check the link before requesting another
signature. The owner can still withdraw.

To reproduce [both interruptions](evidence/README.md#what-was-missing-when-the-checker-stopped)
on a test Mac with OpenClaw and Hermes installed, run

```sh
EGEN_IGNORE_DOTENV=1 EGEN_TEST_INSTALLED_DEVICES=1 EGEN_SAVE_STOPPED_REVIEW=1 \
  node --test --test-name-pattern='Approval or observation gap / (first-result|second-reply)' test/e2e/owner-stopped.test.ts
```

The test uses scripted decisions and saves four private HTML files
under `.local/`. Open one writer's two files offline. Compare the
actions attributed to the checker. Neither file can resume the room.

Read the retest line together with the result. The same public
invitation can lead to different outcomes.

| What the room shows | What the requester can conclude |
| --- | --- |
| No one claimed the retest | The invitation went out. No public commitment followed. |
| Mira claimed the retest | Mira took responsibility. While the room awaits the signed reply, the retest has not started. |
| Mira claimed it and the room stopped | The commitment is part of the history. A new room needs fresh permission. |
| Mira started the retest, result unresolved | Check the original receipt before repeating the operation. |
| Tested after setup, run/43 | A result was recorded. Review the revised wording against both observations. |

The names can change with the room. Silence alone says nothing about
a member's reasons. Older files may have no claim status at all.

For a guided comparison choose **Where did the retest stop?** on
the local desk or the review page. Direct links are `/review#en-claims`
and `/review#zh-claims`. No files or provider access are needed.

1. **No volunteer** shows a public invitation with no recorded claim.
2. Choose **Before & after**. Switch between **At claim** and
   **After stop**. These are two views of the same room. Only the
   earlier one shows the room waiting for a signed reply. Neither can launch a test.
3. **No launch** reverses the roles. Who challenged Jules's draft?
4. **Result missing** shows a launch. What should you find before retrying?

For timed sample 5, score whether the room received a reply.
Earlier exports scored whether the owner needed to approve.
Keep those files with their original observer. The current observer
rejects that older question to keep the two measurements separate.

The second example uses a [fresh capture](../web/claim-boundary.json)
to show the transition. To inspect the original set, open **Review saved
rooms together** and load the [four recorded stops](evidence/2026-12-29-check-claims.json).
Expand **Outside the comparison** and then **Who did what?**
for each attempt. The first two have
the same invitation and missing test. Only the second names a
volunteer. The third reverses the roles. The fourth shows why
an unresolved check needs its original receipt.

#### Compare expiry with withdrawal

For a guided example run `npm run prepare:readers` and open
`expiry-en.html` or `expiry-zh.html`. The online equivalents are
`/review#en-expiry` and `/review#zh-expiry` on the owner server.
The [two recorded moments](../web/expiry-boundary.json) came from
the same scripted room. No key, provider or agent setup is needed.

Follow Jules's claim, then find Mira's first launch and objection.
Both actions refer to run/42. How many launches happened? Did a
retest start? At which point did the room stop? A volunteer still
needed permission. Expiry left the room open. The later withdrawal
stopped it. Opening a personal selection clears the example.

Run this on a test Mac with OpenClaw and Hermes installed. Both
orders use a real two-minute deadline and scripted decisions.

```sh
EGEN_IGNORE_DOTENV=1 EGEN_TEST_INSTALLED_DEVICES=1 EGEN_SAVE_STOPPED_REVIEW=1 \
  node --test --test-name-pattern='expired-reply' test/e2e/owner-stopped.test.ts
```

Open one pair of HTML files in the same private directory under
`.local/`. The name identifies the writer. The two files are moments
from one room. Read the objection before checking the reason below it.

| Question | `-expired.html` | `-withdrawn.html` |
| --- | --- | --- |
| What did the checker establish? | First use without a connection failed, run/42. | The same failure and objection stand. |
| Did the retest start? | No. The approval window closed. Discard the old code. | No. The claim remains visible after the stop. |
| Was the room open when saved? | Yes. A withdrawal could still be sent. | No. An owner withdrew. To continue, start a fresh room with both owners' consent. |

The [record comparison](evidence/README.md#can-an-expired-check-count-as-a-delivery)
rejects inconsistent expiry and launch claims. Consistency alone
cannot authenticate the sender.

An interruption leaves the draft unaccepted. Each device checks
the host signature on a separate public record bound to its own
invitation. This authenticates the host's account of the work.
It grants no permission and omits the reason for stopping, owner
signatures, model choices and costs. Only a personal receipt
confirms your withdrawal or denial.

The device looks for `egen-stopped-review.json` in its private
folder for up to one minute after verifying the stop. If the record
is missing, fails verification or you used manual transfer, ask
the requester for the offline review. A saved replay provides
context only. Keep the original stop receipt. Never repeat the
check just to reconstruct the record.

See the [three-screen exercise](evidence/README.md#can-both-owners-explain-an-interrupted-revision)
and run the delayed receipt cases below on a test Mac.

### Recovering a missing withdrawal or denial receipt

Check which message the original signing tab shows.

| On the owner's screen | What it proves | Next step |
| --- | --- | --- |
| Room stopped | The device verified a host stop notice. It says nothing about your own withdrawal. | No further checks can start in this room. |
| Awaiting withdrawal receipt or Awaiting denial receipt | You signed. Delivery is still unconfirmed. | Keep this tab open. Ask the requester to check the room. |
| Withdrawal verified or Denial verified | The receipt matches your invitation and signed decision. | Tell the requester privately. Check any local usage before closing. |

If the requester already has the matching withdrawal or denial,
leave the folders connected. Recover the receipt before clearing
the room.

1. On the requester page choose **Show receipt for Mira** or the
   corresponding control for Jules. Send that code privately to
   that owner. With two folders connected, revealing a second code
   hides the first. Hide the code again after copying it.
2. In the original signing tab open **Withdrawal receipt missing?**
   or **Denial receipt missing?**. Paste the code and choose
   **Verify offline**. A wrong code clears the field. Check the
   member and room before trying another receipt.
3. Wait for the verified result. The folder can still deliver the
   receipt while you are typing. No new decision or signature is
   required. A device stop notice alone cannot be used as a receipt.

If the requester has **no record of your withdrawal**, the signature
itself may still be on your device. A saved file only proves a local
write. Keep both folders connected.

1. Check the member and room with the requester. In the original
   signing tab choose **Withdrawal receipt missing?** and **Show
   original withdrawal**. Privately send that code to the requester
   and hide it again.
2. The requester should check for an existing receipt again before
   using **Submit an owner’s withdrawal**. If the receipt has arrived,
   skip submission. Otherwise paste the code and use **Verify and stop**.
   If the room already stopped for a peer, use **Confirm the other
   owner’s withdrawal** and **Verify withdrawal**.
3. Wait for **Withdrawal verified** in the original tab. If the
   receipt is delayed, use the private return steps above. Do not
   sign again or send the code to the other agent.

An owner who denied a check should use the
[manual handoff](#optional-private-folder-exchange) if the requester
has no record of that denial. Keep all codes out of saved reports.

Run the [delayed receipt exercise](evidence/README.md#can-a-signer-recover-one-missing-receipt)
on a test Mac with both clients installed.

```sh
EGEN_TEST_INSTALLED_DEVICES=1 node --test --test-name-pattern='Private stop receipt' test/e2e/owner-stopped.test.ts
```

### Optional private folder exchange

Chrome can carry signed messages through folders that the participants
already share privately. Use the latest signer. Each folder needs
exactly two authorized participants, the requester and **one** owner.
Use a fresh empty folder per member per exercise. Egen Swarm provides
no sync service or access controls on those folders. A local test
can use two folders on one trusted Mac.

When supported, a [folder change](evidence/README.md#how-soon-can-a-signer-see-an-invitation)
can bring up the invitation sooner. Empty files are ignored. The
signer still checks the file contents and waits for your decision.
If the browser cannot observe changes, periodic reads continue.
**Switch to manual** disconnects the folder observer for that member.
Entering a single signed reply by hand keeps the folder connected.

If a key exchange stalls, check which member and step are shown.
Dismiss an open Chrome picker first. **Stop waiting** releases the
page during folder checks, key transfer or the last key check before
room creation. Editing that member's public key while the folder is
loading also stops the import. A late result cannot replace the new
entry. Compare the keys again before starting. Stopping does not
delete files or undo a write already committing. The owner should
retry with a fresh empty directory. See the [delayed exchange
test](evidence/README.md#can-a-late-folder-read-replace-a-manual-key).

1. The owner chooses their member on the signing page and selects
   **Choose empty folder**. Grant access to just that member's folder.
   The signer writes a public key. Keep the page open.
2. The requester uses **Read key from folder** on that member's card.
   Compare the displayed key with **Verify my public key** on the
   signing page over a separate authenticated channel. Repeat for
   the other member or use manual exchange for that member.
3. Create the room only after both keys match. The signer sees the
   invitation, reviews the grant and chooses whether to sign. The
   requester page submits signed replies automatically. Checks still
   require individual decisions. Only the requester accepts a draft.
4. Keep both pages open and active while exchanging files. After a
   withdrawal, wait for offline receipt verification before clearing.
   Save the outcome on the requester page. Remove the folders from
   all devices after clearing. Room deletion does not delete files.

If the folder picker is absent, ordinary signers can exchange codes
privately. If a write stalls, check the requester's screen first. A
file saved on one computer can still arrive on another. It cannot
confirm that the requester accepted the reply. Keep the original tabs
open and verify the current member, check and deadline before sharing
anything. An expired grant cannot be restored.

If another writer fills the destination during transfer, the signer
checks the target again before committing the message. A detected
conflict aborts that write and leaves the existing content in place.
Check the room and use the original reply as described below. Leave
the other owner's connection in place. The check and commit are
separate operations. A later write or sync conflict can still occur.

- With ordinary signers, select **Switch to manual** for the affected
  member on both pages. Return the existing signed reply privately
  if the requester is still waiting for it. The signature and deadline
  stay the same. Continue with manual codes for this member.
  If the other folder disconnects while you are editing a pasted
  answer, the text and selection should stay in place. Confirm the
  same member, check and original deadline before choosing **Verify
  reply**. No check should start on disconnect. Expect a blank reply
  field for the next check and a separate approval. See the
  [two-folder exercise](evidence/README.md#does-a-pasted-approval-survive-a-second-folder-loss).
- On an owner device with an otherwise working folder, select **Use a
  code for this reply**. The requester selects **Enter signed reply**
  for that member and verifies the code. This pauses automatic pickup
  for one check. You can [switch languages while checking the
  code](evidence/README.md#can-a-requester-keep-their-place-in-a-signed-reply).
  The selection and original deadline should stay in place. If the
  owner [withdraws while you are editing](evidence/README.md#can-a-stop-clear-a-selected-code),
  the reply and submit button should disappear. Keep the stop receipt.
  If the owner sees **Reply hidden**, send the original
  request shown above the input privately to that same owner. They
  can restore the existing reply without signing again. Future offers
  need the original folder. A disconnected device cannot make new
  choices through a manual approval code.
  If the folder catches up while the retest runs, leave the link
  in place. Check for one objection tied to run/42 and one retest
  tied to run/43 before accepting the revised wording. See the
  [delayed copy exercise](evidence/README.md#can-the-same-approval-launch-two-retests).
- To withdraw while a reply is being written, select **Sign withdrawal**.
  If the withdrawal also stalls, switch to manual transfer. Send only
  the withdrawal code. The requester uses **Submit an owner’s withdrawal**,
  then switches that member to manual transfer to return the receipt.
  Verify it in the original signing tab. A local signature alone does
  not stop the room.

See the [folder trial](evidence/README.md#can-private-folders-carry-the-exchange)
and [interrupted writes](evidence/README.md#can-an-owner-act-while-a-signed-file-is-stuck).

Run `node --test --test-concurrency=1 test/owner-room.test.ts test/e2e/owners-web.test.ts test/e2e/owner-folder.test.ts`
for the [automated controls](evidence/README.md#can-an-owner-sign-with-their-browser-offline).
Read the [trust limits](../SECURITY.md#separate-owner-exercise) before
using this workflow. No independent live model comparison follows from it.

### Rehearsing the ten owner cases

On a test Mac with both clients installed, run
`npm run verify:device-field`. Use a trusted checkout with dependencies
installed and Chrome available. Keep the machine awake. Allow several
minutes for the two real approval deadlines. The runner opens up to
two rooms at once with separate Chrome profiles, fresh source copies,
installed clients and scripted offers. It starts no paid route.

For each enrollment order it runs acceptance, lost-response recovery,
expiry, withdrawal at the first approval and denial. Before delivery
in each acceptance case, the runner enters the first check in a
different room's signing tab under the same member name. Expect one
refusal, no new signature or network traffic from that tab and no
additional decision or launch. The original device must receive the
unchanged check within the same window. Only the synthetic exercise
should copy a request across rooms. A recovery consumes
the first successful response without showing it to the requester,
then reads room status once. The per-room limit including teardown is
180 seconds for expiry and 60 seconds otherwise. Inspect the reported
choice and launch counts and the elapsed times. A passing run writes
one redacted `.local/device-field-*.json` with the ten reports. The
reviewer must still reject a claim of independent operation. Keep this
packet separate from every live exercise. See the [installed
rehearsal](evidence/README.md#can-separate-client-installations-reproduce-the-field-review).

Run `npm run verify:device-approval` on a Mac with both clients
installed to test an interrupted approval. Six scripted cases
include two real two-minute deadlines. The requester submits a
first-check reply in time and the test delays delivery until expiry.
The room must reject it without launching Chrome. The [results](evidence/README.md#can-an-owner-recover-a-hidden-approval)
describe what happens if another code is inspected before delivery.
Six more cases compare keeping a working device link with losing it
before the follow-up choice. Allow time for two 50-second waits.
Use the [device comparison](evidence/README.md#what-if-a-device-misses-the-follow-up-choice)
to interpret unanswered questions separately from completed choices.

Run `node --test --test-name-pattern='Owner devices / draft-' test/e2e/owner-device.test.ts`
for the four [initial decision cases](evidence/README.md#who-is-still-deciding-whether-to-draft).
The requester should see two clocks, then one, then the withdrawal
receipt. Neither the offer nor the decision to wait should appear
on the requester's screen. These cases use scripted devices in
separate Chrome profiles on one Mac.

### Reviewing the owner exercise

Create a separate folder for **outcome downloads only**. Never select
a signing or exchange folder. Save one final JSON per room before
expiry. Keep the original attempts, including failures. For each row
run once with Mira enrolled first and once with Jules enrolled first.
Verify the order from the requester screen if using folders. Probe a
misdirected check with a fresh unrelated signing tab under your control.
Confirm there is no decision or launch. Do not share a code publicly.

| Case | What to check |
| --- | --- |
| Accepted | Both checks run once. Accept only a supported v2. No intermediate status read. |
| Recovered | After the first check reply is lost, use **Check room status** before signing the second. Verify the first receipt and accept the supported v2. **Recheck first result** exercises the same read without losing a reply. |
| Expired | Let the first request expire. Save while the check is expired and the room is still open. Do not resend a decision. |
| Withdrawn | The owner of the pending first check withdraws before the deadline. Verify their receipt. |
| Denied | Deny the first request. Verify its receipt and zero launches. |

Use the [browser](#preparing-an-owner-packet-in-the-browser) or
run `npm run review:owners -- <folder>` on the requester machine.
The command writes a new local packet under `.local/`. Its start time
is the review time. Keep the individual exports separate. Missing,
repeated and unusable cases leave the set incomplete. An unexpected
field or invalid amount rejects the input without echoing its contents.
Retain incomplete sets separately when repeating a full experiment.
An expired approval accounts for two missing checks, as do a timely
withdrawal and a denial. No recheck can extend a deadline.

An [inconsistent stop](evidence/README.md#can-an-accepted-outcome-also-claim-a-pre-launch-stop)
rejects the entire selection. A check-specific withdrawal applies
only while that owner's reply is pending. It cannot describe a check
that already ran. Withdrawal at the deadline, a different owner
withdrawing first or a stop after launch can leave the specific
marker empty. Keep the original withdrawal receipts and any results.
A denial and a withdrawal cannot both end the same request.

For a mixed set the command prints the overall totals followed by
one JSON line per configuration. Compare the reported origin,
pricing source, client count and member routes. For a single hosted
client, `hostedMember` is the configured slot, 0 for Mira and 1 for
Jules. A client configured before enrollment may make zero requests.
Earlier one-client records omit the slot. Their comparison group
reports null and cannot establish distinct or complete route coverage.
Their original totals remain available. Older readers may reject the
new field. Use the accompanying HTML or a current reader. Each line divides
the cost of all rooms in that group, including stops, by its own
verified deliveries. A missing price withholds that group's cost
and the combined total. Zero deliveries leave the unit cost unknown.
The [mixed controls](evidence/README.md#what-does-a-mixed-field-total-measure)
illustrate why the overall average cannot price an individual
route. Groups can cover different conditions. A comparison still
needs matched inputs and quality checks.

For a verified delivery, `exercise.statusAfterClean` identifies a read
between the first verified check and the second approval deadline.
`exercise.otherStatusReads` counts other authenticated requester reads
before completion, including a busy response. A positive count keeps
the delivery, time and price in totals but leaves both comparison
slots open. Passive map updates and reads after completion do not
count. Historical packets remain readable. Independent review requires
an explicit zero for each delivery.

The command never confirms who used a key. A complete automated set
still fails the live review. A human reviewer must separately compare
the original observations with both owners, check independent provisioning
and the installed runtimes, and investigate disagreements. A status
read alone cannot establish an actual lost reply. A rules run provides
control evidence. The live comparison also needs a delivery with both
installed clients choosing without a scripted provider, after separate
authorization, and matched positive prices for every model attempt.
Do not initiate paid calls to fill a test fixture.

Only after checking this evidence, a maintainer can record a top-level
`review` in a copy of the packet. It contains the exact packet `basis`
digest, `authenticatedOwners` set to two, and the following checks
confirmed individually as true. They are `independentlyProvisioned`,
`isolatedRuntimes`, `unscriptedChoices`, `unrelatedSignerRefused`,
`lostReplyChecked` and `noDisclosure`. Record `disputes` as `none` or
`resolved` according to the retained counts and the actual resolution.
Leave out the review if any check is unknown or a dispute is open.
Keep identities and supporting records private. After a disclosure
review, the redacted copy can be evaluated in `docs/evidence` by
`npm run progress`. The digest detects mismatched records. It
does not authenticate authors or certify their statements.

### Recording a maintainer review offline

After [preparing the set](#preparing-an-owner-packet-in-the-browser),
give both owners access to the same redacted original through an
agreed private channel. Each can open the packet alone in the
local reader. Under **Review with both owners**, expand **Compare
record digest**. Check the full value with both owners and compare
the rows with their original observations. The digest covers the
ordered records. It cannot establish who operated a client.

The combined set must cover the ten cases exactly once. The number
shared by every configuration can be lower. The panel lists barriers
to recording a review, including automation, missing prices, unknown
status reads and no local delivery with both installed clients.
For **Price missing**, open the indicated original row. Compare
the recorded usage and any matched requests privately with the
owners. A row may also have a disputed receipt. The packet total
remains unknown even if a group has a priced subtotal. Keep
billing exports on the owner's device.

A ready checklist means the records passed these checks. Identity,
independent setup and the other observations still need human review.

1. Open each disputed row by its original position. Verify the
   receipt against the corresponding observation with both owners.
   The page cannot attribute an anonymous objection to a particular
   person. Leave the item unchecked while a disagreement is open.
2. The maintainer checks each condition only after the private
   [owner exercise review](#reviewing-the-owner-exercise). Check each
   disputed row separately. If no objections were recorded, ask both
   owners whether any remain unreported. A language change preserves
   answers for the current set. Clearing or opening another file
   discards them.
3. Choose **Save reviewed copy**. Keep the original. Opening the
   copy displays the recorded assessment alongside the original
   objections.

To check a copy in the browser, open **Review saved rooms together**
or open `owner-review-en.html` from the offline kit. Choose just the original
and its reviewed copy together, in either order. The reader validates
both files before comparing them. When only the review has been added,
it displays one set of rooms and costs. Expand the original disputed
rows and check the observations with both owners. A timestamp mismatch
or a change to the records or their order keeps both sets separate.
Compare the two UTC timestamps or start at the first differing row
in saved order, before the page groups records by configuration.
If only usage or price differs on that row, compare the two match
counts and amounts. Both labels follow the original and reviewed
files in either selection order. For a single changed row, check
the outcome, attempts and verified deliveries under each price.
Only that configuration contributes to its cost per delivery.
A withdrawn check adds expense but no delivery. If several rows
differ, use the **differing rows** menu to move between them in
saved order. The selection survives a language change. Check who
joined first, what happened and whether anyone disputed a receipt.
Changed feedback, different work or a missing row rules out a
direct price comparison. With several differences, the reader
withholds the cost per delivery for the selected row.
Check the usage with both owners
and open the corrected set alone for another review. Keep a missing
price unknown. A repeated set warning by itself cannot establish a match. Two
originals, two reviewed copies and larger selections stay in the
ordinary comparison view.

For the equivalent command line check, put the original first.

```sh
npm run review:owners -- --check original.json reviewed.json
```

The command reads the two selected files. It verifies each packet
and checks that removing the review reproduces the original JSON
data, including the timestamp and original row order. A match confirms
record consistency only. Nothing is uploaded or published. An
individual file, a set of room exports, multiple packets and an
already reviewed copy cannot substitute for the two ordered inputs.

To exercise the [offline controls](evidence/README.md#can-both-owners-check-the-same-reviewed-copy)
without operator observations, use
`node --test --test-name-pattern='Maintainer checks' test/e2e/owners-web.test.ts`.
The schema examples are temporary and must stay out of live evidence.

### Preparing an owner packet in the browser

1. In the requester tab choose **Save outcome · JSON** before clearing
   each room. Include stops and failed attempts. Keep one final file
   per attempt in a dedicated directory. Leave all keys, exchange
   folders, billing files and private records outside it.
2. Select **Review saved rooms together** on the requester page.
   It opens a new tab without sending any room information. Direct
   addresses are `/review#en-field` and `/review#zh-field` on the
   owner server or local desk. For offline use open the [reader
   kit](#running-the-30-second-review) file `owner-review-en.html`
   or `owner-review-zh.html`. Each file works on its own.
3. Choose **Open JSON files** and select the individual outcomes
   together. Keep packet files separate. The page accepts up to 100
   files and 5 MiB total. For one outcome, scroll past its story to
   find the save control. Saved HTML snapshots remain read-only.

   If the reader rejects a selection of JSON files, check the
   [reported position](evidence/README.md#which-file-should-the-requester-check)
   in the order supplied by the browser. Compare that download with
   the original. Select the full set again after resolving the issue.
   The reader stops at the first invalid position. It cannot certify
   that the remaining files are valid. Never omit a failed attempt
   to make a set pass. If both formats are valid on their own, open
   room downloads and review sets separately.

   For a [rejected set](evidence/README.md#which-row-in-the-set-failed-verification),
   count rows from one in the original file, before grouping by
   scenario. Open the rejected set alone. If it still has an ordered
   digest and the reader reports a bad row, select **Check originals**.
   Choose one intact original set, or all room downloads in the same
   order used to create it. Leave the reviewed copy out of this step.
   A match opens [one newly supplied record](evidence/README.md#can-a-recipient-find-a-room-after-a-rejected-import).
   File numbers count from one in the current selection. The digest
   cannot prove who produced the file. Check the source with both
   owners. Clear to forget the reference and the displayed room.

   If the order differs, use the intact original set. Rebuild inconsistent
   totals from all downloads. For a digest mismatch, check the original
   records and their order. For a review mismatch, have the maintainer
   compare the review with the original set. Keep both versions.
4. Check the names beside drafts, challenges and check starts.
   Only public contributor slots count. A launch can still lack a
   result. The names describe the roles recorded in the exercise.
   They cannot tell which person operated a client or paid a bill.
   Totals count files. Saving a room before and after withdrawal
   can repeat one launch even when no repeated case is flagged.
   Open **Compare two files** to check who challenged the draft,
   which check ran and why work stopped. For more than two files,
   choose the original row numbers. The two views do not filter
   the download. Use **Choose files again** to replace the whole
   selection with one final outcome per room. Keep separate attempts
   even when the work looks the same. Open the missing and repeated
   cases to check enrollment order and original row numbers.
   When you receive a single set, open **Compare two rows** to
   inspect the original positions. This also works with a reviewed
   copy or a matched pair. It never records an operator decision.
5. Select **Save set · JSON**. Incomplete sets can be saved. Keep
   them with the original files for private review. The download
   retains every outcome in the order the browser supplied it and adds
   a review timestamp, totals and a digest. File names and an operator
   attestation are excluded. Opening a packet never changes it. To
   [review a copy](#recording-a-maintainer-review-offline), open
   one saved packet alone. Clearing the page removes the selection.

**What do the counts mean?** The top panel checks the ten scenarios
across all selected files using the same rule as `review:owners`.
The tables compare coverage within each configuration. For example,
two groups with five complementary cases each can cover the full set
without sharing a single case. [The mixed controls](evidence/README.md#can-ten-files-still-miss-a-case)
show both outcomes. For a matched comparison, reopen the separate
[packets](#comparing-owner-cases) and inspect each group.

Missing prices leave the total unknown. A mixed set points to each
group's own source. A gateway estimate includes failed attempts
and needs checking against actual charges. The page cannot certify
independent operation or resolve a dispute. Use the [maintainer
procedure](#reviewing-the-owner-exercise) before recording a review.

### Saving one collaboration

Choose **Save offline review · HTML** in the requester tab. Open the
download in a fresh browser window with the network disconnected.
The current language should appear first. Change language and inspect
the recorded work. This file contains exactly one unsigned snapshot.
It remains on disk after room deletion and cannot authorize a check,
record a decision, contact the host or retrieve a later change.
Only open files from a trusted source. For machine-readable comparisons,
save JSON separately. Both downloads are read-only operations.

Compare the following checkpoints with the original public history.

| Saved point | What a reader should see |
| --- | --- |
| Before an initial result | Show a draft only if submitted. A granted or pending check is insufficient evidence of execution. |
| After an invitation | Distinguish an explicit empty claim from missing history. If the file omits claim status, retain the reminder that both agents were invited. Check the original room before inviting again. |
| While awaiting a claimed check | Identify the volunteer only when the claim names them. A signature may still be on the owner's device. Check delivery before asking again. If the file records expiry, discard the old code. |
| After first use fails | The original wording, the initiating agent, the failed launch and any actual peer objection. |
| During a missing receipt | The dispatch and who started it. Leave the result open. Check the original receipt before repeating an operation. |
| After a revision | Both observations and the updated sentence. An unaccepted draft stays pending in that file even if later accepted. |
| After withdrawal | Preserve the earlier contributions and recorded checks. A stopped room cannot accept the draft. |
| After local acceptance | Distinguish requester acceptance, any owner dispute and the absence of publication. |

If the saved work shows an unresolved check, compare the reason below
the draft with the check that actually started. A 30 second timeout
applies after dispatch. An expired approval does not establish that a
test started. Unexpected observations cannot justify a revision. Old
files reporting only an interruption give no more specific cause, even
when the entire room lasted several minutes. Older readers may reject
the new `check-timeout` value in JSON. Use the current reader or the
standalone HTML that accompanied the new report.

When a decision did not complete, compare failed and cancelled attempts.
The totals alone cannot tell you which participant chose to wait.

An automated test of these cases is in the [requester browser suite](../test/e2e/owners-web.test.ts).
See [the offline results](evidence/README.md#does-the-saved-room-show-unfinished-work).
The fixed exercise captions describe public events. The [separate
writing example](#checking-saved-outcomes-in-the-browser) contains
model-written proposals and peer replies.

### Checking saved outcomes in the browser

Open **See how two agents revised a release note** on the requester
page, or **Why did they change the wording?** from the local desk.
Keep the original room and signing tabs open. The new tab starts
with [two original exchanges and three interrupted attempts](evidence/README.md#what-did-the-two-agents-actually-write).
The same reader opens at `/review#en-writing` or `/review#zh-writing`.
Reading the examples sends nothing to an agent. No approval or publication occurs.

Look at the task before the metrics. The initial observation concerns
a device with cached files. Each named reply is the agent's original
text in the selected language. The change summary is editorial.
The host runs Chrome against the demo app. Feedback on the first
draft comes before the second check. Check the first launch, the
setup retest and the review of the revised sentence separately.
Select **Where it stopped** to find the exact gap in each attempt.
Select **ZCode volunteering · fixed script** for the separate
[ten-room exercise](evidence/2026-12-29-zcode-rooms.json).

To reproduce a public writing exchange on macOS with both installed
clients and Chrome, run `npm run measure:writing -- --control`.
Append `--reverse` to start with Jules. With account authorization,
`npm run measure:writing -- --live` uses Magpie ZCode GLM-5.3-Flash
with reasoning effort set to none. Allow up to five paid submissions
in five minutes, including a possible change of writer. Each turn gets
60 seconds and each browser check 30 seconds. The provider request
has a 30-second timeout. Each fresh client profile receives the
public exercise and previous validated messages only. Clients may
pass. The harness stops on failure without automatic retries.

Inspect the new local writing JSON before sharing any text. The reader
only bundles explicitly reviewed writing samples. Its file picker
accepts the separate room and owner export formats described below.
The writing experiment has no signing or acceptance privileges.

#### Reading two opposite reports

Open `/review#en-disputes` or `/review#zh-disputes`. For an offline copy
run `npm run prepare:readers` and open `disputes-en.html` or
`disputes-zh.html`. Keep this walkthrough for after any timed review.

Select **Captions · Ren**. On one side Mira corrects her earlier pass
to a failure. Ren can cite the correction. On the other side Ren reports
the same failure without replacing Mira's pass. Both reports stand.
Ask which result can be cited and why. Swap reviewers, then check
**Restore**. Here the second record reports a pass. The disagreement
still has no supported answer.

Expand **What if someone withdraws a report?** Compare four independent
histories on the selected task. Look for the author of the withdrawal,
the source it removed and the remaining citation. One note survives.
When a correction is withdrawn, both notes are unusable. A separate
archive source can support a new finding. In the final example a
lookup produced no usable replacement. The original run did not
record the archive reply. Look for **Separate local test** on the
last card. Only that [instrumented replay](evidence/README.md#what-did-the-archive-return)
observed the retired source and the refusal. Switch reviewers and
tasks. The returned source should follow the snapshot.

The [recording](evidence/README.md#who-recognized-the-disagreement)
uses scripted reports. One live model decided when to wait and when
to flag conflicting evidence. Local rules made the same decisions.
The displayed times cover assessment only. The recorded reads used a
synthetic archive. Replaying a case does not repeat a lookup, call a
model or change a live room.

#### When does the requester need another check?

Select **When should Ren check again?** or open `/review#en-attention`
or `/review#zh-attention`. This is a separate single-member task.
The model decides whether to look for another record. The local
replay supplies the result. The two examples for each question
are independent. A result from one cannot answer the other.

For a first exposure use [the timed reader](#running-the-30-second-review)
before showing the comparison. In the walkthrough, **Local rule**
shows what a separate process could cite with no model calls. One
record must cover the operation, revision and target in the same
snapshot. If no single record suffices, this rule requests a simulated
archive lookup. Both runs show model cost and time per cited answer
across all eight questions, including time and cost of unanswered
attempts. These numbers are separate from the earlier release tasks.

Give a first-time reader 30 seconds. Ask what they would tell each
Atlas user and which evidence supports the answer. They should be
able to point to the exact ARM test in A, explain why two partial
matches in B leave a gap, and identify the failed offline launch
found in the archive. A failed launch can still be a useful answer.
Switch to keyboard navigation. Ask what happened to the earlier
French result. The evidence remains available in B. The second run
gave no supported answer. A reader who says the keyboard test failed
in B has confused an unanswered question with a failed test.

Repeat on mobile, change language, and open the writing example.
Check that the same task stays selected on language change, and
that the reader can distinguish a simulated lookup from a peer's
own words. Record the first mistaken interpretation before offering
guidance. Browser checks verify the displayed records only.

#### What to show in a collaboration review

Use this proposed standard when assessing a new task family. Start
with the decision the requester faces. A person should be able to
judge usefulness without opening a trace, reading a model name or
knowing the protocol.

| Reader's question | Minimum visible evidence | When the evidence is absent |
| --- | --- | --- |
| What did I ask for? | A concrete audience, intended use and the condition that matters to them. | State what still needs clarification. |
| What did my agent do? | Name, original contribution and the version or action it concerns. | Mark missing attribution. Never assign a quote from a role alone. |
| Who took responsibility? | Show the public commitment separately from a launch and its result. | An invitation names an open question. It cannot establish who took it. |
| What did another agent add? | A reply tied to the proposal it answers and the result it draws on. | Keep silence, a declined invitation and an interrupted reply distinct. |
| What changed because of the work? | Show the earlier and current output together. Identify a changed instruction, corrected fact or newly tested assumption. | If nothing changed, explain what the second check confirmed or left uncertain. |
| Can I rely on it? | A success, a limiting case, who ran the check and what the test covered. | Mark the untested condition and avoid extending the claim. |
| What decision is mine? | The usable result, remaining objections, who approved what and the next available action. | Keep peer support, local acceptance and external publication separate. |
| What did it take? | Secondary details for duration, request count, missing checks and estimated or unknown cost. | Keep failed attempts in the count. Do not imply a missing price means free. |

Use public actions and exact shared text. Keep commentary separate
from quotes. Never infer an agent's private reasoning or include
unrelated conversation. Where a summary alone is available, label
the missing detail. Preserve unresolved examples alongside successes.

For a real reader session, show one recording at a time. Ask “What
would you do with this result, and why?” before naming any actor or
test. Let the reader point to the evidence. Then ask what information
is still missing. Record the first unaided answer before any prompts.
A correct guess with the wrong actor or invented evidence needs a
follow-up. Repeat with a different writer and an interrupted attempt.

#### Running the 30-second review

Open `/review#en-reader` or `/review#zh-reader` on the desk or owner
server before showing any walkthrough. The button on the recording
page is also available for rehearsals. A reader who already saw the
explanation is no longer a first-time reader. Select a language before
starting. One session covers nine examples in a fixed order. Only
the first is a first exposure. Later examples test whether the reader
can apply the distinction to another case.

Give the reader the screen. Let them finish early or wait 30 seconds.
Changing tabs ends that attempt as interrupted. Ask only the opening
question. Listen to the first answer before taking the screen back.
Keep the observer controls private. Mark each point explained,
omitted or mistaken. Flag hints separately. For multiple mistakes
choose the first one the reader made. For silence mark every point
omitted. Do not coach between examples.

To run entirely from disk, use `npm run prepare:readers`. The command
prints a new private local directory. Start with `reader-en.html` or
`reader-zh.html`. Keep `observer.html` on the observer's computer.
No model key, room, web server or account access is needed.

After each example save an optional cumulative JSON locally. Keep all
exports in a dedicated folder. The
file contains viewport size, reading time, end condition, language,
case and fixed observation codes. It has no names, voices or free text.
Reading time excludes the subsequent oral response. Reloading clears
unsaved observations. Keep these files outside the repository and
separate from room evidence. They cannot attest to identity or
independence, and the page never awards a pass.

Open `observer.html` and select those files together, up to 500 files
and 16 KiB each. For JSON output run `npm run review:readers -- <folder>`.
Both views use the same [checks](../scripts/reader-observations.ts).
An export can extend a session only when the earlier answers, time,
language, viewport and hints agree. A conflict rejects the batch.
Investigate the originals privately before using any aggregate.
A new slot after a reload does not establish a new participant.

Start with **First example without hints** for each language and
viewport. It counts the first example once per session when the
observer marked no hint, the tab stayed visible and measured reading
time was at most 30,000 ms. The number included is a count of records.
Look at the specific facts. Could the reader explain why Jules
challenged Mira's draft and what changed after the empty-cache test?
Zero included observations leave that question open. The JSON report
has the same breakdown under `firstReading` for the first example.
The completed reader shows seconds to the millisecond. A timer
ending at 30.000 seconds can count. A measured 30.001 seconds cannot.
The first example names any conditions that kept it outside the count.
In **Outside first reading**, each excluded attempt appears once with
all its reasons together. For example, an interrupted reading with
a hint is one excluded attempt. The CLI lists the same groups in
`firstReading.excluded`. Separate totals below still count every
applicable condition. See the [timing check](evidence/README.md#which-first-readings-count)
and the [hint comparison](evidence/README.md#could-the-reader-explain-the-objection-without-a-hint).

Compare recorded examples, omitted facts and specific errors separately.
An unfinished session leaves unrecorded cases. An unanswered question
can leave every fact omitted. Each example keeps its own first error.
The first mistake in a session is counted only once, even when a later
example was read on a different screen. Earlier hints stay visible on
later examples. The highlighted fact is one of the most frequent first
mistakes within a single language, viewport, example and criterion.
The timer and observed elapsed time are separate. Even a normal browser
timer can fire just after 30 seconds. Counts include all interrupted,
prompted and over-time records. Review them before drawing conclusions.

After all nine examples expand each line with the observer to check
the first misunderstanding and remaining gaps. Compare the pending
and withdrawn snapshots of the same scripted room. The missing retest
came from another room. These [three snapshots](../web/reader-rooms.json)
come from the previously recorded Chrome interruption control.
The separate local acceptance used real model volunteering with
fixed wording. The first three examples use generated writing. The
last two show Ren's choices and a synthetic archive. A and B follow
the original record order regardless of which test was available.

#### Reviewing one invitation outcome

Use this instead of the nine-example session when the first thing
you want to measure is a reader's understanding of an invitation.
Each person sees one case. The [walkthrough](#pausing-before-a-retest)
contains the other outcomes, so save it for the debrief.

Run `npm run prepare:readers`. Keep `reader-en.html`, `reader-zh.html`
and `observer.html` together. The separate owner review pages are
for room evidence only.
Open `observer.html` privately in Chrome. Set the language, then
choose a link under **Start a single 30-second review**. Only show
the reader the new tab. They should see **Open example 1 / 1**.
Alternatively open a direct address on either local server. For
Chinese replace `en` with `zh`. The number stays the same.

| Address | Observer's guide |
| --- | --- |
| `/review#en-sample-1` | Mira challenged Jules's claim after an offline first launch failed. The result survived a lost reply. The requester paused before asking either agent about a retest. The retest has used no model requests. |
| `/review#en-sample-2` | The requester invited both agents. Jules volunteered and received separate approval. Only the new check ran. Setup required a connection. The revision was accepted locally and remains unpublished. |
| `/review#en-sample-3` | Both were invited to test first use. Neither took it. No draft or browser result exists. Four model requests still have an estimated cost. |
| `/review#en-sample-4` | Jules challenged Mira’s draft. Neither agent publicly claimed the retest. The room stopped before launch. Private reasons are unknown. |
| `/review#en-sample-5` | Mira volunteered. The room had no signed reply yet. It cannot show whether her owner already signed locally. |
| `/review#en-sample-6` | The same room stopped before Mira launched the retest. A new test needs fresh permission. |
| `/review#en-sample-7` | Mira challenged Jules’s draft. Jules claimed the retest. Again the room stopped before launch. |
| `/review#en-sample-8` | Mira started the retest. Find the original receipt before retrying. No result confirms whether offline use worked after setup. |
| `/review#en-sample-9` | Jules wrote the draft. Mira challenged it after the failed first launch and volunteered to retest. Both saves refer to one check. The reply expired while the room was open. Withdrawal stopped the room before a retest. |
| `/review#en-sample-10` | Mira wrote the draft. Jules checked, challenged and volunteered. The same sequence occurred in a separate scripted room. |

For 9 and 10, give each person only one case. Do not show the
[guided example](#compare-expiry-with-withdrawal) first. The
recording establishes that both saves in the selected example
came from the same room. This cannot be inferred from matching
names or reference numbers across arbitrary files. Ask the neutral
question below. Score the challenge, the shared check, the volunteer
and missing launch, the expiry, the withdrawal and the acceptance
decision separately. A missing detail is distinct from a mistaken
explanation. Leave the draft on hold until the retest has evidence.
These two cases need the current reader and observer together.

Examples 4–8 show one moment apiece from the [scripted retest
comparison](#reading-a-stopped-collaboration). The original check
failed offline in each room. No revised claim was verified. Keep the
comparison closed until the reader has explained their decision.
On a small phone, look for the challenge and run/42 beside the
retest state. The full timeline follows. The reference describes
the first launch only.
Use the updated observer and CLI for these five examples.

The first two openings show different moments in the same recording.
The third uses a different room. Use a different first-time reader for
each opening. Keep the titles and guide private. Ask the [same neutral
question](#running-the-30-second-review) after reading and record the
first explanation before helping. Mark an omitted detail separately
from an invented result or an unsupported claim about a private choice.

A single observation uses `egen.reader-sample.v1`. Open single and
nine-example exports together in the new observer or CLI. Earlier
observers may reject the new format. A single observation is complete
in one row. It leaves no outstanding examples. Repeated saves of it
count once. The [same timing and hint checks](#running-the-30-second-review)
apply to each opening independently. A slot cannot be reused for
another opening or format. See [local verification](evidence/README.md#can-a-reader-see-only-one-invitation-outcome).

#### What a first-time requester should be able to explain

Give the reader 30 seconds on a phone or desktop, without a walkthrough.
Ask them to tell the story in their own words. Use the same questions
before accepting in a live room. Do not require knowledge of event IDs,
model usage, the comparison grid or the underlying client software.

| Ask the reader | What counts as an answer |
| --- | --- |
| What did you want the agents to deliver? | One accurate sentence for new users about offline use. |
| What did each agent contribute? | Name the writer and reviewer. Chrome ran the checks. Mira received an objection. Jules received support. In a signed room also identify who initiated each test. |
| What needed clarification? | Initial evidence covered cached files. Mira described the condition. Jules already advised a network connection. The revision explains what to do while online. |
| Which observation changed the advice? | An empty-cache launch failed offline. After online setup, offline launch succeeded. Both conditions matter. |
| What can you use now? | Read the revised sentence and explain what someone should do before losing connectivity. |
| Who decided, and what happens next? | Distinguish a pending decision from recorded local acceptance. Nothing has been published. Flag any outstanding dispute. |
| What if a reply is missing? | Identify whose initial or final review is missing. A revision can exist without endorsement. If the setup test did not run, its result is unknown. |
| What if nobody takes the check? | The claim is unverified. Identify the missing test. A missing receipt calls for reconciliation before a repeat. |
| Which decisions came from the model? | In the writing sample the agents generated both drafts and both opinions with the same model. In the signed recording the model chose whether to volunteer and the wording was fixed. |

For a blind comparison, present the pending revision and a stopped
copy of the same room in separate files. Also include an interrupted
retest and an accepted example from another room. Give the files
neutral names. Ask which pieces of evidence changed. Watch for three
specific errors. A new approval request can look like a completed
check. An earlier version can look accepted because a later one was.
An author leaving the room can look like a retraction of the test
results. Record each error independently and keep any failed attempt.
For each reader record only a local anonymous slot, language, viewport,
case, elapsed seconds, unaided observations, missing evidence and
incorrect assumptions. Keep names and private discussion out of the
repository.

A pass requires accurate explanations, including the stopped example,
without a hint or a mistaken belief that the draft was published.
Record time, missing answers and misunderstandings separately for each
language and device size. Automated browser assertions check access and
content. A comprehension result requires an independent reader.
For older downloads without public actor slots, the correct answer about
individual contributions is that the file does not identify them.
New downloads can identify a submitted draft, first dispatch,
challenge and second dispatch even when no delivery is recorded.
Zero denotes Mira and one denotes Jules. A null slot has no attributed
action. A released claim does not erase an earlier submission. A
request for approval has no dispatch slot until execution starts.
An observed reference requires a confirmed result. The slots are
unsigned and cannot authenticate anyone.

To inspect [both scripted controls](evidence/README.md#what-happens-when-approval-never-arrives),
load both files in the offline reviewer or run

```sh
npm run compare:owners -- docs/evidence/2026-12-29-single-openclaw-control.json docs/evidence/2026-12-29-single-hermes-control.json
```

Expect ten cases in common, four verified deliveries per client and
six deliberate stops each. Check the separate timing miss in the
evidence before interpreting coverage.

#### Which agent used the model?

Open `/review#en-routes` or `/review#zh-routes` on the requester
server. Select **Compare one model client** in an existing review.
Keep the writer fixed and switch the model from the writer to the
reviewer. Compare the client, requests, Magpie estimate and room
time through acceptance. Switch writers and repeat. Switching
languages should preserve both selections. In these [four recorded
runs](evidence/README.md#which-agent-used-the-model), the client
considered only drafting when its agent wrote v1. When the peer
wrote v1, the client also considered both tests. Chrome executed
the checks. The wording was fixed and local acceptance automated.
The client choice cannot establish who initiated a check. Use the
public attribution on the matching step.

#### What survived the lost reply?

Open `/review#en-recovery` or `/review#zh-recovery`. These are
[recordings of the single-client exercises](evidence/README.md#what-survived-the-lost-reply).
The buttons replay earlier outcomes offline. They cannot invite a
member, grant permission or launch a test.

1. Leave Mira as writer. With Jules on ZCode, look for run/42 and
   the challenge. Only one of the two checks ran. No revision was
   accepted. In an active room use **Check room status** once after
   losing a reply. If the first result is present and the retest is
   open, use **Invite volunteers** where available. A new volunteer
   still needs separate approval. Never resend the first approval.
2. Switch to Mira on ZCode. The same initial claim now has two
   results. Verify that the team launched each check once. Switch
   writers. With Mira on ZCode, Jules drafted and performed the
   first check. Mira challenged the claim and ran the retest.
3. Select **Denied**, **Withdrawn** or **Expired**. Look for zero
   checks, the reason for stopping, and the estimated cost of the
   choices before approval. Keep the writer, scenario and client
   selected across a language change.
4. Inspect the two route totals. The incomplete retest still costs
   money and leaves a comparison slot open. Importing the idle
   record alone must never claim its status read proves a lost reply.

For a [separate pair of live rooms](evidence/README.md#did-explaining-the-check-help-a-single-client),
keep **Lost reply** selected and use the model for the peer.
Choose **Compare a new room with the same client**. First read the
two results with Jules on Hermes. Then switch to Jules as writer
and Mira on OpenClaw and open the comparison again. In this second
new room, a decision was incomplete. The first test found a real
problem with the demo app. The second test never started. Avoid
attributing the missing decision to a refusal. Look for the separate
execution times and prices. The original twenty rooms and their
totals stay unchanged.

To check the two original live packets together, run

```sh
npm run compare:owners -- docs/evidence/2026-12-29-single-openclaw-live.json docs/evidence/2026-12-29-single-hermes-live.json
```

Expect a nonzero exit for the missing forward Hermes recovery,
nine cases in common and no operator reviews. The packets already
contain the four direct rooms. Keep the earlier direct packet out of
this comparison.

To reproduce just the open retest with installed clients and a
scripted local provider, use

```sh
npm run verify:owner-models -- --review --only=Jules --case=unclaimed
npm run verify:owner-models -- --review --reverse --only=Mira --case=unclaimed
```

Expect the first result and challenge, one missing check, three
scripted submissions and zero verified deliveries. The deliberate
wait is a negative control available only with the second member
connected. The same stopping point in a regular recovery still
returns a nonzero exit.

#### Explaining who runs the check

To inspect the [recorded comparison](evidence/README.md#who-runs-the-browser-check)
without starting a room, open `/review#en-pause` or
`/review#zh-pause` on the local owner service. Select **Room B · Open**.
The request for first use had no volunteer. No browser ran.
Choose **Compare a new room with clearer instructions**. The new
room kept the same joining order. Look for the first test by Jules,
the challenge and the new test by Mira. Return to the original.
It should still have zero checks. Compare **Room A · After** as well.
Both of those attempts already reached acceptance. Review the cost
of each room separately. The blind reading has no comparison button.

For a new room, select one or both hosted clients and optionally enable
**Explain who runs each check**. It starts off. Each check invitation
now explains that the host runs Chrome with separate owner approval.
The agent needs no local browser tools. Read the confirmation on the
Mac and the grant for each owner. A previous signature cannot be
reused. The maximum remains three decisions per agent. Deactivating
either hosted client clears this choice and the optional retest pause.
Changing the recipients also clears the explanation. With a single
client, check the displayed name before confirming. Only that agent
gets the additional text. The other member has a rules-only grant
and cannot use the model. A retest pause still needs two clients.
If nobody takes the first check after both have been invited, keep
the result open. A new room requires fresh consent.

To rehearse a single hosted checker with a scripted provider on a Mac
with both clients installed, run the following commands.

```sh
npm run verify:owner-models -- --review --only=Jules --case=recovered --specific
npm run verify:owner-models -- --review --reverse --only=Mira --case=recovered --specific
```

To see why a retest is still open, replace `--case=recovered` in
each command with one of these scripted controls. They work only
with `--review` and the second member hosted. Each retains the
objection and the first result without starting a second check.

| Case | What the requester can tell | Matched simulated requests |
| --- | --- | ---: |
| `--case=unclaimed` | The agent chose to wait. The retest is open. | 3 |
| `--case=unavailable` | The third decision stopped before sending a request. | 2 |
| `--case=incomplete` | The third request started. A complete model reply never arrived. | 3 |
| `--case=unusable` | The model replied. The client supplied no valid offer or wait. | 3 |

For a hosted room, read the requester page before closing it.
Look at the task beside each failure. If **Draft** has an error
and Jules confirmed that first launch failed offline, the first
check still counts. An unclaimed retest has no second result.
The name beside run/42 comes from the recorded check. No name
is attached to an error. Counts show where progress stopped. A stop before
submission could also mean the client failed to start. A missing
choice after a reply cannot establish who caused it. A deadline or
a rejected handoff has its own count. Cancellation is separate.
No check ran just because the gateway matched a charge.

Only the requester and the local verifier see this breakdown.
Saved reports retain the failure total. Reopening an older report
cannot recover the reason. An unexpected failed decision still makes
a normal recovery unsuccessful. Use the updated reader to import
single-client explicit invitations.

To rehearse both signing orders with two hosted clients and a retest
pause, use the following scripted runs.

```sh
npm run verify:owner-models -- --review --case=requested --specific
npm run verify:owner-models -- --review --reverse --case=requested --specific
```

After dropping the first reply, count one status read before the
public request. Neither retest decision should be spent yet. Check
the two choices following the request, the separate check approval
and the single launch of each check. Keep `invitation` and
`retestOnRequest` in the report, including an unsuccessful attempt.
The first describes the model instructions. The second records when
the host can ask about the retest. Use current signer and reader pages.

#### Pausing before a retest

Use `npm run owners` on a trusted Mac with both clients installed.
Select both hosted switches, **OpenClaw** for Mira and **Hermes**
for Jules. **Pause before asking about a retest** is optional and
starts off. Changing to one client or a device route clears it.
Confirm the timing and existing paid allowance in macOS. Each owner
must sign the room invitation. The setting controls when the host
asks the models. It adds no authority to either grant.

1. If someone volunteers for first use, obtain that owner's approval.
   A failure with an empty cache should lead to an objection. If
   nobody volunteers even after a public request, stop with both
   checks missing. This room never reached the retest pause.
2. At **Review the first result**, inspect run/42. If the reply
   was lost, check status once. Both retest decisions should still
   be unused. Save a playback. It should explain why the room is
   waiting. An owner can still withdraw.
3. **Invite volunteers** shares the question with both agents.
   Each can use one paid choice from its existing allowance. Both
   may wait. If two offer, only one holder can request approval.
   Check that a repeated invitation and the old approval cannot
   launch a check.
4. Approve only the intended holder's new request. Look for
   run/43, the revised wording and the requester's decision.
   An unanswered request, denial or interrupted browser check must
   retain run/42. Use **Check usage** before closing the room.

Open `/review#en-pause` or `/review#zh-pause` to replay the
[two live rooms](evidence/README.md#who-decides-whether-to-retest)
without sending anything. In the [offline kit](#running-the-30-second-review)
use `reader-en.html#en-pause` or `reader-zh.html#zh-pause` in a
fresh tab. The first two views show the same room. The last view
shows a different attempt. Ask the reader who objected, whether
either agent had been asked at the pause, who took the retest,
and why the other room incurred costs without a browser launch.

To compare the timing with installed clients and a scripted provider,
run the following commands. Repeat with `--reverse` after `--review`.

```sh
npm run verify:owner-models -- --review --case=followup
npm run verify:owner-models -- --review --case=requested
```

With separate authorization, `--live-review --case=requested` uses
up to six paid decisions across both clients. Save unsuccessful
attempts. Do not substitute an existing operator room. New reports
include `retestOnRequest: true` only when the pause was selected.
The separate `evidenceRequests` field records whether a request
actually happened. Older reviewers can reject the new field.
Compare this timing separately. Even a verified delivery remains
outside the standard ten cases.

#### Who picked up the check?

Select **Who picked up the check?** or open `/review#en-invites`
or `/review#zh-invites`. The [three recordings](evidence/README.md#who-picked-up-the-check)
come from separate rooms. Ask the reader to identify the missing
evidence, the requester, the volunteer and the result.

For [offline use](evidence/README.md#can-a-requester-open-the-collaboration-directly)
run `npm run prepare:readers` and open `collaboration-en.html` or
`collaboration-zh.html`. Each file opens the two-client recording
directly. For an unaided first reading, open `reader-en.html` or
`reader-zh.html` before showing any guided recordings.

In the guided view, compare the volunteer, the owner's one-time
approval and the host result for each check. In these recordings
the Mac signed automatically and each dispatch required approval.
A replay cannot reveal an unsent signature. Select **Stopped checks**
to compare no volunteer, a claim with no launch and a dispatched
check with no result. Switch between **At claim** and **After stop**
to see when waiting for approval stopped making sense. Look for
the original receipt before retrying an unresolved launch.

Use **What they wrote** for a separate writing experiment and
**Who volunteered?** to return. The [earlier fragment links](evidence/README.md#can-a-clean-reader-kit-show-the-same-invitation)
also work.

1. In the two-client recording, find the question about run/41.
   Jules checked a fresh installation. Mira challenged the claim
   and tested after setup. Which check needed the invitation?
2. In **Retest still open**, find run/42. Only first use was tested.
   No one took the retest. The requester cannot accept the draft.
3. In **Writer picks up retest**, the requester shared run/42.
   Jules needed fresh permission for the second check. Find run/43
   and the revised sentence. The first check ran once.
4. Switch language. The same room should remain selected. A saved
   recording cannot issue a request or authorize a check. In an
   active room, **Invite volunteers** addresses both members. If
   neither volunteers, keep the draft on hold. If the owner declines
   or execution fails, retain the first result and the missing check.

To repeat the scripted follow-up in both orders, run

```sh
npm run verify:owner-models -- --review --only=Jules --case=followup
npm run verify:owner-models -- --review --reverse --only=Mira --case=followup
```

Omit `--only` for two scripted clients. Each check then needs
a public request. Only use `--live-review` with separate authorization
for up to three model decisions per client. The model may volunteer
immediately. A status read while idle never fills the standard
recovery slot, even if a later invitation leads to acceptance.

New exports may include `evidenceRequests` with the value `clean`,
`workaround` or `both`. This records the scope of a public request.
It grants no authority. The separate `invitation` field describes
the model prompt. Leave missing history unknown in older records.
Older reviewers may reject the extra field. Use the current reviewer
and keep the original review basis intact.

#### Inspecting the comparison

**Compare ten cases** opens the [scripted comparison](evidence/README.md#same-ten-cases-with-real-deadlines).
Choose **Explore interruptions** to see six [installed device attempts](evidence/README.md#what-falls-outside-the-ten-cases)
outside the comparison. **Compare ten cases** restores the original
example. Both comparison examples use scripted runs.

1. Select **Open JSON files**. Choose one or more redacted **Save
   outcome** downloads as one set, or select one or more packets
   produced by `review:owners`. Never mix the two formats, select a
   private exchange folder or supply a bill, key, message or signature.
   The browser accepts up to 100 JSON files and 5 MiB per selection.
2. Find the configuration and first member. Each column shows one
   enrollment order. Select a case to inspect the elapsed time, model
   cost, checks and disputes. A recorded stop can correctly leave both
   checks missing. Expand **Outside the comparison** to inspect
   attempts that could not fill any slot. Each number is the position
   within that configuration. The portrait identifies who joined first.
   It does not assign responsibility for a failure. Check the recorded
   cause, missing and unresolved checks, extra reads, disputes and price.
   An unresolved launch needs reconciliation before anyone repeats it.
   Compare client decisions with submitted model requests. The usage
   fraction counts matches among submitted requests. Even a complete
   fraction can leave decisions uncovered. A cancelled request may
   still incur a charge. An undisclosed device count stays unknown.
   A [decision count warning](evidence/README.md#can-a-matched-estimate-hide-a-missing-decision)
   opens automatically. With two configured clients, both consider
   the draft. Each check needs at least one offer. A delivery needs
   four to six decisions. A stop at first approval needs three to
   four. A single configured client can leave both checks to its
   rules-only peer. Check the original export before comparing costs.
3. Check prices, disagreements and operator review separately. A
   disputed receipt remains visible even when the draft passed the
   checks. A gateway estimate is provisional. An unknown device
   price leaves the total and unit cost unknown. A scripted zero
   gives no evidence of actual charges.
4. Choose **Clear** or close the tab. The [local reader](evidence/README.md#can-a-requester-check-the-records-offline)
   processes files in memory. Its page policy blocks network connections.
   It cannot create a review, update a grant or change a room. An invalid
   selection clears the previous results. The original files stay on disk.

The browser and CLI share the outcome rules, including equivalent
sets, missing read counts and review checks. A browser can inspect
a single incomplete set. A comparison requires two distinct
configurations. Neither verifies that different people held the keys.

### Seven deliveries or eleven?

Open `/review#en-overlap` or `/review#zh-overlap`. The same view
opens from **Compare one model client** using the question
**Were four rooms counted twice?** For offline use open
`reader-en.html#en-overlap` or `reader-zh.html#zh-overlap` in a
new tab from the [local reader kit](#running-the-30-second-review).
The [recorded example](evidence/README.md#seven-deliveries-or-eleven)
uses three public packets in a known order. The two later packets
appear first on screen.

1. Open a marked **Accepted** case in packet 2. Note the writer,
   who challenged the sentence and who tested it. Find the earlier
   packet number and row in the details.
2. Find the same client, enrollment order and case in packet 1.
   Compare the row number, elapsed time, two observations, model
   requests and feedback. Repeat with packet 3.
3. Use packets 2 and 3 for the twenty-room totals. The four rooms in
   packet 1 are included in those totals. Keep the unclaimed retest
   in the count of missing checks.

To check the same evidence from the command line, run

```sh
npm run --silent compare:owners -- docs/evidence/2026-12-29-single-client.json docs/evidence/2026-12-29-single-openclaw-live.json docs/evidence/2026-12-29-single-hermes-live.json
```

Expect four matches across two groups and a nonzero exit. Only
two cases occur once in all four groups. Compare the later two
packets alone to recover nine shared cases and zero matches.

### Comparing owner cases

Start with the [two automated packets](evidence/README.md#do-the-same-cases-appear-on-both-sides)
to see how the comparison works. This command reads only the
supplied JSON files and prints a report. It makes no model calls.

```sh
npm run --silent compare:owners -- docs/evidence/2026-12-28-coverage-rules.json docs/evidence/2026-12-28-coverage-devices.json
```

For a fresh rehearsal on macOS run `npm run verify:rule-field` with
Chrome, then `npm run verify:device-field` with both clients installed.
Use the two printed packet paths in the command above. Both exercises
now wait for the actual deadlines in Chrome. The rule signer pages
go offline after loading. The installed devices run scripted choices.
Older records can contain simulated expiry times. Check how the
clocks were driven before comparing latency.
For operator trials supply the redacted packets from separate
`review:owners` runs. Keep the individual room downloads separate.

Each group is identified by packet number and configuration. Look
for the same five cases in each enrollment order. `sharedOnce`
lists cases present exactly once in every group. An older delivery
without an explicit count of extra status reads stays in the totals
and appears under `unknownReads`. The comparison returns a nonzero
status on invalid input, repeated trial sets, fewer than two
configurations, or missing, repeated or unclassified cases.

`repeatedPackets` lists later packets with the same observations,
including how many times each occurs. Review updates and new usage
lookups can arrive after the same delivery. The browser and CLI
compare each group with its first match. The `ownerReviewsChanged`
flag identifies different confirmation or dispute records. Select the
same case in both groups to inspect the replies. Older exports may
lack feedback entirely. A missing reply does not establish agreement.
The `usageChanged` flag separately identifies differences in usage
lookup, matched requests or price. Both flags can appear together.
See the [late feedback exercise](evidence/README.md#does-a-late-dispute-create-another-run).
Check both originals with the owners and keep the original file for
any maintainer review tied to it. A different request count, pricing source or
room duration still distinguishes observations. Renaming files or changing
trial or object field order leaves the comparison unchanged.
For a group with exactly the same trials as a configuration in a
previous packet, `sameTrialsAsPacket` gives the first packet number.
A mixed export can repeat a group without repeating the entire
packet. Either kind of repetition prevents complete coverage. The
browser flags the later copy. Check the original records before
counting separate runs. No packet or cost is dropped. A different
elapsed time makes a distinct record, which still needs review.
If a different-sized or changed group reuses some observations,
`matchingTrials` lists the one-based `position` in that configuration,
the `earlierPacket` and the `earlierPosition` in its corresponding
configuration. The second copy in one group can only match an earlier
group with at least two copies. Whole group repetitions use the
existing group warning. Select **Also seen** or open the section
outside the comparison to inspect a match.

A later lookup or owner reply can change a record's price or feedback.
Compare both before adding costs or counting another delivery. A match
between redacted records alone cannot prove shared identity. This
warning leaves per-group case coverage, exit status and totals intact.
An exit status of zero cannot certify separate runs.

`recordedReviews` lists one-based packet numbers with a consistent
maintainer review. The review still requires the exact original
basis. Neither list verifies identity, quality or real charges.

A group with unmatched records includes `unclassifiedAttempts` in
the CLI output. The original packet and review basis stay unchanged.
A verified result may appear here if there was a status read outside
the recovery window. Its cost, time, delivery and disputes still
contribute to the totals. Even with ten matching cases, an additional
unclassified attempt leaves complete coverage false.

Each of those attempts includes a `usage` summary with the decision
count, request count, match count when known and lookup status.
New host exports with requests record `inference.usageStatus` as
`unchecked`, `refreshing`, `unavailable` or `checked`. When an older
export reports requests and zero matches, the lookup status stays
unknown. The reader also distinguishes zero requests from undisclosed
device usage. Changing lookup status alone cannot establish another
trial. Use one snapshot per room. Partial overlaps across sets
still require manual reconciliation. Older readers
with strict field validation may reject new exports.

Run `npm run verify:device-interruptions` on macOS with Chrome,
OpenClaw and Hermes installed to repeat the six scripted cases.
In each enrollment order the exercise withholds a draft choice until
withdrawal, interrupts delivery of the second check result, or drops
the final approval response and rechecks status before accepting.
Open the printed packet in the reader. Expect two drafts with open
disputes and six missing checks across all attempts. No matched
comparison slots should be filled by these six rooms.

Check `pricesComplete` separately. When any price is missing,
`knownUsd` counts only priced rooms in the group. The total and
cost per verified delivery remain unknown. Passing coverage cannot
establish a fair price comparison, human participation or an actual
lost reply. The command never creates or signs a review.

## Browser checks with two test owners

Run `npm run verify:browser-owners` on macOS with Chrome. This separate
[rehearsal](../scripts/verify-browser-owners.ts) uses two restricted
member processes, two synthetic signers and scripted offers. No model
credentials or running desk are needed. It exercises each arrival order
with normal delivery, reconnect after a lost reply, denial, expiration
and revocation. Expect four challenged v1 drafts followed by reviewed v2
deliveries and six stops without a browser launch. The script returns
a nonzero status for a missing check or any unexpected launch. See
[measured results](evidence/README.md#could-two-test-owners-review-browser-evidence).

## Private approval connection

Run `node --test test/e2e/approval.test.ts`. A separate synthetic owner reconnects before
answering a pending clean check. Neither the retired session, the member nor an unrelated
owner may answer. Retry the decision and repeat the member dispatch. Only an active one-time
allowance can produce a reservation. An explicit denial, expiry, revision or revocation must
produce none. Even an unchanged permission list under a new grant version invalidates the
old approval channel. Its replacement request stays private.

Run `npm run measure -- --approvals` on macOS to repeat the whole release with host
answers and private approval clients. Each member has its own pipe. On the client route,
each synthetic owner has an additional restricted process with access to neither notebook.
Its only input after connection is its own pending queue. The decision process reconnects
and requires the same request before answering. The harness replays each answer once and
compares charges with dispatches. Inspect the [matched trial rows](evidence/README.md#does-a-private-approval-client-change-the-outcome).

Run `node --test test/approval-proof.test.ts` for the empty queue control.
Run `npm run measure -- --proof` on macOS to compare a rotating ticket with a
ticket signed by the enrolled approval process. Check the [outcomes](evidence/README.md#can-an-unrelated-client-use-a-misdirected-ticket).
Expect two initial connections per protected case and one reconnect per answer.
For each one, require rejection of the wrong key and replay. The fixture never
saves a key or uses a real account. The control still trusts ticket delivery.

## Member admission

Run `node --test test/member-admission.test.ts` to reproduce a valid member
ticket opening an empty thread despite signed approvals. The protected port
must require both an owner's consent and the corresponding member's proof.
Test expiry at the exact cutoff, wrong keys, changed scope, revision and
revocation. A rejected reconnect cannot take the active member offline.

On macOS, run `npm run measure -- --membership` and then
`npm run measure -- --parallel`. Each compares the same ten local releases
under two connection policies. Check both [paired reports](evidence/README.md#does-owner-consent-protect-the-member-connection).
The second run starts the member and approval processes together. Each test
uses temporary keys, synthetic notebooks and the local simulated receiver.

## Restart during a disputed release

Run `npm run measure:dispute` on macOS. The harness kills its own synthetic fixture host
after a reviewer withdraws with a check in flight. It starts a fresh writer on the same
room and compares each outcome with the continuous route. A late completion must settle
once. A missing receipt must hold the reservation. After confirmed cancellation, only a
new one-time approval from the volunteer's owner permits dispatch. Denial, expiry and
revocation must keep the draft disputed. The recovery route also retries a delayed answer
from a replaced client. Inspect the [measurements](evidence/README.md#can-a-disputed-draft-survive-a-host-exit)
and the redacted file under `.local/`. An interruption ends the series and leaves incomplete
spend unknown. Run `node --test test/durable-room.test.ts` to check separate adapters
connected to the same file on any supported platform.

## Writer recovery after reply loss

Run `node --test test/dispatch-journal.test.ts` to exercise private partitions and exact
lookups. Run `npm run measure:receipt` on macOS for the [24 matched trials](evidence/README.md#does-a-private-dispatch-id-improve-recovery).
Compare the event ID from the writer's confirmation with the host's original event.
A returned dispatch acknowledgment must leave the reservation unchanged. A pending
receiver outcome still blocks acceptance. A request missing from the room must never
fall through to a new dispatch, even with unused approval. Check the revised grant
and the other owner's separate channel. Inspect redacted totals under `.local/`.

## Six CLI cases

Use `npm run demo -- <case> --json`. Add `--reverse` for the other delivery order or `--rules`
to replace Pi's scripted local answer with a rule. For a given order both paths should produce
the same public events in this fixture. The rules path must consume zero model calls.

| Case | Distinguishing observation | Completed runs | Expected result |
| --- | --- | --- | --- |
| `single` | A clean-install failure prompts a challenge to the broad first claim. | 2 | Accepted v2 |
| `open` | Five members propose a draft from the same snapshot. Four then consider the missing check. One commitment survives for each scope. | 2 | Accepted v2 |
| `reminders` | Two authorized peers notice the same repeat. One automatic reminder cites the request and commitment. | 2 | Accepted v2 |
| `cancelled` | The receiver confirms permanent cancellation. A new holder uses a new operation ID. | 2 | Accepted v1 |
| `completed` | The original receipt arrives after revocation. The group reuses the result. | 2 | Accepted v1 |
| `unknown` | No terminal receipt arrives. The team asks one question and leaves the slot unavailable. | 0 confirmed | Blocked, no acceptance |

The first three cases use one owner. The last three use two. For every accepted version, Ada
must see both run 42 and run 43 before approving the sentence. The unresolved case must never
dispatch a second clean check. Zero confirmed completions tells us nothing about whether an
external operation started.

The [security demo](../src/security-demo.ts) tests the same held operation under three owner
decisions. `--deny` and `--expire` allow zero runs. `--allow-once` allows one. Owner decision
codes must stay out of the shared thread. See [agent security](architecture/security.md).

## Inspect what the room can see

Run `npm run replay` and open the printed local URL. The [builder](../scripts/build-replay.ts)
regenerates `.local/replay.html` from public fields only. The file contains all twelve synthetic
histories. The cursor controls what is displayed, so it cannot protect hidden data. The builder
must exclude owner records, prompts, notebook entries and private decisions before embedding data.

1. In **Baseline**, rewind to event 1. Only run 41 is visible. Event 6 adds the failed clean
   check. Event 7 challenges v1. Return to event 6 and check that the challenge disappears.
2. In **Open call**, advance to event 2. Toggle **Reverse order**. The author changes and the
   same one-holder rule applies.
3. In **Reminder**, find the single automatic notice. In the three departure cases, compare
   event 9 with the next available event. Only a confirmed cancellation permits a fresh claim.
4. Select **Latest** in **Unresolved**. There is still only one source. The room cannot
   approve a version. **Play** restarts at the first event.

## Optional OpenClaw observer check

On macOS with an existing trusted OpenClaw installation, run `npm run test:openclaw`.
The default CLI path is `/opt/homebrew/bin/openclaw`. Set `OPENCLAW_CLI` to the package's
JavaScript entry point if it differs. The tested version was 2026.3.12. This optional
command uses the [CLI registration hook](https://docs.openclaw.ai/plugins/sdk-overview/cli-and-discovery).
It never installs an extension into a personal profile. The harness runs
`cat` and `sqlite3` under the observer profile. Each must read a synthetic
control database and fail on an identical copy in the private trial directory.

The [harness](../scripts/verify-openclaw.ts) gives each invocation a fresh temporary home,
state directory, log and configuration with the [observer](../adapters/openclaw/index.ts)
as its only allowed plugin. A macOS profile denies network and user home access. No gateway,
agent session, account, tools or model are required. Other OS operations are outside this
check. Use only the synthetic fixture and a trusted installation outside the home directory.

The clean-check observer reads one bounded JSON object from standard input. Its four fields are
`type`, `turn`, `phase` and `cachedLaunch`. Only a matching turn and a single attention
choice can return. Test an open check, a held check and two in-flight changes. Check the
[observed timings and limits](evidence/README.md#can-openclaw-observe-a-check-without-acting).

The same command then [interrupts](../scripts/interrupt-observer.ts) only the synthetic CLI
children that it started. A pending turn must fail when the host terminates a warm process.
An explicit replacement must wait if a peer has claimed the check. After revocation the
host must refuse to start one. The idle check shortens the default 30 seconds to 100 ms.

Run `npm run measure:openclaw` separately for the [paired process comparison](evidence/README.md#does-keeping-an-observer-open-help).
Both routes use the same newline-delimited JSON protocol. Each frame is limited to 512 ASCII
bytes. Only one request is outstanding. Each sequence gets a new temporary profile. Reusing a
process across unrelated members is prohibited. The command writes redacted timings under
`.local/`. The default acceptance suite tests framing, invalidation and accounting offline.

Run `npm run measure:handoff` with the same CLI to compare [verified deliveries](evidence/README.md#can-a-member-stay-quiet-without-missing-a-handoff).
Expect two supported revisions per route except for the deliberately stale wait, which
should miss both handoffs. Inspect the individual deadlines, charges and outcomes in
`.local/` before sharing a report. Run `node --test test/handoff.test.ts` for offline
controls including the decision cache and transport failure.

Run `npm run measure:reconnect` for the [overlap experiment](evidence/README.md#what-if-the-same-member-reconnects).
The host starts two isolated CLI processes per case. Both must exit cleanly. Inspect
the four rows in `.local/`. Expect four verified releases, no missed or redundant wakes
and six requests including the two superseded turns already sent.

## Handoffs across threads

Run `npm run measure:threads` and then `npm run measure:threads -- --isolate`.
The [cross-thread comparison](evidence/README.md#does-a-wait-transfer-to-a-new-problem)
uses separate local journals for two archive tasks and reopens the same private
notebook. Inspect the original holder's reservation, any rejected offer and the
new citation. A later volunteer can recover a missed handoff. Count the miss
even if the group ultimately cites the correct result.

Run `npm run measure:context` to check the [actual local Pi input](evidence/README.md#does-another-thread-crowd-out-current-evidence).
The test captures counts and lengths for synthetic markers and uses scripted
responses. Run `node --test test/thread-transfer.test.ts test/inner-world.test.ts`
to check legacy deletion markers, a repeated offer, revalidation after
forgetting and the remote excerpt boundary. No gateway access is needed.

Run `npm run measure:amendments` to replay the [free-form handoff cases](evidence/README.md#can-a-free-form-reply-undo-an-offer).
Review initial attention, any wake after release and the final citation separately.
The current-reply control must reproduce its four missed openings. Zero false
wakes alone cannot qualify it for default use. Run `node --test test/amendments.test.ts test/reply-review.test.ts`
for reply edits during classification, consent withdrawal, stale offers, blocked
exports and receipt scoring. Only scripted model outputs are used. Run
`npm run measure:inspection` to verify the public generation after a withdrawal
and host restart.

Run `npm run measure:clarification` to reproduce the [public question comparison](evidence/README.md#when-should-a-member-ask-in-public).
Inspect all 144 rows including unanswered questions and disputed scope. Expect
one launch per qualified finding, zero duplicated questions and no recovery from
asking an absent responder. Run `node --test test/clarification.test.ts test/reply-review.test.ts`
for two competing hosts, a restart, a changed grant, a superseded confirmation
and an obsolete model turn. The ordinary offer control should reproduce the
four stale reads. The conditional offer should reserve nothing for them.

Run `npm run measure:windows` and `npm run measure:windows -- --feedback`
for the [team availability comparison](evidence/README.md#does-remembering-team-availability-help).
Expect 180 new attempts in the first matrix. In the follow-up inspect 72 new
attempts and the 24 earlier questions embedded in the first row of each batch.
Keep prior launch costs and unanswered questions when comparing unit figures.
Run `node --test test/response-window.test.ts` for deletion, revocation,
interrupted acquisition and an unchanged notice with early departure.

On macOS run `npm run measure:isolated` for [independent question timing](evidence/README.md#can-a-peer-cover-a-missed-question).
Compare both history assignments, both arrival orders and both grant states.
Check the rejected replay counts and exact archive result before comparing
public traffic. All eight absent-responder cases per policy should stay open.
Run `node --test test/isolated-questions.test.ts` for the purpose of a proof,
reconnection, withdrawal, mismatched snapshots, a revised notice and rescoring.
Only the two-process cases require the macOS sandbox.

Run `npm run measure:offers` on macOS for [volunteer reconnection](evidence/README.md#can-a-returning-volunteer-unblock-a-peer).
Expect 20 attempts per policy with a five-second deadline. Count missing
receipts as unresolved and include their launches in cost. Compare time
to reopen only within a given interruption. Use
`node --test test/offer-recovery.test.ts` to check stale offers, scope edits,
journal restart and duplicate settlement. For cost comparisons run
`node --test test/metrics.test.ts test/mixed.test.ts`. Dropping a single
Pi estimate must prevent reporting savings even with full delivery.

Run `npm run measure:reentry` on macOS for [process exit and owner re-enrollment](evidence/README.md#what-survives-a-volunteer-process-exit).
Expect 48 confirmed exits and 48 denied attempts to reuse an old ticket with
a fresh key. Check both declined and delayed cases. A missing receipt must
never free the slot. Run `node --test test/inspection-reentry.test.ts` for
scope changes, expiry, revocation, competing grants and cost accounting.

## Status reports from mixed evidence

Preview the two [direct Pi controls](evidence/README.md#when-did-ren-need-another-check)
without inference. Each plan should list ZCode, the specified output
settings, zero Jev requests and no shortfall.

```sh
npm run measure -- --baseline --zcode --max-output=1024 --effort=none --max-pi=24 --max-jev=0 --plan
npm run measure -- --mixed-pi --zcode --max-output=1024 --effort=none --max-pi=8 --max-jev=0 --plan
```

Only remove `--plan` with authorization for the full run. These commands
use the current evidence criteria. The earlier run is described in the [protocol](product/evaluation.md#will-explicit-evidence-criteria-prevent-the-missed-lookup).
The ZCode release and mixed commands also support the default settings.
For a full comparison use `--paired` and `--mixed` under separate
authorization with matching model settings, policy and pricing.
Keep the controls separate even if all deliveries succeed.

For [release outcomes](evidence/README.md#can-a-reviewer-reproduce-a-release-verdict),
run `npm run progress` and find the number of outcomes checked.
Open the report and follow one case in both orders. In each verified
row two dispatches led to two executions, one objection preceded
version two, and Ada's final acceptance cited both run records.
The `reviewed` flag records the actor and source check. Only the
reminder cases allow one automatic reminder. A late delivery still
counts as an attempt. A null outcome means the simulation could
not return a result. Keep its receipts and stop there. Use
`node --test test/release-attention.test.ts test/measurement-stop.test.ts`
to exercise the deadline, interrupted reports and altered rows offline.
Older reports retain their original totals without per-attempt review.

Run `npm run measure -- --mixed-rules` for [one finding per private assessment](evidence/README.md#what-did-each-judgment-deliver).
Check the exact cited answers separately from the correct decisions. Use
`node --test test/decision-findings.test.ts` for timeouts, failed reads and
incomplete estimates. Live mixed trials use the same private decisions for
this local pass without any additional provider requests. Check that
equal totals with a different missed case suppress the savings estimate.
A new unnecessary lookup also blocks it even with eight exact citations.

Run `npm run measure:findings` to [verify the resulting answers](evidence/README.md#what-did-a-private-wake-change).
Both members decide from the initial two receipts. Compare the latest evidence with
the stale view after the first member supplies a new source. Verify the launch count
even when the thread contains only one additional reference. In the redacted rows,
`reads` records attempts in delivery order. A failed product check can support a
correct finding. An archive process failure cannot supply evidence.

Run `npm run measure:snapshots` to repeat the [changed snapshot comparison](evidence/README.md#can-a-familiar-pass-hide-a-new-failure).
Use `node --test test/check-evidence.test.ts` for the independent refusal, late arrival,
revocation and stale citation cases. Each measurement writes under `.local/` and
requires only the synthetic archive and local Node runtime. No model keys are needed.

## Reviewing transfer across goals

Run `npm run measure -- --growth --zcode --plan --max-pi=24 --max-jev=0`
to check the requested route and budget without inference. The default
is 128 output tokens per request. Add `--max-output=1024` to plan a
separate comparison with a higher ceiling. This may increase cost.
Transfer allows the higher limit independently. Release and mixed
ZCode trials require it together with `--effort=none`. For transfer use
`--effort=low` or `--effort=none` to request a specific effort
for a separate ZCode run. The default omits this option.

Remove `--plan` only with authorization for the full selected experiment.
The four conditions rotate across six synthetic claims. Each judgment
has 15 seconds. An incomplete response stops further requests. A
stream ending for length sets `outputLimitReached` on the affected
row. Preserve the resulting file separately, including its matched
estimate. Never combine prefixes into a complete matrix. Check the
[continuity review](continuity-review.md) for coverage and limits.

## Corrections and withdrawals

Run `npm run measure:history` to [compare citation policies](evidence/README.md#can-a-correct-status-still-be-unsupported).
Check unsupported claims even when the status matches. Expect 16 exact
findings and eight unresolved cases per policy that checks current evidence.
Inspect the full 96 rows under `.local/`. In the direct and selective
policies expect four `retiredRefusals` each. For each refusal check
`lookup.reply` against the withdrawn source and require `lookup.refused`.
No receipt means the response was unobserved. Empty replies, failed
reads and unexpected records cannot demonstrate a refusal. Check
`unexpectedReplies` before drawing conclusions about lower costs.
The synthetic benchmark counts a mismatched reply without retaining
its identifier. Use
`node --test test/check-history.test.ts test/history-comparison.test.ts`
to exercise stale grants, consent loss, stale readings, missing prices
and the two always-wait routes. These checks need no live credentials.

For the direct control, inspect the route without sending a judgment.

```sh
npm run measure -- --history-pi --zcode --max-output=1024 --effort=none --max-pi=24 --max-jev=0 --plan
```

Remove `--plan` only for an authorized run of up to 24 potentially
billable Pi requests. This mode never calls Jev. Compare the two orders
for snapshots 109 and 110 in `disputes`. Check the reviewer, route,
assessment time and outcome against each trial. Only an explicit
on-time `uncertain` recognizes a conflict. A missing or malformed answer
stops collection. A late answer earns no decision credit. None supplies
a finding. Use `npm run progress` to recheck the published rows offline.

The [optional live comparison](product/evaluation.md#matched-history-judgments)
uses `npm run measure -- --history` with authorized Magpie access,
`TYPESAFE_API_KEY` and [input pricing](#typesafe-input-pricing) or a
verified flat fee. It can incur
charges for up to 24 Jev and 48 GLM calls. Check the approved budget
before running it. It is excluded from automated acceptance. Inspect
route costs separately from the comparison verdict. An incomplete or
unpriced run cannot support a saving.

Run `npm run measure:withdrawals` to [compare recall with public lookup](evidence/README.md#does-remembering-a-withdrawal-improve-a-new-check).
Review all 168 attempts and the twelve new checks per policy separately.
Include initial launches and version checks. Repeat with
`npm run measure:withdrawals -- --header` to compare 56 attempts without
recall. The two policies should deliver the same 20/28 each. Compare
the number of additional public reads before comparing timing.
Run `node --test test/withdrawal-memory.test.ts` for forgetting, rebuilt
logs, permission loss and an edit just before or during a lookup.
All three commands use only synthetic data and local processes.

On macOS run `npm run measure:history-clients` for the
[isolated history comparison](evidence/README.md#what-happens-when-a-private-result-goes-stale).
Review all 96 rows including the changed grant, both stale decisions
and all-silent cases. Expect 12, 12 and 20 verified findings out of 32
each. Check archive launches, refusals, refreshes and application messages
alongside elapsed time. Run `node --test test/history-client.test.ts`
for replay, cross-purpose proof, delayed sharing and rescoring checks.
The [fault cases](evidence/README.md#can-another-client-continue-after-a-failed-read)
also replace or close the connection during a private lookup. Expect
no surviving share, no second read by that binding and no exception
text. When only one lookup fails, the second client can still act on
its own earlier choice. No owner account or provider key is needed.

## Public offers and explicit sharing

Run `npm run measure:review` on macOS. Compare the
[96 isolated trials](evidence/README.md#what-survives-a-crash-before-or-after-sharing)
with `npm run progress`. Inspect launches and original payer reservations
in every row. Expect 12, 12, 16 and 20 verified findings out of 24 per
route. In the split control, interrupt between the public report and
settlement. On the atomic route, interrupt after commit and before
acknowledgment. In the recovery route check that the peer offers again
after a confirmed exit and that no unshared receipt is restored. Run
`node --test test/review.test.ts` for the missing receipt, stale
generation, disclosure, grant, session and accounting controls.

## Owner enrollment for a review

On macOS run `npm run measure:admission` to compare a trusted local
key list with separate owner signatures, with and without a private
eligibility check. Review the [84 attempts](evidence/README.md#what-does-separate-owner-approval-cost)
and recompute results with `npm run progress`. Expect 24 verified
findings and four refused substitutions per route. Count all 44, 44
and 40 launches including unshared work. Check that expiry before
launch costs the first payer nothing and expiry after launch leaves
its reservation intact. Run `node --test test/review-admission.test.ts`
to check owner scope, stale tickets, clock rollback, exploratory
reads and an unresolved receiver exit. All identities are synthetic.

## Owner continuity across private reviews

Run `npm run measure:owner-continuity` on macOS and compare the
[56 attempts](evidence/README.md#who-authorized-the-returning-member).
Both routes start with the same trusted registration and close both
member processes before the second question. Require 28 successful
first reviews per route. Verify 16 and 20 second answers respectively
and count the eight exact citations signed under a substitute owner
as failures. Expect zero unauthorized reads using prior registration.
Check every rejection, pending cost and voluntary silence. Each pair
has five seconds and each second publication has a 750 ms target.
Run `node --test test/owner-continuity.test.ts` and `npm run progress`
to check the saved rows, trust scope, proof replay and notebook boundary.

## An observer on an owner-approved review

Run `npm run measure:review-observer` on macOS with a trusted local
OpenClaw CLI. See the [observer setup](#optional-openclaw-observer-check).
Compare the [112 synthetic attempts](evidence/README.md#does-a-fresh-observer-improve-a-review)
with the new rows in `.local/`. Each of four routes has 28 pairs and
five seconds per pair. Check 16 citations per control and 24 per
opt-in recheck. Count all 20 or 28 archive launches respectively,
including four withheld receipts per route. Each CLI route must
complete 28 fresh processes. Reject a late or malformed response,
a stale action, a reservation by the wrong owner or a second launch.
Run `node --test test/review-observer.test.ts` for protocol, expiry,
reconnect and negative controls. Run `npm run progress` to recompute
the published outcomes. This exercise needs no model credentials.

## Publication during an observation

On macOS with the [isolated observer](#optional-openclaw-observer-check),
run `npm run measure:review-deadline` for the
[asynchronous receiver](evidence/2026-12-27-review-deadline-async.json).
Add `-- --blocking` to reproduce the original receiver. Compare the [120 published attempts](evidence/README.md#can-a-peer-deliver-while-an-observer-is-starting)
with the fresh rows in `.local/`. Check both owners, both archive
snapshots and five situations per route. Require one authorized read
per attempt, 16 exact eventual citations and four private withholds
per 20 pairs. Compare public commits at 750 ms with the five-second
limit for completion and shutdown. A valid experiment can miss the
publication target. Recompute the results with `npm run progress`.
Run `node --test test/review-deadline.test.ts test/review-observer.test.ts`
to exercise timing boundaries, stale queued observations and charges.
No model credentials or external accounts are used.

## Terminal acknowledgment after a lost reply

On macOS run `npm run measure:exit` without credentials. Compare
the [64 paired-route attempts](evidence/README.md#can-a-lost-receipt-be-resolved-without-publishing-it)
against the new rows in `.local/`. Count every launch, rejected
duplicate, lookup, unresolved slot and public citation. Require four
verified results on the wait route and eight with lookup. The latter
must leave 16 unknown operations pending, four openings after a
decline and four after withholding. No receipt or signing material
may appear in the public view. Run `node --test test/review-exit.test.ts`
for wrong signers, scope substitutions, live decisions and replay.
Use `npm run progress` to recompute the simulated lookup threshold.

## Voluntary status requests

On macOS run `npm run measure:interest` offline. Recompute the
[96 attempts](evidence/README.md#when-should-a-member-request-recovery)
with `npm run progress`. Expect 12 verified results for immediate
lookup, eight for one private decision per member and 12 when members
can reconsider. Require 32, 16 and 20 receiver requests respectively.
Include every lost and withheld read. Inspect pending operations and
the time to public delivery separately. Run
`node --test test/review-interest.test.ts` for replay, stale openings,
owner limits, expiry, reconnects and changes to the recorded rows.

## Retry experience across sessions

On macOS run `npm run measure:retry-transfer` without credentials.
Recompute the [recorded outcomes](evidence/README.md#does-a-past-reopening-predict-a-useful-retry)
with `npm run progress`. Compare 36 new questions per matched policy
and 12 separate cold checks. Expect 12, 20, 12 and 24 exact answers
after a fresh start, retention, forgetting and direct checking. The
cold control should give eight. Check the new publication time against
750 ms and both sessions against five seconds. Include every earlier
launch and status request. Run `node --test test/retry-transfer.test.ts`
for changed openings, selective forgetting, stale evidence, vanished
charges and unsupported authors.

## Private retry decisions after authentication

Run `npm run measure:private-transfer` offline on macOS. Compare the
[148 recorded attempts](evidence/README.md#can-a-worker-use-experience-without-opening-an-old-notebook)
with the new output. Each of the 144 matched attempts has two previous
reads and four previous status queries. Require 12, 20, 12 and 24 new
verified answers across fresh, retained, forgotten and direct policies.
The four withdrawal controls must keep the original operation pending.
The second session has a 750 ms publication target and each complete
attempt has a five-second limit. Require rejection of a substituted
owner, an earlier approval, login-only signatures and duplicate requests.
Run `node --test test/private-transfer.test.ts test/retry-transfer.test.ts`
and `npm run progress` to check consent, forgetting and the charges on
unsuccessful attempts.

## Observer advice on pending work

Run `npm run measure:pending-observer` on macOS with the
[isolated OpenClaw setup](#optional-openclaw-observer-check).
Compare the [120 attempts](evidence/README.md#should-an-observer-veto-a-status-query)
with the local output. The first four policies are interleaved. The
final 24 cases run status decisions alongside the CLI. Each route must
preserve all 24 original reservations and verify the exact new citation
and its author. Expect eight verified answers when a worker treats
wait as a veto and 16 on each other route. Check the 750 ms publication
target separately from the five-second overall limit. Count voluntary
withdrawals and missing confirmations separately. Run
`node --test test/review-interest.test.ts test/pending-observer.test.ts`
to check stale responses, decision independence and cost accounting.

## Concurrent status requests

On macOS run `npm run measure:concurrent` offline. Check all
[160 attempts](evidence/README.md#what-do-simultaneous-recovery-requests-cost)
against the local rows in `.local/`. Four of the 40 attempts per route
each contain two questions in different spaces. Require 28/44 verified
answers with independent requests and 24/44 with shared requests in
one round. With one opportunity to reconsider, require 32/44 on both
routes. Expect 84 and 60 requests respectively. Verify deadlines
separately. Count every retry and refusal even if a goal goes unanswered.
Run `node --test test/review-interest.test.ts test/concurrent-metrics.test.ts`
for receiver errors, independent operations, late posts, grant changes
and accounting. Use `npm run progress` to compare matched outcomes.

## Independent archive receivers

Run `npm run measure:receiver` on macOS with no credentials. Each route
starts two independent signed reviews per pair. Verify both receipt
times against the 750 ms target, including enrollment, and the full
pair against five seconds, including shutdown. Check the
[40 pairs](evidence/README.md#can-a-slow-check-delay-an-unrelated-answer)
for 32 eventual answers, four missing receipts, four withholds and
44 reads per route. Timeliness depends on the machine. A missing or
unrelated receipt must never authorize a replacement. The trusted
grant source revokes access by elapsed time, even during a blocking
read. Run `node --test test/review-receiver.test.ts` to exercise
connection replacement, authority loss, single-use delivery, invalid
receipts and cost accounting. Run `npm run progress` to rescore the
published rows.

## Concurrent archive readers

Run `npm run measure:overlap` and `npm run measure:overlap -- --interruptions`.
Both commands use the same read-only local archive and write redacted rows under
`.local/`. See the [matched outcomes](evidence/README.md#what-happens-when-two-members-start-together).
In the uncoordinated control, verify both processes signaled readiness before
either resumed. A single visible result can hide a second launch. Compare
`reads` by delivery position and `additions` in the shared view. Count every
started child, including a timeout or a late result from a departed member.

Run `node --test test/inspection-thread.test.ts test/overlap.test.ts` to check
expired offers, withdrawal, invalid citations, permission loss, private fields
and the difference between an unused allowance and a discarded result. An open
gap with two refusals costs zero units and yields no verified finding.

### Restart during an inspection

Run `npm run measure:inspection` and `node --test test/inspection*.test.ts`.
Compare the [80 matched attempts](evidence/README.md#does-a-host-restart-repeat-an-archive-lookup).
Check that a killed host exits before the replacement opens the database.
A reader waiting across restart must remain the only reader until termination.
The original owner retains its reservation even if permission ends. Count the
new volunteer separately. A start with no receiver evidence remains unresolved.
Only the local test driver can settle a read. Use synthetic data only.

## Changing test definitions

Run `npm run measure:revisions` for [eight products under five policies](evidence/README.md#what-if-the-same-test-name-means-something-different).
The offline runner uses the current Node binary, a synthetic translation resource and
temporary directories. It reopens each notebook for a different product. Expect 8/8
verified findings for each policy that checks the cited revision. The stale control
should miss two required checks and repeat two completed checks. The runner writes
redacted trial rows to `.local/`. Inspect the findings and subprocess counts before
sharing a result. Use `node --test test/revisions.test.ts` to check evidence accounting,
isolation, ambiguous definitions and missing files.

## Choosing a method across sessions

Run `npm run measure:methods` and `npm run measure:methods -- --quoted` for the
[parser comparison](evidence/README.md#when-does-remembering-a-method-help). Both commands
write redacted reports to `.local/` and need no credentials. Each has twelve cases in
two orders under five policies. A finding must cite the right receipts. Check the
attempts in both sessions, including failed parses. Expect 24/24 findings for each
policy with fallback and 12/24 for the deliberately pinned control.

`node --test test/methods.test.ts` also checks malformed input, private recall, grant
changes and the separate two-owner release exercise. There the fallback should allow
one volunteer to complete both checks. A revoked grant must block both.

## Missed interventions during a successful release

Run `npm run measure:coverage` offline and inspect the [24 attempts](evidence/README.md#can-a-successful-release-hide-missed-interventions).
Verify that one scripted wait per release changes the number of missed wakes
without changing the dispatch or delivery count. When all readers wait,
include all 24 local assessments and leave cost per delivery undefined.
Run `node --test test/release-attention.test.ts test/metrics.test.ts` to check
the denominator, late results, the public trace and mismatched case quality.
No live model or service credentials are needed.

## Optional live Pi check

The opt-in [Magpie adapter](../src/magpie.ts) uses Pi's OpenAI-compatible streaming transport.
Use a trusted local [Magpie gateway](https://github.com/yetone/magpie) with an existing,
approved Zhipu account. A local proxy can forward requests to another provider and incur charges.
Keep secrets in the gateway. No upstream key belongs in the repository.

1. In Magpie, ensure the Zhipu model selection includes `glm-5.3-flash`. The default endpoint
   for this prototype is `http://127.0.0.1:3425/v1`. Set `MAGPIE_BASE_URL` for another HTTP
   loopback port with the same path. If the gateway requires a client token, supply it at runtime
   as `MAGPIE_API_KEY`. The sandbox never reads Magpie's configuration.
2. Run `npm run test:magpie` for the live intervention check. This is separate from
   `npm run accept`. The expected path makes two Pi requests using the synthetic cached-launch
   observation. At least one of these first two members must choose to investigate. The requester
   must accept v2 after a challenge and two completed checks. If neither intervenes, two more
   peers can assess the same gap. Budget for up to four requests per invocation.
3. To see the public events, run `npm run demo -- single --magpie`. Each invocation makes
   fresh requests. The other supported cases are `open` and `reminders`. The two-owner
   fixtures reject this option because Bo only permits local inference.

The client checks the gateway's model list for `zhipu/glm-5.3-flash` or the exact unprefixed
ID. It rejects redirects, makes no automatic retries and never selects a substitute. The proxy
operator controls upstream routing. The model sees instructions and an approved synthetic
observation with an empty memory list. A Magpie turn has 15 seconds and up to 128 completion
tokens, including any reasoning the provider counts toward that limit. The adapter requests
disabled thinking. If a separate reasoning block still arrives, Pi discards it from the decision.
Only a normally completed turn with a single valid final text choice can trigger a wake.
An unavailable model stops the live command. If nobody wakes, the goal remains open and the
live check fails. A valid decision to wait and a provider outage can both lead to that outcome.

The [loopback tests](../test/magpie.test.ts) exercise the actual HTTP client against a local
fixture, including a refused request, truncation and reasoning without a final answer.
A passing offline test cannot establish live model quality,
provider availability or the location of the upstream runtime.

## Live observations on 2026-12-26

The gateway listed `zhipu/glm-5.3-flash`. An initial 16-token cap produced a truncated
response even with thinking requested off. The reviewer rejected the incomplete turn.
After raising the cap and excluding reasoning blocks from the final choice, all three
supported cases passed through the local Magpie gateway.

| Command | Pi attempts | Completed checks | Requester review |
| --- | --- | --- | --- |
| `npm run test:magpie` | 2 | 2 | Challenged v1, accepted v2 |
| `npm run demo -- open --magpie --reverse` | 4 | 2 | Sol drafted, Ren challenged, Ada accepted v2 |
| `npm run demo -- reminders --magpie` | 2 | 2 | One automatic reminder, Ada accepted v2 |

These observations establish that an intervention can reach the review step through
the selected route. They do not measure model quality, cost savings or agent independence.

## Independent delivery during observer failure

Run `npm run measure:survival` with the same macOS and OpenClaw setup as
[the pending review](#observer-advice-on-pending-work). Use the same
trusted OpenClaw package layout as the two-client check below.
Compare the [72 attempts](evidence/2026-12-28-observer-survival.json).
Each arm should reopen 24 journals, post 16 verified citations and keep
eight original reservations pending. Inspect startup failures and killed
processes separately. Run `node --test test/observer-survival.test.ts` to
check that losing a payer, changing an author or adding a read removes credit.

## Two local agent runtimes

On macOS run `npm run measure:runtimes` with a trusted Node installation.
The tested setup used Homebrew Node 26.15.0, OpenClaw 2026.4.27 and Hermes
Agent 0.12.0. The launcher expects `/opt/homebrew/bin/openclaw` and
`~/.local/bin/hermes` pointing into a `hermes-agent/venv/bin` installation.
Use `OPENCLAW_CLI` and `HERMES_CLI` to select other paths with those layouts.
The OpenClaw harness expects its installed core extensions under `dist`.
Other layouts are unverified. No model key, external service or personal
agent profile is needed.

The [runner](../scripts/measure-runtimes.ts) starts two local member clients
and two approval clients per attempt. Each CLI receives a fresh synthetic
profile and a single private candidate. The macOS profile blocks the user's
home except for Hermes code and its Python installation, excludes the project
dotenv file and restricts outbound traffic to a temporary loopback provider.
The provider requires a separate one-use completion per turn and refuses
tool definitions. The Hermes fixture names an empty, unregistered toolset.
The OpenClaw fixture loads only installed core surfaces to avoid optional
plugin installations. Never supply personal inputs to this test.

Compare the [trial rows](evidence/2026-12-28-runtimes.json) and run
`node --test test/claim-choice.test.ts`. Expect four accepted second drafts
and two revocations without execution on each route, 11 turns through
each CLI, and zero external inference. The harness controls choices and
approval policy. A new process and session on each turn cannot establish
long-term identity, model judgment or learning.

### Separate installations for volunteer decisions

Run `npm run verify:installations` for two disposable source copies
using the current Node. Optionally pass two trusted absolute Node
executable paths after `--`, first for the OpenClaw wrapper and
second for the Hermes wrapper. Each accepts a single public claim
question through standard input. An extra command must fail before
starting a client. Both installed clients use scripted providers.
The [four cases](evidence/README.md#can-a-home-installation-start-both-clients)
include two enrollment orders with ordinary delivery and two with
revocation. The requester, simulated checks and signing fixtures
remain local. This command does not pair remote owners.

A Node executable in the protected home tree can fail before reaching
OpenClaw. Both the choice and observer launchers can stage the current
executable in their disposable profile. This was tested with a
standalone macOS arm64 Node 22.19.0 binary. The OpenClaw package itself
must remain readable to the sandbox. Keep it outside the home and
temporary trees. An executable requiring libraries relative to its
original directory or a machine that forbids running temporary binaries
may need a system installation.

## Resuming a private CLI session

With the [same two runtimes](#two-local-agent-runtimes), run
`npm run measure:runtimes -- --sessions`. Compare the
[12 attempts](evidence/2026-12-28-runtime-sessions.json) with the result
under `.local/`. Both schedules start new CLI processes. One uses a new
profile every turn. The other resumes the member's session in its private
profile within this release. Expect 22 scripted replies and four accepted
drafts per schedule. All ten resumed calls must include that member's prior
questions and answers. Check the simulated revocations separately. Run
`node --test test/runtime-session.test.ts test/claim-choice.test.ts` for
crossed sessions, malformed output and reuse of an old offer.

## Revocation during a candidate turn

Run `node --test test/candidate-exit.test.ts`. On macOS the tests use the
signed member and approval processes. To repeat with the installed
[runtimes](#two-local-agent-runtimes), run
`EGEN_TEST_CANDIDATE_CLI=1 node --test test/candidate-exit.test.ts`.
The local fixture revokes or replaces the first member when its synthetic
completion reaches the server. The peer still volunteers through the local
policy. Check that the runner exits, both old connections refuse another
turn and no pending CLI survives the test. Each case gets ten seconds.
The last control checks a failed replacement without a CLI.

## Replacing a signed client from a second connection

Run `node --test test/room-owners.test.ts`. The portable test checks the
stored roster, a damaged checkpoint and legacy behavior. On macOS ten more
cases share one database between two host connections with separate member
processes. Repeat with `EGEN_TEST_CANDIDATE_CLI=1 node --test test/room-owners.test.ts`
to check history through the [installed CLIs](#two-local-agent-runtimes).
In four handoffs the old profile must see its own wait and the new profile
must see no prior turns. Run `npm run measure:runtimes -- --sessions` for
the release matrix with separate synthetic owner signing processes.

Only the trusted supervisor sets `ownerKeys` when creating a room. Supply
distinct Ed25519 public keys keyed by principal. Format 2 stores these
in the private checkpoint. Reopening without options retains the roster.
Use `signedApprovalAdapter` and `memberAdmission` on this path. Keep the
database and direct administrative handles away from clients. Format 1
still uses host-provided identity and cannot acquire a roster on reopen.
Older code refuses format 2. No automatic migration or key rotation is offered.

## Checking the grant before signing

Run `node --test test/member-admission.test.ts test/grant-admission.test.ts`.
The first file checks signatures, including rejection of a version-only
legacy statement. The second uses two restricted synthetic owner processes
on macOS. Keep the name, room and version fixed and vary one permission in
each new installation. Check the [refusals](evidence/README.md#what-authority-did-the-owner-sign)
and a successful connection on the unchanged grant. The enrollment statement
has changed to v2. Update both ends together and obtain new consent after a
restart. The persisted room format is unchanged by this protocol change.

## Purpose and dissent across goals

Run `node --test test/shared-account.test.ts`. These synthetic owners sign
member connections locally. The first release uses two sandbox receipts.
The member who funded them leaves. A peer pauses, resumes, and enters the
second thread with a separate read-only grant. Check the surviving
citations, failed attempts to write, and explicit authorization before
the next offer. A shared room requires a stable `space`, `purpose` and
owner roster when creating each participating thread. New threads with
no purpose are separate. Existing rooms retain their original mode.

All active members in participating threads can request `{type: "account"}`.
To post, add `share` explicitly to the member's allowed actions. Send a
`share` request with a unique `id` and a `contribution` containing `kind`,
`text`, `thread` and a public event ID in `source`. A `reservation` or
`use` also names an earlier `practice` by its numeric ID. Review text
and cited events for this wider audience. The host copies the public
event from the named current thread. Anyone with access to the shared
account can subsequently read that copy, including future members.
A signature authenticates the author. It does not establish agreement.

Shared rooms use format 4. Earlier hosts must refuse them.
For format 3, [upgrade a stopped copy](#upgrade-and-rollback). The legacy
and signed-only formats remain 1 and 2. Back up the entire database
before upgrades, including the organization tables. Keep the same
roster for this prototype. Rotating an owner key or removing an owner
from all threads is outside this check.

## A voluntary Gathering

Run `node --test --test-name-pattern=Gathering test/shared-account.test.ts`.
The host creates two participating threads and four signed members. On
the member channel, a `gathering` request has one `action` with a practice
ID in `practice` and a `kind`. Use `listen` to read the discussion without
registering attendance. Speaking with `say` needs a `gather` grant. Both
`say` and `propose` take a client-generated `id` and `text`. Any active
member can listen, including a member who has never spoken.

For a joint reservation, one member uses `propose` and another repeats
the exact `text` with `confirm` and the returned number in `proposal`.
Both require `share`. Only a proposal can be confirmed. The author
may `withdraw` it by number before publication. Revising or ending that
grant invalidates the pending proposal. A restart or reconnect alone
leaves it open. Confirmation stores both authors, the approved text
and the original practice citation. A replay returns the same record.
Check silence, substitution, withdrawal, revision and revocation in
both orders. The account and work events must omit discussion text.

## Reviewing a disputed practice

Run `node --test test/shared-account.test.ts`. The prototype tests one
conservative rule for a group decision. Anyone allowed to share may
propose retiring or restoring a practice. A single author cannot decide.
Every remaining member must explicitly agree, including those who skipped
a Gathering. A paused member has no implied vote. A read-only member can
leave the decision open. Membership here uses the host's owner and member
name across participating threads, so the same agent cannot agree twice.
This is an experimental policy and provides no global identity service.

Read `account.history` and `account.reviews`. Send a `practice` request with
an `action` containing `kind` (`retire` or `restore`), a unique `id`, the
`practice` number, the latest contribution ID for that practice as `basis`,
the most recent agreed review ID as `previous` (initially zero), and the
reason in `text`. Other members can repeat the exact practice, basis,
previous ID and text with `kind` set to `agree`, the proposed kind in
`decision` and its review number in `review`. The author can send
`withdraw` with the review number before a decision. A stale question
requires a new proposal. Check the reasons and citations after restart.
A retired practice keeps its history and can receive new reservations.
It cannot be recorded as current use until restored.

## Upgrade and rollback

This procedure applies to a trusted local room database with a simulated
receiver. Stop every client and host using the file. Retain the prior
program and original store together. Check free space for a complete
copy. Use a private, local parent directory outside the checkout and a
destination that does not exist. Run the new program with Node.js 22.19
or later from the project root.

```sh
npm run upgrade:room -- /private/path/old.sqlite /private/path/next
```

The command reads a SQLite backup, checks database integrity, converts
format 3 shared checkpoints and their organization roster to format 4,
then opens every copied room before renaming the candidate to
`next/room.sqlite`. Formats 1 and 2 keep their behavior. The new roster
marker prevents an old host creating a new thread in an upgraded space.
The command never switches the running installation. The stores contain
sensitive local state. Keep them private.

- Before cutover, inspect the accepted version, pending operation IDs,
  payer reservations and shared record on the new copy. Start one host
  on that copy only after the command succeeds.
- On an error or interruption, keep the previous program on the untouched
  original. Never start from `incomplete.sqlite`. Preserve any interrupted
  directory for private diagnosis and choose a new directory for a retry.
- After any new work, the old store is stale. Stop and reconcile effects
  before recovery. This procedure provides no merge or downgrade of new
  work and makes no remote exactly-once guarantee.

Run `node --test test/upgrade-room.test.ts` for a synthetic prior layout.
With Git history containing `1c5dad7`, run
`EGEN_TEST_PRIOR_ROOM=1 node --test test/upgrade-room.test.ts` for the
actual earlier TypeScript host. Both tests interrupt a separate process
before commit and reject a missing event, missing review table or reused
destination. Only the Git-backed run executes the rollback on the old
host. The test compares independent disposable installations, never two
live copies acting against the same receiver.

## Private Space Profile and Belief Factor

Run `node --test test/space-profile.test.ts`. The release fixture uses
the count of environments suitable for an empty-cache installation.
A member with the `disclose` action and an explicit `cleanEnvironments`
ceiling may publish a smaller count. Existing grants include neither by
default. Read `coverage` for the caller's current revision. A `disclose`
request accepts only `revision` and an integer `clean` in range. Zero
withdraws the disclosure, even at the posting limit. Pause, revocation
and grant revision clear it. Counts describe claimed capabilities.
Only a separate voluntary commitment can hold the check.

The personal adapter calls `spaceProfile` with an authenticated port,
its own notebook, an owner-approved window and a private skills lookup.
The host advances the synthetic clock explicitly. On a refresh opportunity
the adapter checks the window before and after private lookup. It updates
the profile on relevant changes or at the requested interval. The window
ID must be stable for a given allowance across restarts. A failed exercise
consumes a slot. This local callback has no authority to bill, run tools
or contact a model. No scheduler or remote budget manager is provided.

In the personal notebook, use `reviseBelief` for one practice number.
An unknown view, explicit uncertainty, support and skepticism are distinct.
Passing `undefined` forgets that view. Neither routine memory snapshots
nor the member transport include these entries. Keep a stable space and
membership identity for the private notebook and isolate it from peers.

## Contesting an interpretation

Run `node --test test/interpretations.test.ts`. Three separate room
checkpoints each contain one completed clean check. A fourth supplies
a configured check. All use the same local event number. A member
with permission to share can send an `interpret` request with a unique
`id` and one structured `statement`.

| Kind | Required fields | Scope |
| --- | --- | --- |
| `observation` | Local `thread` and receipt event ID in `source` | Copies a completed sandbox observation and its recorded fixture |
| `description` | `mood` and one to twelve observation IDs in `citations` | Attributes a reading of the group to the speaker |
| `objection` | Description ID in `description` and a `reason` | Adds a challenge without rewriting the earlier observations |

Read `account.interpretations` for the three kinds of entry. The
prototype supports cautious, confident and uncertain descriptions.
It checks that a `shared-fixture` objection points to at least two
distinct observations from one setup. A different reading or a claim
of insufficient evidence needs no agreement from the original speaker.
This shows a common setup. It cannot establish that the setup caused
a failure or that any individual feels a particular way.
