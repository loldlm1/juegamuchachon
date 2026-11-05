## Parent

[Visual identity package specification #64](https://github.com/loldlm1/juegamuchachon/issues/64).

Source user stories: 102–114. Inherits the parent specification, glossary, current ADRs and confirmed standalone-browser testing seam. Draft for breakdown approval; no child issue has been created.

## What to build

Let a reviewer run and understand a small local comparison of current-style and proposed Culebreo artwork in equivalent deterministic scenes. Present actual asset and drawing costs, repeated frame behavior, visual trade-offs and device limitations inside the same review bundle, without changing or benchmarking a deployed multiplayer game.

## Acceptance criteria

- [ ] Add the bounded art-rendering lab to the existing local review bundle using the Culebreo gameplay kit. Label any current-style approximation accurately; do not claim it is an unchanged whole-game baseline.
- [ ] Use matched deterministic state, motion, participant/food density, viewport, Canvas backing resolution and comparable quality across treatments. Include representative sparse/crowded cases and record the chosen workload, including long-body/value-label costs where relevant.
- [ ] Compare simple geometry, cached repeated detail and compact preloaded assets where useful, without declaring procedural drawing or image files invariably faster. Keep visually reduced-quality cases separate from genuinely matched comparisons.
- [ ] Record asset bytes and loading/decode/initialization separately from recurring drawing. State warmup and repeat-run protocol, actual device/browser versions, dimensions/backing pixels, quality settings, frame timing distributions/stalls and draw rate; retain failed or interrupted runs and observable detail trade-offs.
- [ ] Use the confirmed older AMD A8-3850 desktop for available local measurements. Distinguish automated Chromium runs from actual Opera results and physical SM-T725 Chrome results; retain inaccessible targets as pending with a clear next check rather than inventing results.
- [ ] Keep the unspecified phone model/browser and physical-phone evidence visibly unresolved. Browser emulation and earlier twelve-player acceptance do not establish those results; no new fixed capacity or renewed multiplayer benchmark is introduced.
- [ ] Aim to avoid art-related regressions against matched baseline observations. Make an evidence-backed accept/revise/pending judgment, reducing effects or revising assets as indicated; disclose any unresolved regression rather than invent a tolerance or 60-FPS guarantee.
- [ ] Separate completed drawing from heartbeat RTT, snapshot freshness, input-to-visible response, network/server capacity and full-game acceptance. Do not diagnose all existing FPS dips or claim battery/thermal behavior from this experiment.
- [ ] Verify the lab's externally visible controls, workload equivalence and results presentation through the existing local browser seam. Use focused RED/GREEN tests and actual applicable coverage reporting only for meaningful new logic that cannot be reliably checked there, such as timing summaries; avoid a new test framework.
- [ ] Preserve reproducible workload/protocol/results and the required asset references within the project. No application, production/staging, game transport, account, financial or deployed diagnostic changes are needed.

## Blocked by

- T02 — Review Culebreo through the complete Práctica journey.
