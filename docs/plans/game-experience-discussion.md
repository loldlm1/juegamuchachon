# First game and player experience discussion

Status: the owner approved the breakdown under explicitly selected `mattpocock-skills:to-tickets`; all 13 child issues **#47–#59** are published under [specification #46](https://github.com/loldlm1/juegamuchachon/issues/46). The [published ticket index](../tickets/snake-primitive/README.md) maps all 118 specification stories and 17 native dependencies. Primary and independent live audits passed. The parent remains open with `ready-for-agent` and unchanged body, title, labels and comments. Initial unblocked tickets: [#47](https://github.com/loldlm1/juegamuchachon/issues/47) and [#48](https://github.com/loldlm1/juegamuchachon/issues/48). The owner subsequently selected implementation; follow [its execution record](../work/spec-46.md) for the current state and authorization limits. The following refinement story remains deferred to a later new thread after primitive approval/merge.
Last updated: 2026-11-03.

## Current agreed primitive baseline

This scope summary incorporates the earlier accepted decisions and is now synthesized in the [published specification](https://github.com/loldlm1/juegamuchachon/issues/46). Older proposals and formerly open questions in the history below do not override that specification or add work packages.

| Area | Primitive `0.1.0` commitment |
| --- | --- |
| Playable game | One browser Canvas snake game, 2–12 participants, five-minute finite partidas, simple original shapes and a usable timer/score/control/result interface |
| Mechanics | Open circular arena; equal ordinary speed; length growth; boost that spends earned mass; self-body crossing; other-body collisions; mutual head-to-head loss/return; integer score is earned mass held at the deadline |
| Comeback | Selected time-based retention, half of lost mass becomes food, no extra kill points, and two seconds of protected return without collection or harmful contact |
| Prize/accounting rules | Selected adaptive payout schedule, 15% once-per-bote house fee, a positive premio for every participant, occupied-position tie sharing, exact financial cents, whole recargas/entradas and withdrawals supporting cents |
| Integration | Reuse existing accounts, admission, rooms, balances, settlement/recovery and Práctica boundaries; required per-game settings/statistics; independent release identity `0.1.0`; agreed device-local control customization |
| Validation | Correct outcomes, score/value accounting, settlement/recovery and functional 2–12-player play; record a representative twelve-player baseline and fix failures that prevent fair/correct play |

Initial tuning now accepted: arena area follows the locked starting participant count and stays fixed; natural food target is 20 one-point items per starting participant with replacement capped at one new point per participant per second; collision-food bundles preserve exact point value. These are defaults for a first test version, not separately developed game features or a guarantee of optimal balance. Smooth turning is the selected direction; the reference's exact server-side turn limit is not verified, so numeric turning parity must not be claimed.

**Deferred to a later new thread after primitive approval/merge:** final visual assets and polish, formal twelve-player/60-FPS/low-latency optimization acceptance, and improvements motivated by measured primitive findings. Native Flutter work, additional games and a generic plugin engine are not part of this primitive. Independent versioning and integration guidance are project conventions; they do not add a separate engine product to this story.

Remaining small constants and representation choices—starter dimensions, distance per point, world units, ordinary/boost/turn numbers, camera defaults and safe spawn geometry—are bounded implementation/tuning choices within the published specification. Preserve its selected behavior and resource bounds. Interrupted input follows the accepted ordinary heading continuation and held-boost release; Práctica follows the published browser-local setup. These player-visible behaviors are settled and do not require reopening the interview.

## Discussion history and evidence

The following sections preserve earlier questions, arithmetic and alternatives. Several earlier recommendations were superseded by later answers; they are not extra features or concurrently selected payout formulas. The current baseline and later accepted answers govern the primitive.

## Requirements originally stated by the user

- Focus on the game and the gaming experience, including how its bote supports enjoyable participation.
- Propose at least three games in order of fit: a strongest recommendation, a second option and a worthwhile third option that is less suitable.
- Prefer a broad distribution of premios, with most participants making a beneficio neto or recovering their entrada where feasible, and even last place recovering something.
- Make the game fun and approachable for young people and adults. Exclude casino games.
- Use [Gusanía](https://juegagusania.com/) as the strongest reference, while improving its experience and rules. The user is open to a snake game inspired by Slither.io with a different identity.
- Provide reference videos to help assess the options.

## Existing decisions and facts

- [ADR 0002](../adr/0002-finite-match-lifecycle.md) selects finite partidas with participants locked at the start and premios settled at the end. A persistent arena with entry and cash-out during play would revisit that decision.
- Current room defaults support 2–12 participants. The [earlier discussion](platform-architecture-discussion.md#economics-boundary-and-deferred-game-design) deliberately defers the final game, commission and prize distribution. Its 15% commission is a provisional simulation baseline.
- [GLOSSARY.md](../../GLOSSARY.md) distinguishes bote, premio, entrada and beneficio neto. Receiving a premio does not establish a beneficio neto; the latter is premio minus entrada.
- The current public catalog has no completed first game. Its staging example pays only the highest score, sharing ties; that fixture is not a selected production game or payout policy.
- [ADR 0007](../adr/0007-test-and-purchased-chapitas.md) distinguishes current, nonredeemable chapitas de prueba from future chapitas compradas. Current gameplay and payments are simulated; cash activation remains separate.
- [ADR 0008](../adr/0008-registration-verification-and-consent.md) does not establish age eligibility for a future cash mode. Broad gameplay appeal does not settle that separate question.

## Reference findings

Checked on 2026-11-03 using public primary pages. These describe references, not adopted rules.

- [Gusanía's rules](https://juegagusania.com/reglas) describe a snake arena: steer, collect food, grow and force opponents to collide. Boost costs length. Eliminating someone transfers a configured share of their carried value to the eliminator, and the house keeps the rest. A player may request departure and must survive three seconds to secure the carried value in their account; elimination loses that value. This is an open arena with voluntary cash-out, not a finite ranked bote with a guaranteed recovery amount for last place. Its [public configuration](https://juegagusania.com/api/yo) showed a 15% elimination-transfer commission when checked; it is not equivalent to this project's once-per-bote fee. The rules also describe house-funded golden worms that add value when collected. These are additional funding, not proof that entries alone support broad profitability; the reviewed material does not establish a guaranteed funding amount or frequency.
- [Stumble Guys](https://www.stumbleguys.com/) provides an obstacle-race reference. Its standard elimination format is inspiration; a proposed checkpoint race here would need its own rules to keep participants involved.
- [Voodoo's Paper.io description](https://voodoo.io/games/paper-io) explains capturing territory by extending a vulnerable trail, with elimination when an opponent touches it. This provides a territory-control reference, not a selected multiplayer or financial design.

## Ranked proposals and selected direction

The ranking is design judgment about this project's stated needs, not measured audience preference. Names below describe game types, not selected branding. Use independently created code, names, visuals, maps, audio and text for the eventual game.

| Rank | Proposed game | Why it fits | Possible adaptation for this project | Main tradeoff |
| --- | --- | --- | --- | --- |
| 1 | Snake collection arena, inspired by Gusanía / Slither.io | Closest to the user's strongest reference; steering and boost offer a short explanation and opportunities to outmaneuver larger opponents. | Finite rounds; respawns without another entrada; preserve some earned round progress after collisions; distribute the final bote by published rules. | Responsiveness and comeback rules are crucial; carrying versus securing score could add complexity. Repeated kills and coordinated point transfers need scrutiny. |
| 2 | Obstacle race, inspired by Stumble Guys | A recognizable goal, visible progress and humorous setbacks; checkpoints can soften mistakes. | A timed race or lap contest with checkpoints and broad ranked premios. | More map and physics work; finishers' activity, device differences and collision fairness need decisions. |
| 3 | Territory capture, inspired by Paper.io | Simple movement with room for tactical choices and visible progress. | Finite rounds; score for controlling space; recover after a cut while retaining some prior achievement. | Less immediately understandable, with early-leader advantage and incentives for players to divide the map informally. |

The user selected the snake arena first and considers the obstacle race and territory game likely subsequent games, without authorizing their implementation. The adaptations remain proposals, not mechanics or formulas already selected. Round score is not a wallet balance; preserving score does not itself guarantee a particular premio. A last-place recovery amount would be a published economic rule funded from the available prize pool.

Reference videos:

- [Slither.io gameplay, official channel](https://www.youtube.com/watch?v=fvH2YDnkiLc): movement, growth and encounters between small and large snakes.
- [Stumble Guys gameplay trailer, Nintendo of America](https://www.youtube.com/watch?v=wSlpZ96N5aM): obstacle-course movement and setbacks.
- [Paper io 2 official gameplay trailer, QubicGames](https://www.youtube.com/watch?v=tjnyIiCkp9Q): capturing territory and vulnerable trails.

These videos illustrate gameplay, not proposed payout rules. No Gusanía gameplay video was needed to establish its public rules.

## Prize distribution tradeoff

For an entry-funded partida without external funding:

`sum of premios = bote - house commission`

Consequently, aggregate beneficio neto across participants equals the negative commission. Some players can profit while others lose part of their entrada. Everyone recovering their full entrada is impossible with a positive commission and no additional funding. Raising the minimum premio leaves less available for top places. Repeated play also does not guarantee that an individual will recover previous losses.

Illustration only, using the existing provisional 15% fee: twelve entradas of 100 chapitas de prueba create a bote of 1,200; commission is 180 and the available premios total 1,020.

| Place | Premio per participant | Beneficio neto per participant |
| --- | ---: | ---: |
| 1 | 130 | +30 |
| 2 | 120 | +20 |
| 3 | 110 | +10 |
| 4–5 | 105 | +5 |
| 6–7 | 100 | 0 |
| 8–12 | 50 | -50 |

Five participants profit, two break even and five recover half their entrada. Seven avoid a net loss, which is different from saying a majority profits. This demonstrates a possible tradeoff, not the recommended final table, a guaranteed outcome or evidence of equal chances. It does not generalize automatically to smaller rooms; with two participants and a positive fee, both cannot break even or profit without extra funding.

The example also makes the jump from eighth to seventh much larger than the jump from second to first. A final design must consider incentives to compete for first place, keep playing when behind and avoid deliberate inactivity. The fee, minimum recovery, payout curve, participant-count behavior and eligibility conditions remain open.

## Round-one answers and accepted decisions

- **Q1 accepted:** design the snake arena first; preserve the other two as probable subsequent game directions.
- **Q2 modified; exact target unresolved:** the user likes the illustrative distribution but wants first place to double its profit, potentially taking the difference from the lowest positions. Do not interpret this as acceptance of a particular multiplier: doubling the original net profit (+30 to +60) means a premio of 160 on an entrada of 100; receiving twice the entrada means a premio of 200 and beneficio neto of +100. The user wants future versions to be able to change prize rules.
- **Q3 accepted:** ordinary premios are funded by participant entradas minus the total house commission. Promotions and bonuses are separate future room features; do not rely on them to balance this game's initial economics. The fee percentage remains unconfirmed.
- **Q4 accepted in direction:** prioritize ordinary phones with desktop support. The user requests clarification of Canvas/HTML5 rendering and a future Flutter Android/iOS path. No new renderer dependency or mobile app is selected or authorized yet.
- **Q5 clarified:** family-friendly describes the game's experience and tone. The user does not select younger-player-only practice restrictions or additional payment prompts; they express a desired audience that could also fund participation. Country-specific company law and cash eligibility are deferred to separate work. Record the desired audience without treating terms acceptance as established permission or proof of eligibility. Existing simulated-release and cash-activation boundaries remain in force; no new access rule is introduced here.

## Winner target and smaller partidas

The user's request to increase first place addresses the tradeoff in Q2. Both following illustrations conserve the same 1,020 prize pool, while keeping seven participants at or above their entrada:

| Place | Double the original net profit | Receive twice the entrada |
| --- | ---: | ---: |
| 1 | 160 (+60 net) | 200 (+100 net) |
| 2 | 120 | 120 |
| 3 | 110 | 110 |
| 4–5, each | 105 | 105 |
| 6–7, each | 100 | 100 |
| 8–12, each | 44 | 36 |

These are interpretations and arithmetic examples, not accepted payout tables. Future prize versions are compatible with the platform's existing saved fee/rule/payout contracts. Changes should apply to newly created rooms and preserve previously published room conditions and saved match settlement rules, as already selected in the platform discussion.

Payouts must use the actual participant count locked at start. At an entrada of 100 and an illustrative 15% fee:

| Participants | Bote | House commission | Available for premios |
| --- | ---: | ---: | ---: |
| 2 | 200 | 30 | 170 |
| 3 | 300 | 45 | 255 |
| 4 | 400 | 60 | 340 |
| 6 | 600 | 90 | 510 |
| 8 | 800 | 120 | 680 |
| 12 | 1,200 | 180 | 1,020 |

With zero or one participant, no partida starts and no entrada is committed. One waiting participant may leave and release their reserva de entrada. With 2–11 participants, the existing room-start rules allow a partida to begin; a full room is not required. Do not calculate premios as if absent seats had contributed or add platform-owned bots to fill them.

For two participants the entire available pool is 170, so a premio of 200 is impossible. A premio of 160 leaves only 10 for the other player. If a proposed minimum recovery were 50, the maximum first premio would be 120; with three participants and the same minimum it would be 155. These conditional examples demonstrate the funding limit, not a selected minimum or allocation algorithm. A majority breaking even is an aim to assess by participant count, not a promise for every 2–12-player partida.

Recommendation pending user confirmation: preserve small partidas and reduce the winner's target where needed to protect a meaningful lower-place recovery. Specify the full schedule for 2–12 participants and show the applicable distribution before start. The exact floor and curve depend on the user's winner-target, fee and recovery-priority answers.

## Canvas and future mobile clients

The existing fixture already uses Canvas 2D, consistent with [ADR 0001](../adr/0001-browser-rendered-games.md). This is a transport/rendering example, not a finished snake engine or performance evidence. Its current rendering follows periodic snapshots; a responsive snake game will need an independent animation loop, appropriate presentation smoothing and measured input/network behavior.

Recommendation pending confirmation: start with HTML5 Canvas 2D and a small TypeScript browser client, keeping rendering, input and network handling separate. Phoenix remains authoritative for competitive movement, collisions, scores and outcomes. Solo Práctica remains browser-local as already agreed. Use ordinary HTML for surrounding interface elements. Choose an additional game library only if concrete game requirements justify it.

Canvas is a browser drawing API, not a complete multiplayer engine or a guarantee of speed. A modest 2D game can be lightweight, but asset size, drawing work, resolution, device performance and network behavior must be measured. Primary references: [Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API), [Canvas optimization](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas), [animation frames](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame).

Two future Flutter paths are feasible design directions, not work in this feature:

- Reuse the HTML/Canvas game inside a Flutter WebView. Flutter's official [webview_flutter](https://pub.dev/packages/webview_flutter) embeds Android WebView and iOS WKWebView. App lifecycle, touch, sessions, audio and performance need mobile validation.
- Reimplement the game client in Dart, potentially using [Flame](https://github.com/flame-engine/flame), while retaining Phoenix authority and versioned game contracts. Compatible assets can be reused; TypeScript code does not automatically become a Dart client. Direct Dart networking requires deliberate Phoenix Channels and authentication integration; generic WebSocket support alone does not implement the existing protocol.

The architectural separation supports both routes; it does not guarantee mobile performance or establish a measured increase in concurrent server capacity. Neither a Flutter app nor a reusable multi-game engine framework is authorized by this discussion.

## Round-two answers and accepted decisions

- **Q6 clarified toward an adaptive formula:** the user refers to the original twelve-participant example and wants the prizes to adapt to participant count and bote. Do not treat a fixed two-times-entry first prize as selected. The exact winner uplift remains part of the requested recommendation.
- **Q7 design request, not an accepted curve:** propose a descending cascade with small drops among positions 1–3, medium drops through positions 4–7 and larger drops through positions 8–12; last place must still receive money. Adapt relative positions for smaller partidas, explain plainly and show examples. The user expressly invites tuning. Preserve the earlier goal of broad entry recovery as a tradeoff to resolve, not a universal profitability guarantee.
- **Q8 accepted:** start with a 15% once-per-bote commission. Configure commission, room allocation and other game settings independently for each Juego, with game-specific statistics. The current singleton implementation does not already satisfy this separation. See [ADR 0009](../adr/0009-isolate-game-settings-and-statistics.md).
- **Q9 accepted:** Canvas browser rendering, with a possible future Flutter WebView reuse path. A directly rendered Dart/Flutter client would still be separate client work; a native app is not authorized by this discussion.
- **Q10 accepted in direction:** collision followed by reaparición in the same timed partida, without another entrada. The user proposes zero score after an early collision and greater retained score after a later collision, with careful abuse prevention. Score meaning, retention percentages, mass drops, protection and respawn placement remain unresolved.
- **Q11 modified and accepted:** five minutes of playing time initially, configurable in that game's settings. Do not conflate this with the existing waiting-room countdown or change a running partida's duration.

## Proposed adaptive cascade: two explicit tradeoffs

Historical round-three comparison: the user subsequently changed the priority to stronger winning prizes and a positive payment for everyone. The broader-return recommendation below is superseded by the round-four direction, and its numerical curve is not selected.

Both candidates below are original design proposals awaiting selection. They use the same algorithm, the selected 15% house commission, and a proposed minimum premio of 25% of the entrada. Their different weights demonstrate the tradeoff between higher first-place profit and more participants covering their entrada.

Plain-language procedure:

1. Take the house's 15% once from the actual bote.
2. Set aside a quarter of each entrada as that participant's minimum premio.
3. Distribute the remaining pool by final position, using small steps near the top, medium steps in the middle and larger steps toward the bottom.

For twelve entradas of 100, this means 180 for the house, 300 for the twelve minimum premios and 720 distributed by position. Final premios total 1,020. The minimum is part of the premio, not an additional refund or extra house funding.

| Position | Broader entry recovery, recommended for the original goal | Stronger first prize |
| --- | ---: | ---: |
| 1 | 109.81 | 129.35 |
| 2 | 108.96 | 124.13 |
| 3 | 108.11 | 118.91 |
| 4 | 106.41 | 111.09 |
| 5 | 104.72 | 103.26 |
| 6 | 103.02 | 95.43 |
| 7 | 101.33 | 87.61 |
| 8 | 86.06 | 75.09 |
| 9 | 70.79 | 62.57 |
| 10 | 55.53 | 50.04 |
| 11 | 40.26 | 37.52 |
| 12 | 25.00 | 25.00 |
| Total | 1,020.00 | 1,020.00 |

The broader-return candidate gives seven positive net results at twelve participants, at the cost of only 9.81 net for first place. The other gives five positive net results; sixth and seventh lose 4.57 and 12.39 respectively. Neither doubles the winner's original +30 net profit. Maintaining a gentle top-to-bottom cascade, a meaningful last-place floor, broad entry recovery and a much larger first prize are competing goals; the user must select the priority rather than have it silently assumed.

Before cent rounding, the broader-return candidate drops approximately 0.85 between top places, 1.70 through the middle and 15.27 through the lower band. The stronger-first candidate drops about 5.22, 7.83 and 12.52. There are deliberate slope changes at the bands, including the transition from seventh to eighth; incentives near those transitions need playtesting.

Examples of the broader-return candidate at the same 100 entrada:

| Participants | Premios in final-position order | Cover their entrada |
| --- | --- | --- |
| 2 | 145.00 / 25.00 | 1 of 2 |
| 3 | 119.24 / 110.76 / 25.00 | 2 of 3 |
| 4 | 117.07 / 112.16 / 85.77 / 25.00 | 2 of 4 |
| 6 | 112.89 / 110.78 / 106.91 / 94.61 / 59.81 / 25.00 | 3 of 6 |
| 8 | 111.26 / 109.91 / 107.57 / 104.86 / 98.20 / 73.80 / 49.40 / 25.00 | 4 of 8 |
| 12 | As above | 7 of 12 |

This is adaptive by relative rank, not by selecting the first few rows of the twelve-player table. It does not guarantee a majority covering entry at every participant count. Another consequence: first place receives a higher multiple in two-player partidas than in twelve-player partidas, because the curve distributes more broadly in larger fields. A monotonic increase in first prize as seats fill is not a property of these candidates; if that is required, the formula needs revisiting.

### Precise proposal for review and later implementation

Let `n` be the actual participant count locked at start, `E` the equal entrada, `P` the bote minus its once-calculated commission, and `B` the proposed quarter-entry minimum rounded upward to a centésima. The remaining pool is `R = P - n*B`.

For position `r`, map its relative rank to `x = (r-1)/(n-1)`. Interpolate straight-line weights through:

| Relative rank | Broader-return weight | Stronger-first weight |
| --- | ---: | ---: |
| 0, first | 1.00 | 1.00 |
| 2/11, third of twelve | 0.98 | 0.90 |
| 6/11, seventh of twelve | 0.90 | 0.60 |
| 1, last | 0.00 | 0.00 |

The provisional premio is `B + R * weight / sum(all participant weights)`. At exactly twelve participants these anchors reproduce the requested three bands. Other counts sample the same relative-rank curve. With a different future commission the residual pool changes; do not treat 60% as a fixed second pot independent of that commission.

Calculate money exactly in centésimas, round provisional amounts downward, and allocate remaining centésimas by largest fractional remainder, with better position as a deterministic remainder tie break. This is an allocation proposal, not an implemented settlement policy. Tiny entries and incompatible fee/minimum combinations must fail configuration validation rather than silently violate the published positive minimum; preserving meaningful rank differences at cent precision may require a minimum entrada. The selected initial 15% fee is compatible with the illustrated quarter-entry minimum. Future fee changes require checking the entire 2–12 participant schedule.

Actual tied game scores need a separate agreed placement/prize rule. A proposed rule is to combine the premios for the positions occupied by the tied players and divide equally, differing only by a centésima when precision requires it. No random money tie break is proposed.

Arithmetic verification, not gameplay testing: both candidates conserve prizes plus commission, preserve a positive quarter-entry floor rounded upward, and remain nonincreasing by position for all participant counts 2–12, nine tested entrada amounts (including fractional chapitas) and five tested fee rates from 0% to 50%. This does not validate every possible admin setting or establish player enjoyment, equal chances or abuse resistance.

## Independent game settings and statistics

The user's per-game approach is selected in [ADR 0009](../adr/0009-isolate-game-settings-and-statistics.md). The admin Juegos area should expose settings for the selected game, including commission, entrada, room allocation, player limits, practice/competition availability and five-minute default playing duration. Relevant rule/profile versions remain associated with the game and frozen for offered rooms and their partidas.

Current facts: `Rooms.Settings` uses singleton id 1; the game catalog has individual availability flags but no per-game financial/duration settings. Fixture duration is hardcoded to 10 or 90 seconds. Admin inspection aggregates matches without the requested independent game scope. These are new requirements, not already working capabilities.

Game-specific statistics must attribute rooms, partidas, participants, entries, settled premios and actual house commission to that game. Historical values use actual saved results and their original rules, not the game's present commission. Independent settings do not create additional server capacity: allocations remain within the platform's validated aggregate budget. No capacity increase or new analytics platform is authorized here.

## Proposed time-dependent reaparición

The user selected timed respawns and a direction of greater late retention. In the following round the user accepted ranking by the earned mass currently held at the end, with the starter body excluded from score. The numerical retention proposal below still needs acceptance; the scoring model itself is now settled.

Conditional on that model, retain a fraction of the participant's immediately preceding earned mass when a collision occurs. During the first 20% of playing time retain zero, then increase smoothly between these illustrative checkpoints:

| Elapsed fraction | Five-minute example | Earned mass retained |
| --- | --- | ---: |
| 0–20% | First minute | 0% |
| 40% | Minute 2 | 20% |
| 60% | Minute 3 | 40% |
| 80% | Minute 4 | 60% |
| 100% | Deadline, no further play | 70% |

Use fractions of total playing time so a future configured duration preserves the same progression. The last row describes the endpoint of the curve, not permission to respawn after the deadline. At a four-minute collision, 1,000 earned mass would retain 600; another collision at that same retention retains 360. Repeated deaths compound the loss; they never return a fraction of a historical best or grant points because the clock advanced. A player with zero earned mass retains zero even late.

This softens late loss for leaders as well as trailing players. It is not established as a relative comeback advantage or as abuse-proof. If retaining rank while returning with a tiny, faster or protected body is allowed, intentional death can become a mobility or escape strategy. Returning body size should therefore correspond to retained earned mass under the proposed model, with respawn delays, placement and temporary interaction limits still to decide.

Potential safeguards for later selection and validation:

- Edible drops may come only from lost mass, never the full pre-collision mass while another share is retained; starter mass must not become farmable food. Deliberately destroying a portion of lost mass would further reduce transfer recycling, but no such percentage is selected.
- Avoid added points for kills, deaths or respawns. Even conserved transfers can funnel mass between collaborators, so this is not a complete collusion defense.
- A protected respawn cannot collect, attack or act as a harmful obstacle. A suitable free spawn area and a brief inactive return reduce easy resets and spawn trapping, without proving those incentives absent.
- Disconnect/reconnect must not reset score, life, playing time or protection. Resolve each collision once and include its loss before final ranking even if a return delay has not finished at the deadline.
- Cumulative collection scoring can count transferred/recollected mass repeatedly; if selected instead, it needs a distinct scoring design rather than inheriting the proposed mass-conservation claims.

One-off arithmetic checks sampled five starting scores and every second of the five-minute retention curve: retained mass never increased the prior score, every positive score lost mass on collision and retained plus lost mass conserved the prior total. No game simulation, network test, abuse trial or playtest has run.

## Round-three answers and accepted decisions

- **Q12 priority explicitly changed:** stronger winning prizes and a positive payment for every participant replace the earlier priority that most players cover their entrada. The user likes the twelve-participant stronger-first example as a direction but rejects the current small-room behavior and requests careful adjustment for 2, 3, 4 and 6 participants. Do not keep recommending the broader-return curve or treat its majority-entry-recovery aim as a requirement. No exact first-prize multiplier or minimum percentage is accepted.
- **Q13 accepted:** final score is earned mass held at the deadline, excluding starter body size. Collection history, former maximum score and chapita balances do not replace this score.
- **Q14 does not answer ties:** the response discusses small-room attractiveness and asks for scoring without decimals and mostly fixed chapita amounts. Record whole-number game scoring as the requested direction, but distinguish it from financial quantization. The tie-sharing question remains unanswered. [ADR 0007](../adr/0007-test-and-purchased-chapitas.md) still permits two-decimal chapita amounts; no whole-only wallet change is selected.
- **Q15 accepted with customization:** continuous steering plus boost, as in the reference game, with player-changeable control buttons. The desktop/touch customization surface and preference storage scope remain to be clarified. Input preferences belong to the player and must not change another player's controls or the game's economic settings.

## Revised small-room proposal, accepted in round four

Keep the stronger twelve-player shape while improving lower-place recovery in small rooms and making first prize increase as participants join. At the selected 15% fee and a 100 entrada, propose these endpoints:

- First prize rises from 120 with two participants to 130 with twelve.
- The minimum premio falls from 50 with two participants to 25 with twelve, because larger fields support more rewarded positions.
- Between those endpoints, distribute the rest with the stronger-first relative-rank curve. The user subsequently accepted this schedule as the first balancing baseline in Q16; later versions remain possible.

Whole-chapita illustration with exact pool conservation:

| Participants | Premios from first to last | Total premios | First-place beneficio neto |
| --- | --- | ---: | ---: |
| 2 | 120 / 50 | 170 | +20 |
| 3 | 121 / 86 / 48 | 255 | +21 |
| 4 | 122 / 98 / 75 / 45 | 340 | +22 |
| 5 | 123 / 103 / 89 / 67 / 43 | 425 | +23 |
| 6 | 124 / 109 / 96 / 81 / 60 / 40 | 510 | +24 |
| 8 | 126 / 115 / 106 / 95 / 84 / 68 / 51 / 35 | 680 | +26 |
| 12 | 130 / 124 / 119 / 111 / 103 / 95 / 88 / 75 / 63 / 50 / 37 / 25 | 1,020 | +30 |

Every displayed participant receives a premio. In these examples one profits at 2, 3 and 4 participants, two profit at 6 and five profit at 12. Receiving a positive payment still does not mean recovering the entrada or previous losses. The endpoints give small-room losers a more substantial return than the former fixed-quarter minimum; they do not maximize duel winner profit. This is the accepted first balancing baseline, not a claim of optimal fairness or tested attractiveness.

### Exact review formula

Use actual participant count `n` locked at the start and actual prize pool `P` after the house fee, calculated once under the saved fee rule. Define the first-prize target and per-participant minimum as shares of that pool:

`W = P * (n + 118) / (85*n)`

`B = P * (110 - 5*n) / (170*n)`

At 15% commission these give the 120-to-130 first-prize targets and 50-to-25 minimum targets on a 100 entrada. Expressing them as shares of the actual pool makes future fee changes scale available prizes instead of assuming missing funds. Those entry-relative return percentages are specific to the selected 15%; future conditions must disclose their recalculated schedule. They are not fee-independent guarantees.

For the chosen allocation unit, round `W` downward and `B` upward. Reserve the first prize and the minimum for the other participants. For three or more participants, distribute `P - W - (n-1)*B` among positions 2 through n using the previously described stronger-first weights, sampled at relative rank `(r-1)/(n-1)`; the last weight is zero. Apply largest fractional remainders among those positions to distribute the remaining allocation units. In the two-player case the targets sum to `P`, so first receives the pool minus the rounded minimum. All quantization must be joint; independently rounding targets without conservation is not acceptable.

The displayed whole-prize schedule uses a one-chapita allocation unit, a 100 entrada and a prize pool exactly divisible by that unit. A centésima unit supports fractional cases. The rule for choosing whole units versus centésimas, handling true ties and accepting or rejecting settings remains pending; this is not an implemented general-purpose financial policy. Validate the entire supported participant schedule before accepting an entrada/fee combination. Do not round the total house fee to whole chapitas merely to produce an integer prize pool.

Numerical evidence: exact-rational checks verified the 100-entrada whole-prize schedule for every participant count 2–12, including positive prizes, descending order, increasing first prize and total conservation. Another 220 sampled cent-based allocations covered all 2–12 counts, four entradas (1, 10, 100 and 100.03) and five fee rates (0%, 5%, 15%, 20%, 50%), using the repository's actual fee rounded downward once. Positive minima, order and conservation passed for these samples. This is neither exhaustive configuration validation nor gameplay testing. An initial expected value for the fractional example incorrectly rounded its fee upward; correcting the expectation to the actual downward rule gives gross 200.06, commission 30.00 and premios 120.04 plus 50.02.

## Whole points, chapita precision and unresolved ties

Game score is an integer measure of earned mass, not a chapita amount. Retained score after a collision is rounded down to whole points; the retained and lost portions must still reconcile exactly. Q19 subsequently accepts the proposed retention percentages as the first playtest version.

The user's preference for fixed amounts can be supported with published whole-chapita prizes where appropriate, as in the revised 100-entrada illustration. Whole-only financial settlement cannot be applied universally while preserving exact fees and equal tie splits:

- Three entradas of 10 create a bote of 30, commission 4.50 and prize pool 25.50. Whole prizes alone cannot exhaust that pool.
- Two entrants of 1 leave a prize pool of 1.70, which cannot fund two positive whole-chapita prizes.
- Tied players occupying the revised three-player first/second prizes of 121 and 86 would share 207 as 103.50 each under the proposed tie-sharing rule.

Accepted in Q17: always use integer game points, prefer whole ordinary premios when the selected schedule supports them, retain exact hundredths for fractional cases and ties, and display whole amounts compactly as the platform already does. [ADR 0007](../adr/0007-test-and-purchased-chapitas.md) retains the credit's two-decimal precision. Whole-number funding inputs are a separate new policy recorded below; do not silently alter the commission, discard residual value or choose unequal tie prizes to hide decimals.

## Control customization

The core steering/boost scheme and ability to rebind controls are accepted. Q20 accepts remappable desktop keys/buttons and mobile joystick handedness plus boost-button placement, saved per device/browser. Account synchronization and a general-purpose free-layout editor are not selected.

Changing a binding must stop its previous held action; losing focus or cancelling a touch must not leave boost stuck. Recommended editing locations are the lobby and Práctica. An individual controls menu must not pause the shared partida. Exact in-match editing behavior, touch-layout choices and storage scope remain open.

## Round-four answers and accepted decisions

- **Q16 accepted:** use the revised rising winner target and higher small-room minimum, including the displayed 100-entrada schedule, as the first balancing baseline.
- **Q17 accepted with new funding request:** integer game points; whole ordinary premios when feasible, exact centésimas when needed. New recargas should accept positive whole amounts only; withdrawals may contain fractional amounts. A whole-number input policy does not remove fractional balances or premios. It does not establish whole-number entradas, which need their own answer. See [ADR 0010](../adr/0010-whole-top-ups-and-fractional-balances.md).
- **Q18 accepted subject to a mathematical condition:** tie sharing must preserve the payout formula's total and leave the other participants' prizes unchanged. The user requests examples including more than two tied participants. The verified tie-block rule below satisfies those conditions; do not reopen an unconditional confirmation gate merely because examples were requested.
- **Q19 accepted:** the proposed time-dependent retention curve is selected as the first version to test: zero through the first 20% of playing time; 20%, 40%, 60% at 40%, 60%, 80% elapsed; 70% at the deadline, with smooth interpolation and downward rounding of the player's immediately preceding earned mass. No late points are granted without prior earned mass. Balance and abuse resistance remain untested.
- **Q20 accepted:** desktop key/button rebinding and mobile handedness/boost-button placement, saved per device/browser. No account synchronization is included.

## Whole-number funding input

Interpret funding as recarga input: positive whole chapitas, for example 50 or 100; a fractional amount such as 50.50 is rejected rather than truncated. Withdrawals can be whole or have up to two decimals, for example 50 or 50.25. Wallet balances, committed entries, fees and awards retain exact centésimas, including historical fractional transactions. A fractional remainder from prizes remains available in the wallet and is not rounded away because recargas use whole numbers. Numerical whole values may be normalized in input handling; presentation should request an integer amount rather than accepting nonzero fractions.

Current implementation accepts fractional recargas and withdrawals through the shared money parser. The new request therefore changes future top-up input validation, not the underlying currency precision. Q21 subsequently accepts positive whole-chapita admin-configured entradas too; earlier room offers and historical transactions retain their original values. This discussion authorizes documentation only; it does not implement payment changes or activate cash transactions.

Proposed technical rounding detail for later specification: choose one allocation unit for the saved entry/fee prize profile across all supported participant counts. Prefer whole chapitas only when the complete 2–12 schedule has integral pools and feasible ordered positive prizes; otherwise use centésimas consistently. Actual tied blocks still split their occupied awards at cent precision. This avoids switching precision as seats join, which could otherwise make a rounded first prize decline slightly at some smaller stakes. This detail still requires full configuration validation and is not application behavior already implemented.

## Tie examples and invariants

Compute the ordinary position prizes using the accepted participant count and saved rules. For each group with equal final score, combine only the prizes of its occupied positions and divide that block among the tied participants. The next distinct score follows those occupied positions: a three-way tie for second occupies second through fourth, so the next player is fifth. Participant count, fee, total awards and every outside award stay unchanged.

Six players with entrada 100 have the ordinary awards 124 / 109 / 96 / 81 / 60 / 40. If three players tie for second, their block is `109 + 96 + 81 = 286`:

| Result | Premio |
| --- | ---: |
| First | 124.00 |
| Joint second, participant A | 95.34 |
| Joint second, participant B | 95.33 |
| Joint second, participant C | 95.33 |
| Fifth | 60.00 |
| Sixth | 40.00 |
| Total | 510.00 |

Further verified cases:

- Three tied for first among twelve share `130 + 124 + 119 = 373`: 124.34 / 124.33 / 124.33. Fourth through twelfth keep their ordinary awards.
- Four tied for first among six share 410: 102.50 each. Fifth and sixth keep 60 and 40.
- All six tied share 510: 85 each. All twelve tied share 1,020: 85 each. On a 100 entrada this is a net loss of 15 per participant, funding the selected house commission; a tie does not create additional funding.

Divide tied block totals in centésimas: each gets the integer quotient and a deterministic subset gets one remaining centésima. Use the saved participant order for the unavoidable cent remainder, consistently with a published rule; it is not a random outcome tie break. Tied awards differ by at most one centésima. An average within the occupied range preserves the positive minimum but cannot promise every tied player a net profit. A fixed remainder order is reproducible, not evidence of perfect fairness over repeated ties.

Exact arithmetic checked every contiguous group of 2 or more occupied positions for each 2–12-participant schedule, 286 cases. Each conserved total awards, retained all outside prizes and positive payments, and limited tied differences to one centésima. Three-way, four-way and all-player examples above passed. These are mathematical checks, not application or gameplay tests.

## Food, boost and return rules, accepted in round five

The user accepted the following initial interaction rules in Q22–Q24. Their balance and abuse resistance still need testing:

- **Lost food:** half of the earned mass actually lost in a collision becomes collectible food, rounded down to whole points; the rest disappears. Retained mass and starter body never become food. Add no independent kill points. For example, 100 before a 60%-retention collision leaves 60 retained, 20 as food and 20 removed. This makes voluntary transfers costly but does not prevent collusion.
- **Boost:** spend currently held earned mass, with spent points disappearing rather than becoming another player-to-player food-transfer channel. Stop boost when its next cost cannot be paid. Choose its speed and consumption rate after ordinary growth and movement are specified; integer arithmetic must not make short taps or small scores free.
- **Return:** reappear in a suitable free location with starter body plus retained earned mass, with size corresponding to score. Use a two-second protected return as the first test setting, without a separate two-second inactive delay. During protection the player can steer but cannot collect, harm, block or be harmed by other players. Neither rejoining nor repeated input resets the return clock. Transitioning safely out of protection and exact spawn geometry still need design and testing.

One-off integer checks for the half-food rule covered five starting scores at each second of the selected five-minute retention curve: retained plus edible plus removed mass equalled the original score. This does not establish anti-collusion behavior; the user subsequently accepted the rule as the first test baseline.

## Round-five answers and accepted decisions

21. **Accepted:** new admin-configured game entradas are positive whole chapitas, in addition to whole recargas. Awards, balances and withdrawals retain centésimas. [ADR 0010](../adr/0010-whole-top-ups-and-fractional-balances.md) now records both input constraints.
22. **Accepted as an initial test rule:** half the lost earned mass becomes food, rounded down to integer points; the rest disappears. There are no extra kill points.
23. **Accepted:** boost consumes held earned mass and removes what it spends. Its speed and consumption rate are still to decide after normal movement and growth.
24. **Accepted:** two seconds of protected reappearance, steering allowed but collection, blocking and harmful contact disabled. Match time continues, and returning size matches retained mass.

The user remains unclear about the draw table and requests a concrete live example showing the house and participant arithmetic. Answer that clarification before moving the interview to additional design choices; do not reopen Q21–Q24.

## Named-player match walkthrough

This is a simulated accounting example of the agreed design, not a played or deployed match. Six players enter for 100 each: 600 collected. The once-per-bote 15% house commission is 90, leaving 510 for prizes. The ordinary position prizes remain 124 / 109 / 96 / 81 / 60 / 40.

At the five-minute deadline, assume these whole-number scores. Luis, Marta and Pedro have exactly the same 300 score, so they occupy positions second through fourth together. Only those three position prizes are combined: 109 + 96 + 81 = 286. Split 286 as 95.34 / 95.33 / 95.33, using the saved participant order for the remaining centésima.

| Player | Final game points | Final position | Premio | Beneficio neto after 100 entrada |
| --- | ---: | --- | ---: | ---: |
| Ana | 500 | First | 124.00 | +24.00 |
| Luis | 300 | Joint second | 95.34 | -4.66 |
| Marta | 300 | Joint second | 95.33 | -4.67 |
| Pedro | 300 | Joint second | 95.33 | -4.67 |
| Rosa | 200 | Fifth | 60.00 | -40.00 |
| Tomás | 100 | Sixth | 40.00 | -60.00 |
| Total | | | 510.00 | -90.00 |

The house's 90 plus the six premios of 510 equals the 600 collected. The house pays no extra subsidy, charges no second tie fee, and takes none of the cent remainder. Ana, Rosa and Tomás retain their ordinary awards. The three tied participants divide the same 286 block instead of each receiving the ordinary second-place 109. Awarding 109 to all three would require 327, an unfunded extra 41; that is not the selected rule.

Optional balance view: if each started with 1,000 available chapitas, each has 900 after entry commitment. Their final balances are 1,024.00 / 995.34 / 995.33 / 995.33 / 960.00 / 940.00, totalling 5,910. Together with the house's 90, this equals the original 6,000. This demonstrates conserved money, not that everyone profits or that anti-cheat/funding safety is proven.

For a three-way tie for first in the same six-player match, share positions first through third: 124 + 109 + 96 = 329, paying 109.67 / 109.67 / 109.66. The other awards remain 81 / 60 / 40; total prizes remain 510 and commission remains 90. If all six tie, each receives 85; no full-entry refund is implied by a completed match ending in a tie.

Exact cent checks verify both named examples, all balances, net-result sums, and house-plus-award conservation. No application, network or live-money tests are represented by this walkthrough.

## Remaining design frontier after the tie clarification

The next discussion should settle movement and size effects, normal food/growth, arena boundaries and how safe spawns/protection transitions work. Numeric boost speed/cost depends on those choices. Detailed browser/network handling, inactivity, Práctica equivalence and final game presentation remain to reconcile before shared-understanding confirmation. Do not invent approved numbers or automatically move to a specification, tickets or implementation.

## Staged delivery: playable primitive, then refinement

The user confirms the draw example is understood and clarifies the intended delivery sequence:

- First deliver the primitive version, concentrating on playable game design, necessary backend features and initial game improvements, without the complete final frontend asset work.
- After that story is approved and merged, discuss and execute a separate iteration that produces the first well-designed release, targeting twelve-player play at 60 FPS with low latency and any backend improvements justified by the primitive's observed limits.
- Use the first iteration to discover those limits rather than deciding every optimization in advance. Neither story is yet specified or implementation-authorized by this discussion, and future approval/merge does not authorize those actions now.

Recommended boundary for review:

| Area | Primitive story | Following refinement story |
| --- | --- | --- |
| Gameplay | Complete initial steering, growth, boost, collisions, timed score retention, protected returns and finite results, using simple selected rules | Refine balance and interaction quality using playtest findings; preserve or explicitly version changes |
| Presentation | Original placeholder shapes and a readable, usable Canvas game with timer, scores, control access, connection/result states and protection feedback | Final visual identity and assets, visual polish, and animation/audio work selected for that story; no full platform redesign is implied |
| Backend | Server authority, required per-game configuration/statistics, whole funding/entry input policy, exact prizes/ties/fees, reconnect and failure/recovery integration | Optimize measured bottlenecks and make backend changes supported by the first version's evidence |
| Participant range | Keep functional 2–12-player support and verify a real twelve-player match completes correctly | Establish and meet the agreed twelve-player performance acceptance conditions |
| Performance | Basic playability, bounded resources and reproducible measurements of the real game; fix failures that prevent fair/correct play | Profile and optimize client rendering, delivery/smoothing and server work against explicit frame-time and latency budgets |
| Delivery | Review a specific staging version and merge only under applicable later approval | Separate scope and review for the refined version; publication/deployment follows its applicable authorization |

The primitive is a complete playable foundation with simple presentation. Financial correctness, valid collision/scoring results, security, bounded work and basic responsiveness cannot be deferred as polish. A prototype that only runs with a couple of players or never integrates real match settlement would not establish the accepted 2–12-player game. Conversely, the exact polished 60-FPS/latency acceptance gate and final frontend assets are deliberately deferred to the following iteration.

The client should already keep drawing/input separate from server authority and use elapsed-time animation so improvements can be made without replacing the game rules. Avoid building a generic multi-game engine, native Flutter app, cosmetics system or unrelated platform redesign for this primitive. Existing accepted Práctica and control customization remain part of the selected game behavior unless the user explicitly defers them.

### Measurements and limits

For the primitive, record a reproducible real-game baseline with twelve active players: client frame timing and observable input response, server processing/update work, message delivery/RTT, memory and CPU, along with environment and workload details. Use simple measurements and existing instrumentation where sufficient; do not add an unrelated monitoring platform. Performance that prevents a reasonable playtest or causes incorrect outcomes must be fixed in this story. Exact device coverage and quantitative primitive gates still need confirmation before specification.

For refinement, select reference phones/desktops, browser/display conditions, network latency/jitter/loss conditions, worst-case gameplay density and duration, then agree numerical budgets. A 60-FPS rendering target concerns client frame delivery, roughly 16.7 ms per frame on a 60 Hz display; it is not a promise for every device or a requirement for 60 authoritative server updates per second. The animation callback generally follows display refresh rate. Sources: [MDN animation frame rate](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Animation_performance_and_frame_rate), [MDN requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame). The separation of rendering and server update cadence follows the existing browser-rendered/server-authoritative architecture, not a selected tick rate.

Existing [benchmark documentation](../../deployment/benchmark/README.md) explicitly covers an internal fixture and does not establish real-game FPS, network latency or snake capacity. Existing foundation acceptance also distinguishes the fixture workload from representative real-game testing. A single twelve-player room does not establish the full configured aggregate workload; retain the existing aggregate room-capacity boundary, with representative testing for the workload actually claimed. The later twelve-player optimization target does not implicitly authorize reducing primitive gameplay to fewer than twelve or increasing total server capacity.

After the primitive's eventual approval and merge, use its measured findings to define the separate refinement story. Final release acceptance, production promotion, actual money integration and mobile publication retain their separate existing boundaries. No future story, issue, task breakdown or PR is created by documenting this sequence.

## Scope confirmation and follow-up discussion boundary

25. **Accepted:** the first story requires a complete, reviewable 2–12-player game with simple assets, correct backend/settlement and a recorded twelve-player baseline. Final art and the formal 60-FPS/latency optimization gate belong to the following story. This is scope acceptance, not permission to start implementation or merge.

The user explicitly expects that following story to be discussed in a later new conversation. This thread will finish only the primitive's design and any later explicitly selected stages for that primitive. Do not create, specify or publish the refinement story here. After the primitive is approved and merged, start the new thread from its actual version, merged PR/commit, playtest/performance evidence and known limits, then discuss improvements, changed approaches and scope before creating that next story. The current document records the deferred direction, not a preapproved future specification.

Continue the primitive's remaining choices with simple initial rules: movement/size effects, natural food/growth, arena/boundaries, spawn/protection transitions, numeric boost tuning, inactivity and Práctica behavior. Avoid expanding this interview into the next story's full art direction or detailed optimization plan.

## Independent game release versions

The user expects each game to have its own version number, and this is selected as a game lifecycle requirement in [ADR 0011](../adr/0011-independent-game-releases-and-saved-match-rules.md). Keep three concepts distinct:

- **Game release:** identifies the game code/presentation revision, independently of other games and of the platform's deployment build.
- **Saved rules and payout contracts:** identify the gameplay and settlement interpretation used for a particular room/partida. A new presentation version need not change payout policy; a release label alone must not reinterpret a saved result.
- **Offered room conditions:** preserve concrete entrada, fee, duration and other quoted settings. Admin changes affect new offers under the established policy and need not masquerade as a whole game-code release.

Accepted in Q26: independent major/minor/patch numbering, with `0.1.0` for the primitive and as the first development release standard for future new games. `0.1.1` illustrates compatible fixes and `0.2.0` illustrates a later development iteration; the future thread still selects its actual release/version scope. [Semantic Versioning](https://semver.org/) defines the format around a declared public API and treats zero-major releases as initial development. Do not infer network/runtime compatibility from a number alone. Every published game release should retain its identity; changing its contents requires a new release identity.

Current code already saves fixture rules, payout/fee versions and actual financial parameters. The catalog game schema does not yet have an independent game-release field. Adding release identity to the game and its room/match history is therefore new primitive work, not an existing capability. The existing platform deployment model remains in place; independent game version numbers do not imply independent services or automatic hot replacement.

New room offers use the selected game version. Existing waiting offers and running partidas keep their original conditions, with ordinary draining/runtime compatibility deciding safe rollout. Completed results and settlement receipts remain readable under their original contracts. A later new game version does not recompute older premios or modify already settled balances. Versioning provides traceability; compatible code/assets and deployment checks provide actual update/rollback behavior.

Do not add a generic plugin framework or permanently run all past game releases merely to support version numbers. Preserve the runtime and historical readers needed for admitted and saved contracts, and test the compatibility actually claimed.

## Version convention accepted and reusable project standard

26. **Accepted:** independent major/minor/patch versions, the snake primitive labelled `0.1.0`, and the same convention as the standard for future new games. The user explicitly authorizes adding useful reusable guidance for later game creation.

The durable [game integration standard](../agents/games.md), linked from the project's root AGENTS.md, now records game identity/versioning, preserved match conditions, independent settings/statistics, platform boundary reuse and real-game validation. [ADR 0011](../adr/0011-independent-game-releases-and-saved-match-rules.md) records the accepted numbering and points to that guide. Shared implementation will be added incrementally during authorized game work; no generic plugin engine or speculative framework implementation is selected. The snake-specific mechanics/economics remain in this discussion rather than becoming implicit rules for all games.

## Arena, movement, food and collision answers

27. **Accepted:** one open circular arena with a visible boundary, no obstacles and no power-ups. Crossing the boundary follows the accepted collision loss/return process. The user references the original game's food-only arena; this records the selected design rather than establishing additional facts about that reference.
28. **Accepted:** continuous steering, the same ordinary movement speed for all sizes, and growth through body length. The user emphasizes that boost and its score-consuming mechanic must be present in this primitive; only later tuning is deferred. Do not deliver a boostless primitive or treat equal ordinary speed as a ban on boosting.
29. **Accepted:** each natural food item is one earned point, without rare high-value natural food, subject to the previously selected safety boundaries. Natural food value does not change the agreed collision-food value rule or create chapitas during play.
30. **Accepted in a separate follow-up message:** crossing one's own body is allowed; heads collide with other bodies; simultaneous head-to-head contact makes both affected players apply their own loss/return once. No larger-player priority or extra kill points are introduced. Every collision still needs authoritative, order-independent resolution and protection-aware validation.

## Bounded food and arena defaults, accepted as first-test settings

Q31–Q33 subsequently accept these values and representation choices as primitive defaults. They remain untested balance settings, not measured performance or additional scope:

- Scale arena area with the locked starting participant count, retaining roughly the same area per participant. For a circle this means radius proportional to the square root of that count. Keep the resulting dimensions fixed for the entire partida; death, return, departure or reconnection does not resize it. Exact world units and body dimensions still need calibration.
- Target 20 natural one-point items per starting participant: 40 at two participants, 240 at twelve. Replace consumed natural food only up to the target, with newly introduced points capped at one per starting participant per second. This is a maximum, not a requirement to spawn into an already full arena.
- Begin the replacement budget at zero and derive it from elapsed match time; do not reset it on reconnect, death or input. With the five-minute duration, at most `20*N + 300*N = 320*N` points can enter from natural food, at most 3,840 for twelve participants. Existing held points and collision food are transfers of that supply, not a new issuance source.
- Preserve exactly `floor(lost earned mass / 2)` as collision-food value under the accepted rule. Use bounded spatial bundles when needed: a bundle can hold several integer points while natural food remains one point per item. Combining bundles changes object count, never total value. Bundles remain collectible and visibly distinguish their value; Q33 accepts this representation.
- Do not silently erase overflow food, expire uncollected collision food early, or clamp earned score merely to satisfy a technical cap. Uncollected food can remain until eaten or the finite match ends. Any additional expiry/loss rule would require its own design decision.

For example, a 1,000-point snake retaining 600 loses 400, of which exactly 200 become food. Bounded bundles may represent those same 200 points using fewer objects; they do not turn 200 into more or fewer points. The implementation must still define safe placement and contact behavior.

Food limits alone do not establish practical performance. Derive maximum score, body length/segments, collision-food entities, per-update work and snapshot size from the accepted supply and geometry. Keep inputs and coordinates validated, food in bounds, score/food changes exactly-once and costs nonnegative. Pick a feasible representation and measure the real game; a finite point budget is not evidence of 60 FPS, low latency or resistance to automation/collusion.

One-off arithmetic confirms the initial natural-food targets 40–240 and five-minute supply bounds 640–3,840 for 2–12 participants, and that the collision bundle example retains the same 200 food points. The user's later answers accept the settings; the calculations themselves do not test game behavior.

## Latest answers and scope-control correction

31. **Accepted for now:** arena size follows the starting participant count and remains fixed through the partida, preserving roughly the same area per participant without resizing on deaths/disconnects.
32. **Accepted:** start with 20 one-point natural food items per participant and replenish up to that target at at most one new point per participant per second.
33. **Accepted for now:** collision food can use multi-point bundles to preserve exact value with a bounded object count. Natural food remains one point per item.
34. **Accepted in direction, qualified by the reference:** smooth shared turning limits are acceptable while consistent with the original game. Public inspection of [Gusanía's client](https://juegagusania.com/) confirms desired-direction controls and interpolated server positions, but not the authoritative turn-rate limit or its size dependence. Do not claim exact original-engine parity; retain smooth steering as a first-test default and surface any material difference in the final review.

The user asks whether these questions incorporate earlier answers and whether the plan is growing. Earlier answers remain the basis. Q31–Q34 specify already selected arena/food/movement mechanics; they add no separate mode, economy or platform subsystem. Earlier actual scope additions—per-game settings/statistics, whole funding/entry inputs, custom controls and independent game versions—were explicitly accepted and remain visible in the baseline rather than being hidden as tuning.

The interview became too granular for the selected primitive. Consolidate accepted choices and group routine implementation/tuning defaults instead of adding another round per constant. There is no authorization to reopen settled economics, enlarge the primitive, create the future refinement story or claim the design interview is complete while material behavior remains unresolved. No additional scope is selected by this clarification.

## Bounded next review

Prepare one concise current-baseline review with any remaining material player-facing behavior clearly distinguished from adjustable implementation defaults. Inactivity/disconnection must preserve the already selected continuing clock, same-account reconnection, no replacement bot and no automatic refund; Práctica must remain browser-local with no money/ranking effects. Propose simple initial handling within those boundaries rather than restarting those decisions. Group the small movement/growth/boost/camera/spawn values, make their first-test status clear, and ask only where a remaining choice changes the experience, economic rules or scope.

The agreed refinement thread remains separate. Do not turn numeric calibration, basic resource bounds or the reusable version standard into a new feature backlog.

## Specification handoff

- **Authorization:** the user explicitly invoked `mattpocock-skills:to-spec`, supplying its synthesis/publication instructions. The earlier interview is complete for this stage; do not restart it over small numeric defaults.
- **Test boundaries:** the user answered “Yes, use these boundaries.” to the primary authenticated HTTP/LiveView/game Channel journey with real PostgreSQL and controlled game time/randomness; focused desktop/mobile browser checks for controls and local Práctica; and a separate actual twelve-player staging baseline. Final 60-FPS/latency optimization stays deferred. This satisfies the selected skill's required seam confirmation.
- **Specification:** [local snake primitive](../specs/snake-primitive.md), published as [#46 — Build the playable snake game primitive 0.1.0](https://github.com/loldlm1/juegamuchachon/issues/46). It contains the seven required sections and 118 consecutive user stories covering the accepted behavior, not 118 new work packages.
- **Synthesis choices:** preserve the accepted W/B adaptive payout and whole/cents profiles, tie blocks, 20N food target, N-per-second replacement budget, selected retention, protected return, per-game settings/statistics/releases and whole funding/entry policy. Keep minor tuning as documented first-version defaults. Specify ordinary heading continuation and held-boost release for interrupted input, and a small bounded local Práctica setup, within the previously agreed lifecycle/isolation rules. No final art, next-story issue, generic engine or new real-money integration is added.
- **Review:** two independent read-only reviews checked scope/economic fidelity and the actual testing seams/repository boundaries; neither found a critical issue. Final synthesis explicitly preserves identity-matched retries/reconciliation of old fractional operations without admitting new fractional funding requests.
- **Document checks:** seven exact template sections, 118 consecutive properly formatted stories, 45,426 characters / 45,455 UTF-8 bytes, no implementation file paths or code fences, and valid whitespace. Local spec SHA-256: `631a28a61d73d44070c07a5b608a81b70dd2d179e9e172e9ebe6ef7a37d2c239`.
- **Arithmetic checks:** 457 feasible sampled allocations using the actual once-rounded-down fee, all seven published prize tables, 286 tied-position blocks, the natural-food supply bounds and 1,806 retention/loss accounting cases passed. These are specification checks, not application or gameplay tests. No application tests, staging run or coverage measurement occurred in this documentation-only stage.
- **Publication:** no connected GitHub tool was available, so authenticated `gh` was used after verifying repository `loldlm1/juegamuchachon`, default branch `main`, existing labels and no duplicate open issue. Issue #46 is open with `ready-for-agent`. Read-back verified its body matches the local spec after line-ending/trailing-newline normalization; normalized body SHA-256 is `0907715ec0c81ac67baa252bf777e9a0f80720af87f4deba5c4eae2009b4a332`.
- **Continuity:** current main was `fca48744c6aab723843178d94300b40856eb6285` when synthesizing, including prior QA merge #45. Preserve the pre-existing planning/glossary/ADR/AGENTS working-tree changes. No commit, branch, execution record, child ticket or PR was created for this specification stage; select later stages explicitly.

## Documentation and next step

The glossary includes the selected game/economic terms, versión de juego, arena, comida natural and comida de colisión. [ADR 0009](../adr/0009-isolate-game-settings-and-statistics.md) records the per-game settings boundary; [ADR 0010](../adr/0010-whole-top-ups-and-fractional-balances.md) records whole-number top-ups/entries with fractional financial precision; [ADR 0011](../adr/0011-independent-game-releases-and-saved-match-rules.md) and the [game integration standard](../agents/games.md) record independent releases and reusable integration requirements. Use the current baseline at the top instead of treating historical alternatives as cumulative scope. Accepted numbers are first-version defaults; further growth/boost/spawn calibration stays within the published behavior and resource bounds.

## Ticket breakdown review history

- **Selected stage:** after specification publication, the user explicitly invoked `mattpocock-skills:to-tickets` and supplied its instructions. This authorizes gathering context and drafting; the skill requires reviewing granularity, blocking edges and possible merges/splits before publishing the approved breakdown.
- **Source:** fetched issue #46's full body and comments. Before publication, its body matched the local specification after newline normalization, with normalized SHA-256 `0907715ec0c81ac67baa252bf777e9a0f80720af87f4deba5c4eae2009b4a332`; comments and native sub-issues were empty. The repository is verified as `loldlm1/juegamuchachon`, current main remains `fca48744c6aab723843178d94300b40856eb6285`, and no duplicate open child is present.
- **Draft:** [13-ticket index and dependency graph](../tickets/snake-primitive/README.md), individual source bodies in the same directory and [publication manifest](../tickets/snake-primitive/manifest.json). T01–T13 were the review-time planning keys, now mapped to canonical GitHub issues #47–#59 in the index. Local files mirror reviewable GitHub issue bodies; they do not replace the configured tracker.
- **Shape:** T01 preserves the existing complete fixture journey while opening narrow game/profile seams; T02 independently changes whole funding/entry inputs. T03 completes an isolated real snake duel including equal/all-zero outcomes; T04 expands actual play/payouts through all counts. Remaining slices add complete observable mechanics, controls, reconnect, local Práctica, owner game operation, recovery/update compatibility and actual-game evidence. No schema-only, payout-helper-only, UI-only or generic framework task is added.
- **Review:** two independent read-only reviews checked verticality, dependencies, scope and actual repository seams. Incorporated the required first-duel 85/85 tie handling and explicit immutable candidate-profile boundary; Práctica uses the same per-game profile seam. Mutable owner settings/migrations are owned once by T11 rather than duplicated or temporarily borrowed from fixture settings. The final targeted review found no remaining issue.
- **Validation:** all 13 bodies satisfy the issue template and exclude implementation file paths/code snippets. All 118 source stories are covered. The 17-edge graph is acyclic, has no redundant direct edges, starts with T01/T02 and brings every branch to T13. Source/body hashes, local links and whitespace pass. No application tests or implementation changes were made.
- **Draft-stage boundary:** no child issues, parent edits, comments, commits or execution records were created before approval. After breakdown approval, publish in dependency order as `ready-for-agent` native children with native blockers, resolve canonical identifiers and verify read-back. Preserve parent body/title/labels/comments/state; do not close or rewrite it. Do not infer implementation or operational authorization from ticket publication.

## Approved ticket publication

- **Approval:** after the concrete 13-slice breakdown was presented for review, the owner said: “That is looking neat, go ahead and creates the tickets please”. This satisfied the selected skill's review/approval requirement.
- **Published children:** [#47–#59, indexed with their direct blockers](../tickets/snake-primitive/README.md), each open with `ready-for-agent`, native parent #46 and the approved native blockers. The graph has 17 direct edges; the initial unblocked tickets are [#47](https://github.com/loldlm1/juegamuchachon/issues/47) and [#48](https://github.com/loldlm1/juegamuchachon/issues/48).
- **Preserved source:** all 13 approved local body hashes remain unchanged. Published bodies remove only the draft sentence and textual blocker section, and resolve remaining T-key references to canonical GitHub links. All 118 source stories remain covered.
- **Verification:** primary live read-back and a separate independent audit verified exact issue bodies/titles, labels, open states, native parent links, all 17 blockers and their 17 reverse relationships. The independent audit made 55 read-only API requests and found no issues. Both verified #46's body, title, state, labels and comments remained unchanged; only child associations were added. The [manifest](../tickets/snake-primitive/manifest.json) and [verification receipt](../tickets/snake-primitive/publication-verification.json) contain canonical identifiers, hashes and results.
- **Scope and authorization:** no implementation, commits, branches, execution records, PRs, merge or deployment were performed. No application tests or coverage measurement occurred in this publication-only stage. The primitive scope, confirmed testing boundaries and deferred-refinement boundary remain unchanged.

Ticket publication is complete. The owner subsequently explicitly invoked `mattpocock-skills:implement-spec`; its current [execution record](../work/spec-46.md) governs implementation and remaining verification. Final merge and operational actions retain their separate authorization boundaries.
