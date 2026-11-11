# Spec 117 final story review

All twelve selected tickets, including the approved T12/#130 amendment, were reviewed at `4ff3e304bcb1d7d77f838edfc5629c7c5e56fa04` against the immutable original baseline `fd99041df35790d87107f0240b1e9cd1f1a6a899`. Two fresh independent native project Pixi engineers at `xhigh` reviewed the whole diff, read-only. Actual session metadata confirms current `gpt-6.1-sol` and effective `xhigh`: Standards thread `01a1c807-235a-7440-b704-35dfc7a112f3`, Spec thread `01a1c807-5cd3-7510-a234-79a6b6ea0c1a`. The axes remain separate. The initial findings are preserved below, followed by the integrated corrections and affected recheck.

## Standards

Two documented breaches and one optional heuristic:

- **P2 — Per-game Práctica closure bypassed.** The puzzle branches in `Catalog.available?/2` consult global `Settings.practice_enabled` but omit persisted `GameSettings.practice_enabled`. This violates the reused admission and independent configuration rules in `docs/agents/games.md` and ADR0009. Honor both switches while preserving authenticated, unverified practice eligibility. Browser-local practice must remain independent of competitive capability and runtime flags.
- **P2 — Administrator availability statements are false.** The room-settings and administrator catalog templates recognize staging/Culebreo but classify both integrated puzzles as “No disponible.” Room-settings help says only Rebulú is integrated; the staging README similarly calls ¡Qué Bolas! unavailable. The identity skill requires honest state. Recognize the actual puzzle identities and use per-mode `Catalog.available?/2` gates, including competitive capability, global/per-game modes and runtime. Do not claim unconditional availability.
- **P3 — Optional Duplicated Code heuristic.** The two versioned `competitive.ts` clients duplicate socket/authentication/cancellation logic, including the 204/404/unknown response mapping. A shared transport helper could reduce future drift. This is a Fowler heuristic, not a documented violation or current correctness defect. The coordinator defers this refactor to preserve the current versioned clients and keep corrections proportional.

## Spec

Three incorrect approved requirements; no separate scope creep:

1. **Independent settings:** spec line17, “Keep per-game settings independent,” and T11's independent releases/settings/saved terms requirement are violated when per-game practice closure remains bypassable through discovery and direct routes.
2. **Early start only with six connected or everyone ready:** T05 line13 says “six connected players start regardless of Listo”; spec line180 permits all retained players connected and ready, or six connected, before the deadline. `Rooms.reconcile_active_locked/2` instead compares the connected count with configurable `room.max_players` (2–6). A full two-seat room therefore commits unready entries before 60 seconds. No approved lower-capacity exception was found; the displayed six-player/60-second policy also disagrees.
3. **Honest availability:** spec line35 requires “game availability and enabled modes reported honestly.” Both integrated puzzle games are mislabeled unavailable in administrator presentation, alongside stale only-Rebulú help.

Standards: two required P2 findings and one optional P3 heuristic; worst required severity P2. Spec: three required behavior gaps, including premature entry commitment. No cross-axis ranking.

## Correction ownership

- `worker/spec117-final-catalog`: independent practice gates, truthful administrator states/help, focused persisted HTTP/render tests and current coverage.
- `worker/spec117-final-lobby`: puzzle early-start threshold, persisted lower-capacity/readiness/deadline tests and current coverage.

Both use ECC as the sole RED/GREEN/refactor provider. Shared execution record, integration and GitHub updates remain coordinator-owned. Owner QA was held until corrections, affected checks and review passed; that gate is now satisfied below. No final main merge, release, deployment or hosted preview is authorized.

## Integrated corrections and canonical checks

Both clean worker candidates were merged on the same integration branch: lobby `b858c08521112034dfedbc68ae56fad2245b1d1c` and practice/admin `13fa62e0ff5a7adf24cb60f063abfeae74ad429b`. Their [lobby receipt](final-lobby-fix.md) and [practice/admin receipt](final-catalog-fixes.md) preserve actual intended RED, failed setup/fix attempts separately, final83/83 and47/47 GREEN, merged-tip8/8 and explicit source/coverage gaps.

On frozen `de6404b50b0078129dd9e9cca127b3fe8921b390`, the coordinator's actual canonical integrated run passed **28/28 new persisted regressions**, test and development compilation with `--warnings-as-errors`, six-file formatting and diff checks. Seed117117, max-cases1, owned `_spec117_final_integrated` PostgreSQL partition, Erlang `+S 4:4`, shared verification lock. Tests took61.356s; compilation8.954s/9.154s and formatting4.002s are execution observations, not performance qualification. All five commands exited0. No browser or new native campaign ran.

The coordinator independently verified current source digests and disjoint covered/uncovered line sets: Catalog25/25(100%), AdminRoomSettingsHTML88/99(88.89%), AdminLive32/34(94.12%), Rooms412/470(87.66%). No stale-source union, branch/function or whole-application/native coverage is claimed. Template compiler and retained legacy/error-path gaps remain explicit. Narrow credential-pattern scan of315 changed text files found0 findings; this is not a vulnerability audit. Scoped security review preserves authenticated admission, server-owned leases/readiness, transactional wallet locks, once-only commitments, escaped administrator content and private authoritative state. No new dependencies, credentials, input surface or financial format was introduced.

Exactly four server modules now differ from T11's executed63b5935 source. Game JS/CSS/assets/dependencies are unchanged, so earlier client/build evidence remains qualified and reusable. T11's226-file equality remains point-in-time evidence; no current whole-tree equality or new native proof is claimed. Strict TypeScript remains unavailable locally (PATH and local binary rechecked); no TS changed. Prior assets build passes apply to unchanged build/client sources. GitHub reports no PR checks on PR129.

## Standards — affected recheck

**PASS for the affected repairs at `de6404b`.** No documented-standard violations or introduced regressions found. The immutable `fd99041` baseline remains unchanged; `4ff3e30` served only to locate repair hunks.

The earlier required findings are resolved:

- `Catalog.available?/2` now honors global and independent per-game switches while preserving signed-in, unverified browser-local practice when competitive capabilities/runtime are disabled. This follows ADR0004, ADR0008 and ADR0009.
- Both administrator pages report actual mode availability. The selected-game banner uses catalog gates; Bolas settings have their supported rule label; LiveView refresh assigns availability booleans so persisted changes trigger rendering. Spanish state/help text preserves the identity skill's truthful-availability and simulated-credit requirements.
- Lobby starts require six connected players for the unready shortcut. Lower capacities retain readiness/deadline behavior; runtime-birth validation, frozen conditions and once-only financial paths remain intact.

Optional smells: no new actionable smell identified in these repairs. Previously deferred transport duplication remains optional.

Root receipts report28/28 regressions, test/dev warnings-as-errors compilation, formatting and diff PASS. Current coverage is87.66%/100%/88.89%/94.12% with documented legacy/error/template gaps. This was read-only source/evidence review; no tests, browser/MCP workload or file changes. Client assets/dependencies remain unchanged; no new native performance/device evidence. Owner QA remains pending.

Actual independent native project Pixi engineer/current `gpt-6.1-sol`/effective `xhigh`: thread `01a1c828-b09c-7cf2-af9d-d7bc0626983e`, verified from session metadata.

## Spec — affected recheck

No missing/partial requirement, unrequested behavior, or implemented-but-wrong requirement remains in the affected repairs at `de6404b`. Original baseline remains `fd99041`; `4ff3e30` was only the repair locator.

- **Independent practice:** fulfills spec line17, “Keep per-game settings independent.” Both direct GET and launch POST use global plus persisted per-game gates. Closing one practice preserves the other; signed-in unverified eligibility and operation with competitive capability/runtime disabled remain intact.
- **Honest administration:** fulfills spec line35, “game availability and enabled modes reported honestly.” Both admin pages identify both puzzles and report effective competition/practice gates. Selected-game status, runtime/capability closures, connected refresh and the Bolas rules selector are covered.
- **Lobby:** fulfills T05 line13, “six connected players start regardless of Listo,” and spec line180's readiness/deadline conditions. Configured2–5 unready rooms wait until the deadline; complete readiness starts early; six connected starts immediately. Pending reservations cannot prolong the deadline. Connected-only commitment, reservation release, frozen terms and once-only starts remain preserved. The legacy branch is unchanged.

Coordinator results are complete:28/28 focused tests, test/dev warnings-as-errors compilation, formatting and diff PASS. Current coverage87.66%/100%/88.89%/94.12% retains legacy/exceptional gaps; HEEx line coverage does not establish every template branch. This review made no changes or runtime checks. Earlier native proof retains its bounded scope; owner QA remains pending and full-duration native, sustained capacity and physical devices remain unmeasured. No Spec blocker to owner QA.

Actual independent native project Pixi engineer/current `gpt-6.1-sol`/effective `xhigh`: thread `01a1c828-eb17-7e52-a59b-043be282de3a`, verified from session metadata.

Standards: zero required findings remaining; one previously deferred optional transport heuristic. Spec: zero required gaps remaining. Owner local QA is next. This does not authorize final main merge, release or deployment.

## Owner acceptance and authorized delivery

After the review/QA handoff, the owner confirmed successful manual QA and explicitly selected squash-merging PR129 into main and syncing the story. [Acceptance and merge-grant record](https://github.com/loldlm1/juegamuchachon/pull/129#issuecomment-6784362965). Accepted source08379ee remains unchanged; this update only records acceptance. GitHub PR129 owns actual merge/closure evidence. No new runtime tests, performance/device proof, release, deployment or hosted preview is claimed or authorized.
