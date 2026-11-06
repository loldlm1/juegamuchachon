# #107 — measured Culebreo selection and compatibility

Source: [approved ticket](../../tickets/backend-alignment/published-bodies/10-measured-game-release-selection.md), [specification](../../specs/backend-alignment-and-culebreo-tuning.md), [original baseline and fixed budgets](issue-98.md), [accepted coiling boundary](merge-105.md), [accepted feedback boundary](merge-106.md). Original immutable review and application baseline: `e3fbde0dcb579cf3cadfff2155c006240542526c`.

**Work in progress; no #107 acceptance or candidate quality pass is claimed.** The worker started at accepted integration `fcd9ccf5bd1c3c132f16148823fdae8246e0492d` in isolated `worker/spec97-issue107`; accepted108 is merged at worker `fc05141`. Seven original-source attempts are retained below. After the host restart, the same dirty worker and original-source sibling were recovered without resetting work. Original07 reaches the required upper range on frozen helper `68a2d3708beb3c810e5d93c6da80536b8a18254e`; its prospective extension limits are recorded below for independent review. No candidate comparison has run.

## Preserved decisions and provenance

The original application is platform0.1.0/game0.2.0; the combined target is independently versioned platform0.2.0 with design0.2.0. Current game0.5.0 combines prepaid500ms Impulso, ordinary/boosted90/150 speeds, `coil-radius-v1`, bounded1-radian keyboard lead and own `encounter-v1` feedback. It is an inherited first combined candidate, pending actual selection. Saved0.2/0.3/0.4/0.5 profiles and historical parity fixtures must not be rewritten. Changed game code/assets, including a compatible optimization, would require a justified new immutable game release. Platform/measurement-only changes have their own provenance.

The original #98 worktree and receipts are preserved. A separate `worker/spec97-issue107-baseline` starts from accepted #98 tool revision `db6fdc1` and supplies original-source measurement work. Its product diff against `e3fbde0` remains empty through frozen helper `e71fe8f`. Measurement-only helper changes are separately committed and raw packets hash the actual helper files; a saved0.2 profile executed by the new application is compatibility evidence and cannot be called the original-source application baseline.

All original #98 quality ceilings remain fixed. An original-source extension must first achieve ordinary real-duration coverage of the meaningful48–119-point/208–528-arc envelope introduced by #105's functional scenes. Its distinct workload ceilings must be recorded prospectively before comparing its candidate. Seeded food, accelerated clocks, narrower samples or accurately disclosed failures cannot replace this gate. The original matched N12/300s, N2/300s and separate Práctica60s profiles,1280×1000/DPR1 observer, supported participant limits and metric meanings remain required. No capacity increase, physical/GPU completion, one-way latency or sustainable local-N12 guarantee follows.

## Prepared verification boundaries

| Guarantee | Existing seam / prepared target | Current evidence |
| --- | --- | --- |
| Original default stays exact0.2; candidate policy is explicit and fail-closed before provisioning | `SnakeCohortTest`; `culebreo_candidate_policy.test.mjs` | Initial focused RED/GREEN below; additional candidate readback/wrapper checks pending. |
| Candidate frames use actual own actor and exact supported rules; defaults cannot silently accept them | `snake_protocol.test.mjs` | Initial focused RED/GREEN below; native observer binding and further strict-policy edge pending. |
| Long-body workload earns ordinary food through bounded real controls without mass/food/time overrides | `culebreo_extended_growth.test.mjs`; ordinary original-source runtime replay | Initial controller RED/GREEN below; actual ordinary long-growth feasibility pending. |
| Reserved legacy0.2 offer retains price and mechanics after selected future settings change, starts and settles with its saved conditions, drains normally and allows selected reopening | `PerGameSettingsTest` HTTP/LiveView/PostgreSQL journey | Test prepared; execution pending. |
| Unknown persisted runtime adapter denies ordinary HTTP/Channel access without financial effects | `SnakeFeedbackJourneyTest` | Test prepared; execution pending. |
| Genuine selected0.5 saved result settles once after restart; unfinished selected0.5 match fully refunds without house fee or invented result | Existing `SnakeRecoveryJourneyTest` repeated for legacy and selected release | Tests prepared; execution pending. |
| Final cost/turning choice, score drain, chase/escape, leader advantage, coiling/contact and resource cost | Matched actual browser/runtime playtests plus highest persisted seams | Pending;500ms is not assumed optimal. |
| Competitive and local Práctica selected mechanics agree; finite outcome and exact financial conservation hold | Existing Channel/Práctica/parity/recovery suites and actual replay result/wallet readbacks | Pending #107 runs; prerequisite functional evidence retains its original meaning. |

ECC `tdd-workflow` is the sole implementation cycle, replacing delegated Matt TDD. New unexecuted tests remain preparation rather than RED evidence. No production logic changed before valid intended RED; no extra checkpoint commits were selected. Applicable security review, complete affected build/format, focused backend/client coverage and actual comparison results remain pending. Final combined whole-backend>=80% coverage and combined Standards/Spec review remain #109/final gates.

Before timed replays, verify separate selected current-user0700 incident/control namespaces and resolved path equality without exposing raw configuration or credentials. Reporting failure remains isolated from gameplay/finance. Historical unknown request failures stay attributed; missing URL/path evidence cannot become an expected cancellation or a pass. Raw logs and private cohort credentials stay outside Git with private modes; commit only curated portable evidence.

The coordinator alone updates the shared execution record/GitHub/PR110. Routine scoped worker commits and local integration reconciliation are authorized. No push/shared tracker edit, main merge, release publication, staging/deployment, SMTP/provider/credential operation or physical acceptance is authorized here.

## Executed initial RED/GREEN

Actual runners are npm-selected package management, Node's native `--test`, and the existing trusted `bin/mix-local` PostgreSQL runner. Cached locked dependencies/root `node_modules` are reused through symlinks; only dependency build artifacts were copied from the accepted worker cache, excluding this application's dev/test output. No installation or lockfile change occurred.

```sh
node --test --test-concurrency=1 test/benchmark/culebreo_candidate_policy.test.mjs test/benchmark/culebreo_extended_growth.test.mjs test/benchmark/snake_protocol.test.mjs
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_issue107 bin/mix-local test test/juegamuchachon/benchmarks/snake_cohort_test.exs:88
ERL_FLAGS='+S 4:4' MIX_ENV=test bin/mix-local run --no-start -e 'true = Mix.Project.config()[:version] == "0.2.0"; Application.ensure_loaded(:juegamuchachon); true = Application.spec(:juegamuchachon, :vsn) == ~c"0.2.0"; IO.puts("LOCAL_PLATFORM_VERSION:0.2.0")'
```

| Check | Actual result |
| --- | --- |
| Node intended RED | **6 passed/3 failed**,1.149s. Two directly exercised missing measurement features failed module/export loading; the executed personalized candidate decoder assertion failed because the original-only reader returned null. These are intended absent implementations, not missing installed dependencies. |
| Same Node targets GREEN | **11/11 PASS**,1.190s, zero failed/skipped. Exact candidate target/manifest policy, bounded ordinary extended-food controller and actor-bound candidate decoding added; original decoder defaults remain strict. Existing typeless-package warning retained. |
| PostgreSQL intended RED | **0/1 passed**,7 excluded; seed229990,1.3s test time. Executed candidate policy expected `policy_mismatch` before provisioning but received `invalid_profile`. |
| Same PostgreSQL target GREEN | **1/1 PASS**,7 excluded; seed694195,2.9s. Separate exact feedback profile accepted only under its matching current conditions; original policy still rejects it. |
| Local platform identity | PASS: project version and loaded application version both0.2.0; ordinary app file generated, no application startup or release publication. |
| Formatting | Changed Elixir/test files formatted. Later prepared tests still require final format/check after execution. |

Initial logs are private0600 under `/home/loldlm/.local/state/juegamuchachon/spec97-issue107/`. Further candidate reader/wrapper/observer, semantic wallet projection and compatibility/recovery checks are prepared but **not yet executed**. No coverage, full build, native browser, actual long-growth feasibility or quality-budget pass is claimed from this limited window.

## Recovered execution frontier

The coordinator independently accepted108 and granted the worker the exclusive local PostgreSQL/build/Chrome/Node measurement lease. Following the host restart, only the stopped existing `juegamuchachon-local-db` container was restarted; its127.0.0.1:55476 mapping and volume were preserved. Actual tools remain OTP28.5.0.8, Elixir1.20.5 and Node24.16.0. No unrelated process/service was changed. Trusted private `.env.dev` is used only through existing local launchers; no `.envrc`, staging identity, owner or SMTP operation occurred.

The previous `pg-current-focused.log` ends mid-run without a terminal result and is **incomplete**. Its replacement on current worker source passed **28/28,31.1s,seed333110**, exporting passing `issue107-current-recovery.coverdata`:

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_issue107 bin/mix-local test \
  --cover --export-coverage issue107-current-recovery \
  test/juegamuchachon/benchmarks/snake_cohort_test.exs \
  test/juegamuchachon_web/per_game_settings_test.exs \
  test/juegamuchachon_web/snake_feedback_journey_test.exs \
  test/juegamuchachon_web/snake_recovery_journey_test.exs
```

This group exercises strict original/candidate policies and the separate exactN2reader, saved original0.2 price/physics after new settings, normal admission draining/reopening, incompatible persisted adapter refusal through HTTP/Channel, and selected0.5 valid-outcome exactly-once recovery versus unfinished full refund/no house fee. It is distinct from the earlier38-case selection; exported focused coverage is not an overall application coverage claim. The final whole-backend≥80% gate remains109/final integration.

| Retained original attempt | Actual evidence and limitation |
| --- | --- |
|01, helper `d0654c4`, product exact`e3fbde0` |303.382s wall/saved300000ms; max55body coordinates/236arc; exact20000/3000/17000minor gross/house/pool. Upper119/528 missing. Report590402bytes,SHA256`cbbbea2c903c3c7e7f4e59f257d1006f1aa08c75408286b5e24ce0dab7e7634e`. Ten aborted fetches remain unknown. |
|02, helper `6681b1c` |Login setup failed before admission/gameplay; report4836bytes,SHA256`582afe055ba20177310f4c1ea081e8ee17355b09612e2e5b8c66dff59ccc61d4`. No quality sample. |
|03, helper `ffece372`, exact original product |302.590s wall/saved300000ms; max67coordinates/295.9998arc. Exact finances; upper missing. Report598917bytes,SHA256`2efb4da0c018d0aedb3a52f4cafda5dce34c62506c3d06bc6fe744cfffcd36e2`. |
|04, helper `699b1b8`, exact original product |302.761s wall/saved300000ms; max75coordinates/332.0001arc. Exact finances; upper missing. Report725302bytes,SHA256`c9c06fb7f27ff09d5fb7abf60f2b017b600b3ae0966a31bff334a84183455efe`. One terminal-racing main input lacks its ACK. |
|05, helper `f72b1a4`, exact original product |302.642s wall/saved300000ms; max76coordinates/336.0007arc;234main long samples,166at least48coordinates. Exact finances; upper missing. Report1206585bytes,SHA256`85657f7c93163048b7bdc002d65d0daef3a3552457d08a4218d63e0d1781bd8e`. |
|06, helper `e71fe8f`, exact original product |301.925s wall/saved300000ms; max75coordinates/332.0003arc,136main samples≥48coordinates; food37–43,total body24–108. Exact finances; upper missing. Report1275807bytes,SHA256`b46cfb18fa47423eac70e18a957190b2da4d70cc70aeefc1c127e53de004ff70`. |

All completed original cohorts were terminally verified and guarded cleanup removed12accounts each; owned servers were stopped. Each completed run has2commits/settlements and0pot/reservations/incoming.03–05 retain all ten raw optional-incident POST202→`ERR_ABORTED` fetch cancellations, now positively observed by a narrow owned-HTTP predicate; this does not reclassify98/01's unknown failures. Their observed positive gains include possible collision food and cannot establish counterfactual loss-free or natural-food totals.

Credential-free probes found inherited desktop display variables stall native RAF even on blank/login pages; deleting `DISPLAY`/`WAYLAND_DISPLAY` **only from the owned browser child** restores native frames. The probe record is1100bytes,SHA256`867d8e483988b711acadd08e8ddba7f1d0f5cad193d0a68a16380b0bec15f74e`. Fresh original and candidate runs both use this explicit child setup with unchanged binary/default headless/1280×1000/DPR1; no literal historical98environment identity or physical-device pass is claimed.

The original98Channel row was mislabeled: its fixed109.441/23.574ms mean and200/50ms p95 gates belong to `channel_delivery_us`. Those numbers stay fixed. Separate prospective actual `channel_queue_us` gates are N12mean≤257.641ms/p95≤1000ms andN2mean≤2.620ms/p95≤20ms. Every other original98cap/sample requirement remains fixed; no waiver or exchange between metrics is permitted.

## Retained-target diagnosis and bounded v5 repair

05's score33plateau retains one target for14sampled endpoints over13.662s, all preferred/final food with0sampled guard overrides. Score71similarly plateaus23.104s with22food/1override endpoints. At radius57two held-target cost-reset signatures differ from2πRby+0.494%/−0.119%. Independent source review confirms that frozen v4 excludes all other food/sign routes while any held-food/held-sign route is feasible, and `positiveAngle` may map a passed tangent to nearly a full circle. These numerical/public observations support a retention problem; asynchronous scene pose/latest diagnostic and unsampled commands prevent claiming an exact branch replay or a proven gameplay/follower defect.

ECC TDD isolates that seam using two public poses: original v4 retains a safe, feasible, unoverridden route costing550.97 while a newly observed forward pickup costs15. Intended runtime **RED300≠200** then **GREEN9/9**. A second cadence test actually failed **RED155≠300** before acquisition began its comparison interval, then **GREEN10/10**. A negative control retains ten-unit improvements; an opposite-sign alternative costs82.62and is selected safely/unoverridden while frozen v4 retains its original sign/target.

Distinct `resource-growth-v5` opts into competition at most once per observed second, requiring both≥25% and≥30weighted-unit improvement over the held route. Other observed food may use either turn sign; stable fallback, existing geometry/follower/guard and all game mechanics are unchanged. These constants describe the selected measurement policy, not optimal collection or game balance. Prior v2/v3/v4/default behavior is preserved.

Final original-source helper suite **29/29PASS,11.874s** uses the eight Node targets `culebreo_resource_growth`, `culebreo_growth`, `culebreo_extended_growth`, `culebreo_local`, `culebreo_death_trace`, `culebreo_death_observer`, `snake_observer`, `culebreo_browser_environment` with `--experimental-test-coverage --test --test-concurrency=1`. Growth is96.98%lines/94.72%branches; trace100%/89.87%; scenes100%/91.80%. Imported aggregate75.60%lines is **partial**, including unchanged practice/parser and serialized observer code; it is not whole-client/application coverage. No tests are skipped. Actual original app warning-error compile/assets build, JS syntax and product-diff checks pass.

Untimed original-engine diagnostic09 starts scores0/0 and earns40from real first-tick fixture food, ending48/4with0collector losses and36boosted ticks from the existing150-speed Práctica rival over30simulated seconds. Its delayed sampled inputs and successful `input()` provenance are simulated, not empirical network ACKs. This diagnostic proves neither ordinary growth, upper coverage nor quality budgets.

Next action: complete the fresh original07v6 real-duration run and verify meaningful119coordinates/528arc coverage, then freeze prospective extension ceilings before any matched candidate comparison. Required originalN12/300s, regionalN2/300s and Práctica60s plus matched candidates, final tactical selection, independent107acceptance and109/final checks remain.

## Completed06 and distinct v6 collection role

06's ordinary v5 collection/finite outcome/readback succeeds, but **quality qualification fails its missing upper envelope**. Main records183observed positive units including possible collision food, four losses24→0/71→19/62→26/70→48, and final49; peer final25. Before-loss head distances24.65/30.80/25.18/20.64 with respective56/56/50/67boundary clearance, plus both actors losing on three identical sampled ticks, strongly suggest opponent contact. Original0.2provides no authoritative cause, so this is inference. Main1282sent/1282ACK; peer1252sent/1251ACK and1rejection remain recorded rather than suppressed. Both actors0sent/observed boost,0invalid/timeouts/native errors;0PG/page/console/HTTPstatus errors and ten narrowly classified incident202cancellations. Runtime has0overruns/skips. Exact20000/3000/17000minor,2commits/settlements,0pot/holds/incoming. Server stopped; guarded cleanup removed12accounts and exited0.

The distinct v6 workload preserves v5/default routes and game/follower math. Its main opts into bounded no-progress handling: a selected food must improve best observed pickup distance by≥5world units within3seconds, otherwise that food is retired for10seconds; at most8recent exclusions are stored. Short legitimate turns and steady progress are retained. Route/sign generation changes cannot substitute for physical distance progress. Cooldown expiry starts a fresh retry window, and death/new controller clears old-location history. Retirement uses monotonic public game elapsed time; a transport epoch change within the same match retains this spatial history while the existing guard separately resolves command/ACK epoch provenance.

An unchanged original-engine diagnostic before that completion exposed a high-value outer-food target held≥66.4s at score11 despite repeatedly feasible low weighted costs. Executed public-pose **RED300≠140→GREEN14/14**, then same-food sign-reset **RED300≠140→GREEN15/15** and expired single-food retry **REDundefined≠300→GREEN16/16** isolate those missing boundaries. Earlier generated diagnostics10–13 remain retained as negative evidence, not successful quality runs.

The peer's first guarded coiling diagnostic disproved its intended localized role: despite0deaths, sampled head x−356…376/y−375…371 with32sampled guard overrides. The final peer therefore makes ordinary sustained one-radian heading-lead requests without opponent avoidance. Normal engine collisions, loss, protection and relocation remain active; main retains the full foreign-connector/prior-target/body/head guard. A narrow30second unimpeded discrete model stays within34units of its initial30-radius turn center even with a nearby foreign head; this is a role request bound, not guaranteed actual safety or an engine/quality run.

Ordinary peer diagnostics explicitly set `guard_evaluated:false` and omit `command_safe`. A separate `guard_not_evaluated` counter distinguishes this from safe, unavailable and unspecified; its executed **REDmissing counter/unspecified1→GREEN21/21** includes the controller/trace group. Guarded commands explicitly record that evaluation occurred. Existing bounded public scene/trace allowlists retain only the boolean and fixed counters, not raw traffic or new incident schemas. Actual whole-run and per-life peer regions/deaths/relocations are required from each timed packet; resetting a coil center must not hide drift.

Final untimed diagnostic14 uses the unchanged original practice engine, uniform LCGseed107 from its first ordinary generated food,300000simulated milliseconds and two successful public `input()` views (the second actor uses a shallow ownership reorder because the local API addresses its first actor). There are no score/body/food/outcome writes and no practice bot. Inputs use simulated100ms sampled delay/50ms delivery/200ms offers, not empirical transport timing. Main earns102and peer2; maxima103/14body coordinates; both0deaths. It is diagnostic only, **not real-duration ordinary upper-envelope or quality proof**. Script/report record actual controller and original-engine source hashes.


The frozen original v6 helper is `68a2d3708beb3c810e5d93c6da80536b8a18254e`: **35/35PASS,11.602s**, growth96.71%lines/94.76%branches; trace100%/89.16%; scenes100%/91.80%; imported aggregate76.12%lines is partial. Exact product diff against original`e3fbde0`, JS syntax and diff checks pass. Separate current-policy/guard/wallet targets (`browser_failure_diagnostics`, `culebreo_candidate_policy`, `culebreo_local_guard`, `culebreo_wallet_facts`, `snake_protocol`) pass **30/30,1.555s**; diagnostics/wallet/protocol helper modules100%lines, imported aggregate66.74%partial. These are different selected groups, not an invented whole-client/application total.

Diagnostic14's private report is99982bytes,SHA256`a613d4ea04c2eb92a6322cfd09463faa2ba6f33a9e7ca70214ec54143315cbfe`; source hashes are controller`afcbb107f57a90fe723a90672103c4320dcef8c7e70a51f58d4271b59e3713f5` and original engine`43847678e9ad788ae986a8cebb992a2e4370c6769ec2aefcdde5aea90007720d`. Sampled peer head x116.909…179.139/y−64.552…−0.563 with0deaths; that diagnostic region does not certify a later actual role region.


## Original07 qualifying resource observations and prospective ceilings

Original07 completes **301.690s wall/saved300000ms** with active collector before/after and≥590055ms conservative remaining at preflight. Private963085byte report SHA256`60179088e16293c53567f62b92434dec589924b913dae522d8a75c6e23550810`; helper`68a2d3708beb3c810e5d93c6da80536b8a18254e`, product exact`e3fbde0`. Both actual1280×1000/DPR1 renderers use the same explicit child-only display isolation. Main reaches121sampled coordinates/536.000723world arc,250long samples,222at least48coordinates and8at least119 (strict joint coordinate/arc counts are220≥48/208 and6≥119/528); food37–40,total body24–145. Actual final natural-food scores122/13,0/0deaths,0collision-food observations and0sent/observed boost. This reaches the required48–119/208–528ordinary envelope; it does not establish other profiles or capacity.

Peer sampled whole-run bounds are x−76.213…121.114/y−183.087…25.438, arena radius6.862…187.551, turning radius30…36.5and12–24body coordinates. There is one observed life,0deaths/relocations, so its per-life bounds equal whole-run bounds. These are one-second public-scene observations, not continuous extrema or a guaranteed stationary/safe coil. All1192peer role requests record `guard_not_evaluated`; main1192requests record1172safe/20unavailable and0not-evaluated.

Exact gross20000/house3000/pool17000minor,2commits/settlements and0pot/reservations/incoming are independently read and ordinary HTTP result/wallet readbacks match. Owned server stopped and guarded cleanup removes12accounts/exits0. All25runtime histogram intervals reconstruct from counts/bin differences and count×mean differences; whole-collector memory max97788256bytes is retained whole.0overruns/skips/PG/invalid/native/page/console/HTTPstatus errors; ten positive optional-incident202fetch cancellations remain raw/countable. Main1235sent/1234ACK/1rejected; peer1218/1218/0. Only final main sequence1235is rejected/unacknowledged; last successful ACK at browser299576ms precedes terminal at299852.7ms. This is consistent with a finite-terminal race, **not direct rejected-reason proof**; original observer did not retain that reason. Independent review of this attribution remains required and counts are not suppressed.

[Prospective resource-extension budget](issue-107-resource-budget.json) freezes a **distinct additional v6 profile** from original07before any candidate comparison. Worst renderer: Canvas CPUmean≤0.550ms/p95≤2ms; draw intervalmean≤30.044ms/p95≤100ms; event→sendmean≤3.108ms; ACKmean≤23.544ms/p95≤50ms; control→ACKmean≤26.256ms/p95≤100ms; heartbeatmean≤22.205ms/p95≤50ms; arrival age≤222ms/camera offset≤23world. Runtime full-update mean≤1.504ms/p95≤10ms, stepmean≤0.328ms/p95≤1ms, Channel handlermean≤14.091ms/p95≤50ms, distinctqueuemean≤1.274ms/p95≤10ms; whole-collector memory≤107567082bytes. Existing N2at-most1overrun/300s and0skip/error policies remain. Formula/provenance/observed resource maxima and original hashes are explicit in JSON; no candidate result exists there. Original maxima describe observed outputs rather than new game ceilings. The frozen same input policy must retain common meaningful body coverage; every candidate observation/tail over its full300seconds is budgeted without filtering. Mechanics-dependent resource-output differences require explicit comparability/attribution under unchanged budgets; a larger controlled input scope requires a new original baseline.

Every fixed98N12/regionalN2/Práctica ceiling, added queue gate and N12two qualified visible-response requirement remains unchanged. The coordinator must independently verify original07/prospective limits and publish the freeze before any candidate. Required fresh originalN12/regionalN2/Práctica, all matched candidate runs, final tactics/values/compatibility/parity and independent107/109/final acceptance remain unfinished.

Independent source audit before candidate tightened the proposed resource queue ceiling1.402→**1.274ms** to obey the coordinator-corrected98no-regression queue annotation. The old10%assumption was corrected before any candidate; other numerical caps remain unchanged. Joint sample counts above use exact public floats without a hidden tolerance; coordinate-only and joint arc coverage are separate.

Before candidate publication, coordinator scope reconciliation clarifies that original07maxima are observed outputs, not hard body/food eligibility ceilings. The prospective JSON records fixed controlled inputs, required common meaningful coverage, all-observation candidate budgeting and explicit output-comparability assessment; it adds no numerical headroom or cap waiver.
