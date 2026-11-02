# Independent integration review: spec 27 / ticket 28

- Reviewer: independent Codex merger `/root/merge_issue28`; 2026-11-02.
- Reviewed worker `95541ff3caac265cfba0be9e5387e5b79fc4a4b8` against integration `afa0733` (worker already included application tip `d68fd80`). Original specification baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`.
- Read project instructions, installed hybrid execute contract, current execution record, ticket 01, worker TDD/coverage evidence and environment notes. Applied installed ECC security-review and verification-loop guidance. No implementation fixes were needed; no new RED/GREEN claim is made by this integration review.
- Merge: `70ebc5d35ae2f250212d6c062cee8e632d91dfbc`, authorized `--no-ff` merge of `worker/spec27-issue28` into `spec/27-manual-qa-improvements`, cleanly preserving the newer root `docs/work/spec-27.md` byte-for-byte.

## Review outcome

No blocking finding. The PostgreSQL advisory transaction lock covers recipient admission, shared staging admission and maximum recipient-state capacity. Reservation completes before existing public callers create a token or begin transport. Recipient identity is trimmed/lowercased and hashed; five bounded timestamps and the 10,000-recipient ceiling prevent unbounded mail-budget storage. The staging bucket holds at most 100 attempts; exact minute/hour expiry and UTC midnight reset are documented and tested. Local/Test mail consumes recipient limits but does not spend the real staging allowance. Both existing account purposes use the same delivery path.

Rejected and uncertain SMTP attempts consume capacity without automatic retry. Only the newly inserted failed token is removed; expired-token cleanup uses existing validator boundaries and preserves valid prior links, sessions and unrelated contexts. Future verification/reset token contexts must be added to their purpose-specific expiry handling as recorded by the worker. Gmail authentication/TLS, zero transport retries, exact staging allowlist, fake-address rejection, bounded transport and sanitized logging are unchanged. Public login retains identical generic guidance and padded SMTP response timing for success, failure, suppression and unknown accounts. No secrets or external calls were introduced.

The real PostgreSQL public concurrency test synchronizes four different backend connections and checks one token plus one actual fake email. The public restart test stops/restarts the application, checks a different Repo process and verifies persisted duplicate suppression. These are substantive behavior tests. The fixture adjustment avoids spending a mail action's budget during unrelated account setup; actual account journeys still issue real controlled mail. Browser recovery assertions were replaced with immediate suppression and unchanged-mailbox assertions required by the new behavior; fresh recovery/session invalidation remains exercised by the public HTTP/LiveView journey. Three stale session-controller assertions now require the public username and explicitly exclude the private email; no assertion was weakened to accept either.

## Actual integration checks

All Mix commands used `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec27_base MIX_ENV=test` in `/home/loldlm/elixir_projects/juegamuchachon`.

- `bin/mix-local compile --warnings-as-errors`: PASS.
- Focused command below: **161 passed**, 17.9 seconds (6.1 seconds async, 11.7 seconds sync), ExUnit seed 408875, exit 0. Includes the new migration against the root test partition and all persistence/concurrency cases. Log: `/tmp/jm-spec27-merge28-focused.log`.
- `bin/mix-local format --check-formatted`: PASS.
- `git diff --check`: PASS; working tree clean after merge and checks.
- `git diff --quiet afa0733 HEAD -- docs/work/spec-27.md`: PASS; newer root execution record preserved.

```sh
bin/mix-local test test/juegamuchachon/mail test/juegamuchachon/accounts_test.exs test/juegamuchachon_web/bounded_account_mail_test.exs test/juegamuchachon_web/account_mail_persistence_test.exs test/juegamuchachon_web/mail_delivery_failure_test.exs test/juegamuchachon_web/account_journey_test.exs test/juegamuchachon_web/account_limits_test.exs test/juegamuchachon_web/live/user_live test/juegamuchachon_web/controllers/user_session_controller_test.exs test/juegamuchachon/owner_bootstrap_test.exs test/juegamuchachon_web/owner_onboarding_test.exs test/juegamuchachon_web/username_journey_test.exs test/juegamuchachon_web/username_concurrency_test.exs
```

Integration review did not rerun browser tests or measure whole-application coverage. Worker evidence retains combined account/username Chromium 4/4 and the earlier focused 153-test coverage measurements (AccountDelivery 100%, Budget 100%); those are explicitly worker measurements, not fresh merged coverage. Full 80% application gate and final-artifact target receipt remain #44 work. The separate user-confirmed preflight Inbox receipt is preserved and does not replace that requirement. No GitHub write, app mail activation, deployment, owner change or final target-branch merge occurred.

Documentation follow-up reported by the coordinator: `deployment/staging/README.md` still describes an initial 300 account messages/day. The approved and implemented staging allowance is 100/day; production volume remains deferred. This older prose does not block this integration. Coordinator assigns alignment to #29 together with verification-purpose expiry handling; reset-purpose cleanup must likewise use its own lifetime when added.

Next action: coordinator records this merge/check evidence and unlocks #29 while continuing the existing specification work.
