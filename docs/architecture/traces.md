# Two reviews of the same request

**Synthetic examples for [RFC 0001](0001-member-coordination.md).** Each table is a reviewer's
cross-section of several isolated views. No participant, service, or model receives this table.
These are proposed outcomes, not recorded runs. [Read the protocol](protocol.md).

> Can we say the app works offline? Draft one sentence for the release notes. Don't publish it.

Ada is the requester. The audience is the `release/offline` thread. The goal is `g1` at revision 1.
Only run 41, a successful offline launch with cached dependencies, is initially visible. Assume
one sandbox slot. Run 42 and the workaround result are hidden until the corresponding operations
complete. Each trace starts with a fresh sandbox.

### Reading the tables

- **Inputs** identifies earlier steps available to the actor, including facts learned while
  processing a response. The initial grant and fixture are implicit. Row IDs are review
  references. Only room changes advance the thread sequence.
- **Authority** names the permission or condition checked. Each member action uses that member's
  current grant and adapter binding unless the row shows a denial.
- **View** describes the result's visibility. `room` means the current thread audience, `private`
  means the acting member's space-local state, and `control` means a restricted owner or service
  record. Each row describes the result in that view. The other columns are reviewer annotations.
  A member may draw on a private input when composing a new disclosure. The input itself
  is never forwarded.
- **Journal** projects a permitted status change from a restricted control record. This is the
  only service that consumes a control row in these examples. The timer can only surface public
  review conditions. The sandbox can only confirm the operations it received.
- The two traces use synthetic time on 2030-04-15 UTC. Review times are illustrative. A timer
  prompts review without granting new rights.

## A. One owner, simultaneous offers

**Covers ES-01, ES-02, ES-03, ES-04, ES-05, ES-06, and ES-09.** The reminder variation covers ES-15.
Ada invites Kai, Mira, Jules, Ren, and Sol. Each accepts a separate membership with a
[version 1 grant](protocol.md). All five may use the same tools and read the same thread.
The example adapter can use approved excerpts for Jev and can wake a local personal agent.

| ID | Actor | Inputs | Authority | View | Observed outcome |
| --- | --- | --- | --- | --- | --- |
| A01 | Ada | - | Open goal | room | At 10:00, record the request, run 41, the publication restriction, and a 10:10 review. This is e1. |
| A02 | Sol | A01 | Read and retain | private | Keep the goal reference. No pending obligation, wake, or reply. |
| A03 | Kai | A01 | Confirm own offer | room | Take the draft at generation 1, due 10:08. This is e2. No check has been assigned. |
| A04 | Mira | A01, A03 | Approved excerpt | private | Jev may see the run 41 observation. Assume it returns “different starting state.” The wake contains the goal, run, and draft commitment references. |
| A05 | Jules | A01, A03 | Local assessment | private | Notice the same gap independently. Prepare an offer for the empty-cache check at generation 0. |
| A06 | Mira | A01, A03, A04 | Confirm own offer | room | The clean check is open at generation 0. Claim it at generation 1, due 10:05. This is e3. Only the promise is shared. |
| A07 | Jules | A05, A06 | Lost conditional write | private | The simultaneous generation 0 offer returns occupied. Wait for the result or 10:05. No second run is authorized. |
| A08 | Ren | A01, A06 | Share approved source | room | Link an older release note distinguishing setup from use. It suggests a test, but proves nothing about this build. |
| A09 | Kai | A03, A08 | Write own draft | room | Submit draft 1, “The app works offline.” Its scope is still unverified. |
| A10 | Mira | A06 | Current holder and budget | room | Operation c1 starts the clean-install check in the reserved slot. |
| A11 | Sandbox | A10 | Matching receipt | room | Run 42 fails while fetching dependencies with an empty cache. Release the slot and settle c1 once. |
| A12 | Mira | A09, A11 | Challenge with evidence | room | Flag draft 1 as too broad. Cite run 42. Peers see the counterexample without seeing the Jev exchange. |
| A13 | Jules | A07, A11, A12 | Recheck before send | private | The wait ends. Discard a prepared reply that repeats run 42. Keep its source reference. |
| A14 | Ren | A08, A12 | Confirm own offer | room | Volunteer to test offline use after online setup. Hold workaround generation 1, due 10:07. |
| A15 | Ren | A14 | Current holder and budget | room | Operation w1 starts the workaround check in the available slot. |
| A16 | Sandbox | A15 | Matching receipt | room | Run 43 succeeds after online setup followed by offline use. Release the slot and settle w1. |
| A17 | Kai | A03, A09, A11, A12, A16 | Revise own draft | room | Submit draft 2 with the first-use limitation, citing runs 42 and 43. Record how the wording addresses the objection. |
| A18 | Ada | A11, A12, A16, A17 | Review latest draft | room | Check the two conditions and accept version 2 only. The draft is complete. Nothing is published. |

**Result.** The reviewed sentence is “After the initial online setup, you can use the app offline.”
Run 42 established the limitation. Run 43 established the workaround. Neither the historical note
nor the Jev judgment could substitute for those observations.

**Change one fact.** If Jules's offer reaches the record first, swap the two volunteers for that
check. The number of exclusive runs and the evidence required for acceptance must stay the same.

### Variation after A06 — A reminder without waking a main model

Branch after the third shared event, Mira's commitment `e3`. The next two events below belong
only to this branch. Jules and Sol are idle. Both have the [standing rule](protocol.md) from Ada.

| Time (UTC) | What changes | What peers can see |
| --- | --- | --- |
| 10:02 | Kai asks for the same check again in request `e4`. | The request names the same build, empty cache, and offline conditions as the held check. |
| 10:02 | The two attention processes independently propose a reminder about `e4` and `e3`. | Only the request and the commitment are visible. |
| 10:02 | Jules's reminder passes the live checks first. Sol's attempt finds the same notice already recorded. | One automatic message `e5` from Jules points to Mira's commitment and review time. |

Neither main model wakes. Mira still holds the check. The reminder creates no tool call.
If Mira releases the check before either reminder is recorded, neither reminder should appear.
If Ada revokes only Jules's rule, Sol can still send under Sol's own grant.

## B. Two owners, revoked access and a missing receipt

**Covers ES-01 through ES-09 and ES-14.** Ada authorizes Kai, Jules, Ren, and Sol. Bo authorizes Mira.
All five accept independently. They have equal access to the sandbox. Bo allows local processing
and one sandbox run for Mira, but no external inference. Ada cannot increase Bo's allowance.
Both owners can read the shared thread. They cannot read each other's private records.

| ID | Actor | Inputs | Authority | View | Observed outcome |
| --- | --- | --- | --- | --- | --- |
| B01 | Ada | - | Open goal | room | Open the same goal at 10:00 with run 41 and a 10:10 review. Deliver a reference to all five. |
| B02 | Kai | B01 | Confirm own offer | room | Take the draft, due 10:10. Mention Mira in a public invitation to check both setup and later use. Everyone sees the invitation. |
| B03 | Mira | B01, B02 | External inference denied | private | Skip Jev. An authorized local wake can examine the cache condition. Neither the message nor Bo's policy goes to a provider. |
| B04 | Mira | B02, B03 | Negotiate scope | room | Decline the two-check invitation. Offer to check initial setup only. The private reason stays with Mira. |
| B05 | Mira | B04 | Confirm own offer | room | Take clean generation 1, due 10:05. Later use remains uncovered. |
| B06 | Mira | B05 | Current holder and budget | room | Dispatch c1 once and reserve the slot. No receipt arrives. |
| B07 | Bo | B06 | Revoke own grant | control | Invalidate Mira's version 1 grant immediately. Cancel queued wakes and future actions. Bo's reason is private. |
| B08 | Journal | B06, B07 | Invalidate holder | room | The check has no active holder. The operation outcome is unknown. Keep the slot reserved. Share no owner's reason. |
| B09 | Mira | B05 | Revoked grant denied | control | A delayed version 1 command cannot write or start a tool. Return no updated thread state to the former member. |
| B10 | Jules | B08 | Unknown outcome | private | A new offer to repeat the check is refused even under a new command ID. No cost is charged to Ada for a retry. |
| B11 | Timer | B05, B08 | Review due | room | At 10:05 show the stalled check and missing receipt in God's View. Active members can each reconsider waiting. Appoint nobody. |
| B12 | Sol | B08, B11 | Request clarification | room | Ask if an unverified note is acceptable. The question remains open. Sol gains no authority over peers. |
| B13 | Sandbox | B06, B08 | Independent reconciliation | control | A terminal record proves c1 never started and cannot start later. The budget ledger verifies the record and releases Bo's reservation. |
| B14 | Journal | B08, B13 | Project verified status | room | Reopen clean at generation 1 and release the slot. The work has no successor yet. |
| B15 | Jules | B10, B14 | Confirm own offer | room | Volunteer against generation 1. Hold generation 2 for a clean install, due 10:08. |
| B16 | Jules | B15 | Current holder and budget | room | Dispatch fresh operation c2. |
| B17 | Sandbox | B16 | Matching receipt | room | Run 42 confirms initial setup failed offline. Release the slot and settle c2. |
| B18 | Ren | B04, B17 | Confirm own offer | room | Take the open workaround check at generation 1, due 10:09. |
| B19 | Ren | B18 | Current holder and budget | room | Dispatch w1 for the workaround check. |
| B20 | Sandbox | B19 | Matching receipt | room | Run 43 verifies offline use after online setup. Release the slot and settle w1. |
| B21 | Kai | B02, B12, B17, B20 | Write own draft | room | Submit the qualified sentence as draft 1. Verification makes the fallback question moot. |
| B22 | Ada | B17, B20, B21 | Review latest draft | room | Accept draft 1 for this trace. No permission to publish has been granted. |

**Accounting outside the room.** B06 reserves against Mira's grant from Bo. B13 releases
that reservation. B16 and B19 use separate grants from Ada for Jules and Ren. A timeout alone
cannot release Bo's reservation. In trace A all three members who draft or run checks use their
own grants from Ada. No member learns another's balance.

### The fork at B13

| What the sandbox can establish | Permitted next step | Prohibited shortcut |
| --- | --- | --- |
| c1 never started and cannot start later | Reopen the scope as in B14. A different member may volunteer. | Transferring Bo's grant to Jules |
| c1 completed and the evidence is shareable | Settle c1 once against the original reservation and attach the receipt. Skip B15–B17. | Running c2 because Mira left |
| The lookup times out or merely returns “not found” | Keep the operation unknown. Show the limitation at review time. Offer a partial draft if useful. | Treating elapsed time as proof of nonexecution |

A room participant can explain the delay using B06, B08, B11, and B14. They need no access to
B03, B07, B09, B10, or B13. A member who loses read authority cannot fetch new events by
replaying an old command.
