## Parent

[Manual QA improvement specification #27](https://github.com/loldlm1/juegamuchachon/issues/27).

Source user stories: 10, 11, 91, 92, 93, 94, 95, 96, 98. Inherits the full parent scope, glossary, accepted ADRs and approved testing boundaries. Draft for breakdown approval; no GitHub ticket has been created.

## What to build

Make the replaceable finite fixture an understandable staging game reached through normal navigation, so players can test real Sala and Partida journeys.

## Acceptance criteria

- [ ] Expose a clearly identified staging example through normal staging navigation without publishing a real game or enabling fixture execution/controls in production.
- [ ] Show public username labels, understandable movement/scoring feedback and no public email fallback.
- [ ] Before joining, explain the entry, configured fee, winner/tie prize rule and existing readiness/start conditions using the saved supported contract.
- [ ] Exercise ordinary join/reservation, readiness/start, server-authoritative play, reconnect, result, prize settlement and cancellation/refund through the existing platform contracts.
- [ ] Reuse the finite lightweight adapter and current tested room/population bounds; do not add real-game mechanics, extra capacity or competitive bots.
- [ ] Preserve normal account/verification/ownership checks and Práctica isolation; client messages cannot choose scores, winners or awards.
- [ ] Verify a complete multi-player public/browser staging-style journey with isolated fake mail and simulated payments, including denied access, reconnect, shared winners and full cancellation refunds.

## Blocked by

- T04: Choose a unique public username without replacing the account
- T14: Settle versioned winner and tied-winner prizes safely

