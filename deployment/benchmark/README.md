# Private staging workload

The original `driver.mjs` documented below measures the platform with a finite internal fixture; the assembled Serpientes profile is documented at the end of this file. It does not establish real-game FPS, 50-active-player capacity, an SLA or permission to increase room capacity. Rerun representative acceptance when the real game exists. The generator runs off the VPS, using pinned Node 24.16.0 and the existing Playwright package/Chromium; it adds no dependency.

## Execution boundary

Source checks and the reduced loopback smoke are separate from staging acceptance. Complete T10/T15 integration and T17 compatible A/B build, drain and rollback checks before staging load. Identify the final source, **loaded image ID**, distinct **OCI config digest**, archive hash and intended app/database/gateway caps from that handoff. A config digest is not a registry RepoDigest.

Keep `RELEASE_DISTRIBUTION=none`. `operator.sh` uses a private release `eval` process with Repo, PubSub, RateLimit and dependency applications only. It never starts the application, Endpoint, boot recovery, game/room managers or financial workers. The live VM continues to own all runtime/recovery decisions. There is no public debug, fixture-administration, winner or metrics route. Production refuses both benchmark gates even if flags are copied.

The staging window uses exactly two rooms with twelve seats, entry 1000 minor units, 1500 basis points, `fixture-fee-v1`, `fixture-rules-v1`, and derived `fixture-highest-score-v1`. Set this ordinary policy through the existing owner + MFA HTTP flow before the window. Preparation verifies it and refuses a mismatch; it never changes staging capacity or policy. The local-only smoke uses two rooms of two seats and the versioned ten-second rule under the test environment.

## Flags and private inputs

Before overriding the run flags, record the exact prior values and whether each was present for `BENCHMARK_ENABLED`, `BENCHMARK_FIXTURES_ENABLED` and `BENCHMARK_RUN_ID`, with collection off. After T17 fixtures are terminal and cleaned, start a **fresh app VM** with a fresh UUID and these extra staging environment values on the same tested image:

```
BENCHMARK_ENABLED=true
BENCHMARK_FIXTURES_ENABLED=true
BENCHMARK_RUN_ID=<fresh UUID>
ROOMS_FIXTURE_ENABLED=true
GAME_RUNTIME_ENABLED=true
```

Keep the normal room, payment, settlement and recovery workers enabled in the live VM. Keep all resource caps unchanged: app 512 MiB / 1 CPU, PostgreSQL 384 MiB / 0.5 CPU, gateway 96 MiB / 0.25 CPU. Retain the exact trusted gateway address, private app/DB ports, HTTPS, public staging access, separate staging credentials and dormant production. The collector has a 600-second window from fresh VM startup and two match slots; the driver refuses an inactive/wrong run or previously used cohort. The separate 900-second off-host driver watchdog does not extend this window or the host reader's finite360-second maximum capture (the fixture example below selects300s). After terminal cleanup, restore the recorded three-flag state through the normal drain/restart procedure, with collection off. Retain the private fixture gate only for a subsequent authorized T20 journey; that handoff can require its prior value to remain true.

The fixed numeric snapshot is `/tmp/jm-benchmark-metrics.json` (mode 600, at most 64 KiB, atomic replacement, no history). It lives on the app's existing private tmpfs. It has no credentials, query text, parameters or player financial rows. Normal application logging remains bounded by the existing deployment.

Prepare actors from the off-host checkout:

```sh
umask 077
export BENCHMARK_MODE=staging
export BENCHMARK_RUN_ID=<same UUID>
deployment/benchmark/operator.sh prepare "$BENCHMARK_RUN_ID"
```

The operator prints only a count/path. Its private `/tmp/jm-benchmark-<UUID>.json` contains fifty scoped `example.test` players with consent, normal password registration and authentication with dedicated isolated verification and simulated funding. No owner is promoted and no external mail is sent. Copy that exact file off-host with `docker exec ... cat ...` through strict-host SSH, redirecting directly to a mode-600 file under a mode-700 directory. Never print it, place it in argv, commit it or enable traces/screenshots. Use the existing private staging `access.json` with the exact staging `url`. Retired `username`/`password` fields are ignored; browser and game socket traffic sends no Basic credentials. Do not disable TLS verification, invent proxy headers or raise account/IP quotas.

```sh
export BENCHMARK_ORIGIN=https://juegamuchachon-staging.duckdns.org
export BENCHMARK_MANIFEST=/private/path/actors.json
export BENCHMARK_ACCESS=/private/path/access.json
export BENCHMARK_REPORT=/private/path/driver-result.json
timeout --kill-after=30s 900s node deployment/benchmark/driver.mjs
```

Allow for WAN setup: fifty serial normal logins and twenty-six genuine lobby connections can take roughly 300 seconds before gameplay. An optional separate 300-second setup capture may start alongside the driver, but it cannot serve as the sole measurement capture. In a second terminal, export the same `BENCHMARK_RUN_ID` and start a fresh measurement reader no later than the driver's `setup_progress` marker for 40 completed `account_logins`:

```sh
# Use the same run UUID and a new private output path for every capture.
python3 deployment/benchmark/sampler.py --run-id "$BENCHMARK_RUN_ID" \
  --seconds 300 --output /private/path/measurement-host-samples.jsonl
```

Before games start, validate the flushed header's schema/run UUID, loaded image identities and fixed service caps, then the first numeric sample's timestamp and matching runtime run UUID. A running sampler process alone is insufficient. Leave enough reader time to cover the complete measured interval plus the recorded clock-alignment uncertainty on both ends. If setup consumes that budget, renew the reader with a fresh output before gameplay; a capture started after measurement begins cannot repair missing coverage. If the collector's 600-second window cannot cover gameplay and terminal readback, finish/clean any finite games, drain normally, then restart a fresh app VM/run UUID and repeat. Do not reset a live collector or accept a partial window. The watchdog bounds the off-host process only; expiration never authorizes a forced game outcome or skipped terminal cleanup.

These are operator instructions, not evidence that staging execution has occurred. The sampler records Docker container `.Image` as `loaded_image_id` (the OCI manifest image ID on the pinned Docker29 target); the distinct OCI config digest remains in the immutable artifact manifest. The sampler is a strict-host, read-only SSH process on the generator; its remote reader samples host counters and only containers labeled for the staging app/database/gateway. It refuses changed resource caps. It does not inspect container environment variables, query text, production databases, backups, other services or enable PostgreSQL extensions/I/O timing.

## Workload and interpretation

Logins use normal HTTP password sessions, paced at 1.1 seconds/account under the unchanged 100/minute IP quota. Setup is outside the measured interval. Twenty-six isolated browser pages connect to `/salas`; each must receive a real room update. Two real room connections per staging room plus accepted, unexpired HTTP admissions fill each twelve-seat roster. Final admissions are released together, but actual start/outcome skew is recorded. After twenty-four authenticated native game channels join, the four bootstrap room views close. The measured population is 24 game channels + 26 genuine lobby LiveViews, with observed fresh-snapshot/connected counts sampled every two seconds. Churn intentionally changes those counts temporarily; no uninterrupted fifty-connection claim is inferred from sampled observations.

Both setup and measured `APIRequestContext` GET/POST calls use pinned Playwright 1.64.1's `maxRetries: 1`. The SDK retries only `ECONNRESET`, reusing the serialized form and original operation identity. HTTP statuses, timeouts, browser navigation and game-protocol failures remain failures. A reset after a login or operation committed can leave an unknown response; a subsequent CSRF/status rejection still fails the run. Reports disclose this policy and leave observed retry counts null because the public SDK exposes no count, including on success. Request failures retain only a fixed substep, method, status, failure class and best-effort allowlisted network code; unavailable codes stay explicit. Raw SDK errors, URLs, bodies and credentials are excluded.

The fixture is finite at 90 seconds, authoritative tick 100 ms, snapshot 200 ms, inactivity 5 seconds. The measured overlap is shorter than fixture duration because bootstrap takes time. Fixed seed 19770311 offers five actions/second/client below normal input guards. One input is in flight per client; one latest action may queue. Reports separate attempted offers, active offers, sends, ACKs, interrupted requests, rejected RPCs, timeouts and coalesced offers (offers made while another input is pending; the latest can still be sent). Heartbeats use normal Phoenix messages. Native socket buffers, pending refs, receive sizes, samples and histograms are bounded. Reconnect reuses the same authenticated roster/sequence and never admits or charges a replacement.

The driver churns two game channels and two lobby pages, tests a funded extra player's rejected admission, and runs ordinary pending recharge/withdrawal HTTP work while playing. Private mock receipt completion is backend-only; normal workers reconcile it. Original accepted room/payment identities are retried. Owned result and Wallet HTML plus scoped DB invariants require one commit/settlement per competitor, exact prize/net, two frozen rosters, no held balances/capacity, balanced operations, zero pots and conservation including the house fee and late credit. For each full twelve-seat room: gross 12000, fee 1800, prize pool 10200. Highest scores share that pool under the saved payout contract; other players receive zero. The private reader independently derives exact awards from saved scores and verifies each owner’s HTTP result and wallet amounts. Older equal-prize contracts retain their original interpretation. See [payout contracts](../../docs/payout-contracts.md) for residual-hundredth allocation and receipt/ledger meaning.

Collector duration fields ending `_us` use microseconds; `_bytes` use bytes and queue fields are counts. Histogram percentiles are **bucket upper bounds**, with exact maxima and means also reported. Full update time includes step, broadcast, JSON encoding, sends and rescheduling, excluding its final telemetry callback; running and terminal persistence updates are separate. Scheduling lateness measures actual start minus scheduled due; intervals expose the existing processing-plus-delay cadence. Overruns compare full work to the quoted tick interval. No cadence change is made by instrumentation. Channel delivery measures enqueue-to-handler delay and handler work, not network latency or render time. Snapshot recipient/sent/skipped counts distinguish queue backpressure; JSON bytes are not wire traffic.

Driver input RTT uses one clock from send to matching ACK. Snapshot arrival gaps are not one-way delay or FPS. The report also records Node CPU, event-loop delay, RSS and browser process-tree cumulative CPU/RSS (RSS sums include shared pages), so generator saturation is visible. Host CPU separates steal/iowait and excludes double-counted guest ticks. Container cgroup counters expose CPU usage/throttling, memory current/peak/events and interface bytes; they include sampler overhead. Interface bytes include protocol/TLS/proxy overhead at that layer and must not be added across interfaces as unique application traffic. Ecto retains numeric total/query/decode/queue timings and an error counter, without SQL or parameters; optional numeric PG activity includes the sampler query itself. PostgreSQL I/O timing remains explicitly unavailable unless already enabled independently.

The driver closes its sockets/pages and deletes only exact owned terminal fixture rows/private actor input. Cleanup refuses running/pending matches rather than forcing an outcome. On an early failure let normal finite games finish, inspect the private report, then invoke `operator.sh cleanup <UUID>`. Preserve numeric evidence, delete the off-host actor copy, and restore the exact recorded values/presence of the three benchmark flags through the normal staging drain procedure, with collection off. Keep the private fixture gate only for a subsequent authorized T20 journey. Normally leave both modes closed, app/database stopped and gateway healthy when unused. Never prune unrelated volumes/images or data.

## Local checks

```sh
MIX_ENV=test MIX_TEST_PARTITION=t19 bin/mix-local test test/juegamuchachon/benchmarks
node --test test/benchmark/protocol.test.mjs
python3 -m unittest discover -s test/benchmark -p '*_test.py'
```

For the reduced smoke, use a new `juegamuchachon_e2e*` database and fresh run UUID, create/migrate/seed through Repo-only helpers, build local assets, then start `deployment/benchmark/local-server.sh` on loopback 4012 with that UUID. Run `operator.sh prepare <UUID>` in local mode, set `BENCHMARK_ORIGIN=http://127.0.0.1:4012` and the private manifest path, and execute the same driver. The wrapper forces the short profile/test gate and never changes release production behavior. Dev/test build directories remain separate. This local 4-game + 2-lobby smoke is not the target 24 + 26 capacity measurement.

## Reproduce numeric receipt analysis

After the driver and host reader finish, analyze their private numeric receipts off-host:

```sh
python3 deployment/benchmark/analyze.py /private/path/driver-result.json \
  /private/path/measurement-host-samples.jsonl /private/path/new-analysis.json
```

The output path must be new; the analyzer writes it mode600. It makes no network, SSH or Docker calls. Failed/wrong runs, missing outer capture coverage, unavailable clock alignment, inconsistent histogram counts/sums and reset counters fail closed. Host capture must begin before the earliest possible measured start and end after the latest possible measured end under the recorded clock uncertainty; beginning capture only after `measurement_started` is too late. The strict inner interval uses server sample/export timestamps after excluding that uncertainty.

Interval histogram counts/bins are differences. Percentiles remain bucket upper bounds; means reconstruct cumulative exported means with floating-point rounding uncertainty. A cumulative maximum cannot be subtracted to obtain an interval maximum. The legacy `whole_capture_histograms` field is explicitly the collector's cumulative window through financial readback and may include setup before host sampling began. Sampled interval memory maxima and cgroup lifetime peaks are separate; unavailable lifetime peak files remain null. CPU/traffic counter differences and host steal are observations over the reported subinterval, with reader overhead included.

Read the driver's setup counts, timestamped population observations and their observation durations, churn period, effective sends/ACKs/coalescing, Node/browser CPU and event-loop delay alongside the numeric analysis. A sampled24+26 overlap is not uninterrupted fifty-client availability, nominal5Hz offers are not guaranteed achieved input rate, and RTT/snapshot arrival gaps are not FPS or one-way latency. Actual T19 acceptance still requires the completed target receipt and review; source/fixture tests establish no measured capacity.

## Serpientes 0.1.0 assembled baseline (#59)

The original driver above remains the explicitly separate 24+26 fixture harness.
For the real game use [the owner packet](../../docs/work/spec46/issue-59-owner.md)
and `deployment/acceptance/snake-staging.mjs` only during a separately granted
window. The fixed profile is one room, twelve scoped dummy players, entry100
chapitas, fee15%, 300s and `snake-configured-contact-v1`. Two pages render the
actual Canvas and use ordinary desktop mouse/keyboard and emulated-phone native
touch controls; ten nonrendering browser pages use authenticated typed angle/boost
WebSockets. These clients are test generation, not platform bots.

The sampler now has a **360-second maximum** so it can bracket the whole300s
match plus admission/attachment and clock uncertainty. A flushed header and first
sample precede final admission; at least320s must remain. The analyzer still
rejects missing outer coverage. `--identity-file /private/key` selects an existing
private SSH identity without changing trust or agent configuration. The optional
`--local-task` reader accepts only explicitly labelled owned rehearsal containers
under `SPEC46_LOCAL_REHEARSAL=1`; it cannot select arbitrary service names.

The real-game incoming complete Phoenix frame is bounded at400KiB, including
#52/#53's conservative geometry and16KiB envelope/player allowance. The outbound
buffer remains64KiB, at most four pending inputs and one inflight input per native
client. The real browser parser validates exact roster, rule, duration, bodies,
food, sequences and terminal scores before activity observations are accepted.
The generator pursues observed food, spends earned mass for prepaid boost and
periodically approaches the real boundary; it does not set scores, mass, clocks,
winners or initial food.

Browser-clock histograms separately record actual game-Canvas clear-to-restore
CPU, completed-draw intervals, observed control-event→send, matching ACK RTT and
eligible configured-control event→next command/matching authoritative ACK, each
event used once. A separate bounded input→visible response probe follows an
ordinary boost-on control from prior accepted/drawn false through that socket's
exact topic/ref/sequence ACK, later own paid boost state and actual own halo draw.
At least three of sixteen sampled pixels must change to halo color on the visible,
unobscured canvas. Death/protection, release/new false intent, reconnect, hidden
output, no-ops, previous motion and unrelated players disqualify candidates. Both
renderers require a real sample for a successful baseline. Candidates expire
after5s;64 events,16 samples and256 readbacks are finite measurement bounds, not
a formal latency gate. Restore completion is stamped before readback; readback
sum/max is separate. Baseline readback and small Canvas wrappers can affect
instrumented input/draw timing. General accepted-state→draw attribution remains
unavailable; passive elapsed/ACK observations cannot establish it.
The additive `input_to_paid_visible_response` and
`control_event_to_paid_visible_response` histogram measure the first pixel-proved
authoritative paid Impulso response, including retained credit and food-offset
score. A pre-ACK pixel proof stays provisional until the exact acceptance reply;
rejection, cancellation, expiry and existing lifecycle/visibility/death/protection
guards invalidate it. The old endpoint, histogram, net-score-drop qualification
and cost counters remain available. Additional reads are separately bounded to256
and accounted on the new endpoint; baseline and eligible strict reads are reused.

Fresh native checks may explicitly select `paid-impulso-pixels-v1` with
`runSnakeBaseline({responseMetric: 'paid-impulso-pixels-v1', ...})` or, for the
current N12 local workload, `CULEBREO_RESPONSE_MEASUREMENT=paid-impulso-pixels-v1`.
The legacy `net-score-drop-v1` selection remains the default. The opt-in records
its scope and endpoint without falling back on missing evidence. The approved
884ms maximum,808.450ms mean and at least2qualified samples remain unchanged;
functional checks or selection alone do not pass these native quality gates or
reclassify historical results.

Until each renderer has a qualified sample, its ordinary control load pursues
food with boost released, then prepares a steady direction when earned mass>=3.
The bounded driver schedules at most16 one-second false preparations and8
four-second held boost attempts, with at least one-second release between tries.
It waits at most300ms for draw readiness per preparation step and sends desktop
boost before the next mouse move. Existing transport keeps sending ordinary
inputs; the5s activity/caller gates are unchanged. Probe counts and readiness
reasons are retained. These schedules change the disclosed dummy-player input
pattern, not game rules, clocks, scores or participant authority.
Geometry interpolates one snapshot behind. Draws are JavaScript observations,
not display presentation or photon latency.
The receipt discloses headless/emulation/visibility, viewport/DPR, renderer,
network, achieved inputs, first/last accepted sequence, attachment gap,
concurrent freshness, driver CPU/event loop and descendant RSS. No60-FPS gate or
capacity expansion is implied.

Scheduled update/step histograms retain their existing scope. Separate
`session_input_us`, `session_snapshot_us`, `session_subscribe_us` and
`session_advance_us` measure Session handler entry to reply construction, excluding
GenServer queue, Channel and network RTT. `input_step_us` and `advance_step_us`
measure the due simulation/save subset inside those handlers; do not add nested
measurements. Each step invocation can process zero or multiple due50ms simulation
ticks; invocation timings/counts are not individual physics-tick costs/cadence. Snapshot/subscribe do not advance simulation. Global cumulative
collector metrics may include disclosed setup/readback; interval analysis keeps
its strict inner window and reports whole-capture values separately.

The independent fixed-N12 reader derives occupied tie awards from actual saved
scores and ascending saved user IDs, then checks every positive prize/net,
owned HTTP result/wallet, twelve commits/settlements, stable original operation
IDs/replay, balanced ledger, zero pot/held balances and exact120000=102000+18000
minor-unit conservation. Cleanup refuses foreign participation, waiting players,
nonterminal receipts, pending payments or held balances. On failure retain the
private ownership record/evidence and allow normal finite recovery.
