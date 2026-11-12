# Backend alignment and Culebreo mechanics discussion

Status: discussion complete. On 2026-11-06 the owner confirmed the consolidated brief with “Yes, looks perfect!” The requested `mattpocock-skills:grill-with-docs` interview reached shared understanding. The subsequently selected `mattpocock-skills:to-spec` and approved `mattpocock-skills:to-tickets` stages are delivered: [specification #97](https://github.com/loldlm1/juegamuchachon/issues/97) and twelve native sub-issues are published with `ready-for-agent`, verified blocking edges and preserved parent content/state. Implementation, source commits, merge and deployment remain separately selected work.

Updated: 2026-11-06. Inspected checkout: `main` at `e3fbde0` (clean before this note). At the discussion baseline, read-only GitHub inspection found no open issues or PRs; specification #83 is closed and PR #96 is merged. New specification #97 is the subsequent publication described below. Historical premerge execution records retain their original checkpoints; GitHub supplies completion evidence.

## Confirmed consolidated brief

1. Complete backend support for the current platform and design 0.2.0 journeys, accounting for every item in the [30-capability inventory](backend-alignment-inventory.md). Reuse implemented accounts, admission, wallets, settlement, recovery, per-game administration and bounded diagnostics.
2. Add the admitted same-room named waiting roster; selected per-game signed-net ranking with positive public results, complete positive/eligible population counts, own result, Caracas periods/history and coherent reads; paginated older own-wallet activity; participant-only same-match prize/net standings; and exact own-player boost availability. Preserve saved eligibility and qualifying Culebreo/Serpientes history, with no fixture or Práctica results entering rankings.
3. Make deliberate sustained Enroscamiento a supported maneuver, retaining harmless own-body crossing. Include necessary server and browser controls/transport/interpolation/camera/contact-feedback work and practice parity. Revise size-aware turning from measured behavior; opponent-contact changes need a demonstrated issue, not an assumed missing engine.
4. Evaluate the owner-selected first Impulso candidate of **1 earned point per 500 ms**, with the existing 90→150 speed increase and prepaid-time semantics. Final boost/turning tuning follows measured playtests. Preserve score safety, input-release/reconnect behavior, protection, food/value bounds and the existing payout/fee/refund policies under a new immutable game release.
5. Keep paginated history position stable as newer activity arrives, offer a new-activity notice and explicit refresh to latest, and keep authoritative balances/pending-operation status independently current and clearly scoped.
6. Deliver minimal UI and a concrete working frontend handoff: authorized contracts; fields, units, permissions, states and events; persisted examples and failure/recovery cases; executable checks; compatibility matrix; and an acceptance ledger. Full visual application integration is the coordinated frontend stage.
7. Backend verification uses local persisted integration, browser and applicable runtime evidence. Record an actual Culebreo baseline before tuning and derive measured quality budgets from it. **Chrome is the general current browser target.** Phone model, browser versions and broader physical-machine coverage are deliberately postponed to combined staging QA.
8. **No backend-only staging deployment. Physical-device testing and acceptance occur when the combined frontend/backend artifact is online in separately authorized staging.** They are not prerequisites for this backend/local handoff, remain required for combined acceptance, and are not waived or proved by emulation. Historical target evidence stays attributed to its original artifact.
9. Target a combined platform 0.2.0 delivery, with independently versioned design/game releases and explicit compatibility. Preserve existing offers/running matches/historical rules, readers and normal draining; choose the next game number from actual changes.
10. Keep simulated nonredeemable funds. Real payments, queues, spectators, new playable games, cosmetic inventories, native apps, Sentry integration and automatic deployment remain deferred; standing exclusions and other unselected options remain explicitly dispositioned.

There are no unanswered product questions in the present discussion frontier. Specific cursors, page sizes, transport, saved-key predicates and read-consistency mechanisms are implementation responsibilities under these contracts. Final numerical balance/quality values are intentionally determined through the selected baseline-and-playtest process; they are not invented or silently considered accepted now. Specification publication is now delivered under the later explicit selection below; implementation and deployment remain separately selected work.

## Owner's starting requirements

- Catch backend functionality, improvements and contributor handoff up to the current project and completed design/artwork 0.2.0.
- Include game mechanics and feel, especially collision, controls and deliberate own-body looping (the owner's “ouroboros” description). Q9 accepts controlled sustained coiling and permits measured changes to size-aware turning.
- Include necessary browser gameplay changes and minimal UI; full visual application integration is a coordinated later stage (Q2 accepted).
- Align versioning with the resulting product state.
- **Hold staging deployment until frontend and backend are implemented together.** This discussion grants no staging deployment; preparation and local evidence must remain distinguishable from later combined target acceptance.

## Verified starting facts

The [design integration index](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/INTEGRATION.md) is the main source-backed gap map. It distinguishes existing support, required additions, conditional additions and presentation work. Its source inspection and synthetic browser proofs are not backend execution evidence.

The [scope-disposition inventory](backend-alignment-inventory.md) accounts for 30 current, delivered, conditional, deferred and explicitly excluded capabilities. Q10 accepts the named grouped future-feature deferrals; earlier accepted boundaries and historical completed work are identified separately. Other unasked optional items remain unselected.

| Area | Existing support | Remaining decision or candidate work |
| --- | --- | --- |
| Discovery and access | Public catalog, independent mode gates, current-participation/rejoin and account eligibility | Bind stable identities to Culebreo; determine any backend contribution to concept information. Future game artwork is not a playable game. |
| Rooms and readiness | Saved offers, admission, reservation/commit/release, readiness/deadline and reconciliation | Add a bounded, authorized named waiting-room roster with own/connection/readiness state and coherent room membership. |
| Competition and result finality | Authoritative simulation, frozen roster, validated transport, once-only saved results/settlement and interruption recovery | Validate selected new contracts and preserve these boundaries; do not infer that a replacement engine or settlement system is required. |
| Result standings | Own receipt, public names/points/ranks and match-update subscription | Q6 accepts every participant's prize/net within the requesting participant's completed match; use a bounded authorized projection and preserve private balances/activity. |
| Accounts | Registration, consent, fixed public username, verification/recovery, recent access and deliberate bounded mail | Presentation binding and real integration validation; no demonstrated need to replace authentication. External SMTP is separate from automated mail evidence. |
| Chapitas and activity | Exact amounts, locks/holds, idempotent requests, simulated processing/reconciliation, owner updates and latest 100 movements | Q7 selects paginated older activity, with suitable freshness/completeness semantics. Visible rows cannot establish balance or full-history totals. |
| Rankings | Global daily/weekly Caracas signed-net sums, ties, bounded leaders and own result | Implement selected per-game/weekly-default/daily/history views, positive-after-full-sum public filtering, full-population positive/eligible counts and coherent scope/cutoff/completeness. Historical game and money-cohort mapping needs explicit treatment. |
| Boost | Authoritative boost, score, protection and prepaid credit | Q8 selects exact own-player availability; add a bounded coherent projection. Q12 selects1 point / 500 ms as the first evaluation candidate; final tuning remains measurement-dependent. Score zero does not prove credit zero. |
| Game operations | Per-game settings/statistics and bounded private diagnostics already exist | Assess actual required changes and evidence. Sentry, dashboards and replay remain deferred candidates, not demonstrated requirements. |
| Handoff | Existing domain/game standards, research, design contracts and operational records | Produce an exhaustive disposition of current gaps/deferred items and an implementation-to-frontend handoff; agree what must ship now. |

Sources: [integration support/gap table](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/INTEGRATION.md#source-backed-support-required-additions-and-decisions), [tuning guidance](../architecture/culebreo-tuning-guidelines.md), [game standard](../agents/games.md), [diagnostic ADR](../adr/0013-bounded-game-incidents-independent-of-gameplay.md).

## Mechanics: facts versus desired behavior

- Current competitive contact and local Práctica exclude the player's own body. There is no solid self-body barrier or automatic self-avoidance mechanic: [server contact](../../lib/juegamuchachon/games/snake_contact.ex), [practice engine](../../assets/js/snake/practice_engine.ts).
- The accepted 0.2.0 steering change deliberately widens turns with earned mass, discouraging tight repeated tail chasing while permitting a long snake to form a wide ring. The owner explicitly retained harmless self crossing: [accepted amendment](../work/spec46/stabilization-amendment.md), [steering](../../lib/juegamuchachon/games/snake_steering.ex), [steering tests](../../test/juegamuchachon/games/snake_steering_test.exs). Q9 now selects supported sustained coiling for the next release and permits measured curve changes; it supersedes the earlier anti-tight-coiling intent for that new work without rewriting saved 0.2.0 rules.
- Opponent contact already uses swept head/body contacts, simultaneous head/head contacts and tail-withdrawal timing. Contact geometry, steering behavior and visual feedback are separate potential changes: [contact tests](../../test/juegamuchachon/games/snake_contact_test.exs).
- Controls, input transport, simulation snapshots, interpolation and camera behavior span browser and server. Smoother feel cannot be assigned exclusively to backend work before reproducing the problem. No cause has been established in this discussion.
- The earlier [Gusanía study](../research/culebreo-gusania.md) did not establish self-body behavior. The subsequent owner-requested [2026-11-06 looping study](../research/culebreo-gusania-looping-2026-11-06.md) now demonstrates a grown guest snake forming a tight overlapping own-body coil and continuing alive. It does not establish a hidden backend algorithm, universal collision rule, latency or physical-device performance.

## Existing boundaries to reconcile with scope

- Current funds are simulated, nonredeemable test chapitas. Q3 explicitly retains that boundary and defers real payments, consistent with [ADR 0007](../adr/0007-test-and-purchased-chapitas.md).
- Platform version is currently `0.1.0` in [mix.exs](../../mix.exs); playable Serpientes/Culebreo is `0.2.0` in [catalog](../../lib/juegamuchachon/catalog.ex); the design package is `0.2.0`.
- [ADR 0011](../adr/0011-independent-game-releases-and-saved-match-rules.md) already selects independent immutable game releases and preserved offered/historical conditions. Version alignment should specify compatible deliverables, not silently renumber old matches or equate design approval with a game release.

## First-round owner answers

The owner accepted Q1/Q2/Q3/Q5: comprehensive current-product backend inventory and explicit disposition of remaining work; necessary browser gameplay changes; simulation-only funds with real payments a later feature; independently versioned artifacts with a documented compatible combined delivery. Q5 accepts the proposed combined platform 0.2.0 target while leaving the next game version dependent on actual changes.

For Q4, the owner requested fresh REA observation of [Gusanía](https://juegagusania.com), entering a free practice match and attempting an ouroboros loop, plus other useful gameplay evidence. That research is complete: eight sequential free guest lives, a successful grown coil, REA capture/source observations plus explicitly separate Playwright UI/own-frame evidence, portable traces and an actual screenshot. All owned browsers closed normally. Q9 accepts the [behavioral recommendation](../research/culebreo-gusania-looping-2026-11-06.md), without selecting a reference formula or hidden backend algorithm.

## Second-round owner answers

- **Q6 accepted:** participants can see everyone's prize and net result within their own completed match. Balances and transaction histories remain private; saved points and monetary settlement finality stay distinct.
- **Q7 accepted:** older own-wallet movements must be retrievable through bounded pagination.
- **Q8 accepted and extended:** show precise own-player boost availability, including prepaid credit at score zero. The owner requested cheaper boost; Q12 subsequently selects1 point / 500 ms for initial evaluation, not an already validated release balance.
- **Q9 accepted:** controlled sustained coiling is supported behavior, with harmless self crossing and measured size-aware curve changes permitted.
- **Q10 accepted:** queues, live spectators, new playable games, cosmetic inventories, native apps, Sentry integration and automatic deployment remain future work. Preserve standing exclusions and explicitly disposition other unselected options.
- **Q11 accepted:** add measured gameplay-quality and physical-device acceptance to the combined delivery, with numerical budgets derived from an actual Culebreo baseline before tuning. Q14/Q15 subsequently place physical-device identification/testing/acceptance in the later combined staging QA; Chrome is the general current browser target.

Resolved terminology is captured in the root [glossary](../../GLOSSARY.md): **Enroscamiento** names sustained own-body coiling, and existing approved Spanish **Impulso** names mass-consuming acceleration. Neither definition selects implementation constants or a power-up mechanic.

## Cheaper boost: inspected facts and selected first candidate

Current 0.2.0 inherits normal speed 90, boost speed 150, and prepaid one earned point for 250 ms of accelerated motion from [SnakeAdaptiveProfile](../../lib/juegamuchachon/games/snake_adaptive_profile.ex). That is four points/second and about 67% extra speed. [Authoritative spending](../../lib/juegamuchachon/games/snake.ex) retains unused credit across releases/reconnects and spends it only on actual boosted ticks. [Práctica](../../assets/js/snake/practice_engine.ts) has the same values. Final placement uses remaining earned score, so this resource spend directly affects the result; it does not charge chapitas or an extra financial fee.

| Continuous boost, fresh credit and sufficient earned mass | Current 1 point / 250 ms | Candidate 1 point / 500 ms | More aggressive candidate 1 point / 1000 ms |
| --- | --- | --- | --- |
| Five seconds | 20 points | 10 points | 5 points |
| Ten seconds | 40 points | 20 points | 10 points |
| Thirty seconds | 120 points | 60 points | 30 points |

Q12 accepts evaluating **1 point / 500 ms first**, keeping the current speed advantage and mass-spending model. This halves sustained cost without simultaneously changing speed. It remains an untested balance hypothesis, not a validated release constant or evidence of improved fairness. Charging remains upfront, so a fresh very short tap still costs one point and leaves more prepaid time; unused credit must remain coherent and repeated taps must not create free acceleration. Keep existing issued-food supply, zero-score safety, protection suppression and no boost-created food. Cheaper spending may change surviving mass, body geometry, contact work and match strategy, requiring representative new-release evidence.

Natural food is a shared pool, not a personal allowance: initial supply 20N and at most N replacement points/second up to the target. Everyone continuously boosting would spend 4N/second currently, 2N with 500 ms, or N with 1000 ms. The last equals the maximum replacement flow, supplying a reason to start with the smaller reduction; it does not establish an optimal balance or guaranteed food collection.

An independent fact-finding worker ran the existing `node --test assets/js/snake/steering_parity.test.ts assets/js/snake/practice_engine.test.ts`: **15 passed, 0 failed**, including saved current/historical frames. An existing module-type warning remains. This verifies existing parity tests only; it does not test 500 ms, new balance, actual-device quality or a changed release. No application files were edited.

## Third-round owner answers

- **Q12 accepted:** evaluate1 point / 500 ms at unchanged 90→150 speed first, with final tuning subject to measured playtests. Preserve the existing prepaid mass-spend model, release/reconnect behavior, protection, food rules, score safety and practice parity.
- **Q13 accepted:** visible “Ver movimientos anteriores,” stable history position while new activity arrives, a new-activity notice and explicit refresh back to latest. Authoritative balances and pending-operation status may continue updating independently with clear freshness; history rows do not establish a balance.
- **Q14 accepted with explicit deferral:** use Chrome generally and ignore phone-model identification for now, because this backend work is not being deployed to staging. Physical SM-T725 Chrome remains a recorded future tablet target, not a current availability question or backend-handoff blocker.
- **Q15 accepted with explicit timing:** deliver working authorized contracts, field/unit/permission/state/event mappings, persisted examples/failure cases, executable validation, independent-version compatibility and a local-versus-target acceptance ledger. The owner will test and accept physical devices when combined staging is online, using phones and other machines. Keep this later gate visible without treating it as an unmet current discussion prerequisite or a waiver.

Existing policies resolve other apparent branches: Culebreo is the game formerly named Serpientes, preserving the same ranking identity across qualifying saved releases and excluding unrelated fixtures/Práctica. Preserve current food, collision loss/drop, protected return, payout, fee, duration and capacity except for selected boost/turning revisions or a demonstrated issue discussed separately. Rendering choices follow existing readability, approved-asset and reduced-motion guidance; a material visual revision needs its own review. Exact cursors, page sizes, read transport and indexes are implementation choices constrained by the selected behavior. No unasked generic infrastructure is selected.

## Decision tree and current frontier

R1–R5 and Q6–Q15 are resolved, and the owner has confirmed the consolidated brief. The interview frontier is empty and the discussion is complete. Physical QA is intentionally deferred, and future measured tuning is an explicit implementation process. The staging hold is already an owner constraint, not a question to ask again.

| Root decision | Recommendation for round 1 | Decisions unlocked by the answer |
| --- | --- | --- |
| R1: meaning of all remaining backend work | Accepted: one catch-up initiative with a comprehensive inventory and explicit disposition | Required versus optional feature list, operational scope, completion/handoff criteria |
| R2: minimal UI and gameplay boundary | Accepted: necessary browser gameplay changes and minimal feedback; full design integration is a coordinated later stage | Gameplay test scenes, frontend responsibilities, intermediate local review |
| R3: financial scope | Accepted: simulated test chapitas; real payments later | Money-cohort history, ranking eligibility, operational test boundaries |
| R4: desired ouroboros behavior | Research complete; Q9 accepts controlled sustained coiling with harmless own-body contact | Turning-policy revision, visual overlap, collision/return expectations, input/device scenarios |
| R5: version alignment | Accepted: combined platform 0.2.0 target with independently versioned compatible artifacts | Compatibility matrix, saved-profile/readers, migration/draining and combined release handoff |

The selected contracts, behavior, compatibility and handoff boundaries are confirmed above. Numerical tuning and baseline-derived quality budgets are future evidence work under the agreed process; phone/physical acceptance belongs to combined staging. The owner explicitly selected and received specification publication; do not automatically decompose tickets or start implementation.

## Validation and next action

The first round used read-only source, Git and GitHub inspection plus documentation editing. After Q4, bounded REA/Playwright public-reference research produced the linked study and portable traces, independently reproducing distant-self geometry and 122 later live snapshots. The later boost/parity fact-finding ran the existing 15 passing client tests recorded above; no changed profile or new balance was tested. No target login or deployment occurred. Historical SMTP and twelve-player game acceptance remain evidence for their original artifacts, not unfinished work or proof of the new combined artifact.

Discussion and subsequently selected specification delivery are complete; no feature question or test-seam confirmation remains pending. No new ADR is necessary for these incremental read contracts, versioned tuning and phase-specific acceptance choices; the existing architectural boundaries remain applicable.

## Specification handoff

The owner explicitly invoked `mattpocock-skills:to-spec` and confirmed the proposed test boundaries with “Yes—use these existing test boundaries”: existing HTTP/LiveView/game Channel journeys with real PostgreSQL as the primary seam, browser gameplay/Práctica checks, and narrow geometry tests only where journeys cannot isolate an edge. Local verification and later combined staging/physical acceptance remain distinct.

- Published [specification #97](https://github.com/loldlm1/juegamuchachon/issues/97), **Complete backend support for design 0.2.0 and refine Culebreo gameplay**, state OPEN, label `ready-for-agent`.
- [Exact local specification mirror](../specs/backend-alignment-and-culebreo-tuning.md): seven requested sections,170 sequential user stories and an inline01–30 disposition index, with no specific file paths or snippets in Implementation Decisions.
- Two independent read-only reviews checked scope and existing test seams. Corrections preserve advancing reconnect/epoch-invalidation semantics, distinguish display retries from idempotent authorized command retries, retain existing room connection/reconciliation effects and distinguish preparing game versions from external release publication.
- Direct document checks passed. GitHub readback verified the exact local body, title, OPEN state and `ready-for-agent` label. Published body SHA256: `e589673c782f59b8156e99fe6c0ef4b1fe29c07fd908f49e68d0373a4079c2f6`.
- Planning/research/glossary files and the specification mirror remain local source changes; no source commit or application change was made. The GitHub issue is self-contained and links only already-published canonical sources; fresh portable research is identified as a local bundle for a later authorized source handoff.

Specification publication did not start ticket decomposition or implementation. The later explicitly selected and approved ticket-publication stage is recorded below; neither stage grants implementation, staging, SMTP, production, merge or deployment authorization.

## Ticket decomposition and publication

The owner subsequently selected `mattpocock-skills:to-tickets` and approved the reviewed twelve-slice breakdown with “Looks really good.” All twelve tickets are now published as native sub-issues [#98–#109](https://github.com/loldlm1/juegamuchachon/issues/97) with `ready-for-agent` and thirteen native blocking edges. The [published index](../tickets/backend-alignment/README.md) links every issue and its dependencies. The [manifest](../tickets/backend-alignment/manifest.json) maps all 170 parent stories once, accounts for all thirty capability dispositions and retains approved/published body hashes and the nonredundant DAG.

The full parent body/comments were read before publication. Root and [independent GitHub readbacks](../tickets/backend-alignment/publication-verification.json) passed: exact approved/transformed child bodies, titles, OPEN states, labels, all twelve native parents, thirteen blocking edges and their reciprocal sets, with no extra relationships or findings. Parent title/body/labels/state/comments are preserved. Initially unblocked: #98, #99, #100, #102, #103 and #108. No application/source commit, merge or target operation occurred. Physical QA and the combined-staging hold remain unchanged; ticket publication is complete and implementation remains a separately selected phase.
