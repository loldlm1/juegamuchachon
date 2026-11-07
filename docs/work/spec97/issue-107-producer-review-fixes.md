# #107 producer review fixes — diagnostic mechanisms only

Worker `worker/spec97-issue107-producer-review-fixes` starts at reviewed diagnostic3707113d7b1fa0e53113ec0a793feac2efe4da54 and merges coordinator document-only6a05beb83e47453851a9f74db665232e3cddc23c. Frozen product4586e36a4ef6852eae0d994443669f18c11010bf and immutable review baselinee3fbde0dcb579cf3cadfff2155c006240542526c remain unchanged. Root owns shared records/GitHub/pushes and future source selection. This branch must remain isolated from the quality candidate.

Resolved the three P2 findings from the independent370 review SHA256 `5c98669ac9b452059da998094c9ae1006de2a4d1045f519e042f2efb3d2f514b`, under reviewed producer plan v2 `10a3f3437f95e2e359371b50d3385c393f3cc583e74f8b2efdaaede9722568c2` / review `9ee6ad8933dd47005075218fe33f003cbd6060a21e585f0ad3a219f3a1c16192`. ECC TDD alone replaced delegated Matt TDD; no extra checkpoint commits were selected. ECC security review and verification loop were applied to this slice.

## Behavior and actual RED/GREEN

| Finding | Implemented guarantee and actual evidence |
| --- | --- |
| Exact selected duration | Offered `duration_ms` and `saved_elapsed_ms` must both equal300000; `actual_gameplay_ms` may be>=300000. Four longer/equal-or-mismatched offered/saved cases were wrongly accepted on old source, then refused after the fix. Actual300001 remains accepted as provided evidence. Missing evidence, short gameplay, false native-clock/completed guards remain covered. The [analyzer receipt](issue-107-producer-join.md) corrects its historical drift; context API/schema and the distinction between provided evidence and real gameplay proof are unchanged. |
| Concurrent reservation ordering | A fixture swaps each matching SEND/DELIVERY row reservation while keeping every timestamp unchanged. Old source returned inconclusive; corrected source joins with identical components. Native handler-start>=saved-send and end>=start checks, unique elapsed/recipient/kind, ordered per-kind/per-recipient streams and contiguous global committed ordinals remain. Reordered native streams, duplicates and reversed stamps stay refused. Public elapsed across different kinds and cross-process reservation ordinal do not establish causal time; native/browser origins are never subtracted. |
| Sequence-only ACK allocation | `ProducerCapture.reply` skips kind5 without state status before scope/slot/elapsed/packing/allocation. Channel call sites, ACK payload, input availability and clock sites are unchanged. State-bearing kind5, including absent-elapsed unknown state and actual terminal payload, remains captured; explicit JOIN4/snapshot5/terminal6–7 remain. Old source failed all3 focused cases: ACK reserved a row, the full population overflowed, and the real-PG Channel ACK added kind5. Corrected focused run3/3 PASS. |

Native population fixture calls the actual hooks for6000 ticks,6000 SENDs,6000 DELIVERYs,3000 seq-only ACKs and8 explicit state markers. The exported binary contains exactly18008 rows: kinds1/2/3 each6000 and kinds4/5/6/7 each2; attempted=stored18008 and overflow/missing/errors/saturation all0. Native file size436288 bytes; with both browser maxima and one4096-byte staging header,841792<1MiB. Capacity remains20480, full maximum export495616 and three-file/staging upper bounds897024/901120. Existing full-buffer/overflow tests also pass. No state row sampling, cadence change, row-limit increase or extra header counter was added. These controlled populations are functional fixtures, never gameplay, timing or capacity evidence.

Browser source inspection confirms `receive` returns before `decoded` for a non-state ACK, while `finalize`/`abandon` require a decoded elapsed before storing or marking a missing state. No browser helper/source/test was changed, and the unchanged15-case browser suite was not rerun. The existing native cross-language test did execute actual Node browser writers/exporters and the Python parser.

## Executed validation

Use the repository's existing `bin/mix-local` with trusted private development defaults; no `.envrc`, administrator/owner credentials or QA cohort was read. Mix used `MIX_ENV=test MIX_TEST_PARTITION=_spec97_i107_producer_capture ERL_FLAGS='+S 2:2'` and the existing owned PostgreSQL127.0.0.1:55476 partition. No dependencies, framework or runner changes occurred.

| Command/check | Actual result |
| --- | --- |
| `python3 -m unittest discover -s test/benchmark -p producer_join_test.py -v` | Old implementation29-case RED:5 failures, comprising the four duration subcases and concurrent reservation case; other new guards passed. Corrected full suite29/29 PASS,2.945s. An earlier attempted dotted selection failed because `test.benchmark` is not a Python package; preserved as setup failure, not behavioral RED. |
| `bin/mix-local test` selecting original new lines284/310 in `producer_capture_test.exs` and113 in `producer_channel_test.exs` | Old implementation0/3,3 intended failures,2.6s; corrected same selection3/3 PASS,2.7s. |
| `bin/mix-local test --cover --export-coverage producer_review_fixes_final` with `producer_capture_test.exs`, `producer_channel_test.exs`, `collector_test.exs`, `authorization_read_work_test.exs` | Final formatted source32/32 PASS,16.1s. Includes actual PG ACK/rejection/counters and snapshot retention; revoked/foreign authorization; default-off nonzero native BIF traces and exact frozen4586 Session/Channel payloads; disabled packing; private namespace/export/sealing/restart, full buffer and cross-language checks. |
| Native `:cover` analysis of that export | ProducerCapture226/254=88.98%; Collector105/129=81.40%; Session131/185=70.81%; Channel74/128=57.81%. ProducerCapture's remaining exceptional catches/CAS-contention/OS-failure paths stay gaps. Focused legacy coverage is not full backend coverage or #109 acceptance. Initial analysis lacked OTP tools on Mix's pruned path; dynamically loading the installed tools ebin fixed this setup-only error without a dependency change. |
| Same29 Python cases under stdlib `trace` | PASS,83.274s;312/313=99.68% executable trace lines. Independent AST statement-line audit241/242=99.59%. Only line383's `sys.exit(main())` entry guard is uncovered; `main()` itself is tested. No branch coverage claim. |
| `bin/mix-local compile --warnings-as-errors`; scoped `format --check-formatted`; `python3 -m py_compile` on analyzer/test; `git diff --check` | PASS. Initial format check caught only new test layout; it was formatted before the final32-case run. No separately configured Python type/lint tool or standalone TypeScript check exists for this change. |
| Direct security/privacy/source review | No new output fields, identifiers, payload logging, endpoint, auth cache, input-gate exception or credential handling. Test-only double opt-in, guarded manifest/UUID/current-UID0700 namespace, nonsymlink ancestors, exclusive0600 writes, filename allowlist, nil guards, legacy25 histograms/10 counters and all existing clocks remain. Close-once cell,100ms quiescence,1s export/5s child bounds and no-retry generation rules are untouched. |

Actual atomics allocation was remeasured as491560 bytes for native row backing and552 bytes for64 control cells. Boxed arguments, handles/ETS and bounded export scratch remain separate overhead; persisted byte caps do not bound total BEAM heap.

## Source and private evidence

| Changed executable file | SHA256 |
| --- | --- |
| `deployment/benchmark/producer_join.py` | `7bd3418cbddb964c2a69235aed2aea75ce06faf0ae9139081f08e6d09e3ce685` |
| `lib/juegamuchachon/benchmarks/producer_capture.ex` | `8f11e73f782a15f8ed9cd5d3a4e89ad1d888e073a965ee434299e9e3135697ac` |
| `test/benchmark/producer_join_test.py` | `13b945467bf772eccbe8102d06b44f65e36689ebc5ea9b3ee22238eed376d80a` |
| `test/juegamuchachon/benchmarks/producer_capture_test.exs` | `50c3c2856a51ea122c29bfaef07746dab71c5d66a808ce7522284b8fbef0f21e` |
| `test/juegamuchachon/benchmarks/producer_channel_test.exs` | `6ef84cc02a4dd6f05d1bbf3c3aa0ad139117ac1c904b56ab313610cb65ae3e27` |

New private0700 `producer-review-fixes-20261107/` beneath the existing issue107 state root retains0600 setup/RED/GREEN, final coverage export/analysis, source index and validation logs; umask077 preceded writes. Prior worktrees/artifacts remain untouched. Assets/config/priv/manifests/lockfiles and all existing browser/Session/Channel/Collector implementation files match3707113. No listening game server, timed gameplay, Chrome, measured gameplay cohort,300-second capture, staging, provider, credential reset, release, deployment or quality integration occurred. Enabled diagnostic bookkeeping still perturbs timing and cannot establish exact-original/quality evidence or historical cause. #107 remains unaccepted, #109 waits, the owner response-definition question is pending, and every previous metric failure/cap remains binding.

All heavy checks have exited and the root lease is released. Next: root-arranged fresh independent review of this immutable diagnostic fix before any separately selected actual capture; no readiness or final acceptance follows from this receipt.
