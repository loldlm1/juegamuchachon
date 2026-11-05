# Gusania observations for independent Culebreo design

Status: bounded public-reference research accepted in [Q10](../plans/culebreo-reference-discussion.md#research-stage-acceptance), 2026-11-05. This supplies evidence and candidate investigations for the [completed research discussion](../plans/culebreo-reference-discussion.md); it is not a selected implementation plan or a completed backend audit.

## Research boundary and method

Owner selected public browser research, including account-free gameplay, to inform original Culebreo design and documentation. Sources are the [public game](https://juegagusania.com/), [published rules](https://juegagusania.com/reglas), publicly delivered client logic and controlled free-room observations. No account was created, money contributed or paid competition entered. No source or artwork from the reference is incorporated into the project.

REA captured the initial landing page and a subsequent free-room scenario. An additional owned Chromium browser received ordinary pointer movement, Space holds and two retries through the project's existing Playwright installation while REA passively inspected it. REA supplied observation; Playwright supplied the continuous pointer/held-key input that the selected REA scenario interface does not expose. This was ordinary UI interaction, without altering game state through injected scripts or calling undocumented game endpoints.

The initial landing evidence is indexed in the discussion record. A portable [observation summary](culebreo-gusania-evidence.json) records subsequent Evidence IDs, dates, environment, capture limits and raw-export locations. Raw REA captures remain outside Git; the summary does not replace their full contents. No latency, FPS, browser parity, physical-phone acceptance, server correctness or payment delivery was measured.

## Observed free gameplay

| Observation | Evidence and limit | Useful original-project question |
| --- | --- | --- |
| A guest can choose free practice, enter an alias and start without creating an account. | REA scenario `ev_5c867bb8dce35ebb245aedd108ce47c7c6d63449d8fca7fcf1a978aad358d669`: free-room join used zero amount and received a player identity. This is a transient game identity, not a registered account. | Does our eventual public preview communicate the game before sign-in? Any change to current sign-in requirements is a separate product decision. |
| Free play in the reference exchanges game data with the server. | Actual free-room join, input messages and scene/result messages were captured. The bot label comes from the interface, not independent verification of every opponent. | Keep our selected browser-local Práctica boundary while investigating transferable presentation/input ideas. |
| An unsteered first run ended at the boundary. | Server message reported boundary death, length 50 and zero eliminations; the UI exposed a cause and retry/menu choices. The Space probe occurred after death, so that first run did not test active boost. | Present an understandable cause and next action. Our accepted boundary/comeback behavior differs and must retain its own explanation. |
| Pointer steering and held Space inputs can be exercised in free play. | A separate bounded Playwright run rotated the pointer around the viewport center, held/released Space and retried twice. This is functional input exploration, not a measurement of turn radius, boost price or fairness. | Evaluate steering response, earned-mass boost clarity and ownership cues against our existing size-aware steering rules. |
| The follow-up run exposed named-opponent collision messages, a boundary result and retry. | Supplementary operator output from three free lives; repeated reads of the final panel are not additional deaths. These observations do not reveal collision geometry or ordering. | Explain who/what caused a setback, retained score, protection and return in Culebreo's own rules. |
| The HUD exposes length, place, population and elimination feedback. | Passive REA inspection `ev_0bb70ade3afc4c30ab32826563dc995c018c49ff7c56b15434b1d4567aa65e61` observed length 71 and place 17 of 21, plus an elimination announcement. Population does not establish the number of humans; one snapshot is insufficient to diagnose announcement/counter synchronization. | Keep Culebreo's gameplay score distinct from financial results and show the player's position even outside the visible leaders. |
| A lightweight-mode notice appeared during the first desktop automation run. | UI observation only. It referred to a phone despite desktop Chromium; this does not identify the actual trigger, root cause or a transferable threshold. | Prefer device-neutral performance messages and measure our actual runtime before choosing thresholds. |

The passive observation ran from `21:19:10.263Z` to `21:19:20.681Z`, with origin filtering and no section truncation. It attached after the WebSocket had opened and retained no WebSocket connections/frames. Its accessibility data and request inventory do not provide the missing prior traffic. The controlled browser and temporary profile were closed afterward.

## Published competitive rules versus project rules

The reference's rules page was fetched without an account at `21:16:46Z`. These are publisher statements, not verified server implementation. Some financial configuration placeholders were blank in raw HTML, so no values were inferred.

| Published reference rule | Existing Culebreo boundary | Research treatment |
| --- | --- | --- |
| Money carried by a snake can transfer on a collision, with a deduction. | Gameplay score is earned mass; money is settled from the fixed match result with the selected once-per-pot commission. | Compare the clarity of feedback; do not conflate growth, score and money or adopt a second fee. |
| A player can initiate cash-out during play after a survival delay; disconnect has an associated exit path. | Finite match, locked roster, reconnect behavior and settlement at the terminal result. | Treat as an alternative product contract, not a backend optimization. |
| Entry protection is reciprocal and visually indicated. | Selected two-second protected reappearance has precise contact/collection rules. | Improve the visibility and explanation of our state without importing the reference's duration or effect. |
| Prize entities can carry operator-funded monetary rewards. | Existing bote and payout rules fund our rewards from the selected participants' entries. | Do not interpret illustrated pickups or reference rewards as approved new funding or mechanics. |
| A restart credits the currently carried value to the player's balance. | Saved valid outcomes settle once; platform interruption without a valid saved result follows full-entry refund/no-fee policy. | Preserve our recovery contract and compare only how recovery is explained. |
| Human-only paid play and solo/fair-play restrictions are stated. | Platform-owned bots are confined to Práctica; competitive admission is owned by the platform. | Useful subjects for clear original rules. Published restrictions do not demonstrate effective enforcement. |

The page also mentions waiting for a minimum population and room closure. It does not by itself establish an indefinitely persistent world, late-entry permissions or the actual scheduling/settlement implementation.

Project anchors: [game integration standard](../agents/games.md), [finite-match ADR](../adr/0002-finite-match-lifecycle.md), [recovery ADR](../adr/0005-recover-results-and-void-unfinished-matches.md), [selected snake specification](../specs/snake-primitive.md) and [accepted size-aware steering amendment](../work/spec46/stabilization-amendment.md). Earlier size-neutral proposals do not override that amendment.

## Candidate technical investigations

These are recommendations for subsequent design/validation work, not claims that the reference solved them or authorization to implement them.

| Candidate | Existing seam to reuse | Evidence that would justify a later change |
| --- | --- | --- |
| Stable camera and snapshot interpolation | Separate browser rendering, input/transport and authoritative simulation. | Representative traces distinguishing input-to-render delay, snapshot age, network delay and camera motion, with controlled before/after comparison. Client timing constants do not prove server tick rate. |
| Steering and boost readability | Accepted size-aware turns and boost paid from earned mass. | Short and long bodies, pointer/keyboard/touch inputs, clear boost eligibility/cost and no suggestion that faster motion guarantees profit. |
| Collision and protected-return feedback | Existing authoritative contact/comeback rules and saved outcomes. | Clear states for contact, retained/lost mass, temporary protection and collection eligibility; readable with crowded art and without relying on color alone. |
| Bounded rendering cost | Current simple geometry, approved gameplay asset roles and existing art lab. | Whole-game measurements on selected devices and workloads, separate from isolated-art measurements. Prefer measured simplification over speculative rewrites. |
| Hidden-tab and disconnected behavior | Existing competitive continuation/reconnect policy and browser-local practice. | Bound nonessential rendering/data work while preserving competitive time and authoritative outcomes. A frozen preview must not imply a paused paid match. |
| Separate refresh rates | Existing ranking/payment read boundaries and game snapshots. | Financial/ranking freshness labels, explicit loading/empty/failure states and bounded background refresh, without tying money displays to every render frame. |
| Trusted public financial summaries | Existing settlement/ledger plus a future confirmed-payment boundary. | Reconciliation against authoritative records, test-data exclusion, correction behavior and explicit periods. An approval flag or client announcement is insufficient proof of real Bs delivered. |

Prioritize observed Culebreo problems and measurable clarity/fairness gains. Do not adopt the reference's numeric constants, monolithic client structure, protocol layout or financial lifecycle for familiarity alone. No unfamiliar dependency is currently required for this research.

## Ranking and public trust recommendations

The owner selected net game gains as the ranking basis and [confirmed in Q9](../plans/culebreo-reference-discussion.md#resolved-ranking-clarification) that only accounts with a positive cumulative period total appear in the public list. Every losing match still counts before filtering. Existing code computes the signed sum of each settled prize minus its entry, with house commission reflected in the prize; it does not yet implement this future public filter, game-specific/historical views or benefit count. Deposits and withdrawals do not change that game result. Current operation is simulation-only; a real Bs public claim requires a future genuinely monetary cohort.

For the selected simple benefit summary, the population is unique participating accounts with eligible settled results in the selected period/scope. Sum all signed results for each account first, then count positive totals. Present the numerator alongside its denominator. Accounts with net zero or a loss remain in the denominator, even though absent from the public ranking. Do not infer a verified human count or a person's probability of future profit from these figures.

| Scenario | Correct interpretation |
| --- | --- |
| Entry 100 chapitas, prize 130 | Net game gain +30 chapitas. |
| +30 then -40 in the same period | Net -10; this account is not profitable for that period. |
| Deposit 100, later withdraw 100, no game | Game profit zero; a future confirmed real withdrawal could count as payment, not winnings. |
| +30 this week after -100 previously | Positive week, negative overall; date-range labels matter. |
| Future withdrawal requested for 100 Bs, player receives 95 Bs | A claim of 100 Bs delivered is unsupported; future payment-cost/received-amount semantics need explicit agreement. |
| Result saved but settlement pending | Exclude from settled-gain totals until settlement; later inclusion can revise the match's finish-date period. |
| Current test withdrawal completes | Simulated activity, not confirmed real Bs paid. |

Net game gains are a more informative performance measure than gross prizes or withdrawals; they are not a complete future take-home-after-provider-fees metric. A useful Spanish explanation is `Premios menos entradas de las partidas del período.` Do not deduct the house commission twice or label a sum that excludes losing matches as period net profit. Weekly Culebreo scope with daily/historical alternatives, the positive-net public filter and full-population benefit count are selected for the future design.

## Adult-tone direction and next design artifacts

The owner accepted adults 18+ and a more mature Venezuelan competitive-game direction. Retain the project's palette, typography and recognizable marks; make the original arena, decisions and player skill more prominent. Reduce diminutives and decorative mascot density where they weaken that hierarchy. Candidate language includes `Entra a la arena`, `Afina tus reflejos` and `Compite por el bote`; these are unapproved editorial examples, not financial promises.

The owner selected an eventual original gameplay background for each game and deferred those per-game designs. Future sketches should distinguish a gameplay demonstration, a static illustration and a real competitive spectator view. Local simulation and original captured footage have different CPU, transfer, freshness and maintenance costs. A motion/static comparison can resolve the presentation without prematurely selecting the engine. No technical approach, changed canonical motion guidance or background implementation is accepted here.

Artwork/backend handoff, story and tickets are later discussions. Weekly Culebreo scope, the positive-net public ranking with all losses counted, full-population benefit summary, current match/payout boundaries and eventual per-game backgrounds are recorded decisions. The accepted documentation package includes [tuning guidelines](../architecture/culebreo-tuning-guidelines.md) and the [adult-tone brief with original layout annotations](../plans/culebreo-adult-visual-brief.md). Background designs remain deferred. Application integration, new production artwork, live cash enablement and deployment remain outside the selected work.
