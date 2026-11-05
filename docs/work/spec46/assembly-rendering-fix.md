# Final assembly rendering correction

Component of [ticket 13 / #59](../../tickets/snake-primitive/13-real-game-staging-acceptance.md),
under the approved [snake specification](../../specs/snake-primitive.md). Worker
`worker/spec46-59-rendering` starts at `a64295e67f7666884cb40d4f6da2b3e35f787106`;
the immutable whole-spec review baseline remains
`fca48744c6aab723843178d94300b40856eb6285`. The coordinator owns integration,
the shared record, GitHub progress and final acceptance.

The room view now consumes its existing effective `availability` for competition,
Práctica and ordinary draining. Closed master or selected-game gates take
precedence over a running Snake runtime; runtime/capability checks still prevent
an enabled competition claim when execution is unavailable. Browser-local
Práctica remains independent of the competitive runtime. No admission or
financial policy changed.

Six existing rendering files replace current incomplete-preview descriptions
with the stable candidate 0.1.0 qualification. Test-currency disclosures remain.
The saved `snake-preview-v1` instructions still disclose their historical lack of
boost, contact, comeback and larger rosters without claiming that current
Práctica is missing. Saved adapter/rule identities, routes and mechanics remain
unchanged. Operational readiness is recorded in the owner packet, not hardcoded
into product copy.

## Actual TDD and validation

Used `ecc:tdd-workflow` as the sole implementation/test cycle, replacing delegated
Matt TDD; no extra checkpoint commits. Commands used Node 24.16.0,
`ERL_FLAGS='+S 4:4'`, the existing `bin/mix-local` runner and owned PostgreSQL
partition `MIX_TEST_PARTITION=spec46_59_rendering` on local port 55476. Dependencies
and builds were copied from the stable root into this isolated worktree; raw logs
are private under `/home/loldlm/.codex/tmp/juegamuchachon-spec46/issue59-rendering/`.

| Guarantee or check | Actual result |
| --- | --- |
| Copied primary public reproducer, before production edits | **RED 0/1**, 1.5s: closed effective competition gate still claimed enabled (`red.log`). |
| Expanded same public target before production edits | **RED 0/3**, 4.5s, seed 590059: closed gate status, available Práctica and ordinary running-match drain notice each failed for the intended display defect (`red-final.log`). |
| `bin/mix-local test test/juegamuchachon_web/snake_availability_rendering_test.exs --seed 590059` | **GREEN 3/3**, 4.7s; after final wording-only qualification adjustment **3/3**, 4.6s (`green.log`, `green-final.log`). |
| Effective status cases | Public room LiveViews cover master false/child true, master true/child false, both true, and runtime disabled with local Práctica enabled. |
| Drain preservation | A real two-player Snake match starts through ordinary admission and Listo, then the public running room displays draining under either closed gate while remaining below capacity. |
| Existing public journeys listed below, seed 590059 | **51/51**, 36.9s (`public.log`), before the final wording-only removal of operational pending claims. |
| `MIX_ENV=test bin/mix-local compile --warnings-as-errors` | **PASS**, including after final wording (`compile-test-final.log`). |
| `bin/mix-local format --check-formatted` | **PASS**, including after final wording (`format-final.log`). |
| `git diff --check` and source audit | **PASS**; current web surfaces contain none of the stale incomplete-preview/missing-Práctica descriptions or hardcoded pending acceptance/publication claims. |

The public command was `bin/mix-local test` with these eight targets and
`--seed 590059`: `snake_availability_rendering_test.exs`,
`snake_practice_journey_test.exs`, `snake_duel_journey_test.exs`,
`per_game_settings_test.exs`, `staging_catalog_test.exs`,
`controllers/page_controller_test.exs`, `admin_mode_draining_test.exs` and
`rooms_journey_test.exs`, all under `test/juegamuchachon_web/`. These retain
catalog, practice, saved duel rules, selected-game settings, owner maintenance,
fixture compatibility and room journeys. No tests were added solely to assert
candidate prose.

## Coverage and remaining evidence

No new aggregate coverage measurement or full backend rerun was performed for
this display-only component. The coordinator's [execution record](../spec-46.md)
at root revision `340f935` records the unchanged authority/financial source at
`a64295e` passing **732/732**, **90.61% coverage**, seed 232443, after its owned
database reset. That is source-attributed prior coverage, not a fresh result of
this worker. No timeout, assertion, coverage target or backend behavior changed.

No browser, immutable-image, twelve-player staging or target acceptance result
is claimed here. Coordinator approval and primary integration precede the final
image freeze and independent combined reviews. This component does not complete
#59 or spec #46 and performs no deployment, production or real-cash activation.
