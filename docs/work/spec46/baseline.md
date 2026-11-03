# Spec46 baseline verification

- Immutable main application baseline: `fca48744c6aab723843178d94300b40856eb6285`; startup scope-doc commit `d27339e` changed no application code.
- Command: `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_baseline bin/mix-local test --cover`.
- Environment: local Elixir 1.20.5 / OTP 28, real PostgreSQL at 127.0.0.1:55476, private local development credentials loaded by the existing runner, independent database partition.
- Actual result: exit 0, **576 passed**, **88.86% total coverage**; test execution 271.3s (28.3s async, 243.0s sync), then coverage generation. Existing configured 80% threshold passed. Raw local log: `/tmp/jm-spec46-baseline.log`.
- This establishes the initial application baseline only. No snake gameplay, browser/staging acceptance, target deployment or artifact compatibility is established by this run.
- GitHub verified prior PR #45 is merged into main at the immutable baseline; its older execution record's waiting phase is historical.
