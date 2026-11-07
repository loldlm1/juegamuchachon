## Parent

[Specification #97 — Complete backend support for design 0.2.0 and refine Culebreo gameplay](https://github.com/loldlm1/juegamuchachon/issues/97). Primary stories: 11–30.

## What to build

An admitted participant can see a named, coherent waiting-room roster in the ordinary application, change Listo, leave or reconnect, and follow the transition into the frozen starting Partida. Public aggregate discovery remains distinct from access to admitted-only names.

Use the existing room commands, reservation/connection policy, locking and updates. Deliver the bounded authorized read, minimal Spanish presentation and persisted/browser evidence together, including truthful last-confirmed/error/recovered states.

## Acceptance criteria

- [ ] Before admission, discovery exposes the existing aggregates and saved offer conditions; after admission, the same-room participant sees public usernames, own marker and distinct connection/Listo states. No email, private signature, credential or unnecessary internal identifier leaks.
- [ ] Roster rows, counts, own membership, saved terms and authoritative deadline form one coherent scope/revision. Obsolete membership/read responses cannot restore a released row or replace a started roster.
- [ ] Retained disconnected reservations follow existing policy, released reservations disappear, multitab ownership remains correct, and start replaces waiting membership with the locked competitive roster.
- [ ] Existing minimum-connected, deadline, all-ready and full-room start behavior is preserved. A projection or refresh issues no lifecycle command; legitimate connection and locked reconciliation effects remain intact.
- [ ] Foreign, revoked, expired and stale scopes are denied or represented truthfully, including release/start/admission races. Cached roster data is not proof of current membership.
- [ ] Rejoin uses the same admission and Entrada; repeated reads or multiple tabs create no duplicate charge or incorrect release.
- [ ] Focused PostgreSQL-backed HTTP/LiveView/Channel journeys and concurrency cases prove the lifecycle, authorization and exact financial effects. A Chrome browser journey demonstrates visible names, readiness changes and failure/recovery.
- [ ] The frontend contract includes actor/permission, fields/units, events, scope/completeness/freshness and reproducible persisted examples. Record actual RED/GREEN and applicable coverage/security checks; no target deployment or physical-device acceptance is required.

## Blocked by

None (can start immediately).
