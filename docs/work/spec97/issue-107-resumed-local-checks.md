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

## Canonical chord integration

The coordinator integrated A1's pointer-ID ownership repair and both independent sets of tests, preserving the initial B1 miss and subsequent correction. Combined-source validation first passed167/168: the added zero-buttons invariant exposed retained ownership after a zero-button observation. The smallest correction clears the prepared0.5.2 mouse owner when `event.buttons===0`; focused controls then pass16/16. Earlier releases remain on their original path.

Final integrated checks (private `/tmp/jm-spec97-chord-final-jyx8x03l/`): full client **168/168 PASS**,13.946s wall,97.37%lines/92.51%branches/91.73%functions; native actual-controls **16/16 PASS**,3.307s; assets3.794s and globalformat3.201s PASS. The earlier failing export `/tmp/jm-spec97-chord-integrated-oi1fezqq/` remains separate and is not included in passing coverage. Actual native cases cover the missed outside acquisition and reset/configure boundaries. These results are scoped client/build evidence, not whole-backend or native sustained quality.

A1's known coordinator total is1333.414713312s with incomplete phase attribution. B1's initial868.084299510s verdict was false; corrected review completes at1618.563053950s, with limited phase attribution and additional correction/integration work. These exploratory observations **do not demonstrate Q9 improvement**. The original repetitions stopped; no apparent winner or historical speedup is claimed.

Validated canonical controls SHA256: `329fee7dbae051bb655a60565639b1146454028ea5fe37e8902f5b44b73df2f0`.
