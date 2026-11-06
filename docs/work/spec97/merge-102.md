# Ticket 102 independent merge review

Disposition: **accepted for the local ticket #102 contract**. [Approved ticket](../../tickets/backend-alignment/published-bodies/05-paginated-wallet-activity.md), [worker contract/TDD/evidence](issue-102.md), [shared execution record](../spec-97.md). Remaining specification work, combined verification and later staging/physical acceptance remain pending.

| Revision | Evidence |
| --- | --- |
| Immutable original review baseline | Original `main`, `e3fbde0dcb579cf3cadfff2155c006240542526c`; unchanged. |
| Integration before review | Clean `spec/97-backend-alignment` at `221058065bb513f87757f54d6177ae98d5eb6a63`. |
| Original reviewed worker | `worker/spec97-issue102`, `91a890bcceaf7e4447b8a69a546b176f76670ccc`; implementation `1d83ca2`, accepted-integration refresh `826b345`. |
| Scoped review fix | `2ef03e069082078cc34de601af55e6caf282c88a`, with actual ECC RED/GREEN and coordinator source review before integration. |
| Local merge | `5062806859ced6a93fe21b0f23bbccefaec8a527`, `--no-ff`, no conflicts; implementation/tests/migration/artifacts identical to final worker. |

## Review and bounded correction

Project/hybrid instructions, approved stories61–80, the complete delta/receipt and relevant ECC security/TDD/verification and identity guidance were reviewed. ECC TDD was the sole implementation cycle; no checkpoint commits were opted in. The coordinator independently approved the narrow fix diff before integration.

Review reproduced current completed/failed requests disappearing when25 older pending rows exhausted the watch list, including after navigation to another full pending page. `pending_has_more` also falsely claimed missing requests when every pending request was displayed.

The reader identifies the newest-pending source through server-only `recent_pending_ids`. Socket-private `wallet_recent_watch` retains25 recent identities separately from25 pending-at-page-read identities; one request may belong to both. Page-only terminal rows cannot consume recent slots. History reads receive only recent watches, then add the new page; current-only reads receive the union, bounded at50. Recent timestamp/UUID ordering preserves terminal observations until newer observations displace them. At most25 newest pending plus50 watched requests are projected. `pending_has_more` compares the independent pending count with actual unique projected pending rows. Spanish copy discloses these bounds.

The [worker review-correction section](issue-102.md#independent-review-correction-bounded-status-observations) preserves all actual RED/GREEN commands/seeds, the preceding9/9 revision and two mistaken selectors. Final-source activity verification passed **9/9**, seed `43001`,23.8s after formatting. No timeout/assertion was weakened.

## Privacy, consistency and finance

Fresh persisted eligibility/session checks, signed owner/session-fingerprint continuations,4096-byte/24-hour bounds and owner-constrained queries protect every read. Raw tokens/cursor/watch selection are server-private. Synchronous owner-checked application ignores obsolete payloads; revocation clears and redirects. Failures retain confirmed same-owner facts/timestamps with stale/unknown labels and the failed continuation. Reads issue no financial command.

Immutable `history_sequence` pins membership separately from timestamp/UUID order. Audited writers Payments, Rooms, Settlements **and Recovery** lock the owner's Wallet `FOR UPDATE` before insertion; the reader's short `FOR SHARE` fence waits for prior writers and blocks later allocation. Distinct-connection barriers prove both directions. Missing wallets are observed empty without creation. Same-time/lower-UUID arrivals remain outside the cohort with a notice. Counts describe cohort operations, never sequence gaps or funds.

Financial/auth/router sources and lockfiles remain unchanged. Exact amounts, whole recargas, fractional retiros, capacity/holds, original-identity retry and once-only processing retain existing boundaries. Regressions verify terminal observations, exact holds, stable older rows/timestamp and unchanged complete financial facts under repeated reads/navigation.

The byte-identical migration reuses **attributed worker evidence**: guarded populated010000 down/up,4 operations/8 entries, unchanged financial hashes and positive distinct regenerated sequences. The merger's isolated migrated schema executed actual reads/writers. No concern warranted another rollback; continuations are not promised across rollback/rebuild.

## Independent postmerge verification

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_merge102 bin/mix-local test --cover --export-coverage merge102 test/juegamuchachon_web/wallet_activity_test.exs test/juegamuchachon_web/wallet_activity_concurrency_test.exs test/juegamuchachon_web/wallet_journey_test.exs test/juegamuchachon_web/wallet_integrity_test.exs test/juegamuchachon_web/wallet_validation_test.exs test/juegamuchachon_web/payment_reconciliation_test.exs test/juegamuchachon_web/payment_concurrency_test.exs
```

**45/45 PASS**, seed `584507`,34.9s, exit0, on final merged source. Existing local PostgreSQL at127.0.0.1:55476 and its volume were preserved. The integrity test's deliberate PostgreSQL23514 rejection of an unbalanced original ledger operation is expected and did not fail the suite. This covers >100 real movements, equal-time/lower-UUID arrivals, both lock barriers, private/revoked/expired/wrong-session cursors, current/older failure retention,27/75-pending bounds and observations, terminal transitions, actual money/capacity/concurrency and original-identity retries.

| Check | Actual result |
| --- | --- |
| `ERL_FLAGS='+S 4:4' MIX_ENV=test MIX_TEST_PARTITION=spec97_merge102 bin/mix-local compile --warnings-as-errors` | PASS, exit0. |
| Same test environment, `bin/mix-local format --check-formatted` | PASS globally, exit0. |
| `ERL_FLAGS='+S 4:4' E2E_DATABASE=juegamuchachon_e2e_spec97_merge102 E2E_PORT=4602 E2E_INTERNAL_FIXTURE=1 bin/e2e-mix compile --warnings-as-errors` | PASS, exit0; guarded owned development build. |
| Same owned environment, `bin/e2e-mix assets.build` | PASS, exit0; Tailwind/application/practice assets built. No server/browser started. |
| `node --experimental-strip-types --check test/e2e/wallet_activity.spec.ts` | PASS, exit0. No separate frontend type/lint script exists. |
| `git diff 2210580 HEAD --check`, final-worker source/artifact identity, unchanged financial/auth/router/lockfile boundary and scoped security review | PASS; no secret finding. |

Coverage export `cover/merge102.coverdata` was analyzed with OTP `:cover.analyse(module, :coverage, :line)` using the installed Mix policy: omit generated line0, deduplicate lines and mark a line covered when any entry is covered. The actual command was `ERL_FLAGS='+S 4:4' MIX_ENV=test MIX_TEST_PARTITION=spec97_merge102 bin/mix-local run --no-start /tmp/jm-spec97-merge102-coverage.exs`. Its first attempt failed before analysis because standalone Mix pruned `:cover` from the code path; adding the installed Mix loader `Mix.ensure_application!(:tools)` before `:cover.start()` made analysis pass, exit0. No tests were replayed and no dependency/policy changed.

| Final merged module | Covered source lines | Measured gaps |
| --- | --- | --- |
| Activity | **77/78,98.72%** | Line207: malformed key inside an otherwise valid signed server payload. |
| WalletLive | **134/155,86.45%** | No-next-page/no-history alternatives; inherited settlement/refund/room/fallback presentation branches. Current-only revocation is covered in this final run. |
| Wallets | **12/13,92.31%** | Inherited non-scope `overview/1` fallback, line38. |

These exceed80% but are focused BEAM source-line metrics, not branch/function/client or overall integration coverage. No authored product JS/TS changed. The current combined full-suite/overall gate remains with #109/final integration; the historical808/808/90.80% roster run is not relabeled as current.

## Browser attribution and remaining gates

Attributed worker Chrome **3/3**,2.1minutes command, covers390px older navigation, another-tab notice, independent funds/outcome and refresh alongside existing wallet/reconciliation journeys. All four synthetic captures were inspected: [baseline](evidence/102/baseline-wallet-mobile.png), [shell](evidence/102/wallet-current-shell-mobile.png), [older page](evidence/102/wallet-older-mobile.png), [current outcome](evidence/102/wallet-current-mobile.png). The worker receipt retains startup failure and overlapping visual-only baseline limitations.

That browser run and captures precede the bounded-observation correction. Final server behavior/cap copy is covered by the actual merged LiveView/PostgreSQL tests; no final-source Chrome replay/capture is claimed. No client code, event contract, control/style class or browser harness changed in the correction, so no additional Chrome run was warranted. These are minimal existing-shell observations, not full design/artwork integration, physical-device, production-scale or performance acceptance. Long-running/large-history throughput remains unmeasured.

All heavy checks finished; no owned server/browser remains active. This reviewer made no push, GitHub write, issue closure, main merge, deployment, SMTP, provider or credential action. The coordinator owns PR#110 publication and the remaining combined Standards/Spec/coverage gates. Original-checkout mutation ownership returns to the coordinator after this receipt/shared-record commit.
