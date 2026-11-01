## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 37, 38, 40, 41, 42, 43, 49, 74. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Settle a valid saved fixture result into exact wallet movements and player-visible prizes/net results, applying the provisional commission once and conserving the Bote.

## Acceptance criteria

- [ ] Consume only a valid durable authoritative final outcome tied to the frozen roster, entry amounts and quoted game/rule/payout version.
- [ ] Apply the provisional 15% commission once to a completed match's Bote and allocate the remaining 85% using explicit non-production payout fixtures with deterministic conservation/rounding.
- [ ] Do not select a real Juego, winner-takes-all or production prize table; fixture payout controls are not a public/admin award operation.
- [ ] Use transactional/idempotent settlement so retries, concurrent workers and repeated result delivery do not duplicate fees, prizes or entry effects.
- [ ] Show Premio, Entrada, commission conditions and Beneficio neto de una partida clearly, with owner-visible durable movement history and no guaranteed-profit messaging.
- [ ] Represent a completed settlement as one terminal financial outcome, preventing a conflicting normal refund; failure-recovery initiation belongs to the following slice.
- [ ] Test valid/invalid result contracts, exact conservation, once-only effects and repeat settlement/result-view requests against PostgreSQL.

## Blocked by

- T08: Run authoritative fixture play and reconnect to the same seat
