# Juegamuchachon — Engineering case study

**Status:** In-development Phoenix platform; source repository remains private.

A Spanish-language multiplayer game platform designed around real-time communication, server-authoritative gameplay and transactional consistency. The current version uses free, non-purchasable, non-redeemable virtual test balances only.

## Engineering focus

- Elixir and Phoenix for domain logic and supervised real-time processes.
- Phoenix Channels for competitive gameplay and LiveView for account, room and administrative interfaces.
- PostgreSQL and Ecto for admission, reservations, results and transactional balance settlement.
- Authentication, email confirmation, administrative MFA and scoped access.
- ExUnit and PostgreSQL SQL Sandbox for backend verification, plus Playwright for browser-level checks.
- Docker-based development and reproducible integration boundaries.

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

## Portfolio disclosure

This text-only summary describes engineering concepts and current implementation scope. It includes no game artwork, audio, bundled runtime code, private design exports, infrastructure identifiers, customer information or credentials. It does not imply public access to the application source, deployment approval, production capacity, or real-money functionality.

The original repository and its historical resources remain private pending separate distribution-rights and confidentiality clearance.
