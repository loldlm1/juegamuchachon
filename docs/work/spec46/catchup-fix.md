# Runtime catch-up correction (#53 follow-up)

Correct the repeated unchunked twelve-player five-minute public caller failure
under the unchanged five-second limit. Scope/authority remain in
[execution](../spec-46.md), [original #53](issue-53.md),
[spec](../../specs/snake-primitive.md) and [contact ticket](../../tickets/snake-primitive/07-fair-snake-contact.md).
No timeout, chunking, rules/release0.1.0, dependency, assertion or coverage
reduction is selected. ECC TDD alone replaces delegated Matt TDD; ordinary task
commits authorized, extra checkpoint commits not selected. Root owns shared
record/GitHub. No deployment/release/main merge, SMTP or money activation grant.

Resumed2026-11-04 on existing `worker/spec46-catchup-fix`, restored persistent
`tmp/agent-worktrees/spec46-catchup-fix`, own build/deps/private `.env.dev` and
PostgreSQL partition `spec46_catchup_resume`. Original review baseline remains
`fca48744c6aab723843178d94300b40856eb6285`. Prior `b2ca621` fast-forwarded through
record-only accepted39dac12/c2c1179. Lost `/tmp` work/logs are not current evidence.
Raw diagnostics below live in
`/home/loldlm/.codex/tmp/juegamuchachon-spec46/catchup-resume/`.
Historical normal4.96s/cover4.98s narrow passes do not resolve repeatability;
committed #58 at6ef6ca8 records705/706,90.39%, seed232443, with this caller failure.

Current phase: **worker local verification complete; fresh independent runtime
merger/acceptance pending**. Full backend coverage is measured atc12836e;
accepted #54 is merged and affected checks pass below. Target twelve-player
staging is separate and has not been executed by this correction.

## Changes and preserved behavior

- Build a32-unit swept-head-box cell index once per tick. Each food queries one
  cell, then retains the exact inclusive box and minimum `{distance,user_id}`
  test. A maximum7.5 step plus twice11 pickup radius spans29.5 units per axis:
  each head appears once in at most4 cells, at most4N stored entries. Dense
  cells still admit at mostN candidates per food; this reduces sparse work.
- Construct the exact rival list only for protected or returning actors, retaining
  sorted resolution and the evolving placements map. Ordinary vulnerable actors
  leave their already-moved entries unchanged.
- Cache immutable `{id,old,moved}` actors and both fixed radii within the existing
  contact call. Actor/filter/pair/victim/index order, all dying-body hazards,
  continuous convex solver predicates and arithmetic remain unchanged. No cache
  survives a call/tick.

Original food list/order, whole bundles/once pickup, prepaid boost, current-mass
retention/body budgets, collision-before-food/deadline, protection/return, natural
replacement/RNG, saved readers and all platform financial boundaries are retained.
The added six black-box geometry tests cover signed inclusive edges/endpoints,
interior tangency/near miss, earned boost/bundle once, nearest-distance/tie,
ordered remaining food/replacement and historical outside-arena motion across
all10 fixed/configured reader-duration variants. They supplement the unchanged
real authenticated HTTP/LiveView/Channel journey and settlement.

## Actual RED/GREEN and diagnostic evidence

All ExUnit commands use `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_catchup_resume bin/mix-local test`.

| Check / literal target | Actual result | Log |
| --- | --- | --- |
| Unchanged `test/juegamuchachon_web/snake_contact_journey_test.exs:47`, before production edits | **RED2/3**, seed235554,30.2s; N12 line83 expected terminal outcome, received unavailable. N2/N3 catch-up369941/582964us. Fresh compile/DB setup succeeded; no owned competing build/browser/image. | public-baseline.log |
| First cell index, same unchanged public target | **Failed2/3**, seed951751,36.3s; N12 unavailable. N2/N3 592713/791719us. | public-green.log (intended target name, not passing claim) |
| Cell index plus lazy rivals, same unchanged public target | **Failed2/3**, seed944997,37.7s; N12 unavailable. N2/N3 491991/731922us. | public-green2.log |
| Final three changes, same unchanged public target | **GREEN3/3**, seed143559,37.2s; N12 **3923551us**, N2/N3 423286/700565us, ordinary exact settlement/retry passed. | public-green3.log |
| `test/juegamuchachon/games/{snake_food,snake_contact,snake_boost,snake_comeback}_test.exs` (four actual paths) | Final **33 passed**, seed371345,5.8s. Earlier index33/33 and lazy33/33 also passed. | geometry-green3.log |
| Full `--cover --seed 232443` at productionc12836e | **702/702 passed**, **90.36% total coverage**,560.3s (78.5s async/481.8s sync), exit0; N12 **3816624us**, N2/N3 430105/705538us. | backend-full-cover.log |
| After accepted #54 integration: same four geometry paths plus full `test/juegamuchachon_web/snake_contact_journey_test.exs` | **41 passed**, seed72198,52.6s (2.9s async/49.6s sync); N12 **3606877us**, N2/N3 407812/696963us. | merged-affected.log |
| Strict original-model differential, all7 saved adapter readers×600 valid-input updates | **4200 complete state `===` equalities**, including food order, RNG, scores/body; original Snake/Comeback/Contact sources pinned from prechange integration, compiled only under private aliases. | differential-final.log |
| Exact public-input N12 pure prefix and full catch-up, same-VM original/final | First76 updates (earned food, simultaneous first contact, protected input) exactly equal; entire terminal state strictly equal. Original4941203us/final4274985us (~13.5% sample gain). This is supplemental model evidence, not authenticated acceptance. | compare-before-after3.log |

The first new bundle-body draft incorrectly expected immediate48→76 tail growth.
Corrected to55.5 on the first accelerated update, then76 after later paid motion;
pre-index six geometry tests passed (seed667758,1.0s). This setup correction is
**not RED**; intended RED is the actual unchanged public caller failure above.

Diagnostics distinguish call-tracing overhead from real time:

- Original OTP local `call_time`:1151498 food visits,13817976 head candidates,
  only1 exact distance; food closures23.033454s/42.423685s traced wall. Index
  reduces candidate visits to645, exact distance remains1. However same-VM
  untraced original/index5051158/4833923us gained only~4.3%; trace timings
  substantially overweight repeated call dispatch. Lazy rivals alone added no
  material gain in the next5031068/4815831us original/combined sample.
- Untraced2ms stack sampler after index/lazy:51678731 reductions,4037ms VM CPU,
  5217475us wall,1396 samples; Access.get top266 (~19%), food closure22. This
  identified repeated immutable saved-player/radius reads in contact scans.
- After per-call reuse:42440391 reductions,3493ms VM CPU,4007138us wall,
  1109 samples (`sample-after3.log`). Sampler overhead and host load apply;
  these are individual diagnostic samples, not an FPS/latency guarantee.
- Four-CPU local host reported load9.67 with substantial existing user GUI/RDP/
  browser CPU. Owned heavy phases were coordinated with the controls worker;
  unrelated desktop processes were neither stopped nor modified. No image
  build ran. No local sample establishes target resource-cap acceptance.

## Verification / remaining evidence

Final dev/test warnings-as-errors compilation, repository formatter and whitespace
checks **pass** (exit0, `compile-dev.log`, `compile-test.log`, `format.log`).
Full applicable backend coverage command above passes at the unchanged80% minimum:
Snake96.95%, SnakeComeback98.59%, SnakeContact98.80%; inherited
SnakeComebackProfile78.57% remains below the global target but total90.36% passes.
Actual generated coverage gaps in changed modules are inherited initializer/seed
fallbacks and degenerate segment handling (Snake126/132/139/144/355/366), exhausted
return-walk cases (Comeback235/254), and old segments wholly beyond a shortened
tail (Contact73). No gap was hidden by reducing thresholds or deleting tests.
The existing helper-loader warning for `test/e2e/support/snake_harness.ex` and
expected transactional-mail/injected-ledger failure logs remain; **all702 tests pass**.

No client code changed; no standalone semantic TS checker/linter is configured.
Scoped security/diff review: only server-owned bounded state participates in new
local indexes/tuples; no new dispatch, raw input, credentials, public selectors,
financial calls, persistent cache or external side effects. The original5s caller
and all game/monetary bounds remain unchanged. Independent merger acceptance is
still required. Local timings are samples with about1.08s normal/1.18s cover
margin in these runs, not repeatability/FPS/latency or target-cap guarantees.

Accepted #54 at4ff2a995b4fb442734bfaafc2a0f21fe7fb8b4f7 is merged cleanly
in task merged74ebd2. Source comparison confirms all three runtime production
files are identical to fully coveredc12836e, and client assets are identical to
accepted4ff2a99. Dev/test warnings-as-errors compilation, global formatter and
diff whitespace pass again (`compile-dev-merged.log`, `compile-test-merged.log`,
`format-merged.log`); the affected41 above exercises real public contact/boost/
protection/deadline/settlement with the merged templates. #54's unchanged client
59/95.19%, actual native/phone/Numpad browser and asset proof are inherited
explicitly from [its independent acceptance](merge-54.md). The full702 coverage
result executed atc12836e, not on this later merge; it is not rerun for unchanged
runtime plus accepted client/template changes, per coordinator instruction.

Next: return the clean task branch/SHA for fresh independent runtime merger
review/acceptance. No target deployment, whole-spec readiness or issue closure
is claimed; real12-active-player staging and final combined acceptance remain.
