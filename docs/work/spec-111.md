# Specification 111 execution

## Objective and selected scope

Implement [#111](https://github.com/loldlm1/juegamuchachon/issues/111) through [four approved tickets](../tickets/project-visual-art-director/README.md): one project art director, a complete identity-skill rewrite, local ECC frontend/design exclusion, caller-selected xhigh/max reasoning, two game reference concepts and a bounded owner-feedback handoff. The [approved QA1 checklist](spec111/qa1-art-direction-checklist.md), budget A, adds stronger upfront direction, Images API first/native fallback policy, reuse of the richer ¡Qué Bolas! preview and one new Rebulú concept.

Full web/game/artwork implementation remains after priority 1 PixiJS adaptations in the [forward handoff](spec97/next-discussions.md). Application/gameplay changes, runtime exports, availability, dependency or global-configuration changes, release and deployment are outside this PR.

## Approved decisions

The [confirmed discussion](../plans/project-visual-agent-discussion.md), [specification mirror](../specs/project-visual-art-director.md), [ticket manifest](../tickets/project-visual-art-director/manifest.json) and owner-confirmed validation seams own scope. Q9 confirmed understanding; “Looks great!” approved the four-ticket breakdown. ¡Qué Bolas! maps to Bubbo Bubbo; Rebulú maps to Puzzling Potions. Preserve the approved identity, other engineering skills, accessibility and existing product boundaries.

The owner kept both exact original concepts unchanged in [#115 feedback](spec111/evidence/115/owner-feedback.json); zero original revisions. That reference-only approval applies to original SHA-256 `9a78e44bce521438591812ad846f527b29c09f38557cb9f051d4edd97a6edb3c` and `e01323025778d0ce15a8a9b94be276e2dd7bb8818e5303c9c41caa559823ad05`, respectively. New QA1 concepts inherit no approval from those originals; their own later verdict is recorded below.

The owner's 2026-11-09 answer “Yes, lets do it because the current images are still the same” approved [QA1 and recommended budget A](spec111/qa1-art-direction-checklist.md), proposed in [the same PR](https://github.com/loldlm1/juegamuchachon/pull/116#issuecomment-6730359836). No fresh ¡Qué Bolas! generation/edit or further creative revision is authorized. One new Rebulú API invocation succeeded; native fallback was unnecessary. Fallback decision cases are reviewed policy, not a live fallback trial.

The owner reviewed both current QA1 PNGs in chat and answered “Thats way more better and robust. So i approve this change, thanks.” on 2026-11-09. This completes QA1 reference acceptance for the exact v2 hashes in the [new approval receipt](spec111/qa1/owner-feedback.json). No further revision or generation was requested; production/runtime-art approval remains separate.

## Authorization

The owner's explicit `mattpocock-skills:implement-spec` invocation on 2026-11-08 selects `/home/loldlm/.codex/workflow/execute.md`: routine scoped commits, isolated workers, local integration, pushes, issue progress and one PR in `loldlm1/juegamuchachon`. The coordinator alone writes shared issue/PR progress. QA1 checklist approval extends only that scope under `workflow/qa.md`. Final target-branch merge, release and deployment require separate authorization. Extra ECC checkpoint commits remain opt-in.

The owner subsequently granted final target authorization: “You can also squash-merge the PR and sync the story please”. This authorizes squash-merging the accepted PR116 into `main`, synchronizing its original parent/tickets and local checkout, with no release/deployment grant.

ECC `tdd-workflow` is the sole meaningful-behavior RED/GREEN/refactor provider, replacing delegated Matt TDD. This static guidance/configuration/artwork amendment receives direct validation; application tests and line coverage are not applicable. No prose tests or new test machinery.

## Review baseline

- Original base: `main` at immutable `28784a19ae3674bd3dc4279b87941b34ac2dc2f6`; local/origin/GitHub agreed at startup.
- Reviewed pre-QA1 head: `8ddbdc3ab48a9e60ae7055b5d98fafc99e9cc5e9`. The amendment review uses this additional diff anchor without replacing the original baseline.

## Working pointers

- Integration branch: `spec/111-project-art-director`; one [PR #116](https://github.com/loldlm1/juegamuchachon/pull/116), base `main`.
- Original dependency graph: #112 → #113/#114 → #115. All four original tickets are integrated and their original acceptance evidence passes. Their issues and parent #111 remain OPEN until a separately authorized PR merge.

| Ticket | Integration / independent review | Detailed evidence |
| --- | --- | --- |
| #112 | `5b5c8bbe` / `2460621ca6e0b2ee09ec321c8975ef54c20b72d4` | [Implementation](spec111/issue-112.md), [review](spec111/review-112.md), [actual native xhigh/max trials](spec111/evidence/112/native-role-proof.json) |
| #113 | `cf40cf76ba65abcd35e3253caf39a713b966d0bb` / `5eab975c563e7f649d84a1c390d7cbd1e5de4364` | [Implementation](spec111/issue-113.md), [review](spec111/review-113.md) |
| #114 | `5e475d590352954137f2bf98bd427f59c51698ef` / `0f4c413abe62bc1fbf9f407cbbd40369cc96c708` | [Implementation](spec111/issue-114.md), [review](spec111/review-114.md) |
| #115 | `c557dee04e89754aa71eddabea6ecfa6a2a922ad` / `376e96deec5303f832d05b1bf4e5b27954e6db26` | [Implementation](spec111/issue-115.md), [review](spec111/review-115.md), [74-story map](spec111/story-evidence-115.md) |

Original selected worker worktrees were removed after clean/ancestor checks; branches/history remain. QA1 workers are `worker/spec111-qa1-guidance` and `worker/spec111-qa1-artifacts`, under the operator's `spec111/qa1-*` worktree directories. Both identified QA1 worktrees were removed after clean-tree and integrated-tip checks; branches/history remain. Unrelated historical worktrees and global-profile changes are untouched.

## Phase

**Current phase: QA1 accepted; squash merge explicitly authorized; final acceptance-metadata checks in progress.** PR #116 is OPEN/non-draft, CLEAN and mergeable at observed head `023c9f017dc1a47d45b524faecee4afd6e7c99b4`; subsequent changes only record the exact owner acceptance and authorization. Both exact updated reference concepts are accepted. Original approvals and immutable baseline remain preserved; runtime artwork and deployment remain separate.

## Integration and validation evidence

Original whole-spec [Standards/Spec review](spec111/combined-review.md) and [verification](spec111/final-verification.md) passed at `37d55f904d25340b7b7d90d575f0b6d3172892ee` against the original baseline: zero findings per axis, all 47 asset fingerprints, 45 prior records, 344 local links, 14 JSON files, 74 mapped stories, role/effort evidence, browser proofs, privacy and whitespace. Original ready publication was observed OPEN/non-draft at `78e7eca6ad7adc190498ab33110545e72e8753ab`, CLEAN with closing refs 111–115 and no listed status checks; this is historical after QA1 returned the PR to draft.

Original configured-role metadata proves actual xhigh/max launches, preserved model and skill reads; it does not prove per-token effort or image quality. The [completed paired assessment](spec111/paired-director-assessment.md) inspected the originals and six proofs. An earlier 210-second preliminary direction attempt remains partial; the completed retrospective assessment does not retroactively supply upfront direction.

QA1 guidance commit `6fbc360e0afcda374b8b97ef5bcfad2c86227548` and reuse commit `55bb8142d4de2adcdc0f7f2b10379ec163428e3a` were normally integrated by `9a1c40d6400af3dd8ca622e57e8d869832b490d1` and `e768eace5ecc46b59d9dc69b0beb6d2d4be1ee78`. [Independent foundation review](spec111/qa1/foundation-review.md) at `34e808434792ef4e9e9bb3790ec6391b14131c2f` found no material issue. [Guidance validation](spec111/qa1/guidance-validation.md) and [reuse receipt](spec111/qa1/reuse-receipt.md) preserve actual checks and prior API preview history, including its earlier decoder failure/unknown billing. Reuse performs no new generation.

After guidance integration at `51861c8a90a1596b90be80825d6cdf7bd5e08c92`, the coordinator launched the actual updated native art director at `max` with no model override. [Filtered launch evidence](spec111/qa1/evidence/rebulu/director-launch.json), [upfront brief](spec111/qa1/evidence/rebulu/brief.md) and [direction lineage](spec111/qa1/evidence/rebulu/direction.json) preserve the accepted named-role launch, source fingerprints, inspected references and finalized exact prompt before production. The submitted prompt SHA is `d43756f092b86e2a2a0e296d794c54e1e4ce879b491bed4885cc229f647e11d5`; no creative augmentation occurred. Backend/per-token telemetry is unexposed.

Producer commit `1080e92afba0c26bd88665d0da0572224f262d3e` was normally integrated as `d3106bbe41b99350c8b71389176ee562f8b20157`; [independent artifact review](spec111/qa1/artifact-integration-review.md) at `f345ee8d481c6f405503408aca8c27197bd942fa` found no material issue. [Production receipt](spec111/qa1/production-receipt.md), [direct validation](spec111/qa1/production-validation.json) and [browser validation](spec111/qa1/browser-validation.json) record one successful manual API invocation, 82.152 seconds, requesting `gpt-image-2.6-sunburst`, quality `high`, 1536×1024 opaque PNG. Complexity was omitted/documented default high; returned model, usage/cost and internal HTTP-attempt count were unexposed. No fallback, paid API retry, extra variant or revision.

The [new paired proof](spec111/qa1/paired-proof.html), [desktop capture](spec111/qa1/desktop-proof.png) and [mobile capture](spec111/qa1/mobile-proof.png) show the richer reused ¡Qué Bolas! and new Rebulú first. Both masters are 3:2; titles use separate editable local Montserrat. Actual Chromium156.0.8078.4/Playwright1.64.1 checks at 1280×1050 and 390×844/DPR1 passed: full intrinsic frames, exact 320/288px reference widths, nine local links/resources 200, no horizontal overflow or browser errors. A CSS ratio diagnostic was corrected for 1/64px layout quantization without changing HTML/art; it was not an intended TDD RED.

All 49 asset paths/bytes/SHA values and 28 local sources pass; all 48 preceding records and original 47 records remain exact, as do 18 preceding masters, six historical #115 files and the provenance prefix. Root and independent merger viewed the actual master and both captures. Rebulú's warm porcelain/brass workshop, repeated matching pieces and liquid cascade distinguish it from ¡Qué Bolas!' rooftop firing scene. Known limits remain: Qué Bolas cabinet pseudo-lettering; clipped Rebulú rack and less explicit swap/falling relationship, especially at 288px. File validity is not owner creative approval. At production/review time the new assets were pending; the later owner acceptance advances only their reference approval, retaining `productionUse:false`.

Local static checks do not establish playable games, runtime-art approval, physical-device/touch acceptance or sustained performance. Application build/type/unit/coverage suites and staging acceptance are not applicable to this scope. Credentials were privately validated and loaded only into the image subprocess; no values or raw logs enter Git. The separate global API setup remains outside this PR.

Fresh [Standards/Spec amendment review](spec111/qa1/combined-review.md) returned zero findings per axis at `9563aefc286b0cc1bc7e3a25b425b4632036d06c`. [Final local verification](spec111/qa1/final-verification.md) and [machine-readable checks](spec111/qa1/final-verification.json) passed for all 49 assets, 47 preserved records, 38 historical files, 11 changed JSON files, 208 local links, source/prompt/role contracts, privacy and whitespace. Live GitHub readback verified the five original approved issue bodies unchanged and OPEN. No technical readiness blocker remains.

Owner-acceptance metadata worker `c3631f501bd6642f40137b0eadf069c0cb3330a8` was independently reviewed and normally integrated as `95f6bbb46335f10c8f29d500ba9609065a5cb0cd`, with zero findings. Direct checks passed for all 49 asset hashes/bytes, 47 preserved records, only six intended approval-field changes, exact verdict/mappings, provenance prefix, all 1811 other preceding tracked blobs, 85 local links, JSON and whitespace. Root central acceptance/authorization updates received independent review and affected direct validation. Original generation/browser/review receipts remain historical; only the two exact QA1 references advance to owner-kept reference approval, retaining `productionUse:false`. The identified clean approval-worker worktree was removed after reachability checks; branch/history remain.

## Concurrency and reasoning clarification

Three current active-agent slots include the parent, allowing two children. Workers have independent contexts and write isolated worktrees; integration and shared GitHub updates are serialized. The orchestrator is therefore not the only file writer. Supported launches select director `xhigh` normally or `max` for difficult directions, without pinning model/effort in its role. Previously observed saved model/default effort and coordinator Ultra metadata were configuration observations, not proof of this turn's hidden execution. Agent effort is separate from rendering quality and guarantees no visual result.

## Blockers

No technical or owner-reference acceptance blocker remains. Both exact QA1 hashes are accepted and squash merge is explicitly authorized. Final completion still requires the actual GitHub merge and expected closure of #111–#115; do not infer completion from readiness.

## Amendment

QA1 budget A is approved in the [checklist](spec111/qa1-art-direction-checklist.md) and [same-PR implementation update](https://github.com/loldlm1/juegamuchachon/pull/116#issuecomment-6738934766). It adds director-led concept/prompt production, stronger creative critique and API-first/bounded fallback. B (two fresh images) and C (guidance only) were not selected. Reviewed routing does not claim exercised fallback; ambiguous completion/billing must remain explicit and content refusals cannot be bypassed.

## Next action

After direct acceptance-metadata validation and independent integration review, squash-merge PR116 into `main` with the current reviewed-head guard, verify the actual merge and closure of parent #111 plus #112–#115, then fast-forward the clean local `main` checkout. GitHub owns final completion evidence; no postmerge completion-only commit or deployment.
