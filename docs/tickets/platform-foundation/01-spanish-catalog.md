## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 1, 2, 3, 9, 10, 11. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Deliver the first runnable platform journey: a visitor opens a Spanish catalog backed by PostgreSQL, sees the initial custom Juego accurately unavailable, and understands the simulation-only boundary.

## Acceptance criteria

- [ ] Bootstrap the Phoenix application using verified supported security patches and compatible dependencies; document actual build/test commands and make the catalog load against PostgreSQL.
- [ ] Persist and seed nonsecret catalog/mode defaults for one custom Juego, with an accurate unavailable state rather than a fabricated playable game or production payout policy.
- [ ] Show Spanish navigation, availability/error/maintenance messages and clear Saldo de prueba/no-redemption wording with consistent Bs presentation.
- [ ] Keep competitive and Práctica availability distinct, rejecting launch/admission when the actual integration is unpublished or incomplete.
- [ ] Establish repeatable automated and browser-smoke checks for the catalog's rendered behavior and persisted defaults; no application layer is accepted solely as an empty scaffold.
- [ ] Keep the foundation simulation-only with no real payment, production deployment, arbitrary game plugins or test winner/award controls exposed.

## Blocked by

- None (can start immediately).
