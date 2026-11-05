# Ticket #74 — assembled identity handoff

Source: [approved ticket](../../tickets/visual-identity-package/10-portable-identity-handoff.md), [specification](../../specs/visual-identity-package.md), [execution record](../spec-64.md). Original review baseline remains `5dd1a6a0cfeb3efeb1784bfbbf9417a3796f0d00`; worker `worker/spec64-74-identity-handoff` starts at independently checked integration `ab4af21022ccd9400c8836003b7fcc24dd4d7263`. Routine scoped commits/local integration are authorized by the original explicit implement-spec grant. Root owns shared GitHub/status, final review and publication. No main merge, release or deployment is authorized here.

## Local delivery and review entry

Start at [review.html](../../../design/identity/review.html), also linked from the catalog's reviewer area. It connects the six approved journeys (welcome/catalog, room selection, conditions/lobby, Práctica, competition, results), the account/chapitas/ranking masters, artwork proofs and deterministic lab. Conditions/lobby retain explicit local offer/reservation steps. Financial pending/review/failed states remain meaningful synthetic outcomes, not implementation TODOs. All actions remain local demonstrations.

Canonical [README](../../../design/identity/README.md), [guide](../../../design/identity/GUIDELINES.md), [copy](../../../design/identity/COPY.md), [state inventory](../../../design/identity/STATES.md), [asset metadata](../../../design/identity/assets.json) and [provenance](../../../design/identity/PROVENANCE.md) now describe actual local delivery. Earlier worker evidence is preserved. No palette/token values, raster/vector/font asset bytes, app/backend/mechanics/financial contracts or dependencies changed. Inventory remains39 assets with distinct reference/master/export roles and per-asset approval.

The thin [repository skill](../../../.agents/skills/juegamuchachon-identity/SKILL.md) is linked from root `AGENTS.md`. It routes relevant web/game design to canonical resources, actual specimens, per-asset approvals and setup/check guidance. Game requests additionally reach the existing game standard, glossary and relevant ADRs. It adds no copied palette/copy/assets, helper, UI metadata, invocation-policy override or global installation.

## TDD and focused verification

ECC `tdd-workflow` replaces delegated Matt TDD; no extra checkpoint commits were selected. Runner detection used the installed ECC `scripts/setup-package-manager.js --detect`: npm from `package.json`/lockfile; actual test runner is existing pinned Playwright1.64.1/Chromium, opt-in `IDENTITY_REVIEW=1` plus explicit `BASE_URL`. No ordinary app/database harness ran.

- Intended behavior: signed-out catalog practice/room gates lead to actual local login; unverified room gate leads to actual verification; direct signed-out practice offers login without enabling its scene. Context changes remove stale dialog links.
- Initial exploratory run: standalone-practice and stale-action tests reached the missing-link failure; three catalog cases stopped at an incorrect label locator. Those three setup failures are not RED evidence. The locator was corrected to the existing semantic combobox target.
- Actual catalog RED: `IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4200 npm run test:e2e -- test/e2e/identity_handoff.spec.ts --project=chromium --grep 'gate connects its actual' --timeout=20000 --output=tmp/spec64-74-red-corrected` executed all three cases and failed at the absent account link. Production dialog code was unchanged before this valid RED.
- Minimal GREEN: added bounded native links, retaining current access meanings and synthetic fixture parameters. `--grep 'gate connects|clears the previous' --timeout=30000 --output=tmp/spec64-74-green-gates` passed5/5 in13.5s. Then extracted the repeated account-next-link construction into one small helper.
- Affected replay initially passed the catalog11/11 and remaining handoff cases but found a test synchronization race: the practice action resolved before Culebreo detail navigation finished. The test now waits for the visible Culebreo heading, matching existing browser patterns. The initial combined run finished32passed/1test-race failure in3.4minutes: catalog11/11 and Práctica12/12 pass; final corrected handoff/relocation replay is pending below. Catalog79/92 V8 ranges85.87%,22/23functions; Práctica87/94ranges92.55%,26/27functions. The added account-next helper and both branches executed. These are nested V8 range metrics, not line/byte/statement coverage; future-concept/cross-document routes remain outside that catalog-only coverage session and have their separate owning suites. No coverage is invented for prose/artwork. No unrun result is claimed.

## Portable capability and skill validation

Actual host discovery: Python3.12.11, PyYAML6.0.1, FontTools4.60.0, Brotli1.1.0, ImageMagick `convert`6.9.11-60 with WebP delegate; no `magick` binary. Node24.16.0/npm11.13.0 match the repository's Node>=22<27/npm11.13.0 constraints. Native `image_gen__imagegen` is exposed in this session; it was not invoked. Availability, entitlement, quota and price are not transferred or measured. Existing generation records remain authoritative. Setup separates viewing from export/browser prerequisites, and explicitly states allowance/API billing boundaries and missing-access behavior. No export rebuild was needed for unchanged assets; prior exporter evidence remains in the family reviews.

New-suite guards also pass: default mode10skipped, and opted-in missing `BASE_URL` rejects before browser/app launch. [Raw evidence](issue74/) preserves valid RED/GREEN, the initial combined run, both guards and measured coverage.

System helper was discovered at `/home/loldlm/.codex/skills/.system/skill-creator/scripts/quick_validate.py`; `python3 <helper> .agents/skills/juegamuchachon-identity` returned **Skill is valid!** This checks schema/name/description/scaffolding, not routing, reference correctness or native selection. It requires host Python/PyYAML; its absolute path is evidence about this machine, not a consumer dependency.

Native discovery contract: official [Build skills](https://learn.chatgpt.com/docs/build-skills) documentation, checked2026-11-05 after local CLI/tool inspection, says Codex scans `.agents/skills` from CWD through the repository root, supports implicit selection by description, detects updates and defaults `allow_implicit_invocation` to true. Local codex-cli0.166.0/help and the exposed tool catalog provide no read-only native skill-list endpoint. No model/API CLI, app-server, trust/hook/config change or global install was used to simulate discovery. Schema validation, documented discovery and explicit dry routing are reported separately.

## Retained owner packet and acceptance limits

| Family / artifact | Local evidence and approval scope |
| --- | --- |
| Identity/catalog/mascot/marks | [#65](issue-65.md), [independent review](merge-65.md); owner approved exact `a673820`, reviewed at `1b95043`. |
| Culebreo art/Práctica | [#66](issue-66.md), [review](merge-66.md); owner approved corrected initial sample `7bd5c19`. |
| Rooms/conditions/lobby | [#67](issue-67.md), [review](merge-67.md); local checks pass; later whole-package review separate. |
| Competition | [#68](issue-68.md), [batch review](merge-68-72-73.md); actual pending receipt connected. |
| Results/ranking, account, chapitas | [#69](issue-69.md), [#70](issue-70.md), [#71](issue-71.md), [review](merge-69-70-71.md);114 combined passes plus14 final affected tie-layout passes retained. |
| Corredera/Pinta la Zona | [#72](issue-72.md), [proof](../../../design/identity/future-catalog-proof.html);12 concept sources/exports remain pending owner artwork approval. |
| Rendering lab | [#73](issue-73.md), [protocol/observations](render-lab/observations.md), [review](merge-68-72-73.md); separate Chromium18/18 and actual headed Opera18/18 records. Art-performance judgment remains pending. |

Shared platform identity stays distinct from individual game expression. Exact names remain separate from raster art; outlined paths differ from live-text sources. Accepted Culebreo game signals preserve shape/value/geometry meanings. Proposed future-game art does not define playable mechanics. Catalog/competition/utility copy preserves sign-in versus confirmation, single terms acceptance, exact financial meanings and unconfirmed outcomes. The lab distinguishes asset bytes, loading, CPU drawing and rAF cadence; it makes no whole-game/input/network/GPU guarantee.

Pending resolvers: owner review of new #72 art/later compositions and final assembled package; owner judgment of art-performance trade-offs; availability of the physical SM-T725 for Chrome; identification/access to the phone target. The owner explicitly said the tablet is unavailable now. No new request, waiver, substitute physical result or final acceptance is inferred. Prior initial approvals satisfy the representative prerequisite for the skill only. Root must finish combined Standards/Spec and required verification before any readiness decision. PR75 and original issues remain open/draft as applicable; this local delivery cannot close the acceptance work.
