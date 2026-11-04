# Serpientes 0.2.0 movement evidence

Source scope: [approved stabilization amendment](stabilization-amendment.md), within [spec46](../spec-46.md). This worker implements movement and saved offer compatibility only. The immutable review baseline remains `fca48744c6aab723843178d94300b40856eb6285`; its source base was `7c679d2ca60d83632fe45d1d164525e4c4f938fb`. ECC `tdd-workflow` supplied the sole RED/GREEN/refactor cycle under the installed hybrid contract. Routine task commits replace optional checkpoint commits.

## Behavior and saved identity

New current competitive and local Práctica offers select game release `0.2.0`, rules `snake-configured-steering-rules-v1`, adapter `snake-configured-steering-v1`, and movement `size-aware-radius-v1`. The saved camera is `own-follow-520` for the viewport worker. Existing 0.1.0 offers/contracts remain on their original reader, numeric motion and `own-follow-880` camera. Historical fixtures were not mass rewritten.

The server and local Practice engine use this same curve after any existing prepaid boost cost:

```
minimum radius = min(actual roster-scaled arena radius / 4,
                     30 + score * length_per_point / 8)
turn per tick = min(previous 3 radians/second cap,
                    distance travelled this tick / minimum radius)
```

`length_per_point` remains 4, so growth adds half a world unit of radius per point. Duel radii at scores 0/36/100/638 are 30/48/80/100. The 12-player arena caps radius at about 244.949. Boost still costs earned mass first and uses the same radius at its resulting score. The cap permits deliberate boundary steering; it does not add automatic steering.

The existing fixed turn at ordinary speed produces a radius near 30 and repeats its 42-tick lap within one world unit. A score 100 snake now moves more than 100 units away from that lap's starting point under the same sustained tangential input. Harmless own-body crossing and broad circular movement stay legal. A sufficiently long snake can still follow itself in a broad ring: maximum 12-player supply permits length 15408, greater than the capped circle circumference. This is the explicitly accepted limitation, not a claim that every ouroboros becomes impossible.

Payouts, fees, integer mass, 2–12-player bounds, five-minute defaults, configurable duration, contact/comeback/protection and prepaid boost are retained. An authenticated admin GET regression covers the new rule label; future configuration remains scoped to this game.

## TDD record

| Approved behavior | Executed RED | GREEN evidence and guarantee |
|---|---|---|
| Independent new contract, bounded size-aware motion, old reader preserved | `snake_steering_test.exs`: 1/8 passed; 7 intended failures for the missing new implementation. The real legacy lap already passed. | Initial 8/8; final focused suite below. Small/mid/maximum valid sizes, arena cap, boost, boundary turn, own-body crossing and late protected return covered. |
| Browser Practice and bounded running/terminal reader support | `node --test assets/js/snake/steering.test.ts`: 1/5 passed; 4 failed because the new profile was unsupported. Existing legacy lap passed. | Final full client 88/88. New medium-sized arc and old tight lap remain distinct; malformed new identity/numerics and finite score bounds are rejected. |
| New PostgreSQL offer and current room/Practice selection | `snake_steering_offers_test.exs`: 0/2 passed; new pair rejected by the old CHECK and current offer remained 0.1.0. | Initial 10/10 combined profile/offer tests; final focused suite. Exact new pair admitted; mixed/null release conditions rejected; all three saved configured 0.1.0 offers still freeze. |
| Frozen new camera contract | New camera assertion: 7/8 passed; expected 520 but inherited 880. | Exact new 520 / old 880 identities now pass. Actual viewport behavior belongs to the viewport slice. |
| Admin can inspect current settings | `snake_steering_journey_test.exs:49`: 0/1 passed, 2 excluded; actual `FunctionClauseError` for new `rule_label/1`. | Same filtered test 1/1, 2 excluded; final full journey file 3/3. Uses ordinary MFA administrator authentication. |
| Real public financial/game journey under new conditions | Existing HTTP/Channel and financial boundaries reused; no alternate privileged settlement path. | New 2- and 6-player journeys 2/2 initially, included in final 102. Actual input grows 25 points, next accepted turn follows 4.5/42.5 radians, full 300000ms run settles once, exact fee/pool/prizes/wallets/results and join replay remain consistent. |
| Server/Practice determinism | Supplementary accepted-engine frame generation, not a claimed target reproduction. | 70 new Elixir frames match Practice across 7 scenarios, alongside the unchanged 40 legacy frames. |

Focused backend command actually run, with real PostgreSQL, deterministic time/randomness and a private `_stab_mechanics` database partition:

```sh
MIX_TEST_PARTITION=_stab_mechanics ERL_FLAGS='+S 2:2' bin/mix-local test \
  test/juegamuchachon/games \
  test/juegamuchachon_web/snake_practice_journey_test.exs \
  test/juegamuchachon_web/snake_steering_journey_test.exs \
  test/juegamuchachon_web/snake_recovery_journey_test.exs \
  test/juegamuchachon_web/snake_availability_rendering_test.exs \
  test/juegamuchachon_web/per_game_settings_test.exs \
  test/juegamuchachon_web/per_game_settings_concurrency_test.exs \
  test/juegamuchachon_web/admin_room_settings_test.exs \
  --cover --export-coverage stabilization-mechanics
```

Result: **102 passed in 61.0s** (seed 440198). The existing 12-player dense-contact test also ran; this is not a twelve-browser staging baseline.

```sh
node --experimental-test-coverage --test assets/js/snake/*.test.ts
MIX_ENV=test MIX_TEST_PARTITION=_stab_mechanics ERL_FLAGS='+S 2:2' bin/mix-local compile --warnings-as-errors
MIX_ENV=test MIX_TEST_PARTITION=_stab_mechanics ERL_FLAGS='+S 2:2' bin/mix-local format --check-formatted
MIX_ENV=test MIX_TEST_PARTITION=_stab_mechanics ERL_FLAGS='+S 2:2' bin/mix-local assets.build
MIX_ENV=test MIX_TEST_PARTITION=_stab_mechanics ERL_FLAGS='+S 2:2' bin/mix-local run --no-start test/support/generate_snake_practice_parity.exs
git diff --check
```

Results: **88 client tests passed in 12.94s**; all other commands exited 0. Generator repetition preserves the historical JSON bytes when only map serialization order differs. Build produced app.js 397.1KB and the local worker 20.1KB, unminified. No standalone TypeScript checker or JavaScript linter is declared/installed by this project's package; `assets.build` transpiles, rather than claiming a separate type-check pass. No dependency or lockfile changed.

## Coverage and review

Node's executed source coverage: **95.40% lines, 91.25% branches, 87.68% functions** overall; Practice engine 98.92%/95.10%/96.43%; protocol 100% for all three. Its inherited `index.ts` line coverage is 67.57%; browser coverage is owned by the viewport worker and no combined percentage is claimed here.

The exported backend data covers new `SnakeSteering` 4/4 and `SnakeSteeringProfile` 18/18 source lines (**100% each**). The local coverage reader imports `cover/stabilization-mechanics.coverdata`, uses `:cover.analyse(module, :coverage, :line)`, deduplicates source lines and excludes generated line 0, matching installed Mix 1.20 `Mix.Tasks.Test.Coverage.gather_coverage`. It enforces the unchanged 80% threshold. An earlier ad hoc `:module` aggregation counted generated introspection line 0 and falsely reported 30.77%; the measurement was corrected, not application/test behavior or a coverage ignore. A focused export is not a full-application coverage claim.

Setup/harness failures were excluded from intended RED: the first dependency tree contained Ecto 3.14.2 against locked 3.14.3 and was replaced only in this isolated worktree using the existing matching dependency tree; initial syntax/fixture setup errors, mistaken sequence-key test assertions and a line filter selecting zero tests were corrected. No test timeout, gate or meaningful assertion was relaxed. Private build output and test DB remain separate from other workers. The existing ignored `.env.dev` wrapper was used; raw `.envrc` and target credentials were not used.

ECC verification/security review covered the saved profile allowlist, existing authenticated Channel boundary, preserved financial delegation and fixed migration SQL. The dynamic constraint SQL reads PostgreSQL's own prior expression; player input is not interpolated. Changed-source secret/debug-pattern scan and whitespace/diff review found no introduced issue. No authentication, ledger, browser storage, release operator, admission policy or credential behavior was modified. Raw test logs stay private because framework mailbox dumps can contain synthetic test sessions.

## Migration handoff

Only new migration `20261104020000_allow_snake_steering_offers.exs` expands the prior constraints and advances future supported configuration rows. Existing rooms/matches retain their saved release/rules; existing numeric settings and gates are unchanged. Downgrade requires a compatible forward reader rather than removing rules beneath saved matches.

- Migration SHA256: `7f0f83ddc316261cd9981351ab7b9a788fbf26a832ad5e250ca3ad8e8aa84b66`.
- Canonical 29-migration schema SHA256, computed with existing `deployment.staging.release.schema_hash`: `95e0515fb8dd28959b7247a907623cdbec59c68051fd896893f8f92837a5107e`.
- All prior 28 migration files and the legacy 40-frame parity JSON compare byte-for-byte equal to worker base `7c679d2`.

Target acceptance: **NOT PERFORMED by this slice**. No broad backend suite, Playwright browser run, actual staging cause verification, release proof, real twelve-player target baseline or deployment is claimed. Integration must include the viewport/controller and diagnostics slices, then update private benchmark/acceptance helpers and exact release/schema admission in the separately owned operator slice. The new 520 rectangular viewport also requires its causal boost probe to use the actual camera transform. Broad checks and target acceptance remain with the coordinator after these dependencies land.
