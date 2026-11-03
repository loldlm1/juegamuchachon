# Ticket #30 independent integration review

- Reviewed worker `97302dcca3543759c6aef1331eac62dfa8467396` against integration `e1567eb` and ticket 03/ADR 0008, using ECC security-review and verification-loop guidance.
- Merged with `--no-ff` into `spec/27-manual-qa-improvements`: **`65d0e4bca876fc8b3aa2007379a4a53930cf3841`**. No conflicts or implementation fixes. Integration worktree is clean after checks.
- No blocking correctness, regression, scope or security findings. Registration and pending-owner completion expose one initially unchecked checkbox; first acceptance saves the displayed validated version and controlled server clock. User input cannot inject accepted/adult/confirmed timestamps, and repeat completion preserves saved consent.
- Reviewed all application references: shared account/admin/wallet predicates, direct game-session SQL, room reconciliation, staging handoff and benchmark verification consistently accept historical nonempty version/time without requiring an adult timestamp or matching the current version. Existing confirmation, role, session ownership/freshness, MFA and fixed admin lifetime checks remain in force.
- Migration replaces only the constraint, with the exact all-null/unconfirmed-admin exception preserved and no data changes. Existing/new database tests cover invalid partial states and pending-owner financial/confirmation denial. Owner regression journeys preserve password, role, MFA/recovery credential, session row, nonzero balance, operations and ledger.
- The #28 recovery fixture correction advances its controlled clock 60 seconds before a second deliberate message. It retains all negative MFA assertions and does not alter application mail limits.

## Actual merged checks

All Mix checks used `ERL_FLAGS='+S 4:4'` and `MIX_TEST_PARTITION=spec27_merge30` in the main checkout.

- `MIX_ENV=test bin/mix-local compile --warnings-as-errors`: PASS.
- `MIX_ENV=test bin/mix-local format --check-formatted`: PASS.
- `git diff --check e1567eb..HEAD`: PASS; post-check `git status --short` empty.
- Focused ExUnit regression: **178 passed, 0 failed**, 36.1 seconds, seed 542451. Expected failure-path mail warnings only.

Exact focused test targets:

```text
bin/mix-local test
  test/juegamuchachon_web/terms_journey_test.exs
  test/juegamuchachon_web/account_journey_test.exs
  test/juegamuchachon_web/owner_onboarding_test.exs
  test/juegamuchachon_web/admin_recovery_test.exs
  test/juegamuchachon_web/admin_mfa_test.exs
  test/juegamuchachon_web/admin_lifetime_test.exs
  test/juegamuchachon_web/game_transport_test.exs
  test/juegamuchachon_web/wallet_journey_test.exs
  test/juegamuchachon_web/rooms_journey_test.exs
  test/juegamuchachon_web/bounded_account_mail_test.exs
  test/juegamuchachon_web/account_mail_persistence_test.exs
  test/juegamuchachon_web/mail_delivery_failure_test.exs
  test/juegamuchachon/accounts_test.exs
  test/juegamuchachon/owner_bootstrap_test.exs
  test/juegamuchachon/owner_bootstrap_concurrency_test.exs
  test/juegamuchachon/staging/qa_test.exs
  test/juegamuchachon/mail
  test/juegamuchachon/benchmarks/operator_test.exs
  test/juegamuchachon/benchmarks/verification_test.exs
  test/juegamuchachon/benchmarks/verification_snapshot_test.exs
```

Worker evidence at `docs/work/spec27/issue-30.md` separately records 485 full-suite passes, 85.53% coverage and 14 browser passes. Those were reviewed, not rerun by this merger; no coverage threshold changed. No frontend type/lint script is configured and dependencies are unchanged.

## Limits and next action

Down migration intentionally rejects new adult-null accounts; old images still impose adult/current-version eligibility and are not behaviorally compatible with these new rows. #44 must evaluate cross-image compatibility, release/rollback acceptance and final-artifact mail receipt. This review is local integration evidence only. No GitHub write, deployment, real mail, `.envrc` access or final main merge occurred. Coordinator next updates the shared record and resumes dependent ticket execution.
