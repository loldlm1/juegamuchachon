## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 2, 3, 22, 43, 44, 49. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Give a confirmed player a clearly labelled free simulated recharge and an owner-only balance/movement view, creating the durable exact-amount foundation consumed by entries and withdrawals.

## Acceptance criteria

- [ ] Show available and reserved Saldo de prueba separately in Bs; a new account starts with a documented deterministic state and no monetary value or conversion promise.
- [ ] Process an explicit free simulated recharge as a durable balanced movement with an operation identity; repeated or duplicated requests cannot multiply its effect.
- [ ] Use exact defined precision and validated positive amounts; reject malformed/overflowing amounts and unauthorized balance mutations.
- [ ] Persist an owner-readable movement history that distinguishes recharge, available funds and reservations without adding a dedicated admin-change audit trail.
- [ ] Keep wallet operation contracts usable by later entry/withdrawal consumers, implementing only the behavior this recharge/view journey needs rather than speculative unused services.
- [ ] Test precision/conservation, ownership, duplicate and concurrent credits, error presentation and durable restart-visible balances using real PostgreSQL.

## Blocked by

- T02: Register and recover a confirmed player account
