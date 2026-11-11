# Juegamuchachón identity review package

**Scoped successor proposals:** [the spec132 standalone entry](standalone/README.md) now compares Patio abierto and Umbral eléctrico under the [actual director handoff](../../docs/work/spec132/t02-direction.md). Both are pending the single combined T06 owner checkpoint. The explicit reinvention permits new marks/host/palette/type/worlds for that scope; older selected-A instructions and approvals below retain their historical design0.2.0 scope. Canonical candidate overrides remain in `tokens.css`, and per-resource lineage/approval remains in `assets.json` / `PROVENANCE.md`. This grants no final brand selection, game-runtime family approval, backend binding or deployment.

This is the maintained standalone **design 0.2.0 candidate** for [specification #83](../../docs/specs/visual-identity-upgrade.md), selected treatment **A · Ilustración viva**. Start at [the Spanish reviewer index](review.html) for all six journeys, account, chapitas/activity, ranking/data, artwork proofs and the rendering lab. Each surface labels its synthetic data and bounded review controls. The owner's [direction and delegation](../../docs/work/spec83/owner-direction.md) authorize subsequent agent design review; they do not mean the owner viewed unseen artwork.

[INTEGRATION.md](INTEGRATION.md) is the agent handoff index: current journey/component/state contracts, inspected application sources, existing support, required additions, optional improvements, unknowns and later validation. [Final assembly evidence](../../docs/work/spec83/issue-95.md) and [all 140 stories](../../docs/work/spec83/story-acceptance-95.md) own current package verification and delegated local acceptance. [The execution record](../../docs/work/spec-83.md) owns integration/review state. A candidate label or passing browser check alone establishes no artwork, application or physical-target acceptance.

| Review surface | Entry / connected next step |
| --- | --- |
| Welcome/catalog | [Catalog](index.html); expanded Culebreo information and its selected-game ranking; account/practice/room gates |
| Room selection | [Rooms](rooms.html); “Ver condiciones” before the distinct reservation action |
| Conditions/lobby | Same room page; saved terms/rules, named roster, readiness, release and started rejoin |
| Práctica | [Unverified signed-in example](practice.html?account=unverified); instructions, active/menu, completed/reset/error |
| Competition | [Connecting scene](competition.html); active/reconnect/end; later pending receipt |
| Results | [Pending receipt](results.html?state=pending); separate settled/tie/zero/review/refund fixtures |
| Shared account | [Account](account.html); registration, one terms acceptance, login, verification, recovery and settings |
| Shared chapitas/activity | [Chapitas](chapitas.html); exact balances, access gates, requests and scoped activity |
| Shared ranking/data | [Ranking](ranking.html); Culebreo week/day/history, complete participation and own result |

From any repository checkout root:

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory design/identity
```

Open <http://127.0.0.1:4173/review.html>. Local GET requests suffice: no Phoenix, database, CDN, external font, account, payment provider or hosted generation access is required. Reviewer controls create no accounts, mail, reservations, balances, ranking results or matches. Future games remain unavailable. Application/game identifiers, independent releases, saved conditions and access/financial rules remain unchanged.

## Canonical sources

- [GUIDELINES.md](GUIDELINES.md) describes maintained identity/use rules; [tokens.css](tokens.css) is the single role/value source.
- [COPY.md](COPY.md) and [STATES.md](STATES.md) describe current Spanish meaning and synthetic state boundaries.
- [assets.json](assets.json) records current local files, actual source/export metadata and per-asset review; retired sources have exact historical links.
- [PROVENANCE.md](PROVENANCE.md) retains exact native prompts, input roles, historical approvals and current export routes. [Font source](fonts/SOURCE.json), TTF and [OFL notice](fonts/OFL.txt) stay bundled.
- [Identity proof](asset-proof.html) retains mascot/cover/mark size and transparency review. [Joined Culebreo kit](culebreo-kit.html) and [future concept proof](future-catalog-proof.html) show current game artwork.
- [Rendering measurements](render-measurements.md) retain exact source/environment attribution and pending judgments. Frozen #94 page-load timing precedes #93/#95 catalog changes; it is not current page-wide timing.
- [Cleanup evidence](../../docs/work/spec83/cleanup-95.md) records retired historical-only assets/captures, exact Git alternatives and direct validation.

Current heads, body/food/effects and future concepts use the [Culebreo kit](culebreo-kit.md); catalog/detail use [one bounded preview](catalog-preview.md). The [handoff index](INTEGRATION.md) routes to the rooms, competition, result, account, chapitas and future-game source contracts. Reuse these contracts rather than creating another prose or asset inventory.

## Portable setup, editing and export

A full clone preserves contributor routing, source evidence and checks: keep `AGENTS.md`, `.agents/skills`, `design/identity`, `GLOSSARY.md`, `docs/agents`, `docs/adr`, specifications/evidence, root npm lockfile/config and `test/`. Copying only `design/identity` supports viewing but omits those contributor references. Never include ignored credentials, `.envrc`, browser profiles or `node_modules`. Cloning transfers files, not installed global tools, credentials or hosted entitlement.

- **View:** Python 3 or an equivalent loopback static HTTP server and a modern browser. Fonts and display assets are local; viewing needs no npm or font installation.
- **Browser checks:** Node `>=22 <27`, repository-selected npm `11.13.0`, locked project dependencies and pinned Playwright Chromium. Inspect availability first. On a fresh host, use the project's existing `npm ci` and `npm run test:e2e:install` provisioning when authorized; this delivery adds no dependency. Set both `IDENTITY_REVIEW=1` and explicit `BASE_URL`. Without opt-in, standalone specimen cases skip; opted-in missing BASE_URL fails. Omitting BASE_URL in ordinary application mode starts the application/database harness.
- **Re-export:** Python 3, FontTools/Brotli and ImageMagick's actual `convert` with WebP support. Probe `python3 -c 'from fontTools.ttLib import TTFont; import brotli'`, `convert -version` and `convert -list format`. A `magick` executable alone does not satisfy helpers calling `convert`.
- **Edit lettering:** retained Montserrat TTF/OFL supports live `*-text.svg` editing. Outlined siblings contain editable per-glyph paths, not live letters. Changing a text source does not automatically change its outline. Deliberate refresh flags reconstruct sources and replace manual vector edits.

| Current source family | Export route from the repository root |
| --- | --- |
| Mascot, Culebreo cover, marks and runtime font | `python3 design/identity/tools/export-assets.py`; default preserves manual vectors; `--refresh-vectors` deliberately reconstructs them |
| Straight-neck heads, current elements and separate future items | [Exact current commands](culebreo-kit.md#editing-and-export) |
| Corredera/Pinta covers and separate titles | `python3 design/identity/tools/export-future-catalog.py`; default preserves manual titles; `--refresh-titles` deliberately reconstructs them |

These recipes resize/copy retained sources; they do not generate raster artwork. Preserve alpha, framing, masters, editable/outlined pairs and font notices. After an intentional revision, reconcile actual bytes/dimensions/hashes and review scope in `assets.json`. Original #66 exports are retired; their exact commands and native edit inputs remain in [the accepted historical snapshot](https://github.com/loldlm1/juegamuchachon/blob/7bd5c19e764f20cd776d961c61205f072c708513/design/identity/PROVENANCE.md#66--gameplay-head-derivatives-and-native-vectors).

For new raster art, discover installed supported tools and native hosted-image availability first. Existing prompts preserve process intent, not deterministic regeneration, reference rights, price, quota or transferable allowance. Missing native/export access is a reported limit; it does not authorize an API/paid-service fallback or local model installation. Existing artwork needs no new generation to review or verify.

## Local verification and review limits

Use the existing static server, pinned dependencies and focused suites described in [assembly evidence](../../docs/work/spec83/issue-95.md) and each owning family record. For example:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4173 npm run test:e2e -- test/e2e/identity_handoff.spec.ts --project=chromium --timeout=60000
node --test --experimental-test-coverage --test-coverage-include='**/ranking-model.mjs' --test-coverage-lines=80 --test-coverage-branches=80 --test-coverage-functions=80 test/benchmark/identity_ranking.test.mjs
```

On the shared execution host serialize browser work under `/usr/bin/flock -x /tmp/jm-spec83-browser.lock` before starting an owned finite server. [The existing launcher](tools/run-render-review.py) owns and cleans its exact child/server processes; [measurement guidance](render-measurements.md) documents finite use. Preserve other servers/profiles. No standalone build, TypeScript or lint script exists; actual JS syntax, Playwright browser execution, native model coverage and direct resource/export checks apply. [Focused launcher lifecycle evidence](../../docs/work/spec83/runner-95.md) records signal cleanup, status propagation and its separately unmeasured Python coverage. Browser V8 executed ranges are distinct from native line/branch/function coverage.

The [repository identity skill](../../.agents/skills/juegamuchachon-identity/SKILL.md), linked by root `AGENTS.md`, routes future work to these canonical sources from any checkout. Native repository discovery uses `.agents/skills`; no copied global skill/tool is required. Restart an existing session to discover a changed skill; schema/dry routing validation differs from observing native automatic selection.

The [initial design 0.1.0 acceptance](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/docs/work/spec64/design-0.1.0-acceptance.md) preserves direct owner approval at that historical revision, including original #65/#66/#72 assets. Revised families have agent review under explicit delegation, with per-asset status authoritative. Physical SM-T725 Chrome, unspecified phone/browser, actual-size/touch and art-performance evidence remain pending; Opera art/preview measurement is revise/pending with cause unresolved. Emulation, old approval and delegation supply none of that evidence. Local package acceptance is separate from application integration, real Bs availability, final merge, release or deployment.

## Standalone working practice entry

[Local standalone practice](standalone/README.md) provides the T01 catalog → actual Rebulú practice → restart/exit journey with independent build/type-check commands and no Phoenix startup. It reuses this package’s current approved resources; successor identity production is a later specification132 slice.
