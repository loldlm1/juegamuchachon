# Independent stabilization movement merge review

Scope: independently merge and review movement slice A against the [approved amendment](stabilization-amendment.md). This is supporting evidence for [spec46](../spec-46.md), not the canonical execution record or target acceptance.

Original immutable review baseline: `fca48744c6aab723843178d94300b40856eb6285`. Integration base: `a74332243e476ce5c60aa37564eb78f0ce499ac2`. Primary source: `829e1bf2af134a883566e30964354e784b707923`; primary final: `022cfd85c98e9a8fe6b16993de35a7e6adaa972d`. Independent normal merge: `a68f0b2c20b41a589e45ffa355cf608c1a904b2a`. The current integration branch was merged again before the final affected checks; it was already contained. No primary source, test or migration was changed by this reviewer.

## Findings

No blocking correctness, regression, scope or security finding in the movement slice. ECC `security-review` and `verification-loop` supplied the review guidance. No behavior fix was required, so the reviewer did not claim a new RED/GREEN cycle; primary ECC TDD evidence remains in [the movement record](stabilization-mechanics.md).

The new 0.2.0 profile has a distinct saved adapter, rules and movement identity and camera 520. Exact profile reconstruction rejects changed identities, curve constants and malformed durations before authoritative adapter selection. Old 0.1.0 profiles retain their numeric movement, camera 880 and original readers. Actual movement uses the post-boost-cost score, actual roster-scaled arena radius and the existing angular cap. Reviewed tests cover real poses, boundary steering, small/medium/maximum lengths, protected return, self crossing and both server/Practice numeric results. Harmless wide circles remain allowed; the approved very-long-wide-ring limitation is explicit in the primary evidence.

The new profile delegates financial calculations to the existing configured reader. HTTP/LiveView/Channel journeys exercise the actual current offer, growth and turn, a full controlled five-minute run, exact pool/fee/prize/wallet/result readbacks and replay/settlement idempotency for two and six participants. The unchanged dense-contact test also exercises twelve actors. These are local tests, not twelve-browser target acceptance.

The migration appends a fixed new constraint branch to PostgreSQL's own prior expression, preserves all prior branches and changes only future supported game configuration rules. It does not update existing rooms/matches, prices, gates, roles or ledger records. No player input enters the dynamic SQL. All 12 changed production files were scanned for hardcoded key patterns, debug statements and unsafe browser storage/sinks; no finding. Dependency manifests/locks and authentication, ledger and settlement implementation were unchanged.

## Independent checks

Real PostgreSQL tests used isolated `_merge_stab_mechanics`, a private build directory and the existing ignored local `bin/mix-local` credential wrapper. The matching locked Ecto 3.14.3 dependency tree was selected explicitly; the root's stale 3.14.2 tree was not modified. Raw `.envrc`, target credentials, staging, owner identity and browser sessions were not accessed.

```sh
MIX_ENV=test MIX_TEST_PARTITION=_merge_stab_mechanics ERL_FLAGS='+S 2:2' bin/mix-local test \
  test/juegamuchachon/games \
  test/juegamuchachon_web/snake_practice_journey_test.exs \
  test/juegamuchachon_web/snake_steering_journey_test.exs \
  test/juegamuchachon_web/snake_recovery_journey_test.exs \
  test/juegamuchachon_web/snake_availability_rendering_test.exs \
  test/juegamuchachon_web/per_game_settings_test.exs \
  test/juegamuchachon_web/per_game_settings_concurrency_test.exs \
  test/juegamuchachon_web/admin_room_settings_test.exs \
  --cover --export-coverage independent-stabilization-mechanics
node --experimental-test-coverage --test assets/js/snake/*.test.ts
MIX_ENV=test MIX_TEST_PARTITION=_merge_stab_mechanics ERL_FLAGS='+S 2:2' bin/mix-local compile --warnings-as-errors
MIX_ENV=test MIX_TEST_PARTITION=_merge_stab_mechanics ERL_FLAGS='+S 2:2' bin/mix-local format --check-formatted
MIX_ENV=test MIX_TEST_PARTITION=_merge_stab_mechanics ERL_FLAGS='+S 2:2' bin/mix-local assets.build
MIX_ENV=test MIX_TEST_PARTITION=_merge_stab_mechanics ERL_FLAGS='+S 2:2' bin/mix-local run --no-start test/support/generate_snake_practice_parity.exs
git diff --check
```

First independent backend run: **102 passed**, 42.9 seconds, seed 132839. Final run after current-integration merge confirmation: **102 passed**, 39.6 seconds, seed 212350. Client suite: **88/88 passed**, also repeated after that confirmation. Compilation with warnings as errors, formatting, app/Practice-worker asset build, repeat parity generation and whitespace checks all passed. Both parity fixtures remained byte-identical after generator execution: 40 legacy frames in four scenarios and 70 new frames in seven scenarios. No standalone TypeScript checker or JavaScript lint command is declared; the asset build transpiles the code.

Client source coverage: **95.40% lines / 91.11% branches / 87.68% functions**, including Practice engine 98.92% / 94.61% / 96.43% and protocol 100% / 100% / 100%. The independently observed branch values differ slightly from the primary run and are retained here. Inherited `index.ts` remains 67.57% line coverage and `practice_worker.ts` 57.14% function coverage; browser success paths belong to the viewport slice. These are scoped totals above the unchanged 80% target, not a claim that every module or the complete application meets that percentage.

Exported backend data independently gives `SnakeSteering` **4/4** and `SnakeSteeringProfile` **18/18** distinct source lines, **100% each**. The reviewer inspected the installed Mix 1.20.5 coverage task's BEAM abstract forms: its stock `gather_coverage` ignores generated line 0 and deduplicates module/source-line entries with covered entries taking precedence. The private reader used that same normalization and enforced the unchanged 80% minimum. No coverage exclusion, timeout or assertion was weakened; no backend branch coverage is claimed.

Private helper/setup corrections are not intended RED evidence: an initial coverage-reader syntax error, loading OTP `:tools` before `:cover` as stock Mix does, and adding the worktree-local dependency link required by the existing Tailwind heroicons path. The build then passed; the untracked dependency link was removed. Fresh dependency compilation emitted an inherited Phoenix dashboard deprecation warning; application compilation with warnings as errors passed. Raw logs stay private because failing framework mailbox assertions may include synthetic test session material.

## Compatibility and remaining evidence

- All **28 earlier migration files** and the legacy 40-frame JSON are byte-for-byte equal to source base `7c679d2ca60d83632fe45d1d164525e4c4f938fb`.
- Legacy fixture SHA256: `51121d26e41109c1088d4387969e4ed959b1dd4ef077fe1e09913879b5007008`.
- New migration `20261104020000_allow_snake_steering_offers.exs` SHA256: `7f0f83ddc316261cd9981351ab7b9a788fbf26a832ad5e250ca3ad8e8aa84b66`.
- Canonical **29-migration** schema SHA256, computed with the unchanged `deployment.staging.release.schema_hash`: `95e0515fb8dd28959b7247a907623cdbec59c68051fd896893f8f92837a5107e`.
- PostgreSQL checks admit the exact new pair, reject mixed/null release conditions and still admit/freeze each saved configured 0.1.0 variant.

Movement-slice local verification: **PASS**. Target acceptance: **NOT PERFORMED**. No full broad-suite, combined viewport/controller browser proof, staging cause determination, deployment preservation or real twelve-player target capture is claimed. The private current-release benchmark/operator helpers are still deliberately on 0.1.0 until their separately owned dependent slice; that known integration gap is not represented as an introduced movement failure. The coordinator must integrate the remaining slices, perform broad checks and the unchanged target gates. PR60/P1 remain open.
