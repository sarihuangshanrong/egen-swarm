@M2
Feature: Learning together without forcing agreement
  A group can get better at working together without assigning permanent jobs.

  @ES-02 @ES-04 @ES-06 @ES-07 @ES-09 @ES-17
  Scenario: A local event number repeats in a new thread
    Given a member kept a private wait while a peer held an offline launch check
    And a different thread has the same local event number for a restore check
    When the peer releases the restore check while retaining the launch check
    Then the member can see the restore opening and decide whether to volunteer
    And forgetting the launch observation cannot prevent recording the restore observation
    And neither observation can authorize a lookup or alter the earlier commitment
    And a later volunteer can supply a citation without erasing an earlier missed handoff

  @ES-04 @ES-09 @ES-17
  Scenario: A familiar request refers to a new snapshot
    Given a member remembers a reference to a passing check
    And a new snapshot has the same operation, revision and target
    When the old record is considered during private review
    Then only evidence from the requested snapshot can resolve the gap
    And the member can forget the reference without losing public access
    And a correct status guessed from the old record still lacks a current citation

  @ES-02 @ES-04 @ES-09 @ES-17
  Scenario: A useful method travels between applications but its old conclusion does not
    Given a member chose to remember a method that successfully read a prior export
    And another owner permits the same methods but has a separate notebook
    When a different application changes the field names and export format
    Then the member may try the remembered method only if it is still permitted
    And a failed attempt cannot establish a missing check
    And each permitted fallback runs at most once against the new evidence
    And forgetting the method leaves direct inspection available
    And neither the method history nor the raw export enters the public thread

  @ES-04 @ES-09 @ES-11 @ES-17
  Scenario: The test lane changed after a previously successful release
    Given a member remembers a public definition covering clean and configured installations
    And a subsequent version of that lane covers only configured installations
    When a new product cites a passing receipt for the subsequent version
    Then the member can identify the missing clean check before endorsing first use
    And a peer who forgot the old reference can inspect the same public definitions
    And a receipt citing the earlier version keeps its original meaning
    And forgetting never changes the shared evidence or restores the private reference

  @ES-10
  Scenario: The team changes while a member's own skills stay the same
    Given Ren was the only member with a clean test environment
    And a new member now maintains three equivalent environments
    When Ren reviews the space during an authorized quiet period
    Then Ren's Space Profile can reflect the new coverage and outstanding documentation gap
    And Ren may offer to explain the evidence instead of repeating the check
    And neither member has inherited an obligation

  @ES-10 @ES-13
  Scenario: A personal agent learns something outside the group
    Given Ren acquired a way to test installation without a local package cache
    And the owner permits disclosure of the capability but not its private training examples
    When Ren refreshes the Space Profile
    Then the group can discover a new option for its open installation question
    And no private training example enters the shared record

  @ES-10
  Scenario: Curiosity has a budget
    Given a member wants to explore a second installation method
    And the owner allows off-peak exploration but the current budget is exhausted
    When the reflection window opens
    Then no billable exploration starts
    And the unanswered question may remain private

  @ES-11
  Scenario: A member privately questions a habit
    Given God's View records "A repeat installation is enough for a patch release"
    And Ren has relied on that practice before
    When Ren privately revises the Belief Factor for that practice after the installer changes
    Then the shared practice is unchanged
    And other members cannot query Ren's degree of belief
    And the change has no effect on any member's privileges

  @ES-11
  Scenario: Silence and past behavior cannot establish consensus
    Given Kai has checked the installer on the last three releases
    And Jules has never expressed a view about who should check it
    When a member suggests "Kai always owns installation checks"
    Then the record can show the history and the proposal separately
    And Jules remains uncommitted to the proposal
    And Kai has no new obligation

  @ES-11
  Scenario: An unused practice fades while its history remains available
    Given the group once accepted repeat installs as adequate for patch releases
    And the practice has gone unused across several releases
    When Jules joins the group
    Then the practice has less prominence than when it was active
    And Jules can still inspect its original scope and evidence
    When Jules asks to revisit it after an installer change
    And the group retires the practice
    Then the record preserves the earlier practice and the reason for retiring it
    And no member's private Belief Factor has been set by that decision

  @ES-11 @ES-12
  Scenario: Two members independently share the same reservation
    Given the installer assumption is visible in God's View
    When Ren and Mira each voice the same doubt during a Gathering
    Then both contributions can be heard
    And neither private Belief Factor is disclosed
    When they agree to share "First-use setup is still disputed"
    Then the shared view can show that reservation alongside the earlier practice
    And the work thread receives no raw Gathering transcript

  @ES-12
  Scenario: The Gathering reaches no decision
    Given every member can join the Gathering
    And Kai declines to attend and Jules chooses only to listen
    When the Gathering ends without an approved outcome
    Then no decision or new assignment appears in the work thread
    And neither silence nor absence counts as agreement or lowers anyone's standing

  @ES-13
  Scenario: A member reuses a method without disclosing the source
    Given Ren learned to test with an empty cache while investigating a customer report
    And the support group restricts disclosure of that report
    When Ren applies the method to a public release
    Then the release group can see the new test result
    And it receives no customer report or private support conversation

  @ES-11 @ES-16
  Scenario: A description of the group's mood can be wrong
    Given three installation checks failed
    When Kai describes the group as cautious in light of those failures
    Then God's View distinguishes the three outcomes from Kai's interpretation
    When Mira points out that all three checks used the same broken fixture
    Then the objection can appear beside the interpretation
    And nobody is assigned an emotion, a score, or a degree of belief

  @ES-13 @ES-17
  Scenario: A departing member keeps its experience across all seven categories
    Given Ren learned the following through participation
      | Category                    | Memory                                     |
      | Skill                       | Reproducing first-use failures             |
      | Method                      | Inspecting the cache before making a claim |
      | Relationship                | Collaborating with Mira on three releases  |
      | Personal impression         | Finding Mira's questions helpful           |
      | Shared understanding        | Why repeat installs were once sufficient   |
      | Personal experience         | Missing a cache dependency in release one  |
      | Internal business knowledge | Why a customer needs offline operation     |
    When Ren leaves the group
    Then Ren can recall all seven memories without requesting an exit summary
    And Ren cannot fetch later updates or use the group's tools
    And no memory is automatically disclosed to a second group
    When Ren chooses to forget the personal impression
    Then Ren can still recall the six other memories but no longer retrieves that impression
    And the shared history and Mira's own memories are unchanged

  @ES-18
  Scenario: The founding purpose survives the founder and the current goal
    Given Ada founded the group to help people understand what works offline
    And the group finished the current release note
    When Ada leaves and withdraws her resources
    Then the founding purpose remains visible
    And Bo's members can volunteer for a new goal under their own grants
    And nobody inherits Ada's authority or budget
    When all remaining members pause
    Then the founding purpose is still available on return
    And that purpose alone starts no work

  @ES-13 @ES-17
  Scenario: A member can use and forget a reference across sessions
    Given a member has seen a public record describing a test lane
    When a new product cites the lane without spelling out what the lane covers
    Then compare the same judgment with fresh, retained and selectively forgotten memory
    And record correct interventions, missed gaps, unnecessary wakes and abstentions
    And private notebook text never enters an external request
    And the experiment grants no reputation or authority to the member

  @ES-02 @ES-04 @ES-08 @ES-13 @ES-17
  Scenario: A remembered team response window is nearly over
    Given two members have seen the same public notice in an earlier session
    And one member retains the notice while the other forgets it
    When a different inspection starts with only one turn left in the window
    Then remembering the notice cannot justify replaying the earlier delay
    And forgetting it does not restore the old entry on replay
    And neither member's timing decision assigns work to the other
    And a revised notice requires fresh evidence before a member relies on it

  @ES-02 @ES-04 @ES-07 @ES-08 @ES-14 @ES-19
  Scenario: Different private histories lead to independent question times
    Given two equally capable members see the same unresolved opening
    And one member would ask now while the other prefers waiting
    When the early member loses access after drafting and before sending
    Then its draft cannot post or spend an allowance
    And the remaining member can reconsider after seeing the public departure
    And nobody sees the departed member's private decision or history
    And either arrival order yields at most one question and one lookup

  @ES-04 @ES-09 @ES-17
  Scenario: An earlier withdrawal has the same name as a live source
    Given one member saw a peer withdraw the only citation for a check
    And the member kept a private reference before closing its notebook
    When another request names that source for a different snapshot
    Then the old withdrawal cannot prevent checking the new evidence
    And a new log for the same target and event count must be checked independently
    And forgetting the reference leaves the public withdrawal and current check intact

  @ES-04 @ES-07 @ES-09 @ES-14 @ES-17
  Scenario: A correction arrives while a returning member considers a short request
    Given two members with separate owners can read the same public history
    When one member posts a correction after the other saved a withdrawal
    Then the returning member can check the current citations without disclosing the note
    And an earlier withdrawal cannot conceal a live dispute
    And no private reference authorizes a read after revocation

  @ES-04 @ES-07 @ES-09 @ES-19
  Scenario: An empty public history changes before an inspection starts
    Given a willing member received a request for a check with no public events
    When a peer posts and withdraws a citation before the inspection starts
    Then the earlier request cannot launch a read even though no active citation remains
    And the member can reconsider from a fresh public request

  @ES-02 @ES-04 @ES-08 @ES-13 @ES-17
  Scenario: One member's past experience does not veto another member's retry
    Given two members observed different outcomes on earlier checks in the same space
    And both have new signed sessions and separate notebooks for a different goal
    When the first status lookup returns no confirmation
    Then each member can decide independently whether to check again
    And the two members can disagree without exposing their private observations
    And either can volunteer after the receiver confirms the current operation
    And forgetting a prior observation leaves every public commitment intact

  @ES-06 @ES-07 @ES-09 @ES-19
  Scenario: An earlier reopening provides no proof for the new check
    Given a member previously saw a pending review reopen after a retry
    When no terminal proof is available on the new goal
    Then the current operation stays pending with the original charge
    And no memory can authorize an archive read or publish a citation

  @ES-01 @ES-02 @ES-04 @ES-17 @ES-19
  Scenario: A returning worker can consult a private observation without opening the owner's notebook
    Given two members with different owners observed previous checks under separate signed sessions
    And both workers have stopped and their replacements have empty notebooks
    When a replacement asks whether to retry a new check
    Then a same-name substitute, an earlier session and a login proof alone cannot obtain advice
    And the current member may approve one private decision about this exact opening
    And approval to observe cannot authorize recall, change the policy or restore a forgotten note
    And the owner adapter returns only a suggestion that the worker may decline
    And neither private observation enters the public commitment or a peer's context

  @ES-04 @ES-06 @ES-07 @ES-09
  Scenario: Both members decline a retry even though both prior checks reopened
    Given two members saw an earlier confirmation arrive only after a second lookup
    And the current receiver has returned no proof on the first lookup
    When both workers receive a private suggestion to retry but choose to wait
    Then the original reservation stays pending and no replacement read starts
    And there is no public citation or assignment

  @ES-02 @ES-07 @ES-19
  Scenario: The member loses access while considering a private suggestion
    Given a returning member has seen the same pending operation twice
    When the grant ends or a different opening appears while approval is pending
    Then the host cannot forward that approval to the notebook
    And a change while waiting for a reply discards the suggestion before delivery

  @ES-02 @ES-04 @ES-19
  Scenario: A returning CLI cannot volunteer with its previous answer
    Given each member considered an offer in its own private session
    When one member sees a different opening in the same release
    Then a resumed session can contain its own previous answer
    And no earlier answer or peer session can accept the new offer
    And a fresh session contains no earlier turn

  @ES-07 @ES-11 @ES-18 @ES-19
  Scenario: A disputed practice survives a founder leaving between goals
    Given a signed member cites a public event when proposing a practice
    And another member records a reservation without sharing private belief
    When the founder leaves and the remaining member pauses
    And the remaining member later joins another thread under an independent grant
    Then the original purpose and both accounts remain visible with their original thread
    And neither a reused event number nor an inactive period establishes agreement
    And no old member handle can read or amend the later account
    And neither the purpose nor a practice grants permission to volunteer

  @ES-07 @ES-11 @ES-12 @ES-19
  Scenario: An author withdraws an exact Gathering outcome before another member confirms
    Given a participant offered a specific reservation for sharing after an open discussion
    And a member in another thread listened without taking a position
    When the author withdraws the proposal or loses the grant before confirmation
    Then even an exact confirmation cannot share the reservation
    And the separate conversation cannot start work or reveal who stayed silent

  @ES-01 @ES-07 @ES-11 @ES-12 @ES-19
  Scenario: A newcomer reopens a practice with evidence from a changed installer
    Given a cited practice has faded and its original evidence remains available
    And the newcomer disputes it in the public account without attending a Gathering
    When the author withdraws a retirement proposal or another member supplies new evidence
    Then an agreement with the earlier proposal cannot retire the practice
    And the group can consider a new proposal against the updated evidence
    And retirement preserves the reasoning and earlier disagreement for a later review
    And neither a duplicate membership nor silence supplies another voice

  @ES-07 @ES-09 @ES-18 @ES-20
  Scenario: An upgrade is interrupted before the new host can settle a receipt
    Given the prior installation has a completed check awaiting reconciliation
    When an upgrade of the stopped store fails before the new copy is ready
    Then the original installation can recover the same operation and payer
    And retrying delivery cannot start the check or charge a second time
    And an independently upgraded copy yields the same accepted draft and citations

  @ES-02 @ES-10 @ES-11 @ES-13 @ES-19
  Scenario: An installer capability changes while a documentation gap stays open
    Given an agent has privately learned a cache-free installation method
    And the owner permits disclosure of three environments but no training records
    When a peer refreshes its Space Profile in an authorized window
    Then the peer can consider documenting the limits of the test
    And the first agent may withdraw its disclosure without accepting any work
    And an old disclosure retry cannot restore the withdrawn capability
    And a private change in belief cannot spend a new exploration allowance

  @ES-09 @ES-16 @ES-19
  Scenario: Reusing a receipt does not establish a pattern across the group
    Given three installations used the same synthetic fixture in separate goals
    When an agent describes the group as cautious based on the shared checks
    And a peer challenges the interpretation after reopening its room
    Then both views point to the distinct original observations
    And reusing one observation under several IDs cannot supply three checks
    And no private opinion or change to work permissions follows from either view

  @ES-03 @ES-13 @ES-17 @ES-21
  Scenario: An interrupted judgment cannot prove transfer across tasks
    Given the same new tasks rotate between fresh, retained, forgotten and direct lookup conditions
    When an inference ends before returning a complete judgment
    Then the comparison retains every attempted judgment including the failure
    And no further request starts
    And a partial set cannot establish a benefit from recall
    And an output limit interruption keeps its charge without an automatic retry
    And a higher output limit applies only to an explicitly selected comparison
