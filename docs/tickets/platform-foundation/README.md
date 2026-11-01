# Published platform foundation tickets

Source: [specification #1](https://github.com/loldlm1/juegamuchachon/issues/1). The user approved all 20 slices and the dependency graph. Issues #2–#21 are published as native children of #1, all open and labelled `ready-for-agent`, with 31 verified native blocker edges.

T01–T20 remain local planning keys; the GitHub column gives the canonical issue numbers. Local body files preserve the approved review text, including human-readable draft blockers. Published issue bodies omit that blocker section because the relationships are represented natively in GitHub. This directory is an index/source record, not a separate local issue tracker.

## Scope and execution rules

- Every slice delivers an observable player/admin/operator journey across the applicable persistence, authorized entry points, presentation and focused tests. No separate database/API/UI work queues are proposed.
- The repository has no application to prefactor. T01 delivers a real runnable catalog journey while bootstrapping the stack; it is not a speculative refactoring ticket.
- Every ticket inherits the complete parent scope and ADRs. Its own behavior includes negative/race/failure tests using the approved public workflow boundaries and real PostgreSQL where state is persisted.
- The actual first Juego, prize table, real money/provider integration, production activation, queues, spectators, admin audit history and remote backup remain outside this breakdown.
- Controlled game/payout/practice fixtures are isolated test/staging support only, disabled in production for every role. They are not public game content or winner/balance override features.
- Initial deployment and all operational drills are staging-only. Production requires approval of the identifiable tested staging release and applicable promotion authorization.
- Financial/consent/quoted-rule records remain functional state. No dedicated admin-change trail is introduced under another name.

## Published issues and direct blocking edges

| Key | GitHub | Deliverable and approved source body | Direct GitHub blockers | Source stories |
| --- | --- | --- | --- | --- |
| T01 | [#2](https://github.com/loldlm1/juegamuchachon/issues/2) | [Browse a Spanish catalog with one unavailable Juego](01-spanish-catalog.md) | None | 1, 2, 3, 9, 10, 11 |
| T02 | [#3](https://github.com/loldlm1/juegamuchachon/issues/3) | [Register and recover a confirmed player account](02-confirmed-player-account.md) | [#2](https://github.com/loldlm1/juegamuchachon/issues/2) | 4, 5, 6, 7, 8 |
| T03 | [#4](https://github.com/loldlm1/juegamuchachon/issues/4) | [Recharge and inspect an exact Saldo de prueba](03-free-test-balance.md) | [#3](https://github.com/loldlm1/juegamuchachon/issues/3) | 2, 3, 22, 43, 44, 49 |
| T04 | [#5](https://github.com/loldlm1/juegamuchachon/issues/5) | [Provision the owner and require admin Authenticator codes](04-admin-role-totp.md) | [#3](https://github.com/loldlm1/juegamuchachon/issues/3) | 50, 51, 52 |
| T05 | [#6](https://github.com/loldlm1/juegamuchachon/issues/6) | [Recover admin MFA without weakening the second factor](05-admin-mfa-recovery.md) | [#5](https://github.com/loldlm1/juegamuchachon/issues/5) | 51, 52 |
| T06 | [#7](https://github.com/loldlm1/juegamuchachon/issues/7) | [Join and leave a quoted Sala with an atomic Entrada reservation](06-manual-sala-reservations.md) | [#4](https://github.com/loldlm1/juegamuchachon/issues/4) | 15, 16, 17, 18, 19, 20, 21, 22, 30, 36, 56, 71, 72, 73, 74 |
| T07 | [#8](https://github.com/loldlm1/juegamuchachon/issues/8) | [Start a Partida using Listo and the 180-second countdown](07-readiness-and-start.md) | [#7](https://github.com/loldlm1/juegamuchachon/issues/7) | 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 73, 74 |
| T08 | [#9](https://github.com/loldlm1/juegamuchachon/issues/9) | [Run authoritative fixture play and reconnect to the same seat](08-authoritative-fixture-and-reconnect.md) | [#8](https://github.com/loldlm1/juegamuchachon/issues/8) | 32, 33, 34, 35, 36, 37, 71, 72, 73, 74 |
| T09 | [#10](https://github.com/loldlm1/juegamuchachon/issues/10) | [Settle a saved result once and explain Premio versus net benefit](09-once-only-settlement.md) | [#9](https://github.com/loldlm1/juegamuchachon/issues/9) | 37, 38, 40, 41, 42, 43, 49, 74 |
| T10 | [#11](https://github.com/loldlm1/juegamuchachon/issues/11) | [Recover saved results or fully refund interrupted Partidas](10-crash-refund-recovery.md) | [#10](https://github.com/loldlm1/juegamuchachon/issues/10) | 38, 39, 40, 49, 74 |
| T11 | [#12](https://github.com/loldlm1/juegamuchachon/issues/12) | [Complete or definitively fail a simulated withdrawal](11-simulated-withdrawal.md) | [#4](https://github.com/loldlm1/juegamuchachon/issues/4) | 43, 45, 46, 47, 49 |
| T12 | [#13](https://github.com/loldlm1/juegamuchachon/issues/13) | [Reconcile uncertain simulated payments without duplicate effects](12-payment-reconciliation.md) | [#12](https://github.com/loldlm1/juegamuchachon/issues/12), [#8](https://github.com/loldlm1/juegamuchachon/issues/8) | 20, 31, 46, 48, 49, 74 |
| T13 | [#14](https://github.com/loldlm1/juegamuchachon/issues/14) | [Exercise local Práctica without competitive or wallet effects](13-browser-local-practice.md) | [#7](https://github.com/loldlm1/juegamuchachon/issues/7) | 11, 12, 13, 14, 36, 71, 72, 73 |
| T14 | [#15](https://github.com/loldlm1/juegamuchachon/issues/15) | [Edit capacity and future-Sala settings through the admin panel](14-admin-future-room-settings.md) | [#5](https://github.com/loldlm1/juegamuchachon/issues/5), [#8](https://github.com/loldlm1/juegamuchachon/issues/8) | 53, 54, 56, 58 |
| T15 | [#16](https://github.com/loldlm1/juegamuchachon/issues/16) | [Disable modes or reduce capacity without ejecting active players](15-admin-mode-draining.md) | [#15](https://github.com/loldlm1/juegamuchachon/issues/15), [#10](https://github.com/loldlm1/juegamuchachon/issues/10), [#14](https://github.com/loldlm1/juegamuchachon/issues/14) | 11, 55, 56, 57, 58 |
| T16 | [#17](https://github.com/loldlm1/juegamuchachon/issues/17) | [Deploy a protected immutable release to staging only](16-staging-https-release.md) | [#3](https://github.com/loldlm1/juegamuchachon/issues/3) | 59, 60, 61, 63 |
| T17 | [#18](https://github.com/loldlm1/juegamuchachon/issues/18) | [Drain, redeploy and roll back staging within storage limits](17-staging-release-rollback.md) | [#16](https://github.com/loldlm1/juegamuchachon/issues/16), [#17](https://github.com/loldlm1/juegamuchachon/issues/17) | 61, 62, 63, 64, 65, 77 |
| T18 | [#19](https://github.com/loldlm1/juegamuchachon/issues/19) | [Verify single-copy local backup rotation and full restoration](18-local-backup-restore.md) | [#4](https://github.com/loldlm1/juegamuchachon/issues/4), [#17](https://github.com/loldlm1/juegamuchachon/issues/17) | 66, 67, 68, 69, 70 |
| T19 | [#20](https://github.com/loldlm1/juegamuchachon/issues/20) | [Measure the staging workload of 24 competitors and 26 lobby users](19-staging-workload-baseline.md) | [#10](https://github.com/loldlm1/juegamuchachon/issues/10), [#17](https://github.com/loldlm1/juegamuchachon/issues/17) | 54, 75, 76 |
| T20 | [#21](https://github.com/loldlm1/juegamuchachon/issues/21) | [Present a verified staging release for the production approval gate](20-staging-approval-evidence.md) | [#6](https://github.com/loldlm1/juegamuchachon/issues/6), [#11](https://github.com/loldlm1/juegamuchachon/issues/11), [#13](https://github.com/loldlm1/juegamuchachon/issues/13), [#18](https://github.com/loldlm1/juegamuchachon/issues/18), [#19](https://github.com/loldlm1/juegamuchachon/issues/19), [#20](https://github.com/loldlm1/juegamuchachon/issues/20) | 61, 70, 74, 75, 76, 77 |

## Execution frontier

The only initially unblocked child is [T01 / #2 — Browse a Spanish catalog with one unavailable Juego](https://github.com/loldlm1/juegamuchachon/issues/2). Work the frontier as blockers close; the graph allows independent branches once their actual prerequisites finish. T20 assembles the tested branches into one staging release packet and does not deploy production.

## Publication verification

Independent read-only verification confirmed all 20 child bodies/titles, open state, labels, parent links, recorded identifiers/hashes and all 31 native blocking edges, with no duplicate or missing issues/relationships. Parent #1's body, title, labels, state and comments match the pre-publication snapshot. Only the requested native child relationships were added; no parent summary comment, content edit or closure was performed.

The approved source covers all 77 parent user stories. Its dependency graph is acyclic, has no redundant direct edges and reaches T20 from every branch. Published identifiers and relationships are recorded in the [manifest](manifest.json).

The ticket-publication phase is complete. Application implementation, deployment, commits and pushes have not been performed; the user's explicitly selected next phase and existing authorization govern subsequent actions.
