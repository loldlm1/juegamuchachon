## Parent

Part of [#117 — Pixi puzzle-game adaptations](https://github.com/loldlm1/juegamuchachon/issues/117).

## What to build

Let authorized Rebulú participants follow their room's authoritative points, shared position and signed Neto provisional while continuing to play their private boards. The table explains the outcome if the match ended now and remains separate from final settlement and accumulated rankings. All accepted constraints of the parent apply.

## Acceptance criteria

- [ ] The actual Rebulú game view shows every frozen room participant's public username, authoritative points, rank and signed provisional prize/net, with the player's own row clearly identified and highest score first.
- [ ] Equal scores share positions; the next distinct score follows the occupied positions and row order remains stable within ties. Table ordering is functional and does not require leaderboard-animation polish.
- [ ] Projection and settlement use the same saved participant count, entry, once-per-pot fee, adaptive schedule, exact precision, occupied-position tie sharing and residual-cent policy. Independent examples cover two through six participants, all-zero and partial ties, outside prizes and positive/negative nets, and agree with final settlement when scores are unchanged.
- [ ] The financial column is clearly labeled Neto provisional or equivalent Spanish wording meaning the result if the match ended now. Prize and prize-minus-entry net remain distinct; projections never credit available funds, create wallet writes or enter accumulated gains rankings.
- [ ] Points, rank and amounts come from one coherent authoritative snapshot at a practical bounded cadence. The view labels stale/reconnecting data honestly and updates coherently after reconnect; no per-animation-frame wallet polling or financial recalculation loop is introduced.
- [ ] Only a currently authorized participant of that exact room can receive its standings or terminal disclosure. Revoked authority removes access to both running and terminal disclosures; foreign, expired, revoked, remembered-match, cross-room and public-spectator access are rejected. Joining a page alone is not participation authority.
- [ ] Shared rows exclude rival balances, account history, operation/internal identifiers, private boards, seeds and unrevealed generation. The existing own-board projection and legitimate visible preview still work without widening shared disclosure.
- [ ] Focused real Rebulú participant journeys prove score-to-row movement and projection-versus-settlement agreement, alongside explicit unauthorized/private-data and no-wallet/no-ranking negative controls. A short actual browser check confirms readable rows, own marker, clock/connection coexistence, narrow layout, focus and appropriate reduced motion without a broad gameplay campaign.
- [ ] Applicable existing functional/build/format and focused security checks pass, with meaningful actual RED/GREEN, environment, measured affected-module coverage and gaps recorded. This slice owns its privacy and financial checks rather than deferring them to the combined handoff; no sustained-capacity or deployment claim is made.

## Blocked by

- T05 — Operate Rebulú rooms for two to six players.
