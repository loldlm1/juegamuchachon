## Parent

[Manual QA improvement specification #27](https://github.com/loldlm1/juegamuchachon/issues/27).

Source user stories: 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49. Inherits the full parent scope, glossary, accepted ADRs and approved testing boundaries. Draft for breakdown approval; no GitHub ticket has been created.

## What to build

Protect the existing public signup and deliberate account-email journeys with shared durable sending limits, duplicate suppression and truthful retry guidance, so new verification/reset journeys can reuse a working bounded path.

## Acceptance criteria

- [ ] Deliberate signup/account-message actions deliver at most one message for duplicate submissions, including concurrent callers; navigation, validation and ordinary password login do not initiate mail.
- [ ] Retain existing IP limits and enforce shared recipient limits of one message per minute and five per hour, plus one hundred real staging account messages per day across relevant account purposes.
- [ ] Budgets and duplicate admission remain atomic under concurrency and persist across application restart; document and test the chosen window boundaries and bounded state handling.
- [ ] Keep required authenticated Gmail TLS, transport deadlines, sanitized failures and exact staging recipient restrictions; fake automated fixtures never contact real recipients.
- [ ] SMTP rejection, timeout, uncertain acceptance and exhausted budget produce bounded, truthful guidance without an automatic retry/reminder loop or account-existence disclosure through content or avoidable timing differences.
- [ ] A failed resend preserves an earlier still-valid link; creating a protected sending path must not invalidate unrelated credentials or strand an existing account.
- [ ] Demonstrate the changed behavior through existing public account actions with real PostgreSQL and controlled mail/time, including concurrent requests, transport failure and restart persistence.
- [ ] Keep compatibility for currently available account journeys until later cutover tickets replace them; this ticket does not introduce a new public mailbox, payment behavior or email-login policy.

## Blocked by

None (can start immediately).

