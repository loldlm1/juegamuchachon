## Parent

[Manual QA improvement specification #27](https://github.com/loldlm1/juegamuchachon/issues/27).

Source user stories: 1, 2, 15, 16, 17, 18, 19, 28, 37, 39. Inherits the full parent scope, glossary, accepted ADRs and approved testing boundaries. Draft for breakdown approval; no GitHub ticket has been created.

## What to build

Complete the final username/email/password registration and single remembered password-login experience, then retire public magic-link login only after safe verification, reset and legacy setup paths exist.

## Acceptance criteria

- [ ] Fresh signup collects username, email, password and the one accepted terms checkbox, hashes the password under the existing policy and sends one dedicated confirmation message through the protected path.
- [ ] Reject role injection, malformed input, duplicate email and concurrent duplicate identifiers while retaining account/IP limits and useful generic/field-level validation; public signup cannot grant administration.
- [ ] Provide one username-or-email/password form and one Iniciar sesión action with automatic remembering; remove the mixed email-access UI and the two persistence choices.
- [ ] Preserve existing fourteen-day player cookie/session validity, renewal and revocation, and the separate fixed fourteen-day administrator MFA deadline without a sliding extension.
- [ ] Retire public magic-login routes/token-login consumption only when both new and legacy users can use the dedicated verification/password-setup/reset flows; do not leave a hidden alternative login bypass.
- [ ] Align account fixtures, isolated browser mail helpers and any retained private staging helper with verification/reset purposes and truthful proof provenance; keep the release free of a public mailbox.
- [ ] Verified password login and ordinary use never contact SMTP; logout and credential revocation stop remembered access.
- [ ] Demonstrate fresh signup through confirmation and access, malformed/duplicate/injected registration attempts, migrated username/password completion, wrong credentials, generic failure behavior, remembered browser restart, logout and administrator MFA through the approved public/browser seams.
- [ ] Keep all preceding slices green and preserve current owner/account/financial records during the final auth transition.

## Blocked by

- T03: Accept terms once without repeated declarations
- T05: Reset passwords and safely finish legacy password setup

