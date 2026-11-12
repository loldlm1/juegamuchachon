# Games collection 0.2.0 handoff

This source owner now delivers standalone **Rebulú 0.2.0**, practice adapter `rebulu-source-batches-fifo-v1`, for [T05/#153](https://github.com/loldlm1/juegamuchachon/issues/153), on the full-resource [T04 baseline](docs/t04-verification.md). The collection version is 0.2.0 in root `package.json`; upstream package labels remain Potions0.0.1 and Bubbo1.0.0. ¡Qué Bolas! is still the complete unadapted demo. The existing backend game release remains **0.1.0**, rules **`rebulu-source-batches-fifo-v1`**, payout **`rebulu-adaptive-v1`**; client/collection0.2.0 is a presentation/source release, not a saved-game version migration. No saved match or active Phoenix client is changed.

## Immutable source and resource inventory

[Provenance](PROVENANCE.md) and [baseline metadata](docs/upstream-baseline.json) identify original `pixijs/open-games` commit `83b46762a5572430a94c01091353d0fa3d9909a4`; source `main` remains that unmodified import. All120 raw resources remain byte-identical:64 in `puzzling-potions/raw-assets/`,56 in `bubbo-bubbo/raw-assets/`, including94 PNG,20 audio,2 TTF,2 Spine JSON and2 atlas files across both games. Original READMEs/LICENSE files, `.assetpack.js` inputs and both upstream lockfiles remain intact. No filtering, replacement artwork, Figma acquisition or asset removal is a prerequisite. The original resource-specific wording, GSAP/Spine terms, missing comprehensive resource/font notices and entitlement/distribution questions remain in provenance. The selected private local scope is no blanket rights claim or deployment authorization.

Rebulú uses the actual source `Match3Piece`, `Shelf`, `TiledBackground`, `SmokeCloud` and Spine `Cauldron`, source sprite aliases and source music/effects. Explicit source adaptations inject an owned ticker, establish a static reduced-motion Spine pose and resolve immediate GSAP cancellation. `src/runtimeContext.ts` holds an explicitly bound legacy-demo context; component imports never boot `main.ts`, navigation, original timers, storage or statistics. All upstream source files remain; modified source has its ordinary Git lineage.

Accepted pure rules/session/utility and independent JSON fixture/tests were transferred from platform `73935f299c68518887ecb8fcfe2179e5761c1948` into `puzzling-potions/src/rebulu/` and `puzzling-potions/tests/`. [Selected-rule/source notice](puzzling-potions/src/rebulu/THIRD_PARTY.md) retains the detailed mechanics, source fingerprints and independent original-source oracle pointer. The old custom Graphics scene is not transferred.

## Reproducible source and runtime inputs

Record **full games Git SHA + collection0.2.0 + Rebulú0.2.0 + selected adapter** at consumption, alongside immutable upstream baseline and counterpart integration revision. Build from that exact clean source using Node24/npm11 and the preserved Potions lock:

```sh
npm ci --ignore-scripts --prefix puzzling-potions
npm run build:rebulu:runtime
```

This runs original clean/format/lint/AssetPack/TypeScript/Vite checks plus an ESM library build. Inputs are `practice.html`, `src/practice-entry.ts`, `src/rebulu/`, the retained imported components/utilities, `.assetpack.js`, `raw-assets/`, `package-lock.json`, `vite.config.js`, `vite.runtime.config.js` and `tsconfig.json`. No sibling checkout, Phoenix service, account or credential is needed.

- Local standalone entry: `puzzling-potions/practice.html`; built entry:`puzzling-potions/dist/practice.html`. The original `index.html` remains an explicitly separate upstream demo with upstream rules.
- Importable entry:`puzzling-potions/dist/runtime/rebulu.js`; carry **every sibling runtime JS chunk** and `rebulu.css` from `dist/runtime/`.
- Carry **the complete** `dist/assets/` generated manifest/resource tree with it, preserving paths, along with source/runtime notices. The complete generated tree includes all original bundles, including resources outside the immediate practice screen. Do not flatten JS away from its atlases, Spine data, audio and textures. Generated output/caches stay untracked.
- Include `rebulu.css` as a stylesheet. Supply an explicit release asset root, for example `assetBase:'/games/rebulu/0.2.0/assets/'`; it resolves `assets-manifest.json` there and all manifest paths relative to that base. Built exports were actually consumed from a relocated `/release/runtime/` and `/release/assets/`, independently served from `dist`.

```js
import {mountPractice, createBoardView, REBULU_VERSION} from './runtime/rebulu.js';
const practice = mountPractice(connectedHost, {
  assetBase: '/games/rebulu/0.2.0/assets/',
  onExit: () => returnFocusToCaller(),
  // reducedMotion: true // otherwise respects the browser preference
});
await practice.ready; // resolves after ready controls or a recoverable Spanish error
practice.dispose(); // idempotent, including before ready settles
```

`mountPractice` owns one section inside the supplied connected host and returns the same live handle for a duplicate call on that host. DOM controls own start/restart/exit/audio; practice has no transport or storage. Caller disposal is required when replacing/removing its host; `pagehide` also disposes. Exit calls `onExit` after releasing the owned view. Retry preserves the chosen loader/base. Failure stays local.

`createBoardView(host,{choose(position),tick()},{assetBase,signal,reducedMotion})` is the separately exported renderer seam for T06. It resolves a view with `draw({grid})`, `animate(effectFrames,beforeGridSnapshot)`, `select(cursor,selected)`, `cancel()`, `setAudioEnabled(boolean)` and `destroy()`. Grid dimensions are9×7; row/column are zero-based. Effects keep the existing `Frame` shape (`swap/clear/fall/reshuffle`, grids, popped pieces and optional move/spawn positions); it never runs rules, advances time, awards points or requires a private seed. Session pure types are internal practice support; renderer snapshots require only a grid.

Each view owns its Application/private ticker/canvas/input and its source Spine clock. Restart reuses that single view, resolves/cancels old effects and rejects stale session generations. Destroy/abort release rendering and only that view's audio instances; delayed Application initialization, assets and sound completion cannot append/remount or restart audio. Immutable Pixi asset caches are shared for **one selected absolute release base per loaded module**, including simultaneous same-release views. Different bases fail explicitly; do not mix the legacy standalone and embedded runtime in one document. Pending Pixi network loads may complete into that shared cache, without reviving a disposed view. Sound starts only by the Spanish activation button and is optional.

Renderer `cancel()` also stops that view's active sound effects and rejects pending old effect playback. Enabled background music survives cancellation without starting another instance; disabled audio stays disabled. A new effect may play after cancellation, and other audio owners remain untouched. Both ordinary and late-initialization renderer teardown explicitly remove only the owned canvas and preserve global Pixi resources used by surviving same-release views. [Restart-audio and renderer-ownership follow-up](docs/rebulu-audio-followup.md) records both observable regressions and verification. This unreleased correction retains collection/client0.2.0 and all saved backend identities; consume its exact Git revision deliberately.

Source pieces also guard post-tween visibility/interactivity updates by animation generation. Cancellation, setup/redraw and replacement animations invalidate old continuations, so a cancelled pop cannot hide a reused piece and a cancelled swap/fall cannot unlock its replacement animation. Normal source animation completion and spawn interactivity remain covered by the browser lifecycle regression; [verification](docs/t05-verification.md#independent-review-correction-cancelled-source-piece-reuse) preserves the independently found failure and its RED/GREEN correction.

## Preserved rules and boundaries

Practice is finite180000ms; elapsed0/60000/120000ms chooses4→5→6 ordinary types for future refills without replacing earned board/powers/points. Stable ordinary1–6 map to the original six source texture aliases; specials7–10 map blast/row/column/colour. Source bonuses, sibling batches, origin-first special activation, FIFO effects, whole-board refill RNG consumption and accepted-action captured-phase continuation remain frozen by independent expectations. New inputs at the deadline fail; accepted finite effects may finish. Limits remain64 cascade rounds and32 reshuffle attempts followed by bounded fallback preserving powers; no score/time is awarded for recovery. Upstream60-second/survival modes are not practice rules.

Practice owns no platform authentication, room/entry admission, competitive randomness, saved results, ranking or money. No server is contacted beyond ordinary local static resource requests. T06 owns actual authoritative Phoenix/Channel binding, pinned output adoption, server projection validation, competitive commands/recovery/results and its real integration checks. No active Phoenix source/art is removed now. ¡Qué Bolas! adaptation remains T07/T08. Later original-artwork redesign remains separate.

## Actual checks and limits

[T05 verification](docs/t05-verification.md) records intended RED/GREEN, actual functional/browser coverage, full build/type/lint, resource/lock preservation and dependency scope. The browser smoke uses a disposable owned Playwright context and loopback4035, then closes previews/browser; it includes real DOM keyboard/pointer scored play, original assets/music, restart/exit/focus, immediate animation cancellation, delayed startup/audio disposal,320px reduced motion and relocated production output. Controlled-time unit tests prove minute/deadline boundaries; no three-minute native duration, sustained capacity or device-performance acceptance is claimed.

Inherited T04 npm findings remain recorded, including Potions production `@xmldom/xmldom`0.8.10 high and development critical chains. No lock/audit repair is claimed. The adaptation loads only the version-selected bundled manifest/assets; it adds no uploaded XML, untrusted templates, shell arguments, account data, result upload or competitive path. This narrows new exposure without claiming the baseline safe. No deployment, hosted preview, final target merge, tag/release, Figma, outreach, paid entitlement or image generation occurred. Native tooling availability/configuration/SDK fixture evidence and operator acceptance remain distinct; T05 needs no new MCP configuration/trust or branded-role machinery.

## T06 renderer correction and Phoenix consumption

T06 preserves held source-pointer input across repeated identical grid redraws. Snapshot `draw` skips reconfiguring an unchanged displayed grid; animation steps and `cancel` explicitly invalidate/reset their generation and redraw ownership. Restart's cancelled-pop/replacement guards remain intact. `build:rebulu:runtime` also emits `dist/NOTICES.txt` from the exact locked production dependency notices, original README and provenance/open questions; carry it alongside the complete runtime/assets. This is a conservative notice superset, not asset clearance.

[T06 source checks](docs/t06-integration.md) record the actual held-pointer RED/GREEN and source coverage. Phoenix owns deliberate exact revision adoption, HTTP/Channel access, snapshot/command validation, navigation and persisted money/results; its T06 receipt records actual adoption separately. No source publication alone establishes Phoenix integration or target acceptance.

T06's independent rebuild also corrected the retained AssetPack configuration to use its existing FFmpeg bitexact muxer/encoder options for Ogg output. Default Ogg serial randomness previously changed generated audio names and the manifest on every clean build. Both original MP3/Ogg settings and all raw resources remain retained; two complete clean builds now match. Use the exact pinned toolchain/native binary and verify the complete output inventory when adopting on another environment.
