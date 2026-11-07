# #107 original-source helper portability

Base `818bf4a0a9770000a62412d9a86cc8e4d8fdd487`, application exact `e3fbde0dcb579cf3cadfff2155c006240542526c`. Only five shared Node measurement files and three tests are copied; protocol.mjs Histogram is already byte-identical. No Elixir/app,asset,configuration,migration,shell or candidate Elixir-wrapper code is copied. Existing original0.2 selection,controller inputs and strict metrics remain unchanged; fixed-role all-call Node summaries add no clock/await/input change.

Actual Node-only portability group: **9/9PASS,5.669s**, original-only observer/timeline tests plus exact selector and real v6 state/intent/retirement/dispatch-equivalence fixtures. Test durations are unit-only declarations,not performance observations. Original product diff stays empty; prior baseline sibling818 is preserved clean. No PostgreSQL/server/build/timed-quality pass is claimed. All caps and prior failures remain binding.

```sh
env -u DISPLAY -u WAYLAND_DISPLAY SNAKE_TIMELINE_ORIGINAL_ONLY=1 node --test --test-concurrency=1 test/benchmark/culebreo_candidate_policy.test.mjs test/benchmark/culebreo_controller_cost.test.mjs test/benchmark/snake_visible_timeline.test.mjs
git diff --exit-code e3fbde0dcb579cf3cadfff2155c006240542526c -- lib assets config priv mix.exs mix.lock
```
