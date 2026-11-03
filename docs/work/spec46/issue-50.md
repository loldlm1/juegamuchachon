# #50 adaptive snake execution

Source: [ticket 04](../../tickets/snake-primitive/04-adaptive-rosters-and-prizes.md), [spec #46](../../specs/snake-primitive.md). ECC TDD replaces delegated Matt TDD; ordinary task commits authorized by the selected hybrid execution. Immutable main baseline `fca48744c6aab723843178d94300b40856eb6285`.

Initial profile slice: new immutable `0.1.0` / `snake-adaptive-boost-rules-v1` / `snake-adaptive-v1`; legacy `0.1.0` duel quote/reader untouched. Narrow validated offer API; no mutable configuration store/UI. Boost fields agreed with #51, whose adapter/mechanics will supply execution.

Actual RED: `MIX_TEST_PARTITION=spec46_50 ERL_FLAGS='+S 4:4' bin/mix-local test test/juegamuchachon/games/snake_adaptive_profile_test.exs` executed four tests, all failed because `SnakeAdaptiveProfile.quote/1` was absent. GREEN: same target **4 passed**. Covers all eleven published/intervening schedules, profile-wide cent fallback, fee-floor/precision/inversion/extreme feasibility, and every occupied tie block size/location with saved-order cents. Integer common-denominator weights; no floating money arithmetic. Pure checks supplement pending public journeys.

Pending: actual all-count gameplay, browser quote/result, bounds/client checks, full coverage/verification, latest integration reconciliation and acceptance. This intermediate slice is not ticket acceptance.
