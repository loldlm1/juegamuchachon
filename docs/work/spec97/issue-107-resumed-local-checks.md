# Ticket107 integrated amendment checks

On 2026-11-07 the coordinator verified integrated source `02b24ecac90d4da5169e029065185045d391a19f` after merging both independently reviewed reporter corrections. No additional product edit occurred during these checks. Original review baseline remains `e3fbde0dcb579cf3cadfff2155c006240542526c`.

Commands ran serially on the existing constrained local host, with `ERL_FLAGS='+S 4:4'` and `MIX_ENV=test`. Browser checks unset `DISPLAY` and `WAYLAND_DISPLAY`. The native workload was stopped before this sequence; no worker ran another heavy command concurrently.

| Check | Actual result |
| --- | --- |
| `node --experimental-test-coverage --test --test-concurrency=1` with every sorted `assets/js/snake/*.test.ts` plus `assets/js/game_diagnostics.test.ts` | **161/161 PASS**, 21.603 seconds command wall; 97.35% lines, 92.41% branches, 91.32% functions across the measured client selection. |
| `node --test --test-concurrency=1 test/benchmark/browser_failure_browser.test.mjs` | **4/4 PASS**, 9.263 seconds command wall. Actual reporter navigation completed one issued POST with zero raw/unexpected errors. The eight-response holdout received/released all eight; eight raw cancellations each had its own prior202 and zero unexpected failures. |
| `bin/mix-local assets.build` | **PASS**, 6.629 seconds command wall. |
| `bin/mix-local format --check-formatted` | **PASS**, 4.984 seconds command wall. |

Private logs and machine-readable command results: `/tmp/jm-spec97-report-final-c3ltw14o/`, files0600/directory0700. Component browser timings and every classified cancellation remain there; no raw failure was discarded. These results supplement the reporter [navigation](issue-107-incident-navigation.md) and [body-release](issue-107-incident-body-release.md) RED/GREEN receipts and independent review. They do not replace native gameplay/resource qualification.

Earlier integrated backend checks belong to source `178f3a9`: real PostgreSQL focused journeys **27/27** with ten intentional location exclusions, plus authority/runtime **38/38**. Analysis of only those two same-source passing coverage exports measured Channel94.79%, Games89.39%, Display90.91%. Later reporter changes touch no backend module. These scoped measurements are not whole-backend coverage; #109 still owns the current combined coverage/check/handoff gate. Existing esbuild/Node verification does not establish an unconfigured standalone TypeScript checker.

The [fresh paid native pair](issue-107-paid-native-result.md) retains its original/candidate failures. Current selected paid response passed, but both packets had one unexpected incident-request failure; the earlier resource profile remains29/31FAIL. New reporter counterexamples prove local defects and their corrections, not the historical cause. One updated-current ordinary N12 and one unchanged resource-growth-v6 qualification are selected against the corrected source, after both ordinary setups. Neither uses the unpromoted0.5.3 DOM experiment. No unchanged-source retry, threshold change, release, deployment or total-resolution speedup is claimed.
