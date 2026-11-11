# Spec 117 final-review lobby correction

Scope: the lower-capacity early-start finding in the [final story review](final-story-review.md), under [T05](../../tickets/pixi-puzzle-game-adaptations/05-rebulu-room-operations.md) and the [approved specification](../../specs/pixi-puzzle-game-adaptations.md). Immutable original review baseline: `fd99041df35790d87107f0240b1e9cd1f1a6a899`. Worker: `worker/spec117-final-lobby`; merged the coordinator's frozen integration tip `2b102c75edaa1a96c163255953ba2bbac7771ea8` before implementation and GREEN verification. Shared record, manifest, GitHub and PR129 remain coordinator-owned.

## Behavior and tests

The puzzle arm of `Rooms.reconcile_active_locked/2` now requires exactly six connected participants for the unready early-start shortcut. Configured capacities two through five retain the sixty-second countdown unless every retained participant is connected and Listo. The legacy arm, saved conditions, runtime birth, entry commitment and release paths are unchanged.

`test/juegamuchachon_web/puzzle_room_start_test.exs` uses existing real puzzle runtimes, PostgreSQL, MFA-authorized capacity configuration and controlled server clocks for both Rebulú and ¡Qué Bolas!:

- Each configured capacity 2–5 remains waiting with reserved entries and zero commitment operations through 59 seconds, then starts at the exact 60-second deadline.
- Each configured capacity 2–5 starts immediately only after the last retained participant becomes Listo.
- Six connected unready participants still start immediately.
- Deadline start excludes an expired connection and releases a pending reservation whose connection lease still extends beyond the deadline. Only the two live participants commit.
- Repeated ticks create one match and one commitment per participant; started disconnect preserves the frozen roster, balances and saved capacity/entry/fee conditions.

## TDD evidence

ECC `tdd-workflow` was the sole implementation cycle, explicitly replacing delegated Matt TDD. No nested orchestration or extra checkpoint commits. Two preparatory runs exposed a missing test `Repo` alias and an incorrect test-only incoming-headroom expectation; both are retained privately and excluded from the final RED evidence.

Final unchanged-production RED:

```sh
ERL_FLAGS='+S 4:4' MIX_ENV=test MIX_TEST_PARTITION=_spec117_final_lobby \
 bin/mix-local test test/juegamuchachon_web/puzzle_room_start_test.exs --seed 117122
```

Actual result: **4/20 PASS, 16 intended failures, 39.3s**. All sixteen failures assert `waiting` but observe `running` immediately after connecting the configured 2–5 unready roster, across both games. The four six-player/deadline controls pass. Only afterward was the single production predicate changed from `count == room.max_players` to `count == 6`.

GREEN, including the same twenty regressions and existing saved-fixture, lease, exact-finance, roster and actual-process race checks:

```sh
ERL_FLAGS='+S 4:4' MIX_ENV=test MIX_TEST_PARTITION=_spec117_final_lobby \
 bin/mix-local test test/juegamuchachon_web/puzzle_room_start_test.exs \
 test/juegamuchachon/rooms_test.exs \
 test/juegamuchachon/rooms_readiness_test.exs \
 test/juegamuchachon/rooms_quote_integrity_test.exs \
 test/juegamuchachon_web/rebulu_room_operations_test.exs \
 test/juegamuchachon_web/rebulu_room_concurrency_test.exs \
 test/juegamuchachon_web/bolas_combined_rooms_test.exs \
 --seed 117122 --cover --export-coverage spec117-final-lobby-green
```

Actual result: **83/83 PASS, 100.7s**. No further production refactor was necessary.

## Current coverage and verification

The successful export independently measures the entire changed executable module `Juegamuchachon.Rooms`: **412/470 executable source lines = 87.66%**. Analysis excludes generated line0 and deduplicates source lines, counting a line covered when any entry has a positive hit. This is a single current-source export, not changed-line, application, branch/function coverage or a stale-source union. Before/after source hashes match; loaded BEAM source matches manifest SHA256 **`849898dc7e45ee3aba17c695b9fcb10857af3da98bc52481a10d3b2b6e41d980`**.

The private `coverage-current.json` retains covered/uncovered line sets and that exact source hash. Its 58 uncovered lines include saved-Snake offer wrappers, read delegates, exceptional admission/session/connection/conflict paths, connection reset, incompatible-offer cancellation and runtime-birth refusal. They remain explicit gaps; the selected lower-capacity, readiness, six-connected, deadline and once-only entry guarantees pass. No broader coverage campaign was needed.

All substantial build copying, compilation, testing and coverage analysis used the coordinator's `verification.lock`. This worktree has a real isolated `_build` copied with `cp -a --reflink=auto` from the root build; dependencies use the prepared read-only symlinks. Trusted `bin/mix-local` alone reads the ignored private root `.env.dev` through its established symlink. No credential values were read directly, copied or printed. Private logs, coverage helper/report and executing-driver metadata are under `/home/loldlm/.local/state/juegamuchachon/spec117/final-lobby/` (directory0700/files0600); test PostgreSQL partition `_spec117_final_lobby`, Erlang `+S 4:4`.

ECC security review confirmed that distinct server-owned connected participation, session/lease eligibility, the aggregate transaction gate, wallet locking, runtime-birth validation, frozen conditions and once-only ledger writes retain their existing boundaries. The scoped secret-pattern scan found **0 findings**. ECC verification-loop checks include successful test compilation with `--warnings-as-errors`, scoped Elixir formatting and diff validation. Backend-only scope introduces no frontend type/build changes or dependencies.

The merged-tip GREEN is local functional evidence. No browser, wall-clock sixty-second wait, full application suite, sustained performance/physical-device certification, external issue/PR update, main merge, release, deployment or hosted preview ran. The coordinator retains final integration, affected Standards/Spec review and owner-QA readiness decisions for PR129.
