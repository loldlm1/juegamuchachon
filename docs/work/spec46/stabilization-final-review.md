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
The P2 is open until its fix and evidence are independently integrated.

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

## Remaining operational gate

The existing P1 stays open: a new immutable29 artifact, actual current7a→29
preservation and deployment persistence, diagnosed staging attachment cause and
matching correction, and unchanged real N12/300s/360s desktop/touch response,
financial/UI/ranking/replay readbacks and scoped cleanup. Historical990/f9/7a
receipts keep their identities. Actual staging remains7a/c954/schema28,
`awaiting_verification`/`known_good:false`; no new target selection is claimed.
Final main merge, production/cash and SMTP remain unauthorized.
