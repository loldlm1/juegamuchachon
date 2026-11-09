# Game integration standard

Apply this standard when designing, implementing or updating any Juego. It records selected project conventions; it does not authorize implementation or deployment by itself. Read the root [glossary](../../GLOSSARY.md) and relevant [ADRs](../adr/) first.

## Independent releases

- Give each game a stable identity and independent `MAJOR.MINOR.PATCH` release numbers. The first development release of a new game starts at `0.1.0`.
- Keep released contents immutable: ship code or asset changes under a new release identity. Another game's version and the platform deployment version advance independently.
- Use patch releases for compatible fixes and minor releases for development iterations; assess actual contract compatibility rather than inferring it from the number. Record meaningful behavior and compatibility changes in the existing specification/PR/release evidence.
- Keep a game's release identity separate from gameplay/payout contracts and concrete room settings. An admin fee or entrada change creates new offered conditions; it does not necessarily change the game code release.

See [ADR 0011](../adr/0011-independent-game-releases-and-saved-match-rules.md).

## Preserve the offered match

- Associate each room offer and its partida with the game release, versioned rules/payout policy and concrete offered conditions, including entry, fee and duration.
- Apply new settings/releases to new offers. Existing offers and running partidas keep their saved conditions; completed outcomes, receipts and balances retain their original interpretation.
- Use compatible runtime/readers and normal admission draining for actual updates. Historical results must remain readable, without requiring permanent hosting of every past game runtime.
- Test the compatibility and recovery behavior actually claimed. Version labels alone do not prove safe rollout or rollback.

## Reuse platform boundaries

- Reuse accounts, catalog, admission, rooms, entry reservations/commitment, balances, settlement, rankings and recovery. A game supplies its mechanics and authoritative results; it does not maintain a second wallet or directly award client-reported winnings.
- Preserve browser rendering with server authority for competitive play. Separate drawing/input from transport and authoritative simulation so presentation can improve without replacing financial rules.
- Start from the existing adapter seams for initialization, validated input, simulation updates, snapshots and terminal outcomes. Bound commands, state and work; validate outcomes before settlement.
- Preserve finite partidas with a locked starting roster, bounded inactivity/reconnect behavior and a terminal result. Saved valid results settle once; platform-interrupted matches without a valid saved result follow the existing full-refund/no-fee policy.
- Keep Práctica browser-local and separate from competitive admission, balances and rankings. Platform-owned bots remain confined to Práctica.

These boundaries follow [ADR 0001](../adr/0001-browser-rendered-games.md), [ADR 0002](../adr/0002-finite-match-lifecycle.md), [ADR 0004](../adr/0004-browser-local-practice.md) and [ADR 0005](../adr/0005-recover-results-and-void-unfinished-matches.md).

## Independent configuration and evidence

- Scope settings and statistics to the game, while respecting the platform's validated aggregate resource/capacity limits. See [ADR 0009](../adr/0009-isolate-game-settings-and-statistics.md).
- Apply the platform's exact financial precision and whole funding/entry input rules. Each game still needs its own agreed payout policy and feasible configuration/rounding checks. See [ADR 0010](../adr/0010-whole-top-ups-and-fractional-balances.md).
- Identify the game release, actual workload and environment in gameplay/performance evidence. Test the real game and supported participant range; private fixture results do not prove a new game's performance.
- Choose mechanics, duration, commission, supported capacity, assets and performance targets in that game's approved scope. The snake's five-minute duration, 15% commission, prize curve and twelve-player performance target are not automatic defaults for every future game.

## Incremental shared implementation

The current integration selects explicit game keys, independent releases, fixed adapter/rule readers and per-game settings/statistics. Serpientes 0.2.0 adds a saved size-aware steering identity while earlier 0.1.0, fixture and Snake contracts retain their original readers. Admission, aggregate capacity, settlement, recovery and ranking remain platform boundaries. Browser-local Práctica uses its guarded private worker and never creates competitive participants. These implemented seams do not imply a generic plugin system or ordinary production availability.

Reuse the bounded game-incident boundary in [ADR 0013](../adr/0013-bounded-game-incidents-independent-of-gameplay.md) when instrumenting another game. Derive game/release/match context from saved server conditions and keep browser observations separate from authoritative results. Preserve private access, retention/storage/queue/export limits and reporting-failure isolation; raw traffic, credentials and unnecessary personal identifiers do not belong in reports. Sentry delivery remains a separate future adapter.

Reuse concrete code where the platform already owns the behavior; extract additional shared helpers when actual game requirements justify them. Do not build a generic plugin engine, independent game services, a new monitoring platform or permanent hosting of all old versions solely to satisfy this document.

The active handwritten Culebreo Canvas presentation is retired under [T02/#119](../work/spec117/issue-119.md). The [adaptation discussion](../plans/pixi-games-backend-discussion.md) selects retiring its active presentation during puzzle-game implementation and keeping Culebreo future/unplayable, while preserving its immutable source reference, backend/history and useful renderer-neutral mechanics/protocol/fixture boundaries under [game clients](game-clients.md). The [current handoff](../work/spec97/next-discussions.md) puts Rebulú then ¡Qué Bolas! with minimum platform integration before the larger standalone design/artwork upgrade and final presentation binding; a new Culebreo client and Phaser work remain later. Each adaptation retains its own identity, rules, releases and rights review. That retirement does not mark the remaining puzzle adaptations or later design binding complete.
