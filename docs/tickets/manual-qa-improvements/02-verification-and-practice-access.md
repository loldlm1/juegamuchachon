## Parent

[Manual QA improvement specification #27](https://github.com/loldlm1/juegamuchachon/issues/27).

Source user stories: 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 38, 42, 43. Inherits the full parent scope, glossary, accepted ADRs and approved testing boundaries. Draft for breakdown approval; no GitHub ticket has been created.

## What to build

Let a player confirm the registration email once using a dedicated seven-day link, resend it deliberately when needed, browse/practice while pending, and unlock competitive and financial actions only after the correct proof.

## Acceptance criteria

- [ ] Provide dedicated single-use verification-only credentials valid for seven days, explicit confirmation and Reenviar verificación, and clear invalid/expired/used-link guidance; verified status itself persists for the unchanged address.
- [ ] Link inspection and GET/prefetch do not change state or consume proof; confirmation grants neither ordinary login nor password reset and binds the intended email to the correct account.
- [ ] Preserve protected email changes: require appropriate reauthentication and new-address confirmation, keep proof bound to the actually proven address, and prevent old-address verification/recovery credentials authorizing the changed account.
- [ ] Enforce verified competitive/financial admission across HTTP, connected LiveView, socket/Channel and direct operation predicates; hiding a button alone is insufficient.
- [ ] Unverified authenticated players can browse and use browser-local Práctica under normal mode/environment rules, without competitive participation or wallet rewards.
- [ ] Verified password users continue normal login/play/recharge during SMTP failure without sending mail; pending users retain browsing/practice while awaiting delivery. There is no outage bypass.
- [ ] Distinguish genuine mailbox proof from historical fake/manual staging confirmation; preserve factual history and owner credentials/MFA without promoting an old confirmation timestamp into invented proof.
- [ ] Retain isolated test-protocol verification and safe transitional account access. Any temporarily retained magic login must not manufacture new mailbox proof; final retirement belongs to the auth cutover.
- [ ] Use the shared deliberate-mail path and persistent caps; failed resend preserves valid earlier proof, and successful confirmation consumes applicable outstanding verification credentials to prevent replay.
- [ ] Test the full public verification/admission/practice journey, time boundaries, wrong-account/purpose, protected email changes, scanner-safe GET, mail failure and every server-side gate with PostgreSQL and relevant browser coverage.

## Blocked by

- T01: Bound deliberate account emails across retries and restarts

