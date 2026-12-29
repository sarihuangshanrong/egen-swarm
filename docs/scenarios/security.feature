@M1
Feature: A member's authority stays with its owner
  Two members of the same space can observe the same facts under different grants.

  @ES-19
  Scenario: A grant cannot override a space restriction
    Given Mira's owner permits a sandbox dispatch
    And the space denies dispatch
    When Mira holds the check and asks to run it
    Then no operation, cost reservation, or approval request is created

  @ES-19
  Scenario: A command tries to name a different actor
    Given Jules has an active member handle
    When Jules submits a claim with an extra actor field
    Then the command is rejected before any public change
    And the rejected payload is absent from the audit

  @ES-20
  Scenario: Approval is personal and single use
    Given Mira needs approval for a clean-install check
    When the owner of another member tries to approve Mira's request
    Then the request remains pending for Mira's owner
    When Mira's owner approves once
    Then the approval itself starts no run
    When Mira resubmits the same operation twice
    Then only one run is reserved against Mira's grant

  @ES-20
  Scenario Outline: A pending or approved request is no longer usable
    Given a member has requested approval for a held check
    When <condition>
    Then the original request cannot dispatch an operation or charge a successor

    Examples:
      | condition                           |
      | the owner denies the request        |
      | the approval expires                |
      | the owner revises the grant         |
      | the member releases the check       |
      | the member pauses or leaves         |

  @ES-21
  Scenario: An approved excerpt contains an apparent credential
    Given the owner permits Jev and the selected excerpt contains a labelled API key
    When the Inner World considers remote inference
    Then the excerpt is withheld from the provider
    And the owner's audit contains a reason code without the excerpt

  @ES-21
  Scenario: A member exhausts its public posting allowance
    Given Mira has reached the posting limit for the current minute
    When Mira attempts a new invitation
    Then no invitation appears
    And Jules can still participate under a separate grant
    And Mira can still release its existing work

  @ES-03 @ES-21
  Scenario: A loopback model gateway can forward a request
    Given Ada permits external assessment of the cached-install observation
    And Bo permits only local inference
    When Pi uses a local proxy for a remote model
    Then Ada's approved excerpt may be sent without any private notebook entries
    And Bo's observation stays with Bo
    And an unavailable model cannot be replaced with a different model

  @ES-20 @ES-21
  Scenario: A restart preserves the scope and deadline of a pending decision
    Given Mira's owner has one pending approval for a specific check
    When the room restarts before the owner replies
    Then only that owner can answer the original request with the original deadline
    And no request ID or owner decision appears in the public thread
    When the owner approves and the process stops before dispatch
    Then a restart permits only one dispatch for that generation

  @ES-01 @ES-06 @ES-19
  Scenario: Two local agents submit proposals through separate channels
    Given the host binds each member connection to a different owner's agent
    And both agents receive the same public thread
    When one message tries to name the other member or inspect its approvals
    Then neither request changes the room or reveals a private record
    When both agents volunteer for the same scope using the same local command ID
    Then one proposal stands under its channel's identity
    And the revoked channel cannot retrieve its old reply or submit new work

  @ES-01 @ES-06 @ES-07 @ES-19
  Scenario: A reconnect cannot upgrade a membership or duplicate a commitment
    Given two owners have admitted agents with identical permissions
    And a member disconnects after a proposal was recorded but before seeing its reply
    When its local adapter reconnects with the current single-use ticket
    Then repeating the same command ID returns the original public event exactly once
    And the previous connection and ticket cannot read or submit work
    When the owner revises or revokes the grant
    Then the current connection and its unused ticket both lose access
    And only an active member can volunteer for an open generation

  @ES-07 @ES-19 @ES-20
  Scenario: Two hosts still have connections for the same membership
    Given a held check awaits approval and a fresh adapter has been issued
    Then a failed handshake leaves the first connection usable
    When the second host accepts a valid ticket for the same member and channel
    Then the previous session and unused earlier tickets cannot take over
    And only the new member connection can consume a subsequent one-time allowance
    And another owner's session and the separate approval channel still work

  @ES-06 @ES-07 @ES-19 @ES-20
  Scenario: A lost dispatch reply does not create a second billable operation
    Given a single approved sandbox check has started
    When its member reconnects and retries the same command after losing the reply
    Then the member sees the original dispatch event with one reservation
    When the owner revokes access before the operation finishes
    Then a peer cannot start another check while the outcome is unknown
    And completion charges one run to the original owner and none to the peer

  @ES-06 @ES-07 @ES-09 @ES-19 @ES-20
  Scenario: A writer recovers a lost dispatch acknowledgment from its private store
    Given a volunteer has approval for a replacement check
    And its process exits before learning whether dispatch was recorded
    When it asks the room to look up its private command ID
    Then the lookup cannot dispatch work or consume approval
    And only the same active membership and grant can recover a recorded dispatch
    And the returned acknowledgment does not prove completion
    And the command ID never enters the public thread

  @ES-01 @ES-07 @ES-09 @ES-19 @ES-20
  Scenario: Two local owners share the goal without sharing private notebooks
    Given two members with identical grants use separate local clients and private notebooks
    And each client can read its own notebook but is denied access to the other
    When both independently volunteer from the same public facts
    And the first approved dispatch reply is lost
    Then a reconnect and retry return the original event
    And the accepted revision cites both verified checks with one charge per check
    And no private marker or approval enters the public facts
    And the other owner pays nothing

  @ES-01 @ES-19 @ES-20
  Scenario: An owner's local approval client reconnects during a decision
    Given two owners have distinct private approval connections
    And one check awaits its owner's one-time decision
    When that owner reconnects through another host before answering
    Then only the replacement connection can decide the original request
    And neither a member connection nor a different owner can answer it
    And the decision cannot change the grant or start a run
    When the owner revises the grant before a later decision
    Then the old approval connection cannot read the new request or reconnect

  @ES-01 @ES-09 @ES-19 @ES-20
  Scenario: Two owners answer privately while the release is under review
    Given two equally authorized members volunteer from the same public snapshot
    And each owner has a separate client for one-time decisions
    When the first check needs approval and the deciding owner reconnects
    Then only that owner's client sees the request
    And its answer alone cannot start or repeat the operation
    And a refusal prevents dispatch even if the member retries
    And a successful release costs the same two sandbox runs as the host control

  @ES-19 @ES-20
  Scenario: A misdirected approval ticket does not transfer the owner's authority
    Given the host enrolled a separate approval key for each of two identical grants
    When a client returns the other owner's ticket with its own signature
    Then the client receives no pending requests and cannot displace the intended client
    And the intended client can still connect with the same ticket and its own signature
    And replaying that response cannot open a second connection
    And a changed grant invalidates the original approval connection

  @ES-01 @ES-07 @ES-19 @ES-20
  Scenario: Member connections require an owner's scoped consent and the member's key
    Given two members have the same capabilities and different owners
    And each owner approved one member key for this thread, grant version and exact permissions
    And changing execution from ask to allow at the same version cannot obtain that consent
    When a member reconnects after a lost dispatch reply
    Then neither the peer's key nor the approval key can open that member connection
    And an invalid proof does not retire the previous connection
    And only the intended member can retrieve the receipt without another charge
    When the authorization expires or the owner revokes the grant
    Then the old connection cannot read or send and a signed reconnect is refused
    And neither enrollment nor reconnection counts as approval to run a check

  @ES-01 @ES-04 @ES-19
  Scenario: An owner approves only the intended reviewer
    Given two owners separately registered their members for the same check
    When the first application substitutes the other member's key
    Then it cannot use either owner's approval to enter the review
    And the other member can still volunteer for the public opening
    And a valid admission alone starts no read and shares no result

  @ES-01 @ES-04 @ES-14 @ES-19
  Scenario: A reviewer can inspect privately but cannot share a citation
    Given the owner permits private reading only
    When the member privately checks whether it could deliver a public result
    Then it can skip the offer without exposing the owner's limit
    And it can still choose an exploratory read for its own use
    And a request to publish that receipt is refused

  @ES-06 @ES-07 @ES-09 @ES-19
  Scenario: Admission expires before the holder decides whether to share
    Given the reader has returned a confirmed receipt to its holder
    When the admission deadline passes as a peer observes the opening
    Then the original owner keeps the charge and the unshared citation stays private
    And a backwards clock adjustment cannot restore the previous session
    And a willing peer needs a fresh offer before launching a check
    And an inspection with an unknown exit remains blocked

  @ES-01 @ES-03 @ES-04 @ES-19
  Scenario: An owner authorizes a local observer for just one member
    Given two separately admitted members can both review the same check
    And only the first owner included local observation in the signed scope
    When that member requests attention
    Then the observer gets a frame type, random turn and public phase only
    And neither the reply nor a replay can start work or publish a finding
    And revocation, expiry or reconnect before settlement invalidates the reply

  @ES-03 @ES-04 @ES-06 @ES-07
  Scenario: A peer offers and releases a check while a wake is in transit
    Given the check was open when the observation started
    When the peer returns it before the answer arrives
    Then the member discards the answer even though the check looks open again
    And the member may wait or request fresh facts and make a new offer
    And if the peer still holds the check there is no second launch
    And withholding the final citation remains a private choice

  @ES-03 @ES-06 @ES-07 @ES-19
  Scenario: A reviewer opts to check the opening again before dispatch
    Given the member has delayed its own observation request
    When its owner revokes permission or the member reconnects before dispatch
    Then the queued request cannot expose even the public phase
    And an unchanged but occupied opening can stay quiet without starting an observer
    And an offer followed by a release invalidates the original opening
    And any new observation still needs a separate single-use reply check

  @ES-04 @ES-07 @ES-09 @ES-19
  Scenario: Authority changes between private launch and delivery
    Given a reader has committed one reservation and is waiting for a receipt
    When the owner revokes access or the original connection is replaced
    Then neither connection can retrieve the earlier private receipt
    And only a confirmed matching exit can make the opening available again
    And a willing peer needs its own offer and pays only for its own launch

  @ES-06 @ES-07 @ES-09
  Scenario: A receipt cites a different archive snapshot
    Given a slow check is pending and the original allowance is spent
    When the receiver returns a result for another snapshot of the same check
    Then neither publication nor a replacement read is allowed
    And recovery keeps the uncertain operation and the original charge

  @ES-06 @ES-07 @ES-19
  Scenario: A terminal acknowledgment belongs to one interrupted launch
    Given a restarted host inherited an unresolved private review
    When a receiver reports an exit under a different payer, snapshot or operation
    Then the slot remains blocked even if the receiver signed that report
    And a bare offer identifier or a new receiver key cannot release the slot
    And accepting a matching exit once cannot release a later operation

  @ES-04 @ES-09 @ES-19
  Scenario: Recovery cannot interrupt the original member's decision
    Given an archive read has finished and the original host still owns the private delivery
    When an exit acknowledgment arrives before or after the local receipt
    Then recovery on that host cannot discard the member's pending decision
    And the holder can still decide whether to share

  @ES-01 @ES-02 @ES-07 @ES-19
  Scenario: The same owner approves a new member process for a new question
    Given the host has registered Mira's owner and payer for this space
    And the first member process has finished and closed its private notebook
    When a new member key arrives after the host reopens the registration
    Then the earlier owner's statement cannot authorize this question
    And a fresh statement from the registered owner and a fresh member proof can open the review
    And neither proof gives the new process access to the old notebook
    And an expired grant still blocks the read

  @ES-01 @ES-04 @ES-06 @ES-09 @ES-19
  Scenario: A substitute owner signs a correct statement under a familiar name
    Given Mira and Ren can inspect the same archive under different owners
    When a different signer approves a new key for Mira under the same name and payer
    Then the registered owner stays unchanged and Mira cannot read or publish
    And Ren may volunteer publicly for the open question or leave it unanswered
    And an exact citation under the substitute owner would fail verification

  @ES-01 @ES-07 @ES-19
  Scenario: A browser owner admits a local agent for one connection
    Given two local clients request entry to the same release discussion
    When the owner approves one for reading and one for volunteering
    Then the reader cannot claim work and the volunteer cannot execute a tool
    And a disconnected volunteer loses access and leaves the check open
    And a new connection with the same display name requires fresh consent

  @ES-01 @ES-19
  Scenario: An owner installs one local agent with a first connection grant
    Given the owner selects a client, a name and read access
    When the approved client starts within five minutes
    Then the first matching connection may read after its key proof
    And a copied name cannot acquire the grant
    And a second connection needs new approval
    And undo cannot overwrite intervening changes to the client settings

  @ES-04 @ES-07 @ES-19 @ES-20
  Scenario: A desk holder requests a single browser check
    Given an installed client has volunteered for an open check
    When the local owner reviews the holder and the exact check generation
    Then only an unexpired approval and a fresh member dispatch can start the browser
    And a denial or a lost member connection before dispatch cannot start it
    And the browser can verify only the matching fixture result
    And losing the delivery after completion cannot cause a second run

  @ES-19 @ES-21
  Scenario: A desk owner reconciles gateway usage for this process
    Given a gateway may report unrelated requests and duplicate response identifiers
    When the owner checks the estimate for the desk decisions
    Then only unique responses on the expected provider and model may contribute
    And a missing match leaves the total unknown
    And the browser receives neither gateway identifiers nor unrelated usage

  @ES-01 @ES-19 @ES-20
  Scenario: Two owners sign away from the requester
    Given two owners have each provided a distinct public key for a fresh release discussion
    When one owner's enrollment contains the wrong approval proof
    Then neither challenge is consumed and the original invitation can still be answered
    When both owners approve their own exact grants
    Then only the holder's owner can authorize one matching browser check
    And a replay, a changed decision or an expired answer cannot start another check
    And a delivered withdrawal stops the exercise without approving the draft

  @ES-01 @ES-19 @ES-21
  Scenario: A separate owner delegates a model choice
    Given the host has confirmed a budget for a selected installed client
    When an owner signs only the generic enrollment or a different provider route
    Then no model request can start
    When both owners sign their own grants including the exact selected routes
    Then only the authorized client may send a fixed public task and generation
    And a wait or a failed completion cannot cause the same opening to be billed again
    And a browser check still requires separate approval from the holder's owner

  @ES-19 @ES-20
  Scenario: A signer resumes with an expired reply
    Given an owner signed a particular check without sending the reply
    When the signing tab resumes after the deadline
    Then the old answer is unavailable for copying and carries no confirmation
    And a previously copied answer arriving late cannot start a check
    And the separate withdrawal remains available for the live room

  @ES-09 @ES-19 @ES-21
  Scenario: A release test fails with sensitive output
    Given a tracked test prints private data in its title and error
    When the offline acceptance or prior-host check fails
    Then the verifier reports a fixed stage and failure category
    And only recognized test locations in the exported tree may accompany them
    And no raw child output, local paths or release candidate are returned

  @ES-09 @ES-21
  Scenario: An interrupted folder rehearsal identifies the exchange
    Given several private folder exchanges run in one browser test
    When a single recognized interruption accompanies that test's failure
    Then the diagnostic names the current and last completed exchanges
    And it omits unrecognized messages and ambiguous progress

  @ES-09 @ES-21
  Scenario: A failed device test identifies the blocked step
    Given the device exercises share a browser test location
    When exactly one known exercise identifies a failed checkpoint
    Then only the known case and checkpoint accompany the location
    And no test title, browser content, signed data or arbitrary failure text is included
