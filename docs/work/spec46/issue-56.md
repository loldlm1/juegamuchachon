# Issue 56 — browser-local Serpientes practice

Worker `worker/spec46-issue56` in persistent `tmp/agent-worktrees/spec46-issue56`.
Immutable parent review baseline remains `fca48744c6aab723843178d94300b40856eb6285`;
implementation began at accepted integration `71ae6e5`, after #53 correction and #54
independent acceptance. Sources: [approved specification](../../specs/snake-primitive.md),
[ticket](../../tickets/snake-primitive/10-browser-local-practice.md), ADR 0004 and the
game integration standard. The existing entire-spec implement/continue authorization
covers this task commit/push; no target operation, release or final merge is authorized.

## Implementation and boundaries

The catalog's existing Serpientes candidate now offers independently gated Práctica.
An existing authenticated account, including an unverified account, may load it.
Both the master and selected game's practice switches guard new pages/downloads;
competition availability is independent. A downloaded run has no remote revocation
claim. The selected `GameSettings` → `SnakeConfiguredProfile.quote/freeze` supplies
release 0.1.0, rules, duration and mechanics without creating a room or offer.

One fixed local bot and one player always fit configured maximums 2–12. The worker
runs at the selected 50 ms simulation tick, posts every 100 ms, caps catch-up at 200
ticks per callback, accepts at most 40 inputs per wall-clock second and monotonically
bounded sequences. The page coalesces input to ten sends/second. Inputs contain only
angle/boost/sequence; no transport, admission, seat, wallet, result or ranking API is
used. The guarded authenticated JavaScript GET is fetched with XHR then run as one
owned Blob. Its build output remains private in `priv/practice/snake-worker.js`.

The local mechanics counterpart preserves equal ordinary speed, turning limit,
20N initial natural food and zero-start N/second replacement issuance, prepaid boost
credit across release/repress, whole held mass, collision-before-food, simultaneous
continuous head contact, old-tail occupancy and new-trail creation domains, relative
retention, half-loss integer drops, finite protection and safe straight/lattice return.
The existing controls/preferences/settings and Canvas renderer are reused.

A run owns one worker/Blob, one animation callback, load/heartbeat and lifetime
watchdogs. Reset, exit, completion, pagehide and ordinary failures release its
resources; settings listeners also leave on pagehide. Stale runs are ignored; invalid,
replayed, oversized and over-rate current messages terminate locally. Bounds are
32768 initial-message characters, 65536 source characters and 180000 received-state characters. No public or admin
score/winner/error override or new completion endpoint was added.

## TDD and verification evidence (2026-11-04)

ECC TDD was the sole cycle; no delegated Matt TDD or extra checkpoint commits.
Raw command logs are under the private persistent context directory
`/home/loldlm/.codex/tmp/juegamuchachon-spec46/issue56/`.
Node is pinned 24.16.0; own copied deps/builds/private `.env.dev`, ERL_FLAGS `+S 4:4`,
backend partition `spec46_56`, browser DB `juegamuchachon_e2e_spec46_56`, port 4056.
The raw `.envrc` was never sourced. Shared CPU-heavy phases were coordinated with #58.
Before the full run, integration `7bf35a9` was merged without conflicts; #58
independent acceptance was still pending, so this integration alone does not claim it.

| Guarantee | Actual RED | Actual GREEN |
| --- | --- | --- |
| Mechanics, worker, local message parser, page lifecycle | New native modules were absent: intended import/compile RED, independently saved in `engine-red`, `worker-red`, `protocol-red`, `page-red` logs. | Focused tests passed before refactor; expanded native suite below. |
| Discovery, unverified eligibility, selected profile, gates, GET guard and durable no-effects | New public journey compiled and ran: **0/5**, absent route/discovery behavior (`backend-red.log`). | **10/10** new plus existing fixture practice tests, seed56056 (`backend-green1.log`). |
| Oversized worker-start message | New boundary test observed `view_state` instead of `error` (`message-bound-red.log`). | **4/4** worker cases after 32768-character guard (`message-bound-green.log`). |
| Existing client behavior plus new practice | Initial combined **74/74**, **95.90%** line coverage. | Refactored/expanded **78/78**, **94.96% lines / 90.83% branches**, engine **98.91% lines / 94.27% branches**, worker85.26%, page86.21%, local parser90% (`client-all-cover4.log`). |

The four saved Elixir scenarios compare **forty frames**: growth, turning prepaid
boost, simultaneous head contact and late retained boundary return. Food order and
signed zero are normalized; bot decisions are disabled for this supplementary
numerical comparison. The backend uses an entropy-seeded `:rand` exsss stream;
local `Math.random` is deliberately independent, so this does not assert RNG/seed
identity. The private generator and fixture remain under `test/support/`; they are
never loaded by ordinary requests. This supplements the real browser journeys.

Failed parity attempts first exposed signed-zero/unordered-food representation and
then fixture replacement randomness; the final fixture uses a full static natural
supply and explicitly normalizes only the two representation details. A formatting
refactor temporarily broke two native test-fixture statement boundaries; these were
setup/refactor failures, not new behavioral RED. They were corrected before the
78/78 run, and all logs are retained. No timeout, assertion, coverage or game/financial
limit was weakened.

Initial build/strict dev compile and `assets.build` passed. The private unminified
worker was 18209 bytes before the final guard/refactor. First genuine browser run:
**2/2** in 1.0 minute (`browser1.log`). Desktop covered catalog launch, saved rebindings,
steering/boost, repeated reset, stale message, ordinary error, invalid input, exit,
no competitive/financial traffic, forged completion404 and unchanged wallet history.
Phone covered native CDP touch steering/boost, right-handed/upper placement and full
finite completion by accelerating only the owned worker clock; every mechanics tick
still executed. Browser failure/trace/screenshot capture uses the existing private
fixture redaction. No final-art/FPS or target performance claim follows.

## Final local verification

- Final native client coverage after the client-only action-key correction: `node --test --experimental-test-coverage assets/js/browser_storage.test.ts assets/js/snake/*.test.ts`: **82/82**, **95.44% lines / 91.15% branches** (`client-native-action-cover.log`). New engine98.91% lines/94.33% branches, worker85.11%, page91.03%, local parser89.80%. Browser-only worker boot/animation and impossible admitted-geometry failure branches remain native-coverage gaps; actual browsers cover boot/animation separately, without combining an invented percentage.
- Final real practice browsers: **3/3**, 1.3 minutes (`browser-final2.log`): desktop preferences/input/reset/exit/failure/stale/forged request/no game HTTP or WebSocket/financial traffic; native phone touch/placement/held impulse and full local completion; blocked storage with truthful default/save feedback and failed-download recovery.
- Existing private fixture browser: **1/1**, 1.0 minute (`browser-fixture.log`), including bounded completion, reset/error/exit/message guards and unchanged wallet history.
- From an absent owned generated worker output, the documented test runner rebuilt it through existing `esbuild snake_practice` in the test alias (~17ms). Final focused new+fixture backend was **10/10** (`backend-final-focused2.log`). The existing competitive reservation remained byte-identical through practice/forged/repeated completion attempts. The first extension lacked the existing runtime-boot fixture and returned `competition_disabled`: setup failure, resolved with `GameFixtures.runtime_setup`, not a product behavioral RED.
- After integration7bf35a9, affected public/capability checks were **12/12** (`backend-combined-focused.log`): six new practice, five existing fixture, one inherited execution-capability. Added checks prove explicit staging capability, production denial and practice availability independent of competitive runtime. No target environment was accessed.
- The committed private numerical generator was rerun against merged mechanics; the **forty-frame** focused parity check passed (`parity-final-generate.log`, `parity-final.log`). No random-stream identity is claimed.
- Strict dev and test compile, whole `mix format --check-formatted`, normal `assets.build` and minified `assets.deploy` passed. Minified private worker10.5KB also passed `node --check`; no semantic TypeScript checker or standalone JS linter is configured. Bundling/type stripping is not semantic type checking.
- Security/diff review: authenticated fixed worker route and existing JavaScript GET/CSRF guard retained; no credentials/account identities in local messages, dynamic SQL/HTML, arbitrary URL loading, game socket, backend completion handler or wallet/ranking write path. No dependency/lockfile, hook, real-mail or deployment authorization changes. Source/whitespace review passed; only the identified owned generated digests/cache manifest were removed before the clean task commit.

The first final browser run passed phone/storage but its new socket observer falsely counted `/phoenix/live_reload/socket/websocket`; the application competitive routes are anchored `/game` (and any root `/socket`). The corrected observer preserves those checks and the full three-browser rerun passed. This was a monitoring setup failure, not game traffic or a weakened competitive assertion.

Full combined backend `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_56 bin/mix-local test --cover --seed 232443`: **718/718**, **90.42% coverage**, exit0, **387.8s suite / 409.79s command** (`backend-full-cover.log`). The unchanged public N12 covered catch-up was **3.743074s** under its original five-second caller. Known helper-loader warning and intentionally exercised mail/ledger/connection-fault logs occurred; no test failed. This covered merged #56+#58 application code at integration7bf35a9 plus this task's frozen backend source. The later native Space correction changes only TS, its native/browser tests and this evidence; no backend/schema/ExUnit source changed after the full run.

## Remaining handoff

Latest accepted integration878c774 (independent #58 acceptance and parent verification record; documentation-only after7bf35a9) was merged without conflicts. Feature commit `8a3e64392364630196ec663598cfcd3c17caaef1` is pushed to `origin/worker/spec46-issue56`. The affected native-keyboard browser/bundle check is complete; no further local implementation check is outstanding. Next action: fresh independent #56 acceptance. Whole-spec #59 staging acceptance remains a separate parent requirement. No staging/production deployment, SMTP activation, target merge or release occurred in this task.


## Final native action-key correction

After the frozen full backend result, source review found default Space steering/
boost handling could prevent native Space activation on the newly combined practice
Reset/Exit/settings buttons. Focused native RED executed the actual shared controls
listeners: default activation was prevented (`false !== true`, `native-action-red.log`).
The small correction leaves native Space ownership with interactive actions while
retaining the existing document keyup release path and the independent boost button's
Space/main Enter/numpad Enter ownership. It also covers Space rebound as either turn
key. All **nine controls tests** and **82 combined client tests** passed. Enter remains
native on ordinary actions. Root confirmed this concrete TS-only correction and
retained the already frozen backend full evidence; no backend rerun was requested.
The genuine native-keyboard practice browser **passed1/1 in46.3s** (`browser-native-action.log`): denied-storage/default truthfulness and download recovery remained usable; native Space Reset created a new worker, Space Exit disposed it, and Enter Start/Exit remained native. Fresh app bundling and `node --check` passed (`native-action-bundle.log`). No backend/code change followed the frozen718/90.42% run other than the explicitly attributed client correction.


Final worker outcome: implementation and all required local checks complete; feature
commit8a3e643 and its source/evidence are pushed on the authorized task branch. This
ordinary final evidence update changes no application or test source.
Fresh independent #56 acceptance and the parent combined Standards/Spec/security/
assembled verification remain coordinator work. No claim of main merge, issue closure,
whole-spec readiness, target12-active acceptance or formal FPS/latency evidence.
