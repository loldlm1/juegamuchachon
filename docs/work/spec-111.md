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
- One PR: [draft #116](https://github.com/loldlm1/juegamuchachon/pull/116), base `main`, head `spec/111-project-art-director`. Readback confirmed OPEN/draft and closing reference only for completed #112; parent/other-ticket acceptance remains incomplete.
- #112 worker: `worker/spec111-112`, created from planning commit `212a223`; implementation `4c456aef849419af932480fc82d2da92eec5a931`, portable proof `37f46ccb279d5c45f0181f1aa09626d720ad1f7a`. Integrated by `5b5c8bbe`; independent review committed as `2460621ca6e0b2ee09ec321c8975ef54c20b72d4`. Its identified clean worktree was removed after verifying its tip is reachable from integration; branch/history retained. Unrelated historical worktrees are preserved.
- #113 worker: `worker/spec111-113` at `/home/loldlm/.local/share/codex-worktrees/juegamuchachon/spec111/issue113`, based on `cb33298`, caller-selected xhigh; candidate `b57fc48b1a4a76f64f406d9dfae584f4eb48c0c7`, integrated by `cf40cf76ba65abcd35e3253caf39a713b966d0bb`, independent review `5eab975c563e7f649d84a1c390d7cbd1e5de4364`. Initial-candidate acceptance passed; owner review remains pending.
- #114 worker: `worker/spec111-114` at `/home/loldlm/.local/share/codex-worktrees/juegamuchachon/spec111/issue114`, based on `cb33298`, caller-selected xhigh. Both workers are independent; shared inventory/provenance additions will be integrated serially.

## Phase

#112 is integrated and accepted as a dependency pass. Draft PR #116 is published. Both xhigh concept workers produced one original image and completed their inspection/provenance. #113 is independently reviewed and integrated as an initial candidate; #114 independent review passed and is awaiting serialized integration. A combined read-only direction call produced useful preliminary game-specific observations but exceeded its 210-second bound before a final handoff. Preserve it as partial; the [recorded observations and production handoff](spec111/concept-direction.md) informed the workers' briefs, with paired workflow/visual review on their actual outputs still required. Planning sources were committed as `212a223` before workers branched; original review baseline remains unchanged.

## Integration and validation evidence

Startup readback confirmed #111 and #112–#115 OPEN with unchanged approved bodies and no comments. The coordinator subsequently posted [execution startup](https://github.com/loldlm1/juegamuchachon/issues/111#issuecomment-6727567560). Published native dependencies and story coverage remain the selected graph. #112 is implemented/integrated; no new game artwork has been generated yet. Issues remain open until their authorized completion event.

The [#112 receipt](spec111/issue-112.md) records successful skill validation, TOML inspection, links, portable source bytes and whitespace checks. No executable behavior was introduced, so RED/GREEN and code coverage are not applicable. Coordinator review corrected an ECC frontend-specific accessibility exception before the implementation commit; all ECC frontend/design guidance remains excluded while technical/accessibility requirements remain.

The first native xhigh run produced a completed useful existing-cover critique and child output, but its initial observer missed native child metadata; that incomplete collection is not counted as passing proof. Corrected xhigh and max observations passed: child `agentRole` and native spawn-source role equal `juegamuchachon-art-director`, the parent/child relation agrees, both native activity launch and configured child effort match the requested level, current model remains gpt-6.1-sol, and child command events show the rewritten skill was read. Useful existing-material output preserved identity, accessibility and exact approval scope. These are native observations rather than self-report or parsed configuration; configured effort is not per-token telemetry. [Portable filtered proof](spec111/evidence/112/native-role-proof.json) omits private IDs/account/log paths; raw observations remain outside Git. No new game image has been generated.

The [independent review/integration receipt](spec111/review-112.md) confirms no material findings. Actual reruns passed for role/skill, native/raw/source fingerprints, privacy, 35 local links, artwork paths, provenance and whitespace. Both role and skill are available to the next frontier without waiting for the still-open #112 issue to close.

For #113, the [producer receipt](spec111/issue-113.md) and [independent review](spec111/review-113.md) retain the one built-in generation, exact prompt and actual original/proof observations. Master SHA-256 `9a78e44bce521438591812ad846f527b29c09f38557cb9f051d4edd97a6edb3c`, RGB1672×941,1,450,875bytes. Full image plus 320×180/288×162 cards and 390×844 browser proof were inspected; no overflow. Native copy/hash/decode, 45 unchanged prior inventory records, provenance, fingerprints, 82 local links and whitespace passed. Tight top/right margins and glossy abstract expression are explicit owner observations, not automatic rejection or approval. No revision/regeneration occurred; runtime artwork approval is still pending.

Reuse approved actual-role/skill trials, configuration/routing/link/provenance checks, real landscape/mobile-card inspection, independent review and owner review. Existing identity-bundle tests are prior art; run affected checks only if their real surfaces/contracts change.

## Concurrency and reasoning clarification

The current session exposes three active-agent slots including the parent; the saved configuration caps child concurrency at two. Child contexts are independent, and supported launches may select their own effort. The saved model default is gpt-6.1-sol with max reasoning. A metadata-only read found the coordinator's latest persisted reasoning setting is Ultra; that is configuration metadata, not attestation of the currently executing turn. Preserve existing model/global settings. Two concept workers can run together after #112; merger/reviewer roles use the same child slots. Native validation is serialized after worker turns finish rather than used to evade concurrency. Worker filesystem writes stay in isolated worktrees and integration writes are serialized. These facts do not change the approved art-director xhigh/max policy.

## Blockers

No missing #112 evidence remains. Owner concept feedback was requested asynchronously after displaying both exact initial images; it remains unanswered at this update. #115 requires that original owner review, any requested bounded revisions and completed paired workflow/visual evidence. The final whole-spec Standards/Spec review remains later, after all selected implementation and original artwork feedback are complete.

## Amendment

None. The owner's concurrency question is clarified within the existing selected workflow; it does not request a single-writer architecture or a model/configuration change.

## Next action

Integrate independently reviewed #114, preserving both new records and all 45 original records, then prepare #115's paired review and continue awaiting the requested owner feedback.
