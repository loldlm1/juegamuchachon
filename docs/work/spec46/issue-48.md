# Ticket #48 · whole funding and entry inputs

Source: [ticket #48](https://github.com/loldlm1/juegamuchachon/issues/48), [T02](../../tickets/snake-primitive/02-whole-funding-and-entry-inputs.md), [ADR 0010](../../adr/0010-whole-top-ups-and-fractional-balances.md). Selected under [spec #46](../spec-46.md). Original review baseline: `fca48744c6aab723843178d94300b40856eb6285`; worker started at `d27339e` on `worker/spec46-issue48`.

## Behavior and boundaries

New Recargas and owner-configured Entradas require a positive whole chapita value; exact zero decimals remain valid. Shared exact-money parsing, fractional balances and withdrawals retain hundredths. Both forms explain their policies and retain correctable rejected input and request identity.

The payment transaction checks the saved account, kind and exact amount before applying the new-operation restriction. An existing fractional request can finish/retry once; a fresh identity, changed amount, another account or forged historical fields cannot inherit that exception. Saved fractional offers remain unchanged when the owner configures a new whole Entrada. No migration, balance rounding, real cash, provider integration, credential change or deployment was introduced.

Existing current-policy browser/probe/benchmark funding now uses whole inputs. Historical pending-credit fixtures retain fractional value and exercise the normal payment/settlement/recovery boundaries. Current acceptance setup uses a 12-chapita pending credit and a 1-chapita between-backup credit; conservation expectations are 31,300/32,500 hundredths. Restore keeps exact, unambiguous replay of the saved 12.34 credit as well as the current 12 credit. The predecessor `spec27-local.mjs` setup/replay and the recorded `continue-after-mfa.mjs` checkpoint keep their historical amounts and totals; the latter's restore defaults remain unchanged.

## ECC TDD evidence

ECC `tdd-workflow` replaced delegated Matt TDD; no additional checkpoint commits were selected. Actual runners: `bin/mix-local test` (PostgreSQL/ExUnit), npm 11.13.0/Playwright and Node's native test runner. Worker isolation: `MIX_TEST_PARTITION=spec46_48`, `ERL_FLAGS='+S 4:4'`; owned browser database/port `juegamuchachon_e2e_spec46_48`/4148, fake mail, no external BASE_URL.

| Guarantee | Actual RED | GREEN evidence |
| --- | --- | --- |
| New fractional funding/Entrada rejected; exact withdrawals, preserved input and offers | WalletValidation + AdminRoomSettings: 18/20 passed, two intended failures. Fractional funding was credited; Entrada save returned302 instead of422. | Same targets plus PaymentReconciliation + PaymentConcurrency: 34 passed. |
| Historical fractional retries/reconciliation keep one owned exact effect, including independent PostgreSQL races | Existing saved-identity behavior retained; new policy rejection reproduced above. | Public HTTP retries, changed amount/account/fresh-ID rejection, competing reconciliation, balanced ledger assertions. Included in the34 focused tests. |
| Current acceptance setup can complete whole pending credit | VerificationSnapshot: 0/1, intended `pending_payment` after new 1200 operation met old 1234 mock. | VerificationSnapshot: 1 passed after mock setup switched to 1200. |
| Current restore replay supports whole credit and original fractional identity | Node restore: 6/7, intended `restore_payment_identity` for saved 1200. | All43 Node benchmark/acceptance tests passed, including exact old 1234 replay and ambiguous/incorrect-credit rejection. |
| Current benchmark setup and financial readback use whole funding | Operator: 3/4, intended exact-wallet/readback mismatch with the old 234 mock. | Operator: 4 passed after shared 200 setup/readback and driver 2 input. |

Refactor/compatibility: reused the original parser, locks, identity checks, ledger and form-state handling; extracted only the shared whole-value predicate/parser and shared current benchmark amount. Existing cent-boundary/recovery/settlement tests use explicit persisted historical setup where their original fractional conditions matter. Oversized/malformed input, authentication, CSRF, rate budgets, reservations and account ownership retain their existing checks.

## Final verification and integration

The first focused browser run passed 5/6: owner/fractional offer, wallet and 320/1280 layouts passed;375 layout captured a fresh UUID before LiveView connected. The test now waits for connection before capturing each identity. The follow-up passed 7/7 (375px, admin inspection, pending reconciliation and four practice tests), so all 12 affected distinct browser tests have passing evidence. Privacy redaction and disabled sensitive diagnostics remain intact.

Actual validation commands (with the worker environment above):

- `bin/mix-local test test/juegamuchachon_web/wallet_validation_test.exs test/juegamuchachon_web/admin_room_settings_test.exs`: intended RED 18/20.
- Same targets plus `test/juegamuchachon_web/payment_reconciliation_test.exs test/juegamuchachon_web/payment_concurrency_test.exs`: GREEN 34.
- `bin/mix-local test test/juegamuchachon/benchmarks/verification_snapshot_test.exs`: RED 0/1, GREEN 1/1.
- `bin/mix-local test test/juegamuchachon/benchmarks/operator_test.exs`: RED 3/4, GREEN 4/4.
- `node --test test/benchmark/acceptance_restore.test.mjs`: intended RED 6/7; `node --test test/benchmark/*.test.mjs`: GREEN 43/43.
- `npm run test:e2e -- test/e2e/wallet.spec.ts test/e2e/admin_room_settings.spec.ts test/e2e/shared_interface.spec.ts`: initial 5/6; the follow-up selected `test/e2e/shared_interface.spec.ts test/e2e/payment_reconciliation.spec.ts test/e2e/practice.spec.ts test/e2e/admin_inspection.spec.ts --grep '375px|pending recharge|practice|MFA administrator'`: GREEN 7/7.
- Test compilation with `--warnings-as-errors`, `format --check-formatted`, `git diff --check`, and `node --check` for the changed acceptance/benchmark/restart scripts passed.
- `npm audit --audit-level=low`: zero vulnerabilities. `bin/mix-local hex.audit`: no retired/security advisory packages.

The first full coverage run finished 580/581 with 88.90% measured coverage; the sole failure was one remaining admin-summary setup requesting new 120.55 funding. Its original amounts/assertions now use an explicit historical identity, and the focused `admin_inspection_test.exs` rerun passed 12/12. Dev and test compilation with `--warnings-as-errors` passed. After source integration `ca2822d` (including #47 at `6c55f76`), `bin/mix-local test --cover` passed **583/583** in 222.4 seconds with **88.99%** coverage, exit 0. The 80% project threshold is unchanged. Money measured 100%, Payments 98.92%, WalletForm 88.89%. The latter two uncovered lines are unchanged defensive fallbacks: ineligible context arguments (`Payments.request/3`) and generating a replacement UUID for invalid rejected form identity (`WalletForm.operation_id/1`). This is line coverage, not a separate browser/branch coverage metric.

The final combined tree also passed dev/test `compile --warnings-as-errors`, `format --check-formatted`, all43 Node tests and whitespace checks. The source merge had no conflicts. Merged the newer record-only integration `f00908d` as `6520091` before handoff; source code is unchanged from the passing combined run. Coordinator inspection of the seven core production files found no issue; final parent-spec review remains the coordinator's combined-stage responsibility. The implemented scope is locally verified and ready for coordinator integration; GitHub issues/PR state and final target acceptance remain coordinator-owned. No standalone TypeScript checker is configured; Playwright compiled the changed browser sources, and the isolated browser harness built assets.

No staging acceptance or deployment was performed. Target-level snake acceptance remains with later selected tickets; local harness unit/context checks do not prove an artifact restore or target rehearsal. Existing wallet restart probe was adapted and syntax-checked; a process-restart run is not claimed.
