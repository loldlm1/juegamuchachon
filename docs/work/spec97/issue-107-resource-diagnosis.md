# Ticket 107 bounded authorization diagnosis

This explains the selected optimization, not a quality pass or a proven cause of the [retained workload failures](issue-107-candidate-comparison.md). The [trace failures](issue-107-visible-traces.md) and every numerical limit remain. Current scope and next action stay in the [execution record](../spec-97.md).

## Diagnostic source and validation

Temporary diagnostic revision [`e873e68cccfab408594d7f0126a311b2f855b37c`](https://github.com/loldlm1/juegamuchachon/commit/e873e68cccfab408594d7f0126a311b2f855b37c) starts from instrumentation-free candidate eafbe19. It changes three product files and two tests. Its instrumentation is excluded from the quality branch and final integration. Existing 25 runtime histograms and 10 counters remain separate from 14 bounded diagnostic histograms and eight counters; scoped query handling retains numeric measurements, not SQL, parameters, results or identities.

After a separately retained capacity-setup failure, actual 0.5 admission, socket, state delivery and legacy measurements succeed before the missing diagnostic assertion fails: 0/1, 1.9s, seed563546. First GREEN is 1/1, 1.6s, seed185064. Further actual RED/GREEN covers cohort eligibility, malformed numeric markers and disabled-report labels. A build/prewarm overlap disqualifies the affected early timings from attribution; subsequent measurements run serially.

The final diagnostic coverage run passes 15 cases, with one performance case excluded from coverage: 3.5s, seed989418. That performance case runs separately without coverage after the frozen commit: one pass, three unrelated cases excluded. Collector final-source coverage is 195/216 lines (90.28%). Games 53/69 (76.81%) and Channel 70/93 (75.27%) remain partial source-attributed coverage, not whole-application evidence. Six selected authority/terminal cases pass in 4.7s, seed701098. Formatting, warnings and privacy/storage/bounds checks pass. Whole-application coverage remains a later gate.

## Completed component 02

Private `resource-component-observation-02.json`: 25961 bytes, SHA256 `762a12aa966158ecf4d6399a5318314ac6409c1b1ce5affaefcf7857dd384ffd`. Independent audit verifies all four recorded source hashes against e873, 14 histogram count/sum/bin/rank calculations and eight counter differences. The fixture performs 100 serial, authenticated PostgreSQL-backed deliveries under game 0.5, with 24 total body coordinates and 40 food. Performance time uses native `System.monotonic_time`; the held game clock supplies no performance timing.

| Measured scope | Count | Elapsed sum |
| --- | --- | --- |
| Authorization | 100 | 417165µs |
| Contract validation, subset of authorization | 100 | 44415µs |
| Same-process authorization PG queries | 400 | 308127µs total |
| Test-transport push | 100 | 11497µs |
| Delivery, including diagnostic overhead | 100 | 437763µs |

Scoped PG total accounts for 73.8621% of authorization elapsed; contract validation accounts for 10.6469%. No fallback, raised delivery, invalid measurement or unknown query phase occurs in this population. PG components are independently converted to integer microseconds, so their sums are not forced to equal total time.

The transport uses `Phoenix.ChannelTest.NoopSerializer`. Its push timing excludes production Jason encoding. This short-body component fixture does not measure 300s handler/browser/upper-size costs, physical presentation or capacity. Parent/subset timings overlap; they are not a serial critical-path sum. Independent private audit: 6164 bytes, SHA256 `0b63b8cb6f87d2ea0841fa33fdbc897937a9fe56759ead7e96227d2f989d2f8a`.

Earlier component 01 is retained separately: 25760 bytes, SHA256 `f962f7730fafb1a442f67585bd22ff98b3b0e1052b604ee6eb3de143645dfaf9`. Its earlier Collector hash predates the diagnostic report-label correction; its data is neither relabeled e873 nor pooled with component 02.

## Selected instrumentation-free change

Four fresh database reads are the dominant measured authorization work. Replace them with one coherent fresh read, retaining verified-user/session cutoff, terms and username, participation, match, room, enabled and saved-contract checks. No authorization cache, game/profile/asset change or diagnostic instrumentation is selected for the integrated fix.

On the instrumentation-free branch, actual 0.5 HTTP/LiveView/Channel state delivery succeeds before the query-work assertion fails: four queries against a one-query budget, 0/1, 1.7s, seed274878. The joined-read implementation passes the same boundary with one query: 1/1, 1.5s, seed957657, warnings as errors. Fresh-authority negatives and affected persisted/public regressions remain in progress. Source review and every required full quality/parity/compatibility gate still precede ticket 107 acceptance.
