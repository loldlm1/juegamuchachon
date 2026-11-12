# #107 short current-browser diagnostic

The [approved amendment](../../plans/fast-verification-discussion.md) selects short native browser checks for mounted controls/rendering boundaries. This verification-only case adds [snake_short_current.spec.ts](https://github.com/loldlm1/juegamuchachon/blob/b246b6033d2378686a5f9a677ab91f12b7bba7a0/test/e2e/snake_short_current.spec.ts), leaving the older `SnakeImpulsoProfile` case unchanged. It quotes `SnakeDisplayProfile` with three maximum players and 30 seconds, asserts mounted release 0.5.2, admits two ordinary registered/funded players and completes the real deadline. Source parent 3c9a2cd includes platform 0.2.0/game 0.5.2; original review baseline remains e3fbde0dcb579cf3cadfff2155c006240542526c, specification 97/PR110 retain all 12 tickets.

## Claims, clocks and environment

Server simulation uses the existing harness's `System.monotonic_time(:millisecond)` plus its file offset, observed 0 before/after the completed case and never written by this test. Browser rAF/performance and driver performance clocks are native; no browser/server clock advancement occurs. Default N2 initializer seed 49 provides 40 valid foods, including the reachable inward pellet. Pointer steering preserves initial inward headings until real earned mass is visible; keyboard turns must advance each mounted validated accepted sequence above its prior value 1. Canvas background is sampled with one 1×1 pixel read/client; its cost is included, without proving physical display latency.

One Chromium 156.0.8078.4 instance/two contexts/one Playwright worker ran locally against trusted `bin/e2e-server`/`bin/e2e-mix` and fresh guarded `juegamuchachon_e2e_spec97_i107_short30`, port 4109, existing PostgreSQL 127.0.0.1:55476. Locked dependencies/caches were reused, without dependency changes. Driver/backend/browser share this AMD A8-3850, 4 logical CPUs/affinity 0–3 host, kernel 7.2.15, kernel-visible RAM 7263068160 bytes; installed RAM unknown. Node 24.16.0, Elixir 1.20.5/OTP 28; BEAM `+S 4:4`. Separate live backend/seven browser-process cgroup observations found no readable finite CPU/memory constraint, with incomplete ancestors explicitly unknown. Existing database container declares 1 CPU/512 MiB memory/1 GiB memory-plus-swap. One live host load sample was 3.193/3.102/3.278; competing load is not isolated. Actual same-browser CDP renderer: ANGLE/Vulkan SwiftShader, `gpu_compositing=disabled_software`; this does not identify each Canvas operation's execution path.

## All attempts and time

1. Cold setup: **FAIL**, 121.50s shell wall; existing 120s webServer readiness limit expired during dependency compilation/migration. No browser test body ran; no product RED.
2. Warm setup: **FAIL**, 61.93s shell/31.8s Playwright case; registration/admission 18.250s, test before cleanup 24.963s. Both 0.5.2 clients mounted and observed about 5.650s; the fixture incorrectly required more than one unchanged pointer command, although transport legitimately suppresses acknowledged duplicates. No product RED. Bounded rule switched acceptance to the existing mounted sequence seam, with no new ACK harness.
3. Final native attempt: **FAIL**, 82.19s shell/58.0s Playwright case; registration/admission 15.641s, ready-to-terminal 30.764s, test before cleanup 53.046s. Both ordinary turns were accepted, both terminal messages arrived, both result/reload/wallet journeys passed. Final numeric comparison failed solely because Ecto `SUM(integer)` encoded zero pot as string `"0"`, expected number `0`. This is a diagnostic projection defect. The committed correction uses the existing `COALESCE(SUM(?),0)::bigint` pattern. **No corrected full-browser GREEN is claimed and no fourth native attempt ran.**

Measured work began 12:50:33 UTC; final command ended 13:00:13.918 UTC (580.918s). Initial inspection/authoring before attempt1 took about 197s. Commands total 265.62s; non-command intervals total 315.30s include that initial preparation and approximately 118.30s interleaved analysis/review/edits. Setup/runner/teardown overhead outside the reported browser cases is approximately 175.82s across commands; individual migration/build/runner contributions and overlapping analysis CPU time are unmeasured. Later source review, receipt writing and integration are additional handoff time. No speedup comparison follows.

Exact final runner (private directory already current-user 0700; shell `umask 077`):

```sh
ERL_FLAGS='+S 4:4' PGHOST=127.0.0.1 PGPORT=55476 E2E_DATABASE=juegamuchachon_e2e_spec97_i107_short30 E2E_PORT=4109 E2E_SNAKE_PREVIEW=1 E2E_SHORT30_ARTIFACT_DIR=/home/loldlm/.local/state/juegamuchachon/short-current-browser-20261107 E2E_SHORT30_ATTEMPT=3 node node_modules/@playwright/test/cli.js test test/e2e/snake_short_current.spec.ts --workers=1 --output=/home/loldlm/.local/state/juegamuchachon/short-current-browser-20261107/attempt-3-playwright-output
```

## Completed-case observations and limits

| Numeric observation | Client1 | Client2 |
| --- | ---: | ---: |
| Viewport/DPR |1280×720/1|1280×1000/1|
| Observed native window,ms |29565.4|29498.8|
| rAF intervals,count |1159|1125|
| rAF mean/max,ms |25.509/100.100|26.221/100.000|
| rAF intervals>50ms,count |18|24|
| Forward incorporated elapsed values |261|261|
| Post-incorporation observation age,count |1160|1126|
| Age mean/max,ms |51.784/136.700|50.745/169.800|
| Age observations>100ms,count |79|76|

Both pages stayed visible, with 0 hidden frames/visibility changes/elapsed regressions; page errors 0. Last incorporated elapsed 29926ms. Sent commands 253/251 and terminal messages 1/1. The MutationObserver timestamps strictly increasing mounted `data-elapsed`; rAF samples time since that observed incorporation. This is **post-incorporation observation age**, not wire arrival or snapshot age. Fixed histograms retain eleven numeric bins; page windows are separate rather than a proved shared measurement barrier.

Persisted outcome/contract both 30000ms; 2 finished participants/2 settlements. Prize 17000 minor, net −3000, available 37000; reserved/incoming/pot 0. Two repeat settlement calls preserved operation identities, wallets and receipt. The afterEach scoped cleanup completed without an additional error; all owned server/browser/test processes closed before heavy-window release 13:00:35 UTC. Private 0600/0700 artifacts retain every attempt; automatic failed-test context was also secured there. Saved-artifact assertions verify the observations and all financial fields while explicitly retaining string-zero/test FAIL. Post-correction discovery finds 1 test; diff check passes. A separate read-only actual-PostgreSQL check passed in 4.35s: `Repo.one(from e in Entry, where: false, select: fragment("COALESCE(SUM(?),0)::bigint", e.delta_minor))` returned an integer and `Jason.encode!` returned numeric `"0"`. This validates the projection correction without another browser/game or data mutation. Application coverage is unmeasured: no production behavior changed, no invented RED/GREEN or 80% claim.

These observations do not establish a historical cause, sustained capacity, quality-cap PASS, upper-body limits, or fresh matched Impulso 884/808.450ms acceptance. Next narrow hypothesis: determine whether callback gaps persist while mounted elapsed continues advancing; use an existing adequate seam before any further native diagnostic. The typed projection is verified separately; the corrected complete browser case remains unrerun until a later appropriately selected milestone.

Handoff source/receipt freeze: 13:04:38 UTC; total worker wall time 845.3s from the measured start. This includes the additional scalar check and source review/receipt/integration after the final browser command; finer analysis/review attribution is unmeasured. Integration 1abc871 was merged before handoff; application/configuration/dependency bytes match the executed 3c9a2cd parent. Only this receipt and the new test are task changes.
