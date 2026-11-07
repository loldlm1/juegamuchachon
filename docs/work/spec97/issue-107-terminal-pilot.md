# Ticket 107: terminal-ordering lightweight pilot

This scoped slice implements the accepted [faster-verification amendment](../../plans/fast-verification-discussion.md) under #107/#97 and PR110. Original review baseline remains `e3fbde0dcb579cf3cadfff2155c006240542526c`; worker starts at integration `c93360b69d73459201ebcec9e2f51aa49dba682f`. `ecc:tdd-workflow` alone replaces delegated Matt TDD; extra checkpoint commits are not selected. Existing worktrees and historical failures are preserved.

## Frozen protocol before measurement

Import only `snake_finite_stop_journey_test.exs` from `f155560` before production edits. Run the unchanged integration Channel first. Expected RED: selected saved game 0.5.0 and explicit saved 0.2.0 both persist their finite ending and close normally but return `unavailable` instead of `finished` to the queued input. Independent running-unavailable and revoked-identity controls should pass. These saved 0.2 rules use the current runtime, not the original whole application.

Frozen command, unchanged for RED and three serial GREEN repeats:

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=_spec97_terminal_pilot bin/mix-local test test/juegamuchachon_web/snake_finite_stop_journey_test.exs --seed 107107
```

After confirming intended RED, port only the minimal Channel fix from `f155560`: authorize persisted terminal status after runtime unavailability, then reauthorize through the existing view before private delivery. Preserve unavailable for a persisted running match and revoked privacy. No release/profile, financial, client, dependency or capture machinery change.

Port the independent heldout `snake_finite_close_wire_test.exs` from `23c76a9` only if its source fixture is compatible, then run it separately against actual Phoenix socket callbacks and production JSON serializer. It characterizes finite close/topic removal/late input and finance preservation; it proves neither native TCP timing nor a historical rejection cause. Three repeat durations yield median/range only, no tail percentile. Whole-application coverage/native quality remain #109/#107 gates.

## Actual evidence

Executed on 2026-11-07 in `worker/spec97-issue107-terminal-pilot`, using an isolated worktree/application build and existing original-checkout dependency caches. The trusted `bin/mix-local` reads the existing private `.env.dev`; its values were not added to Git. No dependency, lockfile, profile, release, client, financial, configuration or capture source changed. The only production change is the exact historical Channel correction. Both test imports remain byte-identical to their declared sources.

### RED, correction and repeated GREEN

Before production edits, the frozen command executed both intended failures: the selected saved 0.5.0 and explicit saved 0.2.0 cases saved `pending_settlement`, delivered the canonical saved outcome and closed normally, but the queued input received `unavailable` rather than `finished`. Running-unavailable and revoked-identity controls passed. This is actual runtime RED, not broken setup. No dependency/test setup failure or tooling-repair cycle preceded it.

The minimal fix handles `:unavailable` through the existing terminal helper only after fresh authorization establishes an explicitly persisted terminal status. The existing runtime view authorizes again before private delivery. A persisted running match cannot use its synthetic interrupted view as a terminal decision; unavailable remains unavailable. The default unauthorized path remains intact. No further refactor was needed.

Every row below used seed **107107**, the same fixed command and the same imported test hash. GREEN rows use the same fixed production hashes. The first RED built the owned test application (158 files); the first GREEN recompiled two files, while the next two used the warm build. Total command wall time includes launcher, assets/test alias, startup and any compilation; ExUnit time is shown separately.

| Run | Actual result | ExUnit seconds | Total command wall seconds |
| --- | --- | ---: | ---: |
| Unchanged integration Channel RED | 2/4 PASS; two intended terminal-reply failures | 6.9 | 43.704 |
| Corrected Channel GREEN 1 | 4/4 PASS | 8.4 | 15.110 |
| Same source/command GREEN 2 | 4/4 PASS | 8.4 | 13.032 |
| Same source/command GREEN 3 | 4/4 PASS | 7.8 | 12.794 |

Three GREEN repetitions give ExUnit median **8.4s**, range **7.8–8.4s**, and command-wall median **13.032s**, range **12.794–15.110s**. Three observations do not establish tail percentiles. The compilation difference is retained rather than hidden.

| Guarantee | Executable test | Result/proof boundary |
| --- | --- | --- |
| Selected saved 0.5.0 queued input receives the freshly authorized saved ending | `snake_finite_stop_journey_test.exs`, selected case | RED then three GREEN; actual tick queued before actual Channel input |
| Saved0.2.0 conditions retain the same terminal guarantee | Same file, saved-original case | RED then three GREEN; explicit saved 0.2 contract on current runtime |
| Missing runtime with persisted running status stays unavailable | Same file, lost-runtime case | PASS in RED and every GREEN; Channel stays alive, no invented terminal push |
| Revoked identity receives no saved private terminal state | Same file, revoked case | PASS in RED and every GREEN; persisted ending exists but no private state is pushed |
| Finite closure removes the topic, with a bounded serialized late-input rejection and unchanged finances | `snake_finite_close_wire_test.exs` | Separate heldout characterization PASS; actual Phoenix callbacks and production JSON serializer |

### Heldout socket characterization and affected checks

The exact `23c76a9` fixture is compatible with current admission/runtime seams. Its independent command passed **1/1**, seed 107107, **4.8s ExUnit / 10.751s total**:

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=_spec97_terminal_pilot bin/mix-local test test/juegamuchachon_web/snake_finite_close_wire_test.exs --seed 107107
```

It verifies correlated valid-input ACK, duplicate-sequence rejection, saved finite outcome, ordinary terminal state and `phx_close`, no remaining joined topics, a successful heartbeat on the same socket and then the actual encoded `unmatched topic` rejection. The late input preserves wallets/operations/entries and the saved outcome; settlement remains exactly once with 20,000 gross = 3,000 fee + 17,000 pool minor. No synthetic stop/reply/transport state supplies the assertion. The unchanged fixture bounds each await to64 messages/one second. This is callback/serializer component evidence, **not native TCP/WebSocket handshake, native timing, a 300s quality run or the cause of a historical rejection**.

Affected real-PostgreSQL coverage passed **47/47**, seed 107107, **37.0s ExUnit / 65.812s total**:

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=_spec97_terminal_pilot bin/mix-local test \
  --cover --export-coverage spec97-terminal-passing --seed 107107 \
  test/juegamuchachon_web/snake_finite_stop_journey_test.exs \
  test/juegamuchachon_web/snake_finite_close_wire_test.exs \
  test/juegamuchachon_web/game_transport_test.exs \
  test/juegamuchachon/game_runtime_test.exs \
  test/juegamuchachon_web/game_integration_journey_test.exs \
  test/juegamuchachon_web/snake_recovery_journey_test.exs \
  test/juegamuchachon_web/game_diagnostics_test.exs
```

Only that passing current export contributes to the following source-line coverage. No historical export is imported. No-start `:cover.analyse(module, :calls, :line)` deduplicates positive source lines and treats a line covered if any call count is positive; generated line 0 is omitted. No coverage threshold was changed.

| Current module | Covered/source lines | Coverage | Uncovered source lines |
| --- | ---: | ---: | --- |
| GameChannel | 85/96 | 88.54% | 44,58,77,94,95,97,100,103,112,118,149 |
| Games (unchanged) | 61/68 | 89.71% | 21,41,115,148,165,193,198 |

These are affected-module line metrics, not branch/function or full-application coverage. Remaining lines include unselected fallback/error/diagnostic delivery paths. Whole-current-backend/client coverage remains #109's gate.

| Additional verification actually executed | Result | Total wall seconds |
| --- | --- | ---: |
| `ERL_FLAGS='+S 4:4' MIX_ENV=test bin/mix-local compile --warnings-as-errors` | PASS | 3.543 |
| `ERL_FLAGS='+S 4:4' MIX_ENV=dev bin/mix-local compile --warnings-as-errors` | PASS, owned development application built | 32.060 |
| `ERL_FLAGS='+S 4:4' MIX_ENV=test bin/mix-local format --check-formatted` | PASS, global | 5.444 |
| Passing-export no-start coverage analysis | PASS | 2.501 |
| `git diff --check`, exact-source comparison and scoped source/security review | PASS; no material finding | Review interval below |

`ecc:security-review` checked fresh authorization, private delivery after revocation, safe fixed reasons and absence of new financial mutations. `ecc:verification-loop` used the actual Elixir build/format/test/coverage commands. There is no standalone type/lint command applicable to this Elixir-only delta. Root retains the independent combined review; local review does not claim final PR readiness.

### Timing and execution environment

The first actual worker clock was **12:21:26 UTC**. Earlier instruction/source recovery and inspection elapsed time was not captured; the coordinator's 12:18:11 UTC recovery clock predates worker dispatch and cannot stand in for it. Therefore **complete task/resolution time is not known**. The measured interval from the first worker clock through the last required compile at 12:26:58.088 UTC is **332.088s**. Evidence preparation reached 12:27:44.296 UTC (**378.296s** since the first clock). All measured validation command wall times sum to **204.750s**; this is not total task time.

- Measured setup from first clock to RED launch: **44.526s**; prior setup remains unattributed.
- Actual RED execution: **43.704s**; RED completion to first GREEN launch: **26.160s**, covering analysis, the historical minimal port and skill review.
- Three GREEN commands: **40.937s** combined; separate heldout characterization: **10.751s**; affected coverage: **65.812s**. The table above preserves compilation/format/analysis costs.
- Scoped source/security review: 12:25:20.986–12:26:46.485 UTC, **85.499s elapsed**, overlapping running checks; do not add it to the command sum as separate exclusive work.
- Retries/setup repairs: **zero**. The two RED failures are intended product evidence. No diagnostic approach reached the 30-minute/two-repair limit.

The driver, Phoenix Channels and runtime share this Linux host/BEAM: AMD A8-3850 APU, 4 physical/4 logical CPUs, affinity0–3, `ERL_FLAGS='+S 4:4'`; kernel 7.2.15-76070215-generic x86_64; Erlang/OTP 28, ERTS 16.4.0.7; Elixir 1.20.5. Kernel-visible RAM is 7,263,068,160 bytes (6.76GiB); sampled available RAM 3,364,057,088 bytes and used swap 1,906,651,136 bytes. The readable cgroup hierarchy has no finite CPU/memory limit (CPU `max 100000`, effective cpuset 0–3; memory `max`). Initial load averages were 3.20/2.33/1.94. Existing unrelated persistent containers stayed running; this was a serialized owned-heavy window, not an otherwise idle host.

PostgreSQL 18.6 runs in the preserved local container at 127.0.0.1:55476, with configured 1 CPU/512 MiB memory/1 GiB memory+swap and no cpuset pin. Only partition `_spec97_terminal_pilot` was selected. Test fixtures control server simulation time; database locks and message scheduling remain real. No browser/server was launched; GPU acceleration/rendering backend is unmeasured and no browser-performance claim applies. Installed Node 24.16.0 was inventoried but did not execute product tests. These environment facts do not identify a historical slowdown cause.

The heavy lease was released immediately after all Mix/Elixir checks exited. Sandbox/runtime cleanup completed through the passing fixtures; the existing PostgreSQL container/volume, other worktrees and human-QA cohorts were preserved. No external issue/PR update, deployment, SMTP activation, credential reset or main merge was performed by this worker.

### Source and retained evidence

Private 0600 logs, timing JSON, frozen protocol, environment inventory, passing export and review notes remain under 0700 `/home/loldlm/.local/state/juegamuchachon/spec97-terminal-pilot`. Raw failed assertions contain disposable test-session data and stay outside Git; only bounded summaries/hashes appear here.

| Artifact | SHA256 |
| --- | --- |
| Unchanged Channel used for RED | `7ee88ade6976fd54f5d9e46e34057ced811634ba2f6d876a394176b755072ab0` |
| Corrected Channel, exact `f155560` bytes | `6c434ba2695cbb5e9abe861d84fe465d09035dd2323f742f4a4e2057c9712997` |
| Unchanged Games source | `f5161974b806033a80c3645e6e72d057a5a9178f985d9fe354165199ba7b04dc` |
| Terminal journey, exact `f155560` bytes | `af30237a181767eb42f0350d0aa72e311accd253cb7c1efadff63261fc0c3a1b` |
| Heldout socket fixture, exact `23c76a9` bytes | `249ccad32b798829f94b4ddf71b5a147743cc0fad0c092810afabb334eaa5e73` |
| Sole passing coverage export | `825234a4e686450e0a0e4f95eb4bc3c7a21495a70d0a361b754068f2c4a8a8aa` |
| Private evidence index (all command logs/source/timing hashes) | `63c40842d80aa8528ebd21e7bd44b9c87f38744e76e02644888fd3e05ad727f9` |

This pilot detects the selected critical terminal defect and passes its independent controls/heldout characterization without treating unavailable native evidence as PASS. It does not establish a total-resolution speedup: the complete historical/new task cost and an equivalent alternative-method comparison are unavailable. The same saved-version distinction, historical failures, resource/quality caps, fresh native Impulso original/candidate evidence, remaining #107 acceptance and #109/final combined review/coverage gates remain. Next: root independently reviews/integrates this scoped commit in PR110 and continues the approved pilot.
