# Ticket 85 · Culebreo practice, joined art and future concepts

Source: [ticket #85](https://github.com/loldlm1/juegamuchachon/issues/85), [approved local ticket](../../tickets/visual-identity-upgrade/02-culebreo-practice-and-items.md), [owner direction](owner-direction.md). Work is on `worker/spec83-85-culebreo`, started from selected/integrated `502f77f86b8cb0c15fe458dcae323d66d721a0cf`; integration `185bb084c3b5b4baec6e8b6b5b97257ece49b74f` was fast-forwarded before broad checks, then current integration `651372c7ebc120718ee98a85401663697ef691e2` (independently reviewed #92) was fast-forwarded before handoff. Shared README/COPY/STATES append conflicts preserve both families, GUIDELINES keeps separate current sections, and owned runtime hashes remain unchanged. Immutable review baseline remains `main` at `7397594a8fcfbec40fad067218653678ead8c799`. Root owns [PR #96](https://github.com/loldlm1/juegamuchachon/pull/96) and the shared execution record.

Owner selected A, requested a coherent head/body join and delegated subsequent recommended design choices. Scoped local edits/checks/task commit are authorized; no direct human approval is invented for new art. No application, schema, dependency, game mechanics, financial rule, release or deployment changed.

## Delivered behavior and reusable sources

- Straight-neck native focused/relaxed v2 masters preserve the golden-eyed character and full source framing. Common head center, outward tangent, rotation and opaque-neck body underlap remove the own15-unit displacement and unrotated rivals.
- One [shared kit](../../../design/identity/practice-art.js) supplies native body cross-sections, patterns, participant marks, food and arena backdrop. The selected [historical adapter](https://github.com/loldlm1/juegamuchachon/blob/cb4f2df57a242ba0d8d31c2623e8958b8cfd4779/design/identity/treatments/art.js) consumed it at this ticket snapshot; the maintained catalog now uses [catalog-preview.js](../../../design/identity/catalog-preview.js). [Pure art mapping/model](../../../design/identity/culebreo-art-model.mjs) and [API/source guide](../../../design/identity/culebreo-kit.md) distinguish authored dimensions from unchanged authoritative contact/steering.
- Práctica retains instructions, active/menu, completion/reset/error, meaningful local controls, actual sign-in destination, permitted unverified fixture, own-follow crop, opposing placements/safe areas and non-color/value cues. It remains explicitly synthetic, local solo+bot, no entrada/prize/balance/ranking effect.
- Natural marks earn+1 mass; collision marks show exact12/5 and variable crowded values. Actual shown boost requires enabled rules and paid mass/credit; protection suppresses it. Reset→zero points restores no paid credit.
- [Joined-character proof and separate original item/cosmetic plate](../../../design/identity/culebreo-kit.html) show both expressions/patterns/backgrounds/scales and horizontal/diagonal/vertical/tight curves. Magnet/bolt/crown/stellar-finish concepts are unavailable, with no pickups/powers/ownership/full inventory.
- Current inventory, canonical family guidance, Spanish copy/states, provenance and practical exports are reconciled. Original39 records/bytes are unchanged; changed #84 adapter metadata retains its exact historical source/selection record. V1 currently supports edit-input/historical inventory links only; #95 should migrate those to exact Git references and retire historical-only files. No permanent second package is required.

## Artwork decision and exact provenance

Four native `image_gen__imagegen` calls completed with transparent background; no API fallback, local model, raster paint/filter/crop or new dependency. Two focused attempts and an alpha-only follow-up were inspected; focused call2 was selected, alpha call3 discarded for a closing edge. Relaxed call4 matches its neck/framing. [Exact prompts/roles](../../../design/identity/PROVENANCE.md#ticket-85-straight-neck-siblings-and-current-kit), [all native input/output hashes](evidence/85/generation.json), [measured alpha/frames](evidence/85/art-measurements.json) and inventory source relationships preserve the actual process.

Final masters: focused SHA256 `5a383be5d5bdf334a349c6187ea3bf77559bdc45501ea56c95044acf90f8750d`, relaxed `46bce4801d5e28dd9a7df81cd82fb3fbf2a7c1f38a16a58679db612e6d6db070`. Both1536×1024 RGBA0–254. Focused alpha≥128 footprint895×570, relaxed893×546; the96×64 display frame includes margins. Source x300 alpha≥240 neck spans focused y378–674 and relaxed381–672. Declared art center(42,32.9375), neck(18.125,32.9375), outer18.75/skin17.25 are render-authoring values, never saved world/contact parameters.

Coordinating agent reviewed attachment plus corrected cyan-top/violet-underside against renderer SHA `e401722adcc66174e6f07e48a4af61398c4b28025c205a01cd369e7358f8a631`. The pre-size-correction proof `f2f01511d3a5e35264d6ea53dd204830fc07f71b8890ad562c6b71b330b8be25` establishes that material direction, not exact CSS-size acceptance. Final coordinating-agent review accepted actual-size proof `09452195704c1f79d7ceaa825870bc47a44c971e1780b2b7d2844a21be483e1c` and proofCSS `f606ac1c00e9db8267bfc23bd8f7227a3691f091a4d314ee897d0b8092ff9d59`; the renderer is unchanged. [Current proof](evidence/85/joined-kit.png) supersedes that pre-size capture for size evidence. No artwork review establishes physical/performance or direct human approval.

## Actual ECC TDD evidence

Runner detection resolved existing npm/package.json+lockfile; Node24.16.0, pinned Playwright/Chromium seam, no install. ECC `tdd-workflow` was the sole cycle; no extra checkpoint commits.

| Behavior | Intended RED actually executed | GREEN / guarantee |
| --- | --- | --- |
| Reusable logical center/heading/availability model | `node --test test/benchmark/identity_culebreo_art.test.mjs`: expected missing new module/API; source seam did not exist. |4/4 model PASS; stable center under0/±90/180/45° and scales.5/1/2, expression-invariant map, tangent/degenerate trail, sampled curve/ribbon, paid/disabled/protected boost. |
| Rendered center/tangent contract | Focused browser body/head test failed missing declared mapping; previous own body began15 units behind head and rivals never rotated. | All12 actual image/path screen transforms coincide; outward heading tolerance.03rad. Native strip/body starts at unchanged logical head center. |
| Zero-mass reset | Reset→score0→held boost visibly left owner trail active. | Same focused case PASS after reset availability becomes empty; paid/empty/disabled/protected cases all checked. |
| Tube material orientation | Actual composited native tube top G34 vs bottom223 contradicted cyan-top neck. | Shared normal-offset direction reversed; actual pixel-side checks PASS horizontal and45°. |
| Current lab resource error | Old v1 abort route missed current resource; lab remained “Listo” instead of visible preparation error. | Actual loaded artSources URL is intercepted; healthy preparation+missing-asset error PASS2/2 without starting timing. |
| Proof actual CSS sizes | Focused screen-matrix RED observed111.6CSSpx instead of labeled96 at1280. | Fixed240CSSpx scene plots; own8 replay PASS and all32 rotated/unrotated image frame scales are96/48 at all5 viewports (160cases, max floating error2.84e-14). |

Broken server sessions (`ERR_CONNECTION_REFUSED`), one interrupted shell143 and a Playwright import.meta/CommonJS test-setup detour are explicitly **not** intended RED or acceptance. They led to a finite flock-owned server4190 launcher with exact owned-process cleanup. Root4174/other worker ports were not signaled. Earlier33/36/45 green attempts predate final fixes and are not presented as final acceptance.

## Verification and coverage

[Measured verification](evidence/85/verification.json) and [exact source/test hashes](evidence/85/verified-source-hashes.json) record the actual revisions. The stable broad replay passed **46/46** across practice, selected shell, new85 cases and existing competitive consumer. A subsequent proof-only CSS/size-assertion change passed the complete own **8/8** replay; the unchanged other journeys were not repeated. Lab healthy/error checks passed **2/2**, without timing. After #92 integration, owned85 source hashes stayed identical; three shared documentation append conflicts were resolved by retaining both sections and directly validated. No broad replay is claimed against new #92 bytes; its [independent review](merge-92.md) supplies that separate evidence.

- Pure model: `node --test --experimental-test-coverage --test-coverage-include='**/culebreo-art-model.mjs' test/benchmark/identity_culebreo_art.test.mjs` →4/4 PASS, **100% lines/branches/functions**. Existing lab-model regression adds4 more PASS.
- Practice V8 executed ranges **92/102 (90.20%)**, functions31/32; selected adapter/shell **69/69 (100%)**, functions24/24. These are nested executable function/block ranges, not line/branch/byte coverage. Browser line/branch coverage for DOM renderers remains unmeasured; pure model coverage above is separately measured.
- Browser local-only validation: no errors/external requests/writes/workers/sockets in current practice/kit checks; selected shell and existing competitive consumer retain their focused guards.
- Real existing checks cover320×812,375×812,390×844,844×390,1280×800; ≥44px controls, ≥3px focus, ≥4px owner-label clearance, measured text/control contrast, reduced motion, keyboard and actual emulated touch in portrait/landscape.
- Static checks: Node syntax, native SVG XML/source-export equality/no embedded raster, asset bytes/hashes, original39-record equality, local links, scope and whitespace. No standalone build/type/lint script exists for this static specimen; Playwright compiles its specs. Application/Mix build is outside unchanged source scope.
- Security review: account fixture allowlist and textContent remain; assets are module-relative local URLs; no new fetch/API/storage/eval/credentials/payment code. SVG namespace URL is not a network request.

## Remaining boundaries and downstream work

#86/#88 consume this actual kit/mapping; #94 must migrate the historical lab body/frame and equivalent cache before revised-art measurements. The measurement helper now hashes actual artSources/model and explicitly labels its legacy body/frame scope; the current missing-resource test follows actual loaded resources. No new timing/profiling or performance result is claimed.

Source inspection is not reproduced authoritative collision/input/authentication behavior. Physical SM-T725 Chrome, a phone whose model/browser remain unspecified, actual-size physical/touch and revised-art performance remain unperformed. Root owns independent integration review and completion of the remaining spec83 tickets. Final main merge/release/deployment remain ungranted.


Local ticket85 implementation/artwork evidence is complete for root independent integration review. The next action is to review/integrate the scoped worker commit and reuse the kit in #86/#88; continue #94/#95 evidence/retirement separately. This does not complete parent #83 or authorize main merge.
