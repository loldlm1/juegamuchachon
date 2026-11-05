# Final local verification — specification 64

**Local checks pass; required human/physical acceptance remains open.** Exact executable/test/skill source: `026384ac9d3b4f6a10f58341c05d662f869e39da`, unchanged during the run. Later delivery-record changes are documentation/evidence only. Original review baseline remains `main@5dd1a6a0cfeb3efeb1784bfbbf9417a3796f0d00`.

[Actual commands, source hashes, exit codes, timestamps and summary](final-verification/result.json); [complete browser output](final-verification/browser.log); [model output](final-verification/model.log); [scoped security review](final-verification/security-scope.json); [postchecks/native discovery](final-verification/post-checks.json); [separate independent review axes](final-review.md).

## Executed checks

| Phase | Actual result |
| --- | --- |
| Build/runtime | PASS through all12 static pages and actual local resources; no separate bundle build script or changed application module. Root preview12/12 HTTP200/exact bytes after restoring its owned server following host refresh. |
| Types | All10 TypeScript browser suites collected, transpiled and executed by existing pinned Playwright. No standalone static-suite type-check script exists; no formal `tsc` result claimed. |
| Syntax/lint | PASS:11 JS/MJS Node syntax checks, both Python exporter AST parses, original-baseline whitespace diff, skill schema and187 local HTML paths with zero missing targets/duplicate IDs. No configured package lint script. |
| Browser tests | **124/124**, zero failures/skips/retries; **623.92s** supervised wall,18:08:39–18:19:00UTC. Node24.16.0/npm11.13.0/Playwright1.64.1/Chromium156.0.8078.4; one worker, finite60s cases and existing120s account-coverage case. Owned loopback4202; no Phoenix/database. |
| Model tests | **4/4**; filtered `render-model.mjs` lines/branches/functions **100%**. This scoped command excludes drawing code rather than claiming whole-renderer line coverage. |
| Guards | Default application mode skips124/124 with explicit inert BASE_URL; opted-in missing BASE_URL exits1 with10 intended collection errors, before browser/application setup. |
| Assets/source | **39/39** hashes and byte counts pass; per-asset approvals remain unchanged. Every recorded runtime/tool source hash still matches after the run. |
| Security/scope | No credential-pattern findings or out-of-scope application/dependency/release/deployment paths; manual fixed-local-fetch/constant-markup, allowlisted state, DOM text and synthetic form boundaries reviewed. Browser journeys exercise actual no-write/no-storage/local-resource behavior. No deployed security or dependency-audit claim. |
| Cleanup | Owned runner exited0, finite4202 server stopped/port closed. Root4174 remains the separate review preview. User Opera/profile and credentials were not used. |

The actual command expanded all ten `test/e2e/identity_*.spec.ts` files:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4202 npm run test:e2e -- test/e2e/identity_account.spec.ts test/e2e/identity_catalog.spec.ts test/e2e/identity_chapitas.spec.ts test/e2e/identity_competition.spec.ts test/e2e/identity_future_catalog.spec.ts test/e2e/identity_handoff.spec.ts test/e2e/identity_practice.spec.ts test/e2e/identity_render_lab.spec.ts test/e2e/identity_results.spec.ts test/e2e/identity_rooms.spec.ts --project=chromium --timeout=60000 --reporter=list,json --output=tmp/spec64-final-verification/test-output
node --test --experimental-test-coverage --test-coverage-include='**/render-model.mjs' test/benchmark/identity_render_lab.test.mjs
```

Distinct family evidence directories preserved coverage. The full raw coverage, screenshots, reporter JSON and logs remain under ignored `tmp/spec64-final-verification/`; committed source-bearing owning-slice coverage remains linked from [ticket evidence](../spec-64.md). No new art/export/timed-protocol replay was needed: the final code correction only localizes display and preserves renderer/model/protocol/raw archived timing hashes. The separate [initial full-run interruption](final-verification/initial-interruption.json) was coordinator-requested to apply review fixes (browser exit-15), not intended RED or a diagnosed behavior failure. The fresh corrected complete run above is uninterrupted. Plain committed logs only remove ANSI/trailing whitespace; commands and outcomes are retained.

## Measured coverage and limits

These are **observed Chromium V8 nested function/block ranges**, not line/branch/byte coverage. Account and results combine identical-source offsets from separate documents. Future coverage is its named concept-navigation boundary. Session counts can differ from earlier captures; these are the final run's actual observations.

| Target | Executed ranges | Functions |
| --- | --- | --- |
| catalog | 79/92 = 85.87% | 22/23 |
| account | 74/90 = 82.22% | 21/21 |
| chapitas.js | 103/106 = 97.17% | 26/26 |
| competition | 55/58 = 94.83% | 19/19 |
| future | 23/23 = 100.00% | 4/4 |
| practice | 87/94 = 92.55% | 26/27 |
| render-lab.js | 105/127 = 82.68% | 33/37 |
| render-model.mjs | 18/22 = 81.82% | 10/11 |
| results | 140/154 = 90.91% | 18/18 |
| rooms | 71/73 = 97.26% | 23/24 |

Every recorded target exceeds80%. Rare catalog cross-document/fallback paths, account/results alternatives, lab preparation/deadline/error/export paths and other unhit offsets remain in the raw owning-session records; individual journeys exercise some paths outside those coverage sessions. No coverage is manufactured for CSS/HTML/prose/artwork. The model's independent100% line/branch/function result is separate from its browser-preview ranges.

## Discovery, target acceptance and handoff

The host's refreshed available-skills catalog now actually lists `juegamuchachon-identity` at repository `.agents/skills/juegamuchachon-identity/SKILL.md`. This adds **observed native catalog discovery** to schema validity and the earlier independent relocated web/new-game routing demonstrations. Native automatic selection/implicit invocation has not been observed or claimed. No global install, hook/trust change, API/model fallback or generation call was used for this confirmation.

Actual older-desktop Opera catalog/headed-lab and Chromium rendering measurements retain their [separate environment/protocol evidence](render-lab/observations.md). They are not this124-case run, normal owner-profile acceptance, whole-game FPS/input latency or a no-regression guarantee. Physical **SM-T725 Chrome is unavailable now** per owner; the phone remains unspecified. No emulation, elapsed wait or initial sample approval substitutes for those results.

Final whole-package owner acceptance, new #72 art/later compositions and art-performance judgment remain outstanding. Initial #65 and #66 approvals retain their precise original scope. **PR75 stays draft and original issues stay open.** Next permitted acceptance action is the physical Chrome protocol when the tablet becomes available, recording its exact version/conditions against this source, then reassessing the outstanding package/art decisions. No repeated availability question, watcher, main merge, release or deployment is started.
