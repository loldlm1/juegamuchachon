# Stabilization final review and combined verification

Immutable baseline `fca48744c6aab723843178d94300b40856eb6285`; reviewed head
`ff2f1770b1b56b8c6559c2a233d14ac34be341a2`, same draft PR60. Both independent
axes inspected the full pinned diff and260-commit inventory without mutating
source or running jobs during the coordinator's exclusive backend run.
The approved [amendment](stabilization-amendment.md) remains the selected scope.

## Standards

No new documented-standard violations or actionable smell findings. Saved-rule
readers, platform financial authority, browser-local Práctica, independent game
settings, bounded diagnostics and exact forward admission are preserved.

One carried, already accepted P3 judgement: duplicate point-to-segment arithmetic
in `snake.ex` and `snake_comeback.ex`, retained from the earlier
[review](final-review.md). No arithmetic defect or newly required refactor was
identified. Counts: **0 new hard violations;1 carried nonblocking P3;0 new
findings**. Worst within this axis:P3. This does not establish target readiness.

## Spec

**One new P2:** live detailed trace windows cannot be enabled through the actual
deployment. `Journal.trace_window/3` calls the in-process GenServer; repository
callers are tests. Existing operators use separate release eval VMs, while
`RELEASE_DISTRIBUTION=none` is enforced. The staging README's claim of an already
available private RPC is unsupported. The amendment requires bounded diagnostic
windows and private operator access. Add a bounded private trigger consumed by
the running Journal, keep distribution/public debugging disabled and verify the
actual no-start/operator configuration. No other new source/spec finding.
Counts: **1 new P2**, worst within this axis:P2.

The coordinator selected a narrow typed one-slot private tmpfs control request,
consumed by the existing Journal. C's ECC primary owns RED/GREEN and failure,
privacy, expiry, replay and rate checks; a fresh independent closure follows.
This completes already approved diagnostics, without new product scope/tickets.
The P2 was locally resolved at28a2ad0 after independent integration and the focused closure below. Actual release-image proof remains required.

## Integrated correction and focused review closure

Primary `ef95307` was independently merged and accepted at
`28a2ad01d0b8a1de874bc811011447a68ac06c9d`:
[security/verification evidence](merge-stabilization-trace-control.md).
The existing Journal consumes fixed one-slot private tmpfs requests from
`Control.request_trace/3`; `status/0` distinguishes queued from matching applied
requests. No distribution, public route, dependency, app/Repo startup or second
writer was added. Source/private-path/rate/nonce/sequence/TTL/trace limits passed
independent inspection and50 focused tests, including a real second OS process.
Seven extra concurrent-publication/unsafe-file probes passed. Control90%,
Journal92.93% and Channel84.09% executable-line coverage were independently measured.
All five existing raw-reconnect full-state equality tests remain unchanged and
pass; transient reply metadata is returned only for a valid explicit diagnostic
request. The queue fixture waits for bounded asynchronous drain, keeping exact256
capacity/liveness assertions and the production five-second export API.
The original masked export exit remains unproven, not relabelled as a crash or
established timeout.

Focused Spec review at28a2ad0: **P2 locally resolved;0 open source findings**.
Focused Standards review at the same head: **0 new hard violations;0 new smell
findings**. The previously accepted geometry P3 remains unchanged. Neither review
ran tests or target operations. Actual release UID10002/no-start/distribution-none
and live runtime-trace proof stays a separate D2 requirement.

The small direction-helper correction is independently integrated at31382c8:
ordinary menu/button clicks support current and earlier layouts without changing
sequence1 or acceptance gates;11 fresh browser/native checks passed. D2's actual
trace-proof hook is being prepared separately and has no executed artifact proof.

The first post-correction whole run on28a2ad0 actually exited2 at **789/790
passed**,465.235s command/441.9s tests, with one remaining fixture failure:
the separate250-record suspended-writer case also exported before asynchronous
drain completed. The earlier256-record case and both raw reconnect regressions
passed. Unchanged unchunkedN12 catch-up passed at3.670570s under the five-second
caller. Forced compile/assets passed again; no passing coverage is inferred.

Primary60c4f8c adds exactly the same two completion/liveness assertions to that
250-record case, preserving all250 admitted/exported, mailbox<=256, post-stop
drop and the five-second production API. A full suspension/bulk audit found no
other diagnostic bulk fixture with that gap. Journal9/9 passed,2.3s; independent
proportional acceptance at24f9ad5 confirmed the two assertions and unchanged
runtime/client/configuration/build inputs without claiming another test run.
[Fixture acceptance](merge-stabilization-trace-control.md).

The coordinator's third whole run is active on60c4f8c, retaining seed529211,
four schedulers, max_cases8 and the same owned PostgreSQL partition. Application
and build inputs are byte-identical to28a2ad0, so passing compile/assets are
reused. Both failed exports were preserved privately and removed from this
owned run's coverage inputs; only its new export will be measured with
`mix test.coverage`. The completed result follows.

## Combined verification before the control correction

Measured application source `f53015ce69295a80804c785f68070a1f4efaf212` has identical
application/build inputs to reviewed headff2f177; later differences are documents
and review evidence only. Matching Ecto3.14.3 private dependencies, real local
PostgreSQL, owned partition `_stab_combined`, `ERL_FLAGS='+S 4:4'`, seed529211.

- Forced warnings-as-errors compilation:exit0,22.336s.
- Application assets and private worker build:exit0,5.953s.
- Hex audit:no retired/security-advisory packages; npm audit:0 vulnerabilities;
  formatting and whitespace checks:exit0.
- Whole backend `bin/mix-local test --cover --export-coverage stabilization
  --seed 529211`: **exit2;779/782 passed,3 failed**,437.609s command/413.1s tests.
  Two reconnect equality assertions include newly varying transient diagnostic
  correlation metadata; all authoritative-state equality must remain exact.
  The suspended256-record journal test received `:unavailable` from live export;
  its cause must be established rather than increasing a timeout blindly.
  This run is RED, not a passing coverage or readiness claim. The remaining
  tests, including the unchanged unchunked runtime caller, did not fail.

C's correction must close those regressions and the trace-control P2, then the
coordinator repeats the failed combined suite and measures exported coverage
with the actual Mix1.20 runner. Private logs/execution receipts remain outside
Git; no raw report, credential or synthetic login ownership payload is published.

## Completed combined verification and source freeze

The third run at `60c4f8c0be48d40e7088af6ea908938b2f23f77c` actually exited0:
**790 passed**,492.384s command/470.3s tests. Same seed529211, four schedulers,
max_cases8 and real PostgreSQL partition `_stab_combined`; no timeout, resource,
financial assertion or acceptance gate was relaxed. Both bulk fixtures now wait
for their own asynchronous completion; original exact reconnect assertions pass.
Unchanged public catch-up measurements: N2=0.419730s, N3=0.673495s,
**N12=3.698944s**, below the original five-second caller.

The separate actual `bin/mix-local test.coverage` command exited0 after30.209s:
**90.75% whole-backend source-line coverage**, above80%. Only this run's export
was imported. Steering/SteeringProfile100%, Control90%, Journal92.93%, Store93.04%,
Envelope98.33%, Diagnostics88.24%. Existing Release34.92% and Operator58.56%
remain measured module gaps; actual separate-process release/D2 journeys are
required and will not be misrepresented as merged line coverage.

Current application/build inputs equal measured60c4f8c (and compile/assets input
28a2ad0). Matching locked Ecto3.14.3, forced warnings-as-errors compilation,
application/private-worker assets, formatting/whitespace and dependency audits
passed as recorded above. No separate semantic TypeScript checker/JS linter is
configured; actual116 client tests, scoped95.37% lines/82.24% branches/88%functions
and source-attributed desktop/touch/browser checks cover the existing seams.
Helper policy/native coverage and independent acceptance retain their own exact
sources. Both earlier whole-run failures remain failed evidence.

Local implementation/review/checks now permit freezing and building the new
immutable29 staging artifact. This is not target acceptance or PR readiness.

## Remaining operational gate

The existing P1 stays open: a new immutable29 artifact, actual current7a→29
preservation and deployment persistence, diagnosed staging attachment cause and
matching correction, and unchanged real N12/300s/360s desktop/touch response,
financial/UI/ranking/replay readbacks and scoped cleanup. Historical990/f9/7a
receipts keep their identities. Actual staging remains7a/c954/schema28,
`awaiting_verification`/`known_good:false`; no new target selection is claimed.
Final main merge, production/cash and SMTP remain unauthorized.
