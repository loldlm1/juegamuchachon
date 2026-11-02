## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 4, 5, 6, 7, 8. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Let a player register with versioned terms and an explicit 18+ declaration, confirm email, sign in/out and recover access, while keeping private account actions restricted to their owner.

## Acceptance criteria

- [ ] Registration requires current terms-version acceptance and an explicit 18+ declaration; store these declarations without claiming verified age/identity or collecting identity documents.
- [ ] Implement confirmed-email account access, sign-in/out and ordinary account recovery with Spanish messages and clear expired/invalid-link behavior.
- [ ] Reject platform-launched play for anonymous or unconfirmed accounts; ordinary catalog discovery can remain available without creating a participation.
- [ ] Enforce ownership and authorization through HTTP, LiveView and Channel boundaries where applicable; public registration cannot set roles or gain administration.
- [ ] Use isolated mail delivery in automated tests, select/configure a suitable delivery boundary without silently requiring a paid service, and keep credentials out of source/output.
- [ ] Bound and rate-limit account, session and recovery inputs; verify account isolation, confirmation/recovery misuse, repeated requests and session invalidation through public workflows backed by PostgreSQL.

## Blocked by

- T01: Browse a Spanish catalog with one unavailable Juego
