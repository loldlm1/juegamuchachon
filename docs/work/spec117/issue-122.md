# T05 / #122 — Rebulú room operations

Scope: [T05](../../tickets/pixi-puzzle-game-adaptations/05-rebulu-room-operations.md), parent [#117](https://github.com/loldlm1/juegamuchachon/issues/117). Worker `worker/spec117-issue122` started at accepted integration `db7c9fb5de757099170d35aa53e61210c103cea7`; T04 prerequisite merge `c099b5b8f6246514fdb3f99f3ac777bcecbdcab6`. Immutable original review baseline `fd99041df35790d87107f0240b1e9cd1f1a6a899`. Shared execution record/GitHub remain coordinator-owned. Routine scoped commits/local integration are authorized by the selected hybrid execution; no final main merge, release, deployment, hosted preview, credential provisioning or raster generation.

## Implemented boundaries

New ordinary policies/offers use minimum2/maximum6. Shared saved-profile and payout readers keep2–12. The private compatibility fixture has explicit guarded legacy configuration/opening; its test helper retains the twelve-seat frozen-headroom test. Retired Snake profile helpers and an explicit guarded compatibility dispatch for the unchanged private operator preserve saved backend/benchmark contracts. That dispatch exactly requires the existing fixture environment/flag, Local/Test mailer and Mock payment adapter; wrong-context and production negatives reject it. No historical CHECK, saved row, rule, RNG, payout helper or game client is narrowed or repriced. Existing Culebreo public retirement remains enforced.

New aggregate configuration defaults4, each game defaults2, with separately configured `ROOMS_CAPACITY_LIMIT` default4 (strict1–100). The forward migration changes database defaults only; existing administrator choices, including aggregate2, stay unchanged. Admin exposes aggregate and per-game values, validates actual public allocation totals and the operator ceiling, and shows stored conflicts. Currently `GameSettings.public_keys/0` contains only real Rebulú. T10 must add actual ¡Qué Bolas! configuration to this same sum and verify Rebulú3 + Bolas2 requires aggregate/operator≥5. There is no reserved Bolas row, runtime, offer or ghost capacity. Four rooms/24 places is the initial two-game allocation; current Rebulú automatically offers at most its own initial2.

`Rooms.replenish_offers/0` explicitly selects Rebulú before capability/runtime checks. Existing `Rooms.Runtime` invokes it on its one-second poll; no scheduler or daemon is added. Under the existing row1 gate it enforces incompatible waiting cancellation/releases, honors global/per-game modes and draining, counts all games' waiting/running rows (including pending settlement), quotes current terms and inserts at most10 offers per poll within all caps. Committed cancellation, settlement or refund releases capacity. Terminal mechanics alone never does. Offered/running/historical terms remain immutable.

T04's connected-only start, captured valid runtime birth and poststart seat retention are preserved. Actual tests exercise two through six, countdown nonextension/reset, all-retained-ready, full connected versus reservations, pending release, duplicate tabs, seventh refusal and atomic commitment.

## Acceptance mapping

| AC | Evidence |
| --- | --- |
|1 · six seats/account isolation | `rebulu_room_operations_test` defaults/boundary; `rebulu_room_concurrency_test` real sixth-seat race; historical fixture/headroom and Culebreo readers retained |
|2 · actual2–6 countdown | Parameterized actual2–5 sixty-second cases and six-connected full start; controlled below-two reset/nonextension |
|3 · ready/full/deadline | Actual early-ready financial starts2–5, six reservations waiting, six connected unready start, pending reservation blocks ready but not deadline |
|4 · atomic start/release | Distinct PostgreSQL backend race for tick/ready/leave/connect, two once-only commits and one pending release; started disconnect retains frozen roster |
|5 · coherent administration | Actual MFA owner HTTP/API aggregate/per-game edits, rejected sums/ceilings/seven seats, preserved explicit conflicts; nonsecret parser validation |
|6 · saved conditions/history | Future-term100→101→200 isolation, explicit twelve-seat waiting cancellation/release without row rewriting, preserved frozen historical headroom/readers |
|7 · bounded replenishment | Actual process poll, capability/runtime/private/retired negatives, global draining with spare aggregate slot, pending/rejected settlement occupation, concurrent settlement/cancel/admin/poll |
|8 · actual count finances | Real authoritative private-board legal actions for2–6 distinct scores, independent exact schedules, all-zero ties, once-only fee/replay; actual101-entry/15.55% three-way residual tie |
|9 · focused evidence | Focused RED/GREEN, selected PostgreSQL regressions, one-context short lobby browser, current source hashes/coverage and build/format/security review; final executed results below |

## TDD evidence

ECC `tdd-workflow` is the sole implementation cycle; Matt TDD/nested orchestration and extra checkpoint commits are not used. Initial test setup had a local `Phoenix.ConnTest.connect/2` import collision; that compile failure is not RED evidence. Corrected first executable run: **8 cases,6 pass/2 intended failures** for missing `Rooms.replenish_offers/0` and old defaults; same target then **8/8 PASS**. Admin selection revealed missing Rebulú rule label (actual function-clause failure), then **11/11 PASS** with aggregate UI. Explicit stored/operator conflict had a valid failing missing-banner assertion before implementation.

The actual finance extension passed **22/22**. Combined room/finance/race/poll target passed **26/26**,35.5s tests. Initial independent-runtime race attempts had sandbox ownership, excessive checkout contention and stale Ecto restoration setup failures; corrected with auto-mode, at most4 contenders and a fresh wallet read. Those failures are retained privately and are not counted as product RED or financial defects.

Independent expected prize schedules (minor units), from entries10000/fee1500bps:

| N | Rank prizes | Gross / fee / pool |
| --- | --- | --- |
|2|12000,5000|20000/3000/17000|
|3|12100,8600,4800|30000/4500/25500|
|4|12200,9800,7500,4500|40000/6000/34000|
|5|12300,10300,8900,6700,4300|50000/7500/42500|
|6|12400,10900,9600,8100,6000,4000|60000/9000/51000|

Six nets are+2400,+900,−400,−1900,−4000,−6000. Every default all-zero tie pays8500/net−1500. Actual saved entry10100/fee1555bps/N3 gives gross30300, fee4711, pool25589, ascending-user prizes8530/8530/8529 and nets−1570/−1570/−1571. Each score comes from permitted actions on its actual server-owned board; no fixture chooses a result or credits a client score.

## Final local verification

All substantial commands were serialized through `flock /home/loldlm/.local/state/juegamuchachon/spec117/verification.lock`, `ERL_FLAGS='+S 4:4'`, owned test partition `_spec117_i122` and existing PostgreSQL `127.0.0.1:55476`. Trusted `bin/mix-local` and `bin/e2e-server`→`bin/e2e-mix` alone load the ignored private `.env.dev`; no values were copied or printed. Exact command/result logs and source manifests are private under `/home/loldlm/.local/state/juegamuchachon/spec117/issue122/`, mode0600. Failed PostgreSQL reporters can include session mailboxes; no raw authenticated output is committed.

The first source-equal169-case selection had167 PASS/2 old expectations (initial operator allowance increased; incompatible twelve-seat waiting cancellation). Expectations were corrected while retaining saved terms/financial assertions. That failed-run export is excluded. The next source-equal **175/175 PASS**,154.7s test time, includes existing room/readiness/quote/runtime, settlement/recovery, operator, Rebulú authoritative, administrator/per-game/draining/concurrency, Culebreo history and four OTP privacy/status regressions:

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=_spec117_i122 bin/mix-local test \
 test/juegamuchachon/{rooms,rooms_readiness,rooms_runtime,rooms_quote_integrity,settlements,recovery,game_runtime_status}_test.exs \
 test/juegamuchachon/benchmarks/operator_test.exs \
 test/juegamuchachon_web/{rebulu_room_operations,rebulu_room_concurrency,rebulu_authoritative_journey,admin_room_settings,per_game_settings,admin_mode_draining,rooms_readiness_live,culebreo_retirement,rooms_concurrency,rooms_readiness_concurrency,per_game_settings_concurrency,settlement_concurrency,mode_draining_concurrency}_test.exs \
 --seed 122117 --cover --export-coverage spec117-i122-final
```

Independent [early review](issue-122-early-review.md) found two additional cases. Actual RED **0/2 PASS**,8.7s: cancelling empty surplus offers produced no lobby notification, and whitespace-only counts silently substituted schema defaults. Both were fixed to **2/2 PASS**,7.9s. The stronger count test starts from actual allocation3/aggregate5 with a held reservation and checks empty/space/tab/invalid values cause no configuration, room or wallet writes. Policy enforcement now reports actual cancellation separately from affected user IDs; the postcommit notification reaches empty-room changes, and an unchanged next poll sends none.

Only `rooms.ex` and `rooms/settings.ex` changed after the175-case freeze. The fresh source-equal current selection was **84/84 PASS**,80.0s, using `test/juegamuchachon/{rooms,rooms_readiness,rooms_runtime,rooms_quote_integrity}_test.exs` and `test/juegamuchachon_web/{rebulu_room_operations,rebulu_room_concurrency,rooms_concurrency,rooms_readiness_concurrency}_test.exs`, same seed/partition/clock policy and `--cover --export-coverage spec117-i122-reviewed`. Both372-file source manifest pairs match within their own freeze. The new five-case Runtime check is also source-equal **5/5 PASS**,5.5s, `rooms_runtime_test.exs --seed 122117 --cover --export-coverage spec117-i122-runtime`; it adds idempotent tracking, an active lease retained through a real poll and one death-monitor release. No production bytes changed for that follow-up.

| Affected executable module | Current covered source lines | Evidence |
| --- | --- | --- |
| Rooms |415/463 ·89.63%|84-case reviewed export|
| Rooms.Settings |11/11 ·100%|84-case reviewed export|
| Rooms.GameSettings |40/41 ·97.56%|175-case export; source unchanged|
| Rooms.Runtime |47/58 ·81.03%|Qualified same-source line-set union described below|
| Admin.RoomSettings |91/102 ·89.22%|175-case export; source unchanged|
| AdminRoomSettingsController |49/58 ·84.48%|175-case export; source unchanged|
| AdminRoomSettingsHTML |85/92 ·92.39%|175-case export; source unchanged|
| GameComponents |52/59 ·88.14%|Fresh15-case copy-follow-up export|

Runtime's exact source SHA256 is `54db6e5818e6af9a25e82f9d67eeffb8d08b006f60df20f7ff8a17809686e907` in both successful exports. Independently imported175-case45/58 and5-case46/58 results have the identical58-source-line universe. Their explicit covered-line union is47/58; neither counters, functions, branches, other modules nor browser layers are combined. Remaining Runtime gaps are21,34,42,48,71,72,73,104,113,123,129 (exceptional/unavailable/retry/connection-limit paths). `coverage-{175,reviewed,runtime}-parsed.json` retains raw line sets/source hashes; `coverage-qualified.json` records each selected source/export and the Runtime union. Current Rooms SHA is `424bd57b97d452cc8f40ecd6161dbcadad9dc7bf6ebabbc96cd16e0b26f82beb`; Settings is `f1566de041fdaf70a0513100dcca4dd0ea153788ab78deea56d5721c14c9cdac`. Stale175 data for these two modules is excluded. This is affected-module line coverage, not whole-application or exhaustive-path coverage. Config/migration code receives direct boot/schema validation rather than invented module coverage. Benchmarks.Operator is byte-identical to the accepted base.

| Additional actual check | Result |
| --- | --- |
| Test and development `bin/mix-local compile --warnings-as-errors` |PASS|
| Existing `bin/mix-local assets.build` |PASS|
| Changed Elixir/HEEx/migration format and `git diff --check` |PASS|
| Nonsecret runtime ceiling explicit1/6, invalid0/text |PASS: valid values preserved; invalid values reject loading|
| New browser test strict TypeScript5.9.3 |PASS using already cached external `@types/node`25.9.3; no project dependency/lock changes|
| Three selected saved twelve-seat profile/provision/tie checks |3/3 PASS,6.6s;13 ordinary name-selection exclusions, no native simulation|
| Secret-pattern scan of owned changed/new files |0 findings; synthetic fixture passwords remain test data|
| ECC security review |Existing verified owner/MFA/session/CSRF/rate-limit paths retained; exact input allowlist, empty/malformed rejection, row1 ordering, no client financial authority; selected auth/financial regressions PASS|

The first optional browser TypeScript invocation lacked Node declarations; using the existing external cached typings corrected that tooling setup. The original failed command remains in `checks.json`; `typescript-final.log` is the executed successful replacement. No dependencies, frameworks, hooks, credential allowlists or private/deployed environment files were changed.

The actual short lobby check passed **1/1** in the existing Playwright1.64.1 Chromium project, owned database `juegamuchachon_e2e_spec117_i122`, port4122, one context/two actual authenticated LiveView tabs:

```sh
env -u DISPLAY -u WAYLAND_DISPLAY ERL_FLAGS='+S 4:4' E2E_REBULU=1 \
 E2E_DATABASE=juegamuchachon_e2e_spec117_i122 E2E_PORT=4122 \
 npm exec --offline -- playwright test test/e2e/rebulu_room_operations.spec.ts --workers=1 \
 --output=/home/loldlm/.local/state/juegamuchachon/spec117/issue122/browser-final-output
```

The first attempt stopped on a fixture Ecto named-binding compile error; it is setup failure, not product RED. After that correction, the check reached the actual one-player lobby and found that its correct countdown element is absent, rather than present with another label. The assertion was corrected; the final run passes. It observes no countdown with one connected account, the visible countdown after the rival connects, both public names/connection/readiness, no premature first-Listo start, no390px overflow and the same frozen match link in both tabs. The inspected private390×3517 full-page capture shows connected2/Listo1 and59 seconds remaining, readable wrapped terms/payouts and ordinary controls. This is functional existing presentation, not the later full design binding.

## Final financial-copy correction

The earlier390px capture exposed an ambiguous inherited example: “two equal scores” does not always pay85 in a room with more participants. The final paragraph now explicitly says **all participants tie**, including zero points, under the **initial Entrada100/commission15%**. Only that paragraph changes; the saved-contract-dependent room/prize table, payout math and gameplay remain intact. This copy-only correction uses direct validation, without prose assertion tests or a native rerun.

The fresh current-byte selection `test/juegamuchachon_web/{rebulu_authoritative_journey,snake_viewport_rendering,rooms_journey}_test.exs --seed 122117 --cover --export-coverage spec117-i122-copy` passes **15/15**,17.9s, with matching372-file before/after manifests. Newly affected `GameComponents` is **52/59 source lines =88.14%**, SHA256 `e5c26400f01833f47270386ebe960622dfb3e76dd15692dc77a49221d941ea95`; its older T04/175 coverage is not reused. Test compilation with warnings as errors, scoped formatting and diff checks pass. Current rendered HTML confirms the explicit all-participant/100/15% example and all five dynamic2–6 prize rows, including124/109/96/81/60/40 for six. Raw direct-render output and its small extraction-helper setup corrections stay private in the same evidence directory.

The prior native screenshot predates this final paragraph change; it remains the recorded lobby functional check, not a current-byte screenshot claim. The seven earlier covered production modules are byte-identical and keep their accepted evidence; `coverage-qualified.json` now selects all eight affected executable modules, each≥80%.

## Limits and handoff

All nine T05 criteria have scoped local implementation/evidence. No live Neto/ranking UX, ¡Qué Bolas! runtime/placeholder allocation, new artwork, later reviewed-design binding, three-minute real wait, retired Canvas/coiling campaign, full895 suite, sustained24-player/expanded/native-capacity or physical-device certification is claimed. No real owner, staging-agent or amigo cohort was used; no deployment or hosted preview occurred. Remaining defensive coverage gaps are explicit above.

The coordinator must independently merge/review the clean task candidate against the current integration tip, rerun affected local acceptance and update the shared record/manifest/GitHub. T06 remains dependent until that acceptance. Final target merge, release and deployment still require their separate authorization and the project's combined-integration prerequisite.
