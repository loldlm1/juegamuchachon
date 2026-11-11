# Final review — puzzle modes and administrator availability

Scope: the two required catalog/administration findings in the original-baseline
Standards/Spec review of [spec117](../spec-117.md), following
[T01](../../tickets/pixi-puzzle-game-adaptations/01-rebulu-solo-practice.md),
[T08](../../tickets/pixi-puzzle-game-adaptations/08-que-bolas-solo-practice.md) and
[T11](../../tickets/pixi-puzzle-game-adaptations/11-combined-games-and-handoff.md).
Original review baseline remains `fd99041df35790d87107f0240b1e9cd1f1a6a899`;
worker started at integration `88118adece68273d1c6efdc2b270ef3b9f91dcef`.

Both puzzle Práctica paths now require the global and persisted per-game switch.
Signed-in unverified accounts remain eligible, and local Práctica still works
with competitive capability/runtime disabled. Closing one game's Práctica denies
its direct GET/launch POST and disables its catalog control while leaving the
other game available. Real PostgreSQL administrator writes drive the tests;
permitted practice requests leave rooms, admissions, matches and wallets intact.

Both administrator pages reuse the existing puzzle titles/categories and show
mode availability through the actual catalog gates, including the selected-game
status. Both puzzle selectors render their actual rules; the missing Bolas label
no longer prevents opening its configuration. The connected overview loads
availability with each game so a refresh sees persisted changes even when game
identity and account totals remain unchanged. Tests cover enabled/independently
disabled/global-closed/runtime-disabled/capability-disabled states and retain
future/unavailable Culebreo. Capacity help and the staging operating guide now
describe both integrated games and conditional offer replenishment.

## TDD and focused verification

ECC `tdd-workflow` was the sole implementation cycle, replacing delegated Matt
TDD; no additional checkpoint commits or nested orchestration were used.

- Intended RED: `bin/mix-local test test/juegamuchachon_web/puzzle_catalog_modes_test.exs --seed 117129 --max-cases 1`
  compiled/executed seven cases: two passed and five failed on both ignored
  persisted practice closures and missing administrator puzzle state. After
  correcting a test-selector sigil delimiter, the same executable RED repeated.
  The intervening selector compile error is setup evidence only.
- The first implementation passed six of seven cases; the remaining actual RED
  showed that a connected administrator refresh still displayed enabled Bolas
  modes after a persisted closure. Loading catalog mode booleans into the games
  assign fixed change tracking. The identical target then passed **7/7**.
- A new selected-game route case exposed the missing Bolas `rule_label/1`
  clause: **7/8** passed with the intended `FunctionClauseError`. The minimal
  supported-rule label made the same target **8/8** green.
- Extending the existing mode assertions to the selected-game status exposed
  another intended **7/8** RED: a disabled runtime still advertised competitive
  availability. The status now resolves the selected allowlisted catalog game
  and calls `Catalog.available?/2`, while configured switches and draining counts
  retain their independent meanings. An initial raw-assigns implementation error
  was corrected with `Map.put/3`; the full target then passed **8/8**.
- Final frozen-source regression selection: **47/47 PASS**, 34.9 seconds test
  time; test compilation with `--warnings-as-errors`, scoped formatting and diff
  checks PASS. The selected existing anonymous/player/MFA-denial, administration,
  fixture and practice regressions remain included. Scoped authorization/privacy
  and diff review found no introduced issue.

The final regression command was:

```sh
bin/mix-local test \
  test/juegamuchachon_web/puzzle_catalog_modes_test.exs \
  test/juegamuchachon_web/admin_room_settings_test.exs \
  test/juegamuchachon_web/admin_inspection_test.exs \
  test/juegamuchachon_web/staging_catalog_test.exs \
  test/juegamuchachon_web/rebulu_practice_journey_test.exs \
  test/juegamuchachon_web/bolas_practice_journey_test.exs \
  --seed 117129 --max-cases 1 --cover \
  --export-coverage spec117-final-catalog-current
```

All substantial checks use `flock /home/loldlm/.local/state/juegamuchachon/spec117/verification.lock`,
`ERL_FLAGS='+S 4:4'` and test partition `_spec117_final_catalog`. The worktree uses
a real private `_build` copied with `cp -a --reflink=auto` from the root, existing
read-only dependency links and only the trusted launcher/private configuration
link. Logs, environment metadata, source hashes and coverage exports are under
the private `0700` directory
`/home/loldlm/.local/state/juegamuchachon/spec117/final-catalog` (`0600` files).

## Coverage, limits and handoff

The successful current export was independently imported with BEAM `:cover`;
unique mapped source lines exclude line 0. All three changed production modules
and the new test match their before/after SHA256 freeze. No old export,
changed-line metric or stale-source union is used.

| Changed module | Current covered source lines | Uncovered source lines |
| --- | --- | --- |
| `Catalog` | 25/25, **100%** | None |
| `AdminRoomSettingsHTML` | 88/99, **88.89%** | 1, 303, 308, 312, 387, 391, 395, 399, 403, 407, 410 |
| `AdminLive.Index` | 32/34, **94.12%** | 19, 33 |

Template gaps are the compiler/module line and retained Snake duration/legacy
rule labels. Overview gaps are invalid-event handling and denied-summary
redirect. HEEx/BEAM line coverage observes compiler-mapped executable lines, not
complete template branches, browser behavior or whole-application coverage.
The final pure JSON is `final-coverage.json`; source freezes are
`final-source-before.json` and `final-source-after.json` in the private evidence
directory above. Only this final export measures the current template.

| Source | SHA256 |
| --- | --- |
| `lib/juegamuchachon/catalog.ex` | `6b628e7e38c3f3af1054280189e53d7b8f25e6730cb5259eb2243c84422813c6` |
| `lib/juegamuchachon_web/controllers/admin_room_settings_html.ex` | `c21aecb17e26c5a5a691d4755a162b7e31d00c3ee944ace74170986a59e74031` |
| `lib/juegamuchachon_web/live/admin_live/index.ex` | `e04fc0e40afd933565dc1aa1111a09fe5a1b47f09c0797fa2558d4fa8a629eb8` |

Scoped implementation/receipt commit: `87e0117bb4b7ba4fe3a2e17864c9c1f8998413d1`.
The coordinator-confirmed integration tip
`2b102c75edaa1a96c163255953ba2bbac7771ea8` was merged as
`360dcaf0a8b8ab0b583a0d28b71fddeefded2cdd` without conflicts. The same focused
eight-case target then passed **8/8** (9.2 seconds), and all four frozen
source/test hashes still match the final coverage source. This synchronization
adds only the coordinator's review documentation; current production coverage
remains the single successful final export above.

This is a focused persisted HTTP/LiveView/backend fix. The native project Pixi
role was selected by the coordinator; actual current-model/xhigh launch evidence
remains with that launch record, separate from repository configuration. The
identity skill supports reuse of approved Spanish titles/categories and truthful
states; no artwork, visual direction, scene or dependency changed. No browser or
MCP scene question arose, so no new scene campaign, native performance,
physical-device, sustained-capacity or target/deployment acceptance is claimed.
The coordinator owns shared record, integration, PR publication and the final
independent Standards/Spec review. No final main merge, release or deployment is
authorized by this receipt.

Next action: the coordinator integrates this candidate and the separately owned
lobby correction, then repeats the affected independent Standards/Spec review
before owner QA.
