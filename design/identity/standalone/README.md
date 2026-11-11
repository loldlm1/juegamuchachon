# Standalone identity proposals and local practice

T02/#134 compares **Patio abierto** and **Umbral eléctrico** through the actual catalog → static future-Culebreo detail → return journey. Both remain proposals pending the single combined T06 owner checkpoint. The actual [director handoff](../../../docs/work/spec132/t02-direction.md) owns their concepts, exact prompts, native marks, type, crops and intended puzzle worlds. T03 adds two playable representative Rebulú material/title/frame/key-art and effects comparisons while reusing T01’s actual mechanics. T04 adds the corresponding playable ¡Qué Bolas! comparison through its existing engine/session/scene, six custom ball identities plus a functional super remainder, original launcher/frame/title/key art and finite effects. The [single inventory](../assets.json), [canonical tokens](../tokens.css) and [provenance](../PROVENANCE.md) retain candidate scope and historical approval boundaries; no second resource registry is introduced.

Use the root `.tool-versions` and npm lockfile. On this machine, select the asdf shims first; other machines should activate their actual version manager. From the checkout root:

```sh
export PATH="${ASDF_DATA_DIR:-$HOME/.asdf}/shims:$PATH"
npm ci --ignore-scripts
npm run design:check
npm run design:build
npm run design:serve
```

Open `http://127.0.0.1:4178`. `DESIGN_PORT=4179 npm run design:serve` selects another unprivileged port. Stop the owned server with Ctrl-C. There is no watcher, Phoenix, database, session or provider dependency. The server binds literal loopback and serves only generated `dist/`, with no directory listing or writes. Do not serve the checkout root, which may contain private operator files. Build output is ignored by Git; rebuild after source changes. The generated directory can be copied elsewhere and served as its own static root. A `file:` URL does not support the lazy module boundary.

`design:check` runs strict TypeScript over the standalone entry and imported existing game modules. `design:build` uses root-locked esbuild0.25.4 (matching the existing Phoenix esbuild pin) and Tailwind4.3.3/daisyUI5.5.20, then copies the inherited functional font/license plus the canonical inventory entries with `proposalScope: spec132-t02`, `spec132-t03`, `spec132-t04` or `spec132-t06` and `runtime: true`. Original TTF/PNG/editable masters are retained in the canonical package and are not shipped as unnecessary browser resources. TypeScript7.0.2 is a build-time checker; the standalone browser bundle includes the existing Pixi8.14.1. No runtime CDN is used. The lazy [renderer adapter](renderer.ts) installs Pixi's bundled eval-free polyfills before renderer initialization, keeping the preview server's CSP free of `unsafe-eval`.

## Combined review packet

Open `/#comparar` for T06’s three paired Web/platform, Rebulú and ¡Qué Bolas! proposals. It includes local play links, expandable current screenshots, native SVG sizes, four gesture-only WAV demonstrations and the single owner response template. No choice is preselected or accepted. Subjective listening remains required and unperformed/unwaived. Clips pause each other and stop/reset on navigation or page disposal; game mixes retain their separate lifetime. Review controls remain outside ordinary player decisions.

Review links use existing allowlisted candidate/route/fixture inputs. Local history retains only those presentation inputs, never identifiers, passwords, round state, score or money. Traversal uses event snapshots, ordered hash destinations and native section/skip anchors. Current play links apply each complete proposal. Mixed choices require later explicit harmonization.

Thirty current player screenshots are lossless WebP derivatives of retained private PNGs. The canonical inventory registers them and their public [capture proof](../exports/spec132/review/capture-proof.json). Source hashes and the pre-registration build fingerprint describe the actual capture revision; the proof excludes its own hash. The build copies the same proof to `review-proof.json` for the overview’s portable link. The proof separately records later exact-anchor history/focus and overview-only inverse-size/caption/grid corrections, with original capture hashes preserved and byte-identical player-render/media component bindings. The final packet has its own build fingerprint; capture hashes are not relabeled as final. Frames establish no listening, continuous motion or native performance claim.

## Journey and contracts

Catalog → **Practicar Rebulú** → **Empezar práctica** uses the real existing `assets/js/rebulu/{practice,session,engine,scene}.ts`. Pointer/touch/keyboard, match/cascade/special rules, three minutes, phase changes, restart and exit retain their existing meanings. No score or sensitive value is written to storage, URL, network, room, Entrada, wallet, competitive result or ranking. The inherited application entry retains its random practice seed and real platform gates; this independent preview supplies no authentication.

- [app.ts](app.ts) owns local navigation, the selected candidate, frame-local artwork subscriptions and one disposable mounted practice root. Hash changes process each event’s destination snapshot in order, even if location has already advanced again; actual view changes dispose first; in-page anchors retain focus. Page restoration remounts once. There are no shipped inspection globals.
- [fixtures.ts](fixtures.ts) exposes local fixture records (`id`, Spanish `label`, optional local `seed`, `failFirstStart`). The **Revisar estados** panel is outside player actions; fixture/art selectors are disabled while playing, while candidate switching explicitly resets practice. The default is random local practice; repeatable seed7 yields a24-point cascade×3 by swapping row1/column2 with row2/column2. The failure scenario rejects its first scene load and retries locally. These values are unrelated to competitive private RNG or saved contracts.
- [contracts.ts](contracts.ts) defines stable candidate/game IDs, allowlisted routes/art fixtures, a presentation context and a disposable lifetime. `#juego/culebreo` is a static unavailable detail, never a game mount. Public game identifiers retain `rebulu` / `que-bolas` / `culebreo`; native vignette filenames are resource names rather than a replacement game registry. Candidate/resource values come from the authored allowlist in [candidates.ts](candidates.ts), not URL text or remote data.
- [artwork.ts](artwork.ts) owns each image load/error listener and removes it on disposal. Loading/failure preserve intrinsic frames, native title/status/actions and useful fallback text. The reviewer controls offer real loading, fixed loading and fixed failure; no fixed fixture pretends that a service request is running.
- [renderer.ts](renderer.ts) is the lazy renderer boundary. [bolas-renderer.ts](bolas-renderer.ts) adds the existing ¡Qué Bolas! mount through the same route/fixture/lifetime ownership. Reuse the current engine rather than cloning it. Do not introduce a service reducer here.
- The existing `mountRebulu(root, loadScene?, {seed?, createRound?, observe?, gesture?, reset?})` accepts an optional local practice seed source and retains that loader/option on retry. It writes `root.rebuluCleanup` before awaiting imports/initialization. Navigation calls it immediately; late scene initialization is destroyed by the existing mount/session safeguards. Application defaults remain unchanged.
- `index.html` maps the Spanish DOM IDs expected by the existing mount. T03 replaces the temporary T02 root-palette adapter with explicit candidate game-root `data-presentation` roles, native representative counters/frame/title and actual observed-event sound. Web and game candidate inputs remain distinct concepts; later per-family T06 choices can be harmonised without changing game mechanics. The reviewer selector remains usable during practice and explicitly resets the local round, disposing the old application/audio before remount. [T03 direction](../../../docs/work/spec132/t03-direction.md) owns the six custom identities and four labelled functional remainders.
- Reviewer-only `specials` and `ending` fixtures use the actual engine's existing Latin-board/power and `advance` seams. A fresh round factory is reused on restart; these authored allowlisted samples never load an arbitrary URL/state or change normal application defaults. Specials resolve real effects/scoring through the engine; the one-second ending sample starts from the actual179000ms advanced round. No inspection global is shipped.
- `rebulu-model.ts` supplies shared native/export geometry; `rebulu-art.ts` binds explicit game roles and synchronised confirmed clear/fall stages to the existing private renderer. `audio.ts` supplies original bounded six-source Web Audio effects; `sound-controls.ts` can bind the same controls to canonical `rebulu` or `que-bolas` context. Audio starts/resumes from a gesture, stops on restart/hidden/navigation/disposal, and retains mute/volume only in preview memory. Clear and cascade variants play once per actual clear stage; a chained special batch has one quiet accent. Confirmed fall/phase remain visual with no repeated ticking sound. No music is included.
- The canonical build allowlist now includes `proposalScope` spec132-t02, spec132-t03 and spec132-t04 with `runtime:true`; unnecessary PNG/font/editable masters stay in the source package. Key art keeps full3:2; title/HUD/action/error labels remain native and useful when illustration or audio is unavailable.

Local controls and service examples are presentation contracts, not later Phoenix/LiveView binding, server admission or settlement. T05 now supplies the representative synthetic account/financial/admin slice below. Complete account/result/chapita families and rooms remain later work.

## Focused verification

With the owned loopback server running, use the existing opt-in Playwright harness:

```sh
STANDALONE_REVIEW=1 BASE_URL=http://127.0.0.1:4178 npm run test:e2e -- test/e2e/identity_standalone_discovery.spec.ts test/e2e/identity_standalone_practice.spec.ts
node --experimental-test-coverage --test-coverage-include="design/identity/standalone/contracts.ts" --test-coverage-include="design/identity/standalone/candidates.ts" --test design/identity/standalone/contracts.test.ts
node --experimental-test-coverage --test-coverage-include='assets/js/rebulu/practice.ts' --test assets/js/rebulu/*.test.ts
```

Serialize substantial spec132 checks across local worktrees with the private `spec-132/verification.lock` described in [agent setup](../../../docs/agents/setup.md). Use `flock` on that selected lock around the actual command; the lock is outside Git and local to the machine.

Optional `STANDALONE_COVERAGE_DIR=/private/path` on the browser command writes raw actual-browser V8 captures with0600 permissions. Convert from the checkout root with:

```sh
COVERAGE_TOOL_ROOT=/private/pinned/coverage-tools node test/e2e/support/standalone-source-coverage.mjs /private/path
```

That external tool tree must contain v8-to-istanbul9.3.0 and istanbul-lib-coverage3.2.2. The converter verifies served bundle and source-map originals against the current build/checkout, reports each capture independently and preserves absent denominators as null. It does not union different generated function/branch maps or establish native performance. Do not add these evidence-only converters to the application package.

The [T02 receipt](../../../docs/work/spec132/issue-134.md) and [T01 receipt](../../../docs/work/spec132/issue-133.md) records actual RED/GREEN, environment, coverage and gaps. Short headless Chromium checks and controlled local clock advancement establish functional/lifecycle behavior, not physical-device ergonomics, full native-duration play, sustained capacity or deployment readiness. No hosted preview or deployment is authorized.

## Native sources, exports and successor handoff

The native wordmark masters retain live glyph runs (requiring the pinned local fonts), separate outlined glyphs and the original accented source glyph before the director’s editable acute replacement. Compact marks are real expanded/compound paths, independent of hosts. Runtime SVG exports contain no embedded raster, scripts or external fonts. T02’s four puzzle vignettes are editable action sketches, not full generated key art, sprite sheets or playable boards. T03/T04 own the complete game comparisons and preserve the ten/seven piece identities, mechanics and non-colour stamps recorded in the director handoff. ¡Qué Bolas! now opens `#practica/que-bolas`; its score, clock, powers, danger and source geometry remain local engine/session-owned.

Original host PNGs retain their full square registration and genuine alpha. Browser exports are640/256px square; the host uses104–128CSSpx on phones,220px desktop and8px optical breathing room. Culebreo uses the whole intrinsic3:2 composition, exported1200×800 and768×512, with native titles/status/actions outside the image. No old Culebreo animation or retired proposal is imported into this entry.

The reproducible scoped export command uses isolated tools, leaving the application dependency tree unchanged:

```sh
uv run --no-project --with fonttools==4.68.0 --with brotli==1.2.1 --with pillow==13.0.0 python design/identity/tools/export-spec132-candidates.py
```

It never downloads or generates an image, modifies original TTF/PNG masters, or overwrites manually edited SVG masters by default. `--fonts-only` exports just webfonts; `--refresh-marks` deliberately reconstructs the native sources from the director’s recipe, so inspect before selecting it. After intentional edits/exports, refresh only the affected canonical inventory hashes and run direct lineage/resource checks. Live-text and outlined sources are different editable media. Source Sans3’s modified WOFF2 subset is internally renamed **Patio UI** for its reserved font name; its original pinned TTF/OFL/METADATA/SOURCE remain unchanged. Fraunces and Archivo source files/notices are also retained.

T03/T04/T05 share `PresentationContext` (`candidate`, `game`, reduced-motion preference, optional observed-effects sink) and `PresentationLifetime.dispose()`. The effects-only sink consumes `select`, `swap-accepted`, `swap-rejected`, `shot`, `round-start`, `round-end`, `match(count)`, `cascade(depth)`, `special(kind)`, `fall(count)`, `phase(phase)`, `placement` and `drop(count)` from actual local outcomes. Phase/fall are visual-only in T03; fall count is confirmed moves plus spawned cells, never an inferred match or score. T03 plays one match-or-cascade variant per clear stage and one special accent for the observed batch. It starts from a user gesture, respects mute/volume, bounds overlapping voices, and stops owned effects on restart/disposal/navigation/hidden state; no background music or paid audio service is selected. T02 supplies no sound implementation or synthetic scoring/event source. Visual cues remain sufficient when sound is disabled. Game adapters own their asynchronous generation/cancellation and idempotent cleanup; fixtures select local presentation moments, never service/admission/financial authority.


T03 native/title/key-art exports use `node design/identity/tools/export-spec132-rebulu.mjs` and the isolated FontTools/Pillow recipe in [provenance](../PROVENANCE.md#specification132-t03-representative-rebulu-comparisons). `node design/identity/tools/render-spec132-sfx.mjs` produces the two actual7-second48kHz mono PCM16 WAV samples from the exact runtime graph in an owned offline browser, with no provider. The review panel links the selected sample; its ordered cues are documented in provenance. Signal generation and finite peaks are verified; subjective listening is pending the existing combinedT06 review because this agent runtime cannot receive audio input. This is a stated acceptance gap, never an invented audition.

## T05 utility and administrator comparison

The [upfront director handoff](../../../docs/work/spec132/t05-direction.md) composes the same native content in Patio’s quiet paper planes and Umbral’s ruled workspace. Catalog **Mi cuenta** opens `#cuenta`; `#recuperar` is the separate recovery form; **Ver cuenta de muestra** opens the independent `#chapitas-muestra`. Reviewer-only **Administración de muestra** opens `#administracion`, a labelled read-only list of three `.invalid` accounts, two verified addresses and distinct absent-wallet values. These are proposals pending the same single T06 checkpoint; complete families remain T10/T12/T13.

[utility.ts](utility.ts) owns editable Spanish forms, associated validation/focus, generic credential failure, generic recovery response and exact financial/admin projection. [utility.css](utility.css) reuses canonical roles/fonts/marks without new art. [utility-fixtures.ts](utility-fixtures.ts) keeps replaceable coherent BigInt-hundredths examples, the160UTF-8-byte login/lookup boundary and one disposable local response scope. The password is required for login without imposing new-password policy. Only the fictitious identifier is retained in memory across forms; passwords are cleared on completion/disposal and never passed to the response seam. No form has a successful remote action, credential logging, storage, real session, mail or privilege effect.

Reviewer controls remain outside player choices: local response/fixed pending, confirmed/unknown/zero/long financial reads, and explicitly invalid-as-account-policy stress text. Fixed pending has no request/timer; route/candidate replacement cancels ownership. Unknown reads show no receipt or fabricated zero; retry restores the same last selected known example. Available/reserved and committed entry/prize/net stay separate. The383,33/100,00 example pairs100,00/83,33/−16,67; the89.999.999.899,99/100,00 example pairs100,00/99,99/−0,01. Neither read performs settlement. The timestamp remains explicitly static/synthetic.

Focused checks, using the same compiled preview and opt-in harness:

```sh
STANDALONE_REVIEW=1 BASE_URL=http://127.0.0.1:4178 npm run test:e2e -- test/e2e/identity_standalone_utility.spec.ts
node --experimental-test-coverage --test-coverage-include='design/identity/standalone/utility-fixtures.ts' --test design/identity/standalone/utility-fixtures.test.ts
```

The [T05 receipt](../../../docs/work/spec132/issue-137.md) records actual RED/GREEN, per-capture mapped coverage, resource integrity, privacy/contrast checks and review limits. No image/font/export bytes or original application/game modules change in this slice.


The combined T03/T05 entry disposes the mounted utility response scope and game/audio/artwork lifetime before replacing the main view. Utility identifier memory and sound preferences stay in separate preview-memory objects; game score/time never transfer to a utility example. The connected practice → utility → return browser case guards both ordinary Exit and direct reviewer navigation from an active native animation, safe fictitious field rendering/password disposal, exact unknown/known financial examples and a fresh returned round. See [merged T03 evidence](../../../docs/work/spec132/issue-135.md#t05-integration-reconciliation--current-merged-source) for current source-bound checks; earlier independent visual evidence remains attributed to its exact source/art scope.

T04 uses `bolas-model.ts` as shared native/SVG geometry, `bolas-events.ts` for actual contact/clear/drop and powers-only activation, and `bolas-fixtures.ts` for allowlisted independent-bank match/drop/freeze/nonactivation/loss/ending/startup examples. Compact portrait play retains the whole428×955field; landscape keeps a separate rail with an accepted-angle needle and degree label, current+two revealed queue and44px controls while the tall field scrolls. The indicator reads `session.currentAngle()` after existing guarded input/reset; it predicts no hit. Menu instructions, optional full-frame illustration, volume, local restart and exit preserve the original clock.

Bolas synthesis reuses the shared six-source graph/control lifetime through an explicit `que-bolas` selector. `tools/render-spec132-bolas-sfx.mjs` exports two original finite8-second48kHz mono PCM16audition WAVs, with no recording/provider/music. Actual subjective listening remains required,pending and unwaived. See [T04 provenance](../PROVENANCE.md#specification132-t04-representative-que-bolas-comparisons) and [receipt](../../../docs/work/spec132/issue-136.md). Focused browser verification uses `test/e2e/identity_standalone_bolas.spec.ts`; emulation/controlled clocks prove no physical-device or native-performance acceptance.
