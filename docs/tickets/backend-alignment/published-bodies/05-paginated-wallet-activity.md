## Parent

[Specification #97 — Complete backend support for design 0.2.0 and refine Culebreo gameplay](https://github.com/loldlm1/juegamuchachon/issues/97). Primary stories: 61–80.

## What to build

A wallet owner can browse movements older than the latest 100 through bounded pages, keep their place when new activity arrives, see a new-activity notice, and explicitly return to latest. Authoritative balances and pending-operation status can stay current independently of the older history page, with clear freshness and no confusion between a visible slice and all funds.

Extend the existing owner read/update and minimal Spanish wallet UI together. Preserve exact amounts, financial commands, holds, capacity, original operation identities and reconciliation; no new payment engine or full-history total inferred from rows is needed.

## Acceptance criteria

- [ ] More than 100 actual own movements can be retrieved through bounded continuation with deterministic equal-timestamp ordering and no skipped/duplicate rows within the claimed page scope. Range, continuation and completeness are explicit.
- [ ] Foreign/invalid continuations and revoked/foreign sessions are denied safely; obsolete responses after account or cursor changes cannot expose another owner's data.
- [ ] Older-page position remains stable when movements arrive, a truthful new-activity notice appears, and explicit refresh returns to latest. The actual browser behavior matches the reader contract.
- [ ] Available/reserved balances and pending-to-completed/failed status use authoritative sources and may update independently. Their freshness/scope is distinguishable from the retained older page; visible rows establish neither balance nor lifetime totals.
- [ ] Failed reads preserve confirmed same-owner data truthfully and never fabricate zero, complete history, payment success or a released hold. Display retries issue no financial command.
- [ ] Existing exact hundredths, positive-whole recargas, fractional retiros, bounds, incoming capacity and withdrawal/entry holds remain correct. An authorized uncertain command retry reuses its original identity and may complete once, with no new/duplicate financial effect.
- [ ] Persisted wallet/payment journeys cover pagination, equal times, new arrivals, updates, privacy, concurrency and failures. A Chrome browser journey demonstrates older navigation, notice, independent status and refresh.
- [ ] The contract/examples document authorization, continuation, freshness and recovery; actual RED/GREEN, relevant coverage and security checks are recorded. Simulation labels remain explicit and no SMTP, payment provider or target operation occurs.

## Blocked by

None (can start immediately).
