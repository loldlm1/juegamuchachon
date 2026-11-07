# Choose the smallest adequate verification

Use this guide with the approved specification and its existing execution record. Matt coordinates scope and final Standards/Spec review; ECC is the sole RED/GREEN/refactor provider. Preserve saved game conditions, financial authority, privacy, coverage and applicable quality evidence. See [ADR0014](../adr/0014-layered-verification-and-execution-environments.md), the [historical faster-verification decisions](../plans/fast-verification-discussion.md) and the [final owner disposition](../plans/backend-only-phaser-amendment.md#final-owner-disposition). The handwritten Canvas client, old timing/envelope qualification and comparative Q9 speedup proof are retired. Backend diagnosis and future framework/game diagnosis use separate appropriate seams; no comparative speedup experiment is required for story closure.

## Identify the claim first

| Claim | Start here | What this cannot establish |
| --- | --- | --- |
| Game rules, deadline, earned/paid credit, exact result or settlement | Controlled server clock through real PostgreSQL HTTP/LiveView/Channel journeys | Native scheduling, rendering latency or sustained capacity |
| Queued calls, authorization, terminal replies and Channel closure | Deterministic actual-process ordering and real persisted journeys; framework socket characterization where needed | Cause of an earlier unjoined failure or actual network latency |
| Future-client controls/rendering, worker startup or mounted DOM | Short real-browser checks when that client boundary is selected; legacy Canvas is frozen | Physical display latency, actual phones or five-minute capacity |
| Optional incident reporting across navigation or response completion | Existing short HTTPS/browser cases loading the actual exported reporter | Durable incident storage, whole-game lifecycle or the cause of archived request failures |
| Geometry edge case inaccessible through a journey | Narrow invariant/numerical check with an independent oracle | Complete admission, financial or browser behavior |
| Sustained frame cadence, snapshot age or resource use | Existing native workload after cheaper checks pass | A speedup or cause without comparable environment/workload evidence |

Advancing the server clock integrates intervening physics ticks; it omits new intermediate inputs and native transport/render observations. Browser clocks and server clocks are separate. Do not accelerate a performance claim by changing its clock.

## Reusable local commands

Use the existing locked dependencies and trusted `bin/mix-local`; never source `.envrc` or print environment/credentials. A dedicated test partition isolates fixtures. Run heavy checks serially on a constrained host; choose the affected target before broadening.

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=_verification_local bin/mix-local test test/juegamuchachon_web/snake_finite_stop_journey_test.exs --seed 107107
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=_verification_local bin/mix-local test test/juegamuchachon_web/snake_finite_close_wire_test.exs --seed 107107
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=_verification_local bin/mix-local test test/juegamuchachon_web/snake_impulso_journey_test.exs --seed 107107
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=_verification_local bin/mix-local test test/juegamuchachon_web/snake_contact_journey_test.exs --seed 107107
```

The finite-stop journey queues a real tick before input and asserts the durable outcome, private terminal delivery and `finished` reply. Its running/unavailable and revoked-session controls prevent a convenient false pass. The separate wire case exercises Phoenix JSON socket callbacks, not native TCP. The contact journey's deadline case checks contact before same-instant food, independently of a candidate-generated parity fixture.

The paid-credit cases now run through the actual PostgreSQL/Channel runtime without launching a renderer:

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=_verification_local bin/mix-local test test/juegamuchachon_web/snake_paid_visible_semantics_test.exs --seed 107107
```

Three server cases retain saved0.2.0, saved0.5.0 and selected0.5.2 credit, movement, score, food, death and protection assertions. The original three Canvas bridges remain under `:legacy_canvas`, excluded by default. To inspect their opt-in selection without rendering, add `--only legacy_canvas --dry-run`; omit `--dry-run` only for explicitly selected legacy reference work. The default full backend suite excludes only that tag. Keep relevant pure practice/parity/protocol checks active.

Pure snapshot-age replay remains available without game rendering:

```sh
node --test test/benchmark/culebreo_age_window.test.mjs
node --test test/benchmark/culebreo_snapshot_replay.test.mjs
```

The [paid native pair](../work/spec97/issue-107-paid-native-result.md) and [snapshot replay](../work/spec97/issue-107-snapshot-replay-pilot.md) retain their original results and limits. Neither explains a historical stall or proves a current server performance fix. Legacy pixel/timeline cases and their failed native qualifications are references for future client work, not a reason to continue optimizing deprecated Canvas presentation.

## Diagnose server costs without rendering

Reuse these existing seams for a specific cost hypothesis before considering a longer workload. These are reproduction examples, not additional executed measurements. Serialize them after other heavy jobs and keep logs private:

```sh
umask 077
backend_cost_dir=$(mktemp -d /tmp/jm-backend-cost.XXXXXX)
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=_spec97_step_probe bin/mix-local test test/juegamuchachon/benchmarks/call_timing_test.exs:110 --seed 107107 --max-cases 1 >"$backend_cost_dir/session.txt" 2>&1
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=_spec97_step_probe bin/mix-local test test/juegamuchachon_web/snake_coiling_journey_test.exs --name-pattern 'direction 1, N6, boosted true, historical false, selected true' --seed 107107 --max-cases 1 >"$backend_cost_dir/coiling.txt" 2>&1
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=_spec97_step_probe bin/mix-local test test/juegamuchachon/games/snake_contact_test.exs:257 --seed 107107 --max-cases 1 >"$backend_cost_dir/contact.txt" 2>&1
```

The [Session timing case](../../test/juegamuchachon/benchmarks/call_timing_test.exs) verifies real nested advance/step telemetry under a controlled clock and historical0.1.0 profile; it is an instrumentation assertion. The selected0.5.2 [coiling journey](../../test/juegamuchachon_web/snake_coiling_journey_test.exs) emits actual full-advance mean/max in `COILING_OBSERVATION.advance_microseconds`, including queue/snapshot overhead. Its200 iterations include30ms sleeps, at least six seconds per selected case. The [contact component](../../test/juegamuchachon/games/snake_contact_test.exs) emits native `contact_us` for synthetic dense curves under a historical contract.

These measure different boundaries from scheduled tick `step_us`; controlled geometry/time, N6's120-food layout and different transport/subscriber load cannot reclassify the historical0.328ms qualification. They neither supply its missing native48/208 and119/528 geometry nor preserve its food≤40 workload. That qualification is retired by the owner; its failed observation and unknown cause remain history. These examples are optional backend diagnostic seams, not a requirement to rebuild the old qualification tooling.

## Short browser references

For browser request ownership, run the existing reporter tests before scheduling another match:

```sh
node --experimental-test-coverage --test-coverage-include=assets/js/game_diagnostics.ts --test assets/js/game_diagnostics.test.ts
env -u DISPLAY -u WAYLAND_DISPLAY node --test --test-concurrency=1 test/benchmark/browser_failure_browser.test.mjs
```

The browser cases use the real reporter with an owned HTTPS fixture: delayed accepted headers across disposal/navigation, and eight accepted responses whose bodies stay open until released. They caught two actual defects without game rendering or PostgreSQL. Keep raw cancellations and the strict same-request prior202 classification; a route name or another request's status cannot supply missing evidence. See the [navigation](../work/spec97/issue-107-incident-navigation.md) and [body-release](../work/spec97/issue-107-incident-body-release.md) counterexamples. The [30-second current-game example](../work/spec97/issue-107-short-current-browser.md) adds native admission, control, finality and finance, with its full-case failure and corrected-rerun gap retained; use it only when those broader claims are required.

For explicitly selected legacy mouse-button reference work, the retained actual-module browser case precedes a full application journey:

```sh
node --test assets/js/snake/controls.test.ts
env -u DISPLAY -u WAYLAND_DISPLAY node --test --test-concurrency=1 test/benchmark/snake_mouse.test.mjs
```

Keep both outside **release** and outside **acquisition** cases, held movement after reset/configuration, fresh-press recovery, remapped/disabled buttons and independent keyboard holds. The [held-out pilot](../work/spec97/issue-107-heldout-b1.md) initially missed acquisition boundaries despite passing its first cases and review. A small seam needs independent negative cases. Native-module proof covers client intent/DOM; use the existing persisted journeys for authoritative paid-credit claims. Reuse the scaffold's default browser launch. In this pilot, the installed headless browser worked while the normal executable metadata path was absent; do not force a different executable merely to obtain metadata.

## Record the executing environment

Run this read-only metadata command in the actual execution context before each measured command; keep output/logs private (`umask 077`). It reads no credentials, process command lines, machine identifiers or container environments:

```sh
node deployment/benchmark/verification-environment.mjs test-driver
```

The JSON records CPU model, logical/available CPUs and affinity, kernel-visible/available memory, readable cgroup-v2 ancestor constraints, kernel/Node version and observation time. Missing/incomplete constraints remain explicit. Kernel-visible RAM is not installed DIMM capacity. This process's information does not describe a separate browser/server/database container: record each actual role's host and limits separately. The existing workload's runtime/browser versions and viewport/DPR remain necessary. Collect actual renderer/acceleration from that browser; a PCI GPU name does not establish its use. Do not launch another browser merely to infer the first browser's backend.

Record source/workload revision, seeds, clocks, concurrency/load observations, setup and warm/cold state. Preserve separate baselines when moving to stronger hardware; neither a faster host nor host identity alone establishes a software fix. No existing absolute cap changes automatically.

## Keep the investigation productive

Write the hypothesis, smallest differentiating check and expected outcome before a diagnostic repair. After 30 minutes or two consecutive tooling-repair cycles without new product evidence, record what was learned and continue through a smaller adequate approach. The budget follows the investigation across agents. Preserve historical failures and useful primitives; finishing abandoned capture infrastructure is not a prerequisite.

The retired pilot used three serial repetitions, phase timing and total-time comparison; its misses and unproved speedup remain recorded. Do not require that experiment for future work. Select targeted backend checks or actual framework/game checks according to the issue, record the executing hardware when timing matters, and retain independent negative cases. Unavailable evidence never becomes PASS.

Backend-only verification does not launch the deprecated game renderer. Server sustained timing/capacity claims still require matching actual-runtime workloads after cheaper checks pass; controlled-clock functional tests cannot certify them. Future-client full-duration native checks belong at approved milestones and before acceptance of sustained client claims. Future games select their own workloads/durations and targets. Keep local verification separate from combined frontend/backend staging and actual-device acceptance.
