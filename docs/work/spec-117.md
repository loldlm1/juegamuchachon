# Specification 117 execution record

| Field | Current state |
| --- | --- |
| Objective and selected scope | Implement [#117](https://github.com/loldlm1/juegamuchachon/issues/117) and all eleven approved native tickets [#118–#128](../tickets/pixi-puzzle-game-adaptations/README.md) on one integration branch. Rebulú first, then ¡Qué Bolas!; solo practice, authoritative finite competition, rooms/admin, live provisional standings, exact results/recovery/rankings and active Culebreo presentation retirement. Full standalone design/artwork upgrade and its subsequent application binding are later priorities. |
| Approved decisions | Owner accepted the [discussion](../plans/pixi-games-backend-discussion.md), [specification](../specs/pixi-puzzle-game-adaptations.md) and exact eleven-ticket/ten-edge package with "Looks great, go ahead!". Three-minute matches/minute stages, 60-second lobby, connected-only start, six-player ceiling, initial two rooms/game/four aggregate with bounded admin expansion, 100 test-chapita entry/15% adaptive payout, participant-only Neto provisional and browser-local solo practice. Original simple functional presentation; focused lightweight QA and bounded Pixi MCP trial. |
| Authorization | Owner explicitly invoked `mattpocock-skills:implement-spec` in the current conversation, selecting the installed hybrid contract at `/home/loldlm/.codex/workflow/execute.md`. Routine scoped commits, worker integration, branch pushes, progress updates and one draft PR are authorized in `loldlm1/juegamuchachon`. Final target merge, releases and deployment are not authorized. No deployment in any environment/hosted preview before the later reviewed-design/frontend/backend binding is finalized locally, and separate authorization afterward. ECC is the sole TDD provider; extra RED/GREEN checkpoint commits are not opted in. |
| Review baseline | Original `main` at immutable `fd99041df35790d87107f0240b1e9cd1f1a6a899`, captured before any implementation. Never replace on resume. |
| Working pointers | Integration `spec/117-pixi-puzzle-adaptations` in the original checkout. Initial functional frontier T01/#118 and T02/#119 now integrated; isolated coverage-closure worktree is active. Worker branches/worktrees are isolated beneath `/home/loldlm/.local/share/codex-worktrees/juegamuchachon/spec117/`. Read-only tracker snapshot/context: `/home/loldlm/.local/state/juegamuchachon/spec117/`. First functional merge `12a03ae645e6d101c07c5c1f7cd9fd5127b79764`; single [draft PR #129](https://github.com/loldlm1/juegamuchachon/pull/129), head `spec/117-pixi-puzzle-adaptations`, base `main`. Unrelated historical worktrees are preserved. |
| Phase | Both initial functional tickets are integrated as draft work. T01 named director [output inspection](spec117/director-output-review.md) passed for its functional presentation. A fresh isolated worker is closing required initial coverage evidence; T03 remains locked until that acceptance passes. |
| Integration and validation evidence | T01 worker `3b5672f`, independent merge `12a03ae`; T02 worker `6b2ebf8`, independent merge `576a970ed27e5d91f5189f168f6c22d6df67e95b`, EOF-only cleanup `99c433535abcaa36025c0e39a9388a9bbb3c1d8d`. Combined-source PostgreSQL45/45 (17.3s, `_spec117_m119`, seed119117), retained-helper/dispatcher Node98/98 (9.50s; measured retained modules97.25% lines), compile warnings-as-errors, assets.build, scoped format/JS parse/built bundle guards and immutable-baseline diff check pass. T01 Node15/15 (94.03% lines on its measured footprint) and earlier PostgreSQL12/12 also passed. Actual RED/GREEN/browser/provenance/MCP/compatibility evidence: [T01](spec117/issue-118.md), [T02](spec117/issue-119.md). Whole-app/shared/native-scene80% acceptance is not claimed. No sustained capacity, device, deployment or owner acceptance claimed. |
| Blockers | Required initial affected-module80% evidence remains open. Earlier source-scoped T02 exports cover most affected server modules above80%, but RoomController60.53% and unmeasured whole app/game bootstrap/native scene require focused current-source reconciliation. Changed-line95.24% does not substitute. Fresh `worker/spec117-coverage` owns closure; no external access or human answer is currently required. |
| Amendment | None. Preserve the agreed standalone-design/application-binding distinction and deployment gate. |
| Next action | Complete focused combined coverage closure, independently review/integrate its fixes/evidence and only then unlock T03/#120. Keep draft PR #129 and the existing [parent progress comment](https://github.com/loldlm1/juegamuchachon/issues/117#issuecomment-6749069778) current; remaining tickets and final combined review/checks are unfinished. |

## Execution conventions for this specification

- Every implementation/fix worker uses `ecc:tdd-workflow`, explicitly replacing the delegated Matt `tdd` call. No nested ECC orchestration or excluded ECC frontend/design skills. Use existing tests/runners and appropriate security/verification support.
- Each worker owns its ticket scope and ticket receipt under `docs/work/spec117/issue-<number>.md`; the coordinator owns this record, shared tracker/PR progress and publication manifests. Workers are not alone and preserve others' changes.
- Keep test/build/browser workloads small and serialize substantial jobs through the shared local lock `/home/loldlm/.local/state/juegamuchachon/spec117/verification.lock`. Use owned database partitions and browser ports. The trusted existing launcher may read the private ignored development configuration; never print/copy its values or touch owner/staging identities.
- Reuse isolated build caches/dependency sources where safe; do not share mutable build output between concurrent workers. Existing unrelated database volumes, processes and worktrees remain untouched.
- A dependency unlocks only after code is integrated and its required acceptance evidence passes. Issues remain OPEN until the expected PR completion event. No final merge is selected; a partial PR must not promise parent closure.
- Keep each ticket's actual intended RED, GREEN, meaningful coverage/gaps and short native/Pixi checks in its receipt. Controlled clocks prove rules, not sustained native capacity. Do not run a long legacy Canvas or comparative speed campaign.

## Ticket graph and current evidence

| Ticket | Dependencies | State and evidence |
| --- | --- | --- |
| T01 / #118 — Rebulú solo Práctica | None | Functional merge `12a03ae` from `3b5672f`; [receipt](spec117/issue-118.md). Named director output PASS; required combined coverage reconciliation pending, not an overall acceptance claim. |
| T02 / #119 — Culebreo retirement/history | None | Functional merge `576a970` from `6b2ebf8`, EOF-only cleanup `99c4335`; [receipt](spec117/issue-119.md). Independent functional/security review and focused combined checks pass; initial coverage acceptance remains open. |
| T03 / #120 — Rebulú timed practice | #118 | Waiting for integrated prerequisite. |
| T04 / #121 — Authoritative Rebulú/result | #120 | Waiting for integrated prerequisite. |
| T05 / #122 — Rebulú room operations | #121 | Waiting for integrated prerequisite. |
| T06 / #123 — Rebulú live standings | #122 | Waiting for integrated prerequisite. |
| T07 / #124 — Rebulú recovery/rankings | #123 | Waiting for integrated prerequisite. |
| T08 / #125 — ¡Qué Bolas! solo Práctica | #124 | Owner-selected Rebulú-first delivery gate. |
| T09 / #126 — ¡Qué Bolas! timed practice | #125 | Waiting for integrated prerequisite. |
| T10 / #127 — Authoritative ¡Qué Bolas!/result | #126 | Waiting for integrated prerequisite. |
| T11 / #128 — Combined journeys/handoff | #127, #119 | Waiting for integrated prerequisites. |
