## Parent

[Snake primitive specification #46](https://github.com/loldlm1/juegamuchachon/issues/46).

Source user stories: 103, 104, 105, 106, 107, 117. Inherits the parent specification, glossary, accepted ADRs and confirmed testing boundaries. Draft for breakdown approval; no child issue has been created.

## What to build

Keep the complete existing fixture journey working while introducing only the fixed game/profile selection seams needed by the real snake. An owner can still configure its conditions and a player can still review an offer, join, play and receive the same saved result and financial receipt.

## Acceptance criteria

- [ ] Preserve the existing owner configuration → quoted Sala → authenticated admission/readiness → authoritative fixture play → saved outcome → result and wallet journey, including its current supported input, timing and payout contracts.
- [ ] Replace implicit fixture-only selection with narrow, explicit allowlisted game/profile decisions at the authentication, room, runtime, outcome and settlement boundaries; do not publish another game or add a generic plugin framework.
- [ ] Preserve older supported rules, fees, payouts, receipts and quoted waiting/running conditions; an unchanged existing journey must produce the same observable results.
- [ ] Keep the private fixture and isolated test controls unavailable for ordinary production execution, including administrators; no winner, score or award override is introduced.
- [ ] Preserve the aggregate admission/financial gate and existing lock ordering while exposing the narrower seams; do not turn a shared correctness lock into unrelated per-game locks.
- [ ] Limit this prefactor to concrete seams needed by the parent; no standalone migration backlog, arbitrary registry, independent service or speculative game engine.
- [ ] Demonstrate the unchanged complete journey and negative authorization/replay cases through the approved PostgreSQL-backed public test seam, with relevant legacy and concurrency checks green.

## Blocked by

None (can start immediately).
