# Ticket 107: bounded immutable display patch checkpoint

This is a functional source checkpoint for the selected continuation of [#107](../../tickets/backend-alignment/10-measured-game-release-selection.md), under [specification97](../../specs/backend-alignment-and-culebreo-tuning.md). It does not establish local quality acceptance. The audited [standard-cost pair](issue-107-standard-cost-pair.md), every prior failure, fixed caps and the pending [visible-response proposal](issue-107-visible-gate-proposal.md) retain their meanings. No new full quality window is selected here.

The new worker starts from frozen `b0dcebe2b3e36052d31852a85e40be18b7679319`, then merges integration `7d086d6c2f8ab55775fdf8cc17fcdc467c52d38b` as `08a06a964628c07ea71499a698396f9cd1757109`. Original review baseline remains `e3fbde0dcb579cf3cadfff2155c006240542526c`. The frozen current and original `38f82c13439e0d074401187920c714d5b3033f1f` worktrees are preserved. Root alone writes the shared record, GitHub and PR110. ECC TDD alone replaces delegated Matt TDD; no extra RED checkpoint commit, deployment, release or target merge is authorized.

## Selected behavior

Game0.5.2 is an independent compatible presentation patch. Only its competitive running display skips redundant writes after reading actual plain-text output, bounded LI/text-only/attribute-free roster shape and ordered row text, and actual disabled properties. The mount still accepts every valid state and advances previous/current geometry, receipt time, authoritative elapsed/sequence/status, drawing and input. Reconnection and externally altered output are repaired from the actual mounted DOM. Earlier releases keep their roster output path. Encounter feedback and HUD paint scheduling are unchanged.

The additive immutable profile delegates unchanged feedback mechanics/financial readers; new offers and Práctica select0.5.2. An additive room constraint preserves the previous expression. Existing0.2/.3/.4/.5/.5.1 conditions, amounts, profile modules and frozen parity frames remain interpretable. The new release explicitly inherits one-radian controls/Menu release, precise HUD, >200ms camera correction, feedback and500ms prepaid Impulso. Platform/design identities are independent and unchanged by this patch.

The private `feedback-0.5.2` selection and `snake12-display` manifest are explicit additions beside original0.2/feedback0.5/camera0.5.1; old defaults, exact workload/readers, privacy bounds and unknown-selection refusal remain. Future original/current comparison requires a newly reviewed source/helper freeze, including the shared diagnostic changes, rather than mutating either frozen tree or relabeling saved evidence.

## Actual TDD evidence

| Behavior and seam | Actual RED | GREEN / limits |
| --- | --- | --- |
| Actual mount/parser/transport, duplicate plus elapsed100→101/geometry-only N2/N12 and optional DOM | `node --test assets/js/snake/lifecycle.test.ts`:5/8pass,3 intended failures. N2 allocates4 and N12 allocates24 redundant LIs; both make2 roster replacements,10 display writes and2 disabled assignments. Initial draw and visible/reconnect/restoration controls pass. | Initial narrow guard:8/8pass. Later same-text external-markup controls intentionally fail2cases and require shape repair. Final combined focused client/native target:60/60pass; full client148/148pass. |
| Exact0.5.2 Práctica/controls/Menu inheritance | `node --test assets/js/snake/feedback.test.ts assets/js/snake/feedback_parity.test.ts assets/js/snake/steering_controls.test.ts`:19/24pass,5 intended failures for unsupported profile/parity, missing Menu release and unbounded sustained turns. | GREEN in the same60-case focused target; frozen feedback frames are unchanged and attributed explicitly to every release. |
| Additive immutable profile/freeze | `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_issue107 bin/mix-local test test/juegamuchachon/games/snake_display_profile_test.exs`:0/1pass; intended `Contracts.freeze` returns `{:error, :unsupported_contract}`. Clean pinned dependency compilation is setup, not RED. | GREEN in the73-case focused PostgreSQL target below. |
| Exact policy/wrapper and inherited native Canvas camera | `node --test --test-concurrency=1 assets/js/snake/lifecycle.test.ts test/benchmark/culebreo_candidate_policy.test.mjs test/benchmark/culebreo_local_guard.test.mjs test/benchmark/snake_camera_gap.test.mjs`:24/29pass,5 intended failures: two same-text markup controls, unknown0.5.2 policy/wrapper and missing >200ms camera correction. | GREEN in the60-case focused target. The existing0.5.1 and saved0.5.0 camera controls pass. |

Native browser component checks use the pinned Mix esbuild binary and real DOM/Canvas with a bounded fake socket. They inspect only the five display nodes, roster and control for redundant mutation, while explicitly requiring root elapsed/sequence and actual Canvas geometry to advance. They are functional component evidence, not TCP, quality, presentation or physical-device measurements.

The distinct LI-attribute control then executed `node --test assets/js/snake/lifecycle.test.ts`:6/8pass, with both N2/N12 failing because an unchanged-text row kept `aria-hidden`. Adding only the actual empty-attribute check made the same cases GREEN in the60-case batch. Output elements retain their server attributes; only child text shape is restored.

## Verification and remaining evidence

| Check actually run before wire integration | Result |
| --- | --- |
| Focused client/native command below |60/60PASS,8.252s; includes native DOM/Canvas N2/N12 and all initial intended counterexamples |
| Focused PostgreSQL command below |73/73PASS,164.2s,seed227321; export`issue107-display-functional` |
| `node --experimental-test-coverage --test --test-concurrency=1 assets/js/snake/*.test.ts` |148/148PASS,11.691s;95.59%lines/90.67%branches/90.04%functions |
| Affected helper command below |45/45PASS,30.295s; policy100%lines/92.45%branches/100%functions |
| `MIX_ENV=test ERL_FLAGS='+S 4:4' bin/mix-local assets.build` |PASS; actual app417.4kb and worker22.1kb bundles |
| `MIX_ENV=test ERL_FLAGS='+S 4:4' bin/mix-local compile --warnings-as-errors`; same environment `format --check-formatted` |PASS |
| `git diff --check`; focused source/security review and added-source secret-pattern scan |PASS;0new secret-pattern findings |

Client source coverage: index98.33%lines/82.35%branches,render100%/92.31%,controls98.78%/91.23%,engine98.96%/95.78%,Practice89.77%/74.36%; imported diagnostics61.25%lines is partial. The same passing PG export, excluding generated line0, measures DisplayProfile11/11=100%,Camera11/11=100%,Cohort226/231=97.84%,GameSettings28/32=87.50%,Catalog16/17=94.12%. Shared Integration35/47=74.47%,Rooms311/407=76.41%,Practice5/10=50% and Operator55/281=19.57% are explicitly focused partials. They do not supply full application/backend>=80%; that combined gate remains#109/final. No standalone TypeScript checker is configured or claimed. Frozen parity frames and all dependency locks are unchanged.

Coverage extraction initially failed because OTP`:cover` was not on the run task's code path; rerunning the same private extractor with`Mix.ensure_application!(:tools)` succeeded. No percentage was inferred from that setup failure. The full148-case client and45-case helper logs remain0600 under the existing0700 operator state directory.

Security review preserves textContent escaping, bounded2–12public rows, exact release/rule/adapter refusal, existing admission/financial authority and forward-only saved-condition interpretation. No credential, new raw diagnostic field, unsafe product HTML/eval, input authority or dependency change was introduced. The additive migration reuses the previous trusted PostgreSQL constraint expression; it changes no saved row. No new general caching, timer, throttle, framework or instrumentation was added.

```sh
node --test --test-concurrency=1 assets/js/snake/lifecycle.test.ts assets/js/snake/feedback.test.ts assets/js/snake/feedback_parity.test.ts assets/js/snake/steering_controls.test.ts assets/js/snake/practice.test.ts test/benchmark/culebreo_candidate_policy.test.mjs test/benchmark/culebreo_local_guard.test.mjs test/benchmark/snake_camera_gap.test.mjs test/benchmark/snake_display_mount.test.mjs
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_issue107 bin/mix-local test --cover --export-coverage issue107-display-functional --warnings-as-errors test/juegamuchachon/games/snake_display_profile_test.exs test/juegamuchachon/games/snake_camera_profile_test.exs test/juegamuchachon/games/snake_feedback_profile_test.exs test/juegamuchachon/games/snake_steering_offers_test.exs test/juegamuchachon/benchmarks/snake_cohort_test.exs test/juegamuchachon/benchmarks/authorization_read_work_test.exs test/juegamuchachon_web/snake_selection_journey_test.exs test/juegamuchachon_web/snake_recovery_journey_test.exs test/juegamuchachon_web/snake_practice_journey_test.exs test/juegamuchachon_web/snake_feedback_journey_test.exs test/juegamuchachon_web/per_game_settings_test.exs test/juegamuchachon_web/snake_coiling_journey_test.exs test/juegamuchachon_web/snake_finite_stop_journey_test.exs test/juegamuchachon_web/snake_steering_journey_test.exs
env -u DISPLAY -u WAYLAND_DISPLAY node --experimental-test-coverage --test-coverage-include=deployment/benchmark/culebreo-replay-policy.mjs --test --test-concurrency=1 test/benchmark/culebreo_candidate_policy.test.mjs test/benchmark/culebreo_controller_cost.test.mjs test/benchmark/snake_protocol.test.mjs test/benchmark/snake_observer.test.mjs test/benchmark/snake_visible_timeline.test.mjs test/benchmark/culebreo_browser_environment.test.mjs test/benchmark/culebreo_resource_growth.test.mjs test/benchmark/culebreo_local.test.mjs
```

## Combined checkpoint

The functional patch was committed as`1b82216217fd748f4b41fdf0d9c77267412f6b6b`. Wire checkpoint`23c76a961d1a4e9a4c0d8b23206682d0c6336224` merged as`ba823c3552ae3058978eff01fdd0a7117a264969`. Its only conflict was the observer test loop: retain all four exact selections × both terminal orderings × both`finished`/`unmatched topic` reasons. Actual helper mapping/counter/projection merged cleanly with the0.5.2 selection additions. Integration`c1213ae775ce6a6b63555c3bad935cc553cf176f` is included; the current integration merge reports already up to date.

The [wire receipt](issue-107-wire-reason.md) retains its earlier characterization and RED/GREEN attribution. The exact framework path is now also exercised on a saved0.5.2 contract: a successful running ACK/sequence, genuine finite outcome and ordinary topic removal, then heartbeat and exact late-input rejection on the still-live socket, with unchanged outcome/finances and once-only settlement. The new test assertion binds that combined case explicitly to0.5.2; it does not rewrite the earlier proof. No GameChannel/GameRuntime or financial product repair was selected.

| Combined affected check actually run | Result |
| --- | --- |
| Combined Node/native command below |42/42PASS,19.598s; protocol100%lines/88.04%branches,policy100%/92.45%; combined100%/89.66%/100%functions |
| Combined PostgreSQL command below |16/16PASS,10.7s,seed302531 |
| Same current wire case after explicit saved0.5.2 assertion |1/1PASS,3.2s,seed841743 |

```sh
env -u DISPLAY -u WAYLAND_DISPLAY node --experimental-test-coverage --test-coverage-include=deployment/benchmark/snake-protocol.mjs --test-coverage-include=deployment/benchmark/culebreo-replay-policy.mjs --test --test-concurrency=1 test/benchmark/snake_protocol.test.mjs test/benchmark/snake_observer.test.mjs test/benchmark/culebreo_candidate_policy.test.mjs test/benchmark/culebreo_browser_environment.test.mjs test/benchmark/culebreo_controller_cost.test.mjs test/benchmark/snake_display_mount.test.mjs test/benchmark/snake_camera_gap.test.mjs test/benchmark/culebreo_local_guard.test.mjs
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_issue107 bin/mix-local test --warnings-as-errors test/juegamuchachon_web/snake_finite_close_wire_test.exs test/juegamuchachon/games/snake_display_profile_test.exs test/juegamuchachon/games/snake_camera_profile_test.exs test/juegamuchachon/games/snake_steering_offers_test.exs test/juegamuchachon_web/snake_practice_journey_test.exs test/juegamuchachon_web/snake_feedback_journey_test.exs
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_issue107 bin/mix-local test --warnings-as-errors test/juegamuchachon_web/snake_finite_close_wire_test.exs
```

The independent partial source/security review of23c76a found no actionable issue; root read`review-wire-23c76a.md`(2665bytes,SHA256`264efb5c24cfa3389da80c4fbd57a5d4514ce904d44dd55a513ebca86188ebda`). This is source review, not an independently rerun test or final combined Matt Standards/Spec review. Browser-evaluated observer coverage remains unmeasured despite functional controls. Unknown/private/missing/object/prefix reasons still map to`other`; the new fixed prospective enum confers no`finished`exception and never retroclassifies historical OTHER/unavailable.

The full client/source application modules are unchanged by wire integration, so their73-case PG/148-case client coverage attribution remains the earlier passing source above; combined checks target the changed diagnostics and current wire/default/native seams. Final cached compile/format/diff checks pass. All owned commands/browsers exited, no background server or measured cohort was started, and sandbox fixtures cleaned their own actors/state. The heavy lease is released at handoff. Frozen current/original refs and worktrees were rechecked exact and clean. Fresh independent combined review/source freeze and a separately selected quality window remain root's next steps; this checkpoint does not authorize either a new timed run or integration acceptance. No background server was started by this worker. The trusted existing `.env.dev` is used only through the guarded local runner; `.envrc`, credentials, staging/owner/player cohorts and unrelated services are untouched. The pinned PostgreSQL127.0.0.1:55476/container/volume are preserved.

No causal relationship between avoided DOM work and31.177243ms cadence is claimed, and no quality improvement is guaranteed. Old strict visible net-score-decline plus pixel requirements and every fixed numerical ceiling remain binding; historical OTHER and original UNAVAILABLE causes remain unknown.107 remains unaccepted,109 waits and PR110 remains draft.

Private0600 log identities (existing0700 state directory):

| Log | Bytes | SHA256 |
| --- | ---: | --- |
|`display-client-coverage.log`|31885|`504473b64b7bb42a1411c8762541352db170f364c35688baa02271bb15285313`|
|`display-helper-coverage.log`|8040|`4f6833ed5b96e94cea6373d613e233a708856a88e05dabb3eb93e6dd53ac116b`|
|`display-wire-combined.log`|7044|`a81ff6fadafe496e3a6dd07e0f484643f3648651ede5f869df5f23bc30362019`|
