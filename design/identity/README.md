# Juegamuchachón identity review package

First representative delivery for [ticket #65](https://github.com/loldlm1/juegamuchachon/issues/65), within [specification #64](../../docs/specs/visual-identity-package.md). **Owner accepted this initial identity/catalog baseline on 2026-11-05.** The [execution record](../../docs/work/spec-64.md) ties that feedback to art/code candidate `a673820` and its independent review. Later design ideas are deferred; the full specification remains in progress.

From the repository root:

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory design/identity
```

Open <http://127.0.0.1:4173/> for the catalog and <http://127.0.0.1:4173/asset-proof.html> for the master/mark proof sheet. The catalog's “Revisar estados” controls are synthetic review controls. They do not authenticate, send mail, join a room or alter a balance. Future games remain visibly conceptual and unavailable. Local GET requests are sufficient; the bundle has no Phoenix, PostgreSQL, CDN or external-font runtime requirement.

In another terminal, using the existing pinned project dependencies and Chromium:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4173 npm run test:e2e -- test/e2e/identity_catalog.spec.ts --project=chromium
```

Set both `IDENTITY_REVIEW=1` and `BASE_URL`: the flag opts into this separate review target, and its missing `BASE_URL` is an error. Without the flag, these eleven specimen tests skip so normal application runs do not try to exercise the foreign target. The default project browser harness starts the application and database when `BASE_URL` is absent. No package installation or dependency change is part of this delivery. On another machine, install the repository's locked npm dependencies and its Chromium browser using the existing project setup before running browser checks.

- [Canonical guide](GUIDELINES.md): reference observations and use rules.
- [Token CSS](tokens.css): the single maintained role/value source consumed by the specimen.
- [Asset inventory](assets.json), [provenance and prompts](PROVENANCE.md), [font provenance](fonts/SOURCE.json) and bundled [font license](fonts/OFL.txt).
- [Copy inventory](COPY.md) and [family/state inventory](STATES.md): catalog complete here; subsequent tickets extend these records.
- [Art/brand proof sheet](asset-proof.html): large/small rasters, alpha on light/dark, standalone vector marks.
- [Ticket evidence](../../docs/work/spec64/issue-65.md): actual RED/GREEN, rendering, measured coverage and remaining full-package evidence gaps.

`masters/` retains detailed PNG illustration originals and editable vector sources. `exports/` contains the display assets. A WebP resized from the same master is an export, not a new mascot pose or variant. This master revision is accepted; any needed derivatives must preserve its approved design and stay within the bounded journey inventory. The illustrated mascot is raster art; the wordmark and compact mark are genuine vector shapes/paths. The live text SVG remains separately editable with the bundled Montserrat installed; the exported wordmark is self-contained outlines and requires no font load inside an image.

To rebuild the existing display exports, run `python3 design/identity/tools/export-assets.py`. It uses the retained source files, Python FontTools/Brotli and ImageMagick `convert`; it neither downloads nor generates artwork. Vector masters are copied to their standalone exports, preserving manual source edits. The optional `--refresh-vectors` flag deliberately reconstructs all three vector masters from the editable geometry/lettering recipe in that script; it replaces manual edits and should only be used for a deliberate source revision. Update `assets.json` after changing sources/exports. Those host tools are prerequisites, not repository dependencies. Built-in hosted generation access is separate from cloning this repository, and no API credentials are included or required to review the package.

The catalog uses the selected Culebreo display concept. The running application's Serpientes identifiers, releases, account rules, game mechanics and financial boundaries are unchanged. Subsequent ticket sections below extend this package within that boundary. Actual Opera/physical-tablet evidence is separate from local Chromium rendering.

## #67 — rooms and lobby review

The confirmed-account catalog's **“Ver salas para jugar”** now opens [rooms.html](rooms.html). Signed-out/unverified example accounts retain their access explanation. Directly opening the page selects the clearly identified synthetic confirmed-account fixture; it does not establish a real session or bypass application authorization.

Inspect available/full/unavailable offers, review terms before reserving and exercise the local reserve/ready/release controls. The separate **“Revisar estados”** panel supplies independent waiting/countdown/started/pre-start-cancelled moments, loading/empty/error/partial/recovered lists, a known unsuccessful reservation and long content. Fixed moments do not run a game clock or call a server. Rejoin currently explains that competition presentation is pending #68. The running application and all its routes/financial behavior remain untouched.

Use the same loopback server, with the focused command:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4173 npm run test:e2e -- test/e2e/identity_rooms.spec.ts --project=chromium
```

Set `IDENTITY_ROOMS_EVIDENCE_DIR` to choose a room-specific screenshot/contrast/coverage output directory. Opted-in runs require BASE_URL; normal application-mode runs skip this standalone target. [Room evidence](../../docs/work/spec64/issue-67.md) records actual checks, the arithmetic source verification and browser limitations. [COPY.md](COPY.md), [STATES.md](STATES.md), [GUIDELINES.md](GUIDELINES.md) and [assets.json](assets.json) have labeled #67 extensions; they do not imply completion of the later competition or account families.

The [independent review](../../docs/work/spec64/merge-67.md) records the pre-reservation gameplay-rules correction and current expanded-rule layout evidence. The original worker captures remain retained as that delivery's evidence.

## #66 — Culebreo practice review

Open [practice.html](practice.html) and choose a synthetic account under “Revisar práctica”, or follow “A practicar” → “Explorar práctica” from a signed-in/unverified catalog fixture. Direct `practice.html?account=unverified` is a portable review convenience, never real authentication. Initial instructions, active scene/control feedback, menu arrangements, completed/reset and error/retry are connected. The crowded 12-participant illustration is explicitly separate from ordinary solo practice with one bot.

The same page includes actual-size/alpha art proofs, editable body/food/signal vectors and a labeled future-reference sheet. Focused/relaxed heads are raster derivatives of the accepted cover; the owner approved this initial game-art/practice sample on 2026-11-05 against corrected `7bd5c19` (see the execution record). [practice-art.js](practice-art.js) exposes bounded `artSources`, `sceneSpecimens` and `renderScene` for the later competition/lab slices. It has no engine or application imports. [Ticket evidence](../../docs/work/spec64/issue-66.md) records checks/screenshots/coverage and current limitations.

The [independent integration review](../../docs/work/spec64/merge-66.md) records the combined room/practice checks and the correction that keeps opening dialog headings visible in short landscape windows.

Run against an already running loopback static server, adjusting the port as needed:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4188 npm run test:e2e -- test/e2e/identity_practice.spec.ts --project=chromium --timeout=25000
```

New head exports can be reproduced with existing ImageMagick: for each `focused`/`relaxed` master `masters/culebreo-head-<expression>-v1.png`, resize to 192×128, strip export metadata and encode WebP quality88 for `exports/culebreo-head-<expression>.webp`; resize to 96×64 for the `-small.webp` export. Preserve the masters and alpha; these are resize exports, not new variants. `masters/culebreo-elements.svg` copies byte-for-byte to its SVG export. The #65 exporter still rebuilds its original assets only; the exact #66 commands and prompts are in [PROVENANCE.md](PROVENANCE.md). No package installation or generation API key is needed to view/re-export the files; fresh raster generation requires separate hosted-tool availability.


## #73 — rendering lab

Open [render-lab.html](render-lab.html), also linked from the practice art proof's reviewer area. It is a bounded deterministic art comparison with Spanish setup, scene previews, start/stop, retained partial attempts and JSON export. Run the same loopback server; it requires no app, database or real browser profile. The [protocol](../../docs/work/spec64/render-lab/protocol.md) defines exact counts, seed, quality, warmup/repeats, backing cap, metrics, ordering and pending physical targets. [Ticket evidence](../../docs/work/spec64/issue-73.md) records actual RED/GREEN and results.

Use `node --test --experimental-test-coverage --test-coverage-include='**/render-model.mjs' test/benchmark/identity_render_lab.test.mjs` for deterministic model/statistics checks. Browser checks opt in with `IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4193 npm run test:e2e -- test/e2e/identity_render_lab.spec.ts --project=chromium --timeout=60000`; `IDENTITY_RENDER_EVIDENCE_DIR` selects evidence output. Default mode skips this foreign target; opt-in without BASE_URL fails before launching the app.

For a finite actual measurement, run `BASE_URL=http://127.0.0.1:4193 node design/identity/tools/measure-render-lab.mjs chromium`, then separately `opera` on a host with `/usr/bin/opera`. `RENDER_RESULT_DIR` selects a result folder and `RENDER_CONDITIONS` records observed host contention. Save results before running again: each browser result filename is replaced deliberately. The helper defaults to temporary isolated headless profiles; `RENDER_HEADED=1` uses an existing display and writes a separate `opera-headed.json` (for example, `RENDER_HEADED=1 BASE_URL=http://127.0.0.1:4193 node design/identity/tools/measure-render-lab.mjs opera`). It records versions/hardware/graphics/focus and does not install or stop user software. Serialize browser suites and measurements on modest hardware. Raw results distinguish pinned Chromium, failed headless Opera and completed isolated headed Opera with AMD Mesa graphics. Headed/headless graphics are separate conditions; physical-tablet/phone and normal owner-profile/full-game performance are not established.
