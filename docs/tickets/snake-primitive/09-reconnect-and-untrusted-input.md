## Parent

[Snake primitive specification #46](https://github.com/loldlm1/juegamuchachon/issues/46).

Source user stories: 13, 41, 58, 59, 60, 61, 62, 63, 94, 107, 108, 109. Inherits the parent specification, glossary, accepted ADRs and confirmed testing boundaries. Draft for breakdown approval; no child issue has been created.

## What to build

A player's lost or stale connection safely releases boost and can reconnect to the same continuing contest, without resetting score, protection, time, sequence or financial participation.

## Acceptance criteria

- [ ] On stale/disconnected input release held boost and retain ordinary last-heading motion under normal loss/return rules; do not introduce an avoidance bot, shared pause, replacement seat or automatic refund.
- [ ] Same-account reconnect resumes the current authoritative score/body, sequence, rate budget, food budget, clock and protection state; refresh or switching connections cannot mint points or extend immunity.
- [ ] Keep the committed Entrada and locked roster intact, with clear connection/result feedback and routing to the real final outcome when the match has already ended.
- [ ] Reject unauthorized/non-roster/revoked sessions, forged scores/winners, malformed/out-of-range/oversized/replayed/rate-exceeding commands and stale terminal inputs under bounded processing.
- [ ] Preserve protection/retention deadlines and once-only contact/drop effects across disconnect during boost, collision, return and match ending.
- [ ] Keep private deterministic setup and fixture controls outside ordinary production interfaces; extending the real game must not expose a public/admin outcome selector.
- [ ] Verify actual websocket close/rejoin and HTTP result access, held-action cancellation, hostile inputs and bounded terminal cleanup through the approved public seam plus focused browser reload/disconnect scenarios.

## Blocked by

- T05 — Use boost as a visible earned-mass tradeoff
- T06 — Recover from boundary collisions with timed retention and protected return
