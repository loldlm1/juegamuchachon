# #54 — device-local controls

Approved [ticket #54](https://github.com/loldlm1/juegamuchachon/issues/54),
[specification](../../specs/snake-primitive.md), [execution record](../spec-46.md).
Worker `worker/spec46-issue54`, `/tmp/jm-spec46-issue54`, started at accepted
`a6e8a09dce6c428a26b9a80650a0c20e142f934e`; immutable review baseline
`fca48744c6aab723843178d94300b40856eb6285`. Accepted contact integration
`490e19e2a590fcb54fa4000bd19d85db97402e59`, then its record-only successor
`8a77b6834ec43b9339da58e12f88e5e8bdd39269`, were merged by clean fast-forward,
preserving saved readers, stale-reply/terminal cleanup and release `0.1.0`.
After task commit `03c7bfc9cff4136db54a4e033b5ea49b7857f5b6`, the final
coordinator record-only updates through `b2ca6217e13614e124ce027222b1f734404ac12d`
were merged without conflict. They change only `docs/work/spec-46.md`; the
validated production/test source is unchanged.
Owner-selected hybrid execution 2026-11-03 authorizes routine task commits and
local integration. Coordinator owns GitHub; no main merge, release, deployment,
SMTP or cash activation is authorized.

## Behavior and reuse seam

`preferences.ts` validates the bounded version-1 device object at
`juegamuchachon:snake-controls:v1`. Defaults: physical ArrowLeft / ArrowRight /
Space, primary mouse-button boost over the Arena, left touch joystick and lower
boost on its opposite side. Rebinding accepts three distinct physical letter,
digit, arrow or Space keys; mouse boost can use primary, middle, secondary or
keyboard only. Touch choices are joystick hand and upper/lower opposite boost
placement. No account synchronization or general layout editor is added.

Missing, malformed, conflicting, extra-field, unknown-version, oversized or
unreadable preferences use fresh defaults. Failed writes reread the actual store:
a readable previous mapping remains displayed and loads in the next game;
unreadable/invalid storage uses defaults. Feedback never claims a failed save
persisted. Shift+Tab remains ordinary navigation. The editor is mounted in the
snake lobby; the running match has no settings editor or shared pause.

`SnakeControls.settings/1` renders native labelled controls using the existing
LiveView `SnakeControlSettings` hook. `settings.ts` also exports
`mountSettings(root) -> cleanup` for #56's Práctica. It makes no account or Channel
request. `controls(root, canvas, own, send, initial?)` is independent of transport
and simulation: `own()` supplies the local actor, `send(angle, boost)` is the only
action seam, and the returned API is `step(seconds)`, `reset()`,
`configure(value)`, `preferences()` and `dispose()`.

Play targets: `#snake-joystick`, optional `#snake-boost` and
`[data-snake-angle]`; help/feedback ids are optional. Root attributes
`data-joystick-hand` and `data-boost-position` choose the fixed CSS layout. #56
can use the adapter against browser-local authority without creating a Channel.
The joystick follows a real local touch vector and owns its pointer; native
buttons and keyboard targets remain accessible. Reconfiguration, blur, page
hiding, resize, touch cancellation, page exit and storage changes release old
held input while retaining ordinary heading. Local preferences cannot change
speed, costs, money, sequence policy or another player's actor.

The Arena and both touch controls fit together at 390×844, with the supplementary
roster/cardinal buttons below. The existing prize table contains its own
horizontal scroll so it cannot expand the phone document/visual viewport.
Spanish help follows the actual mappings. No dependencies or game rules changed.

Browser denial of `window.localStorage` exposed an existing LiveView bootstrap
read before the editor could mount. `browser_storage.ts` provides only the
installed LiveView's documented three-method storage interface with a guarded
page-memory fallback. Search-first used local primary source:
`deps/phoenix_live_view/assets/js/phoenix_live_view/live_socket.ts` lines 150–175,
391 and `browser.ts` lines 6–19. The documented option/example accepts
get/set/remove methods; the adapter changes no dependency or authentication.
Preferences keep direct guarded access and truthful persistence feedback.

## ECC RED/GREEN and actual checks

`ecc:tdd-workflow` is the sole implementation cycle, replacing delegated Matt
TDD. No extra checkpoint series selected. ECC browser, security, verification,
search-first and relevant accessibility guidance were applied.

| Guarantee | Actual RED | GREEN / evidence |
| --- | --- | --- |
| Physical remapping, pointer ownership, fixed layout, cancellation | `controls.test.ts`: **0/2 passed**, remapped W ignored and hand attribute absent | Controls and retained client targets pass; `/tmp/jm-spec46-54-controls-red.log` |
| Strict device persistence/fallback | New tests referenced the missing preference implementation (intended missing-module RED) | Preference tests 100% measured lines/branches/functions; `/tmp/jm-spec46-54-red.log` |
| Readable old mapping after write quota | Settings **3/4 passed**, failed overwrite displayed Space instead of persisted W | Reread persisted state; actual browser verifies W after failed B and a fresh game; `/tmp/jm-spec46-54-quota-red.log` |
| Shift+Tab navigation | New modifier test failed because Shift was captured/prevented; combined settings **3/5 passed** | Modifier-only keys pass through; direct tests and native browser verify focus/value; `/tmp/jm-spec46-54-navigation-red.log` |
| Whole app boot without local storage | Real browser reached unavailable-storage lobby, then LiveSocket getter failure prevented connection; new storage target missing implementation | Minimal documented guarded adapter plus native lobby/editor/game fallback; `/tmp/jm-spec46-54-bootstrap-red.log` |

Node 24.16.0:
`node --test --experimental-test-coverage assets/js/browser_storage.test.ts assets/js/snake/*.test.ts`
passed **53/53**, **94.58% lines / 92.27% branches / 86.78% functions**.
New preference/editor/framework-storage modules: 100% lines. Controls: 96.27%;
inherited mount: 67.57%. `/tmp/jm-spec46-54-final-node.log`. Browser execution
is not combined into an invented coverage percentage; defensive mount and some
native button callbacks remain outside Node coverage.

Retained authenticated boost/Channel/reconnect focus: **22 passed**, seed
`54001`, 22.7s (`/tmp/jm-spec46-54-public.log`). Post-contact focus was
**29/30 passed**, seed `54002`, 71.4s
(`/tmp/jm-spec46-54-contact-public.log`): existing twelve-player deadline catch-up
returned `{:error, :unavailable}` during concurrent browser/assets work.
The unchanged exact generated location rerun, without that contender, was
**3 passed, 5 excluded**, seed `54003`, 22.9s
(`/tmp/jm-spec46-54-contact-recheck.log`); 2/3/12 generated cases share line 47.
Twelve-player catch-up took **4,389,683 μs** against the existing five-second call
budget. This is a narrow full-catch-up margin, not a client frame or production
result. The pass does not erase the failure. The coordinator subsequently
reported the same timeout in #58's full run without an image build and assigned
a separate original-scope runtime work-cost fix. That follow-up blocks assembled
readiness and requires fresh full/staging reassessment. This ticket changes no
runtime or timeout policy.

Genuine guarded Playwright `snake_controls.spec.ts` completed **1 passed**,
1.4m execution / 2.3m including owned harness, exit 0
(`/tmp/jm-spec46-54-browser10.log`). It exercised actual discovery, funding,
quoted admission/readiness, paid authoritative boost after naturally earned
food, default/remapped desktop keys/mouse buttons, both actual CDP touch joystick
layouts, boost press/end/cancel, complete Arena+both-control viewport checks,
persistence, conflicts, Shift+Tab, blur/resize/reload/storage-event release,
malformed/conflicting/extra-authority storage fallback, fully denied storage,
readable W with failed write retaining W in a fresh game, exact bounded command
shape and ordinary saved deadline/settlement with 100 Entrada and 15% fee.
No page errors. The private existing 9-food layout was extended only to the
owned #54 database; total 20N food remains unchanged and pickups/costs are real.

Earlier browser attempts were failed evidence, not acceptance: native phone
reservation exposed late prize-table overflow (390×844 became layout 520×1126,
visual height 844, offsetTop 282, scale 1). The owned viewport screenshot and
hit-test geometry identified it; no force-click/emulation removal was used.
Current contact also correctly consumed the startup earned mass in collisions
before several slow two-UI loads reached their boost assertion. The passing
journey begins the real desktop held action promptly and checks a server
boosting snapshot with positive remaining mass below the nine earned points;
a collision-only score loss cannot satisfy it. Final setup stabilization adds
one ordinary authenticated opponent North command through the public game
WebSocket before full game UI loading; no clock, mass or outcome override and
no production bot is introduced. Native controls still supply all tested actions.

Final stabilized browser **1 passed**, 1.1m execution / 1.9m owned harness,
exit 0 (`/tmp/jm-spec46-54-browser-final.log`), after the ordinary opponent
steering setup. Both phone/desktop native controls and the unavailable/quota
bootstrap paths still pass. Development/test warnings-as-errors compilation,
project formatter, Node syntax checks and Git whitespace checks passed. The
existing esbuild/Tailwind asset build passed in the final owned browser harness.
No standalone TypeScript typecheck/lint runner exists; successful bundling and
Node syntax are not represented as semantic type checking. Security/diff review
found no new secret, injection, network operation or authoritative preference
field in production controls/settings/storage code. A final prose correction
removed an accidental Spanish article; it changes no behavior.
Whole backend coverage is not rerun for this presentation/input-only slice;
accepted #53's 691/90.33% is retained prior evidence, not a new #54 measurement.
No staging, real twelve-player performance acceptance or full primitive readiness
is claimed. Next: coordinator independently reviews this committed task,
with runtime catch-up remediation owned separately.
