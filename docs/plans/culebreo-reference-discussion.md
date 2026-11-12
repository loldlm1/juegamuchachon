# Culebreo reference research and design discussion

Status: research/documentation stage complete and accepted in Q10 on 2026-11-05. The owner subsequently selected specification publication, ticket breakdown and documentation execution; follow [specification #76](https://github.com/loldlm1/juegamuchachon/issues/76) and the [execution record](../work/spec-76.md) for the current integration/PR state. Scoped documentation Git/PR operations are now authorized. Application implementation, production artwork, background design, game release and deployment remain unselected.

Updated: 2026-11-05. Repository baseline inspected: `main` at `37b79f005547bb4852176cfb1f9a0a2ffeb03d07`; working tree clean before this note.

## Agreed brief

- Learn from public Gusania presentation, client behavior and free gameplay using REA; document hidden-backend unknowns explicitly. Culebreo remains independently designed.
- Preserve current finite partidas, locked participants, payouts and platform-owned financial/recovery boundaries. Propose tuning from observable control, feedback and performance needs.
- Rank by total settled game net, counting every loss; publish only positive totals. Use a weekly Culebreo default with daily/historical alternatives and separate platform labeling. The benefit summary counts positive-net accounts out of all eligible participating accounts in the same scope.
- Keep confirmed real Bs withdrawals separate from game profit. Current test balances and simulated withdrawals retain explicit simulation labels.
- Aim the visual/copy direction at adults 18+, using the recognizable Venezuelan identity, stronger arena/skill hierarchy and restrained character/copy treatment.
- Each game eventually gets its own original gameplay background; those designs and technical choices are deferred. This documentation adds only annotated layout placeholders.
- Research, tuning/ranking guidance and the adult-tone brief are delivered and accepted as documentation. New production artwork, artwork/backend handoff, story/tickets and implementation are later work.

## Documentation package

| Artifact | Purpose |
| --- | --- |
| [Reference study](../research/culebreo-gusania.md) | Observed free gameplay, published rules, transferable ideas and unknowns. |
| [Observation summary](../research/culebreo-gusania-evidence.json) | REA Evidence IDs, captured environments and limits; raw exports remain temporary outside Git. |
| [Tuning guidelines](../architecture/culebreo-tuning-guidelines.md) | Existing game/backend seams, public-ranking calculation, financial distinctions and candidate validation. |
| [Adult-tone visual brief](culebreo-adult-visual-brief.md) | Spanish copy direction and annotated desktop/mobile text layouts; no new artwork or background design. |
| [Shared vocabulary](../../GLOSSARY.md) | Canonical meanings, including the positive-net public ranking and confirmed paid withdrawal. |
| [Published specification mirror](../specs/culebreo-reference-and-tuning.md) | Accepted documentation scope synthesized into 90 stories and published as issue #76. |

## Owner's stated objective

Study [Gusanía](https://juegagusania.com/) with REA to identify useful game-design, browser-presentation and backend-facing ideas for an independently designed Culebreo 1.0.0. Produce useful documentation, guidelines and design material that make subsequent tuning and implementation easier. Preserve original project ideas; copying the reference's implementation or identity is not the objective.

Particular interests are a gameplay background, rankings that explain money won and actual payments in Bs, more robust gameplay/backend behavior, and a presentation aimed at young adults rather than children. The desired product positioning is competitive gaming with a shared bote, without casino styling. This positioning statement does not establish a legal classification.

Application code changes are outside the current discussion. Both supplied identity PNGs are references to examine alongside the accepted local identity package; no replacement artwork has been approved or generated.

## Existing project facts

| Area | Verified baseline | Consequence for this discussion |
| --- | --- | --- |
| Release identity | Application catalog still identifies Serpientes 0.2.0; Culebreo is the selected brand. The accepted local frontend package is design 0.1.0. | Treat 1.0.0 as a future target, not the current game version. Its release criteria belong to the later implementation discussion. |
| Competitive game | Server-authoritative finite partidas, a locked starting roster, saved conditions, platform admission/settlement/recovery and independent game releases. | Compare reference ideas against these boundaries; continuous entry and cash-out would require an explicit product/architecture decision. |
| Práctica | Browser-local, bots only, without competitive admission, balances or ranking effects; sign-in still applies. | A server-streamed landing background is not automatically the right design for our practice or preview. |
| Ranking | Sum of settled net game gains: Premio minus Entrada; daily and weekly, Caracas time, global within the environment. | A gross-prize or withdrawal display is a distinct measure. Do not silently redefine Ranking de ganancias. |
| Current funds | Nonredeemable chapitas de prueba, simulated payments and `VES_TEST` operations. | Current activity cannot be represented as real Bs paid. Real-money activation is separate future work. |
| Identity | Owner-accepted local design 0.1.0, with approved reusable assets and separate physical/performance evidence gaps. Supplied boards are reference sources. | New adult-tone directions remain proposals; preserve the accepted baseline and asset approvals. |

Source anchors: [catalog](../../lib/juegamuchachon/catalog.ex), [ranking implementation](../../lib/juegamuchachon/rankings.ex), [payments](../../lib/juegamuchachon/payments.ex), [glossary](../../GLOSSARY.md), [game standard](../agents/games.md), [ADR 0007](../adr/0007-test-and-purchased-chapitas.md), [ADR 0011](../adr/0011-independent-game-releases-and-saved-match-rules.md), [identity guidelines](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/GUIDELINES.md), [asset approvals](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/assets.json). Prior discussion history is not an instruction to reopen settled mechanics or economics.

## Initial public-reference evidence

REA `capture_browser_scenario` observed the public landing page on 2026-11-05, starting at `21:07:19.576Z` (17:07 Caracas). It launched Chromium 149.0.7827.55 with a temporary empty profile, desktop viewport 1440×900, Spanish Venezuelan locale, Caracas timezone, normal motion and blocked service workers. Actions were initial navigation and a 3.5-second requested wait. No buttons were clicked, accounts created or matches entered. The scenario reports its owned browser terminated successfully.

Evidence identity: `ev_c9e604d4e1d374efd033f669f9553b0c01b922e07ed991503832b5b6fce1ffaa`. DOM digest: `ac378b52b4bd791e00d74109e48c4fa1323495d5a3553f0b802a4f7fdc7d16f6`. Screenshot digest: `a245c85a28aceb6fb8cedd4c8c2894e50653700e04d4fe1bb7c7c065acf2687a`. Complete requested capture sections were reported, with no section truncation; this is completeness within this scenario, not coverage of the entire application. Full REA evidence was exported outside Git to `/tmp/jm-culebreo-gusania-2026-11-05-rea-initial.json` (one record, 1,421,960 bytes). That temporary path is not a portable repository artifact or a long-term evidence guarantee.

| Observed reference behavior | Evidence boundary | Potential Culebreo relevance; not an adoption decision |
| --- | --- | --- |
| A moving snake arena sits behind the menu and its dark overlay. | Screenshot plus browser-delivered inline code and actual WebSocket activity. | Gameplay can explain the game immediately; investigate readability, motion, loading, CPU and data costs. |
| Landing automatically opens `wss://juegagusania.com/ws`, sends viewport dimensions and a free-room viewing message, and receives scene/leaderboard updates. | Received message types included `hola`, `s`, `lb`, `salas`; outbound `mirar` selected the free room. No play/join action was sent by the analyst. | The observed background is network-driven viewing, rather than proof of a prerecorded or fully local demo. Compare an original local demonstration, captured original footage and an authorized spectator feed before choosing. |
| Public payment summary and weekly ranking appear separately from the current arena leaderboard. | Rendered DOM; successful automatic GETs to `/api/pagos` and `/api/ranking`. Response bodies were not selected for capture. | Separate financial trust information, historical performance and current-match score. Their underlying accounting remains unverified. |
| Landing claimed 117 withdrawals and a cumulative 320,542 Bs paid; weekly categories showed elimination counts and a monetary collection measure. | These are time-specific publisher claims visible in the captured page, not verified bank transactions. | Identify what each total actually measures, which events qualify, and how corrections/failed payments appear. Do not reproduce the reference figures as project evidence or assume the ranking is net profit. |
| Free bot practice and a scheduled paid room are presented distinctly. | Rendered page and accessibility snapshot. | Explain practice versus competition, entry conditions and room availability before asking a player to enter. Do not import the reference's entry amount or schedule. |
| Client maintains position buffers, interpolates scene snapshots, follows a smoothed camera target and has a lightweight rendering option. | Static observation of public browser-delivered code; not a server implementation audit or a measured performance result. | Research rendering/transport separation, camera stability and graceful performance degradation using our existing boundaries. Numeric constants are reference-specific, not recommendations. |
| Client contains visibility messages and delayed refreshes for menu financial/ranking widgets. | Static browser-delivered code; behavior beyond the short captured window was not exercised. | Investigate hidden-tab work limits, stale-data labels, independent refresh rates and reconnection behavior. |

Primary source for these observations: [public landing page](https://juegagusania.com/). Automatic endpoint names and public client logic establish observable interfaces, not database structure, server authority, anti-cheat correctness, payment reconciliation, reliable settlement, production capacity or ownership of displayed funds. Those backend properties remain unknown. No internal source, authentication bypass, endpoint enumeration or load testing was used.

## Domain distinctions to settle

The [expanded reference study](../research/culebreo-gusania.md) and [portable observation summary](../research/culebreo-gusania-evidence.json) now include account-free entry, gameplay input exploration, collision/result feedback, published-rule comparisons and candidate technical investigations. Published reference rules are distinguished from verified mechanics; potential original-project changes remain recommendations.

Existing canonical definitions already separate Premio, Beneficio neto de una partida, Retiro and Ranking de ganancias. Example: an Entrada of 100 chapitas and Premio of 130 chapitas means a net game gain of 30 chapitas. A player might request a withdrawal of 130 chapitas later, withdraw less, or leave all funds in their balance; current withdrawals are simulated. A withdrawal can also contain previously deposited funds. These values must not be treated as interchangeable.

A future public payment summary is selected as a separate concept from game net gains. [Retiro pagado](../../GLOSSARY.md) now names a withdrawal with confirmed delivery of real bolívares, distinct from requested, approved or simulated withdrawals. Event provenance, amount actually delivered, completion time, failures, corrections, test exclusions and public identity/privacy still need design. Counting an internally approved withdrawal alone does not establish delivery. No real-money activation or ADR is selected by this terminology.

## Identity review observations

Both supplied boards were inspected. The platform board's youthful human avatar, large eyes, cheerful controller and dense colorful decoration can suggest a younger audience; this is a design interpretation, not evidence of intended child targeting. The neon board already supports a darker arena and more focused competitive expression.

The accepted navy/cyan/violet/yellow palette, Montserrat and recognizable platform marks can support young adults. Candidate changes include reduced mascot prominence, stronger gameplay hierarchy, confident Spanish skill language and fewer diminutives. Existing soft invitations in [catalog copy](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/index.html) are useful review targets. None of these proposals revokes current asset approval.

Current canonical guidance uses static nonessential decoration and reduced-motion behavior. A gameplay background would be an explicit proposed evolution: distinguish actual gameplay, synthetic concepts and footage; assess a static fallback and mobile/readability costs. Existing identity practice/competition specimens are fixed synthetic scenes, not a functioning demo engine.

## First-round owner decisions

The owner answered all four questions affirmatively in this conversation, with the following refinements:

1. **Research boundary accepted and expanded:** public pages, browser-delivered code and observable behavior, with backend hypotheses labeled; additionally exercise account-free Gusania gameplay. Use its free room without accounts or payments. Account creation or paid play is not selected.
2. **Audience accepted:** adults 18+, Venezuelan competitive skill gaming, recognizable identity with a more mature expression. This is the starting direction for the new design brief, not approval of unseen replacement art or an implemented eligibility system.
3. **Deliverables accepted:** source-backed study, project comparison/priorities, gameplay/backend/ranking guidelines, and an adult-tone visual brief with annotated layout sketches. Artwork/backend handoff, a later story and tickets are subsequent discussions; no automatic publication or implementation stage is selected.
4. **Ranking direction accepted:** rank by actual net game gains; preserve the distinction from real Bs paid. Owner additionally wants a simpler explanation of how many players benefited. Q9 clarifies that the public list shows only positive cumulative net results; all losing matches still count in the calculation. Test activity remains explicitly simulated.

## Profit interpretation and proposed presentation

The existing ranking already adds signed gains and losses from all eligible settled results. A player with +30 and then -40 chapitas has -10 for a period containing both results. Counting only winning matches or prize recipients would overstate profitable participation. An account with a positive current week may still be negative across its entire history.

Proposed public language is **Ganancias netas del juego**, accompanied by a brief explanation that entries are subtracted from prizes. This is after the house commission already reflected in the prizes; subtracting that commission again would be incorrect. Future payment-provider charges are a separate cost and are not currently modeled. Whether the UI needs a further take-home-after-payment-costs figure depends on a future real-payment design.

The selected benefit summary counts accounts whose cumulative game net is positive for the selected period, out of accounts with at least one eligible settled competitive result in that same period/scope. Count each account once, including every loss before testing positivity. This describes participating accounts, not verified unique people. A top-ten or positive-only public list cannot supply this denominator. Q9 confirms that the loss-treatment refinement filters the public list rather than changing this calculation.

Candidate display copy (placeholders, not measured results):

- **Ganancias netas del juego:** positive cumulative amounts in the public list (for example `+30`), in Bs only for a future genuinely monetary cohort; current examples use test chapitas and explicit simulation labels. Zero and negative results remain part of the full calculation and records, without a public ranking row.
- **Participación:** `X de Y participantes tienen ganancia neta en este período.` Values describe settled results so far and may change as delayed settlements arrive.
- **Pagos:** `X Bs en retiros pagados`, based on actual delivery, with an independently stated date range.

The positive-player count is a historical result, not a player's probability of profit. Across a completed player-funded match, total player net is the negative house commission. Skill can affect relative results; the design must not suggest that every player can profit or that profit is assured. Proposed invitations should emphasize skill and competition rather than guaranteed earnings.

Additional repository evidence: [signed aggregation](../../lib/juegamuchachon/rankings.ex), [prize/entry settlement](../../lib/juegamuchachon/settlements.ex), [ranking examples including zero/negative results](../../test/juegamuchachon_web/ranking_test.exs), [payout contract](../payout-contracts.md), [current payment adapter](../../lib/juegamuchachon/payments/adapter.ex), [operation fields](../../lib/juegamuchachon/wallets/operation.ex). Existing tests were read, not rerun; this is documentation research.

## Second-round owner decisions

5. **Benefit summary accepted:** owner asked to ignore losses from the ranking, then clarified in Q9 that only users with a positive cumulative net result appear publicly. Every losing match still contributes to the total, and the benefit-count denominator includes all eligible participating accounts. Confirmed-payment totals remain separate.
6. **Period and scope accepted:** Culebreo-specific weekly default with daily and historical choices; label platform-wide rankings separately. Current application behavior remains daily/global with daily/weekly choices. Historical and per-game views are documented future changes, not implemented features.
7. **Gameplay boundaries accepted:** preserve finite matches, locked starting roster and current payout policy for this study; focus on controls, collision feedback, recovery, performance and clarity. Reference cash-out and collision-money rules remain comparisons, not selected mechanics.
8. **Background direction accepted and deferred:** every game should eventually have its own original gameplay background, with readable foreground and static/reduced-motion alternatives. Per-game design and the local-simulation-versus-recorded-footage choice will be considered later. Do not produce or integrate motion backgrounds in this discussion.

## Resolved ranking clarification

**Q9 accepted:** owner confirmed, “I mean to show only positive net profit users in the ranking instead the one that loses”. The public ranking shows only accounts whose cumulative game net for the selected period is strictly positive. Include every settled losing match when calculating that total; do not discard losses before summing.

| Illustrative account | Settled match results | Full period net | Public list |
| --- | --- | --- | --- |
| A | +100, -90 | +10 | Second |
| B | +60, -10 | +50 | First |
| C | +30, -40 | -10 | Absent |
| D | +20, -20 | 0 | Absent |

The summary for these four synthetic accounts is **2 of 4** with positive net profit. A and B appear publicly; C and D remain in the denominator and retain their complete results. These are test-chapita examples, not real Bs outcomes. The [glossary](../../GLOSSARY.md) now distinguishes Ranking público de ganancias and Participante con ganancia neta.

This is the selected future public presentation. Current application code continues to expose its existing daily/weekly global ranking without this new filter, per-game/historical views or aggregate count. Documentation does not claim those changes have been implemented.

## Documentation delivery and deferred work

- The reference study and observation summary document actual REA/free-gameplay observations, public-rule comparisons, source limits and useful candidate investigations.
- The tuning guidelines cover existing game/backend seams, the resolved public positive-net filter and full benefit-count denominator, separate confirmed-payment semantics, data/recovery states and candidate validation. They distinguish current simulation-only behavior from selected future presentation changes.
- The adult-tone brief supplies proposed Spanish copy and original desktop/mobile text wireframes, linked to accepted identity sources and assets. Loading, empty, failure and revised-data states preserve the selected financial meanings. These are reviewable documentation sketches, not accepted artwork or implemented UI.
- Each game should eventually have its own original gameplay background. Those designs and rendering choices remain later work; current sketches contain abstract placeholders only. New production artwork, artwork/backend handoff, story and tickets also remain later discussions.
- Keep 1.0.0 as a future milestone; no version change or release gate is asserted by this study. Retain the accepted mechanics/economics. Actual measured tuning targets and any real-payment provenance/cost/privacy design belong to the later scoped work.

## Documentation verification

Q10 package validation passed for 91 local file links/Markdown fragments, balanced fenced blocks, trailing whitespace and final newlines across the discussion, study, tuning guide, visual brief and glossary, including the acceptance references. The observation summary parses as JSON and its two captured Evidence IDs are present in the retained temporary raw exports. `git diff --check` passed. Independent review found no blockers in Q9 reconciliation or cross-document ranking, financial and background scope.

No application code or canonical identity assets were changed; behavioral tests were not run for this documentation-only work. Text layouts establish neither rendered accessibility nor physical-device/performance acceptance. At Q10 acceptance the package was local and uncommitted, with no tracker publication. The later authorized specification publication is recorded below; working-tree changes remain uncommitted, and no PR, release or deployment action occurred.

## Research-stage acceptance

The owner answered the final shared-understanding question with “Q10. Yes, all is good”. This accepts the linked research/documentation package and closes this interview stage. It does not accept unseen production artwork, implement the proposed UI/ranking, establish hidden-backend or physical-device results, or select the deferred artwork/backend handoff, stories, tickets or background designs.

No work remains in the selected research/documentation stage. The owner then selected specification synthesis/publication, recorded below. Bounded free-gameplay observation is complete; deeper measurements remain explicitly unclaimed. Artwork/backend handoff, background designs, child tickets, implementation and release remain later work.

## Specification publication

The owner explicitly invoked `mattpocock-skills:to-spec` after Q10 acceptance. Published [specification #76](https://github.com/loldlm1/juegamuchachon/issues/76), **Document REA-informed Culebreo tuning and adult presentation**, with `ready-for-agent`. The [local mirror](../specs/culebreo-reference-and-tuning.md) uses all seven requested sections and 90 numbered user stories. The Q10-approved artifact/semantic validation seam is retained without another interview. The specification formalizes documentation requirements and selected future direction; it does not authorize deferred application or artwork implementation.

Because the accepted package was uncommitted, publication includes readable source snapshots: [part 1](https://github.com/loldlm1/juegamuchachon/issues/76#issuecomment-6670243444) contains the glossary, discussion and reference study; [part 2](https://github.com/loldlm1/juegamuchachon/issues/76#issuecomment-6670245823) contains the observation summary, tuning guidelines and visual brief. Exact artifact names, byte counts and SHA-256 digests identify all six Q10 source artifacts. Those snapshots preserve the accepted package before this publication note, rather than claiming it was pushed to the default branch. Raw REA captures remain temporary outside the snapshots.

Read-back verification confirmed the issue is OPEN with `ready-for-agent`, its body matches the local specification except terminal newline normalization, both snapshot comments match their prepared payloads, and all six embedded artifacts match their recorded byte counts and SHA-256 digests. The specification's seven-section structure, 90 sequential story formats, body-size limit and path/snippet-free Implementation Decisions also passed direct validation.

No automatic ticket breakdown, implementation workflow, branch, commit, push, PR or deployment follows this publication. The published specification is available for the owner's next selected stage.

## Ticket breakdown and publication

The owner subsequently selected `mattpocock-skills:to-tickets` and approved the five-ticket breakdown with “Looks perfect!”. The [local ticket index](../tickets/culebreo-reference-and-tuning/README.md) links the five published documentation reader-outcome slices, individual approved source bodies and exact story/dependency manifest. [#77](https://github.com/loldlm1/juegamuchachon/issues/77), [#78](https://github.com/loldlm1/juegamuchachon/issues/78), [#79](https://github.com/loldlm1/juegamuchachon/issues/79) and [#80](https://github.com/loldlm1/juegamuchachon/issues/80) have no blockers; [#81](https://github.com/loldlm1/juegamuchachon/issues/81) verifies their final coherent package and is natively blocked by all four. All 90 stories have one primary owner.

Direct draft checks and independent review passed. Primary and independent publication audits verify five native sub-issues with `ready-for-agent`, exact approved descriptions/44 criteria, the four blocking edges and preserved parent title/body/state/labels/comments. The [publication evidence](../tickets/culebreo-reference-and-tuning/publication-verification.json) records both passes with no blockers. Those are publication-stage facts; the later execution selection is recorded below.

## Documentation execution selected

The owner then explicitly invoked `mattpocock-skills:implement-spec` with “Let's rock 'n' roll and build this out”. Follow the committed [specification 76 execution record](../work/spec-76.md) for the integration branch, immutable review baseline, ticket receipts, actual validation and one PR. The hybrid contract authorizes routine scoped Git/issue/PR operations for the accepted documentation deliverable; it does not select deferred application, artwork, background, real-payment, release or deployment work. Earlier no-execution/no-commit statements describe their original stage rather than revoking this later explicit grant.
