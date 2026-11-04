# #59: private Session call timing

Narrow measurement support within [ticket 13](../../tickets/snake-primitive/13-real-game-staging-acceptance.md)
and approved specification stories 112–113. Integration started from `7e76671`
(accepted game implementation `9c9a7fa` plus the coordinator's record update).
The immutable specification review baseline remains
`fca48744c6aab723843178d94300b40856eb6285`.

## Measurement contract

`Session` already calls `step` **before input validation**, so accepted and
rejected inputs can advance due simulation. Direct `:advance` also steps.
`:snapshot` and `:subscribe` build a snapshot without stepping. None of those
calls was represented by the existing periodic `:update` duration histograms.

The existing `jm-benchmark-metrics-v1` format gains six additive fixed
histograms; all durations use microseconds after the existing native-time
conversion. No old histogram, counter, bucket, unit or event is relabelled.

| Histogram | Timed work |
| --- | --- |
| `session_input_us` | Input handler body: step, rate/sequence/shape validation, adapter input when accepted, existing accepted/rejected event and reply construction. Includes rejected calls. |
| `input_step_us` | The input handler's existing `step`: adapter tick, finished check, terminal outcome construction and persistence when due. |
| `session_snapshot_us` | Explicit snapshot handler body and reply construction. |
| `session_subscribe_us` | Subscription checks, monitor/subscriber changes when applicable, snapshot and reply construction; denied subscription checks are included. |
| `session_advance_us` | Direct advance handler body: step, snapshot and reply construction. |
| `advance_step_us` | The direct advance handler's existing `step`, including terminal persistence when due. |

`input_step_us` is a **subset** of `session_input_us`; `advance_step_us` is a
subset of `session_advance_us`. Successful `outcome_save_us` is itself a subset
of the step that saved the outcome. Never sum nested histograms to estimate
work. A step observation counts an invocation, including when no simulation
tick is due; it does not count simulated ticks. Calls on an already terminal
Session can observe the existing no-op step. All are wall elapsed processing
durations, so they can include scheduler preemption or DB waiting, not pure CPU.

The full call timer starts after the private benchmark gate/source dispatch
and ends when the handler has constructed its result or unwinds an ordinary
exception. It includes nested step-event measurement overhead and existing
telemetry; it excludes its own final timing-event export. Step timers exclude
their own final event export. `try/after` records ordinary raised/throw/exit
failures, including a rejected outcome save; this does not change their
existing failure handling. Untrappable process kills cannot produce an event.

The old `update_running_us`, `update_terminal_us` and `step_us` still describe
only `handle_info(:tick)` work. The full update includes snapshot/broadcast and
rescheduling, with its step as a subset. Its `scheduled_updates` counter still
depends on the original due marker; manually delivered `:tick` messages retain
their old semantics. Calls never increment it. Historical periodic metrics
are therefore comparable as periodic-handler measurements, and remain partial
evidence of total Session work.

No new metric includes caller-side authorization, time in the Session mailbox,
Channel handling, Channel queues, serialization/transport outside the timed
handler, ACK delivery, RTT, browser drawing or initial Session launch. Terminal
call timing includes saving the outcome; subsequent tick broadcast/stop,
manager interruption/recovery and financial settlement are separate work.
An authenticated read served from the database after terminal persistence
bypasses Session and emits no Session call observation. Broadcast-internal
snapshot construction stays within the old update timer; it is not another
`session_snapshot_us` sample.

## Bounds, security and disabled path

Two private numeric telemetry events, `[:juegamuchachon, :game, :call]` and
`[:juegamuchachon, :game, :call_step]`, carry native `duration` and only a fixed
atom `source`. Collector maps four known call sources and two known step
sources to preallocated histograms. Unknown sources are ignored; invalid
numeric values use the existing bounded rejection counter. No source-derived
atoms, raw input, user identity, SQL or credentials enter these events.

The existing test/staging-only benchmark gate, default-off flag, required run
UUID, 600-second window, two hashed cohort slots, numeric buckets and private
64-KiB export bound remain. Production remains denied. The stress test emits
12,000 new timing observations without growing storage and keeps the exported
JSON below the existing byte bound.

Disabled calls check the existing `Benchmarks.enabled?` gate once and dispatch;
step dispatch receives the resulting boolean. They do not read a new wall
timer, construct timing metadata/closures or emit the new events. No disabled
path microbenchmark or claim of zero overhead is made. Enabled timings include
the disclosed instrumentation costs. Rates, validation order, simulation
cadence/math, caller's five-second timeout, saved game state/contracts and
financial authority are unchanged.

## TDD and verification

ECC `tdd-workflow` supplied the sole implementation cycle, replacing delegated
Matt TDD. No extra checkpoint series, dependencies or monitoring framework was
introduced. Tests use real PostgreSQL, authenticated HTTP admission, LiveView
room connections, authenticated Channel inputs, the existing controlled clock
and a permitted deterministic food/seed initializer. No fabricated server
outcome or mass selector is used.

The new call suite's intended RED reached actual 50-ms due snake simulation
before a scheduled tick, observed movement and one earned food point through
authenticated input (including invalid input), then failed for missing call
histograms. The six-test confirmation was **0/6**, exit 2. Its first draft also
hit the new terminal Channel assertion's default 100-ms assertion timeout;
the terminal test now uses the unchanged public five-second Session caller.
That assertion setup failure is not counted as intended RED. Collector RED
was **4/5**, exit 2, at the new fixed-source histogram assertion.

Initial GREEN was **13/13**, exit 0, for call timing, collector and original
runtime metrics. Later verification and exact scoped coverage are recorded
below. Logs and the scoped coverage reader are outside Git at
`/home/loldlm/.codex/tmp/juegamuchachon-spec46/issue59-timing/`.

Every backend command used `bin/mix-local`, Node **24.16.0**, `ERL_FLAGS='+S 4:4'`
and its own real PostgreSQL `MIX_TEST_PARTITION=spec4659timing`, with private
`.env.dev` loaded only by that runner.

| Actual command/check | Result | Raw evidence |
| --- | --- | --- |
| `test` on new call timing, collector, original runtime metrics, game runtime, public snake contact/reconnect/recovery files with `--cover --export-coverage issue59-timing --seed 59` | **42/42**, 61.2 s, exit 0 | `focused-cover.log` |
| Affected collector `test .../collector_test.exs --cover --export-coverage issue59-collector-bounds --seed 59` after adding overflow/invalid-number regression | **6/6**, 0.9 s, exit 0 | `collector-bounds-cover.log` |
| `MIX_ENV=test ... run --no-start .../module-coverage.exs`, importing both actual exports and enforcing 80% for each changed module | Session **128/141 = 90.78%**; Collector **103/126 = 81.75%**; exit 0 | `module-coverage.log` and reader |
| `MIX_ENV=test ... compile --warnings-as-errors` | PASS, exit 0 | `compile.log` |
| `... format --check-formatted` | PASS, exit 0 | `format.log` |
| `git diff --check`, source diff/security review | PASS; no new secret, input-authority, financial, SQL, unbounded-source or public-route finding | Reviewed changed Session/Collector source |

The original **unmodified N12** public contact catch-up completed in
**4,206,565 µs** under its unchanged five-second caller in the covered run
(N2 407,546 µs; N3 702,232 µs). No existing caller, game duration, workload,
assertion or test was raised, chunked, skipped or weakened. This is local
regression evidence; it does not establish staging capacity or latency.

Scoped coverage initially found Collector **77.78%**, below the selected
80% minimum. The additional public-telemetry regression proves upper duration
acceptance/overflow denial, invalid periodic numeric rejection and retained
Channel units; its measured union brings Collector to **81.75%**. This is
changed-module line coverage, not a full-project coverage result. All new
instrumentation executable lines are covered. Remaining inherited gaps include
Session subscription-limit/short-interval/unknown-monitor/vanished-recipient
branches and Collector invalid UUID/startup, stopped-table rescue,
duplicate/malformed cohort and actual export I/O paths. Branch coverage was
not measured. No threshold was changed. The focused run logged two sandbox
client-disconnect errors at teardown while all assertions passed.

| Guarantee | Evidence target |
| --- | --- |
| Accepted and rejected authenticated inputs record due real work without creating a periodic update | `call_timing_test.exs`, real Channel/clock/food journey |
| Snapshot/subscribe do not advance; advance records its two nested costs | `call_timing_test.exs`, public `GameRuntime` reads/advance |
| Normal call terminal outcomes equal the ordinary adapter's outcome and are saved once; the pending tick retains broadcast/stop metrics | `call_timing_test.exs`, input and advance cases |
| Denied terminal persistence is timed while returning existing unavailable failure and saving no outcome | `call_timing_test.exs`, existing `Games.interrupted` authority boundary |
| Disabled capture preserves actual snake state and emits no new timing events | `call_timing_test.exs` |
| Fixed numeric conversion, source bounds, storage/export bounds and old periodic counts hold | `collector_test.exs`, including 12,000 new observations |
| Existing cadence/lateness, bounded delivery, runtime outcomes/rates/isolation, contact, reconnect and recovery remain | Original focused public/runtime targets |

Full combined backend/client/operator verification, final assembled image and
real twelve-active-player target measurement remain the primary #59 worker's
and coordinator's work. This report establishes no target acceptance or #59
readiness. No target was accessed or changed.
