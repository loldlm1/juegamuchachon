## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 38, 39, 40, 49, 74. Inherits the parent specification, glossary and accepted ADRs.

## What to build

After application or game-session failure with recoverable database state, complete a saved valid result or void the unfinished Partida and restore every Entrada without commission.

## Acceptance criteria

- [ ] Distinguish a valid saved final outcome from unfinished play; finish the former's once-only settlement after restart instead of discarding its winner.
- [ ] Void unfinished matches without a valid final outcome and refund 100% of committed Entradas without house commission; consistently release outstanding waiting reservations where recovery requires cancellation.
- [ ] Prevent settlement/refund contradictions and duplicate effects under repeated recovery, concurrent recovery/settlement work and previously completed outcomes.
- [ ] Expose recovered/void/refunded status and owner balance movements through ordinary player views; do not add a public crash/refund trigger.
- [ ] Do not resume partly played games or introduce bots/replacements; complete storage loss remains the separate local-backup limitation.
- [ ] Inject failures before outcome persistence, after persistence and around settlement, then verify durable financial invariants and observable recovery with real PostgreSQL.

## Blocked by

- T09: Settle a saved result once and explain Premio versus net benefit
