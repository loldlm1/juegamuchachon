## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 50, 51, 52. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Explicitly promote the verified owner and let that account enroll Authenticator-compatible MFA, then access a small administrator landing page only after role and second-factor checks.

## Acceptance criteria

- [ ] Provide an operator-only setup action that targets the owner's verified account; seed only nonsecret defaults and never passwords/MFA secrets or first-registrant promotion.
- [ ] Ordinary app login plus protected Authenticator-compatible enrollment/challenge gates every administration entry point; no Google federated-sign-in dependency is introduced.
- [ ] Generate recovery codes securely during enrollment for the follow-up recovery journey, without exposing reusable secrets through logs, public responses or client-controlled role fields.
- [ ] Bound/rate-limit enrollment and one-time-code verification, protect stored secrets and reject invalid/replayed/expired authentication attempts.
- [ ] Display a Spanish admin landing view using existing catalog/status data, with ordinary users and incompletely enrolled sessions denied by backend checks.
- [ ] Test promotion eligibility, enrollment, session/role checks and direct unauthorized HTTP/LiveView/Channel attempts; dedicated administrative audit history remains absent.

## Blocked by

- T02: Register and recover a confirmed player account
