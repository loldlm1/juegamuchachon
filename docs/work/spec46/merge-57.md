# #57 — independent game operation integration

Reviewed the [approved issue](https://github.com/loldlm1/juegamuchachon/issues/57),
canonical issue snapshot, [specification](../../specs/snake-primitive.md), glossary,
ADRs 0009–0011, [game standard](../../agents/games.md), actual worker diff and
[worker evidence](issue-57.md). Applied `ecc:security-review` and
`ecc:verification-loop` under the installed hybrid execution contract. The
selected 2026-11-03 execution authorizes this routine local merge and evidence
commit; the coordinator retains shared GitHub and execution-record ownership.

## Revisions and review disposition

- Immutable original main baseline: `fca48744c6aab723843178d94300b40856eb6285`.
- Clean integration before merge: `c286ac0bf6f6d30211d145b374412703defcd5ac`.
- Clean worker `/tmp/jm-spec46-issue57`, branch `worker/spec46-issue57`, final
  `fe65ff14f704c985b559e36bd46704c50153ffbb`, already containing that integration
  tip. Reviewed all 33 changed files against that fork.
- Conflict-free ordinary `--no-ff` merge:
  `de94679144e29c5d5bc723cfe7a6a2df7612dd97`. No implementation edits were needed.

No blocking correctness, security, regression or scope finding. Per-game rows
are the effective future-condition source. Read defaults do not initialize rows;
the migration copies original fixture conditions, including historical fractional
Entrada and closed switches. Compatibility operator readers now use the child
record. No room, saved contract or historical receipt is rewritten.

Row 1 still serializes constructors, joins, starts, settings edits, settlement
and recovery. Selected edits acquire it before owner/User/session and financial
locks; children introduce no independent correctness lock. The unchanged total
room cap and operator-authorized ceiling constrain the competing child ceilings.
Mode/ceiling edits release only cancelled waiting reservations; running commands,
deadline results, once-only settlement and recovery remain available. The distinct
owner/fresh-MFA master form snapshots missing child defaults before changing the
global switch, preserves child switches on reopening, and cannot be bypassed by
a selected-game edit. Existing CSRF, rate/size limits, exact fields and locked
authorization rechecks remain in force.

Configured duration is saved at 30–300 seconds, default 300. Current offers use
the explicit configured-comeback variant; the earlier configured-boost variant
and duel/adaptive/fixed-comeback readers retain their exact maps under release
0.1.0. Both server and Canvas validate the selected finite bounds. The existing
all-count adaptive feasibility and precision checks govern new whole Entradas;
there is no new payout implementation or wallet. Statistics filter the selected
game and use original committed entries and saved settlement/refund receipts,
with no fee from cancelled waiting reservations or recalculation from current
settings. SQL input remains bound; dynamic migration SQL uses trusted schema
expressions. No dependencies, credentials, deployment settings or hooks changed.

## Fresh integration verification

The main checkout was exclusive to this reviewer. ExUnit used local PostgreSQL,
`MIX_ENV=test`, `MIX_TEST_PARTITION=spec46_merge57`, `ERL_FLAGS='+S 4:4'` and
`bin/mix-local`. Node commands prepended
`/home/loldlm/.asdf/installs/nodejs/24.16.0/bin` to PATH.

Primary command: `bin/mix-local test` with these exact targets:

```text
test/juegamuchachon_web/per_game_settings_test.exs
test/juegamuchachon_web/per_game_settings_concurrency_test.exs
test/juegamuchachon_web/admin_room_settings_test.exs
test/juegamuchachon_web/admin_room_settings_concurrency_test.exs
test/juegamuchachon_web/admin_mode_draining_test.exs
test/juegamuchachon_web/mode_draining_concurrency_test.exs
test/juegamuchachon/games/snake_configured_profile_test.exs
test/juegamuchachon/games/snake_adaptive_profile_test.exs
test/juegamuchachon/rooms_quote_integrity_test.exs
test/juegamuchachon/recovery_concurrency_test.exs
test/juegamuchachon_web/settlement_concurrency_test.exs
```

**68 passed**, seed 699360, 40.8s; log
`/tmp/jm-spec46-merge57-focused.log`. This includes the actual HTTP→LiveView→Channel
configured match, continued input under closed child and master, unchanged saved
fee/duration, duplicate settlement, original statistics, reopening without
opening a closed child, and genuine independent PostgreSQL backend races for
capacity/settings/auth revocation/draining/settlement/recovery. SQL integrity
tests insert malformed rows directly and observe actual CHECK rejection.

Compatibility command: `bin/mix-local test --seed 57057` with these exact targets:

```text
test/juegamuchachon/games/snake_offer_constraints_test.exs
test/juegamuchachon_web/snake_duel_journey_test.exs
test/juegamuchachon_web/snake_adaptive_journey_test.exs
test/juegamuchachon_web/snake_comeback_journey_test.exs
test/juegamuchachon_web/snake_boost_journey_test.exs
test/juegamuchachon_web/admin_inspection_test.exs
test/juegamuchachon_web/admin_mfa_test.exs
test/juegamuchachon_web/admin_lifetime_test.exs
test/juegamuchachon_web/staging_catalog_test.exs
test/juegamuchachon_web/practice_journey_test.exs
test/juegamuchachon_web/game_transport_test.exs
test/juegamuchachon_web/rooms_readiness_concurrency_test.exs
```

**112 passed**, 175.7s; log `/tmp/jm-spec46-merge57-compatibility.log`. Existing
global views, stale/revoked/MFA guards, unpublished-game restrictions, historical
fractional quotes, saved variants and public deadline/transport/readiness behavior
remain intact. Two expected Postgrex client-exit diagnostics occurred in lifecycle
tests; neither was a test failure. Combined fresh ExUnit: **180 passed**.

Other executed commands:

```sh
node --test --experimental-test-coverage assets/js/snake/*.test.ts
node --test test/benchmark/protocol.test.mjs
node --check assets/js/game.js
node --check assets/js/snake/protocol.ts
node --check assets/js/snake/render.ts
node --check assets/js/snake/index.ts
MIX_ENV=dev ERL_FLAGS='+S 4:4' bin/mix-local compile --warnings-as-errors
MIX_ENV=dev ERL_FLAGS='+S 4:4' bin/mix-local assets.build
ERL_FLAGS='+S 4:4' bin/mix-local format --check-formatted
bash -n bin/mix-local bin/e2e-mix bin/e2e-server
git diff --check c286ac0 HEAD
```

All above exited 0. Native **24 passed**, **92.81% lines / 92.18% branches /
89.61% functions**; log `/tmp/jm-spec46-merge57-native.log`. Protocol, controls,
renderer and transport have 100% line coverage; mount remains 67.57% with DOM/error
branches uncovered in native tests. Benchmark protocol **6 passed**; log
`/tmp/jm-spec46-merge57-protocol.log`. No separate TypeScript checker/linter is
configured. Assets were built with the pinned Node version.

## Attributed coverage and acceptance limits

Independently inspected the worker's fresh full log and verified that only tests
and evidence changed after production revision `1f01f0b`: **665 passed**, seed
660278, 447.5s, **90.08% total coverage**. GameSettings 100%, ConfiguredProfile
93.10%, RoomSettings 86.49%, Rooms 93.80%, Inspection 97.67%. Log:
`/tmp/jm-spec46-57-assembled-full.log`. This full measurement was not rerun by the
merger; the focused suites above execute the later test extensions on the actual
merged revision. The worker record preserves the earlier failed full/setup run
and actual ECC RED/GREEN evidence rather than treating those failures as acceptance.

The worker's final actual Chromium owner/player journey passed 1/1 in 2.0m; log
`/tmp/jm-spec46-57-browser-assembled2.log`. Reviewed the executable browser test and
its attribution to unchanged production code: ordinary owner/MFA selection,
infeasible settings, preserved 60s quote/reservation, independent fixture defaults,
cancelled reservation release, actual configured 30s Canvas and countdown, global
draining while running, saved result and original 7.50 fee statistics. Browser
coverage is not numerically combined with native coverage, and the browser run
was not repeated by the merger.

Fresh migration probes exited 0 using separate owned test databases:

```sh
MIX_ENV=test ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge57_backfill bin/mix-local ecto.create --quiet
MIX_ENV=test ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge57_backfill bin/mix-local ecto.migrate --to 20261103020000 --quiet
MIX_ENV=test ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge57_backfill bin/mix-local run /tmp/jm-spec46-57-backfill-before.exs
MIX_ENV=test ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge57_backfill bin/mix-local ecto.migrate --quiet
MIX_ENV=test ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge57_backfill bin/mix-local run /tmp/jm-spec46-57-backfill-after.exs
MIX_ENV=test ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge57_order bin/mix-local ecto.create --quiet
MIX_ENV=test ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge57_order bin/mix-local ecto.migrate --to 20261103020000 --quiet
MIX_ENV=test ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge57_order bin/mix-local run /tmp/jm-spec46-57-order.exs
MIX_ENV=test MIX_TEST_PARTITION=spec46_merge57 ERL_FLAGS='+S 4:4' bin/mix-local compile --warnings-as-errors
```

Reviewed the three short probe scripts before executing them. Normal
030000→040000 backfill preserved actual fixture entry 1034, fee 1525bps, maximum
4, duration 90 and both closed modes, plus the old offered fractional conditions
and NULL release/duration. Reading the snake default left its child row absent.
The reverse 040000→030000 probe preserved a pre-existing configured offer and
its exact frozen contract, admitted fixed and configured comeback variants, and
rejected NULL releases/durations through PostgreSQL CHECK violations. Its expected
reverse-version warning is recorded, not hidden. Both orders now retain the outer
non-NULL snake release guard and require configured duration; valid historical
fixture and fixed-duration rows remain readable. Log:
`/tmp/jm-spec46-merge57-migrations.log`.

Local ticket acceptance passes. No unresolved implementation finding. This is
local prerequisite acceptance, not combined spec/PR readiness or target acceptance.
No staging deployment, target measurement, production/SMTP or cash activation,
main-branch merge, GitHub update or shared-record edit was performed. Actual
artifact/admission compatibility remains #58 work; contact mechanics, Práctica,
remaining primitive work and the real twelve-player staging baseline retain their
selected ticket ownership. Next: coordinator may release #53's configured-contact
composition against this accepted tip and continue the selected scope.
