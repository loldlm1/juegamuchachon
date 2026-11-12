# Ticket #67 — rooms and lobby evidence

Status: local implementation and required focused verification complete; ready for independent integration review. The coordinator owns integration, shared GitHub updates and final specification acceptance; this record does not claim a main merge, issue closure, release or deployment.

Scope: [approved ticket](../../tickets/visual-identity-package/03-rooms-and-lobby.md), [specification #64](../../specs/visual-identity-package.md), and [shared execution record](../spec-64.md). Worker: `worker/spec64-67-rooms`, isolated from integration `spec/64-visual-identity` at `45ece4f`. Immutable review baseline remains `main@5dd1a6a0cfeb3efeb1784bfbbf9417a3796f0d00`. The owner's explicit implement-spec invocation authorizes routine task commits/local integration; no extra RED/GREEN checkpoint commits were opted in.

The accepted #65 identity is reused in [rooms.html](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/rooms.html), [rooms.css](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/rooms.css) and [rooms.js](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/rooms.js). The confirmed-account catalog action now reaches room review; signed-out/unverified account explanations remain truthful. The standalone page explicitly selects synthetic confirmed-account data; it does not authenticate or bypass application access rules. Canonical copy/state/component/asset records have labeled #67 extensions. No application routes, backend, game release, admission, mail, real account, financial rules or dependency files are changed.

## Behavior and source reconciliation

The available example starts with zero occupants; reserving produces one connected participant, below the two-person minimum. An independently selected countdown fixture has two connected participants, one of whom remains not ready. Own Listo alone therefore does not invent an automatic start. Started, cancelled and released moments are explicitly independent reviewer fixtures; the running-game destination is pending #68. There is no participant control to cancel/annul a started match.

Source review: `lib/juegamuchachon_web/live/rooms_live.ex:331–437`, `lib/juegamuchachon/rooms.ex:790–900,946–985`, `lib/juegamuchachon_web/components/game_components.ex:28–118`, `SnakeSteeringProfile`, `SnakeConfiguredProfile`, `SnakeAdaptiveProfile`, glossary and ADRs 0008/0010/0011. Terms preserve the first-connection 30-second limit, last-connected-tab behavior before start, minimum-connected 180-second deadline, early start if full/all ready, no deadline extension for arrivals, reset below minimum, and no Listo requirement at deadline. After start, time continues, the roster is fixed and disconnecting does not automatically release/refund.

The accounting fixture is consistent: before selection/reservation 500 available/0 reserved; held 400/100; started 400/0 plus 100 committed to the bote; released before start 500/0. Release is neither a prize nor a refund of a committed entrada. Commission 15% applies to the actual bote at completed settlement, once. A full refund after annulment of a started match is explained, not supplied as a convenient mock participant action.

Actual source arithmetic invocation, without starting the application or database:

```sh
elixir -r lib/juegamuchachon/games/snake_adaptive_profile.ex -e 'for n <- 2..4, do: IO.inspect({n,Juegamuchachon.Games.SnakeAdaptiveProfile.schedule(%{"entry_minor" => 10000,"fee_basis_points" => 1500,"precision_minor" => 100},n)})'
```

The source returns minor-unit awards `{2,[12000,5000]}`, `{3,[12100,8600,4800]}`, `{4,[12200,9800,7500,4500]}`. Converted to chapitas: 120/50 with 30 commission ; 121/86/48 with 45 ; 122/98/75/45 with 60. The rows sum with commission to 200/300/400 respectively. The standalone module load prints expected undefined-call warnings for other profile methods not loaded/invoked by this focused schedule evaluation; no application test result is inferred from it.

## TDD and browser evidence

`ecc:tdd-workflow` is the sole implementation/test cycle, explicitly replacing implement-spec's delegated Matt TDD call. Applicable `ecc:e2e-testing` and `ecc:verification-loop` guidance were read. Actual runner: npm 11.13.0 from the project manifest/lock and ECC detector; locked Playwright 1.64.1 / Chromium 156.0.8078.4. No dependencies were installed. The worker uses an ignored symlink to the existing project node_modules.

Initial intended RED:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4189 npm run test:e2e -- test/e2e/identity_rooms.spec.ts --project=chromium -g 'confirmed catalog' --timeout=15000
```

Result: 1 failed in 7.3s. A valid catalog loaded, reviewer selected the confirmed account and clicked existing Ver juego/Ver salas actions; the expected “Escoge tu sala” heading was missing because the old action only opened bounded information. The test compiled and executed; this was a missing observable navigation behavior, not a missing HTML/server/dependency. An earlier incorrect exact-label locator was corrected before counting RED.

A second focused source-fidelity RED asserted the real four-player schedule: expected `122 / 98 / 75 / 45`, received draft `122 / 99 / 74 / 45` in the visible table; 1 failed in 11.6s. The static fixture was corrected to the actual allocation result, not to a new finance formula. Disclosure and hidden-summary locator corrections are harness fixes, not additional behavioral RED claims. Transient broad process-group termination/overlapping trace-output failures were discarded; final validation owns a short-lived server subprocess and a unique output directory.

Tests require both `IDENTITY_REVIEW=1` and `BASE_URL`; the existing config then bypasses Phoenix/PostgreSQL. Without the flag, the focused room suite actually reported 11 skipped. With the flag and no BASE_URL, it fails explicitly before application startup. Browser coverage is measured from raw V8 function/block ranges, never claimed as line/branch/byte coverage; CSS, art, SVG, fonts and docs have no manufactured percentage.

Final GREEN after merging current integration `332d81356f0a5aa3e6e71c85c8c963112cd4509a` into the worker by fast-forward:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4189 IDENTITY_ROOMS_EVIDENCE_DIR=design/identity/evidence/rooms IDENTITY_EVIDENCE_DIR=tmp/spec64-67-catalog-regression npm run test:e2e -- test/e2e/identity_rooms.spec.ts test/e2e/identity_catalog.spec.ts --project=chromium --timeout=30000 --output=tmp/spec64-67-browser-complete
```

**22 passed, zero failed/skipped, 3.1 minutes**. The finite validation launcher started at 2026-11-05 14:42:29 UTC (retained launch-artifact timestamp) and wrote its completion at 14:45:39 UTC; measured monotonic elapsed 190.21 seconds, exit 0. It launched the loopback Python server as its own child and stopped exactly that child on completion; port 4189 was confirmed closed afterward. [Machine-readable validation](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/rooms/validation.json) records the command, versions and exact timestamps. A finite detached process group avoided the host's foreground-session termination; no watcher or new repository runner was added.

One earlier combined foreground run completed 21/22 with the only failure caused by an existing catalog hashchange test race: A practicar resolved the soon-to-be-hidden old catalog button before the detail view appeared. The test now awaits the visible Culebreo heading, matching the other journeys; the final combined run passes. The earlier tool-managed passes also experienced exit143/SIGTERM (one after 9 passing room tests, one after 14 passing combined tests); reliable absolute start/end times were not retained by the exec tool and are not fabricated. Those incomplete/overlapping trace attempts do not count as behavioral RED or final evidence.

| Guarantee | Actual test / evidence | Result |
| --- | --- | --- |
| Confirmed catalog → room list → conditions without hold | `identity_rooms.spec.ts`, confirmed catalog journey | PASS; 500/0 remains unchanged through selection. |
| Full/unavailable condition review, disabled reserve and supported return | Full/unavailable room journey | PASS. |
| Reservation, waiting, own Listo toggle, fixed countdown and pre-start release | Reservation/readiness/release journey | PASS; 500/0 →400/100 →500/0. |
| Started/rejoin vs pre-start cancellation | Started/rejoin/cancellation journey | PASS; 400/0 plus100 committed; no release control after start;native dialog Escape restores focus. |
| Empty/loading/error/partial/recovered lists and known failed reservation | Local-recovery journey | PASS;failed example preserves 500/0, successful retry holds 100. |
| Same-origin GET-only assets/font and zero browser/request/HTTP errors | Local-effects journey | PASS;all images decode and local Montserrat loads. |
| 320×812,390×844,844×390,1280×800; long names, skip/focus, 44px targets, overflow, contrast and reduced motion | Four room layout journeys | Four PASS;24 real screenshots plus 20 per-state contrast records. |
| Catalog behavior remains intact with truthful signed-out/unverified gating | Existing `identity_catalog.spec.ts` | 11 PASS;confirmed room destination covered in the room suite. |
| Measured executable demonstration coverage | Raw [rooms coverage](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/rooms/coverage.json) | 73/74 nested V8 function/block ranges, 98.65%; 25/25 functions. |

The single unexecuted range in this dedicated coverage session is the long participant-name alternative. The viewport journeys separately execute that visible long-name state; the coverage session toggles long content while still in the room list. The catalog regression's separate current coverage session measured 55/57 ranges, 96.49%, 18/18 functions; its cross-document confirmed room branch is tested by the room journey rather than mislabeled as persistent catalog coverage. The 80% target is met for each executable specimen. Prior #65 coverage/art evidence is preserved as its historical result, not overwritten.

Review refined the player-facing headings to “Condiciones de esta sala” and plain entrada/commission/duration labels, explaining preserved conditions in supporting copy. Technical source/version provenance moved to reviewer controls. Final GREEN and captures include those refinements. No additional mechanic, illustration generation or dependency was needed.

## Rendered review and applicable verification

Actual captures inspected include [normal desktop room list](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/rooms/normal-list-1280x800.png), [long narrow conditions](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/rooms/before-320x812.png), [portrait countdown/roster](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/rooms/countdown-390x844.png), [landscape started/rejoin](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/rooms/started-844x390.png) and [desktop cancellation](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/rooms/cancelled-1280x800.png). Room and participant labels wrap; terms remain readable through intended vertical scrolling; no horizontal overflow/cropped controls were found. Status text, numbered badges and own-player labels carry meaning independently of color. The reused cover keeps the snake's face visible, and the accepted mascot keeps its original silhouette.

Across 112 sampled state/viewport text pairs, contrast ranged 9.84:1–18.22:1. A separate actual keyboard-modality probe measured focus 13.55:1 with 3px width and secondary-control border 3.31:1; [computed colors and values](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/rooms/nontext-contrast.json) are retained. The first exploratory probe used pointer modality and was corrected to measure keyboard focus; it was not a product defect or behavioral RED. Reduced-motion screenshots have no decorative animation.

Applicable ECC verification: JavaScript `node --check` for rooms/catalog PASS; existing Playwright transpilation/browser execution PASS; `git diff --check` PASS. No standalone bundle build/type/lint script exists, so nonexistent npm scripts and unrelated application/database suites were not invented. Every #67 inventory path resolves; all 19 prior canonical asset byte counts/SHA256 hashes remain unchanged. Scoped source/security review found no unexpected request/persistence/credential/payment machinery; fixed inline SVG markup uses only source-controlled constants, and displayed names use `textContent`. No secret values were accessed or recorded. The root coordinator's preliminary source read found no blocker; independent merger review remains the next gate.

## Limits and next action

This is a local design specimen, not a working room/game client. Chromium layout screenshots do not prove Opera/physical-device behavior, server timing/concurrency, live reservation or target acceptance. New room composition awaits the selected package's review; accepted source art is reused without alteration. Competition destination remains explicitly pending #68. No backend/application test or deployment is required for this isolated slice. Local target acceptance is not applicable; later package/device acceptance remains separate. Next action: independently review/integrate this scoped branch, preserving the parallel #66 canonical-doc and practice changes, then continue the selected specification on its existing PR.
