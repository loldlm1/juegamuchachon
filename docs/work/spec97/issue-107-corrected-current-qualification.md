# Ticket107 corrected-current native qualification

**Both selected current profiles fail qualification.** Ordinary N12 passes40/42 retained scalar/structural rows but has only one required paid-response sample and one unexpected request. Resource-growth-v6 passes21/31 fixed scalars, misses both strict extended-body thresholds, and exceeds the unchanged1MiB report cap. These are completed attempts, not acceptance. Original/historical failures remain unchanged; #107 is unaccepted, #109 waits and PR110 remains draft. The coordinator owns tracker updates and the final disposition.

## Source, preparation and actual execution

One new worker `worker/spec97-issue107-corrected-qualification` started at integration `02b24ecac90d4da5169e029065185045d391a19f`. Both packets record that exact source: game0.5.2/platform0.2.0, including the reviewed reporter keepalive/body-cancellation corrections. The separate control0.5.3 experiment is absent. Immutable review baseline remains `e3fbde0dcb579cf3cadfff2155c006240542526c`. The completed exact-original `ce7b07c` [paid packet](issue-107-paid-native-result.md), frozen prior worktrees and all thresholds were preserved; the unchanged original was not rerun.

The293-file source freeze and all23 actual measurement helpers match the measured checkout; all23 helpers also match the preceding paid current packet. Actual parser hashes match the source. Each packet retains its own observer-bundle hashes/modes. The existing v6 controller is unchanged; resource uses `net-score-drop-v1`, detailed draw costs=false, age/death capture=true and visible-stage capture=false. Ordinary uses `paid-impulso-pixels-v1`, visible-stage capture=false and no growth argument. No clock, initializer, food, score, physics, control, timeout or cap override was added. No new producer/orchestration framework or dependency was used.

Fresh private0700 prefixes,0600 logs, separate allowlisted PostgreSQL namespaces `i107_correctq8`/`i107_correctv6`, UUIDs, loopback ports4518/4519 and incident/control paths were created. Forty-seven dependency-only cache entries excluded the application; the first application build compiled fresh, and both profiles' compile/assets commands completed before either timed server. All18 existing setup commands exit0: warnings-as-errors compile, assets, fresh effective database guard, create/migrate, native-clock/no-initializer/private-path prerequisites, ordinary twelve-account preparation, saved0.5.2 offer and empty-offer verification. Both setups finished14:40:13.327UTC with no Match/Participation or timed server.

Existing command sequence, each under its private `environment.sh`:

```text
bin/e2e-mix compile --warnings-as-errors
bin/e2e-mix assets.build
[existing effective-target/fresh-database guard]
bin/e2e-mix ecto.create
bin/e2e-mix ecto.migrate
bin/e2e-mix run --no-start <existing resource-owned-prerequisites.exs>
deployment/benchmark/culebreo-candidate.sh snake_prepare
deployment/benchmark/culebreo-candidate.sh snake_open
[existing twelve-actor/empty-saved-offer guard]
deployment/benchmark/culebreo-candidate.sh server
env CULEBREO_SERVER_STARTED_AT=<recorded> node deployment/benchmark/culebreo-local.mjs <new-report> [resource-growth-v6 only for resource]
[driver/browser exit, same-birth owned-server verification, SIGTERM, PID-absence/port-closure proof]
deployment/benchmark/culebreo-candidate.sh snake_cleanup
```

The private setup/launch/driver/cleanup receipts preserve exact argv, timestamps, monotonic durations and exit codes. Both servers and browsers ran serially with no competing tests/builds. Ordinary has one1280×1000/DPR1 rendered mouse/Space client plus eleven native typed-input pages; resource has two ordinary rendered clients and the existing no-boost v6 roles. Each collector is600000ms and active before/after with≥400000ms remaining at preflight.

| Actual timing | Ordinary N12 | Resource N2 |
| --- | ---: | ---: |
| Fresh server UTC |14:40:38.661|14:48:53.627|
| Driver UTC start |14:40:56.208|14:49:20.912|
| Driver monotonic wall seconds |435.167581|322.912986|
| Admission/competition measurement wall ms |319027|302930|
| Saved result duration ms |300000|300000|
| Collector preflight remaining ms |552752|564583|
| Separate actual Práctica ms |60271|not selected|

Actual workload browsers both report Chrome156.0.8078.4, ANGLE/Vulkan SwiftShader, `(gl=egl-angle,angle=swiftshader)`, `gpu_compositing:disabled_software`. This is software rendering and JavaScript draw completion, not physical presentation. The shared AMD A8-3850 host has4 logical CPUs/affinity0–3,7263068160 kernel-visible RAM bytes and BEAM `+S 4:4`; incomplete cgroup ancestry leaves effective limits unknown. PostgreSQL remains the same pinned image/volume at127.0.0.1:55476,536870912-byte/1CPU cap. Background load and historical slowdown causes are unproved. These timings do not establish comparative total-resolution speedup; the approved Q9 evidence remains outstanding.

## Ordinary N12 result

Existing completed extraction validates all25 runtime histograms,10 counter deltas and unchanged error arithmetic. Forty of42 scalar/structural rows pass; these two fail:

| Required row | Actual | Unchanged requirement |
| --- | --- | --- |
| Paid-response sample accounting |1 histogram/sample, unavailable=false,pending=0,provisional=0|≥2 qualified samples|
| Unexpected failed requests |1|0|

The sole selected paid sample is633.3999999985099ms mean/max, within808.450/884ms but insufficient. It used one extra readback,11.3ms measured CPU,zero readback errors and no strict-readback reuse. The separate retained legacy metric has one1688.2999999970198ms sample, above884ms; it is not substituted into the selected gate. No new percentile or cause is inferred.

Every other fixed numerical row passes. Examples: Canvas mean4.865237≤6.386ms, draw interval mean77.986892≤97.018ms, event→send14.065748≤43.828ms; overruns854/3087 satisfy1590/1905 and skips4/24204 satisfy1204/20745. Práctica CPU mean.450888≤.607ms, draw mean20.605671≤23.238ms and arrival maximum120.9≤132ms. Exact unrounded values, all bins/costs/counters and maxima remain in the private qualification/projection.

All twelve clients reach finite saved300000ms outcomes with ordinary result/wallet readbacks. Inputs14124sent=14113ACK+11interrupted; rejected,timeouts,lateACK,pending,unresolved,native errors and invalid packets are0. Renderer has0interruptions; each of the eleven typed-input peers has1, unchanged in measured/final accounting. Every bounded eight-reason rejection map/event population is0. The observer has multiple terminal/lifecycle/noncorrelated-reply paths that can increment interruptions; these packets do not retain per-interruption cause/close events. Acceptance/reply causes remain unproved. [Issue98](issue-98.md) requires zero named error categories and retained/explained rejections; it does not define an automatic zero-interruption scalar. No new gate or `finished` cause is invented here.

Five raw failed requests remain: four satisfy the unchanged same-request prior202 optional-incident cancellation predicate; one is unexpected. That page0 rendered-navigation own-loopback POST/fetch `incident_report` starts at48607ms and fails at51323ms with `net::ERR_ABORTED`,canceled:true,status:null,status_source:unavailable. Missing prior202 evidence cannot be supplied from other events or route semantics. This fresh failure follows the reporter corrections but does not prove the archived failures' cause. Page/console/HTTP, dropped diagnostics, observation and detach errors are0.

The272 stored scene samples contain3small/269medium/0long,86 strict sparse (zero nearby opponents) and104 crowded. The earlier134 figure counted at most one nearby opponent and is not the fixed sparse definition. Food236–303, per-player coordinates8–26,total141–200; main max20coordinates/83.999895arc. No extended-body threshold is reached. This does not certify the resource envelope.

## Resource-growth-v6 result

The entire packet is1089446bytes: **40870bytes over the unchanged1048576-byte cap**. It is retained intact, never trimmed, filtered or promoted to qualified evidence. The existing completed extractor's separately bounded reader can inspect it; that inspection does not waive the qualification cap. Diagnostic scalar arithmetic gives21/31PASS and these10FAIL:

| Fixed scalar | Actual worst | Ceiling |
| --- | ---: | ---: |
| Canvas mean ms |.7254678486458893|.550|
| Canvas p95 bucket ms |5|2|
| Draw-interval mean ms |42.113988179003655|30.044|
| ACK mean ms |29.256009070249167|23.544|
| ACK p95 bucket ms |100|50|
| Control→ACK mean ms |31.57264038219852|26.256|
| Heartbeat mean ms |28.52463768131059|22.205|
| Heartbeat p95 bucket ms |100|50|
| Arrival→draw maximum ms |245.79999999701977|222|
| Step mean ms |.3441254119370194|.328|

Main/peer draw means are41.706634/42.113988ms and arrival maxima243.9/245.8ms. Full-update mean1.355296≤1.504ms, Channel-handler10.868570≤14.091ms, Channel-queue1.222821≤1.274ms and whole-after VM maximum95206896≤107567082bytes pass. All25 runtime histogram differences,10 counters, whole-after maxima, controller/age/death records and every larger observation remain included. Fixed-cap canonical SHA256 is unchanged `0d1f418ed9c2635c7a6bb1611fd444454a0d0e51aebcbfb37bbf27471f853c18`.

Main reaches only44coordinates/192.000735arc; strict joint48/208 and119/528 counts are both0. Food38–43,total coordinates24–66. The achieved scene is outside the historical food≤40 bound and lacks the required extended-body coverage; no comparability or capacity acceptance follows. Main/peer stored bands are0/197/85 and0/282/0small/medium/long respectively. Both age windows validate one complete crossing context; no joined producer/network/main-thread cause is inferred.

Inputs1761/1761ACK; rejected,interruptions,lateACK,timeouts,pending,unresolved,native errors and invalid packets are0. All measured/final eight-reason maps/events are0. Ten raw failed requests independently satisfy their own prior202 predicate; unexpected,page,console,HTTP,dropped/observation/detach diagnostics are0. No-boost counters remain0. The resource result is not a retry or reclassification of the historical29/31failure.

## Finance, closure and evidence limits

Exact ordinary/resource financial projections pass120000/20000gross=18000/3000house+102000/17000pool minor,12/2commitments and settlements,zero pot/reserved/incoming. Saved outcomes and ordinary result/wallet comparisons completed before cohort cleanup; no later DB re-comparison is claimed. Separate ordinary Práctica has0 competitive/financial requests,unchanged semantic wallet and full48-operation financial projection. Ordinary exit reaches disposed worker state; this is source/browser evidence, not independent OS worker-exit telemetry.

Each driver/browser completes before same-birth/executable/worktree/UUID server verification and SIGTERM. Both server sessions exit0; PID absence and port closure precede each existing guarded cleanup0/removal of12owned accounts. Both ownership manifests are absent. Final14:55:29.378UTC audit finds no process carrying either owned UUID and ports4518/4519closed; the heavy window is released. Existing PG/volume, unrelated processes/cohorts, owner/staging identities and the human-QA cohort remain preserved. No main merge, release, deployment, credential action or provider/SMTP activation occurred.

Private0700 evidence prefix: `/home/loldlm/.local/state/juegamuchachon/spec97-corrected-qualification-20261107`. Exact raw identities:

| Profile | Bytes | SHA256 |
| --- | ---: | --- |
| Ordinary |772818|`6649a5e99432c164eb90dd83310218cb82f69c76aae47be767d671aafb96e404`|
| Resource |1089446|`51c4890598d297f93991a18ede094ea975f1baf758c40abdf0ec3c5c6d5b5d96`|

Per-profile `qualification.json`, `safe-metrics.json`, bounded failure provenance, exact setup/execution/closure receipts,293-source freeze, actual same-browser renderer metadata and `native-artifact-index.json` retain details/hashes. Existing extractor and input/age validators were reused only on completed stopped/cleaned packets. Source remained exact through both runs; worker subsequently fast-forwarded docs-only integration `d064a16` with all293frozen bytes unchanged.

The68-entry artifact index is12787bytes,SHA256 `144dd52b08cef74ff1b4126fe79880cec3d7a630e45ebb14aca73040e012548f`; it excludes itself. All final artifact files are0600, environment launchers0700 and directories0700.

This evidence-only task adds no implementation or new RED/GREEN cycle. [Same-source local checks](issue-107-resumed-local-checks.md) retain root attribution:161client and4browser cases,assets/format PASS. Whole application coverage≥80%, independent final review, Q9 comparative total-resolution evidence, #109 handoff and later combined staging/physical acceptance remain outstanding. Next: coordinator independently audits these completed packets and selects the smallest required follow-up; neither failed profile is silently rerun.
