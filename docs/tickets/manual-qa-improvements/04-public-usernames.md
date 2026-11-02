## Parent

[Manual QA improvement specification #27](https://github.com/loldlm1/juegamuchachon/issues/27).

Source user stories: 7, 8, 9, 10, 11, 12, 13. Inherits the full parent scope, glossary, accepted ADRs and approved testing boundaries. Draft for breakdown approval; no GitHub ticket has been created.

## What to build

Let new and existing players choose their public username, keep their existing private account and chapitas, and use the chosen name in current game/results displays instead of public email or participant identifiers.

## Acceptance criteria

- [ ] Persist case-insensitively unique usernames of three to twenty ASCII letters, digits or underscores, with clear validation and concurrent-conflict handling; names are fixed initially.
- [ ] Collect a username in the compatible existing registration journey and provide an authenticated completion path for legacy accounts lacking one.
- [ ] Require completion before competitive participation or public ranking inclusion, without deleting or recreating accounts or changing passwords, roles, MFA, balances or history.
- [ ] Display usernames in existing player/game/result labels using the stable account identity; private email is never a public fallback.
- [ ] Keep private email uniqueness and existing authentication contracts compatible until the later password-login cutover; do not expose private account data through name lookup.
- [ ] Preserve existing authentication and practice rules and incorporate T02's unverified-browsing/Práctica policy when present; username choice does not establish email proof or administrative privilege and preserves administrator ownership protections.
- [ ] Test validation, normalization/case conflicts, concurrent selection, legacy completion, public privacy and preserved financial identity through public workflows with PostgreSQL and representative browser labels.

## Blocked by

None (can start immediately).

