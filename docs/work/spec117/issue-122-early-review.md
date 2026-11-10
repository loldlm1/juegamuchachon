# T05/#122 independent early security/correctness review

Read-only review on 2026-11-10 of dirty worker `/home/loldlm/.local/share/codex-worktrees/juegamuchachon/spec117/issue122`, HEAD `db7c9fb5de757099170d35aa53e61210c103cea7`. Immutable specification baseline remains `fd99041df35790d87107f0240b1e9cd1f1a6a899`; accepted T04 is `c099b5b8f6246514fdb3f99f3ac777bcecbdcab6`.

Read current root AGENTS, installed execute contract, ECC security-review/verification-loop, all nine T05 criteria, parent specification/testing decisions, spec-117 execution record, verification guide, both supplied room maps, candidate production diff, relevant pinned Ecto code and affected test sources. Scope: settings/admin authorization/input, six-seat offer compatibility, replenishment/poll/locks/finality, migration/runtime configuration and fixture/legacy boundaries. No repository, Git, GitHub, database, build, test, browser or install mutations. This outside-worktree note is the sole file written.

## Findings requiring owner fixes

1. **P2 — Empty cancellation can leave mounted lobbies stale.** Current `lib/juegamuchachon/rooms.ex:252,275` calls `enforce_policy!`, but its result contains affected participant IDs rather than whether rooms were cancelled. If policy enforcement cancels empty waiting rooms and inserts no replacement, both lists are empty and no `:rooms_updated` broadcast occurs. Example: four empty current Rebulú offers saved under allocation4/aggregate4, then explicit operator ceiling2: two offers cancel, no further offer fits, and no notification is sent. `RoomsLive` handles its clock by updating clocks, not reloading the lobby; mounted lists can retain cancelled offers. Small regression: subscribe to `rooms:integration`, establish that scenario, replenish, assert surplus terminal statuses plus `assert_receive :rooms_updated` despite `{:ok, []}`. Implementation owner acknowledged and plans cancellation metadata plus ECC RED/GREEN after the current source freeze.

2. **P2 — Whitespace-only counts still reset saved allocations after the initial blank-count fix.** Current `lib/juegamuchachon/rooms/settings.ex:88–96` rejects only exact `""`/nil. Pinned Ecto3.14.3's `Changeset.cast` trims values for empty filtering (`deps/ecto/lib/ecto/changeset.ex:762–776,896–927`); `Ecto.Type.trim/2` uses `String.trim_leading` (`deps/ecto/lib/ecto/type.ex:1007`). Therefore `" "` and tab are replaced by schema defaults, and the raw-value guard misses them. Both administrator shapes accept those binaries. Saved per-game3 can silently become2 and cancel excess offers; saved aggregate5 can silently become4 when coherent. Small regression: use nondefault allocation3/aggregate5 and held/offered rooms, submit whitespace via both update paths, assert error and unchanged settings/status/financial holds. Implementation owner acknowledged and plans trimmed blank rejection plus ECC RED/GREEN. This residual finding was inspected after the exact-empty fix appeared; the known original malformed/nil-arithmetic issue is not duplicated.

Both findings were sent promptly to coordinator and implementation owner. No reproduction/test result is claimed by this reviewer.

## Source conclusions and limits

- New ordinary future settings/quotes enforce min2/max6; private legacy readers/accounting remain2–12. The unchanged Operator call `open_game_room("snake-primitive")` now dispatches through its exact existing private guard (fixture enablement + Local/Test mailer + Mock payment). Operator bytes match accepted T04; public Snake remains retired and replenishment explicitly targets Rebulú.
- Replenishment uses one existing Runtime poll, one row1 gate and a batch capped at10; checks current modes/caps, global draining and current quotes under that gate. All waiting/running game identities count aggregate occupancy, including pending finality; settlement/refund status transitions remain transactional. No premature terminal-outcome capacity release was found.
- Existing lifecycle gate → ordered Users → Wallets ordering, T04 once-captured valid birth, connected-roster handling and started-disconnect behavior were unchanged by the inspected diff. New admin writes retain gate-first verified owner/MFA/session rechecks. Existing current-term preservation and incompatible-waiting cancellation paths were inspected.
- Allocation coherence sums actual registered public allocations only (currently Rebulú), as settled by the coordinator. No future ¡Qué Bolas! ghost allocation is required now. Explicit existing values survive the defaults-only migration; invalid runtime ceiling input raises; no credentials/deployment changed.
- Capability/runtime prechecks occur before gate acquisition. A synthetic concurrent Application-env/persistent-term mutation can stale those reads, but no public/admin live-toggle API or production-facing violation was identified. Startup flags are distinct from gate-protected DB mode/allocation edits. No extra blocker is asserted on this hypothetical.
- Build/type/format/tests/coverage/browser/security execution: **not run by this review**, intentionally avoiding the owner's active shared verification freeze. Test-source inspection cannot replace actual RED/GREEN, source-bound ≥80% affected coverage or short lobby/browser evidence. No sustained/native24, deployment, full-spec acceptance or T06 unlock is claimed.
- This early review is bound to the snapshots below. Only Rooms and Settings changed during inspection; their final changed hunks were reread. Their two acknowledged pending fixes require fresh review/validation on final bytes. A fresh integration review remains required.

## SHA256 start snapshot

```text
7a7a633ca5f1f0dff69d9e1c9cc1561931c6077564b82ce500dc57df82118bf3  config/runtime.exs
1d1918da54117c5ef5faa7fa6c77bcbada5f5d1068d71109bad630712b09490a  lib/juegamuchachon/admin/room_settings.ex
d338e6d52a5a90510f48e61b9b266a40637ef81076c91f6f3082db3bf51b5035  lib/juegamuchachon/rooms.ex
121bc255afb407b0c464abf3814ee6c0d2563e6ba1c272905b049a2710b292da  lib/juegamuchachon/rooms/game_settings.ex
54db6e5818e6af9a25e82f9d67eeffb8d08b006f60df20f7ff8a17809686e907  lib/juegamuchachon/rooms/runtime.ex
0e2cd37b9ac6406874907fb2dbc3c6ae4e0ff4a6ca539926f0e718d1ce6db89f  lib/juegamuchachon/rooms/settings.ex
3025aecc8a0d6841809f4f7671768503cd949c1ae599c296da44ee7f43df10d9  lib/juegamuchachon_web/controllers/admin_room_settings_controller.ex
fecf4aa95d7e97cce428c47fe15b502fd02b07d4733e56f5dab4c63745ef7f07  lib/juegamuchachon_web/controllers/admin_room_settings_html.ex
782047c6e0c4aa5102039f4eb38cdbf24a6ac7930599f1d26fb538ec49c1c2de  priv/repo/migrations/20261110010000_default_six_seat_room_policy.exs
6213c63c54361bd68aeff1ced16ff2db36fec27fc82d6cb8ce4a3ad7dfb8668a  lib/juegamuchachon/benchmarks/operator.ex
90bd93adb5b67567ca16ca73945ea4dfd809c9b7d997dbcdc4ccb5b8036ba0ba  test/support/game_fixtures.ex
```

## SHA256 end snapshot (reread changed hunks)

```text
7a7a633ca5f1f0dff69d9e1c9cc1561931c6077564b82ce500dc57df82118bf3  config/runtime.exs
1d1918da54117c5ef5faa7fa6c77bcbada5f5d1068d71109bad630712b09490a  lib/juegamuchachon/admin/room_settings.ex
6b9f700afd206d65f4ef5468d6af60178b6da02012dba891cf598b2242b2bd17  lib/juegamuchachon/rooms.ex
121bc255afb407b0c464abf3814ee6c0d2563e6ba1c272905b049a2710b292da  lib/juegamuchachon/rooms/game_settings.ex
54db6e5818e6af9a25e82f9d67eeffb8d08b006f60df20f7ff8a17809686e907  lib/juegamuchachon/rooms/runtime.ex
b143b8f12f85c8d3a9877654a310246cd10bf61a1b5b766612acf7d325358709  lib/juegamuchachon/rooms/settings.ex
3025aecc8a0d6841809f4f7671768503cd949c1ae599c296da44ee7f43df10d9  lib/juegamuchachon_web/controllers/admin_room_settings_controller.ex
fecf4aa95d7e97cce428c47fe15b502fd02b07d4733e56f5dab4c63745ef7f07  lib/juegamuchachon_web/controllers/admin_room_settings_html.ex
782047c6e0c4aa5102039f4eb38cdbf24a6ac7930599f1d26fb538ec49c1c2de  priv/repo/migrations/20261110010000_default_six_seat_room_policy.exs
6213c63c54361bd68aeff1ced16ff2db36fec27fc82d6cb8ce4a3ad7dfb8668a  lib/juegamuchachon/benchmarks/operator.ex
90bd93adb5b67567ca16ca73945ea4dfd809c9b7d997dbcdc4ccb5b8036ba0ba  test/support/game_fixtures.ex
```

Next action: implementation owner completes the two focused ECC fixes and current-source verification; coordinator performs final candidate/integration acceptance separately.
