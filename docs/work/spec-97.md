# Specification 97 execution record

| Field | Current state |
| --- | --- |
| Objective and selected scope | Implement [specification #97](https://github.com/loldlm1/juegamuchachon/issues/97) through all twelve approved [tickets #98–#109](../tickets/backend-alignment/README.md): current-product backend contracts, necessary browser gameplay/minimal UI, measured Enroscamiento/Impulso refinement, independent-version compatibility and a working frontend handoff. Full visual integration, real payments, backend-only staging deployment and physical/combined-target acceptance are excluded from this execution phase. |
| Approved decisions | Owner confirmed the fifteen-question [brief](../plans/backend-alignment-discussion.md), selected/published the [specification](../specs/backend-alignment-and-culebreo-tuning.md), confirmed PostgreSQL HTTP/LiveView/Channel + browser + narrow-geometry test seams, and approved the twelve-ticket graph with “Looks really good.” [Publication verification](../tickets/backend-alignment/publication-verification.json) and [manifest](../tickets/backend-alignment/manifest.json) retain source hashes, all170 story owners and thirteen native edges. Use1point/500ms as the first Impulso experiment, not a prevalidated final balance; derive quality budgets from the actual current-game baseline before tuning. |
| Authorization | Latest owner instruction: “Let's rock 'n' roll and build this out with $mattpocock-skills:implement-spec”. Under `/home/loldlm/.codex/workflow/execute.md`, this authorizes routine ticket commits, local integration merges, task pushes, issue progress and one draft PR in `loldlm1/juegamuchachon`. ECC TDD is the sole implementation/test cycle; extra RED/GREEN checkpoint commits are not opted in. No final main merge, external release publication, staging/SMTP/production deployment, credential reset or physical-device acceptance is authorized. Keep the existing combined frontend/backend staging hold. |
| Review baseline | Original `main` at immutable `e3fbde0dcb579cf3cadfff2155c006240542526c`, captured before implementation. Never replace on resume. Planning/research/glossary changes from the selected discussion are included in the authorized startup commit; unrelated work is preserved. |
| Working pointers | Integration branch `spec/97-backend-alignment` in the main checkout. No existing PR or earlier spec97 execution was found. Initial workers will use isolated `worker/spec97-issue98` and `worker/spec97-issue99` branches/worktrees based on the committed integration tip. Other unrelated/old worktrees are not touched. |
| Phase | Startup and local environment preparation under the installed execution contract. Commit approved planning/evidence and this record before branching workers. |
| Integration and validation evidence | Read all published issue bodies/comments and reconciled the native graph: parent OPEN; all twelve children OPEN with approved bodies, no new comments, six unblocked roots. Approved/published body hashes and portable research screenshot identity pass. No fresh application baseline or implementation acceptance is claimed yet. Existing project runners: `bin/mix-local`, guarded local E2E launcher/Playwright and Node native tests. Local PostgreSQL127.0.0.1:55476 was stopped; the existing pinned local Compose service is being restored. |
| Blockers | No scope/authorization blocker. Local database readiness and fresh baseline verification are pending startup checks; physical devices and staging are intentionally later gates, not current blockers. |
| Amendment | None. Preserve selected history/privacy/funds/compatibility policies; surface a demonstrated contradiction rather than widening scope. |
| Next action | Commit selected planning and the startup record, confirm the local database, then dispatch #98 baseline and #99 named roster in isolated worktrees. |

## Ticket graph and integration state

An issue being OPEN does not prevent using a prerequisite after its work is integrated and required local acceptance passes. Keep all issues open until the separately authorized completion event; one coordinator owns shared tracker/PR updates.

| Ticket | Direct prerequisites | Current state |
| --- | --- | --- |
| [#98](https://github.com/loldlm1/juegamuchachon/issues/98) current-game baseline/budgets | None | Ready; first worker planned. |
| [#99](https://github.com/loldlm1/juegamuchachon/issues/99) named waiting roster | None | Ready; first worker planned. |
| [#100](https://github.com/loldlm1/juegamuchachon/issues/100) weekly Culebreo ranking | None | Ready; queued within actual concurrency. |
| [#101](https://github.com/loldlm1/juegamuchachon/issues/101) daily/Histórico ranking | #100 | Waiting for integrated prerequisite. |
| [#102](https://github.com/loldlm1/juegamuchachon/issues/102) paginated wallet activity | None | Ready; queued. |
| [#103](https://github.com/loldlm1/juegamuchachon/issues/103) participant financial standings | None | Ready; queued. |
| [#104](https://github.com/loldlm1/juegamuchachon/issues/104) Impulso candidate/own availability | #98 | Waiting for integrated prerequisite. |
| [#105](https://github.com/loldlm1/juegamuchachon/issues/105) controlled Enroscamiento | #98 | Waiting for integrated prerequisite. |
| [#106](https://github.com/loldlm1/juegamuchachon/issues/106) responsive gameplay feedback | #98 | Waiting for integrated prerequisite. |
| [#107](https://github.com/loldlm1/juegamuchachon/issues/107) final measured game/compatibility | #104,#105,#106 | Waiting for integrated prerequisites. |
| [#108](https://github.com/loldlm1/juegamuchachon/issues/108) preserved access/operations | None | Ready; queued. |
| [#109](https://github.com/loldlm1/juegamuchachon/issues/109) integrated frontend handoff | #99,#101,#102,#103,#107,#108 | Waiting for integrated prerequisites. |

## Evidence and acceptance boundaries

Each implementation worker uses `ecc:tdd-workflow` instead of delegated Matt TDD, with the approved highest seams, actual intended RED→GREEN, focused verification and measured coverage/gaps. No speculative dependencies/frameworks or prose-assertion tests. Final combined review uses separate Standards and Spec axes against the immutable baseline, relevant security review and the existing verification loop; required missing local evidence keeps the PR draft.

Chrome local/browser and persisted/runtime evidence belongs to this milestone. Actual phones/tablet/other-machine testing, full visual integration and final combined acceptance wait until separately authorized combined staging is online. Preserve historical SMTP/N12/Opera attribution; no local or historical check supplies that later acceptance. Authoritative finance/recovery and private diagnostics remain isolated from presentation/reporting failures.
