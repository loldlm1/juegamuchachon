# Independent integration evidence — #48

Scope: [ticket #48](https://github.com/loldlm1/juegamuchachon/issues/48),
[approved specification](../../specs/snake-primitive.md),
[ADR 0010](../../adr/0010-whole-top-ups-and-fractional-balances.md), and
[worker evidence](issue-48.md). Reviewed under the authorized 2026-11-03 hybrid
execution; shared execution/GitHub updates remain coordinator-owned.

## Review and integration

- Both checkouts were clean. Integration branch `spec/46-snake-primitive` started
  at `f00908d98eefd1cb0c5576f11ebc493b65f42f5e`; worker branch
  `worker/spec46-issue48` supplied `2b91edc4443f0d5a69484a751453c7e710dc12cc`,
  containing that integration tip. Implementation `84a61d3` had incorporated #47
  through source merge `ca2822d` and later records through `6520091`.
- Independently read the canonical ticket, parent specification, glossary, game
  standard, ADR, worker evidence and complete scoped diff. Applied focused
  `ecc:security-review` and `ecc:verification-loop` guidance. No material code
  finding or implementation adjustment was required.
- The payment transaction retains exact parsing and its saved account/kind/amount
  match before the whole-value restriction on a new recharge. Owned saved
  fractional operations can retry/reconcile once; changed amounts, another
  account, a new identity and forged historical fields cannot inherit that path.
  Wallet locks, eligibility, CSRF, rate limits, balance/reservation checks and
  exact ledger effects remain in place. No migration or historical value rewrite
  was added.
- Owner input uses the shared whole-value policy; saved fractional offers and
  balances, fees, awards, refunds and withdrawals retain hundredths. Current
  benchmark/setup funding uses 200/1200 minor units consistently. Restore replay
  selects one owned original operation and preserves its exact 1200 or historical
  1234 amount; predecessor setup/continuation values remain intact. Browser
  identity capture now waits for LiveView connection without relaxing private
  diagnostic redaction.
- One documentation discrepancy was found and corrected with coordinator
  authorization: the acceptance README now documents the current credit of one
  chapita, 32500 total and 12.00 pending credit, while explicitly retaining the
  saved predecessor continuation's one-cent credit, 32469 total and 12.34 identity.
  Direct comparison with workflow/continuation/restore code and whitespace checks
  validated this prose correction; no artificial prose test was added.
- `git merge --no-ff worker/spec46-issue48 -m 'merge: require whole funding and future entradas (#48)'`
  merged without conflicts as `5a1768c5a551b08ac96305d558e072b66c38e6a7`.
  The immutable whole-spec baseline remains
  `fca48744c6aab723843178d94300b40856eb6285`.

## Independent integration validation

In the integration checkout, ran:

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge48 bin/mix-local test \
  test/juegamuchachon/money_test.exs \
  test/juegamuchachon_web/wallet_validation_test.exs \
  test/juegamuchachon_web/wallet_journey_test.exs \
  test/juegamuchachon_web/wallet_integrity_test.exs \
  test/juegamuchachon_web/payment_reconciliation_test.exs \
  test/juegamuchachon_web/payment_concurrency_test.exs \
  test/juegamuchachon_web/admin_room_settings_test.exs \
  test/juegamuchachon_web/admin_room_settings_concurrency_test.exs \
  test/juegamuchachon_web/admin_inspection_test.exs \
  test/juegamuchachon_web/game_integration_journey_test.exs \
  test/juegamuchachon_web/rooms_concurrency_test.exs \
  test/juegamuchachon_web/rooms_readiness_concurrency_test.exs \
  test/juegamuchachon_web/settlement_concurrency_test.exs \
  test/juegamuchachon/recovery_test.exs \
  test/juegamuchachon/recovery_concurrency_test.exs \
  test/juegamuchachon/settlements_test.exs \
  test/juegamuchachon/benchmarks/operator_test.exs \
  test/juegamuchachon/benchmarks/verification_snapshot_test.exs \
  test/juegamuchachon_web/terms_journey_test.exs \
  test/juegamuchachon_web/username_journey_test.exs
export PATH=/home/loldlm/.asdf/installs/nodejs/24.16.0/bin:$PATH
node --test test/benchmark/*.test.mjs
node --check deployment/acceptance/restore.mjs
node --check deployment/acceptance/workflow.mjs
node --check deployment/benchmark/driver.mjs
node --check test/probes/wallet-restart.mjs
node --check deployment/acceptance/continue-after-mfa.mjs
ERL_FLAGS='+S 4:4' MIX_ENV=test MIX_TEST_PARTITION=spec46_merge48 bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge48 bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge48 bin/mix-local format --check-formatted
git diff HEAD^1 HEAD --check
git diff --check
```

ExUnit: **136 passed**, 88.1 seconds, seed `76009`; database
`juegamuchachon_testspec46_merge48`, log
`/tmp/jm-spec46-merge48-acceptance.log`. The suite exercises public wallet/admin
validation, identity ownership and unchanged security controls, preserved quotes,
exact withdrawals, #47's integration journey, and independent PostgreSQL payment,
admission, readiness, settings, settlement and recovery races. The deliberately
unbalanced-ledger rejection logs a PostgreSQL constraint error; the suite passed.
Node: **43/43 passed**, 12.5 seconds, Node **24.16.0**; log
`/tmp/jm-spec46-merge48-node.log`. Syntax checks under the same Node version passed
for changed restore/workflow/benchmark/restart scripts and the preserved historical
continuation. Both development/test compiler checks with warnings as errors,
formatting and whitespace checks passed. Compiler/format logs are
`/tmp/jm-spec46-merge48-compile-{test,dev}.log` and
`/tmp/jm-spec46-merge48-format.log`.

The worker's retained full coverage log was independently inspected:
`ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_48 bin/mix-local test --cover`
recorded **583 passed**, 222.4 seconds, seed `324402`, **88.99% total coverage**
against the unchanged 80% threshold (`/tmp/jm-spec46-48-coverage-final.log`). Its
combined source tree includes #47; subsequent worker changes were records only.
Money measured 100%, Payments 98.92%, WalletForm 88.89%. The unchanged defensive
context/form-identity fallbacks remain uncovered. No additional full coverage run
was needed for the clean integration and documentation-only correction.

Retained browser logs corroborate the worker's 12 distinct passing affected
journeys: five passes in the first run and seven follow-up passes, including the
previously failing 375px identity timing case. Browser tests were not rerun by the
merger. No separate TypeScript checker is configured; the worker browser harness
compiled the changed browser sources and built assets. Retained npm/Hex audit
logs report zero vulnerabilities and no retired/security-advisory packages;
dependencies/lockfiles are unchanged. Manual scoped security review found no new
secret, unvalidated financial authority or unsafe diagnostics.

## Disposition and limits

Ticket #48's required local acceptance is satisfied on the integration branch.
No unresolved ticket finding remains. No staging deployment/restore,
process-restart probe, SMTP/cash activation, final main merge or whole-spec
readiness is claimed. Real snake target acceptance and the final combined
Standards/Spec review remain with the parent execution. Next action: coordinator
reconciles the integration and continues the approved dependent work.
