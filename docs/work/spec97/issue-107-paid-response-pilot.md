# Ticket 107: paid-response amendment pilot

Approved scope: [Q8 and amendment checklist](../../plans/fast-verification-discussion.md#round3-accepted-decisions), within existing #107/#97/PR110. Immutable review baseline `e3fbde0dcb579cf3cadfff2155c006240542526c`. Worker `worker/spec97-issue107-paid-response-pilot` starts from reviewed observer `4586e36a4ef6852eae0d994443669f18c11010bf` and merges integration `c93360b` before edits (`edba9ba`). Frozen historical trees are preserved. No server mechanics, financial policy, dependency, deployment or credential change is selected.

## Frozen functional protocol

Before any production edit, add and execute the focused tests using `ecc:tdd-workflow` (sole cycle, no extra checkpoint commits). These cases are complementary to fresh matched native qualification; they cannot prove performance or physical presentation.

| Claim | Existing seam / independent expectation | Command |
| --- | --- | --- |
| Retained paid credit and food-offset score qualify the first actual own halo pixels; old net-score-drop metric stays zero/pending | Fake browser clock, actual Chromium Canvas and normal current renderer; old metric assertions retained. Score-equal and score-increased states test observer classification; actual paid-credit authority is separately established by the PG journey. | `env -u DISPLAY -u WAYLAND_DISPLAY node --test --test-concurrency=1 test/benchmark/snake_visible_timeline.test.mjs` |
| Pre-ACK pixel proof cannot PASS before matching acceptance, and retains its first pixel timestamp after ACK | Fake clock, real Canvas, matching socket/topic/ref/sequence plus independent rejection, expiry, cancellation, lifecycle, visibility, death and protection controls | Same focused command |
| Unavailable pixels and stale/wrong-owner states fail closed; overhead remains bounded/accounted | Real renderer with clipping/covering/hidden/foreign canvas and failed read controls; old read counters preserved | Same focused command |
| Paid retained-credit reboost is produced by the real authoritative runtime, including saved/current game versions | Real PostgreSQL HTTP/LiveView/Channel, immutable 0.2.0/0.5.0/current 0.5.2 contracts, existing clock advancement; actual accepted ordinals/public states replayed into Chromium Canvas | `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_paid_response bin/mix-local test test/juegamuchachon_web/snake_paid_visible_semantics_test.exs --seed 0` |
| Prospective native response selector does not reinterpret historical/default metrics or fall back on missing new evidence | Existing `renderedResponseReady` seam with explicit `paid-impulso-pixels-v1`, legacy `net-score-drop-v1` default | `node --test --test-concurrency=1 test/benchmark/snake_capture.test.mjs` |

Run the cheap functional command three times serially after GREEN with the same source/conditions and retain each duration. Record median/range without three-sample tail percentiles. Use `SNAKE_TIMELINE_COVERAGE` for the injected observer's Chromium V8 executed source ranges; Node runner coverage alone does not cover injected source. Scope is private observer correctness. Numerical native ceilings remain **884ms maximum, 808.450ms mean, at least two qualified samples**; no historical failure is reclassified and #107 quality29/31 remains failed.

## Implementation and evidence

The private observer now adds `input_to_paid_visible_response` and the `control_event_to_paid_visible_response` histogram. It retains the old endpoint/histogram, net-score-drop qualification, timing boundary and old cost counters. The first actual eligible halo pixel proof is stored provisionally; only a matching socket/topic/ref/sequence ACK commits its original draw timestamp. Release/new false input, rejection, expiry, visibility, death/protection and lifecycle invalidation retain their existing guards. Additional reads have a separate256-read bound and cost counters; a baseline and qualifying strict reads are reused. No64-read proposal or custom capture prerequisite was adopted.

`renderedResponseReady` and `runSnakeBaseline` accept explicit `responseMetric: 'paid-impulso-pixels-v1'`; the current N12 workload accepts `CULEBREO_RESPONSE_MEASUREMENT=paid-impulso-pixels-v1` and records the endpoint, scope and unchanged884/808.450/2 limits. Legacy `net-score-drop-v1` remains the default; missing new evidence cannot fall back on old evidence. `captureReady` remains the independent unchanged host-capture validator. No numerical budget file, historical result, server mechanic, financial operation or released game asset changed.

Authoritative authority was inspected before implementation: `Snake.input` retains `boosting` only when already true and held. Only `boost_step` can turn it on, after retained paid credit or a successful mass charge, before accelerated motion. The actual runtime/PG bridge independently verifies this invariant for saved and current contracts; synthetic public-state controls alone do not prove payment.

| Check | Actual result | Monotonic command wall |
| --- | --- | --- |
| Initial focused timeline + selector RED |5/9PASS;4intended failures: missing paid endpoint and unsupported prospective selection. Existing strict/timeline tests passed. |33.3105s |
| Actual PG/runtime + Canvas RED |0/3PASS; all saved0.2.0/0.5.0/current0.5.2 reached actual paid reboost, then failed the missing endpoint assertion. App compilation succeeded; ExUnit9.9s. |36.4784s |
| First full GREEN attempt |8/9PASS; invalid feedback death fixture failed to invalidate a provisional proof. Corrected fixture to publish valid encounter/protection metadata, including false boosting during protection. |51.9016s |
| Second full attempt |8/9PASS; test expected a foreign heartbeat topic to increment invalid, but it is correctly decoded/ignored. Corrected expectation to0 and retained pending/no-sample assertions. |51.4238s |
| Focused pre-ACK controls |1/1PASS across44version/control contexts; all public state projections valid. |17.3245s |
| Earlier repeat1 / repeat2 |9/9PASS, then next repeat intentionally interrupted when source review found the reuse-counter edge; third not run. These are retained, not the final same-source sample. |50.3748s /58.9338s interrupted |
| Reused-read accounting boundary RED/GREEN |260attempts were reported as reused reads although only255actual strict reads occurred. One-counter guard now increments only when the old physical-read counter advances. Focused1/1GREEN; old256cap and new0additional reads retained. |3.2453s RED /4.3779s GREEN |
| Real PG/runtime + Canvas GREEN |3/3PASS, ExUnit9.2s. For every saved0.2.0/0.5.0/current0.5.2 case:13changed halo pixels, new1qualified sample, old0samples/pending1,1baseline read and1additional read. |12.6648s |

A formatter invocation initially omitted `MIX_ENV=test` and started a private dev dependency build during the first GREEN attempt. It was stopped; this timing is disclosed and excluded from the final serial comparison. No lockfile/dependency source changed. A later environment-metadata invocation used an unsupported role and failed before the PG test; it was corrected to the helper's allowed `test-driver`/`backend` roles. Neither setup failure is intended RED or a product result. No new tooling or diagnostic expansion followed these corrections.

Integration `36472d3` was merged as `ca85dd0`; two add/add fixture conflicts retained selected0.5.2 assertions and all independently reviewed terminal/privacy controls. Later integration `b496f4d` was merged with documentation-only changes; no production/test delta required new broad checks.

## Environment and timing limits

The first assigned actual browser execution captured Chromium156.0.8078.4, Node24.16.0, headless:true, actual CDP renderer `ANGLE (Google, Vulkan1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver-5.0.0)`, backend `(gl=egl-angle,angle=swiftshader)`, display type `ANGLE_SWIFTSHADER`. This is software rendering, not measured GPU acceleration or physical presentation.

Read-only metadata during the PG GREEN identifies the executing host/context: AMD A8-3850,4logical/available CPUs, affinity0–3, kernel-visible RAM7,263,068,160bytes, available3,100,250,112bytes, Linux7.2.15-76070215-generic. Readable cgroup-v2 ancestry is incomplete and yields no finite observed quota; limits remain unknown, not unlimited. Driver/browser/runtime share this host; runtime uses `ERL_FLAGS='+S 4:4'`. The preserved local PostgreSQL endpoint is127.0.0.1:55476, dedicated partition`spec97_paid_response`; the [terminal pilot](issue-107-terminal-pilot.md) records the separately inventoried PostgreSQL18.6 container/caps. Database locks and scheduling remain real; game clock advancement is functional only. Unrelated persistent host activity remains; no slowdown cause is inferred.

The first local UTC stamp is2026-11-07T12:26:02Z. Earlier preparation start and phase attribution are unrecorded/unknown; an earlier approximate duration was withdrawn. Heavy-resource wait is distinct from repair time. Per-command execution times are retained above; complete setup, analysis/review/retry attribution and an equivalent alternative-method comparison are unavailable. No overall speedup or measured reduction in total resolution time is claimed.

## Remaining verification and limits

Final same-source timeline + capture repetitions each passed **10/10**, with the exact frozen command above: **51.5273s,67.0449s,74.4513s** command wall. Median67.0449s, range51.5273–74.4513s; no three-observation tail percentile or speedup claim. Production observer/selection source hashes remained unchanged through all three runs.

The affected Node batch was:

```sh
SNAKE_TIMELINE_COVERAGE=<private>/timeline-coverage.json SNAKE_OBSERVER_COVERAGE=<private>/observer-coverage.json env -u DISPLAY -u WAYLAND_DISPLAY node --test --test-concurrency=1 test/benchmark/snake_visible_timeline.test.mjs test/benchmark/snake_visible.test.mjs test/benchmark/snake_touch.test.mjs test/benchmark/snake_observer.test.mjs test/benchmark/snake_capture.test.mjs test/benchmark/snake_protocol.test.mjs test/benchmark/snake_probe_plan.test.mjs test/benchmark/browser_failure_workload.test.mjs
```

It passed34functional tests and failed1coverage hook in97.3536s. The focused timeline cases measured73/100code lines; the separate legacy suite measured70/100because its existing `SNAKE_VISIBLE_TIMELINE=1` mode was omitted. These failed/below-target measurements are retained. The correction used the existing flag, with no source/test weakening:

```sh
SNAKE_VISIBLE_TIMELINE=1 SNAKE_OBSERVER_COVERAGE=<private>/observer-timeline-enabled-coverage.json env -u DISPLAY -u WAYLAND_DISPLAY node --test --test-concurrency=1 test/benchmark/snake_visible.test.mjs
```

That command passed **3/3**,17.1499s, and measured **82/100code lines (82%)** for `deployment/benchmark/snake-visible.mjs`. This is Chromium V8 execution of the injected observer source, requiring all non-indentation characters on a code line to be covered; it is not Node-only runner coverage. The70%,73% and82% exports are distinct; no aggregate is invented. The passing affected controls include old attribution/lifecycle/visibility guards and two separate real touch boost edges qualifying both endpoints. The historical synthetic `unpaid` label means unchanged net score; its new-endpoint success is classification evidence, while only the real-PG bridge establishes actual payment. Eighteen observer code lines remain wholly/partly unmeasured under this strict line rule; branch, whole-client and combined-application coverage are not claimed.

After integration conflict resolution, the real-PG command containing `snake_paid_visible_semantics_test.exs`, `snake_finite_stop_journey_test.exs` and `snake_finite_close_wire_test.exs`, seed0/dedicated partition, passed **8/8**,16.9294s wall/13.5s ExUnit. This retains current0.5.2, saved versions and the exact terminal/privacy/financial controls. Test-environment `compile --warnings-as-errors` passed in2.2281s, `format --check-formatted` for the changed Elixir test passed in2.1464s, nine changed `.mjs` files passed `node --check`, and `git diff --check` passed. The real test alias also rebuilt the existing practice worker successfully. A final artifact-scope wording correction accurately identifies the additive observer and preserved old endpoint; it changes no assertion or behavior. No standalone TypeScript/lint runner is configured for these private `.mjs` changes.

`ecc:security-review` and `ecc:verification-loop` self-review found no introduced secret literal, new application route/credential flow, raw frame/identity export or financial/mechanics change. Existing socket/topic/ref/sequence correlation, personalized reader validation, finite timers/read budgets, private fixture directories and lifecycle guards remain. Full dependency/security audit was not rerun for an unchanged lockfile. The coordinator retains independent source/Standards/Spec review and integration acceptance.

Private0600logs, timings, actual proof artifacts, metadata, frozen source hashes and failed attempts are retained under0700 `/home/loldlm/.local/state/juegamuchachon/spec97-paid-response-pilot`. Evidence-index SHA256: `96420d63507de1286d07727e97227ff706d8ff27213d145e289ceedfe08aabfe`. The first local clock stamp12:26:02Z to evidence preservation12:49:10Z spans23m8s; this is a partial tracked wall window, not the whole task or complete phase attribution. The heavy lease was released after all actual checks exited; no service, existing PostgreSQL container/volume, cohort or frozen tree was removed.

Full observer bundle SHA256 with timeline opt-in, including reviewed parser/protocol/preferences/death-trace/draw-cost dependencies:

| Reader selection | SHA256 |
| --- | --- |
| `original-0.2.0` | `d753d09857c941c9d11bace2b37ac3bc068084163390285320ea3d97be6a9ec7` |
| `feedback-0.5.0` | `03893bf41ed538093baca632f4d06b0aaa7067612d659bdf4b2cbad29d0b3a30` |
| `feedback-0.5.1` | `495c30ee324c674a8f5ba910431de964e47c94a9a643bcb4eaf8bcf5c1e4139e` |
| `feedback-0.5.2` | `a2ed1cae93d88545cf04bebec9fd250c36eba4727a020ec9f483e596b3b800ee` |

Fresh matched native original/candidate Impulso evidence and all remaining quality/coverage gates remain outstanding; **#107quality29/31 remains failed**, #109 remains dependent. The selected pilot's whole acceptance, total-resolution improvement, final combined review/coverage, staging and physical-device results remain unproved. No readiness, release or main merge acceptance is claimed. Next: coordinator independently reviews/integrates this worker and selects the fresh matched native qualification under the unchanged limits.
