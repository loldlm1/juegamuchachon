# Game client boundaries

The owner deprecated the handwritten Culebreo Canvas client during [specification 97](../work/spec-97.md), freezing source reference `b246b6033d2378686a5f9a677ab91f12b7bba7a0`. The [2026-11-09 adaptation discussion](../plans/pixi-games-backend-discussion.md) now selects **Culebreo as future/unplayable and retirement of its active Canvas presentation during puzzle-game implementation**, superseding the earlier active-client retention rule. Preserve that immutable Git reference, Culebreo's backend identity/mechanics, saved profiles/rules/results, renderer-neutral protocols and useful pure practice/parity fixtures. No new Canvas features or performance tuning. This documentation records the selected scope; the existing source has not been removed here.

## Source inventory

| Boundary | Retained implementation |
| --- | --- |
| Existing Canvas presentation selected for retirement | [index.ts](../../assets/js/snake/index.ts) `mountSnake`; [render.ts](../../assets/js/snake/render.ts) `draw`/`worldPoint`; [controls.ts](../../assets/js/snake/controls.ts) `controls`; [practice.ts](../../assets/js/snake/practice.ts) `mountPractice`/`initSnakePractice`. DOM UI remains in [settings.ts](../../assets/js/snake/settings.ts), [feedback.ts](../../assets/js/snake/feedback.ts) `renderEncounter` and [performance.ts](../../assets/js/snake/performance.ts). Preserve needed pure helpers while retiring rendering/mount hooks and their obsolete presentation tests. |
| Server authority and saved contracts | [Snake](../../lib/juegamuchachon/games/snake.ex), its mechanic modules, [Adapter](../../lib/juegamuchachon/games/adapter.ex), [Integration](../../lib/juegamuchachon/games/integration.ex), [Contracts](../../lib/juegamuchachon/games/contracts.ex) and saved profile readers remain supported. Runtime, admission, settlement and recovery retain their platform responsibilities. |
| Renderer-neutral competitive boundary | [transport.ts](../../assets/js/snake/transport.ts) and [protocol.ts](../../assets/js/snake/protocol.ts) retain bounded input, validated snapshots, reconnect and terminal handling. |
| Browser-local practice | [practice_engine.ts](../../assets/js/snake/practice_engine.ts), [practice_worker.ts](../../assets/js/snake/practice_worker.ts) and [practice_protocol.ts](../../assets/js/snake/practice_protocol.ts) retain pure mechanics and the guarded worker protocol; they are not deprecated. Practice never acquires competitive or financial authority. |
| Behavioral references | [Steering](../../assets/js/snake/steering_parity.test.ts), [coiling](../../assets/js/snake/coiling_parity.test.ts) and [feedback](../../assets/js/snake/feedback_parity.test.ts) parity tests retain their committed `test/support/snake_*_practice_parity.json` fixtures, alongside existing protocol and practice tests. |

Do not classify all of `assets/js/snake` as obsolete or delete/rename it wholesale.

## Future clients and acceptance

The locally verified [backend handoff](../work/spec97/backend-handoff.md) indexes current readers, competitive wire fields/units, versions and safe reproduction commands. Its [story/capability disposition](../work/spec97/backend-disposition.md) distinguishes supported backend behavior, attributed history and future work; [final review](../work/spec97/final-review.md) records acceptance checks, while GitHub owns actual merge and issue completion evidence.

The [next discussion priorities](../work/spec97/next-discussions.md), updated on 2026-11-09, start with Rebulú then ¡Qué Bolas!, including solo puzzle practice and minimum working platform/live-standings integration. The larger standalone design/artwork upgrade follows, then reviewed presentation binding. A future Culebreo/Pixi client and Phaser-specific work remain deferred. Retain upstream notices, clear asset/dependency rights and use original functional assets for the initial scope. The owner retired legacy timing/envelope and comparative speedup requirements; preserve their results as history without reopening them as mandatory follow-ups.

Each new adaptation needs its own approved game rules, identity/release and adapter contracts under the [game standard](games.md). Reuse platform authority and financial boundaries, not Culebreo's snake-specific inputs or match settings. Upstream browser-local scoring does not authorize competitive results or winnings.

Any later Culebreo client must preserve behavior, saved release/rule interpretation, world coordinates, radian angles, contract milliradian rates and millisecond timing. Preserve finite bounded protocol values, sequence handling, reconnect and terminal semantics. Competitive physics, scoring, results and financial authority stay on the server; browser-local practice remains isolated. No second renderer or Phaser integration is required for the PixiJS adaptations.

Backend acceptance follows the amended specification's quality, security, coverage and functional-test requirements. Old Canvas FPS/pixel targets no longer gate that backend acceptance. The frozen source reference does not establish performance acceptance: historical failed or unavailable measurements remain failed or unavailable in the execution record.
