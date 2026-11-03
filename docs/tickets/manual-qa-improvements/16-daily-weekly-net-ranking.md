## Parent

[Manual QA improvement specification #27](https://github.com/loldlm1/juegamuchachon/issues/27).

Source user stories: 10, 11, 12, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90. Inherits the full parent scope, glossary, accepted ADRs and approved testing boundaries. Draft for breakdown approval; no GitHub ticket has been created.

## What to build

Show a daily-first, weekly-optional public username ranking of settled net competitive gains with the signed-in player's position.

## Acceptance criteria

- [ ] Provide daily default and weekly selection, top ten plus the signed-in player's own position, without adding an all-time view.
- [ ] Use America/Caracas local days and Monday-start weeks with a durable authoritative match-finish instant; settlement or outcome-save time is not silently substituted for finish semantics.
- [ ] Include a match only after successful settlement and attribute delayed settlement back to its finish period.
- [ ] Sum Beneficio neto as Premio minus Entrada, include zero/negative results, share positions for equal gains and use stable username ordering within ties.
- [ ] Exclude recharges, withdrawals, Práctica and cancelled/refunded matches; do not mix environment data or expose email.
- [ ] Require legacy username completion before public ranking inclusion; a player without a completed username receives useful account-completion guidance rather than an email fallback.
- [ ] Use controlled saved settled outcomes to verify the ranking independently of the new game UI, and repeat the integrated journey against winner/tie results at final acceptance.
- [ ] Test calendar boundaries, delayed settlement, ties, empty periods, top-ten/own position, public privacy and durable eligibility through PostgreSQL-backed public views and representative browser period selection.

## Blocked by

- T04: Choose a unique public username without replacing the account

