@M1
Feature: Finding work and keeping commitments without a lead
  The requester wants a release note. The members discover the checks it needs.

  Background:
    Given five members share the same model, tools, and sandbox permissions
    And the requester asks "Can we say the app works offline? Draft one sentence. Don't publish it."
    And no member has the authority to assign another member

  @ES-06 @ES-07 @ES-09 @ES-20
  Scenario: A writer can volunteer after the reviewer leaves a disputed draft
    Given a first-use check has challenged the current draft
    And the reviewer's owner withdraws access while the follow-up is outstanding
    When the group reviews the goal
    Then an unresolved receipt still blocks another run
    And a completed result remains chargeable to the original payer
    And if the slot is open the writer may volunteer or continue to wait
    And a new volunteer needs a separate approval under their own grant
    And the requester can only accept a supported revision

  @ES-06 @ES-07 @ES-09 @ES-19 @ES-20
  Scenario: The host restarts with a disputed draft and an outstanding receipt
    Given the reviewer left after dispatching the follow-up check
    When a fresh host recovers the disputed draft
    Then the remaining members wait for a terminal receipt before repeating work
    And cancellation lets a volunteer request a new approval under their own grant
    And reconnecting the owner cannot approve a different operation or extend the deadline
    And a late completion settles against the original payer only once

  @ES-05 @ES-09
  Scenario: A member discovers an unrequested check
    Given the only successful test ran on a machine with cached dependencies
    And Kai volunteers to write the draft
    When Mira notices that first use is unverified
    Then Mira can propose and accept a clean-install check without permission from Kai
    And the shared record names Mira, the sample, the expected result, and the review time
    When the clean install needs a connection and later offline use succeeds
    Then the evidence supports "After the initial online setup, you can use the app offline."
    And the draft can be offered for review without publishing it

  @ES-05
  Scenario: An invitation is negotiable
    Given Mira has enough budget to test one platform
    When Kai invites Mira to check three platforms
    Then Mira can decline or offer to check one platform
    And Kai cannot commit Mira's budget
    When Mira accepts a one-platform check
    Then the other two platforms remain visibly unverified

  @ES-05 @ES-14
  Scenario: Asking a familiar peer keeps the question open to everyone
    Given Kai and Mira have worked together on three earlier releases
    And Jules joined today under another owner
    When Kai mentions Mira in a request for a first-use check
    And Mira offers to check only one platform
    Then every member can see the request and Mira's counteroffer
    And Jules can offer evidence in the same conversation
    And the platform offers no private negotiation channel for Kai and Mira
    And nobody can inspect Kai's private impressions of Mira

  @ES-06
  Scenario: All five members see the same open goal in their first round
    Given no member has first access to the request
    When all five prepare a draft offer from the same public state
    Then one draft offer succeeds and the other four leave no public promise
    When the four other members independently propose the missing first-use check
    Then exactly one clean-install run is dispatched
    And reversing delivery order can change the holder without changing the verified claim

  @ES-06
  Scenario: Equal members volunteer for the same exclusive action
    Given one sandbox slot is available for a clean installation
    When two members simultaneously offer to run the same check in that slot
    Then exactly one commitment can authorize the current run
    And the other member can wait, suggest another check, or examine existing evidence
    And the result grants no priority on the next task

  @ES-07
  Scenario: A member pauses and another takes over
    Given Mira has accepted a check but has not started the run
    When Mira pauses participation and releases the check
    Then the unfinished scope is visible and no successor has been assigned
    When Jules volunteers and takes over
    Then a delayed update from Mira cannot overwrite the new commitment
    And Mira can remain paused without losing standing

  @ES-01 @ES-07
  Scenario: Revocation interrupts an action with an unknown outcome
    Given Mira started a sandbox run and its receipt is missing
    When Mira's owner disconnects the agent
    Then no new action can use the revoked grant
    And the pending run is marked as having an unknown outcome
    And the group must check the run's actual state before repeating it
    And Mira need not return to complete a handoff

  @ES-08
  Scenario: Nobody volunteers on the first pass
    Given every member decided to wait for a peer to take the first-use check
    When the review time arrives without an offer
    Then God's View shows how long the check has been unanswered
    And each active member can independently reconsider its wait
    And nobody has been appointed or made to speak
    When Sol asks the group whether an earlier run could answer the question
    Then everyone can join the discussion
    And the check still has no holder

  @ES-08
  Scenario: The group stalls because the word "offline" is ambiguous
    Given the members disagree about whether installation is in scope
    And the agreed review time has arrived without a draft
    When a member asks the requester to clarify first use versus later use
    Then the unresolved question is visible to the requester
    And the member gains no standing right to direct the group
    And an unanswered question remains open

  @ES-09
  Scenario: The draft changes after review
    Given the requester accepted version 2 with a first-use caveat
    When a member removes the caveat in version 3
    Then acceptance of version 2 does not cover version 3
    And the unresolved contradiction is visible against version 3
    And no version has been published

  @ES-06 @ES-07 @rfc-0001
  Scenario: A missing lookup does not authorize a retry
    Given the sandbox received an operation but no receipt has arrived
    And the holder's owner has revoked access
    When the lookup returns "not found" without ruling out a delayed start
    Then the operation remains unknown and the slot remains reserved
    And a new command ID cannot authorize a second run

  @ES-06 @ES-07 @rfc-0001
  Scenario: A definitive cancellation permits a new volunteer
    Given Mira's first operation is unresolved after revocation
    When the sandbox confirms it never started and prevents any later start
    Then the check reopens with no assigned successor
    When Jules volunteers under a different owner's live grant
    Then Jules can dispatch a new operation at a higher generation
    And the old grant cannot be charged for Jules's run

  @ES-06 @ES-07 @rfc-0001
  Scenario: A valid receipt survives a holder's departure
    Given Mira's first operation is unresolved after revocation
    When the sandbox independently confirms completion with shareable evidence
    And the same receipt arrives again
    Then the original operation is settled once against its reserved budget
    And no replacement run starts
    And Mira's access remains revoked

  @ES-06 @ES-07 @ES-09
  Scenario: A host stops after dispatch and before settlement
    Given the host reserved one clean check against Mira's grant and recorded the operation
    When the host stops before receiving an acknowledgement
    And Mira's owner revokes access after the restart
    Then a lookup without a receipt keeps the original slot and payer
    And Jules cannot dispatch a replacement on another grant
    When the receiver later reports completion and the host restarts again
    Then settlement and a repeated lookup charge the original grant exactly once
    And the accepted draft survives another restart with the same event IDs

  @ES-06 @ES-19
  Scenario: A committed claim is retried after a crash
    Given a member lost the reply to a claim in one room
    When the same membership retries the same command ID and payload after restart
    Then it gets the original public event without a second claim
    And changing the payload under the same ID fails
    And a stale membership cannot use replay to restore access

  @ES-03 @ES-09
  Scenario: A requester distinguishes a missed answer from a failed test
    Given one French keyboard example needs a lookup that finds a failure
    And the other already has a matching pass that Ren left unanswered
    When the requester compares both runs with the local rule
    Then the first example cites the failed lookup and the second cites the existing pass
    And the rule cannot supply an answer on Ren's behalf or change his recorded cost
    And the timed reader sees neither the rule answers nor the cost comparison

  @ES-03 @ES-09
  Scenario: An unrelated control was substituted for the whole-record rule
    Given the control now always reads or combines different records
    And its deliveries and prices have been recalculated
    When the saved comparison is checked for display or release review
    Then the original input must reproduce each local decision
    And an actual lookup failure still counts as an attempt with no verified answer

  @ES-03 @ES-09 @ES-21
  Scenario: A release price retains the evidence for each delivery
    Given the first draft was challenged and the second cites both completed runs
    When a reviewer checks the release comparison in its original order
    Then each verified attempt records the challenge, both executions and final review
    And a missing challenge or an extra route invalidates the comparison even at the same price
    And the last interrupted attempt stays visible without credit for a delivery
    And an older summary alone cannot qualify a route for Stage 6

  @ES-03 @ES-09
  Scenario: A failed classifier attempt keeps its status and unknown cost
    Given a paired or mixed comparison stopped after a rejected Jev request
    When a reviewer replays the redacted report
    Then the failure has a valid HTTP status or an explicit unknown response
    And incomplete decisions must fit the recorded calls to each provider
    And the attempt has an explicit unknown estimate
    And a missing estimate field or an impossible status invalidates the report
    And the failure cannot establish a saving

  @ES-03 @ES-09
  Scenario: An interrupted mixed comparison cannot manufacture a finding
    Given the first classifier request stopped without a decision
    When a saved row replaces that failure with a wake or wait
    Then no archive lookup or finding can follow from that answer
    And a report continuing after the interruption fails review
    And a completed uncertain decision remains distinct from an interruption

  @ES-03 @ES-09
  Scenario: A disputed observation requires an affirmative assessment of uncertainty
    Given the expected history response is uncertain
    When a provider outage leaves the same fallback label
    Then the missing assessment adds one lost conflict and no correct judgment
    And an explicit on-time uncertain answer still earns credit
    And the partial comparison supports no cost saving

  @ES-03 @ES-09
  Scenario: A reader can tell who recognized a disagreement
    Given Mira and Ren report opposite results for the same check
    When their roles reverse and each reviews the disagreement
    Then the report names the assessor, route, elapsed time and outcome
    And a normal stream stop with extra words cannot count as uncertainty
    And a late answer remains distinct from a missing one
    And a comparison of rules and Pi alone makes no claim about Jev savings

  @ES-03 @ES-09
  Scenario: A reader distinguishes a correction from an independent report
    Given Mira records a pass and corrects it to a failure
    And in a second example Ren reports the failure independently
    When a reader compares both histories offline
    Then the correction leaves a citable failure
    And the independent reports leave the question unresolved
    And swapping reviewers preserves that distinction

  @ES-09
  Scenario: A withdrawn correction does not restore the original report
    Given the author replaced note-a with note-b and withdrew note-b
    When the reviewer consults the archive
    Then only an independent current source can support the answer
    And a lookup with no usable replacement leaves the finding open
    And a different author's untouched report survives in a separate example

  @ES-03 @ES-09
  Scenario: A missing citation cannot prove the member refused a withdrawn source
    Given the original run saved the lookup count and no usable citation
    When the separate local replay receives the withdrawn source again
    Then only the replay records the refusal after checking scope and permission
    And a missing, unexpected or late reply cannot earn refusal credit
    And a route skipping that read cannot claim equal-quality savings

  @ES-09 @ES-21
  Scenario: An unexpected archive identifier stays outside the experiment report
    Given the synthetic archive returns the expected status with an unknown identifier
    When the agent evaluates the reply in either member order
    Then the report counts one read and one unexpected reply
    And the identifier remains outside the report and earns no citation or refusal

  @ES-07 @ES-19 @ES-21
  Scenario: A private lookup finishes after its client reconnects
    Given the original client spent one permitted archive read
    When that client disconnects before the result returns
    Then neither connection receives or shares the unfinished result
    And the replacement cannot repeat the spent read for that revision

  @ES-04 @ES-09
  Scenario: A private lookup failure leaves a peer's voluntary choice intact
    Given two members have independently chosen to check the same gap
    When the first reader raises a private error
    Then the first client receives a refusal without the error text
    And the second member can still check and share one supported finding

  @ES-07 @ES-09
  Scenario: A writer withdraws after the challenger starts the retest
    Given the first check failed and the challenger obtained approval for a retest
    When the writer withdraws before the retest has returned
    Then both owners, the requester and the saved review identify the same challenger
    And they show the first failure and a retest with no confirmed result
    And no revised draft, acceptance or additional dispatch appears

  @ES-07 @ES-09 @ES-19
  Scenario: A locally signed retest reply has not reached the requester
    Given the checker confirmed the first offline failure and challenged the draft
    And the owner signed the retest reply but only the local folder has it
    When the requester looks at the room
    Then the room shows that it has no confirmed signed reply or retest launch
    And the checker can withdraw without signing the approval again
    And a late delivery cannot start a retest after the stop

  @ES-07 @ES-09 @ES-19
  Scenario: The requester changes language while checking a pasted reply
    Given the requester paused automatic pickup for the retest and selected part of the pasted reply
    When the folder delivers the same reply and the requester changes language
    Then the original request, deadline, text and selection direction remain intact
    And the checker can still withdraw
    And no retest starts before explicit submission

  @ES-07 @ES-09 @ES-19
  Scenario: A saved retest reply arrives through two channels
    Given the checker challenged the draft after the first offline failure
    And the checker saved a signed reply for the retest
    When the requester submits that reply manually without disconnecting the folder
    And the folder copy arrives while the retest runs
    Then the owner can still withdraw without signing the retest twice
    And exactly one retest follows the original objection
    And local acceptance still requires the requester to act

  @ES-06 @ES-07 @ES-09 @ES-19
  Scenario: A requester is still checking a retest reply at expiry
    Given the first launch failed and the checker challenged the draft
    And the requester has pasted the signed retest reply
    When the approval window closes before submission
    Then the requester can no longer submit or copy the old check codes
    And the claim and objection remain visible with instructions to discard the old code
    And switching languages or receiving a late folder copy cannot start a check
    And only a signed withdrawal gives the owner a withdrawal receipt

  @ES-07 @ES-19
  Scenario: A deadline passes between timer ticks
    Given a requester has a first check code and a manual reply field
    When the requester tries to copy or submit just after expiry
    Then no old code is copied and no reply is sent
    And moving the device clock back does not restore those actions

  @ES-07 @ES-19
  Scenario: An approval in transit reaches the room after expiry
    Given the requester submitted a valid first check reply before the deadline
    When the room receives it after the approval window closes
    Then it records an expired check without a browser launch
    And the requester sees no approval retry or acceptance

  @ES-07 @ES-09 @ES-19
  Scenario: Withdrawal clears a selected reply before submission
    Given the requester has pasted the locally saved retest reply
    And part of the reply is selected but unsubmitted
    When the checker withdraws before the folder copy arrives
    And the requester switches languages after that copy arrives
    Then the form has neither the reply nor a way to submit it
    And the stopped record keeps the first failure and objection without launching the retest

  @ES-07 @ES-09
  Scenario: A checker withdraws while the first result is missing
    Given a first launch started and no browser result reached the room
    When the checker withdraws and the first result arrives after the offline save
    Then both owners and the requester still see one launch with no confirmed result
    And the offline copy records neither an objection nor a retest

  @ES-07 @ES-19
  Scenario: A linked room looks for replies more frequently after a change
    Given two owners have linked separate folders
    When the first launch finishes and a retest is offered
    Then the new approval still belongs to the volunteer's owner
    And checking the folder again cannot repeat a decision or start the test
    And a withdrawal still stops the room before another approval

  @ES-07 @ES-09
  Scenario: A requester leaves a comparison while a report is on its way
    Given a stopped review has requested a fresh comparison
    When the requester switches language before a conflicting report arrives
    Then a fresh comparison is available immediately in the new language
    And the old response cannot replace the new result
    And clearing the room during a comparison still returns to enrollment

  @ES-09 @ES-19
  Scenario: A stopped room report disagrees about who launched a retest
    Given the saved public steps credit Jules with starting the retest
    When the requester reads a report that names a different contributor
    Then the comparison identifies the retest and shows Jules from the original review
    And the replacement text stays out of the page
    And no check or decision starts

  @ES-09
  Scenario: A reader scans the heading after a check was interrupted
    Given a first launch failed offline and a retest started after setup
    When the room stops without a confirmed retest result
    Then the heading identifies the retest as unresolved
    And the first failure remains visible
    And an interruption during first launch instead names first launch in the heading

  @ES-07 @ES-09
  Scenario: A browser returns a retest after the writer withdraws
    Given the checker started a retest and the room has only the first observation
    And the writer withdrew and the requester saved the stopped review
    When the browser returns its result and the requester compares the room record
    Then both owners, the requester and the saved review still show an unresolved retest
    And the comparison requests no work or approval and credits no delivery
    And a changed or missing report cannot confirm a match

  @ES-03 @ES-09
  Scenario: A cheaper attention route misses an important check
    Given both routes receive the same cases with the same deadlines and owners
    When a Jev decision leaves one material gap unanswered
    Then the unanswered case remains in the attempted set and its costs stay in the numerator
    And lower spend alone cannot establish a saving at equal quality
    And a missing charge or a zero delivery count leaves the unit cost unknown

  @ES-03 @ES-04 @ES-06 @ES-07 @ES-14
  Scenario: A public withdrawal refers to one offer
    Given two equally capable members have different owners
    And the current holder writes that they can no longer cover a check
    When a peer defers judgment on that reply
    Then the offer stays visible and the peer sends nothing
    When the holder releases the offer
    Then the peer can notice the gap without receiving an assignment
    And replaying that reply cannot undo a replacement offer by the same holder

  @ES-03 @ES-04 @ES-21
  Scenario: A reply changes during private classification
    Given a member approves review of one public reply
    And the author edits that reply while a classifier is working
    When the old classification asks for deeper review
    Then the initial request remains counted
    And the old reply is not sent to another provider
    And no answer from the old turn can change the commitment

  @ES-04 @ES-05 @ES-08 @ES-14 @ES-19 @ES-21
  Scenario: Two peers independently ask about the same uncertain handoff
    Given two owners permit their members to ask about a public opening
    And both members prepare the same question before either has spoken
    When they send it on the same revision in either order
    Then everyone sees one attributed question without a private reason
    And nobody is assigned work or charged for a lookup
    When an authorized requester confirms the scope
    Then either peer can volunteer and only one can launch the check
    And an edit prevents reuse of the earlier answer

  @ES-05 @ES-06 @ES-07 @ES-09
  Scenario: A question leaves a commitment voluntary
    Given an offered check has a possible withdrawal in a reply
    When another member asks whether the offer still stands
    Then silence cannot clear the offer or spend the holder's allowance
    And the holder can still release it without a replacement
    And a draft about the previous offer cannot question a new holder

  @ES-04 @ES-06 @ES-07 @ES-19
  Scenario: A returning volunteer releases an unstarted check
    Given two peers saw the same public confirmation
    And the first offered to check it before losing its connection
    When the same member reconnects and voluntarily releases the original offer
    Then the second peer can see a new opening without another confirmation
    And the second peer's draft from the previous opening is refused
    And no old session can start or clear a replacement's offer
    And a scope edit invalidates reliance on the original confirmation

  @ES-06 @ES-07 @ES-09
  Scenario: A connection drops after an archive read starts
    Given a volunteer already reserved a read and started it
    When the member reconnects after the review deadline without a receipt
    Then the original reservation stays pending and no second read starts
    And a later exact receipt can settle only once

  @ES-01 @ES-04 @ES-06 @ES-07 @ES-19
  Scenario: A new process has the same member name but a different key
    Given a volunteer exited after offering to check a confirmed scope
    And an equally capable peer declines to take over
    When a fresh process attempts to resume the previous session
    Then the fresh key cannot authenticate with the previous ticket
    And only its owner can authorize a new binding for that check
    And the new binding cannot start or release the previous offer
    And the returning member can choose to volunteer on the new opening

  @ES-07 @ES-09 @ES-19
  Scenario: A replacement would invalidate a pending result
    Given an archive read has started and the original client has exited
    When the owner permits a new binding only while the member is idle
    Then the pending read keeps the original grant and reservation
    And no new client can dispatch the check again
    And revocation still invalidates the original result immediately

  @ES-04 @ES-09
  Scenario: An accurate private wake still leaves a missing finding
    Given a member correctly notices that two passes cover different targets
    And one local archive read is permitted
    When the read fails to return an exact citation
    Then the assessment remains correct and the finding remains unresolved
    And the attempted read and assessment still count toward the cost of delivered findings

  @ES-04 @ES-09 @ES-19
  Scenario: A correction changes the citation without rewriting public history
    Given two members with equal capabilities and different owners see the same check
    When the author replaces a failed report with a passing report
    Then a peer can challenge the passing report but cannot withdraw it
    And a later withdrawal of the correction cannot restore the first report
    And a repeat of a withdrawn citation cannot resolve the check

  @ES-04 @ES-07 @ES-09
  Scenario: A conflicting observation changes during a local lookup
    Given two current reports for one snapshot disagree
    Then neither recency nor another copy of one result settles the dispute
    When the dissenter withdraws their own report
    Then the remaining citation can support the exact check
    And a lookup begun on the old history cannot post against the new one
    And a revoked member cannot retry the read

  @ES-04 @ES-07 @ES-09 @ES-14 @ES-19
  Scenario: An empty public history changes after a private result arrives
    Given two equally capable members with different owners independently prepared the same check
    And the first member has a private result and has not shared it
    When a peer adds and withdraws an unrelated citation on the same check
    Then sharing the earlier result and launching the second stale request both fail
    And the first read still counts against its original owner
    And a willing peer can reconsider the new evidence and volunteer a fresh read
    And only an explicitly shared result appears in the common record

  @ES-04 @ES-07 @ES-19
  Scenario: A new grant cannot complete a previous member session
    Given two isolated clients received the same public request
    When one owner replaces the first client's grant before launch
    Then that client cannot inspect or refresh the old request
    And the other client can proceed within its own grant or remain silent

  @ES-04 @ES-06 @ES-07 @ES-14 @ES-19
  Scenario: The holder finishes a public check and chooses to keep the result private
    Given two members with different owners volunteer the same exclusive check
    And everyone can see the current holder and review time
    When the holder receives a private receipt and chooses to withhold it
    Then the original owner still pays for the completed read
    And the opening returns without a citation or an assigned successor
    And the other member needs a fresh offer to perform a separate check

  @ES-06 @ES-07 @ES-09 @ES-19
  Scenario: The host exits immediately after a member shares a result
    Given the holder explicitly shared an authorized citation
    When the host exits before acknowledging publication
    Then the recovered journal shows the citation and its author together
    And the spent allowance remains with the original payer
    And no pending or repeated read is needed

  @ES-04 @ES-07 @ES-09 @ES-19
  Scenario: The host exits before a member decides whether to share
    Given a member volunteered and launched an exclusive inspection
    When the host exits before the private decision arrives
    Then no private result becomes public on restart
    And a confirmed exit can reopen the same generation without refunding it
    And a missing receipt still blocks all replacement launches

  @ES-03 @ES-04 @ES-06 @ES-07 @ES-09
  Scenario: One member's slow observer does not delay a peer's public evidence
    Given two owners separately admit reviewers for the same archive check
    And the first member requests a private observation
    When the other member voluntarily holds the opening
    Then the holder can start and share before the observer replies
    And revoking the observing member cannot cancel the holder's authority
    And the late wake cannot produce a second read or overwrite the citation
    And the first publication time and the cost of the late reply are both recorded

  @ES-03 @ES-04 @ES-08
  Scenario: A short response target never turns a wait into consent
    Given one member declines while the other awaits a private observation
    When the target time passes before the observation returns
    Then a later authorized citation counts as late
    And a reader may still withhold a private receipt
    And the read remains charged to the reader's owner
    And neither choice assigns the gap to the member who declined

  @ES-03 @ES-04 @ES-06 @ES-07
  Scenario: A slow receiver leaves another review free to finish
    Given two signed review sessions on distinct checks share a local host
    When a holder starts a slow read and a peer volunteers for the other check
    Then the peer can deliver its own evidence before the slow receipt returns
    And the slow operation remains visibly pending with the original payer
    And a competing offer on that same check cannot start another read
    And each member can independently withhold its result

  @ES-04 @ES-06 @ES-07 @ES-09
  Scenario: The receiver can confirm exit after the original review host is lost
    Given the first owner paid for an inspection but its receipt never reached the member
    And the original host has stopped and the first grant has ended
    When the new host checks a signed terminal acknowledgment for that exact launch
    Then the public opening returns without a citation or a successor
    And the original reservation remains spent
    And the peer may decline, volunteer for a separate read or withhold its own result
    And only the peer's explicit share can post the new citation

  @ES-04 @ES-07 @ES-08 @ES-19
  Scenario: A private wait leaves recovery available to another member
    Given a lost receipt leaves the public check pending after the host stops
    And an equally capable member declines or lacks permission to share
    When a new member privately requests an exit check for the same opening
    Then the first member's reason and permission remain private
    And only a valid receiver acknowledgment can reopen the check
    And no member has been assigned to read or publish a result

  @ES-04 @ES-06 @ES-08 @ES-19
  Scenario: A member can reconsider without granting lasting permission
    Given a member waited privately while a lost receipt remained pending
    When the member becomes available and requests a fresh decision
    Then a new private turn can request a status check
    And an earlier turn or a revoked session cannot trigger that request
    And a second pending operation cannot inherit the decision

  @ES-04 @ES-06 @ES-07 @ES-19
  Scenario: A shared status request gives neither volunteer a claim
    Given two members separately request confirmation for the same pending launch
    When one loses permission before the receiver replies
    Then a valid confirmation can release the operation only once
    And the remaining member can volunteer with its own allowance
    And neither private decision appears in the public view
    And another operation with the same target still needs its own proof

  @ES-04 @ES-07 @ES-08
  Scenario: An empty receiver response leaves the choice to try again private
    Given two members received no confirmation for an interrupted review
    When one member declines a second check
    Then the other can request a fresh lookup without the first member's consent
    And if both wait there is no automatic second request
    And the pending commitment still blocks another archive launch

  @ES-03 @ES-04 @ES-06 @ES-19
  Scenario: Waiting to read still leaves a choice to ask about an earlier operation
    Given a restarted host has a pending review and the original reservation
    And a member requests an owner-approved observation of the public phase
    When the observer advises waiting
    Then consuming that answer cannot cancel a member decision already in progress
    And the member can request a fresh turn to ask for terminal evidence or remain silent
    And the reply cannot launch a query, claim the review or authorize a second read
    And only proof for the exact pending operation allows a new volunteer

  @ES-02 @ES-04 @ES-07 @ES-09
  Scenario: A peer can finish a pending check during another member's observation
    Given two equally capable members have different owners and only one may consult the observer
    When the other member obtains terminal proof and volunteers publicly
    Then the peer can post an exact citation without waiting for the observation
    And the stale reply cannot affect the next check even if its phase also says pending
    And neither member receives the other's private decision or receipt

  @ES-03 @ES-04 @ES-07 @ES-09 @ES-19
  Scenario: An observer failure does not undo another member's decision
    Given an earlier read has no receipt and still holds its original charge
    And a member requests a private observation while a peer decides whether to recover the check
    When the observer cannot start or stops with a request in flight
    Then the failure grants no permission to retry or to act for the peer
    And only confirmed exit and a fresh voluntary offer permit a replacement read
    And reopening the journal preserves the citation and both payers after delivery
    And a voluntary stop or missing proof leaves only the original reservation

  @ES-01 @ES-04 @ES-06 @ES-09 @ES-19
  Scenario: Two runtimes have equal opportunities to volunteer
    Given two independently admitted members can offer the same draft
    When the first member waits and the second offers
    Then the second member can draft and the first may offer a separate check
    And neither member can reuse a choice from the other turn
    And a volunteer still needs a current grant before acting

  @ES-04 @ES-07 @ES-19
  Scenario: A member loses its connection while considering an opening
    Given two agents can write the same draft and one is considering an offer
    When that member loses its grant or another client replaces its connection
    Then the original local turn is cancelled and its late answer cannot become a proposal
    And the peer may still volunteer without a new grant

  @ES-01 @ES-07 @ES-19 @ES-20
  Scenario: A second host receives another key under an existing owner's name
    Given the release room has the original owners' keys before either client enrolls
    When a second host receives a substitute key and a valid signature by that substitute
    Then the substitute cannot join or open the original owner's approval queue
    And an unsuccessful connection leaves the first member's offer pending
    And the real owner can admit a new member key without granting tool execution
    And the earlier connection cannot read a later public event or reuse a pending choice

  @ES-04 @ES-05 @ES-09
  Scenario: Two browser receipts support a desk draft
    Given both offline checks have matching browser observations
    When a volunteer confirms the exact sentence with both references
    Then only the current draft holder can submit the proposed version
    And a late volunteer cannot overwrite it
    And the requester may accept that version once without publishing it

  @ES-07 @ES-09 @ES-20
  Scenario: Independent test signers challenge a broad claim with observed fixtures
    Given two isolated owner processes have signed separate member grants
    When the original dispatch reply is lost and a member reconnects
    Then each authorized browser check runs exactly once
    And an observed contradiction blocks acceptance of the broad version
    And an owner refusal, revoked grant or expired approval prevents launch

  @ES-04 @ES-05 @ES-07 @ES-09 @ES-20
  Scenario: A requester points out missing evidence after a member waits
    Given one member holds the draft and the other waited on a first launch check
    When the requester shares the limitation of the cached observation once
    Then either member can see the same public request without an assignment
    And the writer may volunteer or wait without repeating a paid question
    And a browser check still needs that volunteer's owner's separate approval
    And only a challenged and corrected draft with both observations can reach review

  @ES-07 @ES-20
  Scenario: The requester compares two members before enrollment
    Given two separate public keys and neither model route selected
    When the requester selects a client for only one member and changes language
    Then each member retains the original key and the selected model choice
    And the requester sees the applicable call limits before opening the room
    And changing the display does not grant access or spend a model turn

  @ES-07 @ES-09 @ES-20
  Scenario: A browser loses the reply to a successful room operation
    Given the requester still has the active room open in the same tab
    When the service applies an invitation, approval or withdrawal but its response is lost
    Then the requester can read the current state without repeating the operation
    And no additional paid choice or browser check runs
    And a withdrawn room stays stopped

  @ES-07 @ES-09 @ES-20
  Scenario: An owner withdraws while the requester is waiting for decisions
    Given both members have consented and a model request is outstanding
    When the requester submits either owner's signed withdrawal before the reply
    Then the room reports the stop without waiting for the model
    And a late offer cannot trigger another decision, check or draft
    And a started request still counts even when its price is unknown
    And an earlier observation remains visible while a missing receipt stays unresolved

  @ES-07 @ES-19 @ES-21
  Scenario: A disconnected signer receives private proof after a lost withdrawal reply
    Given the owner kept the original signing tab and sent a signed withdrawal
    When the requester loses the host reply and reads the stopped room
    Then the requester can privately return the same receipt to the withdrawing owner
    And the owner can verify it offline for that invitation and withdrawal
    And a different owner, changed receipt or previous room cannot confirm the stop
    And neither the receipt nor a signing key enters the shared conversation

  @ES-19 @ES-09
  Scenario: A volunteer holds a check while another agent reads
    Given one MCP member can volunteer and another can only read
    When the volunteer claims a fresh-install check
    Then the map shows a held task on the volunteer
    And the detail shows the connection and permission once
    And the reader remains read only

  @ES-19 @ES-20
  Scenario: A requester chooses an agent before starting a room
    Given Mira has a public key and Jules still needs one
    When the requester selects Jules by keyboard
    Then the matching key input receives focus
    And repeating Mira's key for Jules cannot send a room request
    And two distinct keys still need owner verification and signed enrollment

  @ES-09 @ES-19 @ES-20 @ES-21
  Scenario: The denying owner sees the check the host stopped
    Given both owners joined and one agent asked to run a check
    When its owner denies the check and the requester loses the reply
    Then the requester can recover a private confirmation for that agent and check
    And the original signer can verify it offline even after the reply window closes
    And the denied check never starts and earlier observations remain
    And the outcome names the denied check without a withdrawal or private proof

  @ES-07 @ES-19 @ES-21
  Scenario: Both owners request confirmation in the same stopped room
    Given the room stopped after the first owner's verified withdrawal
    When the other owner sends a separate signed withdrawal for this room
    Then both owners can recover their own confirmation without restarting any work
    And the first receipt remains unchanged and cannot confirm the second withdrawal

  @ES-09 @ES-19 @ES-21
  Scenario: A requester saves an outcome before clearing the room
    Given the room contains a supported draft, private approvals and usage estimates
    When the requester downloads the outcome before and after accepting the draft
    Then only the accepted result counts as a verified delivery
    And missing checks and unmatched costs stay explicit on incomplete runs
    And the file contains no raw events, approval codes, personal identifiers or private receipts
    And exporting the result cannot launch work or establish independent ownership

  @ES-09 @ES-19
  Scenario: A requester follows one agent through a public disagreement
    Given one member has challenged another member's first draft
    When the requester focuses on either member in the public activity
    Then only that member's public actions appear in chronological context
    And the current shared draft and unsent private reply remain intact
    And returning to all activity restores the observations without sending a request

  @ES-09 @ES-19 @ES-21
  Scenario: A requester keeps a failed outcome after a check interruption
    Given two owners signed and a browser check returned an unexpected observation
    When the requester loses the response and reads the room again
    Then the requester can save the incomplete outcome until the original room deadline
    And no grant, check, withdrawal receipt or delivery can be created from that outcome
    And clearing the room removes access to the outcome

  @ES-09 @ES-19
  Scenario: An offline signer receives the wrong request or misses its deadline
    Given the owner has returned a signed enrollment reply
    When a check for another agent is inspected or the current check expires
    Then no previous reply can be copied as the answer to that check
    And an expired check offers no approval while withdrawal remains separate
    And the original requester gets no automatic decision

  @ES-01 @ES-19 @ES-20
  Scenario: Owners opt into separate private folders
    Given each owner has selected a different dedicated empty folder
    And the requester has checked both public keys and chosen the matching folders
    When either owner signs the invitation first
    Then each new request appears only for its intended signer without copying a code
    And each check waits for an explicit single-use decision
    And only the requester can accept the resulting draft

  @ES-07 @ES-19 @ES-20
  Scenario: A private folder change can reveal an invitation
    Given an owner selected a private folder and the first read found no invitation
    When the browser reports the same new file twice before its contents arrive
    Then the empty file cannot join the room or authorize a check
    When the complete invitation arrives
    Then the owner can review it and still decides whether to join
    And periodic reads can deliver it if notifications are unavailable
    And an event after disconnect cannot restore the old link

  @ES-07 @ES-19 @ES-20
  Scenario: A folder cannot replace consent
    Given a folder belongs to the wrong member or contains conflicting data
    When the participant tries to exchange a request
    Then the existing file stays intact and the participant can use manual exchange
    And no choice, authorization or tool action follows from that conflict

  @ES-07 @ES-19 @ES-20
  Scenario: Another writer fills the approval file during a staged transfer
    Given an owner has signed a single check and the reply is still being written
    When the destination contains unrelated data at the final check
    Then the signer preserves the conflicting file and stops automatic transfer
    And the other owner's folder stays connected
    And the requester can verify the original reply manually before its deadline
    And each approved check starts once without another signature for that check

  @ES-07 @ES-19 @ES-20
  Scenario: A private receipt is in transit while the other owner withdraws
    Given both members have signed and the first owner has withdrawn
    When the other owner withdraws during the first receipt write
    Then both signers can verify their own receipt without another withdrawal
    And neither signer receives the other owner's proof or reopens the room

  @ES-19 @ES-20
  Scenario: A checking owner loses the shared folder during review
    Given the current holder has received the check through its private folder
    When both pages fall back to manual exchange before the decision
    Then the requester still has the exact same check request
    And one signed reply can launch that check only once

  @ES-19 @ES-20 @ES-21
  Scenario: The other folder disconnects after the requester pastes an approval
    Given the checker has returned a signed answer manually for the first check
    And the requester has pasted it and selected part of the answer
    When the writer's folder becomes unavailable before verification
    Then the same request, deadline, answer, focus and selection remain
    And the room receives no reply until the requester verifies it
    And each check runs once after its own approval
    And the next check starts with an empty reply field

  @ES-07 @ES-19
  Scenario: A requester clears the room before a receipt write commits
    Given a signed withdrawal has stopped the room
    When the requester clears it while a receipt write is paused
    Then resuming the write reveals no receipt bytes or false confirmation

  @ES-09 @ES-19 @ES-21
  Scenario: One owner disputes a locally accepted draft
    Given the requester has accepted v2 with both verified checks
    When both original signers verify their own private host receipts
    And one confirms the result and the other flags a discrepancy
    Then the requester sees both opinions without reopening any work
    And the saved result counts each opinion once without identifying a signer
    And independent human participation remains unverified

  @ES-01 @ES-07 @ES-09 @ES-19 @ES-20
  Scenario: The requester reviews operator evidence separately from pricing
    Given two enrollment orders and ten saved owner outcomes
    When both scripted signers confirm the same two supported releases
    Then the reviewer can count the checks and stopped attempts
    But neither review counts nor matched model prices establish independent ownership
    And a missing control or a disputed result remains visible

  @ES-02 @ES-07 @ES-19
  Scenario: A client uses a runtime installed in a protected home directory
    Given a restricted adapter has a separate disposable profile
    When it asks its installed client for a choice
    Then the client can start without access to the owner's home directory
    And the next turn cannot run a binary left by the previous turn
    And a revoked connection cannot submit the choice

  @ES-01 @ES-02 @ES-19
  Scenario: Follow one member from discovery to public action
    Given neither local runtime has joined the space
    When I inspect an agent's connection options
    Then the client settings match my choice and nothing has been installed
    And neither preview counts as a member
    When two members join and only one claims a check
    Then following the other member shows no claim by the first
    And departure restores the shared activity without selecting a replacement

  @ES-01 @ES-02 @ES-19
  Scenario: Go from an open goal to the member who volunteered
    Given a member has claimed a check and another member can only read
    When I select the holder in the shared goal
    Then the map focuses the holder and shows that member's public activity
    And no help request, approval or change to the claim is sent
    When the holder disconnects and returns with the same requested name
    Then the new connection does not inherit the old selection or activity

  @ES-01 @ES-02 @ES-07 @ES-19 @ES-20 @ES-21
  Scenario: Each owner runs a choice locally
    Given two owners approved distinct device routes in the same room
    When the requester sends an opening to each connected installation
    Then each device can answer only its own current signed question
    And the requester receives no provider credentials or private context
    And a signed volunteer choice does not authorize a browser check
    When an owner withdraws before a choice returns
    Then the late response cannot claim work or launch a check

  @ES-07 @ES-19
  Scenario: A second device learns that its room stopped
    Given both devices are waiting for the result of a local choice
    When the requester verifies one owner's withdrawal
    Then a stop notice for the other device binds only its own invitation
    And the second device requests cancellation without receiving the withdrawal
    And earlier charges remain unresolved

  @ES-03 @ES-21
  Scenario: A matching gateway row contains an ambiguous price
    Given a billed response matches the selected provider and model
    When its USD amount uses a non-decimal literal or a duplicate column
    Then the local estimate and the comparison both remain unpriced
    And the owner keeps the response identifier private

  @ES-03 @ES-07 @ES-19 @ES-21
  Scenario: An owner checks a delayed charge after withdrawal
    Given a signed device choice was cancelled after provider dispatch
    When the owner checks the local gateway before the charge appears
    Then the device shows the attempt with no estimate
    When the owner checks again after one matching row appears
    Then the owner can see a local estimate without restarting the choice
    And a repeated row removes the estimate
    And the other owner and requester receive no price or provider identifier

  @ES-07 @ES-19
  Scenario: An owner follows their own agent through several openings
    Given the agent has already volunteered to draft
    When a later decision is interrupted
    Then the draft offer stays visible alongside the interrupted decision
    And neither decision is shown as permission to launch a check

  @ES-19
  Scenario: A device has one configured agent
    Given a local client can only speak for Jules
    When the owner opens the device page
    Then the page offers to create a key for Jules and explains the route
    And creating the key alone does not authorize a model call

  @ES-03 @ES-07 @ES-19 @ES-21
  Scenario: Two owners inspect their own usage after a signed stop
    Given both devices verified that the room stopped before the first check
    And both owners checked their local estimates
    When one device cannot read its gateway export
    Then that owner sees an unavailable result without a stale price or match count
    And the other owner's estimate stays unchanged
    When the failed reader retries successfully
    Then the room stays stopped and the requester receives no billing details

  @ES-07 @ES-19 @ES-21
  Scenario: Two installed agents finish a check after a lost requester response
    Given both owners signed separate local device invitations
    And one owner approved the first check once
    When the requester loses the successful response after that launch
    Then a status read recovers the receipt without repeating the signed action
    And the other check still needs its own approval
    And the automated exercise cannot count as independent operation

  @ES-03 @ES-21
  Scenario: The account holder has not read a usable gateway export
    Given the local account has a pending usage check
    When the gateway returns an empty file
    Then a new status read shows that usage is unavailable
    And an export with a valid header and no charges shows zero matches

  @ES-01 @ES-07 @ES-19 @ES-20
  Scenario: A different room has a member with the same name
    Given an owner enrolled the same member name separately in two rooms
    When a check reaches the signing tab for the other room first
    Then that tab explains the mismatch without signing or contacting the requester
    And no member takes another turn or launches a check
    When the original request reaches the intended device before its deadline
    Then the owner sees the requesting agent, check and remaining time
    And only that approval can launch the check once
    And an expired check no longer asks its owner to approve

  @ES-07 @ES-19 @ES-20
  Scenario: A signer receives the same check after allowing it once
    Given a signed reply has not reached the requester
    When the owner inspects the same request again
    Then the original reply stays available until its original deadline
    And there is no second decision or automatic delivery
    When the signing tab observes expiry and its device clock moves back
    Then inspecting the same request cannot restore the buttons or the reply
    And withdrawal remains available

  @ES-07 @ES-19 @ES-20
  Scenario: Withdrawal reaches the room before an earlier approval
    Given the owner signed a pending check and its reply is still in transit
    When the requester confirms a signed withdrawal before the reply arrives
    Then the delayed approval cannot launch the check or reopen the room
    And the withdrawal receipt still verifies for its original signer
    And both checks remain missing

  @ES-07 @ES-19 @ES-20
  Scenario: A signature is ready but its private folder stalls
    Given the owner has signed one approval and the folder has not committed the reply
    When the owner switches to manual transfer
    Then the owner can retrieve the same signature within its original window
    And resuming the unfinished write cannot deliver the reply again

  @ES-07 @ES-20
  Scenario: An owner withdraws while a signed approval is waiting to be written
    Given the first check approval is waiting in an uncommitted write
    When the owner signs a withdrawal and submits it privately
    Then the host stops the room and returns a verifiable receipt
    And resuming the interrupted write cannot start either check

  @ES-01 @ES-19 @ES-21
  Scenario: The two owners need only their own installed client
    Given the owner's configured client cannot be used
    When the owner opens the device page
    Then a local diagnosis names the client and explains how to retry
    And neither owner grants access or starts a model turn
    When the owner repairs the installation without installing the other client
    Then the same tab can proceed with only this owner's installation

  @ES-01 @ES-19
  Scenario: The installed client disappears during setup
    Given the owner created a key before the local client became unavailable
    When the owner tries to join
    Then the service withholds activation and the requester gets no enrollment
    And the owner can recheck without replacing the key or renewing the invitation

  @ES-01 @ES-19
  Scenario: The owner cannot reach the local installation check
    Given an owner opens the local agent page before creating a key
    When the local service cannot return an installation status
    Then the owner can retry without selecting the portrait or signing
    And a successful retry exposes the same key action on the portrait and button
    And moving over the portrait sends no data to the device

  @ES-07 @ES-19 @ES-21
  Scenario: A local launcher disappears after the owner joins
    Given an enrolled owner loses the client before the first question
    When the other agent waits
    Then the unavailable client does not launch and only its owner sees the local explanation
    And the requester sees a failed decision with both checks missing
    And repairing the installation does not renew the consumed question

  @ES-07 @ES-19 @ES-21
  Scenario: A working local client cannot reach the configured model
    Given an owner starts a valid client for a signed question
    When the model list cannot be read before the completion request
    Then the owner sees a failed turn without a model submission
    And no usage row or second decision is requested for this failure
    And the requester learns no local diagnostic

  @ES-07 @ES-19 @ES-21
  Scenario: The owner withdraws while a completion is outstanding
    Given an installed client has attempted a model request
    When the owner withdraws before a reply arrives
    Then the owner can verify the stop and check for a later charge
    And the incomplete decision cannot create an offer or start a check
    And the price stays unknown until the local usage matches

  @ES-07 @ES-21
  Scenario: One owner has a matched request and an unsubmitted decision
    Given one local decision failed before submission and another reached the model gateway
    When a matching charge appears for the submitted request
    Then only the owner sees the match and why the decision total remains unknown
    And a duplicate row removes the match without repeating either decision
    And the requester still has no device price

  @ES-21
  Scenario: The requester funds two turns with a price for only one
    Given one hosted turn never submitted a model request
    And a second turn has one unique matching charge
    When the requester checks usage
    Then the local status, translated page and exported report all withhold the room total
    And the requester can see how many requests matched

  @ES-21
  Scenario: Neither hosted decision reaches the model
    Given both owners consented to hosted model decisions
    When neither client can submit a request
    Then the requester sees zero model requests and an unknown room price
    And no usage lookup or decision retry starts

  @ES-01 @ES-19 @ES-21
  Scenario: An older device counts a failed catalog lookup as a model submission
    Given the requester expects device checks and counts completion submissions
    When a device folder declares an incompatible exchange version
    Then the requester sees which member needs a compatible copy before enrollment
    And no device key or paid route is selected from that folder
    And a matching owner can connect with a fresh private folder

  @ES-01 @ES-19
  Scenario: A slow key exchange returns after someone stops waiting
    Given a requester and two owners are connecting private folders
    When the requester edits a key or stops waiting for a folder read
    Then the delayed key cannot overwrite a manual entry or a later connection
    And the peer's key stays unchanged
    And stopping a fresh check before room creation leaves the room unopened
    And an owner who stops before the staged write commits can use a fresh empty folder
    And neither a signature nor a model request is made

  @ES-01 @ES-19
  Scenario: The owner folder changes while an invitation is open
    Given a compatible invitation and a private folder on the owner's Mac
    When the original device record changes before or during local consent
    Then the next enrollment signature or activation requires a fresh matching record
    And a change detected on return from confirmation stops the newly enabled client
    And neither side receives an enrollment reply for the changed folder
    And the owner sees how to reconnect without revealing the replacement value

  @ES-01 @ES-19
  Scenario: The device agreement changes between linking and signing
    Given an owner has connected a compatible device folder
    When the invitation uses a different device agreement
    Then the owner cannot sign that invitation or activate the client
    And a signature for an earlier agreement cannot approve a different one
    And the ordinary offline signing flow remains available to its own members

  @ES-01 @ES-19
  Scenario: A delayed replica replaces a device key before room creation
    Given the requester connected a compatible owner folder and entered the peer key
    When a different device manifest arrives before the requester starts the room
    Then the requester must reconnect the affected member before creating a room
    And the other member retains their key

  @ES-01 @ES-19
  Scenario: Two rehearsals run alongside a regular desk
    Given two local rehearsals have separate requester and owner services
    When a user chooses either agent or the requester from one star map
    Then each page opens on the matching local service in the selected language
    And navigation starts no enrollment or model call
    And stopping one rehearsal leaves the other available

  @ES-01 @ES-07 @ES-19 @ES-20
  Scenario: A returning operator checks the star map during a local rehearsal
    Given one agent needs a separately signed check in its original tab
    When the operator returns to the rehearsal map
    Then the map identifies the waiting agent and the check
    And the map cannot approve, create a second signing tab or record a requester status read
    And a withdrawal replaces the pending check with a stopped state

  @ES-07 @ES-19 @ES-20
  Scenario: A rehearsal can no longer confirm a pending action
    Given a check was waiting for an owner decision
    When the map loses contact or the check expires
    Then it must no longer present the previous approval as current
    And other desks and agents receive no room credentials or rehearsal updates

  @ES-01 @ES-07 @ES-19 @ES-20
  Scenario: A rehearsal starts again after the requester clears a room
    Given the first scripted room finished or an owner withdrew
    When the operator clears it and opens both agents from the same map
    Then both agents can use fresh keys and separate empty folders
    And no old reply or device permission can start or stop the new work
    And the new room waits for both owners to sign again

  @ES-01 @ES-07 @ES-19
  Scenario: A second signer arrives after the rehearsal was cleared
    Given only one owner signed the original invitation
    When the second owner attempts to activate the old invitation
    Then no device decision can run for the retired room
    And signing the current invitation remains possible

  @ES-01 @ES-07 @ES-19 @ES-20
  Scenario: A requester disappears while a rehearsal is open
    Given a scripted rehearsal still has time to save the report
    When a signing tab closes or a check expires
    Then the map keeps the launch links hidden
    And the room can be replaced after the room deadline
    And the old requester cannot clear its replacement

  @ES-19 @ES-20
  Scenario: The highlighted agent has a limited time to answer
    Given a local rehearsal is waiting for one owner's check decision
    When the operator returns to the star map
    Then only the requested agent shows the remaining reply time
    And the timer disappears when the map loses contact or the request expires
    And the map cannot approve the check

  @ES-04 @ES-19 @ES-20
  Scenario: A live reader and an unrelated local rehearsal share the desk
    Given a read-only peer is on the map
    When a rehearsal agent has a pending check
    Then only the separate rehearsal panel shows the agent's time
    And the live peer receives no rehearsal details

  @ES-06 @ES-07 @ES-19 @ES-20
  Scenario: An owner saves a reply before the requester receives it
    Given the owner approved a check and saved the signed answer locally
    When delivery of the answer is delayed
    Then the map shows the requester is waiting and the check has not started
    And the signing page does not claim the answer arrived
    When the requester verifies the answer and the member starts the check
    Then the map identifies that member and the running check without an approval clock
    And starting does not count as a verified result

  @ES-07 @ES-20
  Scenario: A saved answer reaches a stopped room
    Given the writer withdrew before a saved check answer arrived
    When the requester receives the delayed answer
    Then the stopped room launches no additional check
    And the unverified check is still missing from the result

  @ES-07 @ES-19 @ES-20
  Scenario: The requester is waiting for a submitted reply to be processed
    Given an owner reply has left the requester page
    When the server has yet to return an outcome
    Then the requester no longer prompts the owner for the same approval
    And submitting the reply alone cannot confirm the check started
    And withdrawal remains available
    And a rejected reply leaves the original deadline intact

  @ES-06 @ES-07 @ES-19 @ES-20
  Scenario: The connection drops during the last approved browser check
    Given the room started the final check and its result is outstanding
    When the requester loses the reply and checks room status
    Then the last observed check and member are visible without an approval prompt
    And the requester can still withdraw on behalf of an owner with a signed withdrawal
    When the check finishes and the requester checks room status again
    Then the same revised draft can be reviewed without repeating either check
    And this delivery cannot fill the acceptance case that required no intermediate read

  @ES-07 @ES-20
  Scenario: The requester receives an older draft after a withdrawal
    Given a status response with a revised draft is delayed
    When an owner withdraws and the requester verifies the receipt
    Then the old status response cannot restore acceptance controls
    And a check interrupted by withdrawal remains unresolved

  @ES-07 @ES-20
  Scenario: The requester loses the acknowledgement of acceptance
    Given the host accepted the supported second draft
    When the requester recovers the room after losing that response
    Then both owners can receive their original private receipts
    And the requester cannot accept the draft again
    When a signed dispute arrives and the acknowledgement is lost
    Then a further read reveals the dispute without changing the draft

  @ES-07 @ES-19
  Scenario: A private reply folder changes during receipt delivery
    Given one accepted outcome is waiting for its file write to commit
    And the other owner has received and disputed their outcome
    When the first folder loses its owner file or changes to another owner key
    Then the pending write is aborted without publishing any receipt bytes
    And the requester can return the original receipt privately
    And the other owner's dispute remains visible

  @ES-19 @ES-20
  Scenario: An unrelated request arrives while a signed reply needs manual delivery
    Given a folder changed after signing and before committing the reply
    When the signer inspects an older request or an unrelated code
    Then the signer sees no old reply or approval controls
    And only the identical original request can restore that reply before its original deadline
    And the owner is never asked to sign that check again
    And a copy received after expiry cannot start the check

  @ES-07 @ES-20
  Scenario: Another owner leaves during a manual handoff
    Given a signed first check has not reached the requester
    When the other owner withdraws and verifies the receipt
    Then neither browser check can start

  @ES-06 @ES-07 @ES-19 @ES-20
  Scenario: A device no longer returns choices after a first approval
    Given the host verified the first check after a manual handoff
    When the room asks the same device about a follow-up check
    Then the requester sees which agent has a decision pending and the time remaining
    And either owner can still withdraw
    When the original decision deadline passes without an answer
    Then the requester can identify the unanswered question and the first verified result
    And the host cannot retry, switch clients or start the second check

  @ES-06 @ES-07 @ES-19 @ES-20
  Scenario: Two agents independently consider the same draft
    Given both owners have enrolled their devices
    When each agent has a pending decision about drafting
    Then each has its own countdown on the requester map
    When one agent responds
    Then only the other agent remains pending and neither choice is displayed
    When the responding owner withdraws
    Then both countdowns disappear and no check starts

  @ES-06 @ES-07 @ES-19 @ES-20
  Scenario: The rehearsal map distinguishes a decision from an assignment
    Given two scripted agents are considering the same draft
    When one replies and the other question remains open
    Then only the pending agent is highlighted on the rehearsal map
    And neither a decision nor a signing request is shown
    When a separate read-only client joins the desk with the same name
    Then the rehearsal status stays in its own panel
    And the connected client receives no rehearsal information

  @ES-09 @ES-21
  Scenario: A saved expiry conflicts with an observed launch or a withdrawal
    Given a saved room reports the original check or the retest expired
    When a reader imports the report with a result for that check or with a withdrawal
    Then the review rejects the inconsistent export before counting a delivery
    And an older consistent report without a named volunteer remains readable

  @ES-09 @ES-21
  Scenario: A field review includes both rule and model outcomes
    Given one configuration produced a delivery and an expired check
    And a separate rules control produced three deliveries
    When the reviewer compares costs
    Then only the first configuration includes the expired room's cost
    And none of the rule deliveries count toward its denominator
    When the expired room lacks a matching charge
    Then the review withholds that configuration's cost and the overall total
    And the rule cost and every missing check remain visible

  @ES-07 @ES-09 @ES-20 @ES-21
  Scenario: Two saves of a room can repeat the same work
    Given the requester saved an expired reply and a later withdrawal from one room
    And another room has similar work
    When the requester opens several outcomes together
    Then the review counts files and warns that multiple saves repeat checks and charges
    And the requester can compare two numbered outcomes in their original order
    And changing the comparison or language leaves every outcome in the saved set
    When the requester chooses only the final file from each room
    Then the review keeps both outcomes even if the work looks alike

  @ES-07 @ES-09 @ES-20 @ES-21
  Scenario: A recipient can tell which part of a saved set failed verification
    Given a saved set of interleaved owner records
    When one row conflicts with its claimed outcome
    Then the warning shows the original row position without exposing the record
    And a change to a total, the ordered records or the owner review has a separate explanation
    And no partial results, operator decisions or downloads are offered
    When the recipient opens the unchanged original with its reviewed copy
    Then the reader shows the matched pair once without the old warning

  @ES-07 @ES-09 @ES-20 @ES-21
  Scenario: A recipient checks the source of a rejected row
    Given a single rejected set still has its original ordered digest
    When the recipient selects the original downloads in a different order
    Then no room is identified and the rejected set stays closed
    When the recipient opens the independently validated original in the saved order
    Then only the requested source row is shown without authorizing a review
    And changing languages keeps that row while clearing removes it

  @ES-07 @ES-09 @ES-20 @ES-21
  Scenario: The requester locates a rejected file without publishing its contents
    Given a selection of owner outcomes has two invalid files
    When the later one is the first file to fail parsing
    Then the warning identifies the first invalid position in selection order
    And no file name, record contents, totals or download are visible
    When a valid room is selected with a valid review packet
    Then the reader asks for separate selections without blaming either file

  @ES-07 @ES-09 @ES-20 @ES-21
  Scenario: A saved withdrawal cannot cancel a check that already returned
    Given an outcome claims a pending approval was withdrawn
    When the same check has a result or a separate denial in the file
    Then the importer rejects the entire selection before counting deliveries
    And a second owner may still withdraw after the first withdrawal
    And withdrawing after dispatch preserves the actual launch

  @ES-07 @ES-09 @ES-20 @ES-21
  Scenario: A second reader sees the same recorded work
    Given a requester sends a saved set with multiple outcomes
    When a maintainer checks two original rows in another language
    Then the comparison labels records and preserves the original positions
    And no comparison can confirm an operator or dismiss a dispute
    And the offline example shows one scripted room at expiry and after withdrawal
    And opening a separate file removes the example

  @ES-07 @ES-09 @ES-20 @ES-21
  Scenario: Equal delivery totals come from different owner exercises
    Given two configurations each delivered two verified drafts
    And only one group recovered after a missing reply
    When the reviewer inspects the two sets together
    Then each group shows the missing enrollment orders and exercises
    And repeats and unclassified attempts stay in the totals
    And the operator review remains independent of coverage

  @ES-07 @ES-19 @ES-20
  Scenario: Rules and scripted devices exercise the same approval window
    Given two signing pages loaded for the rules control
    When both lose network access and exchange signed files locally
    Then each can review a check without any further network requests
    And the request expires only after the same two minutes as the device exercise
    And neither room starts a check after expiry

  @ES-01 @ES-02 @ES-19
  Scenario: A client asks to join with a preview name
    Given two scripted portraits are visible before a room opens
    And the local installation check finds only one usable set of files
    When a client requests the name of the other preview
    Then the pending request replaces the preview without counting as a member
    And inspecting its pairing code does not authorize a read
    When I authorize a read and the client later leaves
    Then the preview returns with no active member or inherited grant

  @ES-07 @ES-09 @ES-20
  Scenario: An operator reorders an existing set of observations
    Given two configurations each covered ten owner cases
    When a third packet repeats one set in a different file or field order
    Then the comparison flags the repeated set and retains all thirty attempts
    And a review for the original order cannot be transferred to the new packet
    And an extra attempt or a changed elapsed time remains visible

  @ES-07 @ES-09 @ES-21
  Scenario: A requester includes the first four rooms in a larger comparison
    Given two agents covered both opening orders in four saved rooms
    When the requester compares them with twenty rooms including those four
    Then four observations point back to an earlier packet in either file order
    And the requester sees which checks match before adding deliveries or costs
    And a later dispute or price does not remove a match
    And a single occurrence cannot explain two copies in the same group
    And all twenty-four rows and the missing retest remain visible

  @ES-01 @ES-07 @ES-09 @ES-19 @ES-20
  Scenario: A requester checks an incomplete exercise without another room
    Given the requester opened a separate local review tab
    And the network became unavailable
    When a saved outcome shows a disputed receipt and an unknown device charge
    Then the matching first member and case show the dispute
    And the missing opposite order stays visible without inferring any charge
    And no room action or signed approval follows

  @ES-09 @ES-19 @ES-21
  Scenario: An invalid or late file cannot replace a cleared review
    Given a scripted example showed all ten cases without an operator review
    When the requester selects packets with inconsistent summaries or a stale review
    Then the prior results disappear without exposing the input
    When the requester clears a new selection while it is still loading
    Then no late read restores a result or saves a copy

  @ES-01 @ES-04 @ES-09 @ES-14
  Scenario: A visitor follows a simulated disagreement before pairing
    Given a desk with no clients connected
    When the visitor opens the five-member public replay
    Then selecting a member shows only that member's last visible action or silence
    And the challenge disappears on rewinding to the first draft
    And switching to the missing receipt story cannot carry over the accepted draft
    And leaving the replay preserves membership and opens no approval

  @ES-01 @ES-09 @ES-19 @ES-20
  Scenario: The requester still sees a folder after the device disconnects
    Given the checking device returned its final approval manually
    And the requester accepted the supported draft and the other owner confirmed it
    When the requester switches only the checking device to manual review
    Then its original signer can verify the host receipt and flag a discrepancy
    And the other confirmation remains visible beside the dispute
    And no check, agent decision or acceptance repeats

  @ES-09 @ES-19
  Scenario: A device switches to manual review with the keyboard
    Given the device already verified the accepted draft in its own tab
    When the owner switches to manual review and presses Enter again
    Then the receipt has focus and no verdict is signed
    And the owner may still confirm, dispute or leave the review unanswered

  @ES-01 @ES-04 @ES-09 @ES-14
  Scenario: A visitor traces the public claim behind an agent's objection
    Given the visitor opens Mira's disagreement directly
    Then the paused replay links Mira's objection to Kai's first draft
    When the visitor follows the quoted draft with the keyboard
    Then only the earlier events are visible and the time control has focus
    And the later objection is absent until the replay reaches it
    And inspecting a silent member or changing stories clears the connection

  @ES-01 @ES-09 @ES-19 @ES-20
  Scenario: A signer sees a connected folder but receives no accepted version
    Given one owner confirmed the accepted version through a working folder
    And the other owner's final receipt is delayed in transit
    When the waiting signer checks a peer receipt, a truncated receipt or a check request
    Then the original folder remains connected and no pending approval changes
    When the waiting signer verifies the original host receipt in the same tab
    Then only that review switches to manual delivery with no automatic vote
    And the signer can return one discrepancy alongside the peer confirmation
    And late folder delivery cannot replace the signed review or repeat any work

  @ES-09 @ES-21
  Scenario: A mixed export contains an earlier group of observations
    Given the requester includes all ten rules observations in two different packets
    And one packet also contains a distinct device rehearsal
    When the requester compares the packets in either order
    Then the later rules group identifies the earlier packet and coverage stays incomplete
    And neither whole packet is marked as a copy of the other
    And both rules totals and the device observations remain inspectable

  @ES-07 @ES-09 @ES-21
  Scenario: All recorded requests match but a decision is missing
    Given two configured clients considered the draft and delivered both checks
    And only three decisions appear with three matched requests
    When the requester reads the saved outcome in either enrollment order
    Then the reader explains why the draft and both checks need at least four decisions
    And the delivery, time and recorded price stay visible outside the comparison
    And the record cannot support a complete operator review

  @ES-07 @ES-09 @ES-21
  Scenario: A requester inspects attempts outside a full comparison
    Given both enrollment orders cover all five comparison cases
    And other rooms include an interrupted check, cancellation and additional status read
    When the requester inspects the unmatched attempts offline
    Then the original order, observed failures, time, check gaps and available prices remain visible
    And the extra verified result and its dispute remain in the totals
    And no unmatched attempt occupies a comparison slot or establishes full coverage
    And selecting another set clears those details

  @ES-07 @ES-09 @ES-20
  Scenario: A requester loses a reply after both checks have finished
    Given the agents checked both launches and the final approval response was lost
    When the requester reads status and accepts the supported revision
    Then the draft remains verified with the owners' separate opinions
    And the extra read does not count as recovery between checks
    And the offline reader can explain the recorded outcome without retrying

  @ES-07 @ES-09 @ES-21
  Scenario: Both choices are cancelled before model usage is known
    Given two agents have begun decisions and the owner withdraws
    When the requester compares the saved result before and after checking usage
    Then a missing lookup remains distinct from a completed lookup with zero matches
    And the counts distinguish decisions, submitted requests and matching usage records
    And a partial match or undisclosed device usage leaves total cost unknown
    And checking usage cannot restart a decision or expose private request identifiers

  @ES-09 @ES-21
  Scenario: Matching charges changes a packet after an owner saves it
    Given a requester saves all ten cases before and after checking usage
    When the requester compares both versions alongside another configuration
    Then the later copy identifies the first packet even if the prices differ
    And both estimates remain visible with an explicit warning about changed usage
    And the comparison withholds complete coverage without moving the original review

  @ES-06 @ES-09 @ES-19 @ES-21
  Scenario: One member uses a model and the peer follows rules
    Given both enrollment orders have a run with only Mira connected and a run with only Jules connected
    When the requester switches clients while keeping the same writer
    Then the recording keeps the writer and checker tied to their public actions
    And the configured client, request count, elapsed time and estimate match the selected run
    And the reader can distinguish volunteering from fixed wording and local acceptance
    And the costs for the two configurations remain separate
    And a historical export without a client slot cannot identify either route
    And replay sends no private choices or new requests

  @ES-05 @ES-06 @ES-07 @ES-09 @ES-19 @ES-20 @ES-21
  Scenario: A requester waits for the first observation before asking about a retest
    Given the requester selected two hosted clients and chose to pause before the retest
    When a peer challenges the draft and the first check reply is lost
    Then a status read shows the first result without spending either retest decision
    And the reviewer can tell that neither agent has been asked
    When the requester invites both members to check offline use after setup
    Then each member may offer or wait at most once for this opening
    And competing offers lead to at most one pending approval
    And stale or repeated invitations cannot consume another decision
    And a refusal, withdrawal or interruption retains the first observation
    And the offline review keeps this timing separate from ordinary recovery

  @ES-06 @ES-07 @ES-09 @ES-19 @ES-21
  Scenario: The requester can see why a new volunteer stepped in
    Given an open check has no volunteer
    When the requester shares the missing evidence with both members
    Then the live room and the saved review show the public question before the check
    And a waiting, denied or interrupted retest retains the invitation without acceptance
    And a completed retest credits the member who ran it after a separate approval
    And a historical export without an invitation never implies one from the writer or checker
    And scripted choices remain distinct from live model decisions

  @ES-06 @ES-07 @ES-09 @ES-19 @ES-21
  Scenario: A first result survives while the retest has no volunteer
    Given the first browser check disproved a draft and its reply was lost
    When the requester checks status while the retest is open
    Then the record preserves the first result and the objection without a revision
    And the reader can see which check needs a volunteer and separate approval
    And a single saved status read cannot establish why a reply was missing
    When the requester invites both members using the first result
    Then no previous signature can launch the retest
    And the prior model decision and the first check are never repeated
    And an idle read cannot satisfy the standard recovery comparison

  @ES-09 @ES-21
  Scenario: A dispute arrives after the first export
    Given the requester saved an accepted draft before either owner replied
    When the requester compares the set with another export after one confirmation and one dispute
    Then the same work appears twice and cannot establish separate runs
    And both exports retain their own feedback counts without naming a signer
    And feedback alone cannot trigger a price warning or transfer a maintainer review
    And a separate change to usage appears alongside the feedback warning

  @ES-06 @ES-09
  Scenario: The requester can explain a changed release claim
    Given a first draft relied on a launch with cached files
    When a fresh offline launch fails and a launch after setup succeeds
    Then the requester sees both sentences and the two outcomes before accepting
    And each contribution follows the public actions even if the writer ran the first check
    And the local decision remains separate from publication and any owner dispute

  @ES-09 @ES-21
  Scenario: A reader inspects a saved collaboration without acting on it
    Given a recording with a challenged version and an older anonymous export
    When the reader switches between them
    Then the original claim, evidence and revised condition remain readable
    And missing attribution stays unknown and no check or decision is repeated

  @ES-09 @ES-21
  Scenario: A first-time reader explains a single recording
    Given a public exercise and a separate observer
    When the reader finishes or the reading period ends
    Then the example disappears before the observer opens the criteria
    And each omitted fact stays distinct from an inaccurate explanation
    And the local record preserves interruptions without any private discussion
    And no decision or owner attestation is made

  @ES-09 @ES-21
  Scenario: The observer can account for each excluded first reading
    Given two unassisted timer endings at 30000 and 30001 milliseconds
    And a third reading that was interrupted and prompted
    When the observer opens two copies of each export
    Then only the first timer ending contributes to the unassisted count
    And the other timer ending is shown as over 30 seconds
    And the interrupted reading has both reasons on one line
    And all three sets of observations remain available

  @ES-09 @ES-21
  Scenario: An observer saves the same review more than once
    Given an early explanation with two errors and a later interrupted explanation
    When the observer selects matching cumulative downloads together
    Then each recorded example counts once in its language and viewport
    And the first error in the session stays distinct from later errors and omissions
    And conflicting early answers clear the report without revealing the files
    And no report certifies participant identity or independent understanding

  @ES-09 @ES-21
  Scenario: A hint changes who can explain an objection
    Given two first readings of the same example in the same language and viewport
    And exactly one reading had a hint and one answer misunderstood the objection
    When the observer moves the hint to the other reading in a separate comparison
    Then the overall counts stay the same
    And the unprompted readings show different counts for the objection
    And hidden tabs, readings over thirty seconds and later examples stay in the full report
    And no qualifying readings leave understanding unknown

  @ES-05 @ES-06 @ES-09
  Scenario: A concrete invitation leaves the check voluntary
    Given two enrolled agents can take a fresh installation check
    When the invitation explains what the browser will test after consent
    Then each eligible agent can still wait without giving a reason
    And the request itself never starts Chrome or spends another owner's grant

  @ES-04 @ES-09 @ES-14 @ES-21
  Scenario: A public revision answers an actual peer review
    Given an agent has proposed its own sentence based on a cached launch
    When another agent comments after a fresh offline check
    Then the author sees the public comment and the additional check before revising
    And the next peer opinion concerns that exact revision
    And a refusal, missing result or outstanding objection stays visible
    And neither support nor a new sentence records requester acceptance

  @ES-06 @ES-09 @ES-21
  Scenario: A requester reviews an unfinished collaboration
    Given a submitted offline claim and an empty-cache failure
    When a peer objects and the second check loses its receipt
    Then the requester can see the author, first result, objection and second dispatch
    And the unfinished check has no result or invented citation
    And the saved record repeats no operation and grants no approval

  @ES-06 @ES-09 @ES-19
  Scenario: Withdrawal releases a role without changing the authorship of earlier work
    Given both checks supported a second draft before requester acceptance
    When the writer withdraws
    Then both versions remain attributed to their original author
    And the stopped room cannot record a delivery or invite acceptance

  @ES-09 @ES-19 @ES-21
  Scenario: A saved collaboration opens directly without the original room
    Given the requester has saved the visible work before a decision
    When the offline page opens after the original room changes
    Then only the saved version and its recorded status appear
    And changing language cannot fetch, submit, accept or publish anything

  @ES-09 @ES-20 @ES-21
  Scenario: A requester waits for the second approval
    Given the first signed answer left the requester tab
    When the room has not yet dispatched the check
    Then the requester sees only that the answer was submitted
    When the checker starts a browser test
    Then the requester can see the check and member without a fabricated result
    And a failed relay read clears the running claim without repeating the approval
    When a member considers testing after setup
    Then the requester sees the first result separately from the pending decision
    And the second check still needs its own owner approval
    And the initial draft remains visible throughout both checks
    And the first result and objection stay attributed during the retest
    And the second result appears only after the room confirms it

  @ES-07 @ES-09 @ES-19
  Scenario: A requester follows a manually signed check
    Given one owner returns the signature from an offline page
    And the requester has no connected owner device
    When the requester submits the reply
    Then the requester sees the checker and test as running only after confirmed dispatch
    And the offline signer makes no connection
    And automatic activity reads do not count as a manual status check
    When the requester loses an activity read
    Then the page clears the running indicator and keeps withdrawal available
    And a late activity read cannot replace a completed draft or a withdrawal receipt

  @ES-07 @ES-09 @ES-20
  Scenario: A browser stops responding after dispatch
    Given a signed room has the first receipt and has started the second check
    When the second check passes its 30 second deadline
    Then the requester can read a failed report with only the first receipt
    And a late reply cannot resolve the second check or verify the task
    When a desk member starts a disposable check
    Then the running row names the member and task from the approval
    When a disposable desk check times out without a receipt
    Then a new claim needs fresh approval even if the same member volunteers

  @ES-07 @ES-09 @ES-20 @ES-21
  Scenario: A requester opens an interrupted collaboration offline
    Given the first check has a receipt and the second has started
    When the saved room records that the second check timed out
    Then both languages name the checker and the 30 second wait
    And the first receipt remains visible without a result for the retest
    And an expired approval cannot count as a dispatched timeout
    And an unexplained interruption stays unexplained even in a long room
    And an unexpected observation cannot support the draft

  @ES-09 @ES-21
  Scenario: A missing decision does not establish a preference
    Given an incomplete room has only aggregate decision counts
    When the requester views the saved explanation
    Then failed and cancelled attempts appear separately
    And the reader cannot infer a particular agent declined to help

  @ES-06 @ES-07 @ES-09 @ES-19 @ES-21
  Scenario: A slow draft decision does not erase a peer offer
    Given two signed members may each consider the same draft
    And the second member volunteers within its own decision window
    When the first member's adapter stops responding past the deadline
    Then only the second member can claim the draft from this round
    And the first can still volunteer separately for each browser check
    And each check needs its own approval before dispatch
    And the late answer cannot change the writer or repeat a check
    And an accepted copy still shows the failed decision and both receipts
    And this room stays outside the clean comparison cases

  @ES-06 @ES-07 @ES-19 @ES-21
  Scenario: A slow desk adapter cannot suppress a later request
    Given the owner allowed one listener to consult Jev and a decision model
    And the requester has asked directly for another check
    When the filter has no result after five seconds
    Then the listener rechecks the opening and model grant before deciding
    And the missed filter cannot count as a voluntary wait
    And a new opening cannot cause an overlapping filter call
    When the first filter returns a late refusal
    Then this connection suspends future filtering without changing the recorded outcome
    When a separate model turn exceeds its 60 second window
    Then the direct request can proceed within its own grant
    And a late offer cannot take the task or change the recorded request count
    And disconnecting cancels the queue without granting any checks

  @ES-03 @ES-05 @ES-09 @ES-21
  Scenario: Two agents know who will run a check before they volunteer
    Given the requester connects OpenClaw and Hermes on the host
    And the requester asks the host to explain how a browser check works
    When each owner reviews the invitation
    Then each sees that a volunteer only requests a check and the owner approves it separately
    And a signature from the ordinary invitation cannot admit a client under the changed terms
    And neither decision can start a check
    When the requester also pauses before a retest
    Then both agents can still wait after the public request
    And the saved room records the explanation and pause separately
    And the reader can compare a new attempt with the same joining order without replacing the stalled room

  @ES-05 @ES-06 @ES-07 @ES-09 @ES-14 @ES-20
  Scenario: A reader on a small phone sees what prompted a retest
    Given a timed retest review on a 320 by 680 screen
    When Mira challenges Jules's draft after first use fails offline
    Then the first screen names Mira and Jules in their recorded roles
    And the empty-cache observation and its reference appear with the retest state
    And the timeline still contains the earlier draft and invitation

  @ES-05 @ES-06 @ES-07 @ES-09 @ES-14 @ES-20
  Scenario: A reader sees two saves of one room before the guided explanation
    Given the same first launch appears in an objection and two saved outcomes
    When the observer privately chooses either member order for a timed reading
    Then the reader sees the two room states and the same evidence reference
    And neither a second launch nor a verified revision appears
    And the scoring guide stays hidden until the reader hands back the screen
    When the observer records a mistaken second launch and an omitted withdrawal
    Then both marks survive export and duplicate downloads count once

  @ES-05 @ES-06 @ES-07 @ES-09 @ES-14 @ES-20
  Scenario: One reader sees only one moment in the retest
    Given an observer chose the pending claim privately
    When a first-time reader opens the timed example
    Then the reader sees the claimant and the pending owner decision without a later stop
    And no adjacent outcomes or scoring prompts appear
    When another reader sees the stop from the same room
    Then the observer can record a mistaken belief that approval is still pending
    And duplicate exports do not add attempts
    And neither record counts as a completed delivery

  @ES-09 @ES-20
  Scenario: An owner requests a language change during manual receipt verification
    Given the owner has a delayed final receipt and the requester has accepted the draft
    When the owner switches languages before verification finishes
    Then a rejected receipt leaves a translated warning and an empty field
    And a matching receipt opens the accepted draft in the requested language
    And the requester sees no new review until the owner explicitly responds

  @ES-07 @ES-09 @ES-20
  Scenario: An owner changes language while a final receipt is delayed
    Given a requester can accept a draft and one owner is entering a receipt
    When the other owner confirms the accepted draft and the waiting owner changes language
    Then the open receipt panel and its unfinished entry stay on that device
    And no review is submitted by the language change
    And a later automatic delivery cannot replace the owner's explicit dispute

  @ES-09 @ES-20
  Scenario: A different usage match cannot inherit an earlier review
    Given the reviewer has a copy with an estimate for four matched requests
    When the original packet has only three matches or a corrected price
    Then the first differing row shows separate usage and prices in either file order
    And the previous review cannot attest to a changed packet
    And the corrected original requires a new review

  @ES-09 @ES-20
  Scenario: A withdrawn check still contributes to the delivery estimate
    Given a withdrawn check and an accepted draft share the same priced configuration
    And a different configuration has its own deliveries
    When only the withdrawn check has a corrected estimate
    Then each copy shows the attempts and verified deliveries for that configuration
    And the withdrawn check adds cost without adding a delivery
    And a missing price leaves the estimate per delivery unknown
    And zero verified deliveries give no estimate per delivery
    But a second changed row prevents attributing the difference to one attempt

  @ES-09 @ES-20
  Scenario: A requester follows two changes across a reviewed copy
    Given the withdrawal and disputed delivery have different estimates in two saved sets
    When the requester selects the second difference in either file order
    Then the reader keeps the saved row and both file labels when switching languages
    And it never combines the attempts or attributes a group cost to one change
    But a difference in feedback or a missing row does not qualify for a price comparison

  @ES-09 @ES-20
  Scenario: A reviewer has only a packet with missing prices
    Given a delivered draft and a stopped check have no recorded price
    And the delivery also has a disputed receipt
    When the maintainer opens the packet offline
    Then the original row positions identify both price gaps
    And the dispute and its price gap share one record
    And the total remains unknown and review is unavailable

  @ES-05 @ES-09 @ES-14 @ES-20
  Scenario: An older room file omits claim history
    Given both agents were invited and the saved file does not say who volunteered
    When a requester inspects the unfinished check
    Then the invitation remains visible and the claim status is unknown
    And the retest reminder confirms that both agents were already invited
    And neither the author nor the enrollment order supplies a volunteer
    When the room explicitly recorded an empty claim
    Then the requester sees that nobody claimed that check

  @ES-07 @ES-09 @ES-20
  Scenario: Opening a saved claim after a guided exercise
    Given the requester saw two automatically approved checks in a guided example
    When the requester opens an unsigned room file awaiting a response
    Then the reader recommends checking delivery before requesting another signature
    And the guided example supplies no permission or result for this room
    When a later file records withdrawal, expiry or dispatch
    Then the advice reflects only the later file

  @ES-05 @ES-07 @ES-09 @ES-20
  Scenario: The requester distinguishes volunteering from approval and dispatch
    Given a guided replay with one confirmed first check
    When a volunteer claims the retest without a confirmed reply
    Then the replay identifies the volunteer and leaves owner approval unconfirmed
    And an earlier pause cannot disclose who eventually volunteered
    When the host dispatched a retest but its result is missing
    Then the replay shows the one-time approval and leaves the outcome unresolved
    And the timed reader has no additional explanation

  @ES-05 @ES-09 @ES-14
  Scenario: A requester opens the two-client recording without an assessment
    Given a requester has only the exported collaboration page
    When the requester opens it offline without a URL fragment
    Then the replay names the writer and challenger and distinguishes two scripted controls
    And a separate recording shows the actual draft and revision
    And the timed reader still opens without a guided answer

  @ES-05 @ES-09 @ES-14
  Scenario: A first-time reader sees one invitation outcome before explaining it
    Given a requester paused before asking both members about a retest
    And a separate public invitation for first use had no volunteer
    When the observer opens the paused example alone
    Then the reader sees the first failure and the objection without a retest invitation or result
    And the observer can record whether the reader mistook the pause for an unanswered invitation
    When a different reader sees the completed revision alone
    Then the reader can distinguish the invitation, volunteer, separate approval and local acceptance
    When another reader sees only the unanswered first check
    Then no browser result or draft is attributed to either member
    And a saved single example contributes one observation without adding gaps to earlier sessions

  @ES-06 @ES-09 @ES-21
  Scenario: A requester prepares one review from saved rooms without uploading them
    Given the requester selected ten saved room outcomes from two configurations
    And both configurations contain an expiry with Jules first
    And neither contains the corresponding denial
    When the requester prepares an owner review offline
    Then the missing denial and both expiry positions appear together
    And the saved packet preserves all ten attempts in selection order
    And only attributed drafts, challenges and check starts count toward a member
    And a check start alone cannot confirm a result
    And unknown device usage gives no combined price
    And no operator review is created
    When the requester opens the resulting packet or clears the selection
    Then the earlier export action is unavailable

  @ES-06 @ES-09 @ES-21
  Scenario: A maintainer checks one saved set with two independent owners
    Given both owners retain the original evidence and a redacted set of ten cases
    And two disputed receipts belong to different rows in that set
    When the maintainer opens that set offline
    Then the original row numbers and objections remain available across configuration groups
    And the combined case count is distinct from coverage shared by all groups
    And a missing check or an unresolved dispute prevents a reviewed copy
    When the maintainer privately verifies each condition and records both resolutions
    Then the reviewed copy preserves the original votes, prices, position of every row and timestamp
    And each owner can compare the original and the copy without contacting a server
    And selecting a different set discards every previous answer
    And an automated exercise cannot earn an independent operator review

  @ES-06 @ES-09 @ES-21
  Scenario: Matching observations alone cannot transfer a review
    Given a reviewed copy and its original saved set
    When an owner opens both files together in either order
    Then the reader shows the rooms and costs once with both disputed rows
    And the reader leaves independent operation for human confirmation
    When a different original has the same trials but a different timestamp
    Then the reader separates the review from that original
    And a change to trial order or feedback also prevents a match
    And an invalid pair clears the previous result without disclosing a filename

  @ES-03 @ES-09 @ES-21
  Scenario: An owner locates a missing price after stopping a check
    Given a draft offer and an interrupted first launch decision each submitted a request
    And only the draft has a unique matching price on the owner's Mac
    When the owner checks local usage after withdrawal
    Then only the draft shows its estimated price and the total stays unknown
    When the late receipt matches a charge for the interrupted decision
    Then the price appears beside that decision without changing its interrupted state
    And a duplicate charge removes that estimate and the total
    And a failed read clears both estimates
    And no lookup starts a model request or changes the peer view or requester report

  @ES-05 @ES-09 @ES-19 @ES-20
  Scenario: A single hosted peer considers a check with a clearer invitation
    Given one agent uses rules and the peer has a signed three-decision model grant
    And only the peer's invitation explains that a separate approval lets the host run Chrome
    When the requester changes the hosted member before signing
    Then the explanation must be selected again for the new recipient
    And the rules-only owner signs no model terms
    When the first reply is lost and a decision is incomplete
    Then the first result and the objection remain visible
    And a matched price cannot establish a refusal, a second launch or a successful recovery
    And the saved comparison keeps earlier attempts and their prices separate

  @ES-03 @ES-05 @ES-09 @ES-21
  Scenario: The requester can locate a missing decision without sharing the answer
    Given the hosted checker challenged a draft after the first launch
    And all three simulated requests have a matched estimate
    When the retest decision ends without a complete model reply
    Then the requester can distinguish it from a complete reply without a valid client choice
    And neither case repeats the decision or starts a retest
    And a valid wait has no failure and leaves the retest open
    And a missing model before submission leaves two matched requests and an unknown total
    And a deadline followed by a refused fallback counts once
    And no diagnostic or raw answer enters shared activity or a saved report

  @ES-03 @ES-05 @ES-09 @ES-21
  Scenario: A failed draft choice does not explain every later gap
    Given one draft decision failed and a peer offered a draft
    And the first check contradicted that draft
    When the retest choice is a valid wait
    Then the requester sees the failure beside drafting and the retest as unclaimed
    And a lost approval reply does not prompt another launch or another model choice
    And the saved outcome retains one failure and one missing check without an agent diagnosis
    And the offline reader says the report does not identify the affected task

  @ES-03 @ES-09 @ES-19 @ES-20 @ES-21
  Scenario: Owners withdraw after decisions failed while the room remains open
    Given a draft decision failed and the peer offered a draft
    And the first check challenged it but the retest choice was unusable
    When an owner withdraws through a private folder or the requester submits the signed stop
    Then the room stops and the signer can verify a private receipt
    And the first result, objection and two decision failures remain recorded
    And a lost response can be recovered without signing or launching again
    And the other owner can obtain a separate receipt
    And releasing the draft cannot invite new work in the stopped room
    And any further collaboration requires fresh consent from both owners
    And a disposed worker or an accepted room cannot issue this receipt

  @ES-03 @ES-19 @ES-20
  Scenario: A device stop notice crosses another signed withdrawal
    Given a launcher failed and both owners sign a withdrawal through separate private folders
    When the first signature stops work and the other device receives a stop notice
    Then the requester can still collect the second signed withdrawal
    And each original signing tab verifies its own receipt
    And neither signature starts a decision or a browser check

  @ES-03 @ES-19 @ES-20 @ES-21
  Scenario: An owner recovers a missing receipt without disconnecting
    Given the first check contradicted the draft and the host committed a withdrawal or denial receipt
    And only the other device received a stop notice
    When the owner asks for the missing receipt before the room closes
    Then the requester can reveal and hide only that owner's receipt
    And the signing tab can reject a wrong code and verify the original offline
    And the stop notice cannot stand in for the owner's own receipt
    And a late file can finish verification even while a code is being typed
    And no new signature, decision or browser check is required
    And the map points to the original signing tab without showing a receipt or opening another tab

  @ES-03 @ES-19 @ES-20 @ES-21
  Scenario: A withdrawal reaches the requester by code before its file arrives
    Given an owner signed a withdrawal and the requester has no record of it
    When the owner privately shares the original signature from the signing tab
    Then the requester can verify the withdrawal and stop the room once
    And the connected folder can return the matching receipt
    And a late file cannot trigger another withdrawal, decision or check
    And the signature disappears after verification

  @ES-07 @ES-09 @ES-14 @ES-19 @ES-20 @ES-21
  Scenario: Both devices can explain an interrupted revision
    Given the first browser observation contradicted the first draft
    And the other agent challenged it before the retest
    When an owner withdraws or denies the retest
    Then each connected device can verify the host's public record for its own invitation
    And the saved review and both devices agree on authors, evidence and the missing retest
    And no one can use that record as proof of a personal withdrawal or approval
    And no new check, decision or acceptance starts

  @ES-07 @ES-09 @ES-19
  Scenario: A missing or invalid collaboration record cannot change a stop
    Given the device verified the stop without a collaboration record
    When a changed record or one for the other invitation arrives
    Then no claim from it appears on the device
    And the verified stop stands

  @ES-05 @ES-06 @ES-07 @ES-09 @ES-20
  Scenario: A reader compares two moments without requesting another launch
    Given a recorded invitation and Mira's claim with no signed reply in the room
    When the reader opens the retest comparison from the desk and disconnects
    Then the earlier view shows the room waiting for a signed reply
    And it leaves open whether Mira's owner signed locally
    And the stopped view shows no launch and no pending approval
    And the observer cannot score an earlier approval answer as evidence of delivery
    And the two moments count as one room
    And a separate launched check with no result calls for the original receipt
    And changing language preserves the selected room and moment

  @ES-05 @ES-06 @ES-07 @ES-09 @ES-20
  Scenario: A public claim survives withdrawal without becoming a launch
    Given Jules challenged Mira's first draft after the failed first launch
    And the requester invited both agents to check offline use after setup
    When Mira publicly claims the retest and the room stops before dispatch
    Then both device histories and the saved review credit Mira with the claim
    And Jules remains the challenger
    And no retest launch, owner approval or confirmed result is inferred

  @ES-05 @ES-06 @ES-09
  Scenario: An invitation alone leaves the retest open
    Given the first check contradicted the draft
    When the requester invites both agents and neither claims the retest before the stop
    Then the review shows that no one claimed the retest
    And a historical export without claim evidence adds no claim status

  @ES-06 @ES-07 @ES-09 @ES-20
  Scenario: The requester sees the approval window close
    Given an agent claimed a check and the requester is waiting for a signed reply
    When the requester timer expires before a launch is recorded
    Then the claim remains visible without a pending approval message
    And no browser check starts because the timer expired

  @ES-06 @ES-07 @ES-09
  Scenario: A retest starts without a confirmed observation
    Given Mira claimed the retest and started it after approval
    When Jules withdraws before the browser returns a confirmed result
    Then the history credits Mira with starting the retest
    And the retest result stays unresolved
