# Spec117 initial coverage integrity review

Read-only audit of immutable candidate `12daf5ab94c72f9273898d0da0435ca6848ca99f`, integration reference `4a3aab6`, original baseline `fd99041df35790d87107f0240b1e9cd1f1a6a899`. Reviewed project AGENTS, verification guidance, spec coverage requirement, configured Mix threshold, candidate receipt/helpers and existing evidence. This review writes only this external file. No source, Git, execution record or tracker edits; no build, test, browser, BEAM, database, installation or network activity. Existing raw captures were reconverted in memory with the already installed pinned standard tools, without rerunning capture or changing evidence. Mutable reporting fixes and future Node cases are outside this review.

## Verdict for specific claims

**PASS:** captured original scene/app/game source content matches candidate bytes; standard converter reproduces the retained native scene metrics and every retained per-entry app/game coverage object; invalid empty-map entries are distinguishable and must be excluded. **PASS:** the eligible fixture entry supports app.js 85/94 and game.js 104/124 source lines, with the branch/function qualifications below. **PASS as recorded, not independently recomputed from BEAM export:** all nine listed BEAM source-line results exceed 80% on the recorded successful export. This is not overall readiness, T03 unlock or whole-application acceptance.

One metadata qualification is required: the native-only summary labels a hash of parsed-and-reserialized map JSON as `mapSha256`, while the current helper uses the exact decoded inline-map bytes. Both hashes are reproducible from the same native capture. Correct the value or identify the normalization explicitly before calling it an exact raw-map hash; this does not invalidate the reproduced coverage or source identity.

## Exact source and capture integrity

Evidence directory: `/tmp/spec117-coverage-evidence/`. Raw file SHA256:

| Capture | Raw evidence SHA256 | Entries |
| --- | --- | --- |
| scene-native.json | `1010da672f47a62162d22164d28d9cf9e1368a1a22fe824c7c681acec079917b` | 1 |
| fixture-phoenix.json | `4ca8625ddd06e67052276f78785cf664bd227d5b524e4bc3a960aca859a62c19` | 2 |
| rebulu-phoenix.json | `c432a80e827f9e95827bf8427f2e470b764a0678c32d896fbf08b603e4075767` | 2 |

All four Phoenix entries have identical captured bundle SHA256 `6cd0c0482809ac618b5204a6ae2ebbd13623765e6b3be97ca0f49fa1ddc9b753` and exact decoded map SHA256 `4d3157e1a5a63549ffc407bff78da20863c192b37d798497c573786f4161b993`. Captured bundle bytes also match the current built artifact. The map source contents match both current disk and immutable candidate:

| Original source | Lines | Source SHA256 |
| --- | --- | --- |
| assets/js/app.js | 94 | `0463cc852f8f1fcdb8017e77a7d954b9c8314fc5a00923fce378962b0a409588` |
| assets/js/game.js | 124 | `251418757048cea5a91ab64ac97c0919b1901c966ceb3c7647fbd8562bcbf76c` |
| assets/js/rebulu/scene.ts | 166 | `8c89785629cc92a048f071c9ca86239d564e36ecb6e5b59698a663bff8d13c6f` |

The Phoenix map owns both generated app spans: generated line 52968 maps original line 26; generated lines 53642–53677 map originals 33–94. game.js maps generated lines 53314–53483 to originals 4–124. Mapping is therefore source-owned across both app spans, not an arbitrary generated-byte slice. Line denominators are the standard V8-to-Istanbul source-line convention, not independent AST executable-statement instrumentation. No mixed original-source revision was found among the three audited modules/captures. This comparison does not audit every application module.

Native bundle SHA256 is `0dceb36219bacaef9e3e3a0704064667fad35e9f135973c9fbd2f0f2e657d42e`. Exact decoded native map bytes hash to `39e40eb571c666c17637c32ec3d758ee4beaf29cd0f494e804adae287472a560`; parsing and compactly reserializing that same map yields `393748a8b1f97747fb74145b61c5b62bd1baa4d1c3baf83b9cb9dcdd717db576`, the value currently in `source-mapped-summary.json`. This explains the metadata discrepancy without a source mismatch.

## Standard converter and eligibility

Independently used existing `v8-to-istanbul@9.3.0` and `istanbul-lib-coverage@3.2.2` in memory. The eight app/game objects exactly equal the complete retained `statementMap/s/fnMap/f/branchMap/b` objects in `app-game-source-maps.json`; their summaries reproduce `app-game-converter-inspection.json`. The native scene object exactly equals `scene-native.json.istanbul.json`.

| Capture/entry/module | Lines | Functions | Branches | Valid interpretation |
| --- | --- | --- | --- | --- |
| native/0/scene.ts | 166/166, 100% | 19/19, 100% | 106/115, 92.17% | Real isolated scene fixture coverage |
| fixture/1/app.js | 85/94, 90.42% | 0 denominator, N/A | 3/3, 100% | Eligible mapped branch evidence; named functions are not required to make these lines meaningful |
| fixture/1/game.js | 104/124, 83.87% | 10/14, 71.42% | 35/45, 77.77% | Eligible real fixture bootstrap coverage; function/branch gaps remain |
| rebulu/1/game.js | 50/124, 40.32% | 2/13, 15.38% | 0 denominator, N/A | Real no-game-root path only; cannot replace fixture coverage or supply branch acceptance |
| rebulu/1/scene.ts | 88/166, 53.01% | 12/19, 63.15% | 35/45, 77.77% | Actual Phoenix Rebulú capture alone is narrower than isolated native fixture |

Both Phoenix entry0s have no source-owned function or branch maps for app/game/scene, despite converter-default line 100%. Rebulú entry1 app.js likewise has neither map. These default 100%s are invalid evidence and must not enter any union. Empty function/branch denominators must display N/A, not acceptance-grade 100%. A nonempty mapped branch denominator makes fixture entry1 app.js materially different from the empty entries. Rebulú entry1 game.js has real mapped functions but no branches; it can be retained as narrow evidence, not used to infer 100% branch coverage. This audit does not union entries.

The raw native capture's mapped sanity source reproduces zero original lines 3, 4, 6 and 7, function hits [1,0] and branch hits [1] and [0]. Thus the converter retains an uncalled nested function and false branch rather than masking their zero hits. Source-owned line percentages do not imply all branches on covered lines executed.

Native scene 100% is proved by the isolated real Pixi fixture with the candidate scene source. It is not 100% scene coverage by the actual Phoenix journey. Likewise app.js here means the 94-line source module, never the entire JavaScript application. The retained `source-mapped-summary.json` contains only native scene evidence, not a passing combined report. Candidate helper refusal is expected because it incorrectly requires both mapped functions and branches for app.js; no passing combined-helper claim is supported by the candidate.

Recorded fixture misses reproduce exactly: app.js 81–89; game.js 31–33, 71–79, 82–83, 109 and 113–117. Native scene has nine missed branch entries despite all source lines/functions covered. No full branch or function gate for game.js can be claimed from these captures.

## BEAM record and policy limits

Candidate `test/support/affected_module_coverage.exs` imports exactly one selected export, discards generated line 0, groups duplicate source-line keys and counts a source line covered when any associated entry has a hit. This is a coherent source-line convention, avoids duplicate denominator inflation, and does not merge shifted lines from multiple exports. `server-coverage.json` numeric records match the receipt:

| Module | Covered/total | Percent |
| --- | --- | --- |
| Catalog | 22/22 | 100% |
| Practice | 10/12 | 83.33% |
| PageController | 33/35 | 94.29% |
| GameController | 15/15 | 100% |
| GameHTML | 21/22 | 95.45% |
| PracticeController | 13/13 | 100% |
| PracticeHTML | 6/7 | 85.71% |
| RoomController | 36/38 | 94.74% |
| RoomsLive | 197/219 | 89.95% |

Existing server log records seed 117117, 66 passed, eight line-selection exclusions and 26.3 seconds. Export `/home/loldlm/.local/share/codex-worktrees/juegamuchachon/spec117/coverage/cover/spec117-initial.coverdata` exists with SHA256 `9ebda7373927b68ef683123b9e19a61debe4d20146a3b22811d94e9ab3a788be`. I did not import or independently recompute it in BEAM, nor independently bind its compiled-source provenance; the receipt, one-export helper and retained numeric output are mutually consistent. Do not represent this read-only review as a second successful server run. Practice misses 16/28 and RoomController misses 68/113 are retained, not erased by convention.

Spec coverage requirement at `docs/specs/pixi-puzzle-game-adaptations.md:206` preserves the existing 80% policy for affected executable modules and forbids unmeasured full-application claims. Existing `mix.exs:15` configures source-line summary threshold 80. ECC guidance specifies minimum 80% but does not establish an 80%-for-every-Istanbul-metric rule in the inspected policy. Therefore a clearly identified per-module source-line threshold interpretation is supported: the nine recorded BEAM modules and eligible scene/app/game line results exceed 80%, using different truthful seams on matching source bytes. That does not establish every relevant module was audited, all error/edge cases are covered, or complete ticket acceptance. An explicit all-metrics threshold, if selected elsewhere, would remain unmet by the existing fixture game.js function/branch figures. Converting N/A to 100%, pooling modules to hide a below-threshold module, using changed-line coverage, or calling isolated scene coverage actual Phoenix journey coverage would be invalid.

## Next reporting action

Use explicit per-module/per-seam results, exclude invalid defaults, expose N/A and remaining function/branch gaps, and either correct native `mapSha256` to the raw-byte value or label its existing normalized-map semantics. Preserve this review's BEAM recomputation limitation. A later reporting implementation or additional capture/test evidence requires its own focused review; this audit makes no T03 or readiness decision.
