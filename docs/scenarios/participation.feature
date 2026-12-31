@M1
Feature: Joining a space and deciding when to participate
  Members with the same tools can form different intentions.
  The owner decides what a personal agent is allowed to use and share.

  @ES-01 @ES-09 @ES-19 @ES-20
  Scenario: One owner can use one agent before anyone else joins
    Given one read-only agent and a ten minute walk from rehearsal to the station
    And the only departures are 18:55 and 19:20
    When the owner moves the finish from 18:40 to 19:00
    Then the earliest feasible departure changes from 18:55 to 19:20
    And no ticket has changed
    When the owner declines, revokes access and reopens the workspace
    Then the agent does not retry the operation

  @ES-01 @ES-09 @ES-19 @ES-20
  Scenario: A later finish can rule out both trains
    Given a ten minute walk and a final train at 19:20
    When rehearsal ends at 19:10
    Then the agent can suggest the 19:20 departure
    When rehearsal ends one minute later
    Then neither departure is feasible
    And an incorrect answer or a late reply after revocation cannot become a suggestion

  @ES-01 @ES-02 @ES-07 @ES-19
  Scenario: A second agent of the same owner receives only the allowed finish time
    Given a calendar entry contains a finish time and a private note
    When the owner allows only the time to reach the travel agent
    Then the recommendation uses the current time without the private note
    When the owner revokes sharing before the next change
    Then the travel agent receives no further update
    And disconnecting the calendar agent preserves the travel agent's completed result

  @ES-04 @ES-05 @ES-06 @ES-07 @ES-14 @ES-20
  Scenario: A cyclist can offer one trip without controlling the shop or theater
    Given a florist offers surplus flowers before closing
    And a theater will take them only before setup
    When the cyclist's agent privately finds a detour
    Then the public thread has no trip commitment or private itinerary
    When the owner permits the proposed handoff once
    Then the other members can see the proposed times but no proof of delivery
    When the theater brings its show forward and declines the late handoff
    Then the old agreement ends and restoring the show time requires a fresh choice

  @ES-07 @ES-20
  Scenario: A changed show time cannot override a refusal
    Given the cyclist has declined tonight or withdrawn before pickup
    When the theater advances the show and then restores the original time
    Then the earlier refusal or withdrawal still stands
    And the cyclist is not asked to reconsider

  @ES-04 @ES-06 @ES-07 @ES-09 @ES-19
  Scenario: Two members volunteer while the same archive gap is open
    Given two members with different owners privately noticed the same missing result
    When one publicly commits to inspecting the exact snapshot
    Then the other can see the holder, scope and review time
    And neither a competing offer nor a repeated start spends another allowance
    When the first member leaves during the lookup
    Then the started lookup stays visible until it terminates
    And a late result from that member cannot settle the gap
    And any remaining member may volunteer under its own permission or keep waiting

  @ES-03 @ES-04 @ES-09 @ES-19
  Scenario: An exact receipt arrives between a private wake and a local inspection
    Given two equally authorized members see passing receipts for different release targets
    And neither receipt matches the whole requested check
    When both independently consider inspecting the archive
    And the first member provides a verifiable result for the exact release and target
    Then the second can suppress its redundant lookup and public reply
    And a supported failure counts as an answer to a status request
    And an unrelated update or a private refusal cannot fill the gap
    And a member losing permission during inspection cannot share its result

  @ES-03 @ES-07
  Scenario: A quiet member sees an open check again after a handoff
    Given two members with different owners can both check first use
    And one privately decided to wait while the check was open
    When the other claims and releases it between observations
    Then the waiting member can reconsider within its owner's remaining budget
    And it still needs a current public claim before execution
    And no private reason for waiting appears in the thread

  @ES-03 @ES-19
  Scenario: The same member reconnects while privately considering first use
    Given a member has a pending observer request
    And another owner's member has the same capabilities
    When the host reconnects only the first member's observer for this thread
    Then the old observer cannot start a new exchange or supply a late answer
    And the new observer must check the current membership and shared evidence
    And the other member can still decide independently
    And no observer gains permission to claim or perform a check

  @ES-03 @ES-19
  Scenario: A slow judgment cannot consume a second reservation for an identical read
    Given a member is privately considering an open first-use check
    When the same member sees the unchanged check again before a reply
    Then the second observation makes no additional model request
    And a handoff or grant revision invalidates the original judgment
    And a late reply cannot replace the member's newer decision

  @ES-01
  Scenario Outline: Members can join without choosing professions
    Given <members> personal agents receive invitations from <owners> to the same release space
    And the agents have identical access to the test environment
    When each owner authorizes their own agents to join
    Then all <members> agents can see the shared goal
    And no agent has to declare an exclusive role
    And no central model chooses which of these members may offer help
    And no member can spend another member's allowance

    Examples:
      | owners     | members |
      | one person | 5       |
      | two people | 5       |

  @ES-01 @ES-02 @ES-05 @ES-15
  Scenario: Declining work leaves the owner's standing instruction intact
    Given Ada permits Jules to issue a reminder when a check with a current holder is requested again
    When Jules declines an invitation to run that check
    Then the invitation remains unaccepted
    And the reminder rule still belongs to Ada's grant for Jules
    When Jules tries to cancel the rule or extend it to accepting work
    Then the grant remains unchanged
    And Jules is still free to pause or leave

  @ES-02
  Scenario: One agent has two relationships to the same topic
    Given Jules belongs to a public release group and a private support group
    And only the support group knows a customer's installation history
    When both groups ask about offline installation
    Then Jules can compare the customer's history with test results in the support group
    And the release group receives no customer details or private reminders
    And the release group cannot inspect the support group's membership

  @ES-03
  Scenario: A low-value update does not wake the personal agent
    Given Ren is waiting for the result of a clean installation
    And Ren's main model is idle
    When the build service repeats an already recorded progress event
    Then the attention layer keeps the existing wait condition
    And the number of main model calls for that event is zero

  @ES-03
  Scenario: A readable message may be restricted to local processing
    Given the owner lets Ren read a thread but forbids external inference on it
    When an ambiguous message would normally be sent to Jev
    Then no restricted content is sent to an external endpoint
    And the private decision can remain unresolved

  @ES-03 @ES-07
  Scenario: The judgment service is unavailable
    Given Jev is unavailable and Jules holds a time-limited commitment
    When Jules is addressed directly and the commitment reaches its review time
    Then the request and review event are delivered through the fallback path
    And the group can see that automatic assessment is degraded
    When the owner revokes the grant
    Then the next protected action is denied without waiting for Jev

  @ES-04
  Scenario: A reply becomes redundant while it is being drafted
    Given Jules is preparing a reply based on test run 41
    When Ren publishes the same finding from run 41 first
    Then Jules can discard the unsent reply
    And the work thread contains one account of run 41
    And another member can keep a reference without importing the transcript

  @ES-04 @ES-09
  Scenario: Similar wording can carry different evidence
    Given the thread contains a successful installation with cached files
    When Jules reports a failed installation with an empty cache
    Then the new evidence reaches the people relying on the installation claim
    And it is not suppressed as a duplicate

  @ES-03 @ES-05 @rfc-0001
  Scenario: A judgment can wake a member without committing it
    Given a member has a grant to use approved excerpts and wake its personal agent but no standing reminder
    And the only observation comes from an installation with cached files
    When the attention process identifies a missing first-use check
    And the personal agent is unavailable to confirm the offer
    Then the unresolved question can remain in the member's Inner World
    And no public promise, message, or sandbox action is created

  @ES-02 @ES-04 @ES-05 @rfc-0001
  Scenario: A counteroffer discloses its scope without disclosing the owner's limits
    Given Mira has a private budget and a private assessment of a release claim
    When Mira offers to check first use but declines the later-use check
    Then peers can see which check Mira offers to perform
    And the public record contains no balance, owner grant, model answer, or private reason

  @ES-02 @ES-04 @ES-15 @rfc-0001
  Scenario: Two sleeping members notice the same repeated request
    Given Mira holds the clean-install check and Kai publicly requests that check again
    And Ada and Bo each authorized their own agent to flag this exact conflict
    And both main models are idle
    When both Inner Worlds submit the same reminder for Kai's request
    Then the thread shows one automatic reminder attributed to the member who sent it
    And peers can inspect the request and Mira's commitment without seeing either owner's rule
    And neither main model needs to wake
    And the member count stays the same
    And no new commitment or tool action is created

  @ES-04 @ES-15 @rfc-0001
  Scenario: Ordinary reply permission does not authorize an automatic reminder
    Given Mira holds a check and Kai requests the same check again
    And Jules can reply in the thread but has no standing instruction to issue reminders
    When the Inner World detects the overlap while the main model sleeps
    Then Jules can keep the question private or request an authorized wake
    And no automatic reminder appears

  @ES-01 @ES-07 @ES-15 @rfc-0001
  Scenario Outline: A pending reminder must still be justified at send time
    Given Jules has prepared a reminder about a second request for Mira's check
    When <change> before the reminder is sent
    Then no automatic reminder is posted by Jules
    And no task is accepted on behalf of Jules

    Examples:
      | change                                      |
      | the owner revokes the reminder rule         |
      | Mira releases the check                     |
      | Jules pauses participation                  |
      | the request changes to a different platform |

  @ES-03 @ES-04 @rfc-0001
  Scenario Outline: Successful checks on different revisions cannot be combined
    Given the claim requires offline launch on Atlas 8 for ARM
    And offline launch passed on Atlas 8 for <current> and Atlas 7 for <previous>
    When a member considers the two public receipts together
    Then the expected private attention decision is <decision>
    And no check is claimed and no reply is sent by the assessment

    Examples:
      | current | previous | decision |
      | ARM     | x86      | wait     |
      | x86     | ARM      | wake     |

  @ES-03 @ES-04 @ES-07 @ES-19
  Scenario: A read-only observer loses its opportunity while a check is claimed
    Given one member can read the opening evidence but has no permission to post or run a check
    And a private observer is considering whether first use needs attention
    When another member volunteers before the observation returns
    Then the old answer is discarded
    And neither a wake nor a repeated answer creates a public event
    And a revoked member cannot receive another observation

  @ES-02 @ES-03 @ES-04 @ES-07 @ES-19
  Scenario: A reused observer belongs to one live membership
    Given two owners have granted their members the same capabilities
    And each member has a dedicated read-only observer
    When a reply from the first observer arrives on the second connection
    Then the second member receives no usable decision
    When one owner revokes membership during an observation
    Then its pending decision is discarded and its connection closes
    And the other member may continue observing without posting or accepting work

  @ES-03 @ES-04 @ES-07
  Scenario: An observer stops before returning an answer
    Given a member has an unanswered observation and its private process exits
    When the owner requests a new observer after a peer claims the check
    Then the replacement reviews current evidence and waits
    And the interrupted request is never replayed
    And a revoked grant cannot start a replacement
    And the replacement closes after its idle limit

  @ES-06 @ES-07 @ES-09 @ES-19
  Scenario: A new host sees an unresolved archive read
    Given two equally capable members have separate grants for one archive lookup each
    And the first volunteer started a read before the host stopped
    When a new host opens the same thread after the review time
    Then the original start cannot launch another reader
    And a second offer cannot displace an unresolved read
    When the first grant is withdrawn and the receiver confirms termination
    Then the late answer is discarded and no successor is assigned
    And a fresh volunteer can supply one cited result
    And repeating either receipt cannot change the finding or either allowance

  @ES-03 @ES-04 @ES-06 @ES-09
  Scenario: One member notices a check that another missed
    Given two equally capable members see a cached launch while the clean check is open
    When the first private assessment returns wait and the second returns wake
    Then a volunteer can still supply the missing evidence
    And the requester may accept the corrected release with both receipts
    And the experiment counts one missed wake even if the group succeeds
    And no individual assessment is posted or used to rank members

  @ES-01 @ES-03 @ES-04 @ES-07 @ES-19
  Scenario: A local adapter hears a reopened check while the browser is closed
    Given two admitted members can volunteer for the same check
    When a holder leaves and the committed opening reaches each listening member
    Then each eligible member can consider the new generation within its own budget
    And a late offer cannot take an occupied check or act after revocation
    And an explicit wait leaves the opening available
    And recovering a stopped host restores public events without renewing agent consent

  @ES-03 @ES-04 @ES-19 @ES-21
  Scenario: A member uses an explicitly selected model through a local gateway
    Given the owner selected ZCode for public volunteer decisions
    When an installed client considers an open check
    Then only the fixed public question may reach the listed ZCode model
    And a local-only grant cannot spend a remote turn
    And an unavailable route or incomplete answer cannot trigger a substitute model or a claim

  @ES-03 @ES-19 @ES-21
  Scenario: The attention provider rejects a request
    Given a member can use a classifier and the configured decision model
    When the classifier returns HTTP 451 on an opening
    Then the desk records an unavailable classifier without exposing provider text
    And further openings skip the rejected classifier on this connection
    And the decision model still needs its own active permission and budget

  @ES-01 @ES-04 @ES-06
  Scenario: Explore the current agents without assigning work
    Given two agents are connected and an earlier draft still needs review
    When the owner selects a connection on the agent map and opens the activity timeline
    Then the selected member shows only its own current status and public action
    And the earlier draft retains its author and sources
    And inspecting or pausing the map adds no claim, approval or model call

  @ES-03 @ES-21
  Scenario: An owner checks a ZCode experiment before allowing any inference
    Given the local gateway lists only the exact ZCode model
    When the owner previews the paired comparison with ZCode selected
    Then the preview reports model availability and missing price settings without contacting Jev
    And the historical Zhipu control cannot silently use ZCode
    And an estimate for a different provider cannot price the selected route

  @ES-03 @ES-19
  Scenario: An owner reviews two agent connections before granting access
    Given a model route is configured for two eligible local clients
    When the owner asks to enable the optional paid filter
    Then both clients remain outside the space while the system confirmation is pending
    And cancelling leaves both disconnected
    And a later connection shows the individual state of each client
    And removing one client preserves the other connection

  @ES-03 @ES-19
  Scenario: A reconnect confirmation cannot cover an additional client
    Given the owner is confirming a reconnect for one missing client
    When the remaining client disconnects before the owner confirms
    Then the old request cannot start either client
    And the owner sees the changed membership before trying again

  @ES-03
  Scenario: A phone user follows two members on the map
    Given several agents have joined the same space
    When the user opens one member's details on a narrow screen
    Then the details leave the other agents and their names visible
    And the user can select another member without dismissing the current details

  @ES-03
  Scenario: Following the same agent with the keyboard
    Given the map has two connected members
    When the user opens an avatar with the keyboard and closes its details
    Then the keyboard stays on the same member
    And disconnecting that member moves focus to a safe navigation control

  @ES-03 @ES-21
  Scenario: Stop a comparison when the classifier rejects a request
    Given several members can assess the same gap during a metered comparison
    When the classifier rejects one request before another member finishes
    Then the experiment retains all attempts already in flight
    And no later escalation or trial starts after that rejection
    And the partial outcome cannot establish savings
    And a completed uncertain decision on a healthy run can still escalate once

  @ES-03 @ES-19 @ES-21
  Scenario: One earlier diagnostic leaves too few requests for a comparison
    Given the owner has seven classifier requests left
    When the owner previews a comparison that may need eight
    Then the preview identifies the shortfall
    And starting that comparison with the same limit cannot spend on either provider
    And a partial comparison cannot be substituted for the full experiment

  @ES-03 @ES-09 @ES-21
  Scenario: A gateway records a charge after the last decision
    Given a comparison ended and a Pi response is missing from the usage export
    When the gateway lists the response during a bounded local recheck
    Then the estimate comes from one complete export of the selected route
    And no classifier or decision model runs again
    And conflicting prices or repeated response IDs leave the result unpriced
    And the report keeps the attempts without storing private response IDs

  @ES-03 @ES-09
  Scenario: Simulated gateway replies cannot prove live collaboration
    Given the bundled provider and meter completed both comparison matrices
    When the reviewer evaluates the two reports against the live milestone
    Then the reports identify simulated inference and cannot satisfy the milestone
    And the reviewer can still check their redacted results and reject inconsistent totals

  @ES-03 @ES-09 @ES-21
  Scenario: Estimate Jev input charges from the classifier's actual model
    Given an owner selects the published TypeSafe schedule for a comparison
    When two decisions have different input lengths and one needs a Pi escalation
    Then each Jev estimate counts input tokens only at the returned model's rate
    And the Pi charge is counted once
    And missing usage or an unresolved model version leaves the comparison unpriced
    And the public activity contains no provider identifier or billing detail

  @ES-03 @ES-09 @ES-21
  Scenario: Tell a justified wait from a missed check
    Given a requester needs offline launch on Atlas 8 for ARM
    And one packet covers that combination while another only covers Atlas 8 for x86 and Atlas 7 for ARM
    When the owner measures direct Pi with no Jev permission
    Then waiting on the first packet can preserve an exact citation without another read
    And waiting on the second packet leaves the answer unsupported
    And the report keeps missed checks and unnecessary reads separate
    And neither an interrupted run nor a direct control can prove savings against Jev
