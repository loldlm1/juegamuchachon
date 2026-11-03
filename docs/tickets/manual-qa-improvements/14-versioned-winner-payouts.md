## Parent

[Manual QA improvement specification #27](https://github.com/loldlm1/juegamuchachon/issues/27).

Source user stories: 94, 95, 96, 97, 98. Inherits the full parent scope, glossary, accepted ADRs and approved testing boundaries. Draft for breakdown approval; no GitHub ticket has been created.

## What to build

Introduce the temporary game's highest-score payout rule with exact financial results, while keeping older saved match contracts and recovery behavior valid.

## Acceptance criteria

- [ ] Freeze a new supported contract in which the highest score receives the pool after the existing configured house fee; tied highest scores share the pool.
- [ ] Allocate residual hundredths by a deterministic documented rule and prove that all awards plus the once-charged configured fee conserve the total entry pool exactly.
- [ ] Keep house commission, player net loss and prize distinct in ledger/receipt meaning; winner payouts must not create a fictitious negative individual house fee.
- [ ] Select payout behavior from each saved contract/version, preserving old equal-prize contracts, receipts, running/pending compatible outcomes and result readability.
- [ ] Cancelled matches refund full entries without a house fee; once-only settlement/recovery and reservation/payout-capacity protection remain intact.
- [ ] Publish accurate result/receipt behavior through the participating player's existing result journey without allowing client-supplied scores, winners or award amounts.
- [ ] Test wins, losses, ties, fee boundaries, remainder cases, concurrent financial activity, retries/crash recovery, old-contract compatibility and immutable history through public financial/game workflows with PostgreSQL.
- [ ] Keep the new rule and all controlled game behavior confined to the staging/test fixture; real game mechanics and production cash/payout activation remain outside scope.

## Blocked by

None (can start immediately).

