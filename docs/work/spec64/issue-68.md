# Ticket 68 — competitive presentation

Approved source: [ticket](../../tickets/visual-identity-package/04-competitive-presentation.md), [specification](../../specs/visual-identity-package.md), [shared execution record](../spec-64.md). Worker branch `worker/spec64-68-competition` began at integration `1eeac44`; immutable original main review baseline remains `5dd1a6a0cfeb3efeb1784bfbbf9417a3796f0d00`.

Scope is a deterministic, presentation-only connecting/active/reconnecting/end-transition specimen, plus partial/unavailable feedback, contextual menu and existing control arrangements. Reuse owner-accepted #66 art and #65 tokens/fonts. No transport, authoritative simulation, account/session, balance/settlement, application or deployment change. The #67 rejoin action now connects to the actual local specimen; its provisional pending dialog and obsolete assertion are retired. Results #69 remain a later destination; the bounded local transition must not fake a settlement or open a missing page.

Use `ecc:tdd-workflow` as the sole implementation/test cycle, replacing delegated Matt TDD. Relevant ECC e2e/frontend/verification/security guidance was read. The existing npm package manager and pinned Playwright/Chromium seam are retained; no dependency or framework is added. Routine task commits are authorized by the original explicit implementation grant; extra RED/GREEN checkpoint commits are not selected. Root alone updates shared GitHub state and the parent execution record.

## Journeys and test targets

| Guarantee | Target | Evidence |
| --- | --- | --- |
| Existing started room rejoin reaches competitive connection feedback without another entry | `identity_competition.spec.ts`, started room rejoin | RED intended absence confirmed; focused GREEN 1/1 (see below) |
| Connecting, active, reconnecting, partial, unavailable and ended moments explain the correct next action; menu/disconnection preserve continuing competitive time | Competition moments test | PASS in the 9-case competition replay |
| Escape dismisses a panel but preserves last points/effect and terminal connection/end state; retry reconnects rather than starting a new match | Competition moments test | PASS in the 9-case competition replay |
| Long names remain above head/protection; touch arrangements, labels/focus, contrast and reduced motion fit 320/375/390 portrait, 844 landscape, 1280 desktop | Five rendered geometry tests | PASS at all 5 sizes; retained captures/contrast below |
| Controls are visual fixtures, assets/fonts local, no browser errors/external requests/writes; meaningful new JS reaches the 80% V8 range target | Local controls/coverage test | PASS; 57/60 ranges (95%), 21/21 functions |

Test discovery: `IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4194 npm run test:e2e -- test/e2e/identity_competition.spec.ts --project=chromium --list` passed with 8 tests. This does not launch a browser or establish behavior correctness. The focused RED ran only after #73 released its isolated measurement browser window.

## Validation and limits

The existing started room flow was first exercised against the valid #67 bundle. At 15:41:54–15:42:06 UTC, the selected test reached the existing pending dialog and failed only at the absent competitive heading “Volviendo a tu partida” after its 3000ms assertion timeout: 1 intended failure, no missing-page/setup failure. After implementing the actual destination, the same command passed 1/1 at 15:43:43–15:43:52 UTC (2.3s test, 5.3s runner). The fixed native dialog and shared art reuse needed no broader abstraction/refactor.

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4194 npm run test:e2e -- test/e2e/identity_competition.spec.ts -g 'started room rejoin' --timeout=15000 --project=chromium
```

RED/GREEN used separate owned output directories `tmp/spec64-68-red-output` / `tmp/spec64-68-focused-green-output`. A finite Python launcher owned its 4194 server and browser/test child and closed them after each run. Root 4174 and lab 4193 were preserved. The loopback server did not start Phoenix or a database. The final default-mode target was also executed with explicit inert BASE_URL and skipped 9/9 (the earlier 8-case draft skipped 8/8); selected mode without BASE_URL failed during collection with the deliberate error. Neither runner guard is a behavior RED.

The complete competition+rooms replay passed **21/21**, zero failures/skips, at 15:46:58–15:49:36 UTC (157.54s wall time, runner 2.6m). It includes 9 competitive cases and all 12 existing room cases. No run was interrupted or timed out; 60s per-case budgets preserve all assertions on this older host. The 9 competitive cases include the five required sizes and actual emulated touch taps at 390×844/844×390. Both tests and the existing runtime retain opt-in isolation; no dependency, application, framework or financial source changed.

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4194 IDENTITY_COMPETITION_EVIDENCE_DIR=tmp/spec64-68-green-evidence IDENTITY_ROOMS_EVIDENCE_DIR=tmp/spec64-68-green-rooms npm run test:e2e -- test/e2e/identity_competition.spec.ts test/e2e/identity_rooms.spec.ts --timeout=60000 --project=chromium --output=tmp/spec64-68-green-output
```

[Measured validation record](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/competition/validation.json) retains actual commands, timestamps, environment, runtime/test SHA256 hashes, required-check outcomes and limits. Environment: Node 24.16.0 / npm 11.13.0, locked Playwright 1.64.1 / Chromium headless shell 156.0.8078.4. An auxiliary default full-Chrome executable version probe failed ENOENT because only the pinned headless shell is installed at the current revision; the actual installed shell's `--version` then returned 156.0.8078.4. This was neither a feature RED nor a functional check failure.

| Verification phase | Actual result |
| --- | --- |
| Static runtime/build | PASS: actual HTML/CSS/ES modules served and exercised. No standalone bundle build step exists; Phoenix/DB build is outside this isolated change. |
| Types/syntax/lint | PASS: actual Playwright TypeScript collection/execution, `node --check` for both changed behavior modules and `git diff --check`. No bundle-specific type/lint script exists. |
| Tests/coverage | PASS: 21/21. New `competition.js`: 57/60 executed nested V8 function/block ranges, 95%, 21/21 functions. Existing `rooms.js`: 71/73 ranges, 97.26%, 23/24 functions in its single-document capture. |
| Assets/links | PASS: 27 accepted asset byte/SHA256 records match; competition and room HTML have unique IDs and resolvable relative links. Existing accepted art sources/exports remain unchanged. |
| Security/scope | PASS: no page/console/request/HTTP errors, external requests or non-GET requests in the competition controls/coverage journey. Fixed DOM text and allowlisted fixture values; no auth, transport, storage, credentials, account, payment or deployment implementation. |
| Review | Ticket-scoped source/diff review completed; no material unresolved finding. Independent coordinator integration review remains the next gate. |

The raw [coverage record](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/competition/coverage.json) names 3 uncovered nested ranges: closing an already-open dialog from `showPanel`, the ended menu's title alternative and the defensive invalid-moment fallback. The full moments test exercises the ended menu; selectable moments are fixed options, so the invalid fallback is defensive. The room coverage session deliberately stays on its document and therefore does not cover the rejoin navigation handler; the focused and full rejoin journeys exercise that handler separately. These are honestly labeled executed V8 range/function counts, **not** line, branch or byte coverage. No percentage is invented for CSS, SVG, HTML, docs or artwork.

## Rendered observations and retained evidence

All 19 actual competition captures and five contrast records are retained under [competition evidence](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/competition/validation.json). Inspected [320px protected/long-name scene](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/competition/protected-long-320x812.png), [desktop scene](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/competition/protected-long-1280x800.png), [short-landscape menu](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/competition/menu-844x390.png), and the connection/error/end/transition captures. The owner label wraps upward and stays at least 4 CSS px above head/protection across all five layouts. The sparse scene keeps 2 participants and existing food values, rival number/dots and owner diamond/bands; competition never borrows Práctica's bot semantics. The menu opens at its visible focused heading and scrolls deliberately in short windows; settings remain usable without placing controls outside the stage. Joystick/Impulso stay on opposite sides with the chosen height.

Rendered sampled text contrast ranges 9.88:1–18.22:1; effect 12.09:1, focused outline 12.82:1 against the arena, control border 7.09:1 against its fill. All measured text exceeds 4.5:1 and focus/border exceed 3:1. [320px measurements](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/competition/contrast-320x812.json) retain the precise selector values. Status words, shaped food, owner bands/diamond, rival number/dots and effect ring/trails supplement hue. The browser checks also exercise the main skip link, actual direction keys, native menu/Escape focus, touch taps and reduced-motion mode (zero animations).

The state/copy/component inventories preserve server authority versus browser drawing, points versus chapitas, continuing competitive time and the distinct pending result/settlement. Empty arena/admission/financial operations are explicitly inapplicable to this already-started fixed participant specimen; meaningful connection/partial/unavailable feedback is included. The result action reaches a real focused same-page pending section; it produces no 404 or fake completed settlement. #69/#74 will reconcile the eventual local result link.

Target acceptance is not applicable to this local-only ticket. Actual Opera/physical tablet/phone, whole-game performance, final connected navigation, independent integration review and whole-package owner acceptance remain separate. Next action: integrate/review this clean task branch on the current specification integration branch; do not merge main, close issues or deploy.
