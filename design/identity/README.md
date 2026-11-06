# Juegamuchachón identity review package

Assembled local package for [specification #64](../../docs/specs/visual-identity-package.md). Start at [the reviewer index](review.html), also linked below the catalog, for all six journeys, the account/chapita/ranking masters, artwork proofs and rendering lab. Each page identifies synthetic data and exposes its bounded review states. The owner accepted the assembled local artwork, Spanish copy and mockups as the initial frontend design **0.1.0** on 2026-11-05. This design version is not an application/game release or tag.

**Owner approved the initial #65 identity/catalog (`a673820`) and the corrected #66 Culebreo game-art/Práctica sample (`7bd5c19`) on 2026-11-05.** [The execution record](../../docs/work/spec-64.md) retains exact approval evidence. The subsequent assembled design 0.1.0 acceptance includes #72 covers/title treatments and the later local compositions; [the acceptance synchronization evidence](../../docs/work/spec64/design-0.1.0-acceptance.md) records this bounded update. Art-performance judgment and the original physical/full-target acceptance remain pending. Physical SM-T725 Chrome is unavailable now; phone model/browser and evidence remain unspecified. These limits are not waived by design approval or emulation.

| Review surface | Entry / connected next step |
| --- | --- |
| Welcome/catalog | [Catalog](index.html); Culebreo information; actual account/practice/room gates |
| Room selection | [Rooms](rooms.html); “Ver condiciones” |
| Conditions/lobby | Same room page; inspect saved terms/rules, reserve the synthetic offer, review readiness/release/start |
| Práctica | [Unverified signed-in example](practice.html?account=unverified); instructions, active/menu, completed/reset/error |
| Competition | [Connecting scene](competition.html); active/reconnect/end; later pending receipt |
| Results | [Pending receipt](results.html?state=pending); distinct settled/tie/zero/review/refund fixtures |
| Shared account | [Account](account.html); registration, single terms, login, verification, recovery, settings/name |
| Shared chapitas/activity | [Chapitas](chapitas.html); exact amounts, access gates, requests and history |
| Shared ranking/data | [Ranking](ranking.html); Culebreo week/day/history, complete participation and own result |

From the repository root:

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory design/identity
```

Open <http://127.0.0.1:4173/review.html> for the reviewer index, <http://127.0.0.1:4173/> for the catalog and <http://127.0.0.1:4173/asset-proof.html> for the master/mark proof sheet. The catalog's “Revisar estados” controls are synthetic review controls. They do not authenticate, send mail, join a room or alter a balance. Future games remain visibly conceptual and unavailable. Local GET requests are sufficient; the bundle has no Phoenix, PostgreSQL, CDN or external-font runtime requirement.

In another terminal, using the existing pinned project dependencies and Chromium:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4173 npm run test:e2e -- test/e2e/identity_catalog.spec.ts --project=chromium
```

Set both `IDENTITY_REVIEW=1` and `BASE_URL`: the flag opts into this separate review target, and its missing `BASE_URL` is an error. Without the flag, these eleven specimen tests skip so normal application runs do not try to exercise the foreign target. The default project browser harness starts the application and database when `BASE_URL` is absent. No package installation or dependency change is part of this delivery. On another machine, install the repository's locked npm dependencies and its Chromium browser using the existing project setup before running browser checks.

- [Canonical guide](GUIDELINES.md): reference observations and use rules.
- [Token CSS](tokens.css): the single maintained role/value source consumed by the specimen.
- [Asset inventory](assets.json), [provenance and prompts](PROVENANCE.md), [font provenance](fonts/SOURCE.json) and bundled [font license](fonts/OFL.txt).
- [Copy inventory](COPY.md) and [family/state inventory](STATES.md): current delivered families, source meanings and bounded synthetic states.
- [Art/brand proof sheet](asset-proof.html): large/small rasters, alpha on light/dark, standalone vector marks.
- [Assembled handoff/review packet](../../docs/work/spec64/issue-74.md): revision, retained family evidence, RED/GREEN, portability/routing checks, approval status and target gaps. Earlier ticket evidence remains linked below.

`masters/` retains detailed PNG illustration originals and editable vector sources. `exports/` contains the display assets. A WebP resized from the same master is an export, not a new mascot pose or variant. This master revision is accepted; any needed derivatives must preserve its approved design and stay within the bounded journey inventory. The illustrated mascot is raster art; the wordmark and compact mark are genuine vector shapes/paths. The live text SVG remains separately editable with the bundled Montserrat installed; the exported wordmark is self-contained outlines and requires no font load inside an image.

To rebuild the existing display exports, run `python3 design/identity/tools/export-assets.py`. It uses the retained source files, Python FontTools/Brotli and ImageMagick `convert`; it neither downloads nor generates artwork. Vector masters are copied to their standalone exports, preserving manual source edits. The optional `--refresh-vectors` flag deliberately reconstructs all three vector masters from the editable geometry/lettering recipe in that script; it replaces manual edits and should only be used for a deliberate source revision. Update `assets.json` after changing sources/exports. Those host tools are prerequisites, not repository dependencies. Built-in hosted generation access is separate from cloning this repository, and no API credentials are included or required to review the package.

The [repository identity skill](../../.agents/skills/juegamuchachon-identity/SKILL.md), linked from root `AGENTS.md`, routes relevant future web/game design to these maintained sources. Native Codex repository discovery uses `.agents/skills` with automatic selection enabled by default; no global installation or explicit-only policy is needed. If an existing session does not show an updated skill, restart it. Skill schema validation and dry routing are distinct from observing native automatic selection.

The catalog uses the selected Culebreo display concept. The running application's Serpientes identifiers, releases, account rules, game mechanics and financial boundaries are unchanged. Subsequent ticket sections below extend this package within that boundary. Actual Opera/physical-tablet evidence is separate from local Chromium rendering.

## #87 — selected A rooms and named lobby

[Rooms](rooms.html) is the current selected A family. The confirmed-account catalog leads to condition review before a distinct synthetic reservation. Available/full/unavailable/no-room offers, saved rules/prizes,500/0→400/100→400/0 or500/0, readiness, fixed deadline, started rejoin and before-start release retain the existing platform meaning. Public-name rows, Tú, connection/readiness labels and open/person/closed native seat geometry make occupancy legible without color. The restrained existing mascot and cover are unchanged exports.

The lobby keeps “Ver condiciones guardadas” beside the separate saved gameplay disclosure. It reuses the offered start/connection text, including the 180-second deadline and 30-second/last-connection terms; opening it preserves the held entry and readiness. [Independent review](../../docs/work/spec83/merge-87.md) records the focused correction and its actual RED/GREEN evidence.

“Revisar estados” provides independent fixed moments and list/reservation outcomes. “Lectura del lobby” supplies complete/loading/partial/stale/error views; uncertain reads label last confirmed names/counts/amounts and offer local recovery without another reservation. The last-connection-loss fixture before start releases the place; it does not promise a waiting reconnect entitlement. A started frozen roster allows return without another entry and without paused time/refund promises. No backend, request, clock, storage, admission or financial operation runs.

Use the existing static server and pinned dependencies:

```sh
node --test --experimental-test-coverage --test-coverage-include='**/rooms-model.mjs' --test-coverage-lines=80 --test-coverage-branches=80 test/benchmark/identity_rooms.test.mjs
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4173 npm run test:e2e -- test/e2e/identity_rooms.spec.ts --project=chromium
```

`IDENTITY_ROOMS_EVIDENCE_DIR` selects raw screenshots/contrast/V8 ranges; normal application mode skips the standalone suite, opted-in mode requires BASE_URL. Serialize browser work on shared hosts. Native line/branch coverage measures only the fixed presentation seam; browser controller V8 ranges are a separate metric. [#87 handoff/evidence](../../docs/work/spec83/issue-87.md) records inspected APIs, required waiting-read delta, proposed privacy/snapshot contract and later real validation. [#67 evidence](../../docs/work/spec64/issue-67.md) retains its exact historical acceptance; this revision has delegated agent review, with physical/device/performance acceptance still pending.

## #66 — Culebreo practice review

Open [practice.html](practice.html) and choose a synthetic account under “Revisar práctica”, or follow “A practicar” → “Explorar práctica” from a signed-in/unverified catalog fixture. Direct `practice.html?account=unverified` is a portable review convenience, never real authentication. Initial instructions, active scene/control feedback, menu arrangements, completed/reset and error/retry are connected. The crowded 12-participant illustration is explicitly separate from ordinary solo practice with one bot.

The same page includes actual-size/alpha art proofs, editable body/food/signal vectors and a labeled future-reference sheet. Focused/relaxed heads are raster derivatives of the accepted cover; the owner approved this initial game-art/practice sample on 2026-11-05 against corrected `7bd5c19` (see the execution record). [practice-art.js](practice-art.js) exposes bounded `artSources`, `sceneSpecimens` and `renderScene` consumed by the delivered competition/lab slices. It has no engine or application imports. [Ticket evidence](../../docs/work/spec64/issue-66.md) records checks/screenshots/coverage and current limitations.

The [independent integration review](../../docs/work/spec64/merge-66.md) records the combined room/practice checks and the correction that keeps opening dialog headings visible in short landscape windows.

Run against an already running loopback static server, adjusting the port as needed:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4188 npm run test:e2e -- test/e2e/identity_practice.spec.ts --project=chromium --timeout=25000
```

New head exports can be reproduced with existing ImageMagick: for each `focused`/`relaxed` master `masters/culebreo-head-<expression>-v1.png`, resize to 192×128, strip export metadata and encode WebP quality88 for `exports/culebreo-head-<expression>.webp`; resize to 96×64 for the `-small.webp` export. Preserve the masters and alpha; these are resize exports, not new variants. `masters/culebreo-elements.svg` copies byte-for-byte to its SVG export. The #65 exporter still rebuilds its original assets only; the exact #66 commands and prompts are in [PROVENANCE.md](PROVENANCE.md). No package installation or generation API key is needed to view/re-export the files; fresh raster generation requires separate hosted-tool availability.

## #93 — current static future-game proposals

Open `#corredera` or `#pinta-la-zona` in the [main catalog](index.html), or use each card's “Ver propuesta”. Revised original text-free opaque covers/backgrounds and separate exact native title layers retain distinct warm coral/amber/cobalt and teal/color-plane identities. Both remain “En proyecto” / “Aún no disponible”; “Ver Culebreo” opens existing information. Art defines no playable game, character ownership, map, ability, tools, payout, date or release. Current per-asset review is **agent-reviewed-under-owner-delegation**; the original #72/design0.1 approval remains historical and does not preapprove new imagery.

[Future proof](future-catalog-proof.html) shows large/small art and title compositions. [#93 evidence](../../docs/work/spec83/issue-93.md) records native prompts, exact input/output/export hashes, delegated review and actual checks. [The handoff](future-concepts-integration.md) records current Catalog/home support, proposed presentation mapping and unknown future mechanics. Source roles, Spanish meanings and state limits are in the guide/copy/states/assets/provenance. Illustration failures preserve readable status and navigation; detail title failures reveal the native heading text.

Rebuild the two current cover sizes and copy outlined titles with `python3 design/identity/tools/export-future-catalog.py`. This uses existing ImageMagick/FontTools and the retained OFL font, not a generation API. `--refresh-titles` deliberately regenerates the current Montserrat850 text/path compositions. Default exports preserve manual vector edits. Exact spelling is editable in the text sources; outlined sources contain real per-glyph paths and separate accent paths. The superseded owned cover masters were retired after historical-link repair; there is no alternate permanent version directory.

Run through a finite owned static server under the shared browser lock:

```sh
/usr/bin/flock -x /tmp/jm-spec83-browser.lock python3 design/identity/tools/run-render-review.py env IDENTITY_REVIEW=1 IDENTITY_FUTURE_EVIDENCE_DIR=docs/work/spec83/evidence/93 npm run test:e2e -- test/e2e/identity_future_catalog.spec.ts --project=chromium --output=tmp/spec83-93-results
```

These ten opted-in cases cover actual touch/keyboard/history journeys, failed artwork, local resources and five established viewports with normal/long Spanish text,44px targets, contrast and separate native V8 range coverage. They skip without `IDENTITY_REVIEW=1`; opted-in missing `BASE_URL` fails explicitly. No Phoenix server or database is exercised. Physical SM-T725/phone and actual art-performance acceptance remain pending. #94 timings remain attributed to their measured earlier revision/resources; updated static cover/catalog bytes do not rewrite those raw records or prove current page-wide timing.

## #88 — selected A competitive presentation

Open [competition.html](competition.html) or the started room's **Volver a mi partida**. **Ver escena activa** selects the fixed2-person scene; the menu changes current opposite-side control placements without saving. **Revisar competencia** exposes connecting, active, reconnecting, partial, error, recovered and ended examples, long names, synthetic effect/availability and a visibly separate crowded art plate. A local button hold uses pointer or focused Space/Enter; release/cancel/blur/menu/state clears its request. It sends no game input and moves no snake. The effect selector is an independent fixed snapshot cue. Empty/disabled/protected never produce a boost trail from holding alone.

Last-view labels persist under uncertainty. Menus/disconnects never pause competitive time or promise automatic refund/replacement. Recovery means same match/roster/entry; the explicit local recovered action does not establish real transport recovery. Ended00:00/312 links to `results.html?state=pending`, an explicitly later independent saved-result/pending fixture. Clock end/consultation does not save or settle it.

The [integration contract](competition-integration.md) maps actual existing support versus required bindings/conditional additions/unknowns and future scenarios. [Evidence](../../docs/work/spec83/issue-88.md) identifies current source/proof hashes and delegated agent review. The original #68 [README](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/README.md#68--competitive-presentation) and [checks](../../docs/work/spec64/issue-68.md) remain historical. No new artwork, dependency, application import or export recipe was needed; reused v2 sources/provenance stay in the [kit](culebreo-kit.md).

With the static server started as described above, run the existing seam:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4174 npm run test:e2e -- test/e2e/identity_competition.spec.ts test/e2e/identity_rooms.spec.ts test/e2e/identity_practice.spec.ts --project=chromium --timeout=60000
```

The same responsive widths1280×800,390×844,844×390,320/375px and touch emulation remain local checks. They do not establish physical SM-T725 Chrome, unspecified-phone touch/actual-size, real game recovery/collision/input, or revised-art performance acceptance.

## #73 / #94 — current rendering measurements

Open [render-lab.html](render-lab.html) for current shared cylindrical art, deterministic sparse/crowded scene previews, start/stop, retained failures and JSON export. The actual [catalog/detail preview](index.html) has a separate native SVG workload. [Current measurement guide](render-measurements.md) owns protocol, finite commands, metric limits and exact evidence. [Historical #73](../../docs/work/spec64/issue-73.md) retains its original art/source/environment and results; those are not revised-art measurements.

Use `node --test --experimental-test-coverage --test-coverage-include='**/render-model.mjs' test/benchmark/identity_render_lab.test.mjs` for meaningful model/statistics checks. Use the finite lock-owned launcher in the guide for browser checks and measurements. No app/database/install or normal user profile is required. Physical tablet/phone art-performance acceptance remains pending.

## #89 — current result receipt review

Open [results.html](results.html) for the complete synthetic result receipt and [ranking.html](ranking.html) for the maintained Culebreo ranking (weekly default, Hoy and Histórico; see #92 below). Catalog “Ranking” now reaches this local master. Stable competition destination: `results.html?state=pending` for the end transition; completed/refund/review fixtures are separate `state=settled`, `partial`, `tied`, `zero`, `review`, `refund` examples. Opening or changing a fixture never authenticates, settles, refunds or alters a balance.

The receipt’s “Revisar estados” selects independent outcomes, data loading/error/unavailable/empty/partial/recovered examples and source-valid long financial/name content. “Tus puntos”/position come from the valid saved game result, independently of pending money; an unfinished refund has no final points. “Volver a consultar” and display recovery preserve pending/review. Culebreo details, rooms and ranking are real local links. The calm selected-A composition reuses artwork and font bytes unchanged; no new graphic/export is required. [Current #89 evidence](../../docs/work/spec83/issue-89.md) and [integration contract](results-integration.md) record actual checks and existing backend support/later binding. [Historical #69 evidence](../../docs/work/spec64/issue-69.md) retains the original exact fixture arithmetic; it is not a second maintained receipt version.

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4173 npm run test:e2e -- test/e2e/identity_results.spec.ts --project=chromium --timeout=60000
```

`IDENTITY_RESULTS_EVIDENCE_DIR` selects screenshot/contrast/V8 output; both opt-in flag and BASE_URL are required for this static seam. Ordinary application tests skip it. Catalog/profile, account settings and chapita access gates now connect the actual local utility masters. Chromium responsive evidence remains separate from physical-device or Opera acceptance.
## #90 — selected A account access and recovery

Use the catalog's **Entrar → Explorar acceso** or named profile's **Explorar mi cuenta**, or open [account.html](account.html). The player flow keeps the existing mascot small and the form hierarchy calm. Successful local actions expose their next step and carry useful fictitious identifiers between forms, without copying passwords. “Revisar cuenta” is collapsed outside that flow and selects registration/login, verification/resend, recovery/reset, settings and incomplete-name examples; choose fixed invalid/submitting/sent/expired/confirmed states where applicable. “Cuenta de ejemplo” includes unverified and an earlier synthetic terms-acceptance record. Long stress names are only layout fixtures.

The always-visible sample notice requires fictitious inputs. Forms neither transmit nor save fields, create accounts, log in, verify inboxes nor send mail. URL parameters select allowlisted illustrations; they confer no authentication. This page needs only the same local static server, pinned dependencies and browser already used by the other specimens.

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4173 npm run test:e2e -- test/e2e/identity_account.spec.ts --project=chromium --timeout=60000
```

Set `IDENTITY_ACCOUNT_EVIDENCE_DIR` for captures/contrast and separately captured, identical-source V8 coverage. Normal application-mode runs skip this target; opt-in requires BASE_URL. [Current ticket evidence](../../docs/work/spec83/issue-90.md) records actual RED/GREEN and local review limits; [#70 evidence](../../docs/work/spec64/issue-70.md) remains historical. The [account integration contract](account-integration.md) maps actions, fields, policies, required presentation bindings and later validation. Wrong-account verification preserves proof; change-email expiry preserves the current address. No new artwork/export/dependency is introduced; accepted masters/fonts/notices remain unchanged.
## #91 — current chapitas and activity review

Open [chapitas.html](chapitas.html), or the confirmed catalog/account/rooms chapitas links. The selected-A utility puts balances and next actions first, uses exact tabular amounts and quiet activity rows, and needs no new artwork. Direct access is visibly synthetic confirmed data; `?account=signed-out`, `?account=unverified` and unknown values retain existing financial access gates and actual local account/practice/ranking next steps. Use only fictitious amounts: forms never transmit or save them.

“Revisar chapitas” selects account, long amounts, activity read and independent request outcomes. Actual entered amounts validate; submit creates pending only. Incoming recharge capacity is distinct from available/reserved; pending withdrawal holds only its requested amount. Completed/failed sample outcomes require separate reviewer selection. Activity includes loading/empty/error/partial/stale/unavailable/recovered, owner/unit scope, fixed Caracas timestamp, visible completeness and current application's latest100 limitation. Unknown reads show unconfirmed amounts, retained reads label last-confirmed balances, refresh preserves pending requests and known empty wallets. The explicitly labeled populated-example action changes fixture. Real cash funding/withdrawal stays unavailable.

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4207 npm run test:e2e -- test/e2e/identity_chapitas.spec.ts --project=chromium
```

`IDENTITY_CHAPITAS_EVIDENCE_DIR` selects screenshots/contrast/raw V8 ranges. Use a finite owned loopback server and serialize browser work under the shared browser lock on this host; the snippet assumes that server already exists. Normal application mode skips, opted-in missing BASE_URL fails. No standalone build/type/lint script exists; pinned npm/Playwright run the existing browser seam, with no added dependency. V8 executed-range characters are a separate measure from native line/branch coverage. [#91 evidence](../../docs/work/spec83/issue-91.md) and [source/field/read contract](chapitas-integration.md) record actual local results and later application checks. [#71 evidence](../../docs/work/spec64/issue-71.md) retains historical0.1 acceptance; this current composition uses delegated agent review, with physical targets, actual application/payment and art-performance acceptance separate.

## Integrated utility navigation

Verified account settings offer **Explorar mis chapitas** at `chapitas.html?account=signed-in`. Unverified settings offer **Confirmar correo para usar chapitas**. Both the catalog Chapitas gate and standalone chapita gate lead to `account.html?view=login` or `account.html?view=verification&account=unverified` as appropriate. These links select synthetic illustrations and never authenticate. Catalog dialogs clear previous practice/account/chapita actions before showing a different context.

For a combined replay, use separate evidence folders for each family. `IDENTITY_PRACTICE_EVIDENCE_DIR` overrides the older shared `IDENTITY_EVIDENCE_DIR` for Práctica, preserving the catalog and practice coverage records independently. [Utility integration review](../../docs/work/spec64/merge-69-70-71.md) records the assembled checks and remaining acceptance limits.

## Portable setup, editing and export

Copy or clone the repository tree, preserving `AGENTS.md`, `.agents/skills`, `design/identity`, `GLOSSARY.md`, `docs/agents`, `docs/adr`, specification/evidence links, root npm lockfile/config and `test/`. Copying only `design/identity` supports viewing specimens but leaves contributor references and checks incomplete. Never copy ignored credentials, `.envrc`, browser profiles or `node_modules` as part of this handoff. A clone supplies files; it does not install global tools, transfer credentials or grant hosted generation access.

- **View:** Python 3 for the loopback server above, or an equivalent static HTTP server, plus a modern browser. Runtime fonts/assets are bundled. No npm, font installation or generation access is needed just to view.
- **Browser checks:** Node `>=22 <27`, repository-selected npm `11.13.0`, the pinned lockfile dependencies (`npm ci`) and existing Chromium (`npm run test:e2e:install` when provisioning a fresh machine). Inspect those prerequisites before running; a clone has not installed them. Use `IDENTITY_REVIEW=1` plus explicit `BASE_URL` to avoid the ordinary application/database harness. Each slice's command below stays applicable. The focused assembly command is `IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4173 npm run test:e2e -- test/e2e/identity_handoff.spec.ts --project=chromium --timeout=60000`.
- **Re-export:** Python 3, FontTools with Brotli WOFF2 support and ImageMagick's actual `convert` executable with WebP read/write. The unchanged helpers call `convert`, so a `magick` executable alone is insufficient. Probe with `python3 -c 'from fontTools.ttLib import TTFont; import brotli'`, `convert -version` and `convert -list format` before exporting. Viewing existing exports requires none of these export tools. Do not silently install another optimizer/service/model.
- **Edit lettering:** the retained TTF and OFL notice support live-text SVG editing. Outlined SVG masters/exports have editable paths, not live letters. Editing a `*-text.svg` does not automatically update its outlined sibling. Either edit the outlined source deliberately, or update the lettering recipe and intentionally use the applicable refresh flag; refresh reconstructs sources and replaces manual edits.

From the repository root, `python3 design/identity/tools/export-assets.py` rebuilds #65 exports/font from retained sources; `python3 design/identity/tools/export-future-catalog.py` rebuilds #72 exports. Both resolve files relative to their own script, not personal paths. The #66 heads/elements use the five exact commands in [PROVENANCE.md](PROVENANCE.md#66--gameplay-head-derivatives-and-native-vectors), separately from these exporters. These are bounded recipes, not one general asset build. Preserve masters; after an intentional asset change reconcile measured bytes/dimensions/hashes and approval in `assets.json`. Refresh flags regenerate vector recipes and require deliberate source-edit intent. Review at actual display size, on light/dark backgrounds for alpha, and retain font notices.

For new raster art, first discover the host's installed supported tools and native hosted-image capability. This session exposed native hosted generation; that availability, entitlement and remaining allowance do not transfer with the clone. Hosted generation consumes its applicable usage allowance and is neither unlimited nor guaranteed free. API generation has a separate billing boundary. If native access or an export prerequisite is missing, report the gap; do not silently fall back to a separately billed API, another paid design service or a local model install. Existing artwork needs no fresh generation to verify this handoff. Prompts document the process, not deterministic regeneration or independently established reference rights.

## Design 0.2.0 selected direction

The owner selected **A · Ilustración viva** at PR #96/head `7f1cc5b`, containing source `803aebe`. The [main catalog](index.html) now applies the selected shell and shared animated scene; the [old seed route](treatments/) redirects there. [Preview handoff](catalog-preview.md) and [historical seed notes](treatments/README.md) preserve exact source/evidence links. [Selection evidence](../../docs/work/spec83/selection-84.md) records the exact revision, requested #85 neck/halo refinement and historical source links. B's implementation/assets are retired; old B links explain the retirement and show A. The original two-candidate packet/images remain historical evidence. Existing 0.1.0 asset approvals, physical/art-performance gaps and final package acceptance retain their scope.

## #92 — complete ranking and reusable data/presentation seam

Open [ranking.html](ranking.html). It is a standalone Culebreo/test-chapita fixture: week by default, day and all available history, positive public leaders, complete account participation and a separate own result. The selected A shell uses existing tokens, local marks/font/mascot; no artwork or dependency changed. Reviewer controls choose constituent populations, own identities and next promise outcomes. Player controls change period or refresh. They never query the application.

`ranking-model.mjs` exports `scopeFor`, `aggregateRanking`, `validateSnapshot`, `createRankingStore`, `scopeKey` and `formatAmount`. `ranking-view.mjs` exports `renderRanking(root, state, {ownId, longNames})` and exact Caracas range/time presentation. Embed the bounded `#ranking-component` markup/data attributes and consume `ranking.css`; its list/summary/own state comes from one snapshot. `ranking.mjs` only wires this page and its explicitly synthetic reviewer seam. T12 will reconcile embedding into T03’s Culebreo detail; current catalog/receipt navigation remains usable. This contract does not implement or authorize a backend reader.

```sh
node --test --experimental-test-coverage --test-coverage-include='**/ranking-model.mjs' --test-coverage-lines=80 --test-coverage-branches=80 test/benchmark/identity_ranking.test.mjs
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4189 npm run test:e2e -- test/e2e/identity_ranking.spec.ts test/e2e/identity_results.spec.ts --project=chromium --timeout=60000
```

`IDENTITY_RANKING_EVIDENCE_DIR` selects ranking screenshots/V8 ranges; `IDENTITY_RESULTS_EVIDENCE_DIR` selects receipt/shared responsive evidence. Use the existing static server and pinned npm dependencies; normal app-mode skips both suites, selected mode requires BASE_URL. Serialize browser work on shared hosts. Native model line/branch coverage and browser V8 executable ranges are separate metrics. [#92 evidence](../../docs/work/spec83/issue-92.md) records actual checks, reusable snapshot/reader semantics, exact backend source/deltas and future consistency/load scenarios. Read counts prove only local prototype behavior; real API/query/load, physical-device and target acceptance remain unmeasured.

## Ticket 85 · current Culebreo kit and complete practice

The [current joined-art proof and separate concept sheet](culebreo-kit.html), [practice](practice.html?account=unverified), [reusable API/source mapping](culebreo-kit.md) and [ticket evidence](../../docs/work/spec83/issue-85.md) expand selected A. The coordinating agent reviewed the actual navy/light joined output under the owner's delegated design choices; new assets are agent-reviewed-under-owner-delegation, not directly owner approved. Original v1 bytes/human approvals and historical proofs remain unchanged.

One maintained practice-art.js renderer supplies the selected shell and Práctica. Versioned straight-neck focused/relaxed masters/exports, shared heading/origin, tube-normal material, shape/value food, HUD/control states and explicit paid-boost/protection availability replace duplicated artwork. The future native SVG item/cosmetic plate is separate and unavailable. The source guide explains unchanged saved contact/steering geometry and #86/#88/#94 reuse; current matched Canvas/actual SVG-preview measurements are linked from [the guide](render-measurements.md); historical lab timings retain their old body and frame attribution.

Serve this directory with the existing Python static server. Focused commands from the repository root (use a free selected port; browser/timing runs are serialized in this execution):

```sh
node --test --experimental-test-coverage --test-coverage-include='**/culebreo-art-model.mjs' test/benchmark/identity_culebreo_art.test.mjs
/usr/bin/flock -x /tmp/jm-spec83-browser.lock env IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4188 npm run test:e2e -- test/e2e/identity_culebreo85.spec.ts test/e2e/identity_practice.spec.ts test/e2e/identity_treatments.spec.ts --project=chromium
```

This remains a bounded local design specimen, with no application/worker/dependency/game/financial/release change and no physical or art-performance acceptance. Native input roles/prompts/measurements/export recipes remain in [provenance](PROVENANCE.md#ticket-85-straight-neck-siblings-and-current-kit).


## #86 — current catalog and shared local preview

Open [index.html](index.html) or `#culebreo`. The selected A composition puts direct room/practice decisions first and moves one native SVG scene into expanded information. **Vista previa de juego** distinguishes the original local illustration from live players. Pause, static choice, reduced-motion default, hidden/offscreen suspension, preparation/draw failure fallback/retry and disposal are documented in [catalog-preview.md](catalog-preview.md), including APIs, exact workload, inspected application support/deltas and later frontend/measurement checks. No server/game/worker/audio/API integration or performance claim is introduced.

Native model check: `node --test --experimental-test-coverage --test-coverage-include='**/catalog-preview-model.mjs' --test-coverage-lines=80 --test-coverage-branches=80 --test-coverage-functions=80 test/benchmark/identity_catalog_preview.test.mjs`. Browser checks reuse `IDENTITY_REVIEW=1 BASE_URL=<loopback server> npm run test:e2e -- test/e2e/identity_catalog86.spec.ts test/e2e/identity_catalog.spec.ts test/e2e/identity_future_catalog.spec.ts test/e2e/identity_handoff.spec.ts test/e2e/identity_treatments.spec.ts --project=chromium --timeout=60000`; use `IDENTITY_PREVIEW_EVIDENCE_DIR` for temporary captures. Serialize all browser work with the project lock before starting an owned finite server; no dependency installation is needed. [Actual evidence](../../docs/work/spec83/issue-86.md) separates native coverage/browser checks and pending physical/measurement acceptance.
