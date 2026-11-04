# #54 — native key ownership review fix

Follow-up to the unmerged [device controls feature](issue-54.md), source
`79fddd41efc4049e11400ab40be51f8e2e640501`, and independent review of
[ticket #54](https://github.com/loldlm1/juegamuchachon/issues/54).
The original feature and its historical evidence remain intact. The old
uncommitted review fix disappeared with `/tmp`; this is a fresh reproduction.
Worker `worker/spec46-controls-fix` now lives at
`tmp/agent-worktrees/spec46-controls-fix`. Accepted coordinator updates
`39dac12` and `c2c1179` were merged cleanly; both change only execution evidence.
Immutable review baseline remains `fca48744c6aab723843178d94300b40856eb6285`.

Owner-selected hybrid execution authorizes ordinary task commits, local
integration and task pushes. The coordinator owns the shared execution record,
GitHub updates and independent integration. No main merge, release, deployment,
SMTP, real cash or target acceptance is included.

## Behavior and ECC evidence

`ecc:tdd-workflow` is the sole implementation cycle, explicitly replacing
delegated Matt TDD; no additional checkpoint series was selected. Native button
Space and Enter now own separate held activations, independent of the desktop
binding, mouse and pointer. Native keydown prevents document mapping; keyup
continues to the document so a key pressed outside the button is released even
after focus moves inside. Native activation retains the browser's key semantics,
including numpad Enter; physical `Enter` and `NumpadEnter` have separate hold
ownership. Existing reset boundaries clear every owner.

The production change is confined to `assets/js/snake/controls.ts`; no input
framework, dependency, backend rule, timeout, game release or authority field
changed. The private browser harness adds only the exact owned database name to
the existing nine-food geometry guard, preserving total food `20N`. It retains
the ordinary authenticated opponent North setup packet and checks paid boost
using a server snapshot with `boosting=true` and positive remaining mass below
nine. No state, score, outcome or startup-clock override is added.

| Guarantee | Actual RED | Actual GREEN |
| --- | --- | --- |
| Desktop W and native Enter retain independent holds in either release order | Focused controls target **4/7 passed**; releasing Enter incorrectly produced `boost=false` while W remained down | Same target **7/7 passed** |
| Native Space and Enter overlap independently, including pointer overlap | Same runtime target failed when the first native key/pointer released | Same target passed both release orders |
| Native Space activates the button regardless of Space steering/boost remapping | Bubbling event turned heading to `-0.3000000000000007` instead of `0` with Space mapped left | All three mapping positions pass with heading `0` |
| A key released after focus moves inside stops its original steering; blur/reset/reconfigure/dispose clear simultaneous sources | Passing guard cases ran in the same RED target | All guards remain GREEN |
| Numpad Enter retains native activation and independent main/numpad Enter holds | Coordinator review found the new code-based allowlist excluded prior numpad activation; focused test **0/1** with no activation | Native key semantics restored while retaining separate physical owners; same focused test **1/1** |

The Node fixture uses actual `EventTarget` listeners and cancelable `Event`
objects with a small DOM-parent propagation shim; it preserves the original
target and honors `stopPropagation`. This makes the propagation defect execute
at runtime rather than testing implementation text.

Node 24.16.0 detected npm from `package.json`/lockfile; the actual client runner
is Node's native test runner. Commands and persistent raw logs are under
`/home/loldlm/.codex/tmp/juegamuchachon-spec46/`:

- `node --test assets/js/snake/controls.test.ts`: intended RED **4/7**, then
  GREEN **7/7** (`controls-review-red.log`, `controls-review-green.log`).
- `node --test --test-name-pattern='native numpad Enter' assets/js/snake/controls.test.ts`:
  intended RED **0/1**, then GREEN **1/1** (`controls-review-numpad-red.log`,
  `controls-review-numpad-green.log`).
- `node --test --experimental-test-coverage assets/js/browser_storage.test.ts assets/js/snake/*.test.ts`:
  final **59/59**, **95.19% lines / 93.13% branches / 88.43% functions**; controls
  **98.56% lines** (`controls-review-node-final.log`). Preferences, settings and the
  guarded LiveView storage adapter remain 100% lines; inherited mount remains
  67.57%; controls' native joystick arrow callback remains outside Node line
  coverage. Browser execution is not combined into an invented percentage.
- Development and test `bin/mix-local compile --warnings-as-errors`, project
  `format --check-formatted`, changed TypeScript `node --check` and
  `git diff --check`: passed. No standalone semantic TypeScript checker or
  linter is configured; bundling/syntax are not semantic type checking.

## Browser verification frontier

Owned browser database `juegamuchachon_e2e_spec46_controls_fix`, port `4164`,
fake mail and `E2E_SNAKE_PREVIEW=1`; `BASE_URL` unset. Each run uses this worker's
private dependencies/build and `.env.dev`; development was warmed before the
browser and no source edit/development compile runs during it.

The retained full controls journey now adds real native W/Enter and Space/Enter
overlap, Space remapping via the lobby, stable heading during native activation,
and release after focus moves inside. The first run reached all those new native
activation checks, then failed my new release assertion because it incorrectly
waited for several duplicate idle packets. Production transport deliberately
deduplicates unchanged `boost=false` input. This failed attempt is preserved in
`controls-review-browser1.log`, not counted as acceptance. The assertion now
observes advancing real server snapshots and verifies that further turning
commands stop. A second startup was intentionally interrupted (exit 130) to
leave the runtime sibling's measured timing window quiet; no browser result is
claimed for `controls-review-browser2.log`.

Corrected run `controls-review-browser3.log` passed **1/1**, 2.0m execution /
3.0m including owned harness (exit 0). It retains all original desktop/phone,
paid boost, default/remapped inputs, layout, storage, fallback, cancellation,
bounded command and ordinary settlement checks, plus the new ownership and
focus-moved release checks. It preceded the coordinator's numpad compatibility
finding; the final browser adds native numpad activation and both release orders
for overlapping main/numpad Enter.

Final numpad-inclusive `controls-review-browser-final.log` passed **1/1**, 1.9m
execution / 2.7m including owned harness (exit 0), with no page errors. Actual
command: `env -u BASE_URL E2E_DATABASE=juegamuchachon_e2e_spec46_controls_fix E2E_PORT=4164 E2E_SNAKE_PREVIEW=1 MAIL_DRIVER=fake npm run test:e2e -- test/e2e/snake_controls.spec.ts`
using Node 24.16.0 and `ERL_FLAGS='+S 4:4'`.

The retained authenticated boost/Channel/reconnect public focus passed
**22/22**, seed `54011`, 28.8s, exit 0 (`controls-review-public22.log`):
`MIX_TEST_PARTITION=spec46_controls_fix_resume bin/mix-local test test/juegamuchachon_web/snake_boost_journey_test.exs test/juegamuchachon_web/game_transport_test.exs test/juegamuchachon_web/snake_reconnect_journey_test.exs --seed 54011`
with `ERL_FLAGS='+S 4:4'`. The existing esbuild/Tailwind build passed in the
final owned harness. Final syntax and whitespace checks passed after the
numpad change. Accepted integration `c2c1179` remains the current source base;
its evidence-only changes do not alter these validation targets.

Security/diff review found no new secret, injection, network operation,
credential handling or authoritative preference field. Native input still
supplies only normalized heading and held boost through the existing bounded
transport; authority, sequence validation and money remain on their existing
boundaries. No dependency changed.

The next action is fresh independent review/integration of the clean committed
branch. The separate N12 runtime
catch-up blocker, combined whole-spec review and real twelve-player target
acceptance remain outstanding; client checks cannot resolve them. No full
unchanged backend rerun or target action is claimed for this client-only fix.
