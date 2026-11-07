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

The approved amendment is published on [#107](https://github.com/loldlm1/juegamuchachon/issues/107#issuecomment-6706869423), [#97](https://github.com/loldlm1/juegamuchachon/issues/97#issuecomment-6706873732) and [PR110](https://github.com/loldlm1/juegamuchachon/pull/110#issuecomment-6706876541).

| Pilot slice | Current evidence and limits |
| --- | --- |
| Terminal ordering | Integrated scoped commit `83d8b36`: intended RED 2/4; three GREEN 4/4; separate socket characterization1/1; affected47/47. Channel88.54% and unchanged Games89.71% focused line coverage. Independent source/security review found no material issue. [Commands, timing and source evidence](issue-107-terminal-pilot.md). Historical unknown causes/native timing remain unproved. |
| Environment and reusable guidance | Integrated metadata command/guide from `1247d32` and repeat/review evidence `b641105`. Four focused fixture cases pass,89.09%lines/87.88%branches; real read-only inventory exits0 in0.152s. [Evidence](issue-107-verification-environment.md), [guide](../../agents/verification.md). Hardware context is not a slowdown cause. |
| Paid Impulso response | Integrated `7bd278d`: real-runtime/Canvas RED0/3→GREEN3/3 for saved0.2/0.5/current0.5.2; new1/old0samples with13changedpixels each. Three frozen-source10/10repeats; affectedPG8/8; injectedsource82% coverage. Independent source review found no material issue. [All attempts/timings and limits](issue-107-paid-response-pilot.md). The old metric remains separately reported; fresh matched native qualification is outstanding. |
| Snapshot-age replay and independent contact | Integrated `eaf7506`: exact seven-row numeric fixture independently verified against the retained archive. Three2/2replays have median0.374737s; combined10/10passes with96.43%lines/93.33%branches. [Evidence](issue-107-snapshot-replay-pilot.md). Existing helper is unchanged; this is characterization, not a product fix. Independent persisted contact verification follows when the serial heavy window is free. |

Actual current Chrome metadata reports SwiftShader software rendering. This identifies its executing backend, not the cause of the earlier frame/snapshot failures. No new native quality result or total-resolution speedup is established. #107 remains unaccepted, #109 waits, and every original failed or unavailable result is retained.

A separate owned30-second current0.5.2 browser diagnostic is being prepared using the existing native-clock harness and normal finite settlement. It keeps the300-second benchmark parser/budgets unchanged and cannot qualify the full sustained workload.
