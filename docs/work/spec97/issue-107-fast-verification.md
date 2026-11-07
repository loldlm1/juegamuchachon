# Ticket 107: faster verification amendment

The owner approved the [discussion and checklist](../../plans/fast-verification-discussion.md) and explicitly resumed the current work on 2026-11-07. This is part of #107/#97 and PR110; #109 remains dependent on accepted #107. The original review baseline is `e3fbde0dcb579cf3cadfff2155c006240542526c`.

## Bounded pilot protocol

- Preserve existing product, tests, historical failures and unfinished capture experiments. Reuse the real persisted terminal journey from `f155560` and the paid-credit/runtime/Canvas seams from reviewed `4586e36`, with fresh actual RED/GREEN rather than treating historical results as current proof.
- Select retained-paid-credit Impulso, queued terminal input/reply ordering, one frame-cadence or snapshot-age failure, and an independent coiling/contact check. Distinguish known counterexamples from independent controls; candidate-generated expectations alone are not an independent oracle.
- Freeze each case's command, source, expected outcome and proof boundary before its measurement. Repeat cheap checks three times serially with the same conditions to report median/range; retain every run. Do not manufacture tail percentiles from three observations. Real database and native checks run serially on this host.
- Record total task time and separate setup, execution, analysis, review and retries. Compare only declared equivalent claims, including what each method fails to detect. Faster functional checks do not replace native quality evidence. Historical total resolution costs are incomplete, so no overall speedup percentage can be claimed from historical test durations.
- Identify CPU/RAM/effective limits, runtime versions and actual rendering backend where measured for each execution role. Explicitly mark unknowns. Host inventory alone does not establish the cause of slowdown; changed machines retain separate baselines and do not erase old failures.
- After 30 minutes or two consecutive tooling-repair cycles without new product evidence, record the result and continue using the smallest adequate alternative. The same investigation retains its budget across agents. No generic harness, unfinished producer capture or full-match rerun is automatically required to reproduce functional defects.
- Before #107 acceptance, obtain fresh matched native Impulso evidence and every remaining required quality result under unchanged limits. Missing evidence stays unavailable/failed; the final combined coverage and handoff remain #109 obligations.

## Current evidence

At resume, only read-only recovery and repository reconciliation have occurred. No new test, coverage, benchmark or improvement result is claimed here. Actual commands, RED/GREEN, timings, source identities, coverage and limitations will be appended as the pilot executes.
