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
