## Parent

Part of [#117 — Pixi puzzle-game adaptations](https://github.com/loldlm1/juegamuchachon/issues/117).

## What to build

Complete Rebulú's return-to-play, interruption/result and settled gains-ranking journeys so its functional platform integration is finished before ¡Qué Bolas! begins. Extend the baseline financial safety already required by T04 into the actual recovery experience and game-scoped ranking views. All accepted constraints of the parent apply.

## Acceptance criteria

- [ ] A returning authorized participant restores the same own board, points, powers, seat and continuing server time without a new Entrada or restart. The own marker and current room standings recover coherently, with stale/reconnecting state labeled until authority is current.
- [ ] Leaving a running page or losing all connections preserves the started entry/roster and shared clock. Expired, revoked, foreign or stale participation cannot regain a private board, live financial table or terminal disclosure merely through a remembered match identifier.
- [ ] Actual result/recovery views distinguish durable points from unknown/pending, settled and refunded money. A valid saved server result recovers and settles exactly once after failure; a platform interruption without one refunds the complete entry with no fee. Duplicate reconnect, save, retry and refresh cannot both refund and award or credit twice.
- [ ] Rebulú has a separate settled gains-ranking scope using the existing daily, weekly and historical periods, Caracas calendar boundaries and Monday weeks. Saved-result eligibility and finish-period attribution survive delayed settlement, including coherent revision of the eligible earlier period.
- [ ] Totals include signed gains and losses before public positive-only filtering. Public rows contain only positive totals, while an authenticated player can privately inspect their own zero, negative or outside-leader total without exposing another account's private summary.
- [ ] Práctica, fixtures, pending/refunded and unsupported/untrusted results are excluded under existing eligibility rules. Provisional live amounts, deposits, withdrawals and available balances do not affect accumulated gains; separate game scopes cannot contaminate one another.
- [ ] Real persisted Rebulú journeys cover disconnect/rejoin, a recoverable durable result, an interrupted no-result refund and the settled-ranking effect. Targeted concurrency/retry, authorization, period-boundary, delayed-settlement, signed-aggregation and private-own negative checks prove these outcomes with independent expected money.
- [ ] One short actual local browser journey checks return/reconnect feedback, continuing time, standings restoration, ending and the relevant result/ranking screens with accessible readable Spanish state. Use controlled time and existing runners, keeping local verification focused rather than certifying native duration or capacity.
- [ ] Applicable existing checks pass, with meaningful actual RED/GREEN, independent review where appropriate, measured affected-module coverage, environment and gaps recorded. The handoff marks Rebulú's selected functional journey complete before T08, while keeping the later standalone design package, actual reviewed-design binding and every deployment gate pending.

## Blocked by

- T06 — Follow Rebulú live position and Neto provisional.
