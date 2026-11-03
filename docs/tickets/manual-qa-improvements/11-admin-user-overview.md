## Parent

[Manual QA improvement specification #27](https://github.com/loldlm1/juegamuchachon/issues/27).

Source user stories: 61, 62, 63, 64, 65, 70, 73. Inherits the full parent scope, glossary, accepted ADRs and approved testing boundaries. Draft for breakdown approval; no GitHub ticket has been created.

## What to build

Give the administrator a concise Resumen and bounded Usuarios search/list/detail journey for identifying the right account and inspecting its state and available/reserved balance.

## Acceptance criteria

- [ ] Provide discoverable Resumen and Usuarios sections with concise user/activity/balance summaries and bounded search/list results.
- [ ] Find accounts using relevant private account identifiers and show username, private contact/account state and available/reserved balances in authorized detail.
- [ ] Apply existing administrator role/MFA checks at page entry and connected events, including session/role/credential revocation.
- [ ] Reading a user without a wallet does not create one; inspection does not initiate settlement, replay transfers or mutate financial/account state.
- [ ] Do not treat incoming payout headroom as spendable or reserved player balance; aggregate actual committed statuses accurately.
- [ ] Keep private user details unavailable to ordinary players and do not introduce arbitrary balance editing or an administrative action-history system.
- [ ] Test search/detail/overview through authorized public workflows with PostgreSQL, including empty/large bounded results, absent wallet, revoked access, account isolation and read-only state preservation.

## Blocked by

- T04: Choose a unique public username without replacing the account

