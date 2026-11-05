# Ticket #51 — earned-mass boost

Scope: [approved #51](https://github.com/loldlm1/juegamuchachon/issues/51),
[parent specification](../../specs/snake-primitive.md), [execution record](../spec-46.md).
Worker `worker/spec46-issue51`, `/tmp/jm-spec46-issue51`; immutable review baseline
`fca48744c6aab723843178d94300b40856eb6285`. The owner-selected hybrid execution
authorizes ordinary task commits/local integration. Coordinator owns GitHub;
no deployment, release, cash activation or main merge is authorized.

## Behavior and bounds

The explicit `snake-adaptive-boost-v1` adapter accepts only sequence, bounded angle
and boolean held boost. The legacy saved duel keeps its original angle/sequence
vocabulary, snapshot and ordinary motion. #50 owns the adaptive saved offer/profile;
both slices keep the approved unreleased first primitive identity `0.1.0`.
Saved fields select ordinary speed 90, boost speed 150 world units/second,
one earned point prepaying 250 ms of actual acceleration. All players use this
same profile regardless of mass. Each 50-ms step pays before movement, consumes
50 ms of credit and trims body length to starter 48 plus 4 per current point.
Spent mass disappears; boost creates no food or replacement credit.

Credit remains with the authoritative player across release/repress, missing
heartbeats and transport reconnect; neither sub-tick taps nor per-command rounding
resets it. Zero mass accelerates only while already-paid credit remains. A step
without enough credit and current mass uses ordinary speed without negative score.
Held commands expire after 300 ms without fresh input; the client sends at most
10 commands/second, one in flight, including held heartbeats and explicit release.
The existing server 20/second, sequence, payload, roster and deadline gates remain.
Snapshot feedback exposes only boost enabled/active booleans, never client-owned
cost, speed, mass or final score. Desktop Space and the touch button release on
keyup, pointerup/cancel/lost capture and blur; connection loss clears local hold.
Advanced mappings/settings and broader reconnect behavior remain their tickets.

No new dependencies, mutable settings store, generic engine, winner selector,
food/mass override, collision or comeback rule was introduced. The supplemental
mechanics tests replace only food geometry, then earn mass through swept pickup;
the primary journey uses authenticated admission and Channel commands with real
PostgreSQL and the existing private clock/geometry initialization seam.

## ECC TDD evidence

`ecc:tdd-workflow` is the sole implementation cycle, replacing delegated Matt TDD;
no extra checkpoint series selected. Security, E2E and verification guidance read.

| Guarantee | Target | Actual RED / GREEN |
| --- | --- | --- |
| Validated boost, prepaid taps, zero mass, heartbeat expiry and retained credit; legacy vocabulary | `snake_boost_test.exs` + existing geometry | Seed `51001`: **1/4 passed**, missing `SnakeBoost.validate_input/1` and map input unsupported by movement (intended RED). Seed `51002`: **8 passed** with geometry after implementation. |
| Bounded held heartbeat/release and reconnect clearing | `transport.test.ts` | **4/5 passed**, expected `boost: true` absent from native command. After implementation **5 passed**. |
| Space/touch press, keyup/cancel/blur/reset/disposal | `client.test.ts` | **5/6 passed**, expected active held action absent. After implementation client suite **12 passed**, all three files. |
| Real earned food → prepaid rapid taps → faster motion / mass and body reduction → no unpaid step → saved deadline → ordinary once-only tie settlement | `snake_boost_journey_test.exs` | Seed `51004`: **0/2 passed**, actual authenticated Channel `invalid_input` for new boost shape. Adapter route fixed; seed `51005`: **2 passed**, 4.9s. Two earned points buy ten accelerated ticks across nine releases; final genuine zero/zero pays 85/85, fee 30 once. One-point sustained fresh hold stops at zero. |

The preceding public seed `51003` failed before play because the concurrently
implemented adaptive instructions were absent (`div(nil,1000)`); that setup gap
is not represented as boost RED. The public test temporarily used ordinary
authenticated `Rooms.connect` after HTTP quoted reservation until #50's LiveView
instructions were available. The final assembled journey uses authenticated
LiveView readiness/start again: seed `51006`, **15 passed** with legacy duel and
boost mechanics; seed `51009`, **2 passed**, includes actual Channel close/rejoin
mid-credit before the nine taps. Neither sequence nor prepaid time resets.

Initial Node coverage: **12 passed**, **80.52% lines / 90.63% branches / 87.14%
functions**, `/tmp/jm-spec46-51-node-coverage.log`. Controls/protocol/transport
100% lines; mount 67.57%, renderer 36.84%, with real DOM/Canvas browser acceptance
pending. This is measured Node coverage, not combined browser coverage.

## Assembled fixes and final local verification

Shared composition preserves #50's roster/area/food bounds and camera while
retaining explicit boost flags and the separate legacy command reader. Two real
regressions were reproduced and fixed without weakening the original checks:

- Seed `51007`: **18/19 passed**. Generic trigonometric spawning introduced an
  angle residue at zero, reversing an exact legacy half-turn from +0.15 to -0.15.
  The legacy variant now retains its exact original two spawn positions/headings.
  Seed `51008`: **19 passed**, 14.6s, with geometry, boost and both public journeys.
- The first assembled browser failed its actual mobile hold: the untouched
  opponent heading is rounded to 3.142 in snapshots and transport correctly
  rejected it as outside ±π. The focused client reproducer was **6/7 passed**.
  Controls now normalize the heading before queuing it. Native desktop Space and
  mobile touch hold/release then passed the real browser journey. The earlier
  pre-UI browser attempt was interrupted (130) and is not RED or acceptance proof.

Commits `a1ed6d1` and `780e1c2` contain mechanics and assembled controls. #50's
`ed08de2` already contains both and was adopted before integration merge
`7dd3928` with current `spec/46-snake-primitive` (`a3e380c`). Further #50 test/copy
fixes `66321d2` were merged as `adac737`; no game mechanics changed afterward.
The home preview now truthfully directs players to each room's conditions and
identifies boost as available in the rooms that offer it.

- `ERL_FLAGS='+S 4:4' MIX_ENV=test MIX_TEST_PARTITION=spec46_51 bin/mix-local compile --warnings-as-errors`
  and `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_51 bin/mix-local test --cover`
  on assembled `780e1c2`: **606 passed**, 237.3s, seed `198609`, exit 0,
  **89.61% total coverage**, against the existing 80% minimum. Snake 96.34%,
  SnakeBoost 100%, adaptive profile 93.18%, Session 94.78%, Contracts 100%.
  Log `/tmp/jm-spec46-51-full-coverage.log`; generated local HTML `cover/`.
- Postmerge public/result/profile/geometry focus, including #50's challenging
  fee/entry scenario: **18 passed**, 20 excluded, 35.7s, seed `51012`.
  Log `/tmp/jm-spec46-51-postmerge-final.log`. The first postmerge fee case
  genuinely collected extra random food (**17/18 passed**, seed `51010`), creating
  a correct tie instead of the intended distinct ranking. #50's private RNG seed
  correction fixes the controlled geometry; no runtime mass, winner or payout
  was overridden. A line-shifted intermediate selection (`51011`) also exposed
  a test assuming a reply after normal terminal Channel closure. Its assertion
  now uses the authenticated public runtime input rejection plus the unchanged
  durable result, matching the already-passing boost terminal check. #50 owns
  the subsequent complete all-count verification of its added tests.
- Node 24.16.0, `node --test --experimental-test-coverage assets/js/snake/*.test.ts`
  after the shared merge: **15 passed**, **92.48% lines / 90.57% branches /
  89.19% functions**. Controls, protocol, transport and renderer are 100% lines;
  mount remains 67.57%. Log `/tmp/jm-spec46-51-postmerge-node.log`.
  Renderer coverage uses a small Canvas contract test for authoritative boost
  activity and camera placement; it is not a pixel/performance measurement.
- Guarded Playwright `test/e2e/snake_boost.spec.ts`: **1 passed**, 37.3s
  (2.0m including owned harness), exit 0. Log
  `/tmp/jm-spec46-51-browser-final.log`. Ordinary discovery/quoted admission,
  real earned food, desktop Space and native CDP touch press/hold/release,
  exact bounded command vocabulary, spent mass zero, finite saved result and
  ordinary automatic settlement pay 85 with -15 net. No page errors, fabricated
  result, manual settlement, external mail or credential-bearing artifact.
- Final development/test warnings-as-errors compilation, formatter check and
  Git whitespace checks passed. Existing esbuild assets were built by the guarded
  browser harness. No separate TypeScript/lint runner or dependency was added;
  bundling is not represented as semantic type checking. Test-only shared
  PostgreSQL sandbox queue tolerance comes from #50's approved test fix, not a
  production capacity or runtime timeout change.

Boost adds constant player state and no food. The existing finite 6,000-step
deadline remains. At most 150 units/second over 300 seconds travels 45,000 units
plus spawn; the adaptive client accepts bounded 50,000-unit coordinates. Minimum
ordinary step distance 4.5 keeps the inherited body-point bound; boost increases
spacing rather than adding unlimited path samples. Existing #50 geometry stress
checks retain the 3,840-point twelve-player supply and a snapshot below 250,000
bytes. These are bounds, not staging or performance acceptance measurements.

Coverage still leaves defensive/error branches and client mount paths uncovered;
browser execution is not combined into a fabricated coverage percentage. The
existing ExUnit unmatched private-harness warning, Node module-type warning and
expected negative mail/ledger/recovery logs remain distinct from passing checks.
Independent coordinator review/integration acceptance remains required. Larger
collision/comeback mechanics, configurable controls, Práctica and the real
twelve-player staging artifact remain their selected tickets. No staging,
deployment, complete primitive readiness or final target acceptance is claimed.

Own ExUnit partition `spec46_51`; owned browser database
`juegamuchachon_e2e_spec46_51`, port 4151, selected snake harness, fake mail and no
external base URL. Next action: coordinator independently reviews and accepts
the integrated boost slice, alongside #50's complete all-count evidence.
