# Independent runtime catch-up correction integration (#53)

Reviewed the [approved specification](../../specs/snake-primitive.md),
[contact ticket](../../tickets/snake-primitive/07-fair-snake-contact.md),
[original worker](issue-53.md), [original integration](merge-53.md),
[correction evidence](catchup-fix.md), project instructions, glossary and relevant
ADRs. Applied `ecc:security-review` and `ecc:verification-loop`. Routine review,
local integration and evidence commits remain authorized by the selected hybrid
execution; ECC alone replaces delegated Matt TDD for implementation. The
coordinator owns the shared execution record and GitHub updates. No deployment,
release, final main merge, SMTP or money activation was performed.

## Revisions and review

- Immutable main review baseline: `fca48744c6aab723843178d94300b40856eb6285`.
- Clean integration before merge: `9cca2fb71eff455f510a002d3c8b0264bc42fffe`.
- Clean, pushed worker `worker/spec46-catchup-fix` in
  `tmp/agent-worktrees/spec46-catchup-fix`:
  `736d9673252fa7cd33fcf74eaa2ccdb309baa115`.
- Conflict-free `--no-ff` integration:
  `2d2a9ad60b2316e63375d462588bd262fa70c8be`.
- Reviewed the complete actual correction: three runtime modules, six additional
  food-geometry tests and worker evidence. The integration preserved the
  coordinator's current `docs/work/spec-46.md` byte for byte.

No blocking correctness, security, regression or scope finding. Each eligible
swept head box enters every intersected 32-unit cell, including negative and
inclusive boundary coordinates. Food still passes the original exact inclusive
box and segment-distance predicates; the minimum `{distance, user_id}` tuple
still selects one whole pickup independently of candidate-list order. The food
list traversal, remaining-food behavior, replacement and RNG calls are unchanged.
Saved maximum motion7.5 plus twice the11-unit pickup radius spans29.5 units per
axis, giving at most four entries per head and4N stored entries. Dense cells can
still requireN exact candidates per food; this is a sparse-work improvement.

The lazy rival list retains the same sorted resolution and evolving placements
map for protected/returning actors. An ordinary vulnerable actor previously
reinserted the same moved value and now leaves it in place. Contact traversal
reuses immutable `{id, old, moved}` tuples and fixed radii inside one call; actor,
pair, victim, index and hazard order are preserved. Continuous solver predicates
and arithmetic are unchanged, including dying bodies as same-update hazards.
No cache survives the call. Boost, loss-before-food/deadline, retained mass,
return/protection, contract readers, release0.1.0 and financial boundaries remain
unchanged.

The public regression file, `GameRuntime` caller, configuration, dependencies and
lockfile have no correction diff. No timeout, assertion, rule or coverage
threshold was changed. The new index/tuples contain bounded server-owned state;
there is no new input dispatch, public selector, credential, query, persistent
cache, wallet call or external side effect. Scoped security search found no new
secret or unsafe execution path.

## Fresh merged verification

Main checkout/build was exclusive to this reviewer. The #58 worker held all
image export/compression, backend, browser and build work through the timed
acceptance window. Commands used the real `bin/mix-local` runner, private
`.env.dev`, local PostgreSQL, `ERL_FLAGS='+S 4:4'` and isolated
`MIX_TEST_PARTITION=spec46_merge_catchup`. Persistent logs are in
`/home/loldlm/.codex/tmp/juegamuchachon-spec46/catchup-merge/`.

Every command below exited0:

```sh
ERL_FLAGS='+S 4:4' bin/mix-local compile --warnings-as-errors
MIX_ENV=test MIX_TEST_PARTITION=spec46_merge_catchup ERL_FLAGS='+S 4:4' bin/mix-local compile --warnings-as-errors
MIX_TEST_PARTITION=spec46_merge_catchup ERL_FLAGS='+S 4:4' bin/mix-local test test/juegamuchachon/games/snake_food_test.exs test/juegamuchachon/games/snake_contact_test.exs test/juegamuchachon/games/snake_boost_test.exs test/juegamuchachon/games/snake_comeback_test.exs test/juegamuchachon/games/snake_configured_profile_test.exs test/juegamuchachon/games/snake_adaptive_profile_test.exs test/juegamuchachon/games/snake_adaptive_geometry_test.exs test/juegamuchachon_web/snake_contact_journey_test.exs test/juegamuchachon_web/snake_comeback_journey_test.exs test/juegamuchachon_web/snake_adaptive_journey_test.exs test/juegamuchachon_web/snake_duel_journey_test.exs test/juegamuchachon_web/snake_boost_journey_test.exs test/juegamuchachon_web/versioned_payout_test.exs test/juegamuchachon_web/settlement_test.exs --seed 53054
MIX_ENV=test MIX_TEST_PARTITION=spec46_merge_catchup ERL_FLAGS='+S 4:4' bin/mix-local run --no-start /home/loldlm/.codex/tmp/juegamuchachon-spec46/catchup-resume/differential.exs
ERL_FLAGS='+S 4:4' bin/mix-local format --check-formatted
git diff --check 9cca2fb HEAD
```

Focused ExUnit: **99/99 passed**, seed53054, **201.3s** (35.2s async,
166.1s sync), `affected-exunit.log`. This includes the unchanged authenticated
HTTP/LiveView/Channel contact journey, hostile-body ordinary/boost motion,
self-crossing, simultaneous losses, protected expiry, deadline ordering, all new
signed-cell/tangency/endpoint/nearest-bundle cases, old duel/adaptive/comeback
journeys, configured readers, exact payout/settlement and retry/history behavior.
Three lifecycle Postgrex client-exit diagnostics occurred; no test failed.

The unchanged public unchunked five-minute catch-up passed through the existing
five-second caller: **N12=4,124,124us**, **N3=713,942us**, **N2=396,523us**.
The N12 sample has about876ms margin. A dense supplemental geometry case with
12 actors,3840 held mass and3269 body points took **62,078us** during the async
geometry portion. These are local samples; they do not establish a50ms update
budget, repeatability, FPS, network latency or target resource-cap acceptance.

Independently repeated the strict original/final differential: **4200 complete
state `===` equalities**, seven fixed/configured saved adapter readers with600
valid-input updates each, `differential.log`. SHA256 comparison first confirmed
all three private original source files exactly match pre-correction integration
9cca2fb. The aliases exist only in that verification VM. This supplements the
public acceptance; it does not substitute a private fixture for genuine play.
Dev/test warnings-as-errors compilation, formatter and whitespace checks pass
(`compile-dev.log`, `compile-test.log`, `format.log`).

## Attribution and remaining limits

Inspected the actual worker intended RED: the unchanged public target ran after
successful compilation/database setup and passed2/3, with N12 returning
`:unavailable` at the ordinary terminal-outcome assertion. The two intermediate
failures and prior narrow historical passes remain recorded in
[worker evidence](catchup-fix.md); none was replaced by a timeout increase,
chunking, skipped test or weaker assertion. No implementation edit was needed
during this independent review.

Inspected the worker's full backend log: **702/702 passed**, **90.36% total
coverage**, seed232443,560.3s at production`c12836e`; its unchanged N12 passed
under coverage at3,816,624us. Direct source comparison confirms all three changed
runtime modules are identical at c12836e, worker736d967 and merged2d2a9ad.
The full result is attributed to that executed revision, not claimed as a new
merged full run. Snake96.95%, SnakeComeback98.59%, SnakeContact98.80%; the
inherited SnakeComebackProfile78.57% module gap remains disclosed. The unchanged
project-wide80% minimum passes. Existing full-run helper-loader and expected
negative-path diagnostics and defensive/initializer gaps remain in the worker
record.

Accepted #54 client/assets/templates are byte-identical to4ff2a99, so its
[independent asset/client/browser checks](merge-54.md) are inherited explicitly.
This correction changes no client code, dependency, endpoint or template; no
redundant asset, Node or browser run was added. No standalone semantic TypeScript
checker/linter is configured. The fresh merged public/geometry/legacy/financial
checks above cover the changed backend behavior. Final assembled whole-spec
verification remains required after the remaining tickets integrate.

Local correction acceptance **PASS**. Target/staging acceptance **NOT PERFORMED**;
real twelve-active-player staging remains separate required evidence. No
whole-spec readiness, release, deployment, issue closure or main-merge claim is
made. Next: coordinator records this accepted prerequisite, resumes #58 and
starts #56 from the accepted integration tip.
