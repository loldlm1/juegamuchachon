## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 59, 60, 61, 63. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Deliver an identifiable staging release of the working Spanish catalog/account journey over the staging DuckDNS hostname, with real PostgreSQL and separated inactive production configuration.

## Acceptance criteria

- [ ] Build the immutable release image outside the VPS, identify its digest and serve the existing catalog/account journey over HTTPS at juegamuchachon-staging.duckdns.org.
- [ ] Resolve actual free/budget-appropriate mail, registry/CI, DNS/CAA, validation-port, certificate issuance/renewal and secret prerequisites concretely; never commit secrets or silently choose a paid service.
- [ ] Verify an operator-owned confirmation/recovery mail journey where authorized and protect staging access; production uses its planned separate hostname but is not activated.
- [ ] Keep app instances, database roles/data, sessions/secrets, cookies, socket origins and backup destinations environment-separated; prove isolation with configuration/isolated test instances rather than live production.
- [ ] Keep staging stopped when unused with measured resource limits; no production application, routing, migrations, jobs or operational checks are prerequisites for initial staging acceptance.
- [ ] Use repeatable integration/smoke checks for staging health, catalog/account access, TLS issuance and renewal readiness, and isolation; record what was observed rather than claiming completed game capacity.
- [ ] Remeasure current host resources, services and limits before choosing budgets; treat the previously observed 3-vCPU/3.8-GiB host as historical evidence, without requiring an upgrade or promising zero downtime.

## Blocked by

- T02: Register and recover a confirmed player account
