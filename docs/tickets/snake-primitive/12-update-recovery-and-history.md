## Parent

[Snake primitive specification #46](https://github.com/loldlm1/juegamuchachon/issues/46).

Source user stories: 75, 76, 77, 78, 79, 83, 84, 85, 99, 100, 102, 103, 104, 105, 106, 107, 108, 109. Inherits the parent specification, glossary, accepted ADRs and confirmed testing boundaries. Draft for breakdown approval; no child issue has been created.

## What to build

A real snake Partida keeps its offered version and one correct financial decision across reconnects, updates, crashes and retries, while historical fixture/snake results and statistics stay accurate.

## Acceptance criteria

- [ ] Persist a valid authoritative final result reached through actual game inputs before financial settlement; a later failure recovers that result and settles it once.
- [ ] An interrupted Partida without a valid saved final result receives full original Entrada refunds and no house fee; never combine prizes and refunds or multiply entry-child/ledger effects.
- [ ] Exercise failure/restart/race points before and after saved outcome and settlement, including disconnect/return/deadline states and concurrent wallet operations, while preserving exact pots/fees/prizes/net results.
- [ ] New settings/releases affect only future offers; existing waiting/running conditions, saved contracts, public results, receipts and historical statistics retain their original interpretation.
- [ ] Preserve supported older private fixture readers and already offered/recorded fractional conditions, plus valid identity-preserving historical operation retries; version labels alone cannot prove rollback compatibility.
- [ ] Use ordinary admission draining and actually compatible runtime/readers for update scenarios; do not add permanent hosting of all past versions, extra game services or public/admin result overrides.
- [ ] Verify game attribution and existing settled-net rankings with recovered/voided outcomes, preventing duplicate or cancelled contributions.
- [ ] Demonstrate these decisions through approved public player/owner workflows and real PostgreSQL concurrency/restart tests, with only isolated private time/failure support and no fabricated final result used as complete gameplay evidence.

## Blocked by

- T09 — Resume interrupted control without resetting the Partida
- T11 — Operate each Juego with independent conditions and statistics
