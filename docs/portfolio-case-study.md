# Juegamuchachon — Engineering case study

**Status:** Phoenix platform in development. This engineering case study is intended for portfolio review.

A Spanish-language multiplayer game platform designed around real-time communication, server-authoritative gameplay and transactional consistency. The current version uses free, non-purchasable, non-redeemable virtual test balances only.

## Engineering focus

- Elixir and Phoenix for domain logic and supervised real-time processes.
- Phoenix Channels for competitive gameplay and LiveView for account, room and administrative interfaces.
- PostgreSQL and Ecto for admission, reservations, results and transactional balance settlement; transaction boundaries and row-level locks protect concurrent room updates.
- Authentication, email confirmation, administrative MFA and scoped access.
- ExUnit and PostgreSQL SQL Sandbox for backend verification, plus Playwright for browser-level checks.
- Docker-based development and reproducible integration boundaries.

## Implementation entry points

- [Room admission and transactions](../lib/juegamuchachon/rooms.ex)
- [Supervised runtime](../lib/juegamuchachon/rooms/runtime.ex) and [application supervision](../lib/juegamuchachon/application.ex)
- [Virtual balances](../lib/juegamuchachon/wallets.ex)
- [Phoenix router](../lib/juegamuchachon_web/router.ex)
- [Platform architecture](architecture/platform.md)

## Architecture

```mermaid
flowchart LR
    Client[Browser] --> Web[Phoenix LiveView]
    Client --> Transport[Phoenix Channels]
    Web --> Domain[Accounts and room admission]
    Transport --> Game[Authoritative session runtime]
    Domain --> DB[(PostgreSQL)]
    Game --> Results[Result validation and settlement]
    Results --> DB
```

The design separates client presentation from authoritative session state and durable database operations. Browser-local practice is distinct from competitive gameplay. Admission and settlement are treated as explicit consistency boundaries rather than relying on client state.

## Evidence and source availability

This text-only summary describes engineering concepts and current implementation scope. It includes no game artwork, audio, bundled runtime code, private design exports, infrastructure identifiers, customer information or credentials. It does not imply deployment approval, measured production capacity, or real-money functionality.

First-party rights and third-party notices remain applicable. See the [repository overview](../README.md) and [game provenance and distribution notes](../vendor/juegamuchachon_games/PROVENANCE.md). Publication of the repository and historical resources requires separate clearance.
