## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 43, 45, 46, 47, 49. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Let a confirmed player request a clearly simulated withdrawal that first reserves available funds and then completes once or releases its hold on a confirmed failure.

## Acceptance criteria

- [ ] Provide owner-only Spanish request/status/movement views explicitly labelled as simulation, with no real provider, bank details, cash payout or conversion path.
- [ ] Validate exact positive amounts and available funds, reserve before processing and prevent concurrent withdrawals or duplicate requests from spending the same balance twice.
- [ ] Introduce the constrained payment adapter and controlled success/definitive-failure behaviors using stable operation identities.
- [ ] Complete confirmed success once; release the reservation only on definitive failure, preserving exact balanced movement history.
- [ ] Repeated delivery or request retry returns the same operation outcome; do not give uncertain timeouts a false failed/successful meaning.
- [ ] Test ownership, insufficient funds, malformed amounts, duplicate/concurrent requests, confirmed success/failure and visible reservation changes through public workflows backed by PostgreSQL.

## Blocked by

- T03: Recharge and inspect an exact Saldo de prueba
