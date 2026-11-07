# Game client boundaries

The owner deprecated the handwritten Culebreo Canvas client during [specification 97](../work/spec-97.md). Freeze it at source reference `b246b6033d2378686a5f9a677ab91f12b7bba7a0`; stop new Canvas features and performance tuning. Retain it for current compatibility and fixtures. This decision preserves Culebreo's identity, mechanics, catalog/routing, saved profiles, rules and results.

## Source inventory

| Boundary | Retained implementation |
| --- | --- |
| Frozen Canvas presentation | [index.ts](../../assets/js/snake/index.ts) `mountSnake`; [render.ts](../../assets/js/snake/render.ts) `draw`/`worldPoint`; [controls.ts](../../assets/js/snake/controls.ts) `controls`; [practice.ts](../../assets/js/snake/practice.ts) `mountPractice`/`initSnakePractice`. DOM UI remains in [settings.ts](../../assets/js/snake/settings.ts), [feedback.ts](../../assets/js/snake/feedback.ts) `renderEncounter` and [performance.ts](../../assets/js/snake/performance.ts). Pure helpers in these files are still reusable. |
| Server authority and saved contracts | [Snake](../../lib/juegamuchachon/games/snake.ex), its mechanic modules, [Adapter](../../lib/juegamuchachon/games/adapter.ex), [Integration](../../lib/juegamuchachon/games/integration.ex), [Contracts](../../lib/juegamuchachon/games/contracts.ex) and saved profile readers remain supported. Runtime, admission, settlement and recovery retain their platform responsibilities. |
| Renderer-neutral competitive boundary | [transport.ts](../../assets/js/snake/transport.ts) and [protocol.ts](../../assets/js/snake/protocol.ts) retain bounded input, validated snapshots, reconnect and terminal handling. |
| Browser-local practice | [practice_engine.ts](../../assets/js/snake/practice_engine.ts), [practice_worker.ts](../../assets/js/snake/practice_worker.ts) and [practice_protocol.ts](../../assets/js/snake/practice_protocol.ts) retain pure mechanics and the guarded worker protocol; they are not deprecated. Practice never acquires competitive or financial authority. |
| Behavioral references | [Steering](../../assets/js/snake/steering_parity.test.ts), [coiling](../../assets/js/snake/coiling_parity.test.ts) and [feedback](../../assets/js/snake/feedback_parity.test.ts) parity tests retain their committed `test/support/snake_*_practice_parity.json` fixtures, alongside existing protocol and practice tests. |

Do not classify all of `assets/js/snake` as obsolete or delete/rename it wholesale.

## Future clients and acceptance

The locally verified [backend handoff](../work/spec97/backend-handoff.md) indexes current readers, competitive wire fields/units, versions and safe reproduction commands. Its [story/capability disposition](../work/spec97/backend-disposition.md) distinguishes supported backend behavior, attributed history and future work; [final review](../work/spec97/final-review.md) records acceptance checks, while GitHub owns actual merge and issue completion evidence.

The [next discussion priorities](../work/spec97/next-discussions.md) start with Phaser client integration. The owner retired the legacy timing/envelope and comparative speedup requirements; preserve their results as history without reopening them as mandatory follow-ups.

Phaser implementation is future work. Its adapters must preserve behavior, saved release/rule interpretation, world coordinates, radian angles, contract milliradian rates and millisecond timing. Preserve finite bounded protocol values, sequence handling, reconnect and terminal semantics. Competitive physics, scoring, results and financial authority stay on the server; browser-local practice remains isolated. Optional Pixi/Three interoperability is not a prerequisite.

Backend acceptance follows the amended specification's quality, security, coverage and functional-test requirements. Old Canvas FPS/pixel targets no longer gate that backend acceptance. The frozen source reference does not establish performance acceptance: historical failed or unavailable measurements remain failed or unavailable in the execution record.
