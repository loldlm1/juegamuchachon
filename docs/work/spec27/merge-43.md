# Ticket #43 — independent integration review

Reviewed [ticket #43](https://github.com/loldlm1/juegamuchachon/issues/43), the approved specification, glossary, applicable lifecycle/recovery/chapita/verification ADRs and [worker evidence](issue-43.md). The immutable specification baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. Worker `4785dbc14076631f084f8d1803e5cad00b820fd8` already contained integration `e307c4ee9181201da7e785a3e264418d27a28235`; it merged without conflicts as `22f4208442da8a6501688c9954b5bd4414f96f70`.

## Independent review

No blocking correctness, scope or security findings. ECC security review and verification-loop guidance were applied proportionally. No source fixes or additional TDD cycle were required; the worker's intended two-test RED and subsequent 61-test GREEN logs were inspected.

- The public query uses explicit UTC/`America/Caracas` conversion, local calendar truncation and half-open day/Monday-week bounds, independent of the database session timezone. It sums committed participation net values only for settled matches with known finish provenance. `SUM(bigint)` remains PostgreSQL numeric until exact integer conversion; zero, negative and tied totals survive unchanged. Competition rank and deterministic public-username ordering are separate.
- Results are bounded to ten displayed rows plus the authenticated player's own row. Own identity comes from the existing token-derived scope, never request parameters; malformed or unknown period values fall back to daily. Public output contains username, position and aggregate net, without email or internal identity. Missing legacy usernames receive account-completion guidance. Reads do not initialize wallets or perform settlement, and present email eligibility does not reinterpret historical gains. Existing environment-local database separation is preserved.
- Session initialization samples its monotonic start and wall-clock pair before persistence or roster reads. The claimed-instance row lock freezes that wall start once. Storage normalizes the captured UTC instant to microsecond representation without a second sample or a global clock change; the existing clock still measures seconds. The finite fixture uses the original monotonic sample for scoring and clamps delayed ticks to the frozen duration.
- Only a validated terminal transition derives `finished_at` from that captured start plus the validated finite contract duration. Neither room start, caller timestamps, delayed result persistence nor settlement time replaces it. Replayed saves retain the original outcome/time, stale instances cannot alter it, and a planned deadline alone does not imply completion. Initialization failure, instance loss and interruption retain the existing manager/recovery path; ordinary ticks gain no database work.
- Nullable metadata leaves legacy running, pending and settled records usable. Unknown historical runtime pairing stays null rather than inventing a finish; those records remain settleable/readable and are excluded from rankings. The migration constraint admits old null rows and rejects inconsistent nonnull finishes. Dropping the columns would lose timing provenance; neither schema rollback nor new-code legacy fixtures establishes acceptance of a preceding image with newer payout contracts.
- The controlled-clock regression observes durable finish/result/public ranking facts across a delayed roster read, delayed processing and delayed settlement. Existing runtime, old/new payout, interruption/refund and financial concurrency tests exercise the surrounding invariants. No dependency, credential, mail, deployment or capacity policy changed.

## Merged validation

Executed on merge `22f4208` in the integration checkout with `ERL_FLAGS='+S 4:4'`, `MIX_TEST_PARTITION=spec27_merge43` and pinned Node 24.16.0 selected. Heavy checks were serialized with the coordinator.

```sh
bin/mix-local test test/juegamuchachon/game_runtime_test.exs \
  test/juegamuchachon_web/{ranking,game_transport,settlement,versioned_payout,recovery,settlement_concurrency,rooms_readiness_live}_test.exs
MIX_ENV=dev bin/mix-local compile --warnings-as-errors
MIX_ENV=test bin/mix-local compile --warnings-as-errors
bin/mix-local format --check-formatted
git diff --check
git diff --check e307c4e..HEAD
```

Result: **61/61 PostgreSQL tests passed**, zero failures, 41.6 seconds; development/test compilation, formatter and diff checks passed. A database-client exit log appeared during the run without a test failure. Local output is retained in `/tmp/jm-spec27-merge43-{tests,dev-compile,test-compile,format}.log`.

The worker's coverage driver and output were independently inspected: executable source lines were Rankings **13/13**, RankingLive **25/25**, Games **57/62** and GameRuntime.Session **103/112**. These focused figures exclude generated line zero, are not a new merged or whole-application measurement, and do not replace #44's assembled 80% gate. No threshold changed.

No further full-suite, asset or browser run was needed after this conflict-free integration. Worker evidence records both public mobile period selection and actual winner/loser own-net browser journeys passing **2/2**, followed by the strengthened exact own-net settlement assertion passing **1/1**. Compiler/asset and both changed browser-file syntax checks passed there; no standalone TypeScript checker is configured or claimed.

Local ticket acceptance is satisfied. Final combined Standards/Spec review, assembled winner/tie journeys, whole-application coverage, preceding-release compatibility and target receipt evidence remain coordinator/#44 work. No deployment, real mail, production activation or final target-branch merge was performed.
