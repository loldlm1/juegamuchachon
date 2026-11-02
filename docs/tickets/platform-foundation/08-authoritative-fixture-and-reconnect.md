## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 32, 33, 34, 35, 36, 37, 71, 72, 73, 74. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Exercise the running-game boundary through a bounded internal fixture: authenticated participants send validated inputs, reconnect to their existing seats and see a durable terminal result pending settlement.

## Acceptance criteria

- [ ] Run independently owned/supervised sessions through a narrow game adapter, keeping authoritative state/outcomes server-side and ordinary database writes out of the simulation tick path.
- [ ] Reject unauthorized, malformed, oversized, duplicate and out-of-phase inputs; clients cannot choose winners, balances, prize tables or a replacement identity.
- [ ] During play keep the roster fixed, allow only the same account to reconnect to its existing seat and return canonical state without a new reservation/readiness transition.
- [ ] Do not pause all opponents, add a replacement participant/bot or auto-refund a started entry on disconnect.
- [ ] Require bounded inputs/state, finite ending and an explicit inactivity policy before a real integration can be published; fixture behavior is test support rather than selected real-game mechanics.
- [ ] Validate a terminal fixture outcome against its frozen roster and quoted contract, save it durably and expose a clear result/pending-settlement state without awarding balances yet.
- [ ] Test reconnect churn, ownership/phase checks, invalid outcomes and durable result read-back through authenticated Channels/HTTP; all fixture hooks remain unavailable in production, including to admins.

## Blocked by

- T07: Start a Partida using Listo and the 180-second countdown
