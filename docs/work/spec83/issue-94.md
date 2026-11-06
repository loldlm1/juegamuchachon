# Ticket94 — current-art and actual-preview measurement evidence

Scope: [ticket](../../tickets/visual-identity-upgrade/11-rendering-evidence.md), specification83stories132–133, [delegated owner direction](owner-direction.md). Standalone only; no application, saved game/contact, finance, schema, API, credential, dependency or deployment change. Original review baseline7397594a8fcfbec40fad067218653678ead8c799; prerequisite85/86 integration08c80f4934a1c00fa451636ad465170c6cebdac7. Shared execution record/tracker remains coordinator-owned.

Current [measurement guide](../../../design/identity/render-measurements.md) is canonical for protocol, exact source roles, commands, metric limits and physical-target resolver. Implementation source is being frozen before actual timing; completed numeric results will be linked below after collection. No revised-art timing or performance acceptance is claimed by this intermediate commit.

## Implemented seams and TDD

ECC tdd-workflow was the sole cycle, replacing delegated Matt TDD; actual package detector selected npm from package.json/lockfile, existing Node24.16.0/npm11.13.0/Playwright1.64.1. No extra checkpoint commits selected. Journeys reuse the existing deterministic lab: prepare→scene→run/stop/error→retain/export, plus actual catalog→detail→pause with one SVG.

| Behavior | Actual RED | Actual GREEN |
| --- | --- | --- |
| Equivalent revised-body adapter | `node --test test/benchmark/identity_render_lab.test.mjs`:4pass/1fail, executed new test `bodyLayers is not a function` after healthy existing tests. Earlier missing named-export import failure was replaced with namespace import to obtain healthy runtime RED. | Same5/5pass: actual nine material strips, current18.75outline, patterns/opacity and complete long-body/cache bounds. |
| Preview partial/failed statistics | Same command:5pass/1fail, executed `previewSamples is not a function`. | Same6/6pass: empty failed samples→null stats;90sample crop after30warmup; partial valid samples summarized; null unavailable cadence retained with null stats. |

`node --test --experimental-test-coverage --test-coverage-include='**/render-model.mjs' test/benchmark/identity_render_lab.test.mjs`:6/6pass, **100% lines/branches/functions** for maintained pure model. Shared current art/preview pure tests7/7pass. Existing Node typeless package warning is retained; no package metadata change. Ordinary scoped implementation commit preserves RED/GREEN evidence, no TDD checkpoint commits.

Browser command: `/usr/bin/flock -x /tmp/jm-spec83-browser.lock python3 design/identity/tools/run-render-review.py env IDENTITY_REVIEW=1 IDENTITY_RENDER_EVIDENCE_DIR=tmp/spec83-94-functional npm run test:e2e -- test/e2e/identity_render_lab.spec.ts test/e2e/identity_culebreo85.spec.ts --project=chromium --timeout=60000 --output=tmp/spec83-94-test-output`: **20/20pass,32.7s**. This includes current art8, lab12, five responsive44px/focus/contrast viewports, run/stop/export/partial/resize, actual missing-resource and draw failure, shared source/neck/material proof and actual preview probe's one-build/two-participant/no-Canvas/pause/move behavior. Prior lab-only11/11pass17.3s. Existing actual catalog86lifecycle/failure/responsive/disposal suite17/17pass26.5s with the same finite launcher and `test/e2e/identity_catalog86.spec.ts`. Functional collection is outside timing, not performance evidence.

The actual preview controller remains unchanged; the injected tool-only observer wraps real decode/SVG construction/rAF rather than copying draw logic. It schedules zero rAF; timed driver uses25ms timer polling. Clock/wrapper/poll overhead is disclosed. Shared `bodyMaterial` is extracted unchanged for two real adapters; native current SVG output remains covered by existing visual/material tests. No new framework.

## Measurement and judgment

Pending actual frozen-source collection. Historical measured source32c9da4eaea04d0499a56c7715776341a55d9692matches all six original raw source/asset hashes in final Chromium/headlessOpera/headedOpera, separate from immutable main review baseline7397594; exploratory evidence lacks that hash map and keeps its original attribution. Historical [Chromium success, headless Opera failure and isolated headed Opera success](../spec64/render-lab/observations.md) remain unchanged with original hashes and conditions; installed Opera is now139.0.6053.38, so old139.0.6053.22results are not current-browser acceptance.

Physical SM-T725 Chrome, phone model/browser identification, actual physical-size/touch/art-performance remain pending. [Guide resolver](../../../design/identity/render-measurements.md#evidence-and-unresolved-acceptance) names the next authorized operator checks; delegated art review cannot supply missing physical measurements.
