# T04 follow-up diagnostic privacy review

Coordinator read-only inspection on2026-11-10 of the preserved T04 candidate found a material additional status/log privacy gap after the earlier independent server snapshot review. This records the finding, not a passing fix or whole-ticket acceptance.

`lib/juegamuchachon/game_runtime/session.ex:371` redacts only `state.simulation` in `format_status/1`. The new queued input carries the authenticated identity inside the GenServer message, while arbitrary `:message`, `:reason` and `:log` fields remain unchanged. Diagnostic reports can consequently retain session identity or private data even though the simulation itself is redacted.

The coordinator extracted and evaluated the exact current callback AST in a standalone Elixir module with a public probe marker, without starting the application, database, browser or a game or modifying repository files. Actual results were `simulation_redacted=true`, `message_retains_probe=true`, `reason_retains_probe=true`, `log_retains_probe=true`. No real session material or generator key was used or printed. This is a concrete callback counterexample; the worker must verify the actual OTP report contract and retain a focused intended RED→GREEN regression for its fix.

The implementation worker owns the correction: redact arbitrary message/reason/log data while preserving only safely useful aggregate diagnostic context. Finish the active current-source coverage export before changing production bytes; then verify the fix and remeasure the changed Session module through a small existing runtime target, retaining other modules only with unchanged source hashes. No new native browser campaign is needed for this callback.

The final ticket receipt and independent candidate integration review must verify resolution. The earlier server report remains evidence of its original reviewed snapshot; this follow-up does not rewrite it or unlock T05.
