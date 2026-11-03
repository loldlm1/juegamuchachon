## Parent

[Manual QA improvement specification #27](https://github.com/loldlm1/juegamuchachon/issues/27).

Source user stories: 14, 30, 31, 32, 33, 34, 35, 36, 37, 38, 44. Inherits the full parent scope, glossary, accepted ADRs and approved testing boundaries. Draft for breakdown approval; no GitHub ticket has been created.

## What to build

Provide Olvidé mi contraseña using username or email and a verified mailbox, including a safe way for genuinely verified legacy passwordless accounts to establish a password before email-link login is retired.

## Acceptance criteria

- [ ] Accept username or email for the same account and send a dedicated, purpose-bound, single-use fifteen-minute reset credential only to its genuinely verified address.
- [ ] Support safe ownership-proving initialization of an absent legacy password without inventing an operator password, transferring accounts/funds or treating an unverified claimed address as recovery authority.
- [ ] Show a normal new-password form; successful use changes the password once, revokes previous sessions/applicable recovery credentials and returns to ordinary login without automatic sign-in.
- [ ] Preserve administrator MFA enrollment, one-use recovery protections, role and normal fixed-window semantics; email recovery cannot bypass the second factor.
- [ ] Verification and reset credentials cannot substitute for one another; GET/scanner visits do not reset a password or consume proof.
- [ ] Use the shared bounded mail path, generic existence-protecting responses and clear retry/expired-link guidance. SMTP unavailability does not weaken proof or change the existing password.
- [ ] Forgotten username needs no separate reminder email because email login remains available; verification resend remains a distinct action.
- [ ] Test verified/unverified/unknown accounts, legacy passwordless setup, wrong purpose/account, expiry/replay, duplicate requests, transport failure and prior-session revocation using PostgreSQL and the browser recovery journey.

## Blocked by

- T02: Verify email once while allowing unverified browsing and Práctica
- T04: Choose a unique public username without replacing the account

