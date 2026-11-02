# Issue 28: bounded account mail

Scope: [#28](https://github.com/loldlm1/juegamuchachon/issues/28), [approved ticket](../../tickets/manual-qa-improvements/01-bounded-account-mail.md), [specification](../../specs/manual-qa-improvements.md), and [ADR 0008](../../adr/0008-registration-verification-and-consent.md). ECC `tdd-workflow` replaces delegated Matt TDD; security review and verification loop applied. No extra checkpoint commits, delivery activation or deployment.

Worker: `worker/spec27-issue28`, isolated `/tmp/jm-spec27-issue28`, started from `2cb33d4f8f1500963d4bf1a546017cd1abb8229a`. Original review baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. Integrated coordinator tips `5a709492603aa73ac0b3866ac48106384d38ece6` and `91036b4f0e0188741eda44e6729858623c3b9df6` before handoff; these changed only coordination/evidence documents, with no conflicts or affected application checks.

## Implementation and boundaries

- `Mail.AccountDelivery.deliver/2` reserves an attempt in PostgreSQL before the existing account token/delivery callback. All existing `Accounts` email purposes share the same normalized, hashed recipient identity. The short advisory transaction lock covers admission and capacity checks, never SMTP. Requests denied admission create neither a token nor a message.
- Recipient windows are rolling: one attempt in `(now - 60 seconds, now]`, five in `(now - 3600 seconds, now]`. Exact expiry releases the oldest attempt. Staging SMTP shares 100 attempts in the UTC calendar day, resetting at `00:00:00Z`. Test/Local delivery consumes recipient limits but never the real staging daily budget. This does not select production sending volume.
- Accepted, rejected and uncertain transport attempts all consume the reservation. Delivery failure removes only its newly created token and retains an earlier valid link. There is no automatic retry or reminder. Generic public responses and the existing bounded SMTP response window cover successful, failed, suppressed and unknown-account requests alike. Failure wording says the send could not be confirmed; deliberate retries wait at least a minute and remain subject to the hourly/daily limits.
- At most 10,000 recipient rows and one staging row are retained. Each row stores a 32-byte digest, bounded timestamps and an expiry; an index supports pruning on admission. Full state denies new recipient admission. Expired legacy login (15 minutes) and `change:*` (7 days) tokens are pruned using the same database-time boundary as their validators, with an expiry index. Live email credentials, sessions and unrelated token contexts remain untouched. Later verification/reset tickets must extend this purpose-specific expiry query for their new token contexts.
- Existing authenticated Gmail TLS, exact recipient allowlist, reserved fake-address rejection, transport deadline, sanitized logging and IP controls are unchanged. No account access/verification policy changes or outage bypass were introduced. Legacy signup, login, email-change and owner onboarding remain usable.
- Fixture setup now creates its existing local confirmation token directly instead of spending a real account action's mail budget. Actual public mail journeys still issue and consume their messages; the owner onboarding test now uses the confirmation that the public onboarding POST actually sends.

## Actual TDD evidence

| Guarantee | Test target | Observed evidence |
| --- | --- | --- |
| Duplicate/case-normalized requests, shared purpose budget, exact rolling boundaries, deliberate signup, no password-login/navigation mail | `test/juegamuchachon_web/bounded_account_mail_test.exs` | Initial runtime RED: 1/4 passed; duplicate request produced 2 tokens, a change-email request bypassed the minute cap, and a sixth email was admitted within an hour. Final direct email assertions also prove only one message is emitted. |
| Durable admission across a full application restart and four independent PostgreSQL connections | `test/juegamuchachon_web/account_mail_persistence_test.exs` | Restart runtime RED retained 2 tokens instead of 1. Concurrency first hit a LiveView helper ownership setup error, which is not credited as RED; views were mounted in the test process and allowed onto four separately checked-out connections. Both complete public journeys passed, including one actual fake email, with unboxed committed data and a different Repo process after restart. |
| Rejection/timeout retain prior links and consume quota; shared UTC daily boundary; fake mail isolation; full-state failure/pruning | `test/juegamuchachon/mail/account_delivery_test.exs` | Initial combined new behavior GREEN: 9/9. Controlled SMTP is local code only; persisted 99-attempt and 10,000-recipient fixtures exercise exhausted durable state without provider traffic. |
| Expired-only email-token cleanup | Same file, expiry test | Runtime RED: an expired login token remained after an admitted send. GREEN preserves live login/change tokens and an unrelated old session while deleting only expired email credentials. |
| Existing mail/auth/owner/IP behavior, truthful failure text and uniform SMTP timing | Existing mail suites, account context, LiveViews, account/owner journeys, controller and IP-limit tests | Final focused coverage run passed **153/153 in 19.0 seconds**, including owner delivery failure and direct single-message assertions. |

All tests used real PostgreSQL with `ERL_FLAGS='+S 4:4'`, `MIX_TEST_PARTITION=spec27_28`, the existing `bin/mix-local` wrapper, copied dependencies and an independent build directory. No `.env.dev` values were printed.

Final regression/coverage command:

```sh
MIX_ENV=test bin/mix-local test --cover --export-coverage issue28 \
  test/juegamuchachon/mail test/juegamuchachon/accounts_test.exs \
  test/juegamuchachon_web/bounded_account_mail_test.exs \
  test/juegamuchachon_web/account_mail_persistence_test.exs \
  test/juegamuchachon_web/mail_delivery_failure_test.exs \
  test/juegamuchachon_web/account_journey_test.exs \
  test/juegamuchachon_web/account_limits_test.exs \
  test/juegamuchachon_web/live/user_live \
  test/juegamuchachon_web/controllers/user_session_controller_test.exs \
  test/juegamuchachon/owner_bootstrap_test.exs \
  test/juegamuchachon_web/owner_onboarding_test.exs
```

## Verification and remaining evidence

- `MIX_ENV=test bin/mix-local compile --warnings-as-errors`, `MIX_ENV=test bin/mix-local format --check-formatted`, and `git diff --check` passed.
- The new migration rolled back and reapplied on the isolated test database, preserving all pre-existing test users. The expiry index added during TDD was synchronized in that earlier test schema before the standard rollback/reapply. This verifies local schema compatibility, not deployed image rollback or restored production data.
- `E2E_DATABASE=juegamuchachon_e2e_spec27_28 E2E_PORT=4028 MAIL_DELIVERY_MODE=fake npm run test:e2e -- test/e2e/account.spec.ts` passed **3/3 in 1.2 minutes**, using pinned Node 24.16.0 and the normal locally built browser server. It proves duplicate suppression guidance, unchanged mailbox content, consumed-link rejection, separate account settings and connection recovery. Trace/screenshots/video stay disabled for token-bearing account journeys.
- Focused exported coverage is measured using Mix's source-line rules: exclude generated line 0, deduplicate source lines and count a line covered if any clause is covered. The final 153-test export measured AccountDelivery **100% (28/28)**, Budget **100%**, Accounts **81.63%**, UserToken **96.43%**, SMTP **88.89%**, Configuration **96.97%**, Login/Registration/Settings **100%**, and OwnerOnboardingController **81.82%**. Raw Erlang module counts include generated functions and are not the project's Mix coverage measure.
- Whole-application coverage remains the coordinator's final 80% gate under #44; this focused export does not claim that gate passed. No standalone TypeScript checker is configured. No dependency, asset source or release tooling changed. The existing account browser journey is updated to expect the approved suppression of an immediate second message after signup; fresh recovery remains covered by public LiveView/HTTP tests, without adding a browser sleep or limiter bypass.
- Scoped security review found no introduced secret or external service call: parameterized queries, committed reservation before transport, no plaintext recipient/token storage in budgets, fixed transport protections, prior-link preservation and generic padded public responses. Actual artifact-bound Gmail receipt, headers and inbox/spam evidence are not performed by this ticket and belong to separately authorized #44 acceptance.
- Integration follow-up: after scoped commit `26dcb66`, merged newly integrated #31 tip `d68fd80aca1ec239990dc1b9b61ebf095fad5a05` without conflicts (`096a5b1`). The combined run exposed three legacy login-controller assertions expecting a public email address (158/161 passed). Updated only those assertions to require the public username and exclude the private email. The same command above plus `username_journey_test.exs` and `username_concurrency_test.exs` then passed **161/161 in 18.3 seconds**. Account plus username Chromium journeys passed **4/4 in 1.2 minutes**. Formatter/diff checks passed again. The 153-test focused coverage figures above precede the username integration; the unchanged mail admission module remains the measured ticket-specific coverage evidence.
- Next action: coordinator independently reviews and integrates this ticket, then extends the shared delivery/expiry path from the dedicated verification and reset tickets.
