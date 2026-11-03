# Independent integration evidence — #47

Scope: [ticket #47](https://github.com/loldlm1/juegamuchachon/issues/47),
[approved specification](../../specs/snake-primitive.md), and
[worker evidence](issue-47.md). Reviewed under the authorized 2026-11-03 hybrid
execution; shared execution/GitHub updates remain coordinator-owned.

## Review and integration

- Both checkouts were clean before integration. Integration branch
  `spec/46-snake-primitive` started at
  `5ce3a2a9c30f7f78d784a2aae1f1eec8e48a7a1d`; worker branch
  `worker/spec46-issue47` supplied
  `9225d2c08282915b67e97698836a7446633d76db`, already based on that tip.
- Independently read the ticket, parent specification, glossary, game standard,
  relevant ADRs, worker evidence and complete code/test diff. Applied focused
  `ecc:security-review` and `ecc:verification-loop` guidance. No material finding
  or code adjustment was required.
- Game, adapter and saved-profile decisions use a fixed code allowlist; no dynamic
  module resolution, plugin registration, dependency, migration, game publication
  or client outcome/award selector was added. Existing session, roster, sequence,
  rate and terminal validation remain platform-owned. Persisted catalog flags and
  administrator sessions cannot enable the private fixture in production.
- Saved supported contracts retain the original rules, fee, payout arithmetic,
  residual-cent order and legacy receipt shape. Metadata-only quoted reservations
  still permit owned replay/release without enabling new paid admission. Settings
  changes continue to affect future offers.
- The singleton settings row remains the shared admission/financial gate. Room
  mutations retain their existing gate, ordered User and wallet locks; settlement
  retains gate, Match, ordered User and wallet locks. Pure profile arithmetic has
  no wallet authority. Recovery and once-only operation boundaries remain intact.
- Ran `git merge --no-ff worker/spec46-issue47 -m 'merge: preserve fixture game integration boundaries (#47)'`.
  It merged without conflicts as
  `6c55f765bf180196970d13dc59cd22b3f1818b20`; parents are the integration and worker
  SHAs above. The immutable whole-spec review baseline remains
  `fca48744c6aab723843178d94300b40856eb6285`.

## Independent integration validation

In the integration checkout, ran:

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge47 bin/mix-local test \
  test/juegamuchachon_web/game_integration_journey_test.exs \
  test/juegamuchachon_web/game_transport_test.exs \
  test/juegamuchachon_web/staging_catalog_test.exs \
  test/juegamuchachon_web/rooms_journey_test.exs \
  test/juegamuchachon_web/rooms_readiness_live_test.exs \
  test/juegamuchachon/game_runtime_test.exs \
  test/juegamuchachon_web/settlement_test.exs \
  test/juegamuchachon_web/versioned_payout_test.exs \
  test/juegamuchachon/recovery_test.exs \
  test/juegamuchachon_web/rooms_concurrency_test.exs \
  test/juegamuchachon_web/rooms_readiness_concurrency_test.exs \
  test/juegamuchachon_web/admin_room_settings_concurrency_test.exs \
  test/juegamuchachon_web/settlement_concurrency_test.exs \
  test/juegamuchachon/recovery_concurrency_test.exs
ERL_FLAGS='+S 4:4' MIX_ENV=test MIX_TEST_PARTITION=spec46_merge47 bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge47 bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge47 bin/mix-local format --check-formatted
git diff HEAD^1 HEAD --check
git diff --check
```

All commands passed. ExUnit: **100 passed**, 78.9 seconds, seed `926671`;
database `juegamuchachon_testspec46_merge47`. Log:
`/tmp/jm-spec46-merge47-acceptance.log`. The suite includes the authenticated
owner-to-wallet journey, negative authorization/replay and production gating,
historical payouts/receipts and actual independent PostgreSQL admission, readiness,
owner-settings, settlement and recovery races. A disconnected database client was
logged during exercised runtime failure/recovery; the suite finished successfully.
Both development/test compiler checks, formatting and whitespace checks passed.
There is no separate configured typecheck/lint runner for these changed Elixir
files. Manual diff/security inspection found no added secret or unsafe dynamic
selection.

The worker's retained full coverage log was independently inspected:
`ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_47 bin/mix-local test --cover` recorded
**578 passed**, 314.5 seconds, seed `476931`, **89.04%** total coverage against the
80% minimum (`/tmp/jm-spec46-issue47-coverage.log`). Contracts measured 100%,
Integration 91.67%, FixtureProfile 97.96%, FiniteFixture 97.37%, Session 93.04%,
Rooms 94.08% and Settlements 96.83%. The merger did not rerun full coverage;
integration introduced no additional implementation changes. Existing defensive
and error branches remain uncovered. Worker evidence also records six guarded
browser and six Node protocol passes; those were not rerun by the merger because
no browser or protocol asset changed.

## Disposition and limits

Ticket #47's required local preservation and negative/concurrency acceptance is
satisfied on the integration branch. **The #47 prerequisite for #49 is satisfied**:
its implementation is integrated and the required affected acceptance passed.
This unlocks the isolated snake-duel implementation; it does not establish #49's
snake behavior or completion.

No unresolved ticket finding remains. No target deployment, SMTP/cash activation,
main merge, staging gameplay/performance acceptance or whole-spec readiness is
claimed. The later real-snake acceptance and final combined Standards/Spec review
remain required by the parent execution. Next action: the coordinator records this
integration and may start #49 from the current integration tip.
