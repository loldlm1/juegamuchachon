# Independent integration — #55 reconnect and untrusted input

Reviewed the [canonical ticket](https://github.com/loldlm1/juegamuchachon/issues/55),
[approved parent](../../specs/snake-primitive.md), [game standard](../../agents/games.md),
glossary, applicable authority/lifecycle/recovery/release ADRs and
[worker evidence](issue-55.md). The shared execution record confirms that #51,
#52 and #57 are integrated and locally accepted. The owner's 2026-11-03 hybrid
authorization permits this task merge and evidence commit; no main merge,
deployment, SMTP, release or shared GitHub mutation is included.

## Revisions and review

- Immutable main review baseline: `fca48744c6aab723843178d94300b40856eb6285`.
- Clean integration before merge: `ad6de074449b8e7e4daef04abf00bd5191e34823`.
- Clean worker `worker/spec46-issue55`:
  `0201fbc9703fbf9a6c451d9d34118f05d1177431`; implementation
  `eebc11acc8cf6bd282969a677e233d5cd456d885`. The worker includes the current
  integration tip. Reviewed its complete diff from that tip.
- Ordinary conflict-free `--no-ff` integration:
  `ccfaddcef4b93745f8a08d51b179d439f0ff63db`.

No material correctness, regression, security or scope finding remains.
The only production change is `assets/js/snake/transport.ts`. Snapshot resync
callbacks check both their connection epoch and the accepted-state observation
count; a rejoin or newer same-connection stream supersedes them. The observation
guard is confined to resync callbacks, so normal streamed frames do not discard
valid input acknowledgements. Elapsed snapshots and input sequences remain
monotonic. Terminal/disposal flags invalidate late callbacks, and owned channel
leave/socket disconnect occur once across terminal receipt and later cleanup.

The additional tests exercise observable transport behavior, actual snake
Channel reconnect and durable participation/result invariants. Existing server
authorization, frozen roster, sequence/rate limits, bounded subscribers/frames,
prepaid boost credit and stale-hold expiry remain authoritative. No Elixir
production code, financial policy, saved match conditions, dependency, lockfile,
hook, credential or deployment configuration changed. Deterministic setup stays
inside existing private test support; no production outcome selector was added.

Inspected the actual worker ECC RED logs: the initial target had six intended
behavior failures (5/11 passed), and the subsequent same-connection stream
target had two intended error/timeout failures (11/13 passed). The recorded
GREEN and complete native run cover these cases. Public-test compilation/setup
errors and browser startup/navigation failures are distinguished from behavior
RED in the worker record; no failed run is presented as acceptance.

## Checks on the integrated revision

Elixir commands used `ERL_FLAGS='+S 4:4'`; test commands used the fresh isolated
`MIX_TEST_PARTITION=spec46_merge55`. Node commands used
`/home/loldlm/.asdf/installs/nodejs/24.16.0/bin` first on `PATH`.

```sh
node --experimental-test-coverage --test assets/js/snake/*.test.ts
MIX_ENV=test MIX_TEST_PARTITION=spec46_merge55 ERL_FLAGS='+S 4:4' bin/mix-local test \
  test/juegamuchachon_web/snake_reconnect_journey_test.exs \
  test/juegamuchachon_web/game_transport_test.exs \
  test/juegamuchachon_web/snake_boost_journey_test.exs \
  test/juegamuchachon_web/snake_comeback_journey_test.exs
MIX_ENV=dev bin/mix-local compile --warnings-as-errors
MIX_ENV=test MIX_TEST_PARTITION=spec46_merge55 bin/mix-local compile --warnings-as-errors
bin/mix-local format --check-formatted
bin/mix-local assets.build
node --check assets/js/snake/transport.ts
node --check assets/js/snake/transport.test.ts
node --check assets/js/snake/lifecycle.test.ts
node --check test/e2e/snake_reconnect.spec.ts
git diff --check ad6de07 HEAD
```

- Complete native snake suite: **38 passed**, no failures/skips; **93.06% lines,
  93.18% branches, 90.12% functions**. Transport: **100% lines, 91.18% branches,
  93.33% functions**. Log: `/tmp/jm-spec46-merge55-native.log`.
- Affected public suites: **28 passed**, seed **746418**, **41.9s**, no skipped
  or weakened assertions. This includes all five new real-snake journeys,
  all fifteen existing transport cases and eight boost/comeback cases.
  Log: `/tmp/jm-spec46-merge55-public.log`.
- Dev/test compilation with warnings as errors, repository formatting,
  complete asset build, all four changed TypeScript syntax checks and diff
  whitespace checks: **passed**. No standalone TypeScript checker or JavaScript
  linter is configured; syntax/native tests and the esbuild build are the
  available client checks.
- Focused source/test scan found no new credentials, dynamic HTML/eval or
  logging. Reviewed cookie/CSRF/origin/session/roster enforcement and the
  hostile/replay/revoked-session/oversized-message tests; no new exposure found.

## Attributed evidence and limits

Inspected the worker's successful real Chromium output:
`/tmp/jm-spec46-55-browser4.log`, **1 passed**, 49.6s body / 1.6m total on
implementation `eebc11a`. The merged browser source and production implementation
are identical. This is attributed worker evidence, not a second merger browser
run. It closes/rejoins the app's real WebSocket while Space is held, reloads the
same match, probes hostile/replayed/foreign/oversized frames (close1009), checks
balances, revokes a live socket by logout from another tab, then verifies bounded
terminal cleanup and the real settled HTTP result. Earlier setup failures and
the earlier cold fixture100ms terminal assertion failure remain disclosed in
the worker record; the final worker and integrated affected suites pass without
timeout increases or assertion weakening.

Backend full coverage is inherited unchanged from accepted [#57](merge-57.md),
production `1f01f0b`, seed660278: **665 passed / 90.08% total coverage**. The
coordinator explicitly approved this proportionate attribution because no backend
production code changed; it is not this ticket's new measurement. Final
assembled whole-spec server checks remain required. Native numerical gaps
remain in mount DOM/error paths (67.57% lines), renderer/control branches and
transport callback branches; browser evidence is not numerically combined.

Local #55 integration acceptance passes. Target deployment and twelve-player
staging capacity/usability acceptance were not performed and remain selected
#59/combined-spec work. The coordinator owns shared status, subsequent tickets,
the final combined Standards/Spec review and whole-spec acceptance. No #53
branch was merged or its dependency status changed by this integration.
