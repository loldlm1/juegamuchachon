## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 15, 16, 17, 18, 19, 20, 21, 22, 30, 36, 56, 71, 72, 73, 74. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Let an eligible player inspect and manually join a waiting Sala, reserve a seat and Entrada together, and leave with the reservation released, using a protected internal game integration fixture.

## Acceptance criteria

- [ ] Introduce the narrow internal game-contract fixture through ordinary authoritative integration boundaries; the actual public Juego remains unavailable and fixtures/hooks are disabled in production for every role.
- [ ] Show quoted entry amount, fee/rule version, player bounds and automatic-start conditions before explicit joining authorizes later commitment.
- [ ] Atomically enforce initial two-room capacity, 2–12 supported player bounds, sufficient available funds and one waiting/running Participación competitiva per account.
- [ ] Reserve seat and Entrada together; duplicate/retried/multiple-tab joins converge on one participation and cannot overfill a Sala or double-spend funds.
- [ ] Show lobby occupancy/full/error states; remaining visitors choose manually, with no automatic queue, spectator admission or platform bots.
- [ ] Before-start leave/cancellation releases the seat and reservation consistently; capture the quoted settings so later configuration can be tested without rewriting an existing offer.
- [ ] Test owner/eligibility checks, insufficient funds, admission/leave races, duplicates, capacity boundaries and negative client result/award messages with PostgreSQL-backed public workflows.

## Blocked by

- T03: Recharge and inspect an exact Saldo de prueba
