# Spec148 initial platform functional baseline

Before any application/client changes, the existing real PostgreSQL authoritative two-account journey passed for each game on the selected platform source (`73935f299c68518887ecb8fcfe2179e5761c1948` application tree; coordinator documentation commits only).

Actual command, serialized through the spec148 local verification lock:

```sh
flock -n -E 75 /home/admin/.local/state/juegamuchachon/spec-148/verification.lock \
  env PATH="/home/admin/.asdf/shims:$PATH" ERL_FLAGS='+S 4:4' \
  MIX_TEST_PARTITION=_spec148_baseline bin/mix-local test \
  test/juegamuchachon_web/rebulu_authoritative_journey_test.exs:284 \
  test/juegamuchachon_web/bolas_authoritative_journey_test.exs:248 \
  --seed 148 --max-cases 1
```

Result: **2 passed, 30 excluded** by the explicit line selection; 6.2 seconds reported by ExUnit. The private development configuration was read only by the established launcher; no values were printed or copied. Runtime selection: this Linux operator environment, OTP28.5.0.8 / Elixir1.20.5 / Node24.16.0 / npm11.13.0; owned test partition above.

This is a current functional/setup baseline for later integration, not implementation acceptance, new coverage, native timing or sustained capacity evidence. No new test or application behavior was introduced by this check. Per-ticket RED/GREEN and final selected-source acceptance remain required.
