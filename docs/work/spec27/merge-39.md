# Ticket #39 — independent integration review

Reviewed [ticket #39](https://github.com/loldlm1/juegamuchachon/issues/39), its approved specification/ticket, the #38 inspection boundary and [worker evidence](issue-39.md). The immutable specification baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. Worker tip `404822d47025a64c6dbe0b325a18d01e571e9bbd` already contained integration `f7cecb100c6737ce24eebec760f026c1468a2cb3`; it merged without conflicts as `370b4585a0965e6256ccb356c146f9d5c2b58730`.

## Independent review

No blocking correctness, scope or security findings. ECC security-review and verification-loop guidance were applied proportionally. No implementation change or additional TDD cycle was needed.

- The new financial read boundary uses a transaction and `Admin.with_verified_session`, holding the existing user/session/credential authorization rows while rechecking current role, fixed session lifetime and MFA proof. Both LiveViews retain HTTP admission and connected event/parameter hooks. Private/no-store and no-referrer headers remain in force, and shared notice events cannot bypass authorization.
- Account IDs, UUIDs, cursors and operation filters are validated before query use. Parameterized account-scoped queries return at most 20 history rows, ordered by timestamp and UUID, with bounded related-stage/result reads. Source-operation links are checked against the selected account. Result receipts omit other participants' operation identities. Malformed, NUL, invalid-UTF-8 and oversized inputs fail safely through the appropriate HTTP or connected boundary.
- Available/reserved effects come from the selected operation's actual ledger entries; incoming payout headroom is excluded. Reservation, commitment, payment completion/release and settlement remain distinct stages. Settlement nominal amount is labeled as entry reference, while saved receipts separately show prize, net, refund and commission. Ledger house-fee allocation, version 1 `fee_share_minor`, version 2 `house_fee_minor` and whole-match `fee_minor` retain their different meanings.
- Reads do not initialize wallets, settle/recover matches, replay payments, edit balances or select winners. Missing wallets, absent/foreign sources and pending results remain truthful and read-only. Existing #43 runtime/finish fields are preserved; displayed logical start, saved outcome, settlement and refund timestamps retain explicit labels without inventing finish times.
- The browser change retains actual assertions and failure status. Installed Playwright 1.64.1 source confirms that `PLAYWRIGHT_NO_COPY_PROMPT` prevents automatic page snapshots, while clearing `TestInfoError.errorContext` removes matcher snapshots from retained failure context. Credential-path/MFA diagnostic redaction and disabled screenshots/traces/video remain in place. This is a pinned-source workaround, to be rechecked if Playwright changes.

## Merged validation

Executed in the integration checkout with `ERL_FLAGS='+S 4:4'`, `MIX_TEST_PARTITION=spec27_merge39` and pinned Node 24.16.0 selected. Heavy validation was serialized.

```sh
bin/mix-local test test/juegamuchachon_web/admin_movements_test.exs test/juegamuchachon_web/admin_inspection_test.exs test/juegamuchachon_web/admin_mfa_test.exs test/juegamuchachon_web/admin_lifetime_test.exs test/juegamuchachon_web/admin_recovery_test.exs test/juegamuchachon_web/settlement_test.exs test/juegamuchachon_web/recovery_test.exs test/juegamuchachon_web/versioned_payout_test.exs test/juegamuchachon_web/live/notice_test.exs
MIX_ENV=dev bin/mix-local compile --warnings-as-errors
MIX_ENV=test bin/mix-local compile --warnings-as-errors
bin/mix-local format --check-formatted
git diff --check
```

Result: **70/70 PostgreSQL tests passed**, zero failures, 32.8 seconds, including 67 financial/administrator checks and three shared-notice regressions. Development/test compilation, full formatter and diff checks passed. The merged `lib`/`test` content matches the reviewed worker tip. No standalone TypeScript checker is configured, and no schema or dependency changes required new migration/advisory work.

The worker's `cover/issue39.coverdata` was independently imported and analyzed without rerunning coverage. Source-line figures exclude generated line 0; raw module figures include it:

| Module | Source lines | Raw module coverage |
| --- | --- | --- |
| `Admin.Movements` | 85/86, 98.84% | 85/95, 89.47% |
| `AdminMovementComponents` | 65/68, 95.59% | 67/84, 79.76% |
| `AdminLive.UserDetail` | 42/46, 91.30% | 42/59, 71.19% |
| `AdminLive.MovementSource` | 69/70, 98.57% | 69/83, 83.13% |

Gaps are defensive non-map input, unsupported/interrupted label fallbacks, unknown receipt versions, the existing missing account timestamp fallback and post-hook authorization-race redirects. These measurements cover the unchanged #39 production modules from the worker's 67-test run before merging #43; subsequent worker and independent merged tests verify the combined behavior. They are not whole-application coverage, and no threshold was changed.

The worker's final browser journey passed 1/1 after #43 reconciliation, exercising MFA, private search, absent-wallet inspection, real player recharge/withdrawal forms, history filtering, source navigation, refresh and player denial. Its prior failure was an accessible-combobox locator mismatch corrected only in the test. The final worker asset build and compiler/formatter checks passed. No finding or merge conflict warranted duplicating browser, asset or full-suite runs here.

Local acceptance for #39 is satisfied. Final combined Standards/Spec review, assembled coverage and target acceptance remain coordinator/#44 work. No deployment, real mail, production activation or final target-branch merge was performed.
