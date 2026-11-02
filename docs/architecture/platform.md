# Platform architecture

Status: approved by the user for specification synthesis on 2026-11-01. The specification is published as [GitHub issue #1](https://github.com/loldlm1/juegamuchachon/issues/1) with `ready-for-agent`. Test boundaries are confirmed, with initial operational acceptance restricted to staging and production deferred until approval of a specific tested staging version and authorization to promote it. All product clarifications are recorded, including the local-only daily backup choice. No application or deployment has been created.

## Initial product boundary

- A Spanish-language web platform for Venezuelan users, displaying bolívares only. The initial public production release and staging both use free, non-purchasable, nonredeemable **saldo de prueba**, with no cash-equivalent prizes and no later conversion to real money.
- One custom-game catalog card initially; the game itself and its prize distribution are a subsequent design effort. Future original/licensed games can use the same platform contracts. Commercial N64/PS1 rights have not been established.
- Email-confirmed accounts with one-time terms acceptance, retaining the actual version and timestamp without requiring a separate adult declaration.
- Human-only competitive rooms. Platform bots exist only in browser-local practice, with no wallet, ranking or competitive-result effects.
- Two competitive rooms by default, each supporting 2–12 participants. The admin can edit the room-count setting for later expansion; greater capacity must be validated before enabling it.
- The first load-test workload is 24 active competitors plus 26 lobby users. This is a validation target, not measured capacity or a hardcoded global connection limit.
- Manual room joining. Automatic queues, live spectating, persistent-world gameplay and interrupted-game resumption are deferred.

## Application shape

Recommend a modular Phoenix application with PostgreSQL on the existing VPS. Use explicit boundaries inside one application rather than introducing independent services or an arbitrary game-plugin framework for the first game.

```mermaid
flowchart TB
    Browser[Jugador: interfaz web en español] --> Proxy[Proxy HTTPS]
    Browser --> Practice[Práctica local: render y bots]
    Proxy --> App[Phoenix: cuenta, catálogo, salas y administración]
    App --> Runtime[Admisión y ejecución autoritativa]
    App --> Wallet[Saldo de prueba y liquidación]
    Runtime -->|Resultado final validado| Wallet
    Runtime --> DB[(PostgreSQL)]
    Wallet --> DB
    App --> DB
    Wallet --> Jobs[Trabajos: adaptador de pagos simulado]
    Jobs --> DB
    DB -.-> Backup[Copia diaria local: mismo VPS]
```

| Boundary | Responsibility |
| --- | --- |
| Accounts | Registration, confirmation, sessions, one-time terms acceptance, roles and admin MFA |
| Catalog | Game listing, categories, published game versions and mode availability |
| Admission | Room slots, participant eligibility, one competitive participation per account and entry reservations |
| Game execution | Authoritative state, validated inputs, bounded simulation and a terminal result |
| Balances and settlement | Exact amounts, balanced durable transactions, holds, committed entries, fees, prizes and refunds |
| Payment simulation | A replaceable mock adapter with delayed, failed, duplicate and indeterminate outcomes |
| Administration | Capacity and availability controls, future-room settings and maintenance draining |

Dedicated admin audit history is excluded at the user's request. Financial transactions, quoted room rules, saved outcomes and terms acceptance remain product records required for correct balances, consent and recovery.

LiveView is the recommended surrounding UI, Channels the gameplay transport, and independently supervised session processes the game owners. A channel process is not itself the authoritative room. Presence may show online status but does not own seats, funds or settlement. Keep database transactions out of the simulation tick path except where durable admission/result boundaries require them.

Verified candidate runtime versions on 2026-11-01 are Elixir 1.20.5, OTP 29.1.2 and Phoenix 1.8.16. Recheck supported patch versions and dependency compatibility when implementing; this project has not tested that dependency set.

## Room and entry lifecycle

1. The player sees the room's fixed entry amount, fee/rule version and automatic-start conditions, then explicitly joins.
2. Backend admission reserves the entry and a seat, permitting only one waiting/running competitive participation per account. Concurrent requests cannot duplicate the reservation or exceed capacity.
3. A participant starts unready. The 180-second timer begins with at least two connected participants; later joins do not extend it. Dropping below two resets it.
4. With at least two participants, start immediately when all are ready or the room is full; otherwise start at expiry, including unready participants. Ready accelerates the start and is not the financial-consent boundary.
5. Starting freezes the roster and commits each entry once. Competing start, join and leave requests must resolve to one consistent transition.
6. Before-start departure or disconnect releases the seat and reservation. During play, the same account may reconnect to its seat; no room-wide pause, replacement participant or bot is added. Each game must define bounded inactivity behavior and a finite ending.
7. Persist a valid authoritative final outcome before deriving the corresponding financial settlement. Settlement can be retried without repeating its effects.
8. On a platform-caused failure, void and fully refund unfinished matches without a valid saved final outcome, taking no commission. Saved outcomes finish settlement once after recovery. Do not both pay prizes and refund the same match.

Admin changes to entry amounts, fees and game rules apply to newly created rooms. Existing room offers and running matches retain their quoted conditions. Reducing capacity or disabling a mode cancels excess waiting rooms with reservation releases and lets running matches finish.

## Financial and game integration requirements

The first simulation baseline is a provisional 15% fee once on the completed match's entry pool, leaving 85% for prizes. Exact commission and prize-distribution policy remain subject to game design. Broad player profitability is a design goal to evaluate, not a guarantee; no winner-takes-all or ranked payout table has been selected.

Recommended engineering invariants:

- Store exact monetary/test amounts with a defined precision, never approximate floating-point balances. Keep available, reserved and committed amounts distinct.
- Represent balance movements durably with balanced entries and transaction identifiers. Enforce sufficient funds, capacity and uniqueness in backend/database state, not only in a room process or browser.
- Each admission, commitment, settlement, refund and simulated payment has deduplication semantics. Retried requests cannot spend the same available amount twice.
- A simulated withdrawal reserves available funds before processing. Confirmed failure releases the reservation; a timeout remains pending/unknown until reconciliation determines the outcome. Do not automatically retry a potentially completed external effect under a new identity.
- The mock exercises those same state transitions, including duplicates, timeouts, failures and recovery. It cannot send real funds or create a conversion path from test balances.
- Game implementations receive constrained inputs and return validated game state and terminal outcomes; they do not edit wallet balances or choose client-reported winners. Publication requires bounded commands/state, a finite ending, inactivity handling and a compatible local-practice mode.

Practice rendering and bots run on the player's device, preferably with CPU-heavy logic in a resettable worker where suitable. Page, authentication and asset traffic still use infrastructure. Ordinary errors should be contained, but no portable browser mechanism guarantees immunity from all device or browser resource failures. Already downloaded local play also cannot reliably be revoked remotely.

## Administration and authentication

Use the normal app account plus Google Authenticator-compatible one-time codes for admin access. This does not require a separate Google federated-login integration. Keep recovery codes outside the VPS and validate enrollment, rate limiting, recovery and backend role checks during implementation; the design is not a claim of completed security verification.

The owner is the only initial admin. Recommend promoting an already verified account through an explicit operator-only setup action and completing MFA before admin access. Do not seed passwords/MFA secrets, permit role assignment in public registration, or promote the first registrant automatically. Seed only nonsecret configuration/role defaults as needed.

## Hosting and environments

| Environment | Hostname |
| --- | --- |
| Planned production, simulation-only after approved promotion | `juegamuchachon.duckdns.org` |
| Staging, normally stopped | `juegamuchachon-staging.duckdns.org` |

Both names were confirmed to resolve to `82.39.186.45` on 2026-11-01. The existing KVM VPS exposes three vCPUs, 3.8 GiB RAM and about 34 GiB available root-disk space at inspection. No game capacity has been measured.

The user confirmed initial operations tests for staging only. Prepare production configuration, but defer its activation, migrations, backup jobs and production-side drills until the user approves the identifiable tested staging release and authorizes promotion. Validate environment separation and the production-intended backup mechanics using staging or isolated test instances/data; do not create or touch live production merely to satisfy initial testing.

Recommended deployment arrangement:

- One HTTPS reverse proxy, with Caddy a candidate, routing each exact hostname to its own application container. Keep production/staging databases, restricted DB roles, secrets, sessions and socket-origin allowlists separate even though one PostgreSQL server is shared.
- Build one immutable release image outside the VPS and identify the tested staging digest and evidence for review. Promote that same artifact to production only with the user's applicable approval and authorization. Retain the current deployed release and up to two previous known-good images as they become available, with a temporary deployment candidate. Bound container logs and build cache; preserve database and certificate volumes.
- Keep staging stopped when unused. High-load tests run from another machine in a maintenance/test window, with production-equivalent limits. If production is later approved and deployed, stop its admissions and let matches finish before shared-host stress tests; initial staging acceptance does not require a production service. Resource caps do not isolate shared disk/database contention.
- Prefer migrations compatible with the previous application release and test database restoration separately; changing images does not reverse schema or data changes.
- For normal deployments, stop admissions, let matches finish, then stop/restart processes with adequate shutdown grace. Accept a brief maintenance interruption on this host.
- Initial TLS requires reachable validation ports, persistent certificate storage and a successful certificate-issuance preflight. A-record resolution is verified; certificate issuance has not been attempted. Resolver-dependent CAA lookup errors were observed during read-only checks and must be rechecked before deployment rather than treated as a confirmed outage.
- Use environment-specific host-only secure session cookies and explicit HTTPS/WSS origins. Protect staging access independently of search-engine indexing rules.

## Daily backup: one retained local copy

The user chose one production database backup stored on the same VPS and refreshed daily, without retained daily history. There is no cloud account, external disk or off-site storage prerequisite. See [ADR-0006](../adr/0006-one-daily-local-backup.md).

Initially implement and test the backup mechanism against staging or an isolated fixture database, using a separate staging destination. Activate the production backup only with the approved production deployment; preapproval tests must not read, replace or restore production data/backups.

Recommended implementation:

- Produce a consistent compressed logical database dump once daily, including or documenting the metadata needed to recreate roles/extensions and restore the application.
- Store it in a private persistent host directory outside the PostgreSQL data directory and its database-container volume, application image/container writable layer and public web paths. If the backup job is containerized, bind-mount this separate host directory rather than placing backups in the database volume. Restrict access to the backup operator/service.
- Create a temporary candidate in that same backup directory. Check command success, archive readability and available space before replacing the retained file using same-filesystem atomic replacement. Do not delete or overwrite the last successful file while generating its replacement.
- Keep the previous file on any failure, bound concurrent jobs/temporary files, and surface job failures plus the last successful backup time. Only one successful backup remains after rotation; previous plus candidate overlap temporarily, so budget roughly twice the archive size plus headroom.
- Perform a full restoration into an isolated database during a maintenance/test window. Archive checks alone do not demonstrate restoration.

This can help recover from database/application mistakes while the local backup survives. Losing the VPS/storage also loses the backup, and overwriting the single snapshot removes the previous recovery point. No host-loss recovery promise or recovery-time SLA is established. Data loss depends on the last successful surviving copy; a daily schedule does not prove an unconditional 24-hour bound.

No backup job, DNS modification, certificate or deployment has been created. The [off-site research](../research/free-offsite-backups.md) is archived for future reconsideration, not an initial-release dependency. See the [discussion record](../plans/platform-architecture-discussion.md) for the user's decision.

## Verification and deferred work

The user requested specification publication and confirmed its test boundaries. Later implementation must exercise admission races, duplicate start/settlement/refund requests, readiness changes, reconnects, application failure, simulated-payment reconciliation and environment separation. Initial operational verification is staging-only; production remains gated by approval of the tested staging release and authorization to promote. Benchmark 24 active competitors plus 26 lobby users with the first representative game workload; a transport-only harness cannot establish the eventual game's capacity. Confirm practice has no competitive/financial effects, test MFA/recovery and perform a full restoration with staging/isolated data.

Deferred: actual game mechanics and prize distribution, real payment providers/cash activation, applicable real-money verification/authorization, commercial retro-game rights, extra games/rooms beyond measured capacity, queues, spectating, persistent worlds, partial-game resumption, dedicated admin audit history and high availability.

Primary technical references: [Phoenix Channels](https://phoenix.hexdocs.pm/channels.html), [Phoenix releases](https://phoenix.hexdocs.pm/releases.html), [Caddy automatic HTTPS](https://caddyserver.com/docs/automatic-https), [Let's Encrypt validation](https://letsencrypt.org/docs/challenge-types/), [CAA troubleshooting](https://letsencrypt.org/docs/caa/), [PostgreSQL backups](https://www.postgresql.org/docs/current/app-pgdump.html), [Google Authenticator](https://support.google.com/accounts/answer/1066447?hl=en).
