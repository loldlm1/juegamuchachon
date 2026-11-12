# Source, resources and terms

Imported on 2026-11-12 from [pixijs/open-games](https://github.com/pixijs/open-games) `main`, exact commit **`83b46762a5572430a94c01091353d0fa3d9909a4`**. Live `ls-remote` and the actual full clone agree. This is an independent **private** repository (`isFork=false`), not a native public fork. `main` is the unmodified initial import. Adaptations stay on `spec/148-three-repository-separation` and ticket branches until separately authorized final integration. GitHub Actions was disabled before first push; upstream workflows remain preserved source and must not execute during this work.

[Machine-readable baseline](docs/upstream-baseline.json) records the immutable full-tree ID, game resource-tree IDs, both lockfile SHA256 values and preserved upstream refs. The clone is not shallow, with all 33 reachable upstream commits and no tags at import. Private `upstream/dev` and `upstream/v7.x` retain the additional fetched source refs; private `main` retains upstream main. No subtree/sparse/history/asset filtering was applied. All265 upstream tracked files remain byte-identical at this setup milestone. Both game directories, their source/config/lockfiles and all 120 raw resources are intact: 64 Puzzling Potions, 56 Bubbo Bubbo; 94 PNG, 20 audio files, 2 TTF, 2 Spine JSON and 2 atlas files. Pipeline inputs include all `raw-assets/` trees and original `.assetpack.js` files. Files not bundled upstream (such as editable Figma/Spine authoring projects) are not invented or fetched.

## Identities and lineage

| Public mapping | Retained upstream directory/package version | Initial collection version |
| --- | --- | --- |
| Rebulú ← Puzzling Potions, author Mauro (`maurodetarso`) | `puzzling-potions/`,0.0.1 |0.1.0 |
| ¡Qué Bolas! ← Bubbo Bubbo, author AshsHub | `bubbo-bubbo/`,1.0.0 |0.1.0 |

Collection 0.1.0 means source/tooling baseline, not adapted game release. Upstream package versions are preserved upstream labels, not claimed upstream tags. Current backend saved game/rules/payout identities remain in Phoenix and are not relabelled.

The original [root LICENSE](LICENSE), [Potions LICENSE](puzzling-potions/LICENSE), [Bubbo LICENSE](bubbo-bubbo/LICENSE) and both game READMEs are retained verbatim. They contain the PixiJS MIT notice and inclusion condition. These notices do not turn separately licensed dependencies/resources into MIT software. The transferred local helpers came from project-owned platform baseline `73935f299c68518887ecb8fcfe2179e5761c1948`, last tooling commit `7eb833f6aa853ddde1766cf6b606f893e059ca26`; their game/financial authority remains nil.

## Bundled resource questions and selected local scope

Both upstream game READMEs describe their linked Figma files as read-only and state that their assets cannot be used in other projects. No Figma file was opened, cloned or downloaded here. The repository has a broad MIT notice while this resource-specific wording remains; the full bundled image/animation/font/audio trees have no separate comprehensive per-file permission inventory. In particular, Bubbo's bundled Bungee/OpenSans TTF files have no separately bundled font notices at this baseline, and Potions' Spine skeleton/atlas textures and audio remain attributable only to the imported tree and original notices. The precise reach of README design restrictions over repository-bundled files, original font notices and runtime-distribution conditions remain recorded questions.

The owner explicitly selected **all** original bundled resources for initial private local development, practice and integration, with redesign later, in [spec148's approved ticket amendment](https://github.com/loldlm1/juegamuchachon/issues/152). That selection removes the earlier local per-asset clearance/replacement prerequisite. It is a scope decision, not a license grant, blanket clearance, proof of paid entitlement or deployment permission. No initial replacement-artwork phase is imposed. Keep these questions visible for any separately selected distribution/deployment decision; no maintainer outreach, paid purchase or new generation occurred.

## Actual separately licensed dependencies

Each original npm lock is retained; `npm ci --ignore-scripts` selects exact dependency contents. Runtime direct dependencies observed from those locks are:

| Runtime | Potions | Bubbo | Recorded terms |
| --- | --- | --- | --- |
| `pixi.js` |8.14.1 |8.14.1 |MIT |
| `@pixi/sound` |6.0.1 |6.0.1 |MIT |
| `@pixi/ui` |2.2.7 |2.2.7 |MIT |
| `gsap` |3.13.0 |3.13.0 |GSAP Standard No Charge license |
| `@esotericsoftware/spine-pixi-v8` and nested `spine-core` |4.2.95 |absent |Spine Runtimes License Agreement |
| `pixi-filters` |absent |6.1.4 |MIT |
| `typed-signals` |transitive2.5.0 |direct3.0.0 |Installed package CC0-1.0; Potions lock lacks a license field |

Original runtime source notices remain in the installed packages; key non-MIT [GSAP notice](docs/notices/gsap-3.13.0.txt) and [Spine notice](docs/notices/spine-runtime-4.2.95.txt) are also retained here from installed source headers. [GSAP's actual Standard License](https://gsap.com/community/standard-license/) permits its defined uses and restricts competing visual-animation builders; upstream READMEs' older commercial-license wording is preserved historical content. [Spine's actual runtime terms](https://en.esotericsoftware.com/spine-runtimes-license) refer to Editor agreement section2 or the alternate per-user Editor-license route, and require applicable redistribution notices. No Editor entitlement was inspected or asserted. A successful local build supplies no entitlement/distribution determination.

The asset pipeline is `@assetpack/core`1.7.0(MIT); Vite7.2.2(MIT), TypeScript5.9.3(Apache-2.0), original ESLint/Prettier tools and every transitive dependency remain selected by each lock. Before any later distribution, retain the complete selected runtime/transitive notices alongside actual built outputs and review that selected distribution's requirements; T04 ships no runtime bundle. The source owner has not replaced license-bearing upstream files or hidden resource/runtime questions.

Initial locked installs reported 51 Potions advisories(2 moderate, 47 high, 2 critical) and 52 Bubbo(3 moderate, 47 high, 2 critical) on 2026-11-12, including development/build trees. No audit repair or dependency refresh was run. These are observed baseline findings, not a safety claim or a new per-asset local-use gate. See [T04 evidence](docs/t04-verification.md) for actual checks and limits.
