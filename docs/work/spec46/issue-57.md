# Ticket #57 — per-game operation and statistics

Scope: [approved #57](https://github.com/loldlm1/juegamuchachon/issues/57),
[parent](../../specs/snake-primitive.md), [game standard](../../agents/games.md),
[shared execution](../spec-46.md). Worker `worker/spec46-issue57`,
`/tmp/jm-spec46-issue57`; start `c51c919`, immutable main review baseline
`fca48744c6aab723843178d94300b40856eb6285`. Selected hybrid execution authorizes
routine task commits/local integration. Coordinator owns GitHub/PR60/shared
record. No deployment, release, main merge, SMTP, cash activation or credential
reset is included. Phase: local verification complete; independent merger next.

## Delivered behavior and schema decisions

- Existing Juegos forms select a supported game for future whole Entrada, fee,
  supported maximum, allocation, duration/rules and independent modes. Existing
  accounts/rooms/wallet/settlement/ranking boundaries remain in use. No new
  history/analytics platform, arbitrary balance edit or winner control exists.
- `game_room_settings` is the sole effective future-settings source per game.
  Fixture backfill copies original singleton values, including fractional legacy
  entries and closed modes. Read fallbacks never initialize a child row. Legacy
  singleton economic fields remain for compatibility; an existing child takes
  precedence in runtime/catalog/practice/benchmark readers.
- Row1 remains the aggregate correctness/admission gate, preceding owner/User/
  session/wallet locks. Child rows never become separate correctness locks.
  Allocations are competing ceilings within the minimum of the row1 ceiling and
  operator-authorized capacity; they do not add capacity. All offer constructors,
  joins, starts and practice launches respect master and game mode gates.
- A distinct owner/fresh-MFA master form at `/admin/salas/mantenimiento` opens or
  closes global admission without changing child switches. It snapshots missing
  child defaults before changing the master. Per-game edits never open the master
  or another game. Closing competition cancels waiting offers/releases only their
  reservations; running input, outcomes, settlement and recovery remain usable.
- Snake duration is30–300s, default300. At most `(20 + duration_seconds)N`
  natural points enter, within the accepted320N five-minute geometry/work bound.
  Exact retention uses saved duration. All-count2–12 feasibility/common precision
  reuse the adaptive profile; whole input uses `Money.parse_whole`. Fixture defaults
  and10/90s rules remain unchanged. Unimplemented practice stays unavailable.
- Migration040000 preserves room/contract/receipt values and extends the actual
  `pg_get_expr` constraint, composing with independent030000. A common outer
  snake-release `IS NOT NULL` guard closes PostgreSQL CHECK UNKNOWN bypasses;
  configured duration also explicitly requires nonnull. Fixture NULL release and
  legacy fixed-duration NULL room duration remain valid. Downgrade is refused.
- Statistics extend existing fresh-MFA inspection with game-scoped SQL counts and
  original receipts: actual committed entries, paid prizes, house fees and voided
  refunds. Waiting reservation releases are not reported as committed refunds.
  Today's settings and another game's activity never recalculate these totals.

## Fixed current-offer/reader seam

Accepted #52 integration04a321264b586733092ca9cd2435b6cc1b6bdcfe was merged in
`de31539`; later record-only integration `c286ac0` was merged in `1a43231`.
Shared-file conflicts retained both accepted mechanics and the new gate policy.

`Rooms.open_game_room/1` → fixed `current_quote/1` →
`SnakeConfiguredProfile.quote/1` selects new
`snake-configured-comeback-rules-v1` / `snake-configured-comeback-v1` conditions.
It saves exact #52 boundary/protection/return constants and its own duration.
`freeze/1`/`valid_contract?/1` also retain the exact earlier
`snake-configured-rules-v1` / `snake-configured-v1` boost-only map;
`legacy_quote/1` supports compatibility checks. Duel, adaptive boost and fixed
comeback readers remain intact, all under independent game release0.1.0.

Owner values show the current code-selected snake rule while preserving stored
amounts/duration/allocation/modes. Database constraints retain both saved labels.
Future accepted mechanics must extend these literal cases/current selection and
constraints, preserve saved readers and use normal draining. #53 owns contact;
no contact, runtime discovery or generic engine is implemented here.

## ECC TDD evidence

`ecc:tdd-workflow` was the sole cycle, replacing delegated Matt TDD. Security,
E2E and verification-loop guidance applied; no extra checkpoint series selected.

| Guarantee / target | Actual RED → GREEN |
| --- | --- |
| Selected forms/defaults/immutable quotes and per-game drain: `per_game_settings_test.exs` | Seed918728:0/3 (selected writes422; snake showed fixture defaults) → seed839486:3 passed. Real30s HTTP→LiveView→Channel→once settlement/statistics then passed with original5000 gross/762 fee/4238 prizes despite future changes; separate fixture2000 refund/zero fee. |
| Configured native duration parser/visible clock |0/3 valid snapshots rejected →3/3 passed; final native suite24 passed. |
| Ordinary closed-master → selected enable → master open/close | Seed407437:0/1 missing master workflow → seed227459:1 passed. Fixture stays closed; independent-backend ownership revocation while waiting on row1 is also covered. |
| PostgreSQL integrity | Seed864906:0/3 (NULL release/duration rows actually inserted) → fresh seed210114:3 passed. Final suite includes five configured/legacy/current NULL cases. Manual SAVEPOINT and later reverse-probe query without a user transaction were setup failures, not business RED. |
| Cross-game operator ceiling reduction | Seed201801:0/1 (two waiting offers survived ceiling1) → seed580903:1 passed after consistent aggregate limit enforcement. |
| Global display of per-game draining | Fresh seed260867:39/40 exposed missing drain indication when two runs exceeded child allocation1 → affected repeat seed323758:19 passed. Genuine separate-transaction cap/settings races use distinct PostgreSQL backend IDs. |
| Saved configured comeback composition | Seed764146:2/3 (current quote still boost); native3/6 → fresh seed652157:13 passed and native24 passed. Earlier configured boost map remains readable without collision keys. |
| Real configured Canvas routing | Actual two-player browser RED stayed `connecting`: missing configured adapter in `game.js` → fixed explicit adapter list; final Chromium1/1 passed. |

Earlier failed full snapshot seed914118:463/635,83.95% coverage is not readiness.
Four private fixture atom-map/metadata compatibility failures were fixed. An
unboxed mode setup reset only row1, failed before cleanup registration and leaked
an owner, cascading failures. Mode setup and recovery/settlement cleanup now
preserve/restore child records with row1. Fresh assembled results below supersede it.

## Final verification and attribution

- Production revision `1f01f0b`: fresh `spec46_57_assembled_full`, seed660278,
  `MIX_ENV=test ERL_FLAGS='+S 4:4' ... bin/mix-local test --cover`: **665 passed**,
  **90.08% total coverage**,447.5s. GameSettings100%, ConfiguredProfile93.10%,
  RoomSettings86.49%, Rooms93.80%, Inspection97.67%. Log:
  `/tmp/jm-spec46-57-assembled-full.log`.
- After that run started, test-only extensions added explicit Channel input under
  both closed gates, once-only completion, and master reopening that preserves the
  snake's closed child while admitting the fixture. Latest seven public tests:
  **7 passed**, seed855380,9.9s; `/tmp/jm-spec46-57-authority.log`. No production
  change followed `1f01f0b`; later integration changed only the shared record.
- Final isolated Chromium owner/player journey: **1 passed**,2.0m including server,
 1.4m body. Verifies selection/defaults, invalid feasibility, frozen60s quote,
  fixture isolation, cancellation/refund, actual configured30s Canvas, master drain
  while running, original25 Entrada result and7.50 fee statistics. The final
  test-only correction asserts a bounded real countdown, rather than a stopped
 30.0s clock; the harness adds monotonic elapsed time. Log:
  `/tmp/jm-spec46-57-browser-assembled2.log`. Private diagnostics remain disabled.
- Old020000→040000 backfill probe passes: original1034/1525bps fixture quote and
  closed gate unchanged; snake default read remains side-effect-free. Reverse
 040000→030000 probe passes: configured offers/readers preserved, both profiles
  admitted, NULL release/duration rejected. Ordinary030000→040000 is covered by
  fresh full/browser databases. Logs: `/tmp/jm-spec46-57-backfill.log`,
  `/tmp/jm-spec46-57-order2.log` (intentional reverse-version warning).
- Native **24 passed**, **92.81% lines /92.18% branches /89.61% functions**;
  protocol/controls/renderer/transport100% lines, mount67.57% (remaining DOM/error
  paths). Real browser coverage is not numerically combined. Log:
  `/tmp/jm-spec46-57-node-coverage.log`.
- Dev and test `compile --warnings-as-errors`, `format --check-formatted`, four
  native syntax checks and `git diff --check` pass. Browser startup performed the
  existing assets build. No separate TypeScript checker/linter is configured.
  No dependency, lockfile, credential, hook or deployment change was introduced.

Local acceptance is complete; independent combined acceptance remains the
coordinator's responsibility. #58 must admit the actual new image/schema and
retain the real row1 shutdown invariant; this ticket does not update an admission
label or deploy. Staging, real-game12-player measurements and remaining primitive
features retain their selected ticket ownership. Next: independent merge/review
of this clean worker branch.
