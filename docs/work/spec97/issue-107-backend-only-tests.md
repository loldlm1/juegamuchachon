# Ticket 107: backend-only verification boundary

The [owner's backend-only amendment](../../plans/backend-only-phaser-amendment.md) freezes the handwritten Canvas client while preserving mechanics, saved contracts and future Phaser inputs. Original review baseline: `e3fbde0dcb579cf3cadfff2155c006240542526c`; worker starts at `28e5460`. This is a test-only GREEN refactor/characterization, with no business change or manufactured RED.

`snake_paid_visible_semantics_test.exs` now runs three authoritative PostgreSQL/HTTP/LiveView/Channel cases for saved 0.2.0, saved 0.5.0 and current 0.5.2, preserving 250/500/500 ms credit quanta. Their shared scenario preserves every original server assertion: earn 4, prepay 1, release, retain credit on reboost, move 7.5 world units/50 ms tick, unchanged score/food, zero deaths/protection. The original three pixel bridges retain their complete semantic assertions and call the same scenario, tagged only `legacy_canvas`. `test_helper.exs` excludes only that tag; `--include legacy_canvas` opts in. Other filters/options, game tests and separate pure Node/parity checks remain intact.

The initial full run exposed an existing diagnostics fixture cleanup race at `game_diagnostics_test.exs:22`. ExUnit now owns the same linked/named Journal and finishes shutdown before `on_exit`; all assertions, application-child restart and directory cleanup remain. This observed fixture failure is not intended product RED. Focused diagnostics GREEN: 10/10, 8.6 s ExUnit/13.865 s wall; root reviewed the minimal fix.

## Verification

Common prefix: `MIX_ENV=test ERL_FLAGS='+S 4:4' PGHOST=127.0.0.1 PGPORT=55476 MIX_TEST_PARTITION=_spec97_backend_scope bin/mix-local`.

Focused target: `test test/juegamuchachon_web/snake_selection_journey_test.exs test/juegamuchachon_web/snake_finite_stop_journey_test.exs test/juegamuchachon_web/snake_finite_close_wire_test.exs test/juegamuchachon_web/snake_paid_visible_semantics_test.exs --seed 107107 --max-cases 1`.

| Check | Actual result |
| --- | --- |
| Focused server cases | 14 passed, 3 excluded; 25.3 s ExUnit / 30.543 s command wall |
| Initial full `test --cover --export-coverage spec97-backend-scope --seed 107107 --max-cases 1` | FAIL: 894/895 passed, 3 excluded; 692.5 s ExUnit/719.818 s wall; 91.57% coverage, failed-run evidence only |
| Fresh full `test --cover --export-coverage spec97-backend-current --seed 107107 --max-cases 4` | PASS: 895 passed, 3 excluded; 771.6 s ExUnit/814.059 s wall |
| Fresh `test.coverage` | PASS: 91.54% total line coverage; unchanged 80% threshold; only passing export imported; 32.957 s wall |
| `compile --warnings-as-errors`; `format --check-formatted`; `git diff --check` | PASS |

Installed Mix 1.20.5 documents `--dry-run` as nonexecuting. Paid-file default discovery lists only three server cases; `--dry-run --exclude test --include legacy_canvas` lists only three preserved pixel cases. Both exit 0 without executing tests. Full ExUnit launch inventory finds only this Chromium bridge plus the unrelated diagnostics-control no-start Elixir child. No browser/Canvas case ran here. Independent read-only review found no P1/P2 findings.

Environment: OTP 28/Elixir 1.20.5, existing loopback PostgreSQL 55476, isolated test database, warm locked dependencies, focused/initial max_cases 1, fresh full max_cases 4; async:false cases still serialize. Driver metadata records AMD A8-3850/four CPUs, 7,263,068,160 kernel-visible RAM bytes and incomplete cgroup ancestors; database-role limits and competing load are unknown. No performance cause follows from metadata. Full discovery warns about existing `test/e2e/support/ranking_harness.exs` and `snake_harness.ex` load/ignore naming. Expected negative-path mail/rollback errors were logged.

Own partition dropped; private evidence retained; pinned PostgreSQL/volume preserved. Clock.System/PageHTML/Admin.Promote have 0% line coverage. Native/browser/physical qualification and separate Node coverage were not performed. Historical backend step 0.344125 > 0.328 and Q9 total-resolution improvement remain unresolved; failed/unavailable Canvas measurements stay historical. Passing backend tests cannot establish whole-story readiness.
