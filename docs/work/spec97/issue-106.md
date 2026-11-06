# Ticket 106 — responsive encounter and return feedback

Scope: [ticket106](../../tickets/backend-alignment/published-bodies/09-responsive-gameplay-feedback.md), specification97 stories121–130. Worker `worker/spec97-issue106` began at accepted integration `ab05ac85f297315a82cd4725fd44fc675667e0f9`; original review baseline remains `e3fbde0dcb579cf3cadfff2155c006240542526c`. The coordinator alone owns the shared execution record, PR110 and GitHub updates. Staging, physical acceptance, deployment and real-money work remain excluded.

## Diagnosis and selected contract

Source investigation found two demonstrated gaps to verify before editing application code: the authority retains loss/drop/time/count but no cause or retained-at-contact value; current return information is inside closed Menu. `performance.ts` counts submitted successful drawing calls and heartbeat round trips, while its old labels say FPS and unqualified ms. `controls.ts` resets blur/resize/hidden/cancelled input but has no Menu-toggle cancellation.

Candidate0.5.0 (`snake-configured-feedback-rules-v1`, `snake-configured-feedback-v1`) inherits saved0.4.0 coiling and500ms Impulso with unchanged90/150 world units/second. Its exact `feedback_version=encounter-v1` adds bounded own-participant `encounter={user_id,cause,retained_mass}`. Cause is null before any collision, otherwise `boundary`, `opponent` or `boundary_and_opponent`; it is classified from the same existing authoritative boundary/contact sets, with no opponent identifier or extra collision scan. Retained mass is the integer score immediately after the latest loss, not the later current score. Existing own `deaths`, `last_loss`, `last_drop`, `last_collision_ms`, `protected_ms` supply count, points and milliseconds. No UI event decides score, geometry, outcome or finance.

| Boundary | Contract and units | Permission/event |
| --- | --- | --- |
| Authority → own encounter | `user_id` same own actor; nullable bounded cause; integer `retained_mass` in earned points at latest collision | Existing authenticated own join, `snapshot` reply and `state` broadcast only. No rival ID, all-player metadata map, input authority or durable financial effect. |
| Existing public geometry | positions/body in world units; angle radians; score/loss/drop integer earned points; collision time, elapsed and protection in milliseconds | Same saved roster and unchanged swept head/body/head contacts, loss/drop/protection and finite deadline. |
| Native controls → transport | Existing `input={seq,angle,boost}`; sequence integer, angle bounded radians, boost boolean | Candidate Menu-toggle reset queues the existing release; epoch/ACK/resync/rate and stale/disconnected expiry remain unchanged. |
| Browser HUD | `dibujos/s` counts successful visible submitted drawing calls; RTT is the library heartbeat round trip in ms; Local omits network | Candidate-only labeling; no GPU-completion/physical-presentation or one-way delay claim. |
| Visible return | Latest cause, latest loss/drop, retained-at-return points, current authoritative protected/unprotected state | Existing Spanish textContent; visible outside Menu. It does not derive historical retention from current score. |

Historical0.2/0.3/0.4 fixed profiles, snapshots and readers remain immutable. New offers and local Práctica advance through a forward migration; saved offers retain their identity. The original0.2-only cohort launcher stays fail-closed;107 owns measured balance/quality/capacity selection.

## TDD and execution evidence

ECC `tdd-workflow` is the sole RED→GREEN→refactor provider, replacing the coordinator skill's delegated Matt TDD. Resource hold from103: source/docs and test preparation only; no compile, Node, tests or Chrome executed while held. The first quiet resource window produced actual intended RED before application edits:

- Node native `feedback.test.ts`: **0/5**,1.159s. Exact0.5 profile is unsupported, old output is `60 FPS · 85 ms` instead of `60 dibujos/s · RTT85ms`, and opening Menu leaves held Impulso true. Native npm detector selected npm from package.json; no dependency installation occurred.
- PostgreSQL/HTTP/LiveView/runtime/Channel `snake_feedback_journey_test.exs`: **1/3**, seed912346,7.6s. The genuinely earned40-point late boundary journey reaches a6-point return, then fails at absent own encounter context. Initial no-collision context is also absent. The explicitly saved0.4 compatibility journey passes. This is intended absence, not a broken runner/setup.
- Actual native Chrome current0.4 Menu journey: **0/1**,49.1s testcase. It reaches the real sent-input assertion before the0.5 identity/new-field gates. The bounded observation is elapsed1489→2022ms while Menu is open,5 matching ACKs and last sent `boost=true`; expected false fails after5s. Sampled authoritative `boosting=false` because protection was already active, so this baseline **does not** prove active score consumption. The final driver must instead establish unprotected earned mass and actual boosting before cancellation. Private before record: `/tmp/jm-spec97-106-private/menu-before.json`.

Warning-free test/dev initial compilation passed. The first checkout downloaded the existing locked esbuild binary through the project's standard wrapper; no dependency/lockfile changed. Browser/server exited and4506 was checked free before103 received the next lease.0.5 implementation and test refinements then proceeded source-only during103's recovery replay; After explicit release, focused authority/profile GREEN passed **5/5**, seed278020,8.3s. The first client followup was14/15 because the supplementary retention fixture still used300s while expecting a30s checkpoint; fixing only that fixture duration produced **15/15**,1.410s. The first expanded covered backend run was **29/31**,6 excluded, seed588805,34.8s: its unpaced new loop hit the existing60requests/s Channel guard at sequence61, and the new administrator label omitted the inherited giro según tamaño description. The observer now uses the same30ms pacing as accepted105, and the truthful label was restored; no rate/clock/physics rule changed. The same affected group passed **31/31**,6 explicitly excluded unchanged long-coil cases, seed446588,36.7s. Existing return geometry/expiry checks separately passed **9/9**, seed638786,2.0s.

Full existing Snake client+new fields/parity passed **133/133**,43.522s,95.52%lines/88.99%branches/89.84%functions, before the later live-region refinement below. New0.5 fixtures retain70 authoritative/local frames, exact policy/context fields and raw angles to1e-12; maximum raw difference4.440892098500626e-16 and existing three-decimal geometry difference0.0009999999999998899. Historical fixtures were semantically and byte unchanged by the existing generator.

Worker reconciled current integration `a1d595b45f9e20a9cde6324062a0903e14124542` before Chrome through a scoped temporary stash/clean fast-forward/reapply. Overlapping current-release tests merged automatically;103 result assertions were preserved. Its focused actual encounter/finite smoke passed **3/3**, seed122957,10.7s; warning-free test/dev compiles and assets refresh passed. No31-case gameplay replay was needed for unrelated result source.

Coordinator review then reproduced a mounted-client live-region RED: **2/3**,0.785s, historical/0.3 pass but stable protected feedback rewrites the text node2times instead of1. A shared equality guard now preserves that node in competitive and practice clients. A refined same-loss repeat-collision RED (**2/3**,0.748s) showed that identical amounts also need the existing Reaparición count in the copy to identify a new collision. The intermediate13/14 run reached the stable/new/expiry checks successfully but retained an obsolete availability assertion after its fixture transitioned to0score; that assertion now describes its actual empty state. Final focused lifecycle/feedback/practice checks passed **14/14**,2.428s, with the new feedback/helper100%lines/branches/functions. These focused final-source results supplement the attributed earlier133-case run; no final-source full-client/whole-application coverage is invented. Assets were refreshed before the granted native Chrome window. No actual screen-reader or device acceptance is claimed.

Prepared highest-seam coverage: authorized HTTP funding/admission and LiveView start, real PostgreSQL/runtime/Channel simultaneous opponent and genuinely grown late boundary return, own-only projection, unchanged finances, reconnect/protection/spending and finite settlement. Narrow local tests cover exact profile/parser bounds and late retention; actual Chrome native inputs cover control, encounter, viewport/camera and cleanup journeys. Synthetic geometry is not browser acceptance.

## Verification and remaining boundaries

Passing-only source coverage unions the31-case and9-case exports from identical authoritative source and SnakeComeback BEAM hashes; counts are recomputed from unique source lines with positive calls, not averaged percentages:

| Module | Covered / lines | Coverage |
| --- | --- | --- |
| New feedback profile |17/18|94.44%|
| Snake |206/216|95.37%|
| SnakeComeback |146/149|97.99%|
| Game settings |28/32|87.50%|
| Unchanged Session |121/171|70.76%|
| Integration alternate readers |25/41|60.98%|
| Practice alternate launch paths |5/10|50.00%|
| GameHTML |31/44|70.45%|
| PracticeHTML |19/24|79.17%|

The partial unchanged/alternate paths and whole-application coverage remain the combined109/final gate. Final-source native encounter/control/recovery and inspected public captures pass as separately attributed named cases below. This ticket is locally verified and ready for independent integration review. No combined PR readiness, final quality-budget, physical-device, GPU frame-completion, one-way-latency, five-minute capacity or target acceptance is claimed. Public captures and curated bounded metrics only may enter Git; raw diagnostic traffic remains private outside Git. Accepted98 baseline/budgets and accepted104/105 evidence remain authoritative; unchanged geometry can be accepted only with actual applicable evidence.


## Native-browser followups retained

| Attempt | Actual result and correction |
| --- | --- |
| First two-case candidate run |0/2: competitive51.0s fails at current score≥40 with0; earliest frames were not retained, so never-earned versus earned-then-lost remains unknown for this attempt. Practice hits180s then context.close masks its primary blocked phase. Neither is acceptance. |
| Named practice diagnosis |0/1,30.8s: native Start is visible/enabled but Menu's label intercepts the click. Candidate-only precise-HUD Menu offset moved the old viewport−8rem panel over fixed actions; no worker/physics diagnosis follows. |
| First whole-bar layout correction |0/1,15.7s: viewport−10rem leaves panelbottom799.6px above actiontop792px by−7.6px. Criterion remains the full action rectangle. |
| Measured candidate-practice layout |Viewport−11rem minus safe areas gives panelbottom783.984375/actiontop792 at390×844/DPR3 and329.984375/338 at844×390/DPR3:8.015625px clear in both orientations. Native Start/touch return/HUD/reset/error/recovery/exit pass in the25.6s whole failure; its last oracle compared wallet consultation timestamps18:20:36 versus18:20:46. |
| Named full practice replay |**1/1PASS**,25.5s testcase/1.1m command. Exact stable available/reserved/incoming capacity and complete movement total/IDs/rows match; read timestamps and unsubmitted form identity are correctly excluded.0competitive/financial traffic and0remaining workers after reset/error/recovery/exit. Same candidate source/11rem geometry; actual390px photos were inspected. |
| Competitive bounded diagnosis |0/1,48.2s: actual storedA/D/Space, visible/focused contexts and trustedD events are confirmed. Earliest own frame1060ms has40earned/deaths0; accepted angles/ACKs turn. Authentic unprotected Impulso→Menu release, positive preserved prepaid credit and clock2221→2930ms pass (14ACKs, lastsentfalse, authoritativeboostingfalse). Whole case fails at a second Space press while native focus remains on summary; native summary activation correctly takes precedence over desktop boost. Driver correction uses the native boost button's Space/Tab blur; no app change or headless window-manager claim. |

Separate named cases retain each failed outcome. Diagnostic phase histories and bounded early/late own state/input/ACK/native-event observations live only under the private0700 `/tmp/jm-spec97-106-private`; primary and teardown errors are preserved separately. Context actions are bounded more strictly15s and teardown5s; the original180s testcase bound and all game/acceptance rules remain unchanged. Controller loops retain120attempts plus a15s wall deadline so stale simulation time cannot spin to an obscuring teardown failure.

A later named competitive replay retained the decisive startup trace:0/1,~1.1m, first own snapshot1590ms contains40earned/deaths0, then1723ms carries opponent collision at1600ms/loss40/drop20/retained0 before accepted steeringsequence1 can act. Both storedA/D and trustedD/visible/focused contexts were valid. This is late native-page mounting under simultaneous cold navigation, not ignored bindings or missing contact. The coordinator approved serializing initial page navigation: main page first establishes actual accepted ordinary native turning (≥0.7rad,40points,deaths0), then the second cold page opens. Roster, advancing clock, score threshold, inputs and game physics stay unchanged. Native boost-button Space→Tab replaces the invalid Space-on-summary observer for the separate control-blur check.


## Final local delivery

The corrected serialized competitive journey passed **1/1**, **52.3s** testcase / **1.5m** command. This is separate from the already passing named Práctica **1/1**,25.5s /1.1m; no combined2/2 run is invented. Actual Chrome156.0.8078.4 /Node24.16.0 uses1280×720/DPR1 desktop and emulated390×844/DPR2→844×390→portrait controls; the landscape backing1688×780 stays below2million pixels and uses uniform0.75CSS/world scale over the520-world-unit short side. Native pointer/keyboard and native mobile touch/cancel, focused boost-button Space→Tab blur, unprotected boost→Menu release with positive unchanged unused credit and advancing clock, real opponent/boundary feedback, same-match reconnect and terminal/result gates all pass. There is no headless operating-system-focus acceptance claim.

The final competitive specimen retains40submitted commands/40matchingACKs and107running states. Opponent contact loses38earned points, retains0 and drops19; the later boundary return loses0/retains0, with distinct visible cause/count/protection. Reconnect at14989ms keeps its latest authoritative context and lets877ms remaining protection expire to0; it adds no immunity. The owned clock then advances to prove the saved90-second terminal and current settled HTTP receipt/100-chapita entry/15%·30-chapita total fee. That acceleration is functional finality, not a real90s or300s performance result. Positive retained mass6 versus later current score5 is separately proven through the actual authorized late-boundary/boost PostgreSQL journey.

Final current full-client checks: **134/134**, **26.155s**, **95.53%lines /90.10%branches /89.88%functions**; feedback/helper **100%** in all three measures. This supersedes the attributed pre-refinement133-case coverage for current client source. Warning-free test/dev compiles, existing assets builds (including final CSS), global format, syntax/JSON, source identity and diff checks pass. Scoped ECC security review finds no introduced credential, unsafe-DOM/eval/debug, authorization or input-bound issue: authenticated identity still selects only its own context; public/player maps have no new private metadata, all UI writes use textContent, exact fixed readers and existing frame/sequence/epoch/rate bounds remain. The new profile exactly preserves saved0.4 mechanics/finance apart from its explicit identity/feedback fields. Saved0.2/0.3/0.4 profile modules, shared contact/steering, four historical parity fixtures and both locks remain byte-identical.

[Portable observations/source and log hashes](issue-106-observations.json) retain contracts, measured geometry, all passing-export source denominators, named pass attribution and limits. Private raw diagnostics remain0700/0600 outside Git. Current integration `0eba5aa` was merged before final delivery; only docs changed after the tested `a1d595b` application integration. Root owns the shared record/GitHub/PR110 and the next independent acceptance; no push, main merge, release, deployment, credential operation or staging/SMTP action occurred.

Reproduce with `ERL_FLAGS='+S 4:4'`, the existing private `.env.dev`, local PostgreSQL127.0.0.1:55476 and `MIX_TEST_PARTITION=spec97_i106`:

```sh
bin/mix-local test test/juegamuchachon_web/snake_feedback_journey_test.exs test/juegamuchachon/games/snake_feedback_profile_test.exs test/juegamuchachon_web/per_game_settings_test.exs test/juegamuchachon_web/per_game_settings_concurrency_test.exs test/juegamuchachon_web/snake_practice_journey_test.exs test/juegamuchachon/games/snake_steering_offers_test.exs test/juegamuchachon_web/snake_steering_journey_test.exs test/juegamuchachon_web/snake_reconnect_journey_test.exs test/juegamuchachon_web/snake_coiling_journey_test.exs:146 --cover --export-coverage issue106-passing
bin/mix-local test test/juegamuchachon/games/snake_comeback_test.exs --cover --export-coverage issue106-comeback
node --experimental-test-coverage --test --test-concurrency=1 assets/js/snake/*.test.ts
# Separate named native runs; preserve failed attempts and ordinary simulated admission:
E2E_DATABASE=juegamuchachon_e2e_spec97_i106 E2E_PORT=4506 E2E_SNAKE_PREVIEW=1 npm run test:e2e -- test/e2e/snake_feedback.spec.ts --project=chromium --grep 'practice native'
E2E_DATABASE=juegamuchachon_e2e_spec97_i106 E2E_PORT=4506 E2E_SNAKE_PREVIEW=1 npm run test:e2e -- test/e2e/snake_feedback.spec.ts --project=chromium --grep 'competitive ordinary'
```

The9-case and31-case coverage exports must come from identical module sources/BEAM hashes before unioning; exclude generated line0 and recompute distinct covered source lines, never average percentages. The other partial/alternate-module coverage and whole-application gate remain disclosed above and belong to109/final.107 still owns matched baseline extension, final cost/curve and quality/capacity selection; physical devices and combined staging remain held.

![Actual own opponent return, precise drawing/RTT labels and visible protected feedback](evidence/106/competitive-opponent.png)

![Actual later boundary return with its own cause and collision count](evidence/106/competitive-boundary.png)

![Actual emulated390px native-touch practice return with wrapped feedback outside Menu](evidence/106/practice-return.png)

![Actual idle practice Menu clears the complete fixed action bar](evidence/106/practice-controls.png)

Next action: root's fresh independent review/integration of this scoped commit and receipt; preserve107/109 and later combined-target gates.
