# Specification 46 execution record

| Field | Current state |
| --- | --- |
| Objective and selected scope | Implement [spec #46](https://github.com/loldlm1/juegamuchachon/issues/46) and all [13 tickets #47–#59](../tickets/snake-primitive/README.md) on one integration branch. Snake primitive 0.1.0, narrow game integration, whole funding/entries, independent settings/statistics, controls, local Práctica and recovery. Final art, formal 60-FPS/latency optimization, future refinement story, native apps and real cash remain excluded. |
| Approved decisions | Owner-approved [specification](../specs/snake-primitive.md), [discussion](../plans/game-experience-discussion.md), glossary, ADRs 0009–0011 and [game standard](../agents/games.md). The owner approved the 13-ticket breakdown and confirmed PostgreSQL-backed authenticated HTTP/LiveView/Channel journeys with controlled time/randomness, focused desktop/mobile browsers, and separate real twelve-player staging evidence. |
| Authorization | Owner explicitly invoked `mattpocock-skills:implement-spec` on 2026-11-03 under `/home/loldlm/.codex/workflow/execute.md`: routine task commits, local integration merges, task pushes, issue progress and one draft PR in `loldlm1/juegamuchachon` are authorized. ECC TDD replaces Matt TDD for every worker; extra checkpoint commits remain opt-in. Final main merge, release and staging/production deployment require separate authorization; previous spec27 staging/SMTP grants do not apply to this feature. |
| Review baseline | `main` at immutable `fca48744c6aab723843178d94300b40856eb6285`, captured at startup. Do not replace on resume. |
| Working pointers | Integration `spec/46-snake-primitive` in the main checkout; worker branches `worker/spec46-issue<N>` in `/tmp/jm-spec46-issue<N>`. No PR yet; create the single draft after first ticket integration. [Startup issue progress](https://github.com/loldlm1/juegamuchachon/issues/46#issuecomment-6614251678). Active workers: #47 and #48 at `/tmp/jm-spec46-issue47` and `/tmp/jm-spec46-issue48`. Live source/comment snapshots are outside the repo at `/tmp/juegamuchachon-spec46-source`; canonical tracker remains GitHub. |
| Phase | Initial frontier implementation (#47 and #48) under the installed execute contract. |
| Integration and validation evidence | Live #46/#47–#59 bodies, open states and all 17 native dependencies match the approved publication manifest; no comments or existing integration PR. Preserved existing planning changes and historical worktrees. Planning documents committed before worker branching. Local ticket-source blank EOF lines normalized for Git whitespace checks; original approved hashes retained as `approved_source_sha256` in the manifest, published bodies unchanged. Baseline `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_baseline bin/mix-local test --cover` running; results pending. Local and remote main match the immutable baseline; GitHub confirms prior PR45 merged at that SHA, so its old waiting record is historical. |
| Blockers | No current implementation blocker. Required future twelve-player staging artifact/acceptance needs separate bounded operational authorization after the candidate and review packet are concrete; it will block readiness until verified. |
| Amendment | None. |
| Next action | Implement unblocked #47 and #48 in isolated worktrees with ECC RED/GREEN evidence, then independently integrate and verify each prerequisite before starting dependent tickets. |

## Ticket state

A prerequisite unlocks dependents only after integration and required acceptance pass. Keep issues open until the integration PR's completion event. The coordinator alone updates shared GitHub progress.

| Ticket | State | Integration and evidence |
| --- | --- | --- |
| #47 | Initial frontier | Preserve fixture journey and expose explicit game/profile decisions. |
| #48 | Initial frontier | Whole funding/entries with historic fractional preservation. |
| #49 | Blocked by #47 | Complete isolated real snake duel. |
| #50 | Blocked by #49 | All supported rosters, adaptive prizes and ties. |
| #51 | Blocked by #49 | Earned-mass boost. |
| #52 | Blocked by #49 | Boundary comeback and food accounting. |
| #53 | Blocked by #51, #52 | Fair body/head contacts. |
| #54 | Blocked by #51 | Device-local desktop/touch controls. |
| #55 | Blocked by #51, #52 | Reconnect and untrusted inputs. |
| #56 | Blocked by #53, #54 | Browser-local Práctica. |
| #57 | Blocked by #48, #50 | Independent per-game operation/statistics. |
| #58 | Blocked by #55, #57 | Update/failure recovery and history. |
| #59 | Blocked by #56, #58 | Assembled real-game staging acceptance. |
