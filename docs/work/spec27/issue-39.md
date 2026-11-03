# Ticket #39 — read-only movement and result traceability

Scope: [GitHub #39](https://github.com/loldlm1/juegamuchachon/issues/39), [approved ticket](../../tickets/manual-qa-improvements/12-admin-movement-traceability.md), [specification](../../specs/manual-qa-improvements.md). Worker started from `e307c4e`, after integrated and independently verified #38. Immutable specification review baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`.

## Behavior and boundaries

- Private account detail now includes 20-row movement pages, newest first with a stable timestamp/UUID cursor, and allowlisted operation-type/status filters. Each row shows its recorded status/time, reference amount, and separate actual available/reserved ledger changes. It does not add reservation, commitment and settlement amounts together as unrelated spending, or count incoming payout headroom as funds.
- Recharge, withdrawal request/completion/release, room reservation/commitment/release/cancellation, settlement and refund stages have readable labels and account-scoped source links. Operation detail shows creation/update times and related stages; Partida detail shows the participant's saved entry, prize, net, refund and fee facts, preserved receipt version and payout rule. No other participant's financial operation identity is returned in the rendered result.
- Settlement operation `amount_minor` is explicitly an entry reference. Movement commission comes from that operation's actual house-fee ledger entry; result commission uses version 2 `house_fee_minor` or preserved version 1 `fee_share_minor`. The receipt's global `fee_minor` is labeled total Partida commission. Neither entry minus prize nor player loss is used as the individual commission. Refunds remain entry returns with zero prize/net/fee.
- Logical match start, saved outcome, settlement and refund timestamps retain their own meanings. No finish time is inferred from settlement or outcome-save time.
- New financial reads use `Admin.with_verified_session` inside a transaction, with the same authorization-row locks as existing inspection. Every LiveView retains fresh mount/event/parameter MFA, role and session checks. Every source operation and participation is associated with the selected account; related source identities are checked against that account before generating links.
- Reads never initialize a wallet, invoke settlement/recovery/payment processing, replay funds, edit balances or select winners. Missing wallets/sources and pending results remain read-only. There is no export or administrative action-history subsystem.
- UUIDs, signed-64-bit account identifiers, enum filters and cursors are bounded before query use. Query values are parameterized; account search retains #38's literal escaping and NUL/invalid-UTF-8 protection. Existing operation/ledger indexes and dependencies are reused; no schema or dependency change belongs to this ticket.

## TDD and local validation

ECC `tdd-workflow` was the sole implementation cycle, explicitly replacing delegated Matt TDD. ECC security review, browser testing and verification guidance were applied. No additional checkpoint commits were selected. Commands use `ERL_FLAGS='+S 4:4'`, `MIX_TEST_PARTITION=spec27_39` and the isolated worker checkout.

| Check | Actual evidence |
| --- | --- |
| Initial intended RED | `bin/mix-local test test/juegamuchachon_web/admin_movements_test.exs`: 11 executed, 10 intended missing history/source-route failures. The pagination fixture separately exceeded the existing 20-recharge limit. After using 20 real recharges plus real withdrawal stages, `...admin_movements_test.exs:234` failed as intended: expected 20 visible rows, actual 0. No production limit changed. |
| First implementation run | 9/11 passed. Two test setup issues remained: URL-encoded malformed UTF-8 was rejected by Plug before the handler, and the denial fixture attempted a second owner promotion. The corrected cases assert real HTTP parser rejection and reuse the same owner with a fresh MFA-pending session. Neither production guard changed. |
| Complete focused GREEN | `bin/mix-local test test/juegamuchachon_web/admin_movements_test.exs test/juegamuchachon_web/admin_inspection_test.exs`: **23/23 passed**, 0 failures. |
| Green refactor/regression | Movement-row commission reads the actual operation ledger allocation; result view retains versioned saved receipt facts. The eight-file command below passed **67/67**, 0 failures, and exported `cover/issue39.coverdata`. |
| Compile/format | Test-environment `compile --warnings-as-errors`, whole-project `format --check-formatted`, and `git diff --check` passed. |

Regression command:

```sh
bin/mix-local test \
  test/juegamuchachon_web/admin_movements_test.exs \
  test/juegamuchachon_web/admin_inspection_test.exs \
  test/juegamuchachon_web/admin_mfa_test.exs \
  test/juegamuchachon_web/admin_lifetime_test.exs \
  test/juegamuchachon_web/admin_recovery_test.exs \
  test/juegamuchachon_web/settlement_test.exs \
  test/juegamuchachon_web/recovery_test.exs \
  test/juegamuchachon_web/versioned_payout_test.exs \
  --cover --export-coverage issue39
```

The new public HTTP/LiveView tests verify actual pending/completed/failed payments and release effects, original-source links, reservation/commitment stages, winner/loser version 2 prizes and allocated fees, preserved version 1 equal receipts, full interrupted-match refunds, 23 records across bounded pages, filters/cursors, account isolation and missing sources. Invalid UTF-8 is rejected at the real HTTP parser; encoded NUL, oversized/invalid cursor and enum values fail safely. Connected role/session/MFA revocation denies filters, source refresh and result navigation. User, wallet, operation, ledger, match and participation snapshots remain unchanged during inspection, including attempted settlement events and pending/missing paths.

Exported Erlang coverage includes generated line 0; the source-line column separately excludes it, using the same method as #38:

| Module | Source lines | Raw module coverage |
| --- | --- | --- |
| `Admin.Movements` | 85/86, 98.84% | 85/95, 89.47% |
| `AdminMovementComponents` | 65/68, 95.59% | 67/84, 79.76% |
| `AdminLive.UserDetail` | 42/46, 91.30% | 42/59, 71.19% |
| `AdminLive.MovementSource` | 69/70, 98.57% | 69/83, 83.13% |

Uncovered source paths are defensive non-map input, unsupported/interrupted label fallbacks and unknown receipt versions, the existing missing account timestamp fallback, and post-hook authorization-race redirects. No threshold was changed. This is scoped coverage, not a whole-application measurement; assembled coverage and final target acceptance remain #44/coordinator work.

## Integration and browser evidence

- Feature/evidence commit `ef84d7d` was reconciled with accepted #43 in worker merge `5122c4d`, then with its integration evidence in `c2777c2` (includes integration `f7cecb1`). The router merged cleanly, and #43's runtime/finish fields and truthful existing timestamp labels remain intact.
- Postmerge `bin/mix-local test test/juegamuchachon_web/admin_movements_test.exs test/juegamuchachon_web/admin_inspection_test.exs test/juegamuchachon_web/versioned_payout_test.exs` passed **28/28**. Pinned Node 24.16.0 `bin/mix-local assets.build` passed. Final development and test `compile --warnings-as-errors`, full formatter check and `git diff --check` passed. The scoped coverage table above measures the unchanged #39 production modules before the #43 merge; this postmerge run verifies their combined behavior.
- `env -u BASE_URL E2E_DATABASE=juegamuchachon_e2e_spec27_39 E2E_PORT=4039 npm run test:e2e -- test/e2e/admin_inspection.spec.ts` passed **1/1** (28.6-second case, 1.0 minute total), with pinned Node and the scheduler cap above. The actual browser performs password signup/login, dedicated local proof, owner MFA enrollment, private account search and absent-wallet inspection, ordinary player recharge/withdrawal forms, movement filtering, original-request/completion source navigation, refresh and ordinary-player denial of both detail and source pages. Synthetic financial records remain in the isolated browser database rather than deleting durable identities.
- The first browser attempt reached the payment/history assertions but timed out on `getByLabel` with exact text: the existing wrapped-select label also contains its option text. The accessibility snapshot confirmed the correct combobox name. Changing only the test to `getByRole('combobox', {name: 'Tipo de movimiento', exact: true})` fixed the locator; no production label, assertion or timeout was weakened.
- Screenshots, traces and video are off. Inspection of the installed Playwright 1.64.1 source also found automatic page/error ARIA snapshots despite those settings. This sensitive case sets the existing `PLAYWRIGHT_NO_COPY_PROMPT` guard (`node_modules/playwright/lib/index.js`, `_takePageSnapshot`) and clears `TestInfoError.errorContext` alongside existing message/stack/value redaction. Failures remain failures with redacted diagnostic text; MFA page snapshots are not retained. The final run left no screenshot, trace, video or error-context artifact.
- Ticket-local validation is complete. Assembled whole-application coverage, final all-ticket QA and target acceptance remain #44/coordinator work. No deployment, real mail or final target-branch merge was performed.

## Scoped security review

Fresh authority is checked before every financial query, independently of client-selected target/source IDs. Queries use bounded server-controlled limits and associated source identities; no participant impersonation or write endpoint was added. The HTTP routes preserve private/no-store and no-referrer headers. HEEx escapes displayed data, and browser failures redact credential paths and MFA material. Automated mail and financial facts remain synthetic. No raw defaults, real SMTP, owner credential reset, deployment, production action or final merge was performed.
