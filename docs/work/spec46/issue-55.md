# Ticket #55 — reconnect and untrusted input

Scope: [approved #55](https://github.com/loldlm1/juegamuchachon/issues/55),
[parent](../../specs/snake-primitive.md), [game standard](../../agents/games.md).
Worker `worker/spec46-issue55`, `/tmp/jm-spec46-issue55`; start `c972b43`,
immutable main review baseline `fca48744c6aab723843178d94300b40856eb6285`.
The owner's explicit hybrid selection on 2026-11-03 authorizes routine task
commits/local integration. Coordinator alone owns GitHub, PR60 and the shared
execution record. No main merge, release, deployment, SMTP or cash activation.
Implementation `eebc11a`; phase: local acceptance complete, independent review
and integration next.

## Behavior and limits

- Reuses the existing authenticated HTTP/LiveView/Channel/runtime boundaries.
  There is no new transport, configuration store, public outcome selector or
  dependency. No Elixir production code or saved game conditions changed.
- A resync callback belongs to its connection epoch and last observed live
  state. An older snapshot success/error/timeout cannot replace a rejoined
  stream or interrupt newer streaming input on the same connection. Older
  elapsed snapshots cannot alter transport controls. Input acknowledgements
  retain their existing monotonic sequence and epoch checks.
- Terminal receipt and subsequent page disposal close the owned channel/socket
  once. Late callbacks cannot revive a terminal or disposed transport. Existing
  server durable terminal read-back is preserved.
- Existing authoritative per-user sequence and 20 commands/game-second budget
  survive tabs and reconnect; the ingress limit remains60 events/wall-second,
  subscriber limit8/user, frame/reassembled-payload limit4096 bytes. These are
  existing server bounds, not new capacities. Boost expires after300ms without
  fresh input; prepaid credit remains server-owned. Monitor cleanup never
  cancels another tab's newer hold. Ordinary last-heading motion and the finite
  clock continue, with unchanged loss/return and financial participation.

## ECC RED/GREEN evidence

`ecc:tdd-workflow` is the sole implementation cycle, explicitly replacing Matt
TDD. ECC security-review, e2e-testing and verification-loop also applied; extra
checkpoint commits were not selected.

| Guarantee | Actual RED → GREEN |
| --- | --- |
| Old connection snapshot success/error/timeout; stale running snapshot; terminal then page disposal | Native transport+lifecycle target:5/11 passed,6 intended failures →14/14 passed after the complete fix. `/tmp/jm-spec46-55-native-red.log`, `/tmp/jm-spec46-55-native-green.log`. |
| Outstanding same-connection resync versus newer streaming authority | Additional native transport target:11/13 passed,2 intended error/timeout failures → all pass using an accepted-observation guard confined to resync callbacks. `/tmp/jm-spec46-55-stream-red.log`. |
| Real snake disconnect/tab/hostile/return/ending guarantees | New public journeys supplement existing server behavior. No server implementation was added solely to manufacture a RED. See final validation below. |

The RED/GREEN native target was `node --test
assets/js/snake/transport.test.ts assets/js/snake/lifecycle.test.ts` (the second
RED selected `transport.test.ts` alone). Complete native coverage uses
`node --experimental-test-coverage --test assets/js/snake/*.test.ts`.

The first public attempt had test compilation setup mistakes (macro/import
conflicts), not business RED. Subsequent test-only corrections account for a
valid replacement-food pickup and compare immutable commitment/roster fields
across ordinary settlement. A terminal authorized read may legitimately close
before a later stale input; the test requires saved-result delivery, bounded
normal closure and no successful stale acknowledgement, alongside direct
public rejection and unchanged durable outcome. It does not require a reply
from an already closed channel.

## Validation and attribution

Accepted integration `ad6de07` was merged (record-only fast-forward). Earlier broad public run,
seed868478:27/28 passed; the unchanged fixture terminal `assert_push`100ms timed
out under concurrent cold compilation. Latest warm targeted run includes that
case; no assertion is skipped or weakened. First browser startup exceeded the
existing120s cold-start allowance. A cleanup/start race caused the next attempt
to fail before registration with connection refused; neither is gameplay RED.
A later attempt reached both registrations and identified an immediate
recharge-redirect/navigation race in the test. It now waits for the visible200
chapitas before navigating to the room. No gameplay assertion was reached in
those setup failures. The final warmed browser run passes.

- Final real snake plus existing transport public suite: **20 passed**, seed402079,
  34.5s. `/tmp/jm-spec46-55-authority.log`. It includes all five new snake cases
  and all15 existing transport cases, including the earlier100ms timeout.
  Command: `MIX_ENV=test MIX_TEST_PARTITION=spec46_55 ERL_FLAGS='+S 4:4'
  bin/mix-local test test/juegamuchachon_web/snake_reconnect_journey_test.exs
  test/juegamuchachon_web/game_transport_test.exs`.
- Existing boost/comeback eight cases all passed in the earlier28-case run;
  that command overall was27/28 because of the separately resolved fixture
  timing failure. No Elixir production change followed or is present here.
- Final complete native snake suite: **38 passed**, **93.06% lines /93.18%
  branches /90.12% functions**; transport100% lines,91.18% branches,93.33%
  functions. `/tmp/jm-spec46-55-final-native-coverage.log`. Remaining numerical
  coverage gaps are mount DOM/error paths (67.57% lines), renderer branches,
  controls and transport callback branches. Browser coverage is not numerically
  combined with native coverage.
- Backend full coverage is inherited, not rerun or relabeled as this ticket's
  measurement: accepted [#57 evidence](issue-57.md), production `1f01f0b`,
  seed660278, **665 passed /90.08% total**. Coordinator approved proportional
  verification because this ticket changes only TypeScript production code;
  the final assembled whole-spec server run remains required later.
- Actual isolated Chromium: **1 passed**,49.6s body /1.6m total, implementation
  `eebc11a`. `/tmp/jm-spec46-55-browser4.log`. Uses
  `E2E_DATABASE=juegamuchachon_e2e_spec46_55 E2E_PORT=4155
  E2E_SNAKE_PREVIEW=1 MAIL_DELIVERY_MODE=fake npm run test:e2e --
  test/e2e/snake_reconnect.spec.ts`, pinned Node24.16.0 and existing harness.
  It closes the real native game WebSocket while Space is held, observes
  connection/rejoin and released boost, reloads the same match with monotonic
  sequence/time, sends hostile real frames (including4096-byte cap enforcement
  via5000-byte message/close1009), confirms unchanged available/reserved balances,
  revokes the second player's live connection through ordinary logout from
  another tab, then finishes through controlled time, checks disabled terminal
  controls/no further input, reloads the saved result and opens the real settled
  result. Port4155 is released normally. Browser diagnostics remain private.
- Dev and test `compile --warnings-as-errors`, `format --check-formatted`, Node syntax
  checks for changed source/tests and `git diff --check` pass. Focused review
  and targeted scan found no new credentials, dynamic HTML/eval or logging;
  existing cookie/CSRF/origin/session/roster/input guards remain in use. No
  dependency/lockfile, hook, credential or deployment change.
  The successful browser startup ran the existing assets build. No standalone
  TypeScript checker or linter is configured; syntax/native tests and esbuild
  are the available client checks.

No staging or aggregate twelve-player capacity evidence is claimed. That remains
selected #59 work. Device customization and local Práctica remain their assigned
tickets. Local ticket acceptance is complete; combined primitive acceptance
remains the coordinator's responsibility. Next: independent review and
integration of this clean committed branch. No target deployment was performed.
