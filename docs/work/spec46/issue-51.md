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
instructions were available; the final assembled journey will use LiveView.

Initial Node coverage: **12 passed**, **80.52% lines / 90.63% branches / 87.14%
functions**, `/tmp/jm-spec46-51-node-coverage.log`. Controls/protocol/transport
100% lines; mount 67.57%, renderer 36.84%, with real DOM/Canvas browser acceptance
pending. This is measured Node coverage, not combined browser coverage.

## Remaining validation

Adaptive UI/runtime composition, focused desktop/mobile browser acceptance,
full ExUnit coverage, compile/format/whitespace checks and latest integration
merge remain in progress. No readiness or target/staging acceptance is claimed.
Own ExUnit partition `spec46_51`; owned browser database
`juegamuchachon_e2e_spec46_51`, port 4151, selected snake harness and fake mail.
Next action: complete the assembled browser and verification checks.
