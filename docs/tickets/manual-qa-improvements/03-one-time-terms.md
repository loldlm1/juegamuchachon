## Parent

[Manual QA improvement specification #27](https://github.com/loldlm1/juegamuchachon/issues/27).

Source user stories: 2, 3, 4, 5, 6. Inherits the full parent scope, glossary, accepted ADRs and approved testing boundaries. Draft for breakdown approval; no GitHub ticket has been created.

## What to build

Give new players and pending account completion one concise terms checkbox, retaining the actual acceptance once without separate adult/identity declarations or later transaction-time prompts.

## Acceptance criteria

- [ ] Public signup and applicable owner/account completion expose one unchecked terms checkbox and readable terms, without a separate adult declaration or identity-warning flow.
- [ ] Record the actual accepted version/time once; preserve historical consent facts and never invent age proof, rewrite acceptance or auto-accept later terms.
- [ ] A later current-version change alone does not reopen onboarding or block an existing account, match, recharge or withdrawal.
- [ ] Remove repeated adult/current-terms-version gates consistently from account, administrator and direct database eligibility paths while preserving verification, ownership, role and MFA rules.
- [ ] Preserve the existing owner's password, role, MFA, balances/history and fixed administrative window; no credential or identity reprovisioning occurs.
- [ ] Keep truthful simulated-credit wording and the agreed scope; do not add new cash-transaction declarations or claim legal eligibility for the separate cash launch.
- [ ] Demonstrate signup/completion, repeat access, newer-version behavior and negative authorization cases through public workflows with PostgreSQL and focused browser assertions.

## Blocked by

None (can start immediately).

