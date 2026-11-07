# Choose the smallest adequate verification

Use this guide with the approved specification and its existing execution record. Matt coordinates scope and final Standards/Spec review; ECC is the sole RED/GREEN/refactor provider. Preserve saved game conditions, financial authority, privacy, coverage and required quality evidence. See [ADR0014](../adr/0014-layered-verification-and-execution-environments.md) and the [approved amendment](../plans/fast-verification-discussion.md).

## Identify the claim first

| Claim | Start here | What this cannot establish |
| --- | --- | --- |
| Game rules, deadline, earned/paid credit, exact result or settlement | Controlled server clock through real PostgreSQL HTTP/LiveView/Channel journeys | Native scheduling, rendering latency or sustained capacity |
| Queued calls, authorization, terminal replies and Channel closure | Deterministic actual-process ordering and real persisted journeys; framework socket characterization where needed | Cause of an earlier unjoined failure or actual network latency |
| Controls, Canvas pixels, worker startup or mounted DOM | Short real-browser checks using the actual implementation | Physical display latency, actual phones or five-minute capacity |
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

The reviewed #107 observer candidate additionally supplies the paid-runtime/Canvas bridge and pure snapshot-age replay below; run them from the candidate revision containing those files, not from an older integration that lacks them:

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=_verification_local bin/mix-local test test/juegamuchachon_web/snake_paid_visible_semantics_test.exs --seed 107107
env -u DISPLAY -u WAYLAND_DISPLAY node --test --test-concurrency=1 test/benchmark/snake_visible_timeline.test.mjs
node --test test/benchmark/culebreo_age_window.test.mjs
node --test test/benchmark/culebreo_snapshot_replay.test.mjs
```

The bridge verifies actual paid credit and runtime motion before rendering. A client-only flag is insufficient. Retain the old response endpoint separately; the owner-approved new endpoint requires fresh matched native qualification in addition to functional checks. The [completed pair](../work/spec97/issue-107-paid-native-result.md) retains the selected endpoint result and its overall quality failures. The [recorded snapshot replay](../work/spec97/issue-107-snapshot-replay-pilot.md) checks the retained first peer age crossing against archived numeric evidence; the existing age tests cover additional classification/retention boundaries. Neither explains a historical game stall or replaces native quality evidence.

For browser request ownership, run the existing reporter tests before scheduling another match:

```sh
node --experimental-test-coverage --test-coverage-include=assets/js/game_diagnostics.ts --test assets/js/game_diagnostics.test.ts
env -u DISPLAY -u WAYLAND_DISPLAY node --test --test-concurrency=1 test/benchmark/browser_failure_browser.test.mjs
```

The browser cases use the real reporter with an owned HTTPS fixture: delayed accepted headers across disposal/navigation, and eight accepted responses whose bodies stay open until released. They caught two actual defects without game rendering or PostgreSQL. Keep raw cancellations and the strict same-request prior202 classification; a route name or another request's status cannot supply missing evidence. See the [navigation](../work/spec97/issue-107-incident-navigation.md) and [body-release](../work/spec97/issue-107-incident-body-release.md) counterexamples. The [30-second current-game example](../work/spec97/issue-107-short-current-browser.md) adds native admission, control, finality and finance, with its full-case failure and corrected-rerun gap retained; use it only when those broader claims are required.

For configured mouse-button ownership, use the actual-module native browser case before a full application journey:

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

For the pilot, repeat cheap checks three times serially under fixed conditions and report every run, median and range. Track setup, execution, analysis, review and retries as well as total time to verified resolution; label unrecorded intervals unknown. Compare equivalent claims and report independent cases, misses and false alarms. Fast execution alone does not demonstrate faster total resolution. Unavailable evidence never becomes PASS.

Full-duration native checks belong at the approved milestones and before acceptance of sustained claims, after cheaper checks pass. Future games select their own workloads/durations and targets. Keep local verification separate from combined frontend/backend staging and actual-device acceptance.
