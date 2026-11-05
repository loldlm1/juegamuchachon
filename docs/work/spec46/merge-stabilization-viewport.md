# Independent review: stabilization viewport and HUD

Review branch `worker/spec46-merge-stabilization-viewport` started at integration
`a74332243e476ce5c60aa37564eb78f0ce499ac2`; immutable overall review baseline remains
`fca48744c6aab723843178d94300b40856eb6285`. The approved amendment and desktop
coverage are recorded in `stabilization-amendment.md`. ECC verification, browser
and security guidance were applied. This evidence does not claim staging
acceptance, deployment, formal 60-FPS acceptance or twelve-player capacity.

Primary viewport/HUD `7095de3c8fd23cd6b667d35759db093ab2528f21` was normally
merged as `4fa9a21df06d960f7d2480ab7fe2a01eb5960ddf`. The reviewer checked uniform
camera/input coordinates, bounded backing pixels, old saved camera behavior,
desktop/mouse/keyboard and mobile control ownership, 0.2 held-key heading lead,
native menu/result navigation, label provenance and lifecycle cleanup. No new
dependency or financial/authentication behavior is introduced by this slice.

## Finding and independent closure

One P2 finding: a heartbeat sent before a hidden interval and answered after
resuming appeared as a fresh `30085 ms` sample. The reviewer reproduced that
actual value using the real HUD API with deterministic visibility events and
clock. The primary added three intended failing assertions and fixed sample
generation in `97cb0fc904a1b673b488010004e7892d8712fd96`; it was normally merged
here as `583f06f`.

Independent source review confirms reset/visibility invalidates the sample
without freeing the unanswered library callback slot. An obsolete reply clears
that slot before rejecting its measurement. Connection epochs and final disposal
still reject obsolete callbacks. Focused `node --test
assets/js/snake/performance.test.ts`: **12 passed**, covering hidden/resumed
replies, repeated transitions and explicit resets without callback accumulation,
valid subsequent probes and disposal. There are no remaining review findings
from the source review. The real combined browser case also passed obsolete
heartbeat rejection and recovery, as described below.

## Executed local checks before mechanics integration

- `node --test --experimental-test-coverage
  --test-coverage-include='assets/js/snake/{render,performance,controls,index,practice}.ts'
  --test-coverage-lines=80 --test-coverage-branches=80
  --test-coverage-functions=80 assets/js/snake/*.test.ts`: **100 passed**, no
  failed/skipped; **92.10% lines, 86.93% branches, 81.91% functions**. Renderer
  and HUD module lines are 100%. `index.ts` mount-success lines remain partly
  outside Node coverage (66.67% module lines); browser journeys exercise the
  mount separately, without claiming a combined percentage.
- `ERL_FLAGS='+S 2:2' MIX_ENV=dev bin/mix-local compile --force
  --warnings-as-errors`: exit 0, 137 application files compiled. This worktree
  has its own copied dependency/build directories and verified Ecto 3.14.3;
  root's stale Ecto dependency checkout and other workers' builds are untouched.
- `node --check assets/js/game.js`, scoped Elixir/HEEx
  `bin/mix-local format --check-formatted`, and `git diff a743322 --check`: exit 0.
  No separate semantic TypeScript checker/linter is configured; actual Node
  TypeScript tests and browser esbuild validate their execution/build paths.

## Combined current-engine proof

Accepted mechanics integration `248965e126c9d90a52c2d60b77d184ca73fdc2b8` was
normally merged as `d952a4ac05fa193800ac4066051a2646d9f48039`. The combined
Node command above then passed **107 tests**, no failed/skipped, at
**92.10% lines / 86.93% branches / 81.91% functions** for the scoped viewport
modules. The final repeat after the documentation-only integration merge also
passed **107 tests**, at **92.10% lines / 86.62% branches / 81.91% functions**;
branch coverage varies slightly between executions, remaining above the 80%
gate. This includes the new mechanics/parity client tests as well as B.

`ERL_FLAGS='+S 2:2' E2E_SNAKE_PREVIEW=1
E2E_DATABASE=juegamuchachon_e2e_stabilization_viewport_merge E2E_PORT=4024
npm run test:e2e -- test/e2e/snake_viewport.spec.ts test/e2e/snake_practice.spec.ts`:
**4 passed**, 2.4 minutes total; the viewport case took 55.7 seconds. Assertions
inspect the actual offered 0.2.0 release, configured steering rules/adapter,
520 camera and exact short-side CSS scale. Authenticated competitive and local
Práctica both fill desktop 1280×800 and touch 390×844/844×390 views with bounded
backing pixels, aspect-correct resize and overlaid controls. Real heartbeat RTT,
obsolete hidden-interval sample rejection and subsequent visible recovery pass;
Práctica displays Local. The existing practice tests pass real touch steering,
held boost, remapping/placement, reset/exit/completion/error recovery and native
keyboard actions while retaining no-game/financial-traffic and balance checks.
The reviewer inspected the synthetic desktop/portrait/landscape PNGs; game
release and full-window arena are visible with the compact HUD and controls.
These are local Chromium/device-emulation checks, not physical-device,
OS-suspension, target latency or 60-FPS measurements.

`ERL_FLAGS='+S 2:2' MIX_TEST_PARTITION=_stabilization_viewport_merge MIX_ENV=test
bin/mix-local test test/juegamuchachon_web/snake_viewport_rendering_test.exs
test/juegamuchachon_web/staging_catalog_test.exs`: **10 passed**, 4.5 seconds
after test compilation. Both earlier saved release/camera rendering and current
catalog behavior are covered. No broad backend rerun is claimed by this worker.
The final combined-source `MIX_ENV=dev bin/mix-local compile --force
--warnings-as-errors` also exited 0, compiling 139 application files. Scoped
formatting, entry JavaScript syntax and whitespace checks remained exit 0
after the current integration merge.

The primary's earlier browser evidence remains attributed to its pre-A 0.1.0
engine/880 camera. No profile relabelling, attachment timeout increase or
viewport criterion relaxation is used here. The existing legacy preview
browser received only a current-catalog assertion update to 0.2.0, explicit
saved-match 0.1.0/880 assertions and the exact fresh owned local database
`juegamuchachon_e2e_spec46_49_viewport_merge` in its existing allowlist. Saved
gameplay/result/financial assertions and all timeouts remain unchanged. Its
first real browser run passed every assertion (**1 passed**, 55.7 seconds;
1.8 minutes total) but the outer command reported exit 143 after Playwright's
passing summary. A bounded repeat of the same `npm run test:e2e --
test/e2e/snake.spec.ts` command under the same environment, launched in an owned
subprocess session with an explicit exit receipt, passed **1 test**, 2.0 minutes
total, **exit 0**. The original outer termination cause is unestablished and
that first exit is not recorded as a successful command. The successful repeat
retains steering/input bounds, reconnect sequence, terminal/menu navigation,
exact 120/50 prizes, 15%/30 fee, wallet balances and one settlement operation.

Owned local environment: port 4024 and database
`juegamuchachon_e2e_stabilization_viewport_merge`; no target access or credential
reads. Current integration's documentation-only record tip
`aa43c5073fa7af5da7eff04b17a1694e2180a023` was normally merged as
`4b19b3cedd5cecc48da8ee1dff206e08aaca5af9`; game source is identical to the
combined checks above. Browser/server jobs finished and port 4024 has no
listener. Test-specific viewport/legacy synthetic accounts and rooms were
scoped-cleaned by their fixtures; other practice-test synthetic users remain
only in the isolated local test database. No other database was reset or
removed. Local logs `/tmp/spec46-merge-viewport-*.log`, the explicit repeat exit
receipt and synthetic PNGs are uncommitted evidence, not public payloads.

Review conclusion: **one P2 found and fixed/reverified; zero open findings**.
No product code was silently fixed by this reviewer. Verification-only changes
make current/saved release provenance executable; only this review record is
authored here, while the coordinator owns canonical execution/issue/PR state.
The next permitted action is the coordinator's ordinary local integration of
this accepted slice, followed by remaining diagnostics/release/target gates.
Required staging N12 evidence remains unresolved and is not waived by these
local checks.
