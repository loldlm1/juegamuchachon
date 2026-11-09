## Parent

Part of [#117 — Pixi puzzle-game adaptations](https://github.com/loldlm1/juegamuchachon/issues/117).

## What to build

Complete Rebulú's selected three-minute mechanics in solo Práctica so a player can learn the same phases, powers, scoring and finite action resolution that its authoritative adaptation will use. Keep the existing local financial isolation; no temporary paid profile is introduced before these rules are complete. All accepted constraints of the parent apply.

## Acceptance criteria

- [ ] A round displays 3:00 through 0:00 and changes Etapa de dificultad at 60 and 120 elapsed seconds. Ordinary refill types progress four, five and six without replacing the existing board, accumulated points or earned specials; delayed clock advances select the correct phase directly.
- [ ] Source adjacent-swap legality, gravity, refills, cascades and special creation/activation are retained. Scoring preserves one point per ordinary pop, three per special-caused pop and the selected source per-match bonus using match length, simultaneous-match count and cascade round, with independently expected source-derived examples rather than a flat replacement score.
- [ ] Each accepted action captures its phase. Every refill, cascade continuation and special effect belonging to that action retains the captured conditions across a minute boundary; the next newly accepted action uses the new phase.
- [ ] A stable board with no legal action receives bounded deterministic reshuffle recovery. A usable special counts as a legal action; reshuffling preserves score, phase and earned specials, grants no points or extra time and has a defined finite fallback rather than an unbounded retry.
- [ ] New input is rejected at expiry, while only the finite logical effects of a pre-deadline accepted action finish before points freeze. Final animation cannot authorize another move or extend the round, and cascade/spawn/reshuffle work is explicitly bounded.
- [ ] Focused deterministic behavior fixtures cover seeded initialization, valid/invalid swaps, simultaneous matches, cascades, retained specials, deadboard/special exceptions, bounded fallbacks and immediately-before/at/after phase and expiry boundaries. Those fixtures are reusable to establish parity with authoritative Rebulú rather than assertions that mirror one implementation.
- [ ] The actual loaded Pixi scene visibly communicates score, remaining time, phase, accepted/invalid actions, cascades and ending, with readable Spanish state and supported accessible controls/reduced motion. One short local browser check verifies boundary feedback, restart/exit and clean remount without a prolonged gameplay campaign.
- [ ] Restart/exit preserve solo Práctica access and local-only operation. Repeated or forged practice output still cannot create participation, save a competitive outcome, settle money or change any ranking.
- [ ] Applicable existing functional/build/format checks pass. Record meaningful actual RED/GREEN/refactor evidence, source-rule examples, environment, measured affected-module coverage and remaining gaps in the execution record; controlled clocks and short scene inspection are not reported as native scheduling, capacity or target-device acceptance.

## Blocked by

- T01 — Play Rebulú solo Práctica.
