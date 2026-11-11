# T01 / issue133 — standalone existing-practice journey

Scope: [ticket](../../tickets/standalone-design-artwork-upgrade/01-standalone-practice-journey.md), [specification132](../../specs/standalone-design-artwork-upgrade.md), [shared execution record](../spec-132.md). Original review baseline remains `73935f299c68518887ecb8fcfe2179e5761c1948`. Started clean on `task/132-t01-standalone-practice` at integration `502d17053149d45c08fc08970ab8090a07aa24c5`; both required ancestry checks passed. Coordinator owns shared tracker/PR/budget/execution state. This receipt owns T01 only.

## Delivered behavior and boundaries

The [standalone entry](../../../design/identity/standalone/README.md) builds and runs on literal loopback without Phoenix, PostgreSQL, authentication or providers. Catalog → Rebulú Práctica → actual existing swap/match/cascade → restart/exit → catalog uses the existing engine/session/practice/scene. The template retains the existing Spanish controls, finite local clock/phases, keyboard/pointer/touch scene, reduced motion and responsive board containment. Navigation disposes before mounting; late imports/initialization, pending animation, repeated entry, history and persisted-page restoration cannot revive a disposed round. Skip links preserve their focus target.

Reviewer choices are outside player actions and disabled while playing: ordinary random local practice, deterministic seed7 cascade, and one initial startup failure followed by a local retry. Seed7's fixed row1/column2 → row2/column2 swap produces **24 points / Cascada ×3**, asserted directly in the real-browser journey. Fixtures do not read or change competitive RNG, saved conditions, admission or finances. The only application mount change exports its root/options types, accepts an optional local practice seed, preserves loader/options on retry, and restores the start label after retry. Existing application defaults remain random and its competitive mount is unchanged.

Presentation reuses canonical tokens, local Montserrat, approved wordmark, and current native Rebulú geometry/CSS. No new identity direction, resource registry, artwork, generation or image spend occurred. The canonical package README links the new working entry; later creative work remains T02 onward.

The loopback server serves only generated `standalone/dist/`, rejects traversal/private checkout paths and writes, and sends no-store/nosniff plus `connect-src 'none'`, `object-src 'none'`, `base-uri 'none'` and `form-action 'none'`. Runtime code has no service transport or persistent storage. Actual browser traffic stayed same-origin GET, without WebSockets, service routes, cookies or local/session storage. There are no sensitive-entry forms in this slice. No auth, wallet, Entrada, room, competitive result or ranking operation is simulated as a real service.

## Actual ECC RED / GREEN

ECC `tdd-workflow` was the sole implementation cycle, replacing delegated Matt TDD. No checkpoint commits were selected.

| Guarantee | Test target and actual RED | Actual GREEN |
| --- | --- | --- |
| Selected local renderer and deterministic seed survive retry | `assets/js/rebulu/practice.test.ts`: new retry case failed `attempts: 1 !== 2`; preceding four cases passed. This was an executed assertion, not broken setup. | Same five practice tests pass; exact seeded board is retained through retry/start and disposal destroys once. |
| Complete standalone real-game journey | Opt-in `identity_standalone_practice.spec.ts` core case executed against an owned loopback static fixture before implementation and failed missing `Explorar juegos`. | Actual native seeded action yields24/cascade×3; phases/end, restart during animation, exit/reentry, retry/random fixture and persisted-page restoration pass. No service/storage effects. |
| Skip focus survives in-page hash navigation | Added browser case failed `#main` expected focused / received inactive. | Route handling now remounts actual views only; focused case passes with back/forward and one restored scene. |

The first implementation browser run exposed strict-CSP startup failure; it was retained as a failed implementation check, not counted as the planned RED or a passing browser run. Diagnosis showed Pixi8.14.1's default eval check. The lazy standalone adapter imports its **existing bundled eval-free** `pixi.js/unsafe-eval` implementation before `Application.init`; CSP was not relaxed. Verified against locked `node_modules/pixi.js/lib/unsafe-eval/init.mjs` and `AbstractRenderer.mjs`, which replace generated uniform/particle synchronization and the eval check. Existing application scene code is unchanged.

Framework/tool choices used maintained primary guidance: [Pixi agent index](https://pixijs.com/llms.txt), [Application/private ticker](https://pixijs.com/8.x/guides/components/application), [environments](https://pixijs.com/8.x/guides/concepts/environments), [official esbuild browser bundling](https://esbuild.github.io/getting-started/), and [TypeScript bundler extension checking](https://www.typescriptlang.org/tsconfig/allowImportingTsExtensions.html). Root-locked esbuild0.25.4 matches the existing `config/config.exs` pin; TypeScript7.0.2 is an exact dev-only checker. Tailwind4.3.3, daisyUI5.5.20, Pixi8.14.1 and the single npm tree remain selected.

## Verification executed on 2026-11-11

Current operator worktree: `/home/admin/.codex/worktrees/9abf/juegamuchachon`; Node24.16.0/npm11.13.0 selected with `PATH="${ASDF_DATA_DIR:-$HOME/.asdf}/shims:$PATH"`. ECC's installed package-manager detector selected npm from package.json. Local dependencies were restored with `npm ci --ignore-scripts` into this worktree's own directory, including a fresh locked-tree reinstall followed by passing build/type checks. No other checkout's dependencies were changed.

Substantial checks used `flock /home/admin/.local/state/juegamuchachon/spec-132/verification.lock`; owned server was `DESIGN_PORT=4178 npm run design:serve`, bound127.0.0.1. Actual headless Chromium:156.0.8078.4, Playwright1.64.1, desktop device DPR1/es-VE; responsive cases1280×800,390×844,320×844,844×390. Tests use an owned disposable Playwright context and are closed by the runner. No saved identity or competitive route is opened.

Environment metadata from `deployment/benchmark/verification-environment.mjs test-driver` at13:35:30UTC records Linux5.15.0-198-generic, AMD Ryzen9 9950X model,4 available CPUs, kernel-visible memory12,500,963,328bytes. Cgroup ancestors are incomplete, installed RAM and actual browser acceleration are unknown. This is test-driver metadata, not evidence of native performance or hardware capacity.

| Check | Actual result |
| --- | --- |
| `npm run design:build` / `npm run design:check` | PASS after fresh `npm ci --ignore-scripts`; real bundled JS/Tailwind CSS and strict TypeScript through imported existing game modules. No Phoenix startup. |
| `node --test assets/js/rebulu/*.test.ts` with focused native coverage | **72/72 PASS**, including unchanged engine/parity/session/competition boundaries. |
| `STANDALONE_REVIEW=1 BASE_URL=http://127.0.0.1:4178 npm run test:e2e -- test/e2e/identity_standalone_practice.spec.ts --timeout 30000` | **7/7 PASS**,43.8s with actual browser coverage. Includes full play/restart/exit; startup/retry/late import; four responsive/reduced-motion cases; hash focus/history/restoration. |
| Core case after adding retry/default-random/restoration to the same journey | **1/1 PASS**,11.8s; source-bound coverage below. These focused additions did not change production code after the full7/7 run. |
| `node --experimental-test-coverage --test-coverage-include='assets/js/rebulu/practice.ts' --test-coverage-include='design/identity/standalone/fixtures.ts' --test assets/js/rebulu/practice.test.ts design/identity/standalone/fixtures.test.ts` | **7/7 PASS**; includes invalid fixture fallback. |
| `npm audit --audit-level=low` | PASS,0 vulnerabilities. No automated dependency upgrade. |
| `node --check` for build/serve/coverage helpers; `git diff --check` | PASS. No repository lint script exists; syntax/type/diff checks are the applicable lint evidence. |
| Built HTML/resource inspection | PASS: all referenced scripts/styles/wordmark/font/license paths exist locally; no symlink or private env artifacts. |
| Direct actual-server requests | PASS: `/.envrc`, `/.env.dev`, `/package.json`, `/node_modules/...` and encoded traversal variants404; POST405; HEAD empty; expected font/wordmark/license resources200; CSP retains no service connection. |

## Measured coverage and gaps

Node native changed-source coverage: `practice.ts` **96.00% lines /90.70% branches /87.50% functions**; local `fixtures.ts` **100% lines/branches/functions**. Combined measured scope96.47% lines /91.49% branches /88.89% functions. The uncovered practice lines73–75 are the existing application-only `initRebuluPractice` event entry, not the standalone mount.

Actual core-browser source-map conversion, kept as independent per-entry V8 metrics:

| Changed source | Lines | Branches | Functions |
| --- | --- | --- | --- |
| `standalone/app.ts` |37/37,100% |28/29,96.55% |4/4,100% |
| `standalone/fixtures.ts` |10/10,100% |2/3,66.66% |1/1,100% |
| `rebulu/practice.ts` |75/75,100% |30/38,78.94% |8/9,88.88% |

Browser fixture fallback is intentionally covered by the lower invalid-selection test; browser practice negative/keyboard/repeated/disposed branches additionally have native coverage above. The browser's line metrics include type/comment lines mapped by standard V8 conversion and are not AST executable-statement metrics. No union across differing generated function/branch maps is claimed. Empty/default-covered entries with no function/branch denominator are excluded. Renderer export-only glue has no independent executable denominator; its bundled Pixi side effect and actual board creation are exercised. Build/serve/conversion helpers receive real command/HTTP/artifact validation, not a fabricated coverage percentage. No all-application, backend or unchanged native-scene percentage is claimed.

Evidence conversion uses a private outside-Git tool tree `/home/admin/.local/state/juegamuchachon/spec-132/coverage-tools`, exact v8-to-istanbul9.3.0 /istanbul-lib-coverage3.2.2, installed by the coordinator without changing the application package. `STANDALONE_COVERAGE_DIR` captures and [the reproducible converter](../../../test/e2e/support/standalone-source-coverage.mjs) verify actual served bundle bytes and every selected source-map original against current source. Private captures/summary/environment are at `/home/admin/.local/state/juegamuchachon/spec-132/t01-coverage`; these are machine-local evidence pointers, not prerequisites on another machine.

Core bundle SHA256 `69047b8f8798f405b91dc1d3e4fd3a5a0fbed676e3aa1452e59c1168ccc615a8`; selected original hashes: app `5bfa20a39fb1df8af71aa3f4bedf3816076f67f728ea844cb89a6bf1e0d2839c`, fixtures `01d76eff04f4b652d4cf3abc609f09adde20491260fa644c01462de4bd410ece`, practice `1fb5a7c52a4534dd8f19d29c04439424dacdec48735b020d41383815184a3ee1`. Rebuild after the final locked reinstall retained the same bundle/source ownership.

## Runtime evidence, limits and handoff

The coordinator launched this worker through the actual native `juegamuchachon-pixi-engineer` role, inherited current model and explicit fresh xhigh; its launch receipt is separate coordinator evidence. This worker applied the project engineering/identity skills directly without recursive delegation. The project read-only Pixi MCP was available; **no MCP call was made or needed**. Configuration/tool discovery, actual role launch, actual tool use and owner acceptance remain distinct. No substantial new creative direction was selected, so T01 did not require director production or image calls.

This verifies the selected standalone functional/lifecycle/build/privacy slice. Controlled browser clock advancement is not full native-duration gameplay; headless Chromium is not physical touch/device, battery/thermal, sustained capacity, live Phoenix/account/financial integration or deployment acceptance. New visual direction, second-game presentation, account/room/finance fixtures and final design binding remain successor tickets. No hosted preview, release, deployment, target-branch merge or shared GitHub action was performed by this worker.

Before the task commit, merged current integration `bfb0ba422f45bc780493c32b0a4bcc4520216ce6` by safe fast-forward; only coordinator-owned shared record/budget documentation changed. Source fingerprints, exact build ownership, focused syntax/type/diff and local reference checks remain coherent. Independent native Pixi review returned no material findings; coordinator retains its separate source-bound receipt. The owned4178server is stopped before handoff.

Next action: coordinator reviews and integrates this scoped task commit, updates its shared record/PR and then unlocks T02. No T01 implementation blocker remains.
