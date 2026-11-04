# Bounded target attachment diagnostics

Scope: diagnostic follow-up to the actual failedN12 attach in spec46/PR60,
retaining immutable review baseline
`fca48744c6aab723843178d94300b40856eb6285`. Worker started at current integration
`3a98664d143c2ec9e32c662717e8c9fc43f7bfe6`. This changes acceptance helpers only;
application/assets/build inputs, the admitted7a9642f/c954 image/schema28, game
clock, admission, financial boundaries and all acceptance gates stay unchanged.
The existing failure proves a rendered attachment remained connecting; it does
not prove its underlying cause. The separate archived successful transport
probes do not establish newN12 acceptance.

## Behavior and privacy

Normal Playwright listeners are installed immediately before concurrent
attachments on the two existing renderer pages. Each retains at most64 events
and observes at most4 sockets. All12 attachment stages retain one fixed stage
and relative timestamp each. There are no additional pages, browser contexts,
CDP sessions, transports or driver timers during successful attachment. Success
detaches every added listener before ordinary sustained measurement.

The first rejection synchronously freezes and detaches listeners before any
failure DOM reads or cleanup. Two parallel existing-page predicate reads are
bounded to750ms after the failure; this bound changes no readiness/game timing
gate. Only the existing private first-failure payload gains detailed evidence.
The public report gains fixed schema/count metadata. Existing assertion
message/stack retention and exclusive private writer behavior are preserved.
Concurrent later failures and diagnostic/storage errors preserve the original
first rejection.

URLs become fixed path classes after secure scheme plus expected host/effective
port checks; HTTPS and WSS correctly share the443 boundary. No URL value,
userinfo, query, fragment, path token, header, body, dynamic error, frame payload,
name, player/match ID, CSRF/session/cookie, screenshot or trace is added to the
diagnostic record. Only exact network error classes, bounded integer statuses,
Phoenix lifecycle event/status/reason enums, and fixed DOM booleans/enums/counts
are retained. Malformed/oversized input fails closed. Socket creation is
explicitly **not** a successful-handshake claim: the installed Playwright1.64.1
source emits it at handshake request; sent/received Phoenix envelopes supply
usable-transport evidence. Normal Playwright has no handshake status event here.

## Actual ECC RED/GREEN and verification

Used `ecc:tdd-workflow` instead of delegated Matt TDD, plus ECC debugging,
security review and proportionate verification guidance. No optional checkpoint
series, new dependencies/frameworks, broad backend/operator rerun or image build.
Actual runner: Node`v24.16.0`, repository locked Playwright`1.64.1`; reused the
existing root `node_modules` through an untracked worktree link.

- Intended RED: `node --test test/benchmark/snake_attach.test.mjs` executed the
  newly added first-failure diagnostic lifecycle test: **2 PASS /1 FAIL**.
  Expected start/stage/freeze/write ordering was absent; actual was only write.
  This was missing behavior, not broken setup. The same target then passed3/3.
- Initial privacy/bounds run:18/19 passed; the new lifecycle assertion exposed a
  Phoenix envelope field overwriting the fixed diagnostic event label. Changed
  that enum field to `phoenix_event`; the same test passed. Added concurrent
  first-failure and unavailable-diagnostic coverage; no acceptance gate changed.
- Final scoped coverage command:

  ```sh
  node --test --experimental-test-coverage --test-coverage-include=deployment/acceptance/snake-attach-diagnostics.mjs --test-coverage-lines=80 --test-coverage-branches=80 --test-coverage-functions=80 test/benchmark/snake_attach_diagnostics.test.mjs test/benchmark/snake_attach.test.mjs test/benchmark/private_diagnostic.test.mjs
  ```

  **21/21 PASS**, exit0,2.48s. New helper coverage: **100% lines /99.24% branches
  /100% functions**. Branch coverage has a residual0.76% gap; direct tests
  include absent/malformed/oversized roster, invalid
  status/script, missing canvas and valid mount. No skipped tests.
- Existing affected helper/probe/privacy command:

  ```sh
  node --test test/benchmark/snake_attach_diagnostics.test.mjs test/benchmark/snake_attach.test.mjs test/benchmark/private_diagnostic.test.mjs test/benchmark/snake_capture.test.mjs test/benchmark/snake_target.test.mjs test/benchmark/snake_restart.test.mjs test/benchmark/snake_probe_plan.test.mjs test/benchmark/snake_observer.test.mjs test/benchmark/snake_protocol.test.mjs test/benchmark/snake_visible.test.mjs test/benchmark/snake_touch.test.mjs
  ```

  **43/43 PASS**, exit0,31.43s. Includes existing isolated local browser probe
  tests; no staging browser or target call was made. Node emitted only the
  existing experimental TS stripping/module-type warnings. A later test-only
  refactor replaced VM predicate execution with direct function execution; the
  scoped21/21 coverage target above passed after it.
- Concrete synthetic observer sample, under V8 coverage:10000 request events
  over two existing pages took278.75ms total (~27.9us/event); retained exactly128,
  dropped9872, all listeners then removed. This is a bounded observer sample,
  not a target latency benchmark. No per-frame observer remains after attach.
- `git diff --check` and `node --check` on the helper, workload and diagnostic
  tests passed. Scoped manual diff/security review found no raw-value diagnostic
  output or unrelated application/build changes. JavaScript helper changes have
  no separate project type/lint/build command; no application rebuild was needed.

Local diagnostic verification passed. Target acceptance remains pending the
coordinator's independently integrated helper and one fresh authorized liveN12;
this worker did not deploy, change target configuration, clean the cohort, update
GitHub or touch the canonical execution record.
