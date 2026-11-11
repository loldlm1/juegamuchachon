# Spec 117 final story review

All twelve selected tickets, including the approved T12/#130 amendment, were reviewed at `4ff3e304bcb1d7d77f838edfc5629c7c5e56fa04` against the immutable original baseline `fd99041df35790d87107f0240b1e9cd1f1a6a899`. Two fresh independent native project Pixi engineers at `xhigh` reviewed the whole diff, read-only. Actual session metadata confirms current `gpt-6.1-sol` and effective `xhigh`: Standards thread `01a1c807-235a-7440-b704-35dfc7a112f3`, Spec thread `01a1c807-5cd3-7510-a234-79a6b6ea0c1a`. The axes remain separate. These are the initial findings; focused fixes and their subsequent review will be appended below.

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

Both use ECC as the sole RED/GREEN/refactor provider. Shared execution record, integration and GitHub updates remain coordinator-owned. Owner QA is blocked until corrections, affected checks and review pass. No final main merge, release, deployment or hosted preview is authorized.
