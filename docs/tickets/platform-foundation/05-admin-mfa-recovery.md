## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 51, 52. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Let the sole administrator recover access using the recovery material issued during MFA enrollment, with single-use handling, bounded attempts and no ordinary-account-recovery bypass.

## Acceptance criteria

- [ ] Provide a complete Spanish recovery journey for the enrolled administrator using securely verified one-time recovery codes.
- [ ] Consume each code once, reject replay and brute-force attempts, and make recovery/session state changes durable and consistent under concurrent requests.
- [ ] Define and test required session invalidation/re-enrollment behavior so normal password/email recovery alone cannot silently disable admin MFA.
- [ ] Protect recovery material from logs and source; do not seed rescue credentials or grant extra admin roles.
- [ ] Exercise successful recovery, invalid/reused codes, expired/ineligible sessions and subsequent normal login through the public admin access boundary.
- [ ] Keep this focused on recovery and its security behavior; do not add social sign-in, identity-document collection or an admin audit UI.

## Blocked by

- T04: Provision the owner and require admin Authenticator codes
