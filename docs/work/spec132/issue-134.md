# T02 / #134 — platform identity discovery proposals

Scope: the approved [ticket](../../tickets/standalone-design-artwork-upgrade/02-identity-discovery-proposals.md), [specification](../../specs/standalone-design-artwork-upgrade.md) and completed [owner discussion](../../plans/design-artwork-upgrade-discussion.md). Both proposals remain pending the single combined T06 owner checkpoint. This receipt does not promote either into the accepted brand or grant application binding/deployment.

## Ownership and source

Implementation worktree `/home/admin/.codex/worktrees/8599/juegamuchachon`, branch `task/132-t02-identity-discovery`, clean initial base `bf77c8073cb5085000e53e213def58333d02a99c`. Both this base and immutable original main baseline `73935f299c68518887ecb8fcfe2179e5761c1948` were confirmed ancestors before edits. Coordinator owns shared specification/GitHub/budget evidence. The actual native director owns the [direction and prompt handoff](t02-direction.md); the implementer owns code/native exports and this scoped receipt. The coordinator alone runs paid generation. Parallel edits were preserved.

Meaningful behavior uses ECC `tdd-workflow`, explicitly replacing implement-spec's delegated Matt TDD. ECC `e2e-testing`, `security-review` and `verification-loop` provide technical support; no excluded ECC frontend/design/framework/motion/accessibility skill was used. Project identity guidance controls presentation. The separate scoped Pixi technical review is coordinated by the parent; unchanged scene/mechanics are not claimed as new candidate runtime art.

## Actual RED / GREEN

- Intended RED, 2026-11-11: with the clean T01 compiled entry served at owned literal loopback `127.0.0.1:4178`, `STANDALONE_REVIEW=1 BASE_URL=http://127.0.0.1:4178 flock /home/admin/.local/state/juegamuchachon/spec-132/verification.lock npm run test:e2e -- test/e2e/identity_standalone_discovery.spec.ts --grep '390x844'` failed at the two-option identity selector: expected2, received0. Chromium loaded successfully; this was missing selected discovery behavior, not broken setup.
- GREEN, 2026-11-11: after the smallest complete discovery implementation and all four directed resources, the full compiled-package browser run passed **16/16** (new discovery9 + retained T01 practice7), including the initial390px test. The same run asserts every natural image is actually ready before the visual capture; missing art cannot masquerade as an accepted screenshot. There were no skipped cases or retries.

## Implementation boundaries and contracts

`standalone/app.ts` owns selected view, one mounted existing Rebulú practice and frame-local artwork subscriptions. Candidate and artwork controls live in the reviewer disclosure, outside player choices; all are disabled while practice is mounted. Routes are allowlisted, unknown/in-page anchors retain the mounted view, Culebreo remains static/unavailable, and return/history focus follows its originating action. No account, room, Entrada, balance, competitive result, ranking, service request or persistent storage is introduced.

The director identified a concrete compatibility boundary: Patio's light paper text role would violate the unchanged renderer's light-piece assumptions. `data-game-presentation="functional"` temporarily applies the existing canonical dark palette at document root during practice and uses the director-approved one-colour inverse native wordmark. Exit removes it and restores the selected discovery roles. T03 owns replacing this temporary adapter with explicit candidate game presentation; it must preserve existing mechanics, mount/async cancellation and non-colour piece identities. Candidate discovery styling is not candidate runtime artwork.

The small shared typed `contracts.ts` describes candidate/game identity, reduced-motion, observed effects-only audio events and an idempotent presentation lifetime. T02 starts no audio context or speculative event source. Future game adapters receive selected candidate before initialization, emit effects from actual local events, stop finite owned effects on disposal/restart/navigation/hidden state, and keep visual feedback sufficient with sound disabled. Local fixtures never confer service or financial authority. See the maintained standalone README for source and integration instructions.

## Environment and evidence boundaries

Actual implementation runtime: asdf-selected Node24.16.0, npm11.13.0, locked package tree restored with `npm ci --ignore-scripts` in this worktree (55 packages; audit0 vulnerabilities). The machine-local shared lock is `/home/admin/.local/state/juegamuchachon/spec-132/verification.lock`. Private host metadata is retained outside Git at the same specification state directory. Browser acceptance uses actual compiled/dist files and existing headless Chromium/Playwright; no Phoenix, database, real credentials or service connection is involved.

Short Chromium checks, viewport/touch emulation, controlled browser time and source-bound coverage cannot establish physical-device ergonomics, native full-duration gameplay, sustained performance, deployment readiness or later combined frontend/backend binding. Image quality, font artwork and provenance are inspected artifacts, not executable coverage. Independent review and final checks are recorded below when executed.

## Verification and measured scope

After safely fast-forwarding the current integration tip `4c954d1` into the task branch, the unchanged application/game modules, selected locked toolchain and generated local server were used for:

- `npm run design:check` — PASS, strict TypeScript,0 errors.
- `npm run design:build` — PASS with locked esbuild0.25.4, Tailwind4.3.3/daisyUI5.5.20/Pixi8.14.1. Runtime resources come from the single canonical allowlist; no new framework/backend/package tree.
- `STANDALONE_REVIEW=1 STANDALONE_COVERAGE_DIR=<private state>/t02-coverage-final BASE_URL=http://127.0.0.1:4178 flock <shared lock> npm run test:e2e -- test/e2e/identity_standalone_discovery.spec.ts test/e2e/identity_standalone_practice.spec.ts` — final **17/17 PASS**,1.4m, one Chromium worker, no retries or skipped cases. Catalog/detail for both candidates at1280×800,390×844,320×844,844×390; real image readiness, direct/history/skip focus, fixed/real load/error/recovery, touch-emulated44px targets, whole104/112px host fallback captions, root palette restoration, native Rebulú input/restart/finite simulated-clock end/late startup/disposal and no services/storage.
- Native Node runner over `standalone/{contracts,fixtures}.test.ts` — **6/6 PASS**. The new route/candidate boundary scope measured100% lines/branches/functions. Unknown inputs cannot become new themes, views or resource paths.
- `node --experimental-test-coverage --test-coverage-include='assets/js/rebulu/practice.ts' --test assets/js/rebulu/*.test.ts` — **72/72 PASS**; inherited practice scope96% lines/90.70% branches/87.50% functions, uncovered lines73–75. No engine/scene/session/practice implementation was changed by T02.
- Direct artifact/lineage validation — PASS: all49 preceding asset records remain identical as data; all49 new scoped file hashes/bytes/local source relationships match; all26 runtime copies match their canonical source bytes; all4 original image/prompt-file/submitted-stripped prompt hashes match the coordinator ledger; all9 original font/notice files match immutable upstream hashes; webfonts preserve required Spanish/long-name/arithmetic glyphs and RFN naming; eight WebP derivatives have the specified dimensions and real host alpha; runtime SVGs have no embedded raster/text/scripts/external resource reference.
- Server resource/security checks — PASS: WebP/SVG/WOFF2 MIME, strict CSP without unsafe-inline/eval, connect-src none,405 writes,404 checkout/private/directory paths. The scoped credential-pattern scan returned no findings. No application dependency/lockfile changed; npm ci audit reported0 vulnerabilities. No standalone lint command is configured; strict type/build and `git diff --check` are the applicable code checks.

Browser V8 captures were converted with the existing source-map/original-byte binding helper and private pinned v8-to-istanbul9.3.0 / istanbul-lib-coverage3.2.2. The helper verifies the served bundle and each original source against this checkout. **Independent captures are reported separately; differing generated function/branch maps are not unioned or invented as global coverage.** Representative actual behavior scopes:

| Source | Actual journey / lines / branches / functions | Source SHA-256 |
| --- | --- | --- |
| `app.ts` | Actual local play/restart/end/exit: 100% / 92.85% / 100% | `45bff6db9c5d6bcf3c5baff7df6f75951b93f75e1f9a3ac56c4e058504489029` |
| `candidates.ts` | Actual local play/restart/end/exit: 100% / 90.9% / 100% | `c227883ba3dd323e4a43270734972d64f1f14be76fbd13182f46f9d843bde6aa` |
| `contracts.ts` | Actual local play/restart/end/exit: 100% / 80% / 100% | `419f7c1570d89907920fc0baaf0404f734c612fddd1f44fc7b5941939f93c996` |
| `artwork.ts` | Art loading/failure/recovery: 100% / 100% / 100% | `a38d5b228f699b4df63c9fe015389f8c215fa651ad5574c59fd6717ecc0c548e` |

Narrow discovery-only captures naturally do not execute practice loaders or error callbacks; some have lower function/branch values. Those remain in the private per-capture report rather than being discarded or merged into a fabricated denominator. The contracts/candidate Node scope separately measures the unknown-input fallback. Existing fixture browser branches are66.66% in practice-only captures; their dedicated native tests remain passing. Build/server/export configuration and art are directly checked artifacts, with no invented global/bitmap coverage.

Actual browser page proofs are emitted by the new test under `test-results/identity_standalone_discov-*` (ignored generated evidence): each viewport contains `candidate-{0,1}-{catalog,detail}-{width}.png`. Candidate0 is Patio;1 is Umbral. The390px and1280px full-page proofs were inspected by the implementer: distinct serif paper/card vs condensed ruled/left-column compositions, separate native title layers, legible hosts, full continuous Culebreo bodies and visible explicit unavailable/return actions. The exact loopback preview and paths were handed to the coordinator before review. Short headless viewport/touch proofs remain separate from physical-target acceptance.

## Review and next gate

The actual director reviewed all four raster originals and representative size/alpha proofs before releasing them for proposed standalone use; its accepted deviations and preserved originals are in the direction record/provenance/ledger. The live-text master metadata was corrected after the director identified its initial generic outline-only sentence. Native/page independent visual and fresh named-role technical review are coordinated by the parent against the final resource build; their final verdicts remain pending here until returned. No required independent gate is silently treated as passed.

T02 supplies the shared candidate/presentation/fixture/lifetime seams and intended worlds for T03/T04/T05; final game families, interactive ¡Qué Bolas!, utility/admin comparison, effects/listening and the single owner checkpoint remain their assigned successor slices. Physical/native-performance and combined frontend/backend binding remain outside this local T02 acceptance.

## Focused independent-review corrections and additional RED/GREEN

- The independent visual reviewer found that Faro’s thin complete border/offset rectangular shadow contradicted the director’s open placement. Only those CSS declarations were removed, preserving the original image, alpha, nominal size and placement; the reviewer actually inspected and accepted the corrected page.
- The affected browser rerun then exposed an intermittent rapid return/Back focus failure (8/9 passed; direct/history focus failed). Actual diagnostic delivery, reproduced on pass2, was `popstate #catalogo`, `popstate #juego/culebreo`, then queued `hashchange(newURL=#catalogo)` and `hashchange(newURL=#juego/culebreo)` while current location was already detail. The old handler collapsed both by rereading only current location, leaving the return link focused. The small app fix passes each native event’s destination hash into the existing renderer; no new navigation engine, timer or weakened assertion. The actual failing trace is retained privately as `t02-history-red-trace.zip`.
- Independent review also observed clipped long status copy in104/112px host boxes. A focused real-browser text-Range containment test confirmed intended RED (`contained` expected true, actual false) before the correction. Host-only concise Spanish labels,14px type/8px caption padding and wrapping fix it; larger frame messages retain their full wording. The actual failing trace is retained privately as `t02-host-caption-red-trace.zip`. The new passing case covers both candidates,320/390px pages and loading/failure, and emits eight actual104/112px host crops for focused confirmation.
- The existing direct/history case and new host-containment case each passed **five consecutive repetitions** (10/10,17.9s) after the fixes. Final rebinding then passed **17/17** in1.4m and refreshed source-bound coverage against every final original/bundle byte. The table above now uses those final source hashes. The final native models also passed6/6 with100% line/branch/function scope. Earlier successful runs remain historical rather than silently covering modified source.

The small final shared-contract changes are semantic and explicitly recorded: `GameId` uses existing public `que-bolas` (observed in `game_html.ex:155`) rather than the engine-directory shorthand `bolas`; the asset mapping explicitly consumes the director’s `favicon` role instead of its byte-identical compact-mark alias; the native resource-role test now includes favicon and both already authored vignette roles. No old uncommitted byte diff is invented. All49 resource bytes remained unchanged through these code/state corrections.

Final caption proof directory: `test-results/identity_standalone_discov-1fa80-ne-sizes-in-both-candidates-chromium/`, files `{patio,umbral}-host-{loading,failure}-{320,390}.png`. These are the actual104/112px frames, not resized mockups; text-Range containment is asserted. The final page/style/source fingerprints were sent to the coordinator for focused visual confirmation and fresh named-role technical rereview. The independent visual reviewer’s completed comparison found the artwork/marks/fonts/crops/coherence acceptable for T02, accepted the actual Faro-frame correction and left only compact-state confirmation open. Its private report is `research/t02-independent-visual-review.md` in the coordinator’s specification state. It is separate from the producer/director and final owner selection.

## Final review binding and source-notice exception

The fresh native Pixi technical rereview returned **no findings** after inspecting the exact history/artwork/state changes, all25 current source hashes, all49 unchanged resource bytes and all eight complete/unclipped caption crops. Its actual private report is `research/t02-history-artwork-rereview.md` in the coordinator’s specification state. The independent visual reviewer’s final focused caption confirmation remains coordinator-owned; the complete earlier creative comparison and Faro-frame correction are already accepted for proposed T02 use. No raster revision or additional owner checkpoint is required.

The final staged whitespace audit reports **only byte-preserved upstream font notices**: Fraunces/Archivo `OFL.txt:21` retain their original trailing space, and Source Sans3 `OFL.txt` retains upstream CRLF/trailing whitespace. These exact immutable source bytes are intentionally preserved and hash-validated, rather than silently normalised after claiming original-file fidelity. The full authored-source diff check passes when those three named upstream notices are explicitly excluded. This is a recorded source-preservation exception; the raw `git diff --check` result is not represented as an unconditional pass.

Final rendered source/bundle binding:

| File | SHA-256 |
| --- | --- |
| `standalone/app.ts` | `45bff6db9c5d6bcf3c5baff7df6f75951b93f75e1f9a3ac56c4e058504489029` |
| `standalone/artwork.ts` | `a38d5b228f699b4df63c9fe015389f8c215fa651ad5574c59fd6717ecc0c548e` |
| `standalone/style.css` | `9682cbd886924dc04d4a69b60e79c84bc0132454ace0410971202fbb51f75697` |
| generated `dist/app.js` | `e3033103ab860c7e02d0d8d1c244808955bbf0dd8f63a06dde4a082719549d2b` |
| generated `dist/style.css` | `23e010be2111f397e259eb954ef2c3c9c5fae1f95fd722c54eea5b7be290bcd8` |
