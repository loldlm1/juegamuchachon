## Parent

[Snake primitive specification #46](https://github.com/loldlm1/juegamuchachon/issues/46).

Source user stories: 4, 16, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95. Inherits the parent specification, glossary, accepted ADRs and confirmed testing boundaries. Draft for breakdown approval; no child issue has been created.

## What to build

A player can train the completed core mechanics and customized controls against a small bounded local bot setup, then reset or exit without any competitive or financial effect.

## Acceptance criteria

- [ ] Launch the snake's finite Práctica from normal game discovery when that mode is available, including existing unverified-player eligibility. Consume the same selected-game profile/availability seam as competitive play; do not add another mutable configuration path or use the fixture singleton as snake policy.
- [ ] Match the selected ordinary movement, natural/collision food, boost, loss/retention, protected return and scoring behavior using the same release/profile defaults and device-local control preferences.
- [ ] Use browser-local simulation and a small fixed bounded bot setup; no competitive room, server-owned opponent, game socket, admission reservation or competitive capacity is consumed.
- [ ] Start, reset, complete and exit cleanly; contain ordinary local simulation/worker errors, reject stale/invalid local messages and clean up workers/timers/listeners.
- [ ] Do not create wallet effects, operations, receipts, prizes or competitive ranking contributions, including forged completion and repeated reset/failure attempts.
- [ ] Respect independent practice availability for new launches; do not claim already downloaded local execution can be remotely revoked.
- [ ] Demonstrate desktop/mobile control reuse, reset/exit/error recovery and absence of competitive/financial traffic through focused real-browser checks, plus public eligibility and unchanged durable wallet/ranking assertions.

## Blocked by

- T07 — Resolve snake-body and head contact fairly during boosted play
- T08 — Play with customizable desktop and touch controls
