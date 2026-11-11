# T04/#121 adaptive payout component

Small financial extraction within the approved [authoritative Rebulú ticket](../../tickets/pixi-puzzle-game-adaptations/04-rebulu-authoritative-match.md), coordinated through [spec117](../spec-117.md). This component alone does not establish ticket acceptance or unlock T05. Original immutable review baseline: `fd99041df35790d87107f0240b1e9cd1f1a6a899`. Worker branch: `worker/spec117-issue121-payout`; clean initial base `fb9202f436041eb51871d4c2e463a0c3f357ac83`.

## Scope and compatibility

Extracted the existing integer payout algorithm into `Juegamuchachon.Games.AdaptivePayout`. Its API is:

- `precision(entry_minor, fee_basis_points, supported_counts)`: first feasible precision from `[100, 1]`, otherwise `nil`, considering exactly the supplied counts.
- `schedule(contract, count)`: rank-ordered prizes from string-keyed saved `entry_minor`, `fee_basis_points`, `precision_minor`; existing `2..12` guard retained.
- `distribution(contract, outcome, participants, pool, fee, entry)`: unchanged `{[{participant, prize_minor}], fee_by_user_id}` return, in the original participant order. Equal scores share only the occupied positions; residual prize/fee cents follow ascending saved user ID.

Profiles retain responsibility for validated conditions, supported roster counts and outcomes. The helper trusts those inputs and the platform-supplied once-per-Bote fee; it selects no profile and neither holds nor moves money. The Rebulú profile calls precision with `2..6`. The Snake wrapper continues to call `2..12`, even when an offer's maximum is smaller.

The original allocation and distribution bodies are byte-for-byte preserved. The Snake quote, freeze, versions, readers and outcome validation are unchanged except the helper alias and pure arithmetic delegates. A direct source comparison against `fb9202f` passed. No adapter, room, controller, UI, registry, migration, dependency, Culebreo availability or wallet changes belong to this component.

Before production edits, the existing four tests passed, then expanded legacy characterization passed seven tests. Twelve complete default frozen contracts were captured from the original implementation as SHA256 of `term_to_binary(Enum.sort(contract))`; the regression test preserves all reader variants, including configured legacy/comeback/contact and releases through `0.5.2`. Each reader still validates and distributes the independent original default schedules for every count `2..12`. The immutable duel reader remains covered by the original adaptive profile test.

## Independent financial expectations

These **prizes**, in whole chapitas for Entrada 100/fee 1500bps, were supplied by the approved policy and confirmed against the original code before extraction; they were not generated from the new helper.

| Participants | Prizes |
| --- | --- |
| 2 | 120, 50 |
| 3 | 121, 86, 48 |
| 4 | 122, 98, 75, 45 |
| 5 | 123, 103, 89, 67, 43 |
| 6 | 124, 109, 96, 81, 60, 40 |

N6 signed nets are `+24, +9, -4, -19, -40, -60`; a lower positive prize is partial recovery, not profit. An all-zero tie pays 85 each at every supported new roster size. The top-three N6 tie pools 32900 minor units and pays 10967, 10967, 10966 to ascending saved user IDs, leaving 8100, 6000, 4000 outside the tie. Fractional fee 8350bps/Entrada 1/N3 produces Bote 300, fee 250 and pool 50 minor units: all-zero prizes 17, 17, 16 and fees 84, 83, 83 in ascending user-ID order. This retains one aggregate fee and exact conservation.

Coverage includes whole/hundredth feasibility, infeasibility, one-minor-unit minimum prizes, the existing upper entry boundary, range rejection, pool/entry mismatch, fractional schedules, occupied tie blocks at all historical counts and residual ordering independent of supplied participant order. A max 2 Snake offer with Entrada 2/fee 0 still freezes precision 1 because historical feasibility covers `2..12`; considering only count 2 would permit precision 100.

## TDD and local verification

Used `ecc:tdd-workflow` as the sole implementation cycle, explicitly replacing delegated Matt TDD. Ordinary scoped commits are authorized by the owner's hybrid execution; extra RED/GREEN checkpoint commits are not opted in.

- Baseline: `bin/mix-local test test/juegamuchachon/games/snake_adaptive_profile_test.exs --seed 121117`: original **4 PASS**, then expanded characterization **7 PASS**, before production edits. These are compatibility evidence, not invented RED.
- Intended RED: new `adaptive_payout_test.exs`, same seed: **0/7 passed**, exit 2, all seven actually executed and failed because `AdaptivePayout.precision/3`, `schedule/2` or `distribution/6` was unavailable. No setup/dependency failure.
- Smallest extraction GREEN: helper plus legacy adaptive test files, same seed: **14 PASS**, 0.8s, no excluded tests.
- Final focused suite: helper plus the existing adaptive/configured/coiling/feedback/camera/display profile files, same seed, `--cover --export-coverage spec117-payout121`: **24 PASS**, 2.9s, no exclusions. One successful export: `cover/spec117-payout121.coverdata` in this worker worktree.
- Source-line analysis imported only that export against the same compiled sources, excluded generated line 0, deduplicated source-line keys and counted a line hit when any associated entry was hit. `AdaptivePayout`: **41/41, 100%**; `SnakeAdaptiveProfile`: **48/50, 96%**. Both exceed 80%. Remaining Snake misses: line 9/default-argument wrapper and line 114/outcome-key validation expression. This is affected-module source-line coverage, not branch/function, full-app, durable settlement or broader ticket acceptance.
- `MIX_ENV=test bin/mix-local compile --warnings-as-errors`: **PASS**. Scoped `format --check-formatted` for both source and both test files: **PASS**. `git diff --check`, original-body comparison, focused secret/IO scan and complete owned-file review: **PASS**. No separate type checker applies to this Elixir-only extraction; no dependency changed.

All substantial commands use `ERL_FLAGS='+S 4:4'`, `MIX_TEST_PARTITION=_spec117_payout121` and `flock /home/loldlm/.local/state/juegamuchachon/spec117/verification.lock`. Trusted existing `bin/mix-local` alone reads the ignored private development configuration. Tests run on this local operator host using the existing PostgreSQL test partition and locked Elixir 1.20.5/OTP 28 dependencies. No performance claim follows from unit-test duration.

Actual integration tip `d479b3c9641f9d46242a012d78cd5606de9cc069` was fast-forward merged before handoff, preserving worker edits. Its changes are confined to the coordinator-owned execution record and publication manifest; the original review baseline remains unchanged. The postmerge rerun of the same focused suite passed **24/24**, seed 121117, 3.1s. Coverage above remains bound to the unchanged executable sources, without combining exports.

## Scoped security review

Used `ecc:security-review` for this financial extraction: integer-only arithmetic, one aggregate fee, positive/descending/conserving feasible schedules, deterministic tie/fee residuals and retained saved-contract validation were reviewed. The helper performs no IO, logging, persistence, authorization selection or client authority. Authenticated admission/outcome validation and once-only settlement remain the main T04 worker's platform responsibilities; these unit tests do not establish durable settlement or recovery acceptance. No credentials or user data were copied into source/evidence. Focused secret/IO scan and diff checks found no additions.

Local target acceptance is limited to this arithmetic component. No deployment, hosted preview, native performance, full-app coverage or final T04 acceptance is claimed. Coordinator independently reviews and integrates the component; the main T04 journey must exercise the helper before ticket acceptance.

Next action: return the clean scoped commit and this receipt for independent coordinator review/integration, then consume the helper in the main T04 journey.
