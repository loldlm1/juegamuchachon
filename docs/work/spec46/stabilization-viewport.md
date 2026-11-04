# Stabilization: desktop/mobile viewport, controls and performance indicator

Primary worker branch `worker/spec46-stabilization-viewport`, based on approved
`7c679d2`, merged current integration documentation tip `a743322` before final
checks. Immutable review baseline remains `fca48744c6aab723843178d94300b40856eb6285`.
The approved same-PR amendment includes desktop as well as mobile and both
competitive play and browser-local Práctica. ECC TDD and browser guidance were
read/applied; no additional checkpoint commits or dependency additions.

## Result and interfaces

- Gameplay uses the available browser viewport with compact score/time/status,
  native menu for rules/roster/fallback direction buttons, and overlaid tactile
  controls preserving handedness/boost placement. Ordinary application pages
  retain their layout/navigation. Terminal competition opens the result menu;
  Práctica retains start/reset/exit and its local control editor.
- Uniform drawing/input geometry adapts to portrait/landscape, resize and DPR.
  A saved `own-follow-520` camera uses 520 world units on the short side; legacy
  cameras retain an 880-unit horizontal span, including arena-fit preview
  steering. Backing pixels are capped at 2,000,000 and requested DPR at 2.
  `data-camera-scale` exposes backing pixels/world unit; `data-camera-css-scale`
  exposes CSS pixels/world unit; existing camera-x/y expose the followed origin.
  Off-host visible-response probes must use these actual scales rather than
  hardcoded 880 square assumptions. No acceptance helper changed in this slice.
- Immersive mouse aiming now retains the screen position and maps it against
  the current followed head. A stationary pointer no longer makes the snake
  orbit a stale fixed world target. This is separate from the still-unproven
  staging attachment failure.
- New 0.2.0 keyboard input bounds desired heading lead to 0.5 rad relative to the
  authoritative head; releasing the final direction key clears that lead by
  queuing the current authoritative heading. This prevents slow large snakes
  from accumulating an angle past π and reversing a held direction. Legacy
  keyboard behavior remains unchanged.
- `performance.ts` counts completed visible game draws, updates approximately
  once/second and samples real Phoenix heartbeat round trips at most once per
  five seconds while connected/visible. It ignores Phoenix's wall-clock RTT
  argument and uses its own `performance.now()` send/callback interval.
  At most one unanswered/throwing probe remains pending on a connection;
  disconnect epochs and disposal reject old callbacks. Stale/unavailable RTT
  displays `— ms`; Práctica displays `Local` without network probes. Visibility,
  reset, terminal and page disposal cleanly reset/release measurement resources.
- Current catalog headings use the actual catalog release; saved game/rule
  headings use their saved release. The new steering rules have their own
  description while previous saved instructions retain their interpretation.
  The new adapter mount allowlist includes `snake-configured-steering-v1`.

## Actual RED/GREEN

- New camera tests against the original renderer: **3 failed**, including
  missing successful-draw signal and square backing geometry; smallest shared
  camera/draw change made them GREEN. Stationary-pointer regression separately
  failed after the followed head passed the stale world target, then passed
  using screen-relative immersive aim. An explicit legacy 880 projection case
  passes alongside portrait/landscape, resize, DPR/pixel-budget and no-context
  cases.
- Initial HUD API test failed because the new module did not exist; this was
  feature absence, not a test-runner failure. After implementation, separate
  visibility/reset and throwing-probe bounds regressions produced **2 actual
  assertion failures** before their fixes; all 8 HUD tests now pass.
- Slow-authoritative-head held-key tests for both directions were **2 failed**
  on opposite-direction wrapping before the 0.2 bounded-lead/release change,
  then **2 passed**, including crossings of ±π and release behavior.
- New saved-release rendering test failed because the 0.2 instructions still
  claimed 0.1/previous-version rules; dynamic release/steering instructions made
  the test pass while preserving 0.1 labels and camera geometry.
- The real browser viewport regression against the four original layout files
  failed at the desktop canvas position (**x280 instead of x0**). New geometry
  code was present but unused by that baseline markup. The first immersive
  browser attempt reached running before the worker's first draw and asserted
  its backing size too early; the test now waits for actual camera-scale
  publication, retaining all geometry/overflow/control bounds unchanged.
  The resulting real viewport journey passed, then the final combined browser
  run below passed with all subsequent source changes.

## Actual checks

- `node --test --experimental-test-coverage --test-coverage-include='assets/js/snake/{render,performance,controls,index,practice}.ts' assets/js/snake/*.test.ts`:
  **96 passed**, 0 failed/skipped; scoped lines **92.04%**, branches **86.43%**,
  functions **81.91%**. Renderer and performance module lines **100%**;
  performance branches **98.46%**. Existing mount success lines in `index.ts`
  remain partly outside Node coverage (66.67% module lines); the actual browser
  journeys exercise them separately, without inventing a combined percentage.
- Real local Chromium command with `ERL_FLAGS='+S 2:2' E2E_SNAKE_PREVIEW=1
  E2E_DATABASE=juegamuchachon_e2e_stabilization_viewport E2E_PORT=4023`:
  `npm run test:e2e -- test/e2e/snake_viewport.spec.ts test/e2e/snake_practice.spec.ts`
  **4 passed**, 2.7 minutes total. Actual desktop 1280×800 and touch 390×844/
  844×390 cover both competitive and local modes, portrait/landscape resize,
  visible measured FPS/RTT versus Local, native controls, preferences,
  reset/exit/completion/error recovery, no practice game/financial traffic and
  unchanged practice balances. The viewport competitive scenario itself took
  57.1 seconds and used ordinary authenticated two-player admission/input.
- Earlier focused PostgreSQL-backed duel/practice/contact journeys: **23 passed**,
  68.9 seconds; unchanged twelve-player contact catch-up **4.932847s** under its
  existing 5s caller. Final rendering/catalog checks: **10 passed**, 4.5 seconds.
  No new whole-backend coverage/run is claimed by this worker.
- Actual compile with warnings as errors, scoped Elixir/HEEx format check,
  JavaScript syntax and `git diff --check` all exited 0. No semantic TypeScript
  checker/linter is configured. Private dependency sources were copied from
  the earlier approved Ecto 3.14.3 patch worktree; root's stale 3.14.2 source
  checkout was not modified. Isolated build directory and test partition
  `_stabilization_viewport` kept other workers' database/build state separate.

## Provenance and remaining work

The genuine browser engine above is the pre-mechanics-merge 0.1.0 contact game,
with new viewport/HUD code and legacy 880 camera. The 520 geometry and 0.2 held-key
behavior have focused tests; a combined actual 0.2 engine/browser proof belongs
to independent integration after the mechanics slice merges. The independent
merger can use the explicitly permitted fresh local database
`juegamuchachon_e2e_stabilization_viewport_merge`.

Existing browser fallback-direction actions were updated to open/close the
native menu; their game/financial assertions were not relaxed. New viewport
accounts and room were scoped-cleaned by the journey; all owned browser/server
processes finished and port 4023 has no listener. Only local test databases and
ignored build products remain. PNGs under `/tmp/spec46-stabilization-*.png` contain
only owned synthetic game views; raw validation logs under `/tmp/spec46-*.log`
are local evidence, not committed payloads.

No SSH, staging account/credential access, deployment, production, SMTP, cash,
main merge or shared issue/PR/canonical execution-record mutation occurred.
Staging N12 remains unresolved; this slice supplies no target-capacity or
formal 60-FPS claim. Future diagnostics work may use the HUD/camera seams, and
off-host acceptance needs aspect-correct pointer and pixel mappings.

## Independent review follow-up: hidden-tab RTT

The independent reviewer reproduced a pending heartbeat sent before hiding the
page whose callback arrived after resuming. The original HUD displayed the
hidden interval as a fresh `30085 ms` network sample. New focused tests produced
**3 intended assertion failures**: resumed-page RTT `30085 ms`, repeated
visibility/reset RTT `40085 ms`, and explicit-reset RTT `5085 ms`.

The fix invalidates a sample generation at the actual document visibility event
and at explicit reset (with a frame-transition fallback). It retains the one
pending library callback slot. An obsolete reply releases that slot without
recording a latency; no reply keeps the slot occupied until disconnect or
final disposal. A new wholly visible probe can then report its actual monotonic
round trip. Tests cover replies while hidden and after resuming, repeated
hide/show with no callback, explicit reset, subsequent valid samples and disposal.

Focused HUD verification: **12 passed**, module **100% lines / 98.53% branches /
100% functions**. The repeated full scoped Node command above: **100 passed**,
**92.10% lines / 86.93% branches / 81.91% functions**; all prior coverage gaps
remain explicitly as listed above. RED/GREEN logs are local
`/tmp/spec46-viewport-visibility-review-{red,green}.log`; final Node evidence is
`/tmp/spec46-viewport-review-final-node.log`.

The real viewport browser journey was extended to delay only a genuine Phoenix
heartbeat response while dispatching controlled hidden/visible document events.
It asserts unavailable RTT after the obsolete reply and measured recovery from
the subsequent visible probe, alongside the existing desktop/mobile geometry
checks. The repeated owned browser command for `snake_viewport.spec.ts` passed:
**1 passed**, 1.8 minutes total (journey 1.1 minutes). It uses a real game socket
and deterministic visibility events; it does not claim an actual OS background
or device-suspension measurement. Browser provenance is still pre-A 0.1.0/880.
Log: `/tmp/spec46-viewport-visibility-review-browser.log`. Existing JavaScript
entry syntax and whitespace checks pass; Node's plain CJS `--check` does not
parse the TypeScript sources, which instead passed the actual TypeScript test
runner and browser esbuild. The owned server/browser jobs exited and port 4023
is clear. Current integration tip remains `a743322` and is already in this
worker's ancestry; no unrelated files or shared record were changed.
