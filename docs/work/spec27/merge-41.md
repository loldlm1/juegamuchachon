# Ticket #41 independent integration review

Reviewed [ticket #41](https://github.com/loldlm1/juegamuchachon/issues/41), [worker evidence](issue-41.md), [payout contracts](../../payout-contracts.md), and every changed file in worker `330c1a830cb33776c7518ee98b6d1d29d5c728b3` against integration `ffd7edd2a03d9312e5e68003fb176d4fbf9c263e`. The immutable specification baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. The clean integration checkout merged the worker without conflicts using `--no-ff`: `2e0d1a2b3b547d37a52ea065658f8bf463032ef6`.

## Independent review

No blocking correctness, security or scope findings; no implementation fixes required. ECC security-review and verification-loop guided the review and checks.

- Saved-version validation explicitly supports both contracts and compares the entire frozen contract. Existing equal-prize running/pending matches remain accepted; terminal results return unchanged. Legacy receipt version 1, fee fields and ledger amounts retain their original interpretation.
- New awards derive only from validated server outcomes. Highest-score ties share the pool with deterministic integer remainder allocation in ascending account-ID order. The once-calculated commission is independently allocated among the roster as nonnegative house fees, separate from player prize/net loss.
- Every new settlement operation balances its pot debit against prize and house credits. Zero legs are omitted, including a participant with no prize or allocated fee; the original positive-amount child operation still records completion. Aggregate prizes plus commission equal committed entries and leave a zero pot. The database's existing nonzero-leg, balanced-operation and unique-parent constraints remain intact.
- Gate → match → user → wallet locking, frozen incoming payout capacity, once-only retries and full cancellation refunds are preserved. Participant authorization and owner-only receipt filtering remain in place; no client award selector, new route, production enablement or dependency was introduced.
- Tests exercise authoritative wins/losses, ties, all-zero ties, residual cents, zero/full commission, capacity and financial races, legacy compatibility and restart/retry immutability. Benchmark readback derives expected amounts from saved scores/contracts and rejects altered awards. The acceptance helper's sole mover correctly expects prize 1700/net 700 and later available balance 11701; aggregate conservation expectations are unchanged.

## Merged verification

All Mix commands ran serially after the coordinator released the shared test slot, with `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec27_merge41` against local PostgreSQL. Node used the pinned 24.16.0 binary.

| Check | Result |
| --- | --- |
| `bin/mix-local compile --warnings-as-errors` | Passed |
| `bin/mix-local test test/juegamuchachon/settlements_test.exs test/juegamuchachon/recovery_test.exs test/juegamuchachon/recovery_concurrency_test.exs test/juegamuchachon/game_runtime_test.exs test/juegamuchachon/benchmarks/operator_test.exs test/juegamuchachon_web/versioned_payout_test.exs test/juegamuchachon_web/settlement_test.exs test/juegamuchachon_web/settlement_concurrency_test.exs test/juegamuchachon_web/recovery_test.exs` | **65 passed**, 60.9 seconds, seed 315494 |
| `node --test test/benchmark/protocol.test.mjs test/benchmark/admissions.test.mjs test/benchmark/requests.test.mjs` | **17 passed** |
| `node --check deployment/benchmark/driver.mjs`; `node --check deployment/acceptance/workflow.mjs` | Passed |
| `bin/mix-local format --check-formatted`; `git diff --check ffd7edd..HEAD` | Passed |
| Scoped added-code security/diff review | Passed; no credentials added, client award inputs or new command execution |

No separate type/lint task exists for this stack. The worker measured **87.00% overall coverage**, with **490/491 tests passing** and one unchanged recovery UI test failing on a SQL Sandbox connection queue timeout during concurrent host load. Its later unchanged 10-test recovery/result run passed, and this merged run passed the full selected recovery/result targets. The incomplete full run is not relabeled green. Coverage was not rerun; the worker's overall coverage exceeds the configured 80% target, while private benchmark Operator coverage remains a gap at 58.59%. The worker's payout browser journey passed; no browser or broad workload/backup/restart drill was repeated for this conflict-free merge.

These checks validate the local #41 integration before #29 is combined. Final assembled verification and separately authorized target evidence remain outstanding under #44. Earlier application images do not understand the new payout version; unchanged schema does not establish image rollback compatibility. No deployment, SMTP action, cash activation or final target-branch merge occurred.
