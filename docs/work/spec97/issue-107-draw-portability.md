# #107 exact-original actual-Canvas diagnostic portability

Base259cc63933a922673aff7f61f47b37a20d89670f preserves application exacte3fbde0dcb579cf3cadfff2155c006240542526c. Only five shared Node helpers and their new test are copied. No lib/assets/config/priv/mix,shell or Elixir-wrapper code is copied; original baseline818 and helper259 remain clean/frozen.

**20/20PASS,11.918s**,four Node targets,original-only timeline flag,using actual old parser/preferences/renderer. V6 actual API counts,per-frame ownership,post-both-observers grouping,old-effect throw preservation,controlled-clock old-field equality,hidden flush and explicit overflow all pass. This is functional portability,not ordinary quality,timing/capacity or a new baseline ceiling. New factory Node coverage96.72%lines/74.67%branches; Chromium serialized overflow is additionally exercised without invented Node coverage credit. Product diff remains empty.

```sh
env -u DISPLAY -u WAYLAND_DISPLAY SNAKE_TIMELINE_ORIGINAL_ONLY=1 node --experimental-test-coverage --test --test-concurrency=1 test/benchmark/culebreo_candidate_policy.test.mjs test/benchmark/culebreo_controller_cost.test.mjs test/benchmark/snake_visible_timeline.test.mjs test/benchmark/snake_draw_cost.test.mjs
git diff --exit-code e3fbde0dcb579cf3cadfff2155c006240542526c -- lib assets config priv mix.exs mix.lock
```

No timed run,optimization,strict-visible change or cap waiver is selected. Frozen pair review by the coordinator remains required before any run.
