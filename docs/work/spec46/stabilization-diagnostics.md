# Stabilization C — bounded game incidents

Approved scope: [stabilization amendment](stabilization-amendment.md),
[ADR0013](../../adr/0013-bounded-game-incidents-independent-of-gameplay.md).
Worker `worker/spec46-stabilization-diagnostics`; immutable overall review base
`fca48744c6aab723843178d94300b40856eb6285`, accepted mechanics `248965e`, accepted
viewport/HUD `9612c7a`, coordinator record `885727f`, accepted D1 `c8e77d8` (merged before handoff). The coordinator owns
PR60, GitHub, target operations and the canonical `docs/work/spec-46.md`.
This worker used ECC TDD as the sole implementation cycle, plus search-first,
security review, verification-loop and E2E guidance. Routine task commit/push is
authorized; no target/credential/SSH, production, cash, SMTP or main merge work.

## Implementation and boundaries

- A single `game-incident-v1` envelope admits fixed phases/reasons, bounded numeric
  timing/counts and opaque diagnostic IDs. Environment comes from actual runtime
  `:environment`, deployment revision from runtime configuration, and match/game
  conditions from saved server contracts. No user/session IDs, names, emails,
  credentials, CSRF/context/session tokens, URLs, raw objects/game traffic, DOM,
  exception text or stacks enter reports. Context capabilities use the separate
  `game-diagnostic-v1` signing purpose, owner/match/run binding and one-hour age;
  the capability is never journaled. Browser fields remain client observations,
  never game outcomes or verified causes.
- Server stages cover auth start/success/rejection, authorization start/authorized/
  rejected, subscription start/reply, reply **queued**, runtime lifecycle/failure/
  slow work and bounded opt-in snapshot traces. The coordinator's early missing
  denied-authorization finding is resolved. Channel return/push does not prove
  browser arrival. Browser stages cover mount/missing children, actual join reply
  receipt, valid/invalid state, first completed drawing, worker/render failure,
  timeout and disconnect/recovery. No default per-frame event logging.
- Browser `observed_at_ms` is server ingestion time, explicitly labeled
  `time_basis=server_ingest_with_client_elapsed`; its `duration_ms` is browser
  elapsed time within the diagnostic connection/run. Server observations label
  their own wall observation time. These values do not establish one-way latency.
  Local Práctica uses its signed page context plus a fresh opaque diagnostic
  connection ID per worker lifetime; it creates no competitive or financial data.
- Reporting POSTs use the normal browser session/CSRF pipeline, exact allowed
  origin, owner-authorized saved match or currently eligible Práctica context,
  fixed schema and a pre-parser 4,096-byte/read bound. GameSocket's original
  strict origin/CSRF/auth/unknown-param and assembled 4KB-frame guards remain.
  Optional malformed join metadata cannot block an otherwise valid game join.
- Producers perform no filesystem calls or synchronous journal calls. A small
  public ETS admission table bounds pending messages to256 and journal events to
  **250/second**, sufficient for the normal twelve-player initial milestone burst.
  HTTP is100/second globally and30/minute per account; browser reporting has one
  request in flight, queue16, 2-second deadline and20/minute/60 total events.
  Reporting failures never recursively report themselves; a real reconnect/local
  run/recovery can resume observation within the same remaining budgets.
- The isolated writer stores private0600 JSONL segments in an owned0700 directory,
  rejects symlink path components/hardlinks/foreign permissions, caps aggregate
  report bytes at50,000,000 and segments at512, deletes oldest first, and prunes
  seven-day retention every10 seconds and on writes/exports. Corrupt/oversized/
  partial records are skipped on bounded export. File/storage failures disable
  recording safely without propagating to auth/game/settlement or supervisors.
  Retention deletion is best-effort when the filesystem itself is unavailable;
  exports always exclude expired events. One writer owns a directory.

Search-first inspected existing Logger/Jason/Telemetry/Phoenix and OTP
[`logger_disk_log_h`](https://www.erlang.org/doc/apps/kernel/logger_disk_log_h.html)/
[`disk_log`](https://www.erlang.org/doc/apps/kernel/disk_log.html). OTP wrap storage
supplies size rotation/asynchronous writes, but still needs ownership, safe
schema, per-record age/export and admission wrappers. The small dedicated journal
keeps those concrete requirements together without changing ordinary Logger or
adding packages, Sentry, replay, dashboards or a plugin framework. Envelope/export
are the clean future delivery seam; no external delivery is configured.

## Persistence and private retrieval

`GAME_INCIDENT_DIR` defaults to `/var/lib/juegamuchachon/incidents` for staging and
production. Compose binds `${STAGING_DATA_DIR}/incidents` there; host provision
adds only that leaf as10002:10002/0700. App read-only root, caps, networks,
database/signing/MFA/mail settings stay unchanged. Existing staging hosts need the
same narrowly scoped leaf provisioned before selecting this new Compose release.
No migration was added or changed: existing schema29 policy remains the mechanics
slice. The separate D release worker owns actual-image forward/persistence proof.
This C evidence proves process replacement locally, not target deployment.

Inside the selected release/container as its ordinary UID10002, existing private
operator **eval** can print safe JSON without starting an app:

```elixir
{:ok, events} = Juegamuchachon.Diagnostics.Journal.read(
  match_id: "<saved-match-uuid>", limit: 200, max_bytes: 65_536)
IO.puts(Jason.encode!(events))
```

`run_id:` is the alternative opaque diagnostic filter. Defaults200/65,536 bytes;
maxima1,000/1,000,000 bytes. Read-only inspection opens no writer, prunes/deletes
nothing and decodes no more than50 MB of inspected segment bytes. Missing/unsafe
storage returns `{:error,:storage_unavailable}`. The local equivalent is
`bin/mix-local run --no-start`; do not use `bin/e2e-mix run`, which starts an app.
`Journal.export/1` flushes admitted writes only when invoked in the existing VM;
`trace_window(run_id, <=30000ms, <=120events)` permits at most64 simultaneous
windows with shared10-events/second trace admission. No distribution/public RPC
was enabled. Socket auth precedes match selection; use linked opaque socket IDs
to retrieve the auth run. Neither diagnostic nor socket IDs are auth tokens or
benchmark run IDs.

## RED, GREEN and actual checks

- Journal/privacy/retention/failure cycle: initial executable ExUnit reproducer
  **0/7 RED**, missing diagnostic API; same seven tests **7/7 GREEN** after the
  minimal journal. Integration expanded to27/27, then41/41 and44/44 as boundary
  cases were added. Reporter module RED was missing implementation; transport
  RED was missing receipt/invalid-state events; incomplete Práctica mount RED
  raised on a missing settings element. Corresponding focused Node targets
  passed after implementation.
- Denied authorization: actual foreign-roster channel target
  `game_diagnostics_test.exs` **0/1 RED** without its fixed observation (normal
  unauthorized return preserved), then **1/1 GREEN** with it. Journal rate target
  **0/1 RED**,100 admitted versus the selected250, then GREEN in final suite.
  A deterministic monotonic admission clock removes the former test's accidental
  cross-window race; the three-window suspended-writer case still admits at most
  exactly256 queued messages. Recovery reporter target **0/1 RED** after a failed
  report hid the later real recovery, then **1/1 GREEN** without recursive retry.
- Final focused PostgreSQL/coverage command uses `ERL_FLAGS='+S 2:2'`,
  `MIX_ENV=test MIX_TEST_PARTITION=_stab_diagnostics
  MIX_BUILD_PATH=_build_stab_diagnostics bin/mix-local test --cover
  --export-coverage diagnostics test/juegamuchachon/diagnostics
  test/juegamuchachon_web/game_diagnostics_test.exs
  test/juegamuchachon_web/game_transport_test.exs
  test/juegamuchachon_web/snake_practice_journey_test.exs
  test/juegamuchachon_web/snake_viewport_rendering_test.exs`.
  **44 passed**, zero failures/skips; exported scoped backend coverage is
  **312/339 executable lines,92.04%** across the six new backend modules
  (Diagnostics88.24%, Envelope98.33%, Journal86.75%, Store93.04%, body
  limiter100%, controller92.50%). Counts use Mix's line-coverage method: deduplicate
  executable source lines and exclude generated line0. Raw OTP module counters
  include generated clauses and are not the project's source-line percentage.
  Defensive exception/catch paths, a few store failure cases and optional trace
  paths remain uncovered; no full-backend coverage claim is made.
  After merging accepted D1c8e77d8, the affected journal/ingestion/transport
  repeat passed**37/37**, exit0 (15.5s); no duplicate full-suite claim.
- Final Node command: `node --test --experimental-test-coverage
  --test-coverage-include='assets/js/{game_diagnostics,snake/transport,snake/index,snake/practice}.ts'
  assets/js/*.test.ts assets/js/snake/*.test.ts`: **116 passed**, zero failures/
  skips, scoped lines**95.37%**, branches**82.24%**, functions**88.00%**.
  Reporter and transport have100% lines. Existing Práctica animation lines remain
  outside Node execution; the real browser journey covers successful drawing.
- Actual local Chromium command: `ERL_FLAGS='+S 2:2' E2E_SNAKE_PREVIEW=1
  E2E_DATABASE=juegamuchachon_e2e_stab_diagnostics E2E_PORT=4025
  MIX_BUILD_PATH=_build_stab_diagnostics_dev GAME_INCIDENT_DIR=<owned-dir>
  npm run test:e2e -- test/e2e/game_diagnostics.spec.ts`.
  Owned directory:
  `/home/loldlm/elixir_projects/juegamuchachon/tmp/agent-worktrees/spec46-stabilization-diagnostics/tmp/diagnostic-e2e-incidents`.
  First browser attempt was setup-only120-second private dependency compile
  timeout, not gameplay RED; warm compile used actual locked3.14.3 dependencies
  copied privately from the prior approved patch checkout. Then **1/1 passed**,
  54.0-second journey/1.8-minute total. The final repeat also **passed1/1**,49.5-second journey/2.1-minute total,
  exit0, after the final250-event budget/recovery changes.
  The scenario checks real Práctica+competitive reporting,202 responses, normal
  browser CSRF/origin, reply/validation/first draw and no-start private export of
  server stages. Synthetic accounts/room are scoped-cleaned after the journey.
- `test_public_staging.py`: **4 passed**; `test_staging_release.py`: **38 passed**;
  Compose `config --no-interpolate --no-env-resolution --quiet`, provision script
  `bash -n`, scoped source syntax, formatting, warnings-as-errors compile and
  `git diff --check`: **PASS (exit0)**. No semantic TypeScript checker or
  separate JS linter is configured; runtime TS tests and actual asset builds ran.
  Local journal readback is current operator1000:1000/0700, segments1000:1000/0600;
  production image/provision UID remains10002, to be checked by D's image proof.

## Handoff

All worker-owned test/browser/build commands completed; port4025 has no listener.
Local synthetic browser actors/room were cleaned by the test. Build products,
coverage and journal files are private/ignored; no raw reports or credentials
are staged. The safe owned local journal remains available at the path above
for coordinator inspection. Source task commit/push follows these checks.
No credentials/target access, broad full-backend pass, target N12/300-second game/
360-second capture, bandwidth diagnosis, actual-image acceptance, release
confirmation or deployment is claimed. The original failure's cause remains
unverified until correlated target evidence. Coordinator combines C with the
accepted A/B and D release work, performs fresh independent security/verification
review and required whole-project checks before any target step.
