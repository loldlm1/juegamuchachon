# Culebreo tuning guidelines

Status: research-stage guidance accepted in [Q10](../plans/culebreo-reference-discussion.md#research-stage-acceptance), 2026-11-05. This turns the [owner discussion](../plans/culebreo-reference-discussion.md) and [bounded Gusanía study](../research/culebreo-gusania.md) into useful questions, existing implementation seams and later validation scenarios. It is not an implementation specification, backend/artwork handoff or release approval. Culebreo 1.0.0 remains a future milestone; the current application identifies the game as Serpientes 0.2.0.

The reference establishes observable presentation, public client behavior and publisher-stated rules. It does not establish its hidden server implementation, fairness, payment delivery or capacity. The [portable evidence index](../research/culebreo-gusania-evidence.json) records those limits. No Culebreo latency, FPS, device acceptance or new capacity result is measured by this research.

## Preserve the selected game

Use the [game standard](../agents/games.md), [glossary](../../GLOSSARY.md), [primitive specification](../specs/snake-primitive.md) and [accepted steering amendment](../work/spec46/stabilization-amendment.md) together. The later size-aware steering decision supersedes the earlier size-neutral wording.

| Contract to preserve | Implication for tuning |
| --- | --- |
| Finite partidas with a locked starting roster and saved offered conditions | Presentation work cannot add mid-game admission, replacement bots, cash-out or a competitive pause. Keep the existing reconnect/inactivity behavior and terminal result. |
| Server authority for movement, collisions, points, time and outcome | Browser interpolation changes geometry for display; it must not award mass, decide contact or submit winnings. |
| Current food, earned-mass boost, opponent contact, retained loss and protected Reaparición rules | Explain these mechanics before changing them. Points and Comida de colisión are not chapitas. Preserve harmless own-body crossing, size-aware turning and the existing protection effects. |
| Current payout curve, ties, exact amounts and once-per-bote house commission | A positive premio below the entrada remains a loss. Do not add a collision fee or subtract the commission again from net results. Economics are preserved in this study. |
| Platform admission, balances, settlement and recovery | A valid saved result settles once. Platform interruption without a valid saved result follows the full-refund/no-fee policy; neither reconnect nor a display error determines a refund. |
| Browser-local Práctica with local bots | No competitive seats, financial results or ranking records. Preserve the selected mechanics' local parity without moving practice simulation onto the VPS. |

Preserve current access meanings: [Práctica](../../lib/juegamuchachon/practice.ex) requires a signed-in account and an enabled mode, without requiring competitive email proof. Competitive admission retains verified email and accepted terms, a public username, available entrada funds and the platform's existing participation/capacity checks; see the [route gates](../../lib/juegamuchachon_web/router.ex), [account eligibility](../../lib/juegamuchachon/accounts/user.ex) and [admission boundary](../../lib/juegamuchachon/rooms.ex). Reference guest access does not authorize anonymous play or a new access policy here.

The existing per-game [settings](../../lib/juegamuchachon/rooms/game_settings.ex) expose future-offer conditions such as duration, entrada, fee, capacity and mode availability. Their existence is not a decision to change them here. Movement/world/boost/camera/spawn parameters belong to versioned gameplay profiles, rather than arbitrary browser overrides; the [0.2.0 profile](../../lib/juegamuchachon/games/snake_steering_profile.ex) already saves its movement identity. Any later mechanical experiment needs explicit scope and compatible readers.

## Measure the actual problem before selecting a change

Prioritize a reproducible Culebreo failure or clarity problem over similarity to the reference. Reuse the current [adapter](../../lib/juegamuchachon/games/adapter.ex), [authoritative runtime](../../lib/juegamuchachon/game_runtime/session.ex), [browser transport](../../assets/js/snake/transport.ts), [renderer](https://github.com/loldlm1/juegamuchachon/blob/b246b6033d2378686a5f9a677ab91f12b7bba7a0/assets/js/snake/render.ts) and [controls](../../assets/js/snake/controls.ts). These seams already separate mechanics, inputs, snapshots and drawing; no new framework or dependency is needed to formulate the experiments.

| Candidate investigation | First evidence to collect | Candidate adjustment, conditional on that evidence |
| --- | --- | --- |
| Join/reconnect fails or a scene never draws | Correlate browser join, authorization/subscription/reply, parsing and first draw using the existing private diagnostics. Retain failed attempts and generator limitations. | Correct the demonstrated transport, authorization, parser, operational or test-generator cause. Raising a timeout or changing hardware alone does not establish that cause. |
| Steering or camera feels delayed | Compare short/medium/long bodies, boost on/off, pointer/keyboard/touch, arena edges, resize and orientation. Separate acknowledged input, received snapshots, geometry interpolation and camera movement. | Compare camera/interpolation presentation or control mapping while preserving authoritative state and the accepted size-aware curve. Changing the curve is a gameplay change requiring its own evidence. |
| A collision or return feels unexplained | Observe cause, lost/retained mass, protection, suppressed boost and collection eligibility in sparse and crowded scenes. | Improve Spanish feedback and distinguishable shapes/labels for existing states. Do not copy the reference's death/cash-out behavior or infer contact geometry from its result messages. |
| Drawing is costly or hard to read | Record actual game release, duration, participant/body/food workload, viewport, backing pixels, browser, graphics mode and device. Compare the same scene/workload before and after. | Reduce decorative detail or cache repeated art where a measured bottleneck supports it. The accepted art lab is useful evidence about drawing components, not proof of whole-game performance. |
| Hidden tabs or menus do unnecessary work | Observe input release, drawing, transport and return-to-visible behavior separately in competition and Práctica. | Bound nonessential work and clear held controls, preserving competitive time, authority and reconnect behavior. A stopped preview must not imply a paused partida. |
| Rankings or payment summaries appear stale | Check query cost, update triggers, settlement delay and visible freshness independently of game snapshots. | Choose a bounded refresh policy and clear last-successful-data feedback later. Do not refresh financial widgets on every animation frame or invent a refresh interval now. |

Use the existing [performance indicator](https://github.com/loldlm1/juegamuchachon/blob/b246b6033d2378686a5f9a677ab91f12b7bba7a0/assets/js/snake/performance.ts) honestly: FPS counts visible game drawing calls; milliseconds are a browser/server heartbeat round trip. Neither establishes completed GPU presentation, one-way latency, snapshot freshness or input-to-visible response. Use actual traces to distinguish these quantities. Existing [cohort verification](../../lib/juegamuchachon/benchmarks/snake_cohort.ex) and [art-lab protocol](../work/spec64/render-lab/protocol.md) provide reusable evidence formats, not new performance claims.

Keep diagnostic collection inside the [bounded incident policy](../adr/0013-bounded-game-incidents-independent-of-gameplay.md): saved server game/release/match context, private operator access and bounded retention/queues/storage. Browser observations remain observations; reporting failures must not affect gameplay or settlement. Do not collect credentials, raw traffic or unnecessary personal identifiers. A new dashboard, replay system or Sentry integration is not selected.

## Ranking policy and benefit summary

The owner resolved [Q9](../plans/culebreo-reference-discussion.md#resolved-ranking-clarification): the future public list contains **only accounts whose total net game profit is positive** for the selected scope and period. Calculate the total using **every eligible settled gain and loss first**, then apply the positive-total filter. Never discard losing partidas before summing.

The selected future default is **Culebreo / weekly**, with daily and historical alternatives; platform-wide ranking is a separately labeled scope. Use Caracas dates and Monday weeks. Retain the actual match finish date once settlement is confirmed, so a delayed settlement can revise an earlier period. Historical navigation/range details remain a later design choice.

For one selected game/scope, period and accounting source:

1. Identify accounts with at least one eligible settled competitive result in that selection. Pending/review, refunded/voided partidas and Práctica do not establish an eligible settled result.
2. For each account, add every settled `premio − entrada`, including negative and zero values. Use exact integer minor units throughout; accumulated totals must not lose precision or overflow a narrow amount representation.
3. Let **Y** be all eligible participating accounts, counted once, and **X** those whose full total is greater than zero. The public winners list is drawn from those X accounts, ordered by total descending. Preserve shared positions for tied totals and deterministic display order.
4. Calculate X and Y from the complete eligible population, independent of pagination, top-ten rows and the positive filter. A total of the visible winners cannot supply Y. Game/scope, period, eligibility, accounting source and data cutoff must match across the list and summary.

Synthetic test-chapita example:

| Account | Settled results in the selection | Full net | Public list | Benefit count |
| --- | --- | --- | --- | --- |
| A | +100, −90 | +10 | Second | X and Y |
| B | +60, −10 | +50 | First | X and Y |
| C | +30, −40 | −10 | Absent | Y only |
| D | +20, −20 | 0 | Absent | Y only |
| E | Only Práctica, pending results or a full interruption refund | No eligible settled result | Absent | Neither |

The summary is **2 de 4**, even though the public list has two rows. Summing only positive matches would wrongly put A above B and show C as profitable. A positive week after an earlier loss can coexist with a negative historical total; always show the selected dates. The count describes accounts, not independently verified unique people or a probability of future profit.

Suggested Spanish explanation: `Premios menos entradas de todas las partidas liquidadas del período, incluidas las pérdidas.` Suggested summary: `X de Y participantes tienen ganancia neta en este período.` Present the period, game scope and simulation status adjacent to these figures. No guaranteed-profit claim follows: across a completed player-funded match, aggregate player net equals the negative house commission.

### Implemented baseline versus future policy

The current [ranking query](../../lib/juegamuchachon/rankings.ex) already sums signed settled net results, uses Caracas finish-date bounds and exact accumulated amounts, and provides tied positions plus an own-position read. The current [page](../../lib/juegamuchachon_web/live/ranking_live.ex) defaults to daily, offers daily/weekly choices and explicitly labels simulation. It is global within its environment and includes nonpositive totals. Per-game/historical selection, weekly default, the positive-total public filter and X/Y summary are future changes selected for design, not implemented capabilities.

Filtering the future public list must not erase a player's own loss or imply that they have no settled results. An own-result panel can explain a nonpositive total without assigning a public winners-list position; its final composition remains design work. Existing [ranking tests](../../test/juegamuchachon_web/ranking_test.exs) are useful regression seams, not evidence that the new policy has passed.

## Money source and confirmed payments

Keep three separate measures: gameplay points, net game profit and confirmed real Bs delivered. Recargas and retiros do not change game net. Depositing and later withdrawing 100 without playing is not a game gain. A premio of 98 after an entrada of 100 is a net loss of 2, even if a withdrawal later succeeds.

Current balances are nonredeemable test chapitas and operations use simulated payments/`VES_TEST`. A completed mock withdrawal is never a Retiro pagado in real Bs. A production flag, hostname or available credential cannot change that meaning. Preserve [ADR 0007](../adr/0007-test-and-purchased-chapitas.md): test balances never convert into real-value credits.

For later genuinely monetary activity, public totals must use saved money-source provenance and exclude test/synthetic activity; environment alone is insufficient. Keep test and monetary cohorts separate in ranking/counts, without retroactively relabeling historical test results. A financial display must identify its unit, cohort and dates rather than converting a test-chapita example into Bs.

A future confirmed-payment summary needs evidence of actual delivery, the amount actually delivered, its completion date and treatment of failures, reversals/corrections and provider charges. State its own delivery period and data freshness independently of the game-ranking period and cutoff. Requested, approved or uncertain payments cannot enter a delivered total. For example, requesting 100 Bs and receiving 95 Bs does not support a claim of 100 Bs delivered; how costs and amounts are represented still needs agreement. Net game profit already reflects the house commission through the premio, and does not currently model future payment-provider costs or complete take-home profit.

Reuse the existing [payment adapter boundary](../../lib/juegamuchachon/payments/adapter.ex), [durable payment transitions](../../lib/juegamuchachon/payments.ex) and [settlement records](../../lib/juegamuchachon/settlements.ex) when separately designing that integration. Preserve holds, stable operation identity, uncertain-outcome reconciliation and once-only effects. No provider, public payment feed, source migration, identity disclosure policy or cash activation is chosen here.

## Required meanings for later data states

These are content/behavior guidelines for subsequent design; the existing [identity data specimens](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/ranking.html) already demonstrate several states with synthetic data.

| State | Meaning to preserve |
| --- | --- |
| Loading a selection | Identify the requested game/period and avoid displaying previous-selection figures as its result. Preserve focus and readable status. |
| No eligible results, Y = 0 | Explain that no eligible partidas are settled in that selection. Do not present a profit percentage or a fictitious zero-valued leaderboard. |
| Eligible results but X = 0 | Say that no participant has positive net so far; keep `0 de Y`. This differs from an unused period or unavailable data. |
| Own total zero/negative or outside the displayed leaders | Explain the actual settled total and selection. Absence from the public winners list does not mean no participation. |
| Pending/review result | Explain that it is not counted yet; do not invent a confirmed premio, net gain or payment. Consulting data cannot settle it. |
| Query failure, unavailable or partial data | Label the affected selection and last successful data if retained. Do not silently replace failure with zero or derive an authoritative X/Y from incomplete rows. |
| Delayed settlement or corrected data | Show freshness/revision context and recompute affected totals/counts consistently. A recovered display proves only display recovery, not payment or settlement completion. |
| Future paid-withdrawal failure/reversal | Distinguish requested, confirmed delivered and corrected totals. Keep financial provenance rather than rewriting a game result to match a payment. |

## Presentation direction and deferred backgrounds

Aim at adults 18+ with a mature Venezuelan skill-game voice, retaining the accepted navy/cyan/violet/yellow palette, Montserrat and recognizable marks. Give gameplay decisions, controls and conditions priority over decorative mascot density. Use clear Spanish, signed amounts, explanatory text and shape/label cues; color or celebratory prize styling alone cannot convey profit, loss, protection or uncertainty. This audience direction is not an implemented eligibility system or a legal classification.

Follow the canonical [identity guidelines](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/GUIDELINES.md), [copy](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/COPY.md), [states](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/STATES.md) and [per-asset approvals](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/assets.json). The [review entry](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/review.html) links the accepted synthetic gameplay and data surfaces; their approval is separate from real-runtime and device acceptance.

The owner wants an original gameplay background for each game. Per-game design, original local simulation versus original recorded footage, and implementation remain deferred. Later comparison should cover readable foreground, static/reduced-motion fallback, pause/disposal, loading/failure behavior and actual CPU/data cost. A competitive spectator feed would add a separate server/access boundary and is not implied. Keep future demonstrations distinguishable from a live partida and its result. No artwork is generated or approved by these guidelines.

## Useful later validation and safe revisions

For a later approved change, select evidence proportional to the claim and reuse existing checks. Candidate scenarios include:

- Reproduce an actual join/reconnect failure through authorization, valid-state parsing and first draw; confirm reconnect keeps the same roster, entry, earned mass and advancing clock, and releases stale held input without adding a bot.
- Compare controls/camera with small and maximum supported bodies, boost/protection, arena edges and crowded food; include desktop pointer/keyboard and physical touch targets, resize/orientation/DPR and competitive/Práctica parity. Emulated layouts do not establish physical-device performance.
- Complete a real finite match with meaningful movement, contact and boost; verify its saved outcome and exact settlement. Exercise saved-result recovery versus unfinished-match refund without duplicate awards, fees or refunds. A failed diagnostic write must not interrupt either path.
- Exercise A–E above, ties, positive prizes below entrada, all-nonpositive totals, accounts outside the top ten, large accumulated amounts and matching X/Y across scopes. Check Caracas midnight/Monday boundaries, delayed settlement and weekly versus historical totals.
- Check that pending, refunded, practice and simulated payment events cannot masquerade as settled winnings or real Bs delivered. Future provider validation must separately cover duplicate callbacks, unknown outcomes, reconciliation and corrections after actual integration is agreed.
- Verify readable loading/empty/error/partial/revision states with long public names, exact decimals, keyboard focus, narrow/landscape views and reduced motion. A data-display retry must have no financial side effect.

Do not invent a universal FPS, latency, refresh, capacity or resource target from reference constants. Record a baseline, candidate, matched workload, environment, failures, actual results and remaining limits before recommending a threshold. This document does not reopen or mark complete earlier operational acceptance gates.

Keep game releases immutable and independent under [ADR 0011](../adr/0011-independent-game-releases-and-saved-match-rules.md). Apply changed settings/releases to new offers; offered rooms, running partidas and historical receipts retain their saved conditions. Preserve original readers and normal admission draining. A rollback candidate must actually read/recover every saved contract it may encounter; an older image or unchanged schema alone does not prove compatibility. Prefer disabling new offers and restoring a compatible known-good presentation/runtime over rewriting settled records. No release, rollout or rollback is authorized by this research document.

Outstanding choices are the historical selector details, refresh/revision presentation, any eventual real-payment provenance/cost/privacy design, the particular measured tuning experiment and the deferred per-game backgrounds. These are inputs for subsequent discussion, not an automatic story/ticket or implementation handoff.
