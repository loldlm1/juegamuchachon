# Ticket #57 — per-game operation and statistics

Approved scope: [ticket #57](https://github.com/loldlm1/juegamuchachon/issues/57),
[parent](../../specs/snake-primitive.md), [game standard](../../agents/games.md),
[shared execution](../spec-46.md). Worker `worker/spec46-issue57`,
`/tmp/jm-spec46-issue57`, starting integration `c51c919`; immutable main review
baseline `fca48744c6aab723843178d94300b40856eb6285`. Ordinary task commits and
integration are authorized by the selected hybrid contract. Coordinator alone
owns shared record/GitHub/PR60. No deployment, release, main merge, SMTP,
credential reset or cash activation is included.

## Decisions and invariants

- `game_room_settings` is the sole effective future-settings source per supported
  game. Fixture defaults backfill from the legacy singleton without repricing
  existing rooms; a fresh/lazy read returns defaults without database writes.
  Legacy singleton financial fields are retained for compatibility/history, not
  read instead of an existing child. The private fixture setup seam initializes
  the same child; it creates no alternate settings store.
- Row1 of `room_settings` stays the global correctness/admission gate. Every
  admission/configuration/start transaction takes it before owner/user/session/
  wallet locks. Child settings never become independent correctness locks.
  Each game allocation is a ceiling competing within the unchanged aggregate
  capacity, not an additive capacity claim. No financial one-participation or
  once-only settlement boundary is replaced.
- Owner forms select a supported game and edit only its future fee, whole Entrada,
  supported maximum, allocation, rules/duration and mode requests. Whole inputs
  use `Money.parse_whole`; snake validation reuses the exact adaptive feasibility
  and saved common precision across all supported counts2–12. Fixture technical
  fee endpoints and existing10/90s rules remain supported.
- Snake duration is30–300s, default300. At most `(20 + duration_seconds)N`
  natural points can enter, never exceeding the accepted320N ceiling. Tick,
  body, message and collision geometry/work bounds stay within the five-minute
  resource budget; relative retention uses actual saved duration. No unmeasured
  capacity/performance claim is made.
- Old duel/adaptive profiles and rooms retain their saved readers. Configured
  conditions save a distinct fixed rule/adapter variant and explicit room
  duration. New conditions never rewrite an offered room or saved contract.
- Per-game mode/allocation reduction cancels excess waiting offers and releases
  only their reservations. Running authority/results/settlement stay available.
  Row1 master modes AND each child mode bound new requests; they never determine
  whether an already-running result may settle.
- Statistics extend existing fresh-MFA admin inspection with SQL aggregates over
  that game's real room/participation/match rows and original settled/refunded
  receipts. Fees/prizes/refunds are never recomputed from current settings;
  committed Entradas come from original rooms with actual commitment operations.
  Práctica has no competitive or financial rows. Unfinished practice remains
  unavailable even if its requested switch is enabled.
- Migration40000 extends the live `pg_get_expr` room constraint instead of
  reconstructing a stale branch allowlist. Independently coordinated #52
  migration30000 also appends its exact new variant. No migration rewrites
  rooms/contracts/receipts, and destructive downgrade is refused.
- Deployment admission of this schema is deferred to #58. The existing actual
  shutdown snapshot still reads/locks row1; an open master switch refuses stop
  even if one child was closed. All effective requests must respect that gate.

## ECC TDD and verification evidence (in progress)

`ecc:tdd-workflow` is the sole implementation cycle, replacing delegated Matt
TDD. Security/E2E/verification-loop guidance read; no extra checkpoint series.

| Guarantee | Target | Actual evidence |
| --- | --- | --- |
| Selected-game forms/defaults, immutable quotes and independent draining | `per_game_settings_test.exs` | Seed918728:0/3 passed, intended RED because selected writes422 and snake GET still returned fixture defaults. Seed839486:3 passed after persistence/forms/admission. |
| Configurable duration in bounded native snapshot/deadline parser and visible clock | `assets/js/snake/configured.test.ts` |0/3 RED (`parseRunning` rejected valid configured snapshots);3/3 GREEN after explicit saved variant/duration bounds. |
| Real configured30s HTTP reservation → LiveView start → Channel input → drain → exact original settlement twice; separate fixture interruption/refund and actual historical totals | `per_game_settings_test.exs` | Seed455355:4 passed, including5000 gross/762 fee/4238 prizes under original15.25%, after future fee/entry changed; fixture2000 refund/zero fee stays separate. |
| Existing fixture owner/whole input, auth/forgery/revocation, normal drain and preserved rules | Existing settings/drain suites plus new public suite | Seed740453:24 passed. Tests now read effective fixture child; the separately authorized3-room operator test explicitly raises the global ceiling before allocating3. |
| Genuine transaction races | `per_game_settings_concurrency_test.exs` | Separate PostgreSQL backend IDs and barrier; first attempt exposed nested transaction rollback in the harness, not a business RED. Corrected to race the real independent transactions. Allocation reduction may cancel either same-second waiting offer; immutable terms remain unchanged. Final result pending. |

Full coverage, final independent integration merge, browser and build/format checks
are pending. First focused browser launch hit the existing120s cold server/assets
startup timeout; no browser acceptance is claimed. No target staging acceptance
or12-player performance evidence is claimed by this ticket.

## Additional review fixes and evidence

- The closed-master functional check was RED0/1, seed407437 (ordinary page lacked
  an opening/closure operation). The existing Juegos page now has a distinct
  owner/fresh-MFA platform gate form at `/admin/salas/mantenimiento`. Master
  edits initialize missing child defaults from the old gate before changing it,
  preserving each game's own switches. Seed227459 GREEN1/1 demonstrates closed
  master → selected snake enabled → master opened → fixture stays closed → all
  effective admissions closed again. Forged fields, ordinary/revoked ownership
  and independent-backend revocation while waiting on row1 are covered.
- Actual PostgreSQL NULL integrity RED, seed864906:0/3; configured NULL release,
  configured NULL duration and old adaptive NULL release each inserted1row.
  Fresh corrected schema, seed210114:3/3 GREEN. Migration40000 now wraps the whole
  existing/new OR tree with a common snake release `IS NOT NULL` invariant and
  explicitly requires configured duration `IS NOT NULL`. #52 applies the same
  commuting outer invariant. Manual SAVEPOINT commands failed under sandbox
  query wrapping and were setup failures; actual tests use `mode: :savepoint`.
- Real old-schema backfill probe (`spec46_57_backfill`): migrated to020000,
  inserted a closed singleton and offered fractional fixture1034/1525bps row,
  then migrated40000. PASS: child copies original settings/modes, old room keeps
  entry/fee/roster/NULL release/NULL duration unchanged, master stays closed,
  and reading snake100/300s defaults does not initialize a row.
- First full snapshot, seed914118:463/635 passed,83.95% measured coverage.
  This is a FAILED run, not readiness. Atom-key private fixture setup and
  operator-only metadata compatibility were restored. A prior unboxed mode
  test initialized a closed child before resetting only the singleton, failed
  before registering cleanup, then leaked an owner and cascaded failures.
  Mode setup and recovery/settlement cleanup now preserve/restore game records
  alongside row1. Fresh focused seed679354:25 passed; fresh seed260867:39/40
  (exposed a real global draining summary that ignored per-game reductions).
  Corrected summary; repeat seed323758:19 passed, including all affected mode
  races, owner-gate race, configured durations/all-count schedules and SQL guard.
- Operator capacity reduction across games was RED0/1, seed201801: two waiting
  offers survived an authorized aggregate ceiling reduction to1. Admission,
  policy cancellation and availability now consistently use the minimum of
  the row1 ceiling and operator-authorized limit. GREEN seed580903:1 passed.
- Native snake client suite:18/18 passed. `compile --warnings-as-errors` passed
  after the fresh focused run. No separate TypeScript checker/linter is
  configured; the existing build and native protocol/DOM tests are used.
- Initial actual owner/player Chromium workflow passed1/1 (2.5m incl startup),
  with game selection, frozen quote, exact validation, mode cancellation/refund,
  independent fixture values/stats and master controls. Extending that same
  real journey to play a configured30s match exposed intended browser RED:
  the HTML's configured adapter stayed `connecting` because `game.js` selected
  the fixture client. The fixed adapter allowlist now includes it. Final play,
  master-drain, settlement and historical-statistics browser evidence pending.

Current state: implementation and final integration/verification in progress.
The coordinator's acceptance of #52 precedes composing its explicit configured
comeback variant. The earlier configured boost reader will remain immutable.
No contact mechanics (#53), generic runtime discovery or image admission is
implemented here. Next: finish configured browser, merge accepted integration,
compose the narrow current offer seam and run fresh final coverage/checks.

## Accepted comeback composition and current offer seam

Accepted integration04a321264b586733092ca9cd2435b6cc1b6bdcfe (independent #52
acceptance118 ExUnit) was merged in de31539. Resolved the actual shared-file
conflicts by retaining the per-game/master admission implementation, restoring
all accepted comeback parser/render/profile cases, and routing the private
`open_snake_comeback_room` through the same guarded offer helper.

Composition TDD: seed764146 RED2/3 (current quote still selected configured
boost); native configured tests RED3/6 (new configured comeback snapshot absent).
Fresh assembled seed652157 GREEN13/13, native24/24. Current offers now save
`snake-configured-comeback-rules-v1` / `snake-configured-comeback-v1`, exact
#52 boundary-retention/protection/return constants and their own30–300s duration.
`snake-configured-rules-v1` / `snake-configured-v1` continues to reconstruct the
original configured boost-only map, without collision keys. Old duel, adaptive
boost and fixed comeback readers also remain available.

The sole current-offer entry point is `Rooms.open_game_room/1`; its fixed
`current_quote/1` selects the supported game profile from this game's settings.
`SnakeConfiguredProfile.quote/1` selects the current explicit case;
`legacy_quote/1` supplies the earlier immutable configured boost variant for
compatibility checks. `freeze/1` and `valid_contract?/1` select only the two
literal saved rule cases. Owner values expose the current code-selected snake
rule, while preserving existing fee/Entrada/duration/allocation/mode values.
The child and room database constraints retain both saved configured labels.
A later accepted mechanics slice must extend this narrow fixed selection and
constraints, preserve every saved reader and follow ordinary draining. It must
not add mutable configuration, runtime discovery or a generic engine. #53 owns
contact mechanics; no contact rule is added here.

Final fresh full coverage is running on `spec46_57_assembled_full`, seed660278.
Fresh owned Chromium server/database verification and the reverse40000→30000
migration probe are running. These remain pending until their actual results.
