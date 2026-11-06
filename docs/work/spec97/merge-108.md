# Ticket 108 independent merge review

Disposition: **accepted for this local preserved access/operations milestone**. [Approved ticket](../../tickets/backend-alignment/published-bodies/11-current-product-access-and-operations.md), [approved specification](../../specs/backend-alignment-and-culebreo-tuning.md), [worker contract and ECC RED/GREEN](issue-108.md), [portable observations](issue-108-observations.json), [shared execution record](../spec-97.md). Final gameplay selection, combined coverage and frontend handoff remain #107/#109.

| Revision | Evidence |
| --- | --- |
| Immutable original review baseline | `e3fbde0dcb579cf3cadfff2155c006240542526c`, unchanged. |
| Integration before review | Clean `spec/97-backend-alignment` at `8f95ed1b3bf6a90a613309253a188263a1e0e9b7`. |
| Reviewed worker | Clean `worker/spec97-issue108` at `a1408f7c57ff3ae1e25872ebc30a202a7804f8ab`, including that integration. |
| Local merge | `880b2422cb20f7e002c4bf5915e4e6dce59e4aaf`, `--no-ff`, no conflicts; its entire tree equals the worker. Application/configuration/test/dependency equality was rechecked after validation. |

Read the project/recovery/hybrid execution instructions, exact published ticket, approved specification, glossary/relevant ADRs, identity guidance, implementation/tests and receipts. Applied ECC security-review/verification-loop. No blocking product finding or review fix was required; the merger did not reenact the worker's attributed ECC-only RED/GREEN cycle. The initial unavailable Floki helper was setup failure; native intended RED was the actual `Serpientes` heading versus required `Culebreo`, followed by the same focused GREEN4/4.

## Contract and source review

The eight production files change current display labels to **Culebreo**, retain the explicit “Antes llamado Serpientes” alias and explain closed competition using the existing availability predicate. Stable `snake-primitive` identity, `serpientes-preview` slug, legacy launch/practice routes and saved release/rules meanings are unchanged. Historical ranking identity remains #100/#101 support, reconciled in #109. Future concepts stay unavailable; the local preview needs no server feed. The two design documents only link current application evidence while retaining their historical synthetic attribution.

Reviewed independent master/per-game mode gates and executable-runtime checks; signed-out login, unverified Práctica, eligible competition and missing-name completion keep their server meanings. Current participation is account-derived and read-only. A waiting reservation survives a second same-account tab while the original connection remains; losing the last waiting connection still releases it. New-admission closure cancels waiting offers normally while running rejoin keeps the same match/Entrada and advancing finite clock. Browser operating evidence retains saved25-chapita/20%/60-second conditions despite later settings, independent fixture settings and exact saved running settlement.

Account consent version/date, seven-day purpose/address-bound proofs, fifteen-minute reset, ten-minute settings admission and separate twenty-minute mutation checks retain their existing predicates. Deliberate mail limits, generic public feedback, normal sessions/CSRF/private headers, independent administrator/MFA authority, per-game statistics and private account/movement inspection are preserved. No synthetic account fixture grants a real exception. No arbitrary balance/winner action, administrative audit trail or new auth/mail/financial subsystem is introduced.

Security and byte guards against `8f95ed1` confirm unchanged shared game client/CSS, physics/profiles and historical readers, account/authentication, mail, diagnostics, financial modules, migrations, launchers/configuration, dependency manifests and locks. Accepted0.5.0 feedback remains intact. Reconciliation of the worker's Catalog/GameSettings/GameComponents conflicts retains the accepted0.5.0 implementation plus reviewed display changes, including the feedback-rule label. Added production lines contain no credential or unsafe input/DOM path. Browser changes add only the exact owned108 database to existing explicit allowlists and preserve assertions, timeouts, CSRF, private artifact suppression and generated local identities.

## Browser and private evidence attribution

Independently verified **25 native log hashes**, **13 current source hashes**, **9 normal-harness source hashes** and **3 passing coverage-export hashes**. Normal Chrome **2/2 PASS** belongs to application source `321615c`, game0.4.0 source disabled in the ordinary account/admin harness; it is not a new0.5.0 browser run. Current0.5.0 source `d0cdf935` has the actual **3/4 attempt**: catalog, unverified Práctica/proof/no-extra-mail and per-game operations/rejoin passed; diagnostics failed at50.0s only at its final existing no-start journal read with `storage_unavailable`.

Native setup evidence confirms the configured incident directory equaled the selected path, did not exist, and no journal process was started by that read. Provisioning only the owned0700 directory and restoring only the owned108 database's master flags after the prior admin case closed them allowed the **unchanged diagnostics-only1/1 replay to PASS,52.7s**. No application/test source, assertion, timeout, storage/privacy guard or reader behavior changed. These are separate attempts, never a fabricated consolidated4/4 or6/6.

Re-read the actual retained journal: **20 records =11 server +9 browser**, one0600 segment in the0700 directory; expected auth/subscribe/reply/valid-state/first-draw observations, game0.5.0 and pending socket context, **zero forbidden credential/user/email/token/context/traffic/payload keys**. Existing no-start read remains read-only and fail-closed. Current persisted tests independently verify that reporting/storage failure cannot interrupt authentication, authoritative input or once-only settlement. No fresh browser or unchanged134-case client replay was needed for this display-only integration.

## Independent current-source verification

Executed at merge `880b2422`, platform0.1.0/game0.5.0/design0.2.0, using trusted private `.env.dev` through `bin/mix-local`, preserved PostgreSQL127.0.0.1:55476, `ERL_FLAGS='+S 4:4'` and isolated `MIX_TEST_PARTITION=spec97_merge108`. Private0700 `/tmp/jm-spec97-merge108-private` holds0600 logs/helpers and exact command/source/export provenance. No dependency installation or target operation occurred.

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_merge108 bin/mix-local test \
  --cover --export-coverage merge108-passing \
  test/juegamuchachon_web/snake_availability_rendering_test.exs \
  test/juegamuchachon_web/snake_practice_journey_test.exs \
  test/juegamuchachon_web/staging_catalog_test.exs \
  test/juegamuchachon_web/account_journey_test.exs \
  test/juegamuchachon_web/terms_journey_test.exs \
  test/juegamuchachon_web/email_verification_journey_test.exs \
  test/juegamuchachon_web/password_reset_journey_test.exs \
  test/juegamuchachon_web/bounded_account_mail_test.exs \
  test/juegamuchachon_web/mail_delivery_failure_test.exs \
  test/juegamuchachon_web/account_mail_persistence_test.exs \
  test/juegamuchachon_web/live/user_live/settings_test.exs \
  test/juegamuchachon_web/admin_room_settings_test.exs \
  test/juegamuchachon_web/per_game_settings_test.exs \
  test/juegamuchachon_web/admin_mode_draining_test.exs \
  test/juegamuchachon_web/admin_inspection_test.exs \
  test/juegamuchachon_web/admin_movements_test.exs \
  test/juegamuchachon_web/game_diagnostics_test.exs \
  test/juegamuchachon/diagnostics/envelope_test.exs \
  test/juegamuchachon/diagnostics/journal_test.exs \
  test/juegamuchachon/diagnostics/control_test.exs
ERL_FLAGS='+S 4:4' MIX_ENV=test bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' MIX_ENV=dev bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' MIX_ENV=dev bin/mix-local assets.build
ERL_FLAGS='+S 4:4' bin/mix-local format --check-formatted
```

| Check | Actual result |
| --- | --- |
| Current real PostgreSQL/HTTP/LiveView/Channel access/operations/diagnostics selection | **174/174 PASS**, seed959997, **73.8s ExUnit**,112.968s command including new-partition setup/instrumentation. Zero failed/excluded cases. This is a new current0.5.0 run, separate from the worker's pre106174 and post10617. |
| Build | Test/dev `--warnings-as-errors` PASS,0 compiler warnings,11.558s/12.896s; assets PASS6.650s; global format PASS5.705s. |
| Direct static/security checks | Five changed TS syntax checks under Node24.16.0, three launcher `bash -n` checks, JSON, five changed Markdown documents/111 local targets with0 missing, whitespace, secret/source/historical/dependency guards PASS. No standalone TypeScript checker or linter is configured. |
| Browser/target | Reviewed attributed native attempts above; no new Chrome run. Combined staging/physical NOT PERFORMED, intentionally deferred. |

The private post-run summary filter initially matched expected transactional-mail failure warnings from failure-path tests. Exact174-passed summary and runner exit0 were confirmed; no test/source edit or repeat was needed.

Only **one passing current export**, `merge108-passing.coverdata`, contributes below. Standalone no-start analysis deduplicates executable source lines, omits generated line0 and counts a line covered when any call count is positive. Current source hashes were rechecked after analysis. No pre106/post106 worker exports are imported or unioned.

| Module | Covered/source lines | Measured coverage |
| --- | --- | --- |
| Catalog |17/17|100%|
| GameSettings |32/32|100%|
| PageController |42/46|91.30%|
| UserAuth |66/90|73.33%|
| Accounts |128/160|80%|
| UserToken |40/43|93.02%|
| AccountDelivery |28/28|100%|
| UserLive.Settings |68/72|94.44%|
| Admin.RoomSettings |64/74|86.49%|
| Admin.Inspection |42/43|97.67%|
| Admin.Movements |85/86|98.84%|
| Diagnostics |30/34|88.24%|
| Diagnostics.Envelope |59/60|98.33%|
| Diagnostics.Journal |92/99|92.93%|
| Diagnostics.Store |107/115|93.04%|
| Diagnostics.Control |144/160|90%|
| GameDiagnosticController |37/40|92.50%|

UserAuth remains partial in unchanged remembered-session/rotation/error branches; PageController omits onboarding/alternate launch branches. Exact source hashes/uncovered lines are retained in the private coverage JSON. These are focused line metrics, not overall/branch/function coverage; no global80% claim or threshold waiver is made. Required full current backend>=80%, separate client coverage and final fresh Standards/Spec reviews remain #109/final gates.

SHA256 provenance: current persisted log `2eded21d85e7a09a5b7543053788a299f44cb6840964a571753a034506ee2b16`; passing export `9dbf736b38d6748132ef8755ec93f68fb2c25799f78d532aa86bc8d18accdd63`; coverage JSON `625ad00034cfcf9cf6b097fe59e5553c3717bdda50cb634eb1826d79e90d3ffe`; source/log evidence index `92140b68c13c5ec5a0b01273aa8d943c442ef1371c50fbee3b91ba8c1ba5e82e`. The index retains all build-log hashes and changed-source identities; raw private evidence stays outside Git.

## Remaining work and handoff

The heavy-resource lease was released after all executable checks and before receipt work. Zero merger-owned BEAM/node/inotify/Chrome processes remain and4508 has no listener; four preexisting Chrome DevTools MCP connector services were identified as unowned and preserved. Only this receipt and the shared record differ from the worker after integration. Root alone owns GitHub/PR110 publication; no push, issue closure, main merge, release, deployment, staging, SMTP/provider, credential or physical operation occurred.

Ten of twelve tickets are now locally accepted. #107 retains original-source workload extension, actual matched quality budgets, final cost/curve/release and saved-condition compatibility. #109 retains all170 stories/30 capabilities, working versioned frontend handoff, full current coverage and final combined checks/reviews. Next: coordinator publishes this acceptance and continues #107's quiet measurement window. The whole specification/PR is not ready for final acceptance.
