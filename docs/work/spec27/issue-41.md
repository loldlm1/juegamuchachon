# Ticket #41: versioned winner payouts

Scope: [GitHub #41](https://github.com/loldlm1/juegamuchachon/issues/41), [approved ticket](../../tickets/manual-qa-improvements/14-versioned-winner-payouts.md), [spec #27](../../specs/manual-qa-improvements.md). Worker `worker/spec27-issue41` started at `ffd7edd2a03d9312e5e68003fb176d4fbf9c263e`; original review baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. ECC TDD replaces delegated Matt TDD; routine ticket commits only.

## Implemented behavior

- New matches freeze `fixture-highest-score-v1`. Only the highest saved scores share the post-fee pool; ties and residual hundredths follow ascending numeric account ID, independently of display rank and input arrival. [Payout contract documentation](../../payout-contracts.md).
- New receipts use version 2 with nonnegative `house_fee_minor` allocations, separate from Premio and Beneficio neto. The commission is calculated once over the pool. Settlement operation amount remains the original entry; each operation balances, prizes plus commission conserve entries, and the pot ends at zero. Zero prize and zero allocated fee produce a durable completion with no fictitious ledger movement.
- Explicit saved-version validation retains `fixture-equal-v1`, its original version-1 receipt fields, equal awards, ledger interpretation, running/pending acceptance and terminal history. No migration or reinterpretation of existing receipts.
- Existing match/entry/wallet locks, unique entry-child identity, incoming payout holds, full cancellation refunds, backend authority and participant-only result access remain in place. Result/game text follows the saved version; normal wallet history reads persisted prize/net facts.
- Private benchmark readback independently derives expected awards from saved scores and contract, verifies persisted participation/receipt/wallet facts, and supplies checked amounts for owner HTTP verification. It retains balance, pool/commission conservation and once-only checks. The staging acceptance workflow's sole mover now expects prize 1700/net 700 and later available balance 11701 (10700 + completed recharge 1234 − pending withdrawal 234 + recharge 1); its aggregate conservation expectations are unchanged. The existing match-restart probe uses an idle tie, so its 850/-150/9850 expectations remain correct.

## Actual TDD evidence

All Mix commands use `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec27_41 bin/mix-local`; browser/Node use pinned Node 24.16.0. PostgreSQL is local and isolated.

| Guarantee / target | RED | GREEN |
| --- | --- | --- |
| `test/juegamuchachon_web/versioned_payout_test.exs` + `settlement_concurrency_test.exs`: highest-score winner/loser amounts, six fixed fee/remainder scenarios, all fee bounds, legacy running/pending/settled history, full refund, saved-result restart, four-way retry, late recharge, near-limit headroom, withdrawal and room-admission races | Executed 11 tests: 10 intended failures against old equal awards/receipt version/result text, 1 refund pass | Same target: 11 passed |
| `test/juegamuchachon/benchmarks/operator_test.exs`: real fixture cohort, exact winner awards and rejection of an altered saved award | Executed 4 tests: 3 passed, new guarded readback interface missing | Same target: 4 passed; fixed expected prizes `[1700, 0, 1700, 0]` and balances `[10700, 9000, 10700, 9000]` |

Before implementation, existing `test/juegamuchachon/settlements_test.exs`: 13 passed. An initial queued test attempt collided with first-time creation of `schema_migrations`; this was a setup failure, not RED. The database initialized successfully, then the intended RED ran sequentially. No dependency or schema change was needed.

## Verification and review

| Check | Actual result |
| --- | --- |
| `bin/mix-local test --cover` | **490/491 passed**, **87.00% overall coverage**. Contracts 96.77%, Settlements 96.99%, MatchResultLive 91.84%, benchmark Operator 58.59%. One unchanged recovery UI test exited on a SQL Sandbox connection queue timeout (285 ms) during overlapping browser/full-suite work on the four-CPU host. This run is not reported as fully passing. |
| Serialized `bin/mix-local test test/juegamuchachon_web/recovery_test.exs test/juegamuchachon_web/versioned_payout_test.exs` | **10 passed**, including the unchanged failing recovery test, unsupported-contract refund readability, all new payout scenarios and final result wording. No timing/assertion was relaxed. |
| `E2E_DATABASE=juegamuchachon_e2e_spec27_41 E2E_PORT=4041 E2E_INTERNAL_FIXTURE=1 npm run test:e2e -- test/e2e/settlement.spec.ts` | **1 passed**: automatic authoritative winner settlement, exact winner/loser prize/net/balances, distinct owner receipts, durable reload and wallet history. Traces/screenshots/video disabled. |
| `node --test test/benchmark/protocol.test.mjs test/benchmark/admissions.test.mjs test/benchmark/requests.test.mjs` | **17 passed**. |
| `bin/mix-local compile --warnings-as-errors`, `bin/mix-local format --check-formatted`, `bin/mix-local assets.build`, `git diff --check` | Passed. No standalone type/lint script exists for this stack. |
| `node --check deployment/benchmark/driver.mjs` and `node --check deployment/acceptance/workflow.mjs` | Passed. Exact financial assumptions in both drivers were read-validated; broad workload/backup execution was not selected. |

At delivery the current integration tip is still `ffd7edd2a03d9312e5e68003fb176d4fbf9c263e` and merging it is already up to date. The coordinator explicitly requested handoff at that tip while #29 owns exclusive final coverage. Its verification changes are not yet integrated; the independent merger owns subsequent combination and affected checks. New migrations, dependencies, timing changes and test-policy changes: none.

Scoped security review: new payout dispatch admits only the two explicit versions and requires the original exact contract/outcome/roster. Scores still come from the claimed server instance; no route, channel command or form accepts winner/award selection. Financial transactions retain gate → match → user → wallet locking and original-entry uniqueness. New house entries are nonnegative; zero legs are omitted. Only the participating owner's operation receipt is rendered. Private benchmark verification checks its environment gate before database reads and adds no HTTP surface. No production/cash activation, deployed change, SMTP action, credentials change or new dependency.

Limits: the first whole-suite attempt was not fully green; the isolated unchanged recovery regression subsequently passed. Final assembled verification remains required. Local simulation evidence does not establish target acceptance or a real game/cash launch. No staging workload/backup drill or whole-VM restart probe was run; private benchmark readback was exercised through the PostgreSQL cohort test and browser/Node support checks, and runtime restart/recovery used the controlled public seams. Older binaries do not understand the new contract version; unchanged schema does not prove image rollback compatibility. #43 owns finish-time/ranking persistence; #37 owns chapita presentation. Parent coordinator owns independent review, integration and the final assembled gate.
