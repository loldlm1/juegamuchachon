# Ticket 107: display measurement source pair

This freezes sources for independent review after the [reviewed0.5.2 functional checkpoint](issue-107-display-checkpoint.md). **No gameplay window, new quality result or107 acceptance is claimed or selected.** The coordinator owns the shared execution record, GitHub/PR110 and any later measurement selection. No branch was pushed by this worker.

Fresh current tree `issue107-display-measurement` / `worker/spec97-issue107-display-measurement` starts at reviewed `ceca75800ae2ef1d2e887790ff804ba80d9d6d29` and merges integration `ad0aa0cd72f052bead045cb3d4da1b76b2532eea` as `15a78f32d30813dd6885670536064b1656eb440b2`. Current application paths (`lib`, `assets`, `config`, `priv`, `mix.exs`, `mix.lock`) have an empty diff fromceca. The clean final current revision is bound by the private manifest generated after this receipt commit.

Fresh original tree `issue107-original-display-measurement` / `worker/spec97-issue107-original-display-measurement` starts at `38f82c13439e0d074401187920c714d5b3033f1f`; helper/test commit `f76a5eafe72d91be070fd5a5e11ee483016adc44` is clean. Its application paths remain byte-identical to immutable original `e3fbde0dcb579cf3cadfff2155c006240542526c`. No current integration/product branch was merged into that sibling. Original Cohort, Operator, shell, saved0.2 reader and default remain intact. All predecessor branches/trees are preserved clean.

## Mirroring and validation

Only five already-reviewed shared Node helpers are copied into the original sibling: `culebreo-local.mjs`, `culebreo-replay-policy.mjs`, `snake-observer.mjs`, `snake-protocol.mjs`, `snake-source.mjs`. They add the exact0.5.2 measurement selection and prospective fixed `unmatched_topic` enum/counter/final projection. Original-specific shell and verification helpers remain unchanged; no product behavior, metric, control, clock, timer, pixel qualifier, scheduling or sample filter is changed. All19 shared Node helpers are byte-equal.

Applicable tests mirror current source. Original protocol tests exclude the three unsupported feedback-packet cases; original observer tests exclude the candidate-packet case and run original0.2 only, retaining both terminal orders and both `finished`/`unmatched topic` reasons. Pure helper policy tests can validate0.5.2 selection/refusal without claiming original product support. Original visible-timeline tests use the existing `SNAKE_TIMELINE_ORIGINAL_ONLY=1` seam and its own renderer. Current-only display/camera and candidate-shell tests are inapplicable to originale3. No substitute parser, current application or product test was used as original evidence.

No new helper logic was authored: this is direct provenance/portability validation of reviewed source, with no new RED claimed. The earlier checkpoint's actual RED/GREEN remains attributed there. One syntax error in the private provenance generator was corrected before it produced artifacts; that setup error is not an intended RED. No dependency was installed. Node24.16.0/npm11.13.0 use the existing root `node_modules`; the reviewed cached Mix esbuild binary builds each sibling's actual mount and worker into private output, without writing product assets or compiling dependencies.

| Actual check | Result |
| --- | --- |
| Current focused command below |92/92PASS;0failed/cancelled/skipped;48.135s |
| Original applicable command below |75/75PASS;0failed/cancelled/skipped;27.569s |
| Both protocol/policy/age-window source line and function coverage |100%lines/100%functions |
| Current selected branch coverage |91.36%combined; protocol88.04%,policy92.45%,age94.67% |
| Original selected branch coverage |89.30%combined; protocol82.76%,policy92.45%,age94.67% |
| Actual original/current client mount and Práctica worker bundles |4/4pinned esbuild invocations PASS |
| Actual primary/local/composed/renderer sources |8/8parse with `vm.Script`; exact own protocol body occurs once in each primary/local source |
| Changed helper/test `node --check`, both `git diff --check`, source/security review |PASS;0added-source secret-pattern findings |

These are focused source/component checks, not whole-application coverage, PostgreSQL wire/financial reruns, a standalone TypeScript check or quality measurements. Browser-evaluated observer coverage is unmeasured. The unchanged73PG/148client checkpoint evidence is not relabeled as rerun. Whole backend>=80% and final checks remain109/final gates.

```sh
env -u DISPLAY -u WAYLAND_DISPLAY node --experimental-test-coverage --test-coverage-include=deployment/benchmark/snake-protocol.mjs --test-coverage-include=deployment/benchmark/culebreo-replay-policy.mjs --test-coverage-include=deployment/benchmark/culebreo-age-window.mjs --test --test-concurrency=1 test/benchmark/snake_protocol.test.mjs test/benchmark/snake_observer.test.mjs test/benchmark/culebreo_candidate_policy.test.mjs test/benchmark/culebreo_browser_environment.test.mjs test/benchmark/culebreo_controller_cost.test.mjs test/benchmark/culebreo_age_window.test.mjs test/benchmark/culebreo_local_observer.test.mjs test/benchmark/snake_draw_cost.test.mjs test/benchmark/culebreo_resource_growth.test.mjs test/benchmark/culebreo_local.test.mjs test/benchmark/culebreo_wallet_facts.test.mjs test/benchmark/culebreo_local_guard.test.mjs test/benchmark/snake_display_mount.test.mjs test/benchmark/snake_camera_gap.test.mjs test/benchmark/snake_visible_timeline.test.mjs
env -u DISPLAY -u WAYLAND_DISPLAY SNAKE_TIMELINE_ORIGINAL_ONLY=1 node --experimental-test-coverage --test-coverage-include=deployment/benchmark/snake-protocol.mjs --test-coverage-include=deployment/benchmark/culebreo-replay-policy.mjs --test-coverage-include=deployment/benchmark/culebreo-age-window.mjs --test --test-concurrency=1 test/benchmark/snake_protocol.test.mjs test/benchmark/snake_observer.test.mjs test/benchmark/culebreo_candidate_policy.test.mjs test/benchmark/culebreo_browser_environment.test.mjs test/benchmark/culebreo_controller_cost.test.mjs test/benchmark/culebreo_age_window.test.mjs test/benchmark/culebreo_local_observer.test.mjs test/benchmark/snake_draw_cost.test.mjs test/benchmark/culebreo_resource_growth.test.mjs test/benchmark/culebreo_local.test.mjs test/benchmark/culebreo_wallet_facts.test.mjs test/benchmark/culebreo_local_guard.test.mjs test/benchmark/snake_visible_timeline.test.mjs
# From each sibling, using the reviewed cached _build/esbuild-linux-x64:
<cached-esbuild> assets/js/snake/index.ts --bundle --target=es2022 --format=iife --log-level=error
<cached-esbuild> assets/js/snake/practice_worker.ts --bundle --target=es2022 --format=iife --log-level=error
```

## Provenance and limits

Private0700 directory `/home/loldlm/.local/state/juegamuchachon/spec97-issue107/display-source-pair/` contains0600 `source-pair.json`, actual bundles/parser bodies, exact test/source bindings, logs and build identities. The manifest binds final full SHAs and clean status after commits. Its predecessor is the untouched12229-byte `age-window-source-pair/ordered-terminal/source-pair.json`, SHA256 `21041f8e976062df54d26790c61f5733b0f5307f61df0a7eac270669b6860fee`.

Current has23declared/23actual helpers. Original has22declared/21actual; declared `culebreo-candidate.sh` is absent and unused under original selection. Current-only candidate verification is not declared for original. The manifest records every actual and missing entry rather than inventing parity. Nine actual parser/source bindings per side and stripped parser bodies retain source-specific hashes; original protocol SHA256 is `1cc45eb91e1930edb071d6ab2a42b3176ef36e1ca91ef37f6870b80d4c3546bb`, current is `48b539b07070dd4f81dc259b9d4264a634fde26dfaeeb30104b652643a0f8f0e`. Full observer/renderer bundle equality is neither expected nor manufactured.

| Bundle SHA256 | Current0.5.2 | Exact original0.2 |
| --- | --- | --- |
| Primary |`35399fe2cd283405e510278bc5d5d889a1abbf738d40402dbbcdcfd5b01b9960`|`1556845f75ca89475d1a925a4d0f5fd3b902ef8d1eebaead42b50735beb8f486`|
| Local |`61c26e68e86515433219c9661e217dcd8c22b3e2ef0af6b37057c343ace081a2`|`ff9d4aba3acbf371a886a1e6bb668cc2bde63376601c821629e696d416ccff05`|
| Composed |`3abbc7d190845c99baa5adf776734da84b5b16dbc3d7893d12a968c149c7dcb1`|`e9250f47d63a18687d8097fcdb407b4fc4cbcb102bb5f44be122e040b71c96ae`|
| Renderer |`d474f8a3288930a3fd9c27821cf676ebae1183dfbe4a0a529444e225eabc95ad`|`f1ce77365dd526bcc4d7554fc3298a138066f01ffffb6ad5e9f273a7654a9ce6`|

Prospective mode remains resource-growth-v6, unchangedN2 roles/controllers/noBoost/natural-food rules, full300000ms saved and real duration,1280×1000/DPR1 and child-only DISPLAY isolation. Detailed costs=false, snapshotAgeWindow=true, deathTransitions=true, visibleTimeline=false. Every old histogram/count/clock boundary,25runtime histograms,10counters,error/finance predicate and strictjoint48/208+119/528 requirement remains. Larger outputs remain included. Canonical limits SHA256 stays `0d1f418ed9c2635c7a6bb1611fd444454a0d0e51aebcbfb37bbf27471f853c18`; resource and issue98 budgets are unchanged and this original does not rebase caps.

Security review preserves exact loopback/database/selection refusal, original-source guard, own-frame parsing, fixed reason enum, bounded16events/4terminal pending/5s retention and numeric-only age context. Unknown/private/missing/object/prefix reasons remainOTHER; prospective `unmatched_topic` supplies no finished exception or historical classification. No credentials/private defaults/raw packets were read, copied or exposed.

All owned commands/browsers exited; no application server, cohort, collector, admission, database namespace or timed run was started. The heavy lease is released. Pinned PostgreSQL/container/volume, unrelated services and human-QA cohorts remain untouched. The [prior standard-cost failures](issue-107-standard-cost-pair.md) stay original27/31plusUNAVAILABLE and current30/31plusOTHER, including31.177243>30.044ms. Avoided DOM work proves neither that failure's cause nor a speedup. The [owner response-definition proposal](issue-107-visible-gate-proposal.md) remains unanswered; strict net decline plus changed pixels,≥2samples,mean808.450ms/max884ms stays binding.107 is unaccepted,109 waits and PR110 stays draft. Next: independent review of this frozen pair before the coordinator separately selects any gameplay measurement.
