# Backend scope disposition — #109 handoff

> Current source ownership/adoption is maintained in [spec148/T12](../spec148/issue-160.md). This spec97 handoff retains its original backend/history evidence; its migration priorities, editable-source paths and role instructions are superseded for current work. Failed/unavailable/cancelled evidence keeps its original meaning.


This ledger indexes all 170 stories and 30 capabilities from [specification97](../../specs/backend-alignment-and-culebreo-tuning.md), using its unchanged [publication ownership manifest](../../tickets/backend-alignment/manifest.json). Source: integration `e70c340e07ac3aaa287d2ed17a9b4634ec3b163b` plus the [#109 verification](issue-109.md) test/document changes; immutable review baseline: `e3fbde0dcb579cf3cadfff2155c006240542526c`. The [current owner amendment](../../plans/backend-only-phaser-amendment.md) retires the legacy qualification and comparative-speed criteria while preserving their failed/unavailable history, implemented backend mechanics and future-client boundaries.

**Delivered** means implemented with linked local feature evidence, not parent acceptance. **Reused** means an existing supported boundary retained. **Historical** applies only to the named artifact/workload. **Deferred/excluded** means deliberately outside current implementation. **Pending** marks missing evidence, unfinished integration/review or future-client work. Mixed rows explicitly separate these portions. Original ticket ownership remains in the manifest; grouped story ranges below cover every ID once.

## Stories

| Story IDs | Disposition and actual behavior | Source / evidence / remaining boundary |
| --- | --- | --- |
| 1–2 | Delivered integrated backend journey and working contributor handoff | [#108 support map](issue-108.md), [handoff](backend-handoff.md), [contributor replay](issue-109.md); full visual integration remains later work. |
| 3 | Delivered stable Culebreo/Serpientes ranking identity | [#100](issue-100.md), [Rankings](../../../lib/juegamuchachon/rankings.ex). |
| 4–7 | Reused independent modes, current participation, practice access and competitive eligibility | [#108](issue-108.md), [Catalog](../../../lib/juegamuchachon/catalog.ex), [Practice](../../../lib/juegamuchachon/practice.ex). |
| 8 | Reused unavailable launch policy; deferred future-concept application presentation | [#108](issue-108.md), [design concepts](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/future-concepts-integration.md); no playable future engine. |
| 9–10 | Reused account/recovery and per-game administration | [#108 account/operations contract](issue-108.md). |
| 11–18 | Delivered saved terms and coherent admitted names/own/connection/Listo/lifecycle | [#99](issue-99.md), [Snapshot](../../../lib/juegamuchachon/rooms/snapshot.ex), [public examples](evidence/99/roster-examples.json). |
| 19–23 | Reused admission/start/deadline/multitab ownership | [#99 integration evidence](merge-99.md), [Rooms](../../../lib/juegamuchachon/rooms.ex). |
| 24–29 | Delivered last-confirmed, privacy, race, deadline and frozen-roster read behavior | [#99](issue-99.md), [roster journeys](../../../test/juegamuchachon_web/rooms_roster_test.exs). |
| 30 | Reused same-match/same-Entrada rejoin | [#99](issue-99.md), [#108](issue-108.md). |
| 31 | Delivered weekly default | [#100](issue-100.md), [RankingLive](../../../lib/juegamuchachon_web/live/ranking_live.ex). |
| 32–35 | Delivered daily/Historico, real-history bounds and Caracas periods | [#101](issue-101.md), [Rankings](../../../lib/juegamuchachon/rankings.ex). |
| 36–51 | Delivered signed sums, positive leaders, complete X/Y, private own, saved eligibility and exclusions | [#100 contract/examples](issue-100.md), [independent acceptance](merge-100.md). |
| 52–53 | Delivered finish attribution and later correction/settlement refresh | [#101](issue-101.md), [ranking journeys](../../../test/juegamuchachon_web/weekly_ranking_test.exs). |
| 54–60 | Delivered coherent/read-only/scope-safe ranking with truthful failure and simulation provenance | [#100](issue-100.md), [#101](issue-101.md), [concurrency journeys](../../../test/juegamuchachon_web/weekly_ranking_concurrency_test.exs). |
| 61–74 | Delivered owner/session paging, cohort stability, independent current statuses/freshness and recovery | [#102 final contract/correction](issue-102.md), [Activity](../../../lib/juegamuchachon/wallets/activity.ex), [acceptance](merge-102.md). |
| 75–80 | Reused exact money, whole funding, fractional holds/capacity, original request retry and simulation labels | [#102](issue-102.md), [Wallets](../../../lib/juegamuchachon/wallets.ex), [Payments](../../../lib/juegamuchachon/payments.ex). |
| 81–89 | Delivered participant-only saved points and independently validated financial standings | [#103 contract/examples](issue-103.md), [Standings](../../../lib/juegamuchachon/settlements/standings.ex), [acceptance](merge-103.md). |
| 90–92 | Reused full unfinished refund and exactly-once valid-result recovery; delivered truthful projection | [#103](issue-103.md), [Recovery](../../../lib/juegamuchachon/recovery.ex). |
| 93–95 | Delivered same-authorized-result read-only retry, stale recovery and existing update fanout | [#103 final correction](issue-103.md), [MatchResultLive](../../../lib/juegamuchachon_web/live/match_result_live.ex). |
| 96–100 | Delivered private own authoritative Impulso availability/credit/reasons | [#104](issue-104.md), [Snake](../../../lib/juegamuchachon/games/snake.ex), [protocol](../../../assets/js/snake/protocol.ts). |
| 101–102 | Retained 500 ms backend baseline at unchanged 90/150 speed; no optimal-balance claim | [#104 experiment](issue-104.md), [selected/saved journey](../../../test/juegamuchachon_web/snake_selection_journey_test.exs). |
| 103 | Owner-retained backend mechanics; experiential balance/fairness evaluation deferred to future Phaser work | [#107 selection ticket](../../tickets/backend-alignment/10-measured-game-release-selection.md), [current failure](issue-107-corrected-current-qualification.md). |
| 104–109 | Delivered retained prepaid time, earned-mass spending/no food, upfront-cost semantics and finite deadline | [#104](issue-104.md), [selection](../../../test/juegamuchachon_web/snake_selection_journey_test.exs), [finite-stop](../../../test/juegamuchachon_web/snake_finite_stop_journey_test.exs). Canvas explanatory UI is frozen reference. |
| 110 | Delivered functional pursuit/escape/leader-resource comparisons; future Phaser playtesting owns experiential balance | [selection journey](../../../test/juegamuchachon_web/snake_selection_journey_test.exs), [#107 observations](issue-107-observations.json); no strategy-dominance guarantee. |
| 111–112 | Delivered controlled coil mechanics and harmless own-body contact | [#105](issue-105.md), [coiling journey](../../../test/juegamuchachon_web/snake_coiling_journey_test.exs). |
| 113–114 | Delivered server turn/both-direction behavior; historical controls, deferred future-client verification | [#105](issue-105.md), [coiling journey](../../../test/juegamuchachon_web/snake_coiling_journey_test.exs), [client boundary](../../agents/game-clients.md). |
| 115–117 | Delivered functional size/radius/boost comparisons; legacy extended-body qualification retired by owner | [#105 observations](issue-105-observations.json), [retained resource failure](issue-107-corrected-current-qualification.md). Controlled food/clock is not capacity evidence. |
| 118–120 | Historical native pointer/keyboard/emulated-touch evidence; deferred Phaser controls acceptance | [#105](issue-105.md), [last Canvas boundary](../../agents/game-clients.md); no new physical acceptance. |
| 121–122 | Delivered authoritative boundary/opponent feedback; historical camera/render evidence, future presentation deferred | [#106](issue-106.md), [feedback journey](../../../test/juegamuchachon_web/snake_feedback_journey_test.exs). |
| 123 | Reused swept opponent-contact rules | [#105](issue-105.md), [SnakeContact](../../../lib/juegamuchachon/games/snake_contact.ex). |
| 124 | Delivered own cause/loss/retained/protection semantics; future-client presentation deferred | [#106](issue-106.md), [protocol](../../../assets/js/snake/protocol.ts). |
| 125–127 | Historical Canvas camera/interpolation/layout/release behavior frozen; future Phaser acceptance deferred | [owner amendment](../../plans/backend-only-phaser-amendment.md), [client boundary](../../agents/game-clients.md). Backend input expiry remains supported, not a substitute for client release. |
| 128–130 | Reused saved-roster/reconnect/sequence/rate/finite-time authority | [transport](../../../assets/js/snake/transport.ts), [GameChannel](../../../lib/juegamuchachon_web/channels/game_channel.ex), [finite wire test](../../../test/juegamuchachon_web/snake_finite_close_wire_test.exs). |
| 131–134 | Reused current pure practice mechanics/protocol/worker lifecycle and financial isolation; future mounting deferred | [#105](issue-105.md), [practice contract](../../architecture/practice-contract.md), [client preservation inventory](../../agents/game-clients.md). |
| 135–136 | Reused saved duration/range, natural/collision food, loss and protection policies | [#105](issue-105.md), [GameSettings](../../../lib/juegamuchachon/rooms/game_settings.ex), [Snake](../../../lib/juegamuchachon/games/snake.ex). |
| 137 | Reused consent, proofs and deliberate bounded mail | [#108](issue-108.md), [ADR0008](../../adr/0008-registration-verification-and-consent.md). |
| 138–139 | Delivered minimal Spanish contract bindings; complete artwork integration deferred | [#99](issue-99.md), [#102](issue-102.md), [#103](issue-103.md), [#108](issue-108.md). |
| 140–142 | Reused per-game operations/admins and bounded private failure-isolated diagnostics | [#108](issue-108.md), [ADR0013](../../adr/0013-bounded-game-incidents-independent-of-gameplay.md). |
| 143–146 | Historical actual baseline, workload identities, prospective budgets and honest timing definitions | [#98](issue-98.md), [metrics](issue-98-metrics.json), [environment](issue-107-verification-environment.md); none certifies current acceptance. |
| 147–148 | Legacy resource/renderer qualification retired by owner; historical failed/unavailable attempts retained | [corrected qualification](issue-107-corrected-current-qualification.md), [amendment](../../plans/backend-only-phaser-amendment.md). Historical step 0.344125 ms exceeded 0.328 ms and strict extended geometry was missing; neither is relabeled PASS. |
| 149–151 | Delivered highest-seam/geometry/TDD evidence and integrated contributor journey; current coverage/security/final review in execution record | [verification guidance](../../agents/verification.md), [execution record](../spec-97.md); per-ticket passing exports are not current full coverage. |
| 152 | Historical/current policy: Chrome is general browser target | [#98 environment](issue-98.md), [amendment](../../plans/backend-only-phaser-amendment.md); no current Canvas run is selected. |
| 153–154 | Deferred phone identification and actual phones/tablet/other-machine acceptance | [approved target boundary](../../plans/backend-alignment-discussion.md), [design measurement limits](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/render-measurements.md). |
| 155 | Delivered evidence-attribution policy and current ledger; coordinator owns final acceptance | [verification guidance](../../agents/verification.md), [handoff](backend-handoff.md). |
| 156 | Deferred deployment; backend-only staging hold retained | [owner amendment](../../plans/backend-only-phaser-amendment.md), [execution authorization](../spec-97.md). |
| 157 | Prepared independent platform 0.2.0/game 0.5.2/design 0.2.0; backend compatibility delivered, combined target acceptance deferred | [version matrix](backend-handoff.md#versions-mechanics-and-practice), [ADR0011](../../adr/0011-independent-game-releases-and-saved-match-rules.md). |
| 158–160 | Delivered saved offers/readers/results, draining and exact recovery; owner-retained mechanical baseline | [Integration](../../../lib/juegamuchachon/games/integration.ex), [selection](../../../test/juegamuchachon_web/snake_selection_journey_test.exs), [#108 draining evidence](issue-108.md). |
| 161–166 | Delivered backend contracts/examples, independent compatibility, contributor replay and exhaustive disposition | [handoff](backend-handoff.md), this ledger, [#109](../../tickets/backend-alignment/12-integrated-frontend-handoff.md). |
| 167 | Historical selected SMTP and actual-N12 acceptance retained only for original artifacts | [spec27 QA](../spec27/staging-qa-handoff.md), [spec46 real-N12 review](../spec46/merge-63-target-n12.md). |
| 168–169 | Deferred real funds and named future features; standing exclusions retained | [capability inventory](../../plans/backend-alignment-inventory.md), [ADR0007](../../adr/0007-test-and-purchased-chapitas.md). |
| 170 | Deferred combined staging/physical acceptance, separate from local handoff | [owner amendment](../../plans/backend-only-phaser-amendment.md), [execution record](../spec-97.md). |

## Capabilities

The capability names retain the specification's 01–30 meanings. Source/evidence links are current support or attributed history, not a claim that all producer tickets are accepted.

| ID | Capability and disposition | Source / evidence / gap |
| --- | --- | --- |
| 01 | Delivered admitted named roster | [#99](issue-99.md), [Snapshot](../../../lib/juegamuchachon/rooms/snapshot.ex). |
| 02 | Delivered per-game weekly/daily/history/X/Y | [#100](issue-100.md), [#101](issue-101.md), [Rankings](../../../lib/juegamuchachon/rankings.ex). |
| 03 | Delivered bounded older wallet history/current freshness | [#102 final correction](issue-102.md), [Activity](../../../lib/juegamuchachon/wallets/activity.ex). |
| 04 | Delivered participant standings/finality | [#103](issue-103.md), [Standings](../../../lib/juegamuchachon/settlements/standings.ex). |
| 05 | Delivered own state and owner-retained 500 ms mechanical baseline | [#104](issue-104.md), [selection test](../../../test/juegamuchachon_web/snake_selection_journey_test.exs), [#107](../../tickets/backend-alignment/10-measured-game-release-selection.md). |
| 06 | Reused accounts/consent/recovery | [#108 contract](issue-108.md). |
| 07 | Reused financial/game boundaries; current regression evidence retained | [#103](issue-103.md), [#108](issue-108.md), [game standard](../../agents/games.md). |
| 08 | Reused catalog/access; future concepts presentation deferred, playable games unselected | [#108](issue-108.md), [future concepts](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/future-concepts-integration.md). |
| 09 | Delivered coil/contact mechanics; legacy qualification retired, future Phaser feel/balance deferred | [#105](issue-105.md), [#106](issue-106.md), [retained failures](issue-107-corrected-current-qualification.md). |
| 10 | Reused transport/pure practice parity; Canvas controls/camera frozen, Phaser acceptance deferred | [client boundaries](../../agents/game-clients.md), [#105](issue-105.md). |
| 11 | Historical standalone local illustration; application binding deferred, no backend feed | [preview contract](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/catalog-preview.md). |
| 12 | Excluded item powers/ownership/skins/audio/full admin redesign | [approved capability inventory](../../plans/backend-alignment-inventory.md). Artwork concepts are not an inventory engine. |
| 13 | Delivered independent versions/saved compatibility and backend handoff; combined target acceptance deferred | [version matrix](backend-handoff.md#versions-mechanics-and-practice), [ADR0011](../../adr/0011-independent-game-releases-and-saved-match-rules.md). |
| 14 | Deferred physical-device acceptance until combined staging | [design limits](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/render-measurements.md), [amendment](../../plans/backend-only-phaser-amendment.md). |
| 15 | Historical selected SMTP acceptance delivered for earlier artifact | [spec27 QA](../spec27/staging-qa-handoff.md); no new send authorized. |
| 16 | Deferred/conditional received email-change and production mail evidence | [approved inventory](../../plans/backend-alignment-inventory.md), [#108 mail boundaries](issue-108.md). Fake/local proof is not inbox receipt. |
| 17 | Historical actual-N12 proof preserved | [spec46 review](../spec46/merge-63-target-n12.md), [#98 local baseline](issue-98.md); no new-release capacity inference. |
| 18 | Reused aggregate limits; legacy extended-body qualification retired, no new capacity claim | [#98 limits](issue-98.md), [resource failure](issue-107-corrected-current-qualification.md). Fixture 24+26 is not new real-game capacity. |
| 19 | Owner-retired legacy resource qualification and Q9 comparative proof; future framework-specific checks need selected work | [amendment](../../plans/backend-only-phaser-amendment.md), [A1](issue-107-heldout-a1.md), [B1](issue-107-heldout-b1.md), [failed qualification](issue-107-corrected-current-qualification.md). |
| 20 | Historical Opera/art failure retained; later affected frontend evidence deferred | [design#94](../spec83/issue-94.md); cause unresolved, no invented PASS. |
| 21 | Reused bounded private diagnostics; Sentry deferred, dashboard/exhaustive replay unselected | [#108](issue-108.md), [ADR0013](../../adr/0013-bounded-game-incidents-independent-of-gameplay.md). |
| 22 | Deferred combined staging/production; local preparation only | [owner amendment](../../plans/backend-only-phaser-amendment.md), [staging procedure](../../../deployment/staging/README.md). |
| 23 | Deferred CI/automatic deployment and runner/topology decisions | [approved inventory](../../plans/backend-alignment-inventory.md); not delivered automation. |
| 24 | Deferred real funds/providers/conversion/confirmed-payment feed/cash eligibility | [ADR0007](../../adr/0007-test-and-purchased-chapitas.md), [financial design boundary](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/chapitas-integration.md). |
| 25 | Deferred queues/spectators/persistent worlds; competitive bots excluded | [approved inventory](../../plans/backend-alignment-inventory.md), [finite lifecycle](../../adr/0002-finite-match-lifecycle.md). |
| 26 | Reused input/session/replay/rate protections; broad anti-cheat/collusion guarantee excluded | [GameChannel](../../../lib/juegamuchachon_web/channels/game_channel.ex), [runtime session](../../../lib/juegamuchachon/game_runtime/session.ex), [approved limits](../../plans/backend-alignment-inventory.md). |
| 27 | Excluded admin audit/arbitrary overrides; reused independent admin/MFA/inspection | [#108](issue-108.md), [approved inventory](../../plans/backend-alignment-inventory.md). |
| 28 | Reused one daily local backup policy; offsite/history/HA/host-loss promise excluded | [ADR0006](../../adr/0006-one-daily-local-backup.md), [foundation restore evidence](../../evidence/platform-foundation.md). Production job activation remains separately gated. |
| 29 | Deferred native/apps/control sync/general touch editor | [approved inventory](../../plans/backend-alignment-inventory.md); future Phaser does not select those products. |
| 30 | Excluded speculative generic infrastructure/streaming/unlicensed retro; optional optimization unselected | [game standard](../../agents/games.md), [approved inventory](../../plans/backend-alignment-inventory.md). Extract shared support only for actual needs. |

## Acceptance boundary

All 170 stories occur once and all thirty capabilities retain an explicit disposition. The [#109 contributor receipt](issue-109.md) records the integrated current-game journey, safe command replay and design-state/source reconciliation. The [execution record](../spec-97.md) owns current coverage, independent review, issue and merge evidence.

On 2026-11-07 the owner explicitly retired the old step/envelope qualification and Q9 comparative-speed criterion rather than transferring them as follow-ups. Preserve historical **0.344125ms >0.328ms**, missing strict 48/208 and 119/528 geometry, A1/B1 failures and timings as attributed history, **not PASS**. The implemented 500 ms, ordinary90/boost150 and `coil-radius-v1` mechanics are retained backend reference behavior, without an optimal-fairness claim. Future Phaser feel/balance and framework-specific debugging are later discussions, with separate backend and frontend/game diagnostic boundaries; see [next discussions](next-discussions.md).

Local backend/handoff verification does not certify Phaser rendering, full design binding, capacity increases, combined staging or physical devices. Those later obligations and all payment/mail/credential exclusions remain intact. The owner's separate completion/merge request is executed by the coordinator; this ledger alone does not perform issue closure, merge, release or deployment.
