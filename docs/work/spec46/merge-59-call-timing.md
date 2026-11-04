# #59 — independent Session call-timing acceptance

This accepts only the narrow call-timing subtask of
[ticket T13](../../tickets/snake-primitive/13-real-game-staging-acceptance.md),
under the approved specification's separate server-work measurement requirement.
It does not accept all of #59 or establish twelve-player staging acceptance.
Reviewed the approved specification, ticket, project instructions, current parent
record, installed hybrid execution contract and [worker evidence](issue-59-call-timing.md).
ECC security-review and verification-loop supplied the scoped review and checks.
No implementation correction was required.

## Revision and ownership

- Original immutable specification baseline:
  `fca48744c6aab723843178d94300b40856eb6285`.
- Clean integration before this merge: `7e76671` on `spec/46-snake-primitive`.
- Clean pushed worker: `worker/spec46-59-timing` at
  `6a922392d779472debf73035036f0e9b06804d1e`, persistent worktree
  `tmp/agent-worktrees/spec46-59-timing`.
- Independent no-ff merge: `cf6f1c52ad4c127d6c893214bf1d41dbff5f853f`.
  Its complete tracked tree equals the reviewed worker tree,
  `891c91248063c77e344186e4c60b8b071e466761`.
- The coordinator's shared `docs/work/spec-46.md` remains byte-identical to the
  prior integration. The coordinator owns shared record and GitHub updates.

The actual five-path task diff changes only Session, Collector, their focused
tests and worker evidence. It adds no dependency, caller, public route,
configuration, game clock, rules, input authority or financial behavior.
The parent's explicit entire-spec hybrid authorization covers these routine
local integration/evidence commits. No target/main merge, release, deployment,
SMTP, production or cash action occurred.

## Correctness, compatibility and security

The wrapper measures the existing Session handler body after the benchmark
gate and fixed source dispatch. `session_input_us`, `session_snapshot_us`,
`session_subscribe_us` and `session_advance_us` each describe that complete body,
including reply construction, accepted/rejected checks and ordinary exception
unwinding. The timer excludes its own final timing-event export.
`input_step_us` and `advance_step_us` measure the existing nested `step` calls;
their event-export cost is included in their enclosing full-handler duration.
These are elapsed wall durations, including possible scheduling/DB waiting,
not CPU measurements. The two step histograms are subsets of their enclosing
handler histograms; successful `outcome_save_us` is nested again. Never sum
overlapping measurements to estimate total work.

The source diff preserves stepping before input validation, including rejected
inputs, and preserves rates, sequence/shape checks, adapter input order and the
original five-second `GenServer.call`. Snapshot and subscribe still do not step.
Normal terminal persistence, later periodic broadcast/stop and unavailable
failure behavior retain the existing lifecycle. Both timers use `try/after`,
so a failed outcome save is observed while the ordinary exception still exits
the runtime; no valid outcome or financial decision is fabricated. An
untrappable kill cannot export a final observation.

The periodic `update_running_us`, `update_terminal_us`, `step_us`, cadence,
due-marker/lateness and `scheduled_updates` semantics are unchanged. Explicit
calls never increment the scheduled-update counter. Terminal DB readback can
bypass Session; broadcast-internal snapshot construction remains within the
periodic update rather than becoming an explicit snapshot-call sample.

The new handler measurements exclude Session mailbox wait, GameRuntime
authorization, Channel handling/queues, transport/RTT/ACK and browser drawing.
Initial launch, subsequent interruption/recovery and settlement are separate
work. These exclusions must remain explicit in the assembled #59 report.

Disabled calls perform the existing benchmark gate check and helper dispatch,
with no new timer reads, timing events, metadata or measurement closures.
The existing default-off test/staging gate still rejects production. Gate and
dispatch overhead was not microbenchmarked; no zero-overhead claim is made.
Enabled timings include the instrumentation costs disclosed above.

Only a native numeric duration and fixed atom source enter the two new events.
Collector maps six permitted cases to preallocated fixed histograms and ignores
unknown sources; it creates no source-derived atom, label or row. The existing
600-second window, two hashed cohort slots, numeric validation/buckets and
64-KiB private export bound remain unchanged. The reviewed source and fresh scan
found no new secret literal, raw input, user identity, SQL, dynamic atom,
debug logging, credential or high-cardinality label. Production denial,
12,000-observation constant storage/export size, invalid/overflow duration
rejection and prior periodic/Channel units are exercised by the Collector suite.

Inspected actual worker RED evidence: the six-test call suite reached real
authenticated 50-ms food progress and failed on missing histograms, **0/6**;
Collector was **4/5**, with the new histogram assertion failing. The first
terminal Channel assertion's 100-ms setup timeout remains separately disclosed,
not counted as business RED. The worker's later failed-save regression and
coverage supplement are included in the fresh merged run below. No existing
test, caller timeout, game duration, workload or assertion was weakened.

## Fresh independent verification

The primary #59 worker explicitly released a focused CPU window before this
run and received it back after these checks. All backend commands used
`bin/mix-local`, private `.env.dev`, Node **24.16.0**, `ERL_FLAGS='+S 4:4'` and
PostgreSQL `MIX_TEST_PARTITION=spec46_merge59_timing_20261104`. No raw `.envrc`
was executed. Logs and the scoped coverage reader persist under
`/home/loldlm/.codex/tmp/juegamuchachon-spec46/merge59-timing/`.

| Executed check | Actual result |
| --- | --- |
| `test` on call timing, Collector, original runtime metrics, game runtime, public snake contact/reconnect/recovery files with `--cover --export-coverage merge59-timing --seed 590590` | **43/43**, 60.9s suite, exit 0 (`focused-cover.log`). Real authenticated HTTP admission, LiveView readiness, Channel inputs, controlled game clock and PostgreSQL exercised. |
| Import that fresh actual cover export and enforce 80% for each changed module | Session **128/141 = 90.78%**; Collector **103/126 = 81.75%**, exit 0 (`module-coverage.log`). No worker coverage export is mixed into this independent result. |
| Test and development `compile --warnings-as-errors` | **PASS**, exit 0 (`compile-test.log`, `compile-dev.log`). Development compiled three files. |
| `format --check-formatted` | **PASS**, exit 0 (`format.log`). |
| Integrated `git diff --check`, exact worker-tree equality and unchanged coordinator record | **PASS**, exit 0. |
| Scoped security scan and manual changed-source review | **PASS**, no material finding (`security.log`, `reviewed-source.diff`). |

The original unmodified twelve-player public-contact catch-up completed in
**3,785,442 microseconds**, under the unchanged five-second caller. N2 was
**408,859 microseconds** and N3 **697,390 microseconds**. The new public call
tests retain due accepted/rejected simulation, no-step reads, normal persisted
outcome parity and pending-tick behavior, denied persistence and default-off
no-event behavior. Existing cadence, bounded delivery, rates, authorization,
match isolation, reconnect, recovery and ordinary financial settlement tests
also passed. Three sandbox client-disconnect errors appeared during teardown;
all assertions passed.

This is changed-module line coverage, not a full-project coverage percentage.
All new instrumentation executable lines are covered. Inherited gaps remain
Session connection-limit, short-interval and missing/unknown subscriber paths;
Collector invalid startup/UUID, stopped table, malformed/duplicate cohort and
actual export I/O paths. Branch coverage was not measured. No semantic
TypeScript or browser check is claimed for this backend-only diff; the actual
test alias rebuilt the existing private practice worker. No full backend or
asset release rebuild was needed for this narrow read-only instrumentation
acceptance; the primary #59 worker must run the final combined backend suite
once after this accepted tip and before its final image.

## Acceptance and remaining work

Local **call-timing subtask integration acceptance passes**. The main checkout
contains the accepted source and this evidence only; the primary #59 worker can
integrate it and complete the original workload/observer/operator/review packet.
Final combined verification/review, assembled immutable local image, complete
300-second local preflight and separately authorized twelve-active-player
staging evidence remain required. Target acceptance: **NOT PERFORMED**.
No formal FPS/latency target, full #59 or whole-spec readiness, final main merge
or issue closure is claimed.
