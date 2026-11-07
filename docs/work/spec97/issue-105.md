# Ticket 105 — controlled sustained Enroscamiento

Locally verified; ready for independent merge review of the approved [ticket105](../../tickets/backend-alignment/published-bodies/08-controlled-enroscamiento.md) under [spec97](../spec-97.md). Worker began clean at accepted integration `780ee9e8787defb56db8a6f6e928e4738703b61d` on `worker/spec97-issue105`; immutable original review baseline remains `e3fbde0dcb579cf3cadfff2155c006240542526c`. Accepted #98 baseline/budgets and #104's 500ms cost/private own HUD are prerequisites. ECC TDD alone replaces delegated Matt TDD; extra checkpoint commits were not opted in. Root owns GitHub/PR110 updates.

## Candidate contract and curve

Game release **0.4.0**, stable game key `snake-primitive`, rules `snake-configured-coiling-rules-v1`, adapter `snake-configured-coiling-v1`, movement `coil-radius-v1`. This immutable experiment inherits every 0.3.0 condition except release/rules/adapter/movement and the two radius divisors. Saved 0.2.0 and 0.3.0 profile modules and historical frame fixtures remain unchanged. New offers and guarded local Práctica select 0.4.0. The new forward PostgreSQL constraint migration admits its exact release/rules pair, preserves all earlier readers/rooms/results, and only advances future settings. Its rollback refuses to erase saved releases; drain and use compatible forward readers.

For the actual locked-roster scaled arena radius `A`, earned score `s`, body length `L=48+4s`, select `R=min(A/10,30+s/16)`. Each 50ms step turns by `min(0.15,distance/R)` radians toward the accepted heading. The existing 3rad/s ceiling and 90/150 world-unit ordinary/boosted speeds are unchanged. Thus effective boosted radius is at least **50**, even when the nominal curve is smaller. The 500ms whole-point prepayment continues to shorten the body while boosted, preserves unused credit across release/repress/reconnect, and creates no food or chapita charge.

The curve is derived from the body's ability to close a ring rather than from reference-game constants. In an N2 arena, the starter's48 units cannot close the30-unit-radius circumference188.5;20 points give128 units/R31.25/circumference196.3, likewise too short.40 points give208 units/R32.5/circumference204.2, allowing distant own trail contact. The saved prior curve gives R50/circumference314.2 at40 points and cannot close the same earned body.120 points give528 units/R37.5, and a fully paid boosted interval at that size remains longer than the effective50-unit-radius circumference314.2. The N2 nominal cap is40 from160 points; arena-scaled N6/N12 caps are69.282/97.980. Supported high-score mathematical bounds are checked separately from measured earned-growth resource envelopes.

The own-body crossing rule, swept opponent contacts, simultaneous head contacts, border/loss/drop/protection, food issuance/value, finite durations, 2–12 admission/capacity and financial rules are inherited. No self-avoidance, self-collision penalty, steering bot, cache, dependency or unrelated rebalance is added. Final cost/turning selection remains #107.

## Reader and control trace

The release is registered in the fixed server profile/contract/adapter readers, current quote/settings/catalog/Práctica selection, browser entry adapter, configured running/terminal parser, exact local engine profile, bounded keyboard lead/release, per-recipient private own availability and visible playing HUD in both modes. The new parser retains strict own actor/credit/coherence/private-field validation. Shared geometry still carries no private resource map. Spanish instructions explain deliberate coiling and the wider boosted arc. Practice keeps its fixed two actors, authenticated private worker, run/sequence/rate/error guards and reset/exit/input disposal; it has no competitive admission, settlement or ranking path.

The original SnakeCohort/operator remains fail-closed on its original0.2.0 policy; this ticket does not expand its accepted candidate allowlist. New controlled body sizes exceed #98's measured8–37-point/~160-unit envelope; #107 must extend the original ordinary workload and candidate measurement policy before accepting final budgets/capacity. Dense owned food geometry is disclosed functional evidence, never an ordinary-distribution or performance-capacity claim.

## Actual TDD and retained attempts

- PostgreSQL intended RED:0/2, seed822653,4.4s. Actual normal HTTP/LiveView admission and Channel mounting produced current0.3.0 rather than required0.4.0. The preceding0/2 seed489705 attempt failed initializer setup: an Elixir `1..0` range accidentally added two food entries; it is not RED evidence.
- Node intended RED: candidate0/3 because0.4.0 was unsupported. New-release keyboard0/2 failed by reversing held intent while historical0.2.0/0.3.0 stayed4/4. Initial engine/profile/keyboard implementation GREEN:9/9,3.50s.
- First runtime followup0/4 seed666409,15.3s exposed test setup: N6 food used unscaled N2 spawn geometry, and the second channel had skipped sequence1; wall-time Channel requests also exceeded its unchanged guard in the unpaced loop. Those fixtures were corrected and the loop paced30ms without changing server policy.
- Next run3/6, seed932828,53.4s: the two profile/curve checks and one N2 sustained scene passed. Three longer scenes exceeded ChannelTest's default100ms receive assertion during concurrent private development compilation. The cause was not established by that attempt; there was no matching error reply in those failures; the helper now separately reports a rejected command and a bounded one-second ACK timeout. Production clocks/timeouts/rate limits remain unchanged. The failed run remains a failure.

Private raw logs live under the owned0700 `/tmp/jm-spec97-105-private`; portable numerical observations and final passing checks will be recorded below. Synthetic signed DOM/Channel diagnostics are not copied into this record.

## Runtime and browser followups

All failed attempts remain attributed; full numerical passing observations and raw-log hashes are linked below.

| Executed attempt | Actual result and disposition |
| --- | --- |
| Bounded runtime ACK probe | **6/8**, seed353377,77.3s. New ordinary CW/CCW, both saved0.3.0 controls and profile/curve tests passed. Only N6 observer arithmetic failed on rounded duplicate tail points. No command rejection/one-second ACK timeout occurred. Degenerate-segment handling changed only the observer; corrected N6 replay **2/2 selected**,4 excluded, seed693021,43.0s. |
| First Chrome (`browser-first`) | **0/2**, competitive57.0s / practice23.7s. Competition earned40 but heads met before mounted steering; acceptance correctly rejected protected zero-score returns. Practice stayed alive with40 but slow history-copying touch control managed1.26359turns/9.5s. Early desktop/390px screenshots confirmed visible/wrapping HUD and uniform coordinates, not coiling acceptance. |
| Second Chrome (`browser-second`) | **0/2**,53.3s /40.0s. Preferences verified before admission and native keys at navigation commit removed startup contact: first801ms frame had40earned points and no subsequent death/reversal. Keyboard completed3.92281turns/13.123s but nearest older trail58.07891 failed<4. Touch both-direction maneuver assertions passed, then the remaining full-history boost poll failed. |
| Browser-defined keyboard correction | The controlled model uses60Hz stepping,10Hz sends,50ms command delivery and100ms snapshot delivery—test parameters, not measured one-way delay. Intended Node **0/2 RED**,1.004s; candidate-only finite1-radian lead restored **11/11 GREEN**,1.847s including historical/new controls. Old0.2.0/0.3.0 retain0.5. Both bounds stay belowπ, held turns remain monotone, and release clears the queued turn. No server physics/rate/timeout change. |
| Third Chrome (`browser-third`) | **1/2**: full Práctica **PASS39.5s** with both touch coils, boost, reset/error/recovery/exit and isolation. Competitive keyboard maneuver passed with a visible closed-ring photo; whole competitive case later failed pointer distance54.96905 and2.62424turns/9.9s. The driver still remeasured canvas layout on each mouse move; it now caches the verified unchanged rectangle. Native events and thresholds remain unchanged. |

Touch now reads only current own time/heading/boost state. Bounded history is retrieved once per maneuver, and partial numeric proof is saved before later assertions. The early native-touch coil photo was overwritten by the later boost photo; output paths are now distinct, and the committed practice images are labeled by the states actually captured. Each owned server was stopped and4505 verified free before investigation. The final competitive pass is separately recorded below.

## Final local receipt and integration

The worker fast-forwarded the accepted wallet integration `32bf91a`, then the docs-only publication `e1f14ac68897df8cf270091a320a606afab69b84`, preserving its scoped work without conflict. Game/runtime/control/worker source is unchanged from the actual passing Chrome maneuvers. Current source hashes, actual observations, passing-only coverage, log/screenshot hashes and environment metadata are in [the portable receipt](issue-105-observations.json). Raw logs/normalized bounded traces remain private under0700 `/tmp/jm-spec97-105-private`, with logs/JSON0600; no signed DOM or credential data is committed.

The final exact competitive Chrome replay passed **1/1**, testcase2.2minutes / command2.9minutes:

```sh
ERL_FLAGS='+S 4:4' E2E_DATABASE=juegamuchachon_e2e_spec97_i105 E2E_PORT=4505 \
  E2E_SNAKE_PREVIEW=1 npm run test:e2e -- test/e2e/snake_coiling.spec.ts \
  --project=chromium --grep 'coiling competitive' \
  --output=/tmp/jm-spec97-105-private/browser-competitive-final
```

Actual CW keyboard:4.33091turns/9.935s,48bodypoints/~208.001units, minimum older-trail distance0.0485068 and9.814s continuing alive afterward. Actual CCW pointer:4.06716turns/9.521s, up to50bodypoints/~216.001units after additional real pickups, minimum0.0762691 and8.777s continuing alive. Both selected windows have zero deaths/reversed steps. The same journey exercises ordinary Impulso, a later protected return with exact loss/drop/own suppression, visible HUD/coordinates, the natural90-second deadline, durable HTTP result, exact20,000gross/3,000fee/17,000prizes, unchanged entry accounting and once-only settlement/wallet readback. It does not alter the harness clock file. The competitive roster is two genuine registered/funded test players under max3, preserving ordinary readiness/full-room policy.

The separately executed full Práctica case remains **PASS39.5s** in the explicitly retained third-run **1/2 whole attempt**. Its same game/worker source supplies both native-touch coiling directions, real boost, reset, error disposal/recovery, exit and wallet/traffic isolation. It is not relabeled as a combined2/2 browser run. No additional practice replay is needed for the later competitive-only driver correction. Desktop1280×720 and emulated touch390×844 use uniform520-world-unit short-side scale and bounded backing stores; physical-device acceptance remains deferred. The existing HUD's “FPS” label is a submitted-draw counter, not GPU/physical presentation evidence; its wording is outside105.

![Actual competitive closed ring, 40 earned points and visible own availability](evidence/105/competitive-coil.png)

![Actual 390px practice HUD before the maneuver](evidence/105/practice-hud.png)

![Actual practice boost after both coiling maneuvers](evidence/105/practice-boost.png)

### Passing checks and retained failures

- The first consolidated17-file PostgreSQL run was **82/83**, seed532807,190.9s. Its sole failure was a missed current-release adapter literal in `PerGameSettingsTest`; actual `snake-configured-coiling-v1` was correct. The test expectation was corrected; application source did not change. Its failed export is **not** used as passing coverage.
- The final proportionate nine-file PostgreSQL run passed **47/47**, seed801057,110.2s, with `--cover --export-coverage issue105-passing`. It includes the new profile/coiling/opponent-contact/default300s/finite-finance journeys, changed settings/concurrency, current practice, saved0.3.0 Impulso/privacy and its old0.2.0 contract comparison, Runtime and measured-call timing. Expected injected lifecycle/sandbox error logs remain attributed; no assertion failed.
- The initial full Node run was **122/123**,22.60s. The new capped-frame9 mathematical angle1.0125 straddled independent VM rounding: displayed1.012 BEAM versus1.013 JavaScript. Only the **new** frame comparator permits one existing0.001 wire quantum for x/y/angle. All70 frames also compare raw authoritative angles to1e-12; maximum difference is4.440892098500626e-16. Scores, credit, contact flags, rules, food and structural fields remain exact. No engine rounding or historical fixture/assertion changed.
- Final full client run: `node --experimental-test-coverage --test --test-concurrency=1 assets/js/snake/*.test.ts` — **123/123**,23.30s; **95.40% lines /89.25% branches /89.60% functions**. This passing run alone supplies the client coverage figures.
- Test and development `compile --warnings-as-errors`, existing `assets.build` and global `format --check-formatted` passed after integration. JavaScript/test syntax, new JSON, whitespace and scoped secret/unsafe-DOM checks passed. No standalone TypeScript checker/linter is configured; pinned esbuild and actual browser execution retain the existing build seam.
- Exact source checks confirm original radius and `size-aware-radius-v1` implementation clauses are byte-identical to the immutable original baseline; both saved profile modules, all three historical parity JSON files/assertions, dependencies and lockfiles are unchanged. The original cohort's fail-closed candidate guard now checks0.3.0 and0.4.0; no operator acceptance policy is broadened.

Final covered target (all commands use `ERL_FLAGS='+S 4:4'`, local PostgreSQL127.0.0.1:55476 and `MIX_TEST_PARTITION=spec97_i105`):

```sh
bin/mix-local test \
  test/juegamuchachon_web/snake_coiling_journey_test.exs \
  test/juegamuchachon/games/snake_coiling_profile_test.exs \
  test/juegamuchachon_web/per_game_settings_test.exs \
  test/juegamuchachon_web/per_game_settings_concurrency_test.exs \
  test/juegamuchachon_web/snake_practice_journey_test.exs \
  test/juegamuchachon_web/snake_impulso_journey_test.exs \
  test/juegamuchachon/games/snake_impulso_offers_test.exs \
  test/juegamuchachon/game_runtime_test.exs \
  test/juegamuchachon/benchmarks/call_timing_test.exs \
  --cover --export-coverage issue105-passing
```

Passing-export-only BEAM analysis uses installed OTP tools (`Mix.ensure_application!(:tools)` before import), excludes generated line0, deduplicates source lines and counts any positive entry as covered.

| Module | Covered/source lines | Measured line coverage |
| --- | --- | --- |
| New immutable coiling profile |17/18|94.44%|
| Shared steering |5/5|100%|
| Authoritative Snake |194/208|93.27%|
| Runtime Session |159/171|92.98%|
| Runtime facade |67/80|83.75%|
| Game settings |29/32|90.63%|
| Game instructions |37/43|86.05%|

One profile source line remains uncovered in this focused denominator. Unselected historical/alternate integration and launch paths remain partial: Integration21/38(55.26%), Practice5/10(50%), GameHTML26/39(66.67%), PracticeHTML14/19(73.68%). These are disclosed gaps, not whole-application80% claims. Actual normal HTTP and Chrome exercise the new current reader/HUD/worker; final combined application coverage remains109. Client residual gaps include diagnostic branches61.25%, worker/error/bootstrap alternatives and some practice mount paths; the complete client denominator exceeds80% without changing a threshold.

Scoped ECC security review found no introduced issue. Authenticated identity still selects the subscriber's own projection; shared/player snapshots contain no private-credit map. New fixed readers validate the exact saved release/rules and own actor/coherence, and input sequencing/rate/finite bounds remain unchanged. UI uses existing escaped/textContent paths. The constant-only forward constraint migration preserves saved rooms/results, with its explicit rollback limit. The private worker retains bounded run/sequence/state/download/input cleanup and no platform financial path. No credential, owner/MFA, SMTP/provider, deployment or external publication was touched.

### Matched functional observations and remaining selection boundary

The passing six controlled runtime scenes use the same owned seed/layout and accepted100ms input intervals. N2 saved0.3.0 and0.4.0 begin with40 earned pickups; their different paths can collect different later issued food. Both old controls complete~5.724–5.726turns/20s with49body points/~212units of body and minimum older-trail distance~85.306. Both candidate ordinary scenes complete8.81474turns with48points/~208units and minimum0.0725917. N6 candidate scenes earn120, fill119bodypoints/~528units, then sustain8.59431 combined ordinary/boosted turns, including10s of paid boosted motion ending at100earned points; minimum older-trail distance0.0535234. Their private packet sizes, advance timings and exact numeric observations are preserved in the receipt. These are short controlled functional contrasts with a saved old movement reader, **not** replacement #98 baseline runs or acceptable-regression/capacity certification.

Dense geometry and seeded local food remain disclosed. Browser-local independently earned **boosted** overlap is not claimed: the40-point browser bodies are shorter than the boosted50-unit-radius circumference. The authoritative earned N6 boosted scene plus exact-resource/raw-turn/local-engine parity supplies that mechanism check; browser ordinary grown coils and real boost controls are independently observed. Small/medium/capped theoretical bounds and otherwise impractical collision/rounding edges use the approved supplementary narrow seam. This is a representative control matrix, not every mode/direction/size cross-product or human ergonomic acceptance.

#107 must extend the original ordinary-workload baseline and candidate launcher/readers for the actual48–119-point/208–528-unit envelope before final budgets/tactical choice. Preserve0.4.0's new curve and1-radian keyboard guard, earlier0.2.0/0.3.0 contracts/half-radian controls and private500ms HUD membership. The earlier overloaded N12 baseline, unattributed failures and unavailable GPU/physical/combined-target evidence remain unchanged. No final balance, universal FPS/fairness, higher capacity, staging or physical acceptance is claimed.

Next action: root's fresh independent merge review of this scoped commit and receipt; shared PR110/spec progress remains root-owned.
