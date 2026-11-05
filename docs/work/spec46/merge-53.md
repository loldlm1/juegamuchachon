# #53 — independent simultaneous-contact integration

Reviewed [issue #53](https://github.com/loldlm1/juegamuchachon/issues/53), its
canonical snapshot, the [approved specification](../../specs/snake-primitive.md),
glossary, ADRs 0001/0002/0004/0005/0009/0010/0011, the
[game standard](../../agents/games.md), [worker evidence](issue-53.md), and
[#52's accepted geometry/accounting evidence](merge-52.md). Applied
`ecc:security-review` and `ecc:verification-loop`. This review and its routine
integration/evidence commits are authorized by the selected 2026-11-03 hybrid
execution. The coordinator retains shared GitHub and execution-record ownership.
No target deployment, release, main merge or money activation was performed.

## Revisions and disposition

- Immutable original main baseline: `fca48744c6aab723843178d94300b40856eb6285`.
- Clean integration before merge: `9d0e758f61a67ff6775ac7fac6dbd7dfbaeb273b`.
- Clean worker `/tmp/jm-spec46-issue53`, branch `worker/spec46-issue53`, final
  `59a6d5b8e629c9dc97586f4828136a8f2757d508`, already containing that integration
  tip. Reviewed all 25 changed files against their actual merge base, the same
  `9d0e758` tip.
- Conflict-free ordinary `--no-ff` integration:
  `834f307169f3ab6d00e7cd1ea45b69c37e8837db`. No implementation changes were needed.

No blocking correctness, security, regression or scope finding. The continuous
old-trail domain correctly clips `D*t+s+ell*u<=L`, using post-boost body length;
new trail exists only for `u<=t`. The relative-position affine image is convex,
so origin-to-polygon distance covers continuous contact, including degenerate
segments, without time sampling. Head/head distance16 and head/body distance14
match visible radii8/6. Spatial cells and broad-phase boxes only reject impossible
candidates; exact clipping follows those filters. Repeated return edges remain
independent segments, without an assumption that edges are unique.

All trajectories and boost costs precede one contact set, unioned with boundary
loss before food. Already-colliding heads and bodies remain hazards for other
actors in the same update. Each actor loses/drops once, without size or account
processing priority. Self bodies and actors protected at update start are
ignored. The final protected interval remains harmless; safe expiry placement
does not extend immunity. Existing return, relative-time retention, exact
`floor(loss/2)` bundles, deadline handling and settlement are reused. The origin
drop guard removes the new possible division by zero without changing boundary
projection.

The conservation invariant and issuance/body/food/message bounds from #52 remain
applicable. For admitted segments no longer than7.5 and a36-unit cell, each
segment enters at most four cells and each swept head queries at most four.
The disclosed bound `4*N*S` candidate visits, plus at most66 mutual-head pairs
and132 new-trail comparisons at12, includes repeated edges. This is bounded-work
reasoning, not a latency or frame-rate guarantee.

Current future offers select explicit configured contact rules with saved
30–300-second duration. Fixed contact and all saved duel, adaptive boost,
boundary comeback, configured boost/comeback and fixture readers remain
available. Release identity stays0.1.0 for this unfinished first development
candidate. The owner form and all offer helpers preserve #57's aggregate row1
gate, child limits, lock order and normal draining. No second mutable settings
or financial boundary was added.

Canonical050000 requires accepted040000's child/duration schema, extends the
actual live room and child CHECK expressions, and requires non-NULL Snake
release and configured duration. It preserves earlier constraint branches,
historical fixture NULL release, and saved room/contract/receipt values.
Arbitrary050000-before040000 is not a compatibility claim; the prerequisite
guard fails explicitly. Trusted catalog constraint text and static labels are
the only SQL interpolation. Input dispatch remains an explicit validated adapter
allowlist; no new public fixture controls, unsafe query input, credential
exposure, private snapshot data or direct wallet path was found.

## Fresh integration verification

Main checkout/build was exclusive to this reviewer. Environment:
`ERL_FLAGS='+S 4:4'`, fresh `MIX_TEST_PARTITION=spec46_merge53`, local PostgreSQL.
Node/assets commands used Node24.16.0 by prepending
`/home/loldlm/.asdf/installs/nodejs/24.16.0/bin` to PATH. Every command below
exited0:

```sh
ERL_FLAGS='+S 4:4' bin/mix-local compile --warnings-as-errors
MIX_ENV=test MIX_TEST_PARTITION=spec46_merge53 ERL_FLAGS='+S 4:4' bin/mix-local compile --warnings-as-errors
MIX_TEST_PARTITION=spec46_merge53 ERL_FLAGS='+S 4:4' bin/mix-local test test/juegamuchachon/games/snake_contact_test.exs test/juegamuchachon_web/snake_contact_journey_test.exs test/juegamuchachon/games/snake_configured_profile_test.exs test/juegamuchachon/games/snake_offer_constraints_test.exs test/juegamuchachon_web/per_game_settings_test.exs test/juegamuchachon_web/per_game_settings_concurrency_test.exs test/juegamuchachon/games/snake_comeback_test.exs test/juegamuchachon/games/snake_adaptive_profile_test.exs test/juegamuchachon/games/snake_adaptive_geometry_test.exs test/juegamuchachon/games/snake_boost_test.exs test/juegamuchachon_web/snake_comeback_journey_test.exs test/juegamuchachon_web/snake_adaptive_journey_test.exs test/juegamuchachon_web/snake_duel_journey_test.exs test/juegamuchachon_web/snake_boost_journey_test.exs test/juegamuchachon_web/snake_reconnect_journey_test.exs test/juegamuchachon_web/versioned_payout_test.exs test/juegamuchachon_web/settlement_test.exs test/juegamuchachon_web/settlement_concurrency_test.exs test/juegamuchachon/recovery_concurrency_test.exs test/juegamuchachon_web/rooms_readiness_concurrency_test.exs test/juegamuchachon_web/rooms_concurrency_test.exs test/juegamuchachon_web/game_transport_test.exs test/juegamuchachon_web/ranking_test.exs --seed 53053
node --check assets/js/game.js
node --check assets/js/snake/protocol.ts
node --check assets/js/snake/render.ts
node --check assets/js/snake/index.ts
node --test --experimental-test-coverage assets/js/snake/*.test.ts
node --test test/benchmark/protocol.test.mjs
MIX_ENV=test MIX_TEST_PARTITION=spec46_merge53 ERL_FLAGS='+S 4:4' bin/mix-local run --no-start /tmp/jm-merge53-admitted-geometry.exs
ERL_FLAGS='+S 4:4' bin/mix-local assets.build
ERL_FLAGS='+S 4:4' bin/mix-local format --check-formatted
bash -n bin/mix-local bin/e2e-mix bin/e2e-server
git diff --check 9d0e758 HEAD
```

ExUnit: **169 passed,249.4s**, seed53053. Includes actual canonical migrations,
PostgreSQL NULL release/duration and bounds checks, saved configured/fixed
profiles, public 2/3/12-player mutual contacts, ordinary/boost hostile-body
contact, earned self-crossing, repeated loss, protection/expiry, exact-deadline
loss-before-food, current reconnect, configured30-second play/master drain,
old duel/boost/comeback/history, results/Ranking, and real admission/settings/
settlement/recovery races. The race suites use independent unboxed connections
and distinct backend IDs; settlement/recovery/readiness also observe actual
PostgreSQL blocking. Shared-Sandbox gameplay is not itself race evidence.
Three Postgrex client-exit diagnostics occurred in lifecycle/race checks; no
test failed.

The retained public twelve-player five-minute catch-up ran unchanged, in one
`GameRuntime.advance/1` call with the existing5s limit: **4,959,589us**, about
**40ms margin**. Two/three-player costs were348,349us/673,853us. No timeout,
chunking or assertion was changed. Dense synthetic geometry held3840 mass with
3,269 body points and took16,267us. These are local samples, not stable timing
or target usability acceptance; the narrow normal-run margin remains material.

Public journeys demonstrate genuine ordinary/paid-boost hostile-body contact
through authenticated commands and the real production resolver. Explicit
both-endpoints-clear tangent assertions and temporal old/new trail near misses
are supplemental geometry evidence, not an executed public endpoint-clear
journey. This composition follows the approved allowance for focused internal
mathematical boundaries impractical to isolate at the public food/RNG-only seam.
The reviewer additionally validated both tangent cases through `SnakeContact`
and normal `SnakeBoost.validate_input` → `Snake.input` → `Snake.tick(50)`:
ordinary4.5 at y13.9 and paid boost7.5 at y13.6, starting x=-step/2, crossing x0,
ending x=step/2. The rival has exact48-unit body, all segments at most4.5, from
(0,-36) north to(0,0), then retraces12 units south; its head moves4.5 south.
That repeated return edge keeps the tangent point occupied for the update.
Both head endpoints are farther than14 from the rival body, but the continuous
path is nearer than14; only the moving attacker loses. The boost starts with
one earned point and pays it normally. Both cases passed. These checks establish
admissible geometry and production wiring, without claiming that private state
initialization is an attained public match or introducing another fixture API.

Node: **42 passed**, **93.06% lines /93.18% branches /90.12% functions**;
benchmark protocol **6 passed**. Mount remains67.57% lines; browser execution is
not numerically combined with Node coverage. Dev/test warnings-as-errors
compilation, production asset build, formatter, Node/shell syntax and whitespace
pass. No separate semantic TypeScript checker or lint task is configured.
Fresh logs: `/tmp/jm-merge53-{compile-dev,compile-test,exunit,node,protocol,admitted-geometry,assets,format}.log`.

## Retained evidence and acceptance limits

Inspected actual worker RED: three missing public contact-factory failures,
eight missing geometry/profile cases, genuine contact client-reader rejection,
and configured-profile/client/PostgreSQL rejection. Setup interruptions are
kept separate. Their GREEN evidence is linked in [worker evidence](issue-53.md).

Worker full backend run at production commit`83f1425` passed **691 tests,
90.33% coverage**,534.2s. Direct comparison shows no backend/config/dependency/
migration source difference from that revision to integration`834f307`;
subsequent production changes were accepted #55 client transport. Coverage is
attributed to that executed backend revision, not presented as a new full
integration coverage run. SnakeContact98.78%, SnakeContactProfile92.86%,
SnakeConfiguredProfile93.94%, Snake96.88% and SnakeComeback98.59%. The inherited
SnakeComebackProfile78.57% module gap and defensive fallback/delegate gaps remain
disclosed; the project80% global threshold passes. Whole-spec full verification
will still run after all selected work integrates.

The worker's identical twelve-player catch-up passed under coverage at
4,977,588us, only about22ms below5s. Earlier initial timeout failure drove the
index refactor; it is not hidden or excused by changing the regression. The
separate #52 synthetic extreme return98,444us and clustered-head77,184us limits
also remain disclosed. Finite bounds and passing local samples do not prove a
50ms budget, formal FPS or staging performance.

Inspected all three final actual Chromium pass logs on owned DB53/port4153/fake
mail: desktop/mobile mutual contacts39.4s, current-contact reconnect48.8s and
owner-configured30-second offer/drain/result statistics1.0m. Reconnect observes
the owning authoritative `boosting=true` before closing its real WebSocket and
uses an ordinary opponent north command. Browsers were not repeated here:
integration changed no functional source after those runs. Fresh integration
public/client/build checks above passed against the exact merged code.

Local #53 acceptance **PASS**. Target/staging acceptance **NOT PERFORMED here**;
#59 still owns the identifiable twelve-active-player workload and primitive
acceptance. No missing required local #53 behavior was waived. Other selected
slices, final whole-spec Standards/Spec review, user QA and an authorized main
merge remain separate. Next: coordinator records acceptance and releases
dependent work from this clean accepted integration tip.
