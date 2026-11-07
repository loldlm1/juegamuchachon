# Faster verification and bounded diagnosis discussion

> **Historical discussion, superseded for closure:** The [final owner decision](backend-only-phaser-amendment.md#final-owner-disposition) retires the old Canvas timing/envelope qualification and comparative total-resolution proof throughout this document, including earlier rounds. Keep useful separated backend/framework diagnosis and bounded investigation practices; do not revive the retired pilot as a required follow-up. Historical failures and unproved improvement remain unchanged.

Status: owner-selected `mattpocock-skills:grill-with-docs` discussion complete. Rounds 1–3 accepted, including the explicit Impulso response-definition amendment, measured pilot acceptance and continuation through the existing backend PR. The owner answered “Yes” to Q11, confirming the shared understanding and closing the discussion on 2026-11-07. This is an agreed amendment brief for the existing specification 97, ticket 107 and PR110; another specification/ticket hierarchy is not required. The owner subsequently authorized adding the follow-up and continuing the current story/tickets: “if so then go ahead”. Resumed execution is tracked in the existing [record](../work/spec-97.md). The discussion itself used only source/document and lightweight read-only hardware inspection; no tests, benchmarks, services, capture tooling, staging or deployment ran during that discussion.

## Owner's stated intent

- Make faster approaches to debugging and verification an effective, repeatable part of this project.
- Preserve useful work for current and future games and platform features.
- Demonstrate that the approaches detect bugs, reduce the time to a verified product fix and help resolve the current problem.

The owner accepted the delivery boundary, evidence principles, reuse policy, pilot categories, verification tiers, hardware-aware comparisons, Impulso response definition, pilot acceptance and integration packaging below. The amendment checklist and bounded pilot protocol will carry these decisions into the current work. No numerical speedup or hardware cause is assumed.

## Verified starting facts

- The approved [testing decisions](../specs/backend-alignment-and-culebreo-tuning.md#testing-decisions) already select real PostgreSQL HTTP/LiveView/Channel journeys as the primary boundary, complementary browser journeys and narrow geometry tests for otherwise inaccessible cases. This follow-up starts from those settled choices.
- [GameFixtures.Clock](../../test/support/game_fixtures.ex) and [GameRuntime.Clock](../../lib/juegamuchachon/game_runtime/clock.ex) already permit controlled server simulation time and manual authoritative advancement. Platform UTC and browser clocks are separate. Clock control does not virtualize database locking or message scheduling.
- [Snake.tick](../../lib/juegamuchachon/games/snake.ex) integrates every intervening simulation tick when time advances. A deadline jump omits new intermediate controls, transport, rendering and observations; it does not simply skip physics integration. Tests must match the claim being made.
- Existing Impulso, coiling, contact, reconnect, result and settlement journeys, numerical Práctica parity fixtures and browser control tests offer reusable seams. Integrated tests and worker-only historical evidence must remain distinguished.
- Recorded focused product RED/GREEN commands include1.5–12.2s cases. Broader persisted selections include73.8–116.7s cases, and completed natural resource windows take approximately302s each. Setup, analysis, review and tooling-repair time were not completely attributed, so there is no defensible overall speedup percentage yet. See [retained evidence](../work/spec97/issue-107-off-source-fixes.md), [accepted checks](../work/spec97/merge-108.md) and [resource comparison](../work/spec97/issue-107-display-resource-pair.md).
- Exact-original27/31 and current29/31 resource comparisons both retain failures. Shared-host contention is plausible; current evidence does not isolate hardware as their cause.
- Read-only host inventory on2026-11-07 at11:52UTC identifies an AMD A8-3850 APU,4physical/4logical CPUs with affinity0–3,6.76GiB kernel-visible RAM,and Radeon HD6550D using the `radeon` kernel driver. No finite CPU/memory quota was observed in this process's readable cgroup hierarchy. Installed DIMM capacity,actual browser renderer/acceleration and current PostgreSQL container limits were not established. These observations are environment facts,not a benchmark or proof of historical slowdown. Detailed source/commands are retained in the private planning inventory;no identifiers,credentials or processes were changed.
- [ADR0013](../adr/0013-bounded-game-incidents-independent-of-gameplay.md) already separates bounded diagnostic reporting from gameplay and excludes exhaustive production replay/new dashboards. [Game integration guidance](../agents/games.md) requires incremental reuse and game-specific workloads and targets.

## Working distinctions

Functional correctness covers the rules and observable outcomes exercised by a test. Performance covers actual timing and resource use under a declared environment/workload. Diagnosis identifies or narrows a cause. An observed failure, a verified cause, an instrumented experiment and a product fix are different results.

These are engineering distinctions for this discussion, not additions to the product glossary. The existing glossary's Incidencia de juego already distinguishes observation from established cause. No new product term is needed; the accepted verification architecture is recorded in [ADR0014](../adr/0014-layered-verification-and-execution-environments.md).

## Round1: accepted decisions

Source: owner answeredQ1–Q3“Yes”and Q4“Yes,but stopping means you will be using a better lightweight approach to solve the issue,not just stopping the whole task”.

1. **Delivery boundary.** Deliver a reusable verification workflow demonstrated on current Culebreo/#107 problems,with measured reproduction and verified fixes for confirmed defects. Preserve existing backend scope/work. A new generic testing platform is not the goal. This discussion does not itself resume implementation.
2. **Evidence of improvement.** Compare the same frozen cases using existing and proposed checks;include known regressions and independent/held-out cases. Record misses,false alarms and total time to a verified product fix. Separate setup,execution,analysis,review and repeat attempts;derive numerical targets from the pilot baseline.
3. **Reuse versus sunk cost.** Retain historical evidence and useful existing primitives,archive experiments safely,and promote tooling where the pilot demonstrates value. Finishing the unfinished custom capture system is not automatically a prerequisite.
4. **Change unproductive approaches.** After30minutes or two consecutive tooling-repair cycles without new product evidence,stop expanding that diagnostic approach,record the hypothesis/result briefly and continue the authorized task using the smallest adequate alternative. Do not abandon the task,declare success or require routine reauthorization merely because this threshold was reached. Do not reset the budget by changing agents or renaming the same investigation. A genuine missing owner decision,access limitation or safety boundary can still require a concise blocker report;missing evidence never becomes PASS.

## Compatibility with the selected Matt/ECC workflow

The owner asked whether these decisions fit the existing hybrid. They do: the installed `workflow/execute.md` contract remains authoritative. This follow-up changes the selection,scope and escalation of verification,not the ownership or quality requirements.

- Matt owns discussion/domain documentation and,when explicitly selected,specification/tickets/implementation coordination and final Standards/Spec review. No stages are automatically chained by this discussion.
- ECC remains the sole implementation RED/GREEN/refactor provider,with relevant debugging,security and executable verification. Delegated Matt TDD remains replaced;extra checkpoint commits remain opt-in.
- A lighter reproducer must test the actual promised behavior at the existing appropriate seam. It cannot replace financial/authorization integration with mocks,claim rendering performance from virtual time,or waive required final evidence.
- Routine changes of diagnostic approach remain autonomous within approved scope. They do not restart planning or add permission requests for every test. Material scope/acceptance changes remain explicit decisions.
- Existing records,immutable review baseline,PR ownership,coverage/checks and separate merge/deployment authorization remain intact.

## Round2: accepted decisions

Source: owner answeredQ5–Q6“Yes”and Q7“Yes”,adding that execution currently uses this machine and will later move to more powerful machines;the executing hardware must be known when assessing slowdown.

5. **Pilot cases.** Use retained-paid-credit Impulso/response classification,terminal input/reply/close ordering,and one frame-cadence or snapshot-age failure,plus an independently chosen coiling/contact check. This exercises functional,transport and performance diagnosis rather than measuring tooling alone. Reproduce/explain selected failures and fix confirmed defects. Pilot selection did not settle the Impulso response definition; that separate amendment was subsequently approved in Q8 below. Final quality evidence remains required.
6. **Verification triggers.** Use controlled simulation and real database/Channel checks for routine functional work;short real-browser cases for control/rendering/worker boundaries;full-duration native matches at defined milestones or when sustained performance/lifecycle claims require them,after cheaper checks pass. Final required evidence remains distinct from the debugging loop. Future games retain their own durations,workloads and targets.
7. **Machine/environment treatment.** Record hardware and effective execution limits for every run,including separate browser/test-driver/server/database roles when they differ. Include CPU/affinity/quota,RAM/limits,GPU and actual rendering backend when measured,OS/browser/runtime versions,concurrency/background load,code/workload revision and timing variability. Compare like-for-like within an environment;establish a separate prospective baseline after moving to stronger hardware. Preserve older results and failures. Neither a detected GPU nor a faster new machine proves that the browser used acceleration or that a software defect was fixed. Existing absolute performance caps and supported-device acceptance are not silently redefined. See [ADR0014](../adr/0014-layered-verification-and-execution-environments.md).

## Round3: accepted decisions

The later [backend-only owner amendment](backend-only-phaser-amendment.md#final-owner-disposition) freezes raw Canvas work and explicitly retires the old timing/envelope qualification and Q9 comparative-speed proof for closure. Backend and future framework/game diagnosis remain separate. The original decisions below are preserved as history; no historical failure or unproved improvement becomes PASS.

Source: owner answered “Q8. yes / Q9. Yes / Q10. Yes”. These answers approve the three decisions below; they do not restart the paused implementation.

8. **Impulso response amendment.** Replace the new-score-drop-plus-pixel conjunction with the first pixel-proved response corresponding to authoritatively paid Impulso, including already-paid credit. Preserve **884ms maximum, 808.450ms mean and at least two qualified samples**, retain the old metric and every historical failure, and require fresh matched native original/candidate verification. Preserve accepted-command attribution, own-player/newer-state/visibility/death/protection/lifecycle guards and financial authority. A draw call or client-only boost flag is insufficient; this measures observed Canvas content, not physical display latency. Fast functional checks verify credit/availability separately. The definition is approved, but no implementation, fresh native qualification or historical reclassification occurred. This resolves the definition question in the [earlier proposal](../work/spec97/issue-107-visible-gate-proposal.md); its detailed capture implementation remains a proposal.
9. **Pilot acceptance.** Acceptance requires detection of every selected critical defect, independent-case evaluation, no false PASS for unavailable evidence and a measured reduction in total time to a verified resolution beyond ordinary variation. Report misses, false alarms and scope limits. Freeze the comparison cases/protocol before changing the method; derive practical layer budgets from measured baseline rather than claim an unsupported percentage. If the pilot does not demonstrate improvement, adjust the lightweight approach within the agreed diagnostic rule. A passing functional reproducer alone cannot establish a native performance fix.
10. **Durable delivery and integration.** Deliver executable commands/scenario examples and a small project verification guide referenced by agent guidance. Reuse proven helpers incrementally for later games/platform features. Continue the existing backend integration through [PR110](https://github.com/loldlm1/juegamuchachon/pull/110) with explicit follow-up scope; preserve accepted work, original history, the immutable review baseline and specification 97's outstanding acceptance/closure requirements. Matt/ECC ownership and separate merge/deployment limits remain intact. Q10 mentioned separate specification/tickets only when explicitly selected; it did not make them mandatory.

Exact comparison repetitions, treatment of timing variation, practical layer budgets and implementation task details belong in the amendment's bounded baseline protocol. They must preserve these acceptance decisions and the same declared proof scope; they are not claims of measured improvement now. Q11 confirmed the shared understanding and closed the discussion. The owner's subsequent reminder that this follows the current story/PR corrects the assistant's unnecessary recommendation to require `to-spec` and `to-tickets`.

## Amendment checklist for the current work

This consolidates the already accepted decisions without adding behavior or reopening approval. Link the checklist from the existing #107/#97 and PR110 when work resumes; retain the current execution record. This is unfinished implementation under `workflow/execute.md`, not post-readiness QA. A separate specification or issue is optional if a later request needs independent scope.

- [ ] Freeze the selected Impulso, terminal-ordering, frame-cadence or snapshot-age cases and independent coiling/contact case, with independent expected outcomes and a bounded comparison protocol covering repetitions, timing variation and total-resolution-time attribution.
- [ ] Reuse controlled simulation and real PostgreSQL/HTTP/LiveView/Channel journeys, adding short native browser checks for browser-specific claims; retain full-duration workloads for the required sustained claims and final qualification.
- [ ] Implement the accepted Impulso response definition with ECC RED/GREEN, unchanged numerical limits, separately retained old output and fresh matched native verification; preserve all other quality and financial requirements.
- [ ] Reproduce selected failures, fix confirmed defects and verify outcomes. Apply the agreed 30-minute/two-repair-cycle rule by continuing with a smaller adequate approach; unfinished custom capture tooling is not automatically a prerequisite.
- [ ] Measure detection, misses/false alarms and total time to verified resolution against comparable declared workloads, recording actual hardware, effective limits and runtime context by execution role. Report unproven causes or improvement honestly.
- [ ] Deliver reusable commands, scenarios and concise project guidance with the existing work; carry the results into #109's final frontend handoff without duplicating history or bypassing its dependencies.

## Preserved boundaries

Existing financial/security guarantees, independent versions and saved match conditions remain. Prior failed or unavailable evidence is retained. Q8 explicitly amends only the Impulso response definition, with the same numerical limits; no other performance cap, coverage requirement, acceptance gate or scope changes. Chrome remains the general local browser; physical-device/final combined acceptance and combined frontend/backend staging remain later authorized work. No new payments, deployment automation, monitoring platform or game engine is selected.
