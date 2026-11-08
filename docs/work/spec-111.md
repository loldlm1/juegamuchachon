# Specification 111 execution

## Objective and selected scope

Implement [#111](https://github.com/loldlm1/juegamuchachon/issues/111) through [the four approved tickets](../tickets/project-visual-art-director/README.md): one project art-director role, a complete identity-skill rewrite, local ECC frontend/design exclusion, caller-selected xhigh/max reasoning, two original landscape game concepts and a bounded owner-feedback handoff. Preserve approved identity, other skills and product contracts. The later whole-design/artwork upgrade, application/gameplay integration, model migration, release and deployment remain outside scope.

## Approved decisions

The [confirmed discussion](../plans/project-visual-agent-discussion.md), [specification mirror](../specs/project-visual-art-director.md) and [ticket manifest](../tickets/project-visual-art-director/manifest.json) own scope, names, dependencies and the owner-confirmed validation seams. Q9 confirmed shared understanding; “Looks great!” approved the ticket breakdown. ¡Qué Bolas! maps to Bubbo Bubbo; Rebulú maps to Puzzling Potions. One initial concept per game and at most one focused revision per image after owner review; substantial visual work receives independent review. No missing owner/runtime evidence can become a pass.

## Authorization

The owner explicitly invoked `mattpocock-skills:implement-spec` on 2026-11-08: “Perfect, lets … implement-spec”. The installed hybrid contract at `/home/loldlm/.codex/workflow/execute.md` authorizes routine scoped commits, worker branches/worktrees, local integration, task pushes, issue progress and one draft PR in `loldlm1/juegamuchachon`. The coordinator alone writes shared issue/PR progress. Final target-branch merge, release and deployment require separate authorization. Extra ECC checkpoint commits remain opt-in. Use ECC TDD as the sole meaningful-behavior RED/GREEN/refactor provider; documentation/configuration/artwork receive direct validation rather than invented prose tests.

## Review baseline

- Base branch: `main`.
- Immutable original review baseline: `28784a19ae3674bd3dc4279b87941b34ac2dc2f6`.
- Local HEAD, origin/main and GitHub main agreed at startup. Existing uncommitted planning artifacts belong to this approved scope and are preserved in the initial planning commit before workers branch.

## Working pointers

- Integration branch: `spec/111-project-art-director`.
- Initial frontier: [#112](https://github.com/loldlm1/juegamuchachon/issues/112).
- [#113](https://github.com/loldlm1/juegamuchachon/issues/113) and [#114](https://github.com/loldlm1/juegamuchachon/issues/114) depend on integrated, accepted #112; [#115](https://github.com/loldlm1/juegamuchachon/issues/115) depends on both initial concepts.
- One PR: not created yet; create a draft after the first ticket integration.
- #112 worker: `worker/spec111-112` at `/home/loldlm/.local/share/codex-worktrees/juegamuchachon/spec111/issue112`, created from planning commit `212a223`. Preserve unrelated historical worktrees.

## Phase

Implementing #112 in its isolated worktree. Planning sources and this record were committed as `212a223` before workers branched. A read-only exploration agent is checking supported native custom-role invocation and observable launch effort; its notes are outside the repository at `/tmp/jm-spec111-role-runtime-notes.md` when available.

## Integration and validation evidence

Startup readback confirmed #111 and #112–#115 OPEN with unchanged approved bodies and no comments. Published native dependencies and story coverage remain the selected graph. No implementation or artwork has been integrated yet. Reuse approved actual-role/skill trials, configuration/routing/link/provenance checks, real landscape/mobile-card inspection, independent review and owner review. Existing identity-bundle tests are prior art; run affected checks only if their real surfaces/contracts change.

## Concurrency and reasoning clarification

The current session exposes three active-agent slots including the parent; the saved configuration caps child concurrency at two. Child contexts are independent, and supported launches may select their own effort. The saved model default is gpt-6.1-sol with max reasoning; exposed session controls do not attest that the current parent is Ultra. Preserve existing model/global settings. Two concept workers can run together after #112; merger/reviewer roles use the same child slots. Worker filesystem writes stay in isolated worktrees and integration writes are serialized. These facts do not change the approved art-director xhigh/max policy.

## Blockers

No confirmed blocker at startup. Native configured-role loading and launch-effort evidence must be demonstrated during #112; parsing or copied prompts cannot replace it. Owner review will be required for #115 and any permitted revisions.

## Amendment

None. The owner's concurrency question is clarified within the existing selected workflow; it does not request a single-writer architecture or a model/configuration change.

## Next action

Complete #112's configured role/skill and supported native validation, then review/integrate it before starting the two concept tickets.
