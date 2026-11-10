# ¡Qué Bolas! 0.1.0 editable source and runtime rights

The reviewed foundation is [PixiJS Open Games — Bubbo Bubbo](https://github.com/pixijs/open-games/tree/83b46762a5572430a94c01091353d0fa3d9909a4/bubbo-bubbo), exact commit `83b46762a5572430a94c01091353d0fa3d9909a4`. The external sparse checkout was rechecked at that revision before adaptation. Public game identity is ¡Qué Bolas!, independent development release0.1.0. No nested checkout, source sync, runtime source download, upstream startup, navigation, storage or high-score persistence is shipped.

`boardConfig.ts` retains the useful editable source rule/geometry configuration: four ordered ordinary identities, three specials, thirteen/twelve sparse rows, initial ten top insertions,428-unit width,428/13 diameter,925-unit top anchor,145-unit danger distance, per-bubble special chance, weighted heterogeneity and retained powers. Source initial top insertions leave an odd twelve-ball top row; both row parities and source vertical pitch remain unchanged. `engine.ts` adapts `Bubble.defaultX`, `BubbleLine` sparse row placement, `LevelSystem` row creation, weighted generation, neighbourhood/cluster and unsupported-component removal, `CannonSystem` revealed queue/weighted ordinary shots, `PowerSystem` three handlers, `ScoreSystem` group-count awards and `PhysicsSystem` attached-edge/collision checks into serializable local rules. These are editable adaptations rather than copies of the entire systems framework. Source art and runtime-dependent drawing/audio/tween calls are replaced.

The initial shot and reserve queue contain three visible ordinary identities. Generation retains source ordinary order yellow/green/red/blue, neighbour-biased weight0.5, +0.01 heterogeneity per completed pressure row, and a1% special trial on each third **created grid bubble**. A special is chosen uniformly from bomb/super/timer. The source comment about every third *line* is not its executed rule. Cannon weights retain cumulative grid-created counts and exclude the currently selected ordinary identity; they do not publish an unrevealed future stream. The deterministic xorshift32 seed replaces Math.random only for browser-local practice/tests and is not a competitive randomness contract.

Initial-shot cluster traversal admits adjacent special members only from the initial ordinary ball; a special does not expand a matching flood. A valid size≥3 cluster increments the logical drop group. A smaller special-containing cluster retains the shot initially, destroys captured specials without credit, runs their handlers in traversal order, then detaches unsupported components. Bomb drops its bounded radius-two neighbourhood, including special balls without recursively activating them; the row-clearer removes its actual row, dropping ordinary members but destroying special members without credit. Timer freezes own-board pressure for five seconds and grants no extra round time. Unsupported components include all types and drop for credit. Every confirmed scoring removal earns10×the next count in its current group; the first three ordinary drops in a fresh group total60. A special-only/unsupported shot does not invent a new group. The source device-dependent bounce award moves to logical removal; visual timing never chooses points. No high-score/local-storage or competitive score submission remains.

The pure bounded shot solver replaces frame-dependent physics and source unbounded nearest-three recursion. It uses source muzzle offset80 and12-unit fixed flight steps,0.9-diameter contact, side walls at radius-inset±214, stable source nearest-neighbour ordering and a96-step visited fallback bound. Flight is capped at512 steps; impossible/no-slot shots reject without consuming the queue. Input is restricted to upward angles[-π+0.15,-0.15] to keep every accepted shot finite. Roof fallback attaches to the nearest free source slot rather than destroying a projectile above the source ceiling. These finite local adaptations are explicit, not upstream parity claims.

T09 completes the finite180-second local round. Ordinary rows capture3/2.5/2-second intervals at scheduling; source logical line count below8 separately selects150ms urgency before insertion. Empty interior lines count; only empty bottom lines are trimmed. Freeze pauses own pressure for5000ms while the common clock/phases continue. `beginShot` captures the input/key/phase and a bounded260ms flight deadline; `continueShot` resolves collision, snapping, powers and logical detachment against the then-current board once. The local session schedules continuation at that flight deadline or the fixed180000ms cutoff, without adding time. An earlier attached-ball loss fixes score and cancels pending scoring. The immediate `shoot` and `attach` seams support source fixtures; they are not the session's accepted-flight lifecycle. Finite512 flight/96 snap bounds replace source recursion. The independent `test/fixtures/bolas-rules.json` records source/adaptation expectations for later authoritative parity. No temporary paid profile, room registration/settings reservation, authoritative result, wallet or ranking integration is added here.

## Assets and dependency decisions

Upstream README explicitly forbids reusing the linked read-only Figma assets. MIT code permission does not clear its illustrations, fonts or audio. None is imported or traced. Native circular balls, stamps, cannon and power glyphs follow the project's retained [upfront director handoff](../../../docs/work/spec117/bolas-direction.md). Concept PNGs remain reference-only and are never runtime assets. The existing canonical local Montserrat is reused with `/fonts/OFL.txt`; there is no new font/artwork approval or raster/audio generation.

The inspected upstream lockfile SHA256 is `3cc0a3c3ce48e72f0e7679e18c65dd2d320728cef43bd2e6c3e9dfb6161bf9d0`. Its actual selected revisions are PixiJS8.14.1, @pixi/sound6.0.1, @pixi/ui2.2.7, GSAP3.13.0, pixi-filters6.1.4 and typed-signals3.0.0; its development tree includes Vite7.2.2, TypeScript5.9.3 and AssetPack1.7.0. **Only the existing root-locked PixiJS8.14.1 runtime is retained**, under MIT. No upstream package-manager tree, Vite/AssetPack, GSAP, Spine, sound/UI/filter/signals dependency or audio is added. Existing root lockfile/runtime notices cover PixiJS and its locked transitives (MIT/ISC/BSD-3-Clause), separately from upstream code. The static `/licenses/que-bolas.txt` response retains the code/runtime/transitive notices; no new runtime audit is claimed by this source inspection.

## Inspected immutable source fingerprints

SHA256 of original files under `bubbo-bubbo/src/game/` at the selected revision:

| Source | SHA256 |
| --- | --- |
| `boardConfig.ts` | `942df9b0eafd1cd21dbfc68ff4f915eb0aab70c2fb0001f314afceb35768d45b` |
| `entities/Bubble.ts` | `af9fbec9865e981f0180595b4adb40e5a4ec8a2d13bdc87a0ad4533a387f26bf` |
| `entities/BubbleLine.ts` | `c300ee24c4ec256d9c660ae396f8e2dd278f32dcc23a91b5fbc0d23af2bce475` |
| `systems/LevelSystem.ts` | `92e1f8c118b68afa6ca98d12a0fc82ef54e139140bb7f9b563e750b034492108` |
| `systems/CannonSystem.ts` | `7082e7db8f07fc6745cf372bfead1d13d672fa79cd05088a0e864778fcbde01c` |
| `systems/PhysicsSystem.ts` | `9efe81065fead98edb640316a42de9384900c12c08e2a80c6b4a7f62118bd86f` |
| `systems/PowerSystem.ts` | `16a9b113fab58151751ab7a09742f0b4772b4e3eaee9447ae09d80d27a9a27ba` |
| `systems/ScoreSystem.ts` | `548bf24967baf4f67f5d5f3c23a0407b5b4b744659fb076f617960cf15f43762` |

## Retained source MIT notice

Copyright 2025 PixiJS

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
