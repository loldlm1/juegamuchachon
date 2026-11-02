## Parent

[Manual QA improvement specification #27](https://github.com/loldlm1/juegamuchachon/issues/27).

Source user stories: 58, 59, 60. Inherits the full parent scope, glossary, accepted ADRs and approved testing boundaries. Draft for breakdown approval; no GitHub ticket has been created.

## What to build

Make administrator Authenticator enrollment scannable while retaining the manual key, app-opening fallback and existing access/recovery guarantees.

## Acceptance criteria

- [ ] Render a scannable QR locally from the existing enrollment URI; no external service receives the enrollment secret.
- [ ] Retain manual key and supported app-opening fallback, normal enrollment expiry and one-use recovery codes.
- [ ] Preserve role/MFA checks, fixed fourteen-day administrator window, explicit-login challenge, session renewal/revocation and recovery behavior.
- [ ] Reject invalid or expired enrollment confirmation and avoid changing an already enrolled owner's password, credential or recovery state.
- [ ] Keep secrets out of retained screenshots, traces, logs, issues and test failure output.
- [ ] Verify local QR content/interaction, manual fallback, enrollment validation and existing MFA/session invariants through authorized public/browser journeys.

## Blocked by

None (can start immediately).

