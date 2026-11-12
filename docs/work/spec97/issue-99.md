# Ticket 99 — admitted waiting-room roster

Source: [published #99 contract](../../tickets/backend-alignment/published-bodies/02-named-waiting-roster.md), stories11–30 in [specification97](../../specs/backend-alignment-and-culebreo-tuning.md), and the [design room-family contract](../spec83/issue-87.md). Worker `worker/spec97-issue99` began at integration `f4e5ed3c3b1e89b6e126287e9ec908ec87e27f27`; immutable review baseline remains `e3fbde0dcb579cf3cadfff2155c006240542526c`. The coordinator owns the shared record, GitHub updates and combined review. No deployment, SMTP, credentials, physical acceptance or target merge is included.

Applied the repository [identity skill](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/.agents/skills/juegamuchachon-identity/SKILL.md), [integration index](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/INTEGRATION.md), guidelines/tokens and the #87 copy/state inventories, including the actual room model/markup. Minimal Spanish names/own marker/connection/Listo and last-confirmed semantics follow that family. Full application of approved artwork/design remains the later frontend integration; these native current-interface additions claim no new artwork approval.

## Frontend contract

`Rooms.snapshot(session_token, room_id, expected_participation_id \\ :any)` is an application service consumed by the existing `RoomsLive`; it is not a new JSON endpoint. The token and expected participation ID are server-private arguments. The returned wrapper retains existing room/wallet/participation structs for trusted application rendering: **serialize only its allowlisted `roster` projection**, never the wrapper. HTTP room responses use `private, no-store`.

An eligible current session can discover aggregate occupancy and saved terms before admission. Names require a current retained admission to the same room. Initial mount pins that exact admission; subsequent reads cannot inherit a later admission. A preview opened before its reservation POST stays outside the named scope and cannot acquire a lease through an update. New admission/rejoin uses a new legitimate mount and the existing commands. Revoked/expired sessions are denied after fresh database validation; a remembered room/row/revision key grants no permission.

| Field | Meaning / units |
| --- | --- |
| `version` | Projection schema1. Platform/game/design versions remain independent. |
| `scope` | Opaque room/admission identity; changes on a later admission. Not an authorization credential. |
| `revision` | Opaque content equality fingerprint of that scoped projection, excluding read times. It is not a monotonic counter or permission. |
| `phase`, `own_state` | Committed room/own participation states. Waiting Listo is separate from connection. Running/terminal membership uses the frozen saved match. |
| `rows` | Complete bounded population, at most the saved capacity (currently2–12). Each row has only `row_key`, public `name`, `is_self`, `connected`, `ready`. Opaque row keys remain stable for that admission; no account, connection, operation, token, email or private reconciliation signature is exposed. Names render as escaped text. |
| `ready` | Boolean while waiting; `null` after start because waiting readiness no longer applies. |
| `counts` | `occupied`, `connected`, `ready`, derived from the same rows. Connections count distinct participants, never tabs. Running readiness count is0. |
| `terms` | Exact saved `game_key`, `game_release`, `rules_version`, `fee_version`, `duration_seconds`, `min_players`, `max_players`, `entry_minor`, `fee_basis_points`, `start_after_seconds`. Money remains integer hundredths; fee remains basis points. Legacy nullable duration uses its saved versioned game contract/instructions; it never means zero or the latest configuration. |
| `deadline` | Nullable saved UTC start timestamp. Browser elapsed display never starts a match. |
| `connect_by` | Own UTC first-connection cutoff only while that admitted reservation has never connected. It is not a reconnection grace period. |
| `cutoff_at`, `read_at` | UTC server timestamps with second precision: lease-validity evaluation cutoff and successful read completion. Failed reads do not advance these fields. |
| `completeness` | `complete` only for the whole coherent bounded projection. An impossible over-capacity persisted population fails rather than being truncated and labeled complete. |

`roster` is `nil` for aggregate discovery, obsolete admission scope or an expired reservation. `roster_access` distinguishes `outside`, `obsolete`, `expired`, `admitted` for application presentation. Never infer current membership from retained last-confirmed data. A missing own wallet is the domain's zero/uninitialized wallet view; this reader does not insert it. The roster revision covers its public room projection, independently of owner-wallet activity/freshness in the existing private wrapper.

The read shares the existing settings correctness gate with other readers while excluding admission/start/release/policy/settlement/recovery transactions. It follows User-before-Token locking and rechecks the actual session before reading. Rows, own admission, counts, saved terms and deadline therefore share the committed lifecycle state. Waiting rows retain valid first-connection reservations, but last-connection loss/expired leases follow the existing release policy. A read hides expired authority without releasing money. `Rooms.connect`, heartbeat, Listo and the existing clock still perform locked reconciliation, exactly as before.

The narrowly guarded [example replay](roster-examples.exs) uses the existing test fixtures/service and the exact owned database `juegamuchachon_testspec97_i99`, checks test environment, then rolls all account/room/financial fixture writes back through the PostgreSQL sandbox. After the roster test command has created/migrated that database, replay with `MIX_ENV=test ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_i99 bin/mix-local run docs/work/spec97/roster-examples.exs`. Actual execution passed and produced the [3,788-byte public examples](evidence/99/roster-examples.json): Arepita/Guayoyo pending `(occupied2,connected0,ready0)`, waiting with own Listo `(2,1,1)`, and frozen running `(2,2,0)`. Export allowlist/own-marker/count checks passed. These are persisted PostgreSQL integration examples, not performance, ranking or physical-device evidence.

## Events and failure/recovery

Existing `:rooms_updated` messages are invalidations only; no row payload or stale asynchronous read result is accepted. Each LiveView serially reads its pinned scope. `ready` uses the existing session-owned connection and command. `refresh_roster` accepts only an empty request (including ordinary empty button metadata) and reads only, with a bounded per-account request budget. Opening/reopening a real mounted participation may connect and reconcile; updating its projection cannot. `Conectar mi participación` deliberately opens that legitimate mount after an initially unavailable read.

The ordinary Spanish interface supplies names/own marker/connection/Listo, saved conditions and deadline, a frozen started roster, initial unknown state, last-confirmed failed reads and recovered reads. Transient/incomplete reads retain only that mounted scope's last complete snapshot, label it old and disable waiting actions. Initial failure fabricates no names, zeros or release. A disconnected browser labels retained information last-confirmed until LiveView reconnects and rereads; another owned tab can retain its reservation during that journey. Reconnecting after start uses the existing match/Entrada without another reservation or commitment.

## TDD and validation evidence

ECC TDD replaces delegated Matt TDD; extra checkpoint commits were not opted in. Initial dependency preparation/interrupted compilers are setup, not RED.

| Behavior | Actual RED before production changes | GREEN / scope |
| --- | --- | --- |
| Private HTTP room read | `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_i99 bin/mix-local test test/juegamuchachon_web/rooms_roster_test.exs:64`:0/1 passed,8 excluded. Expected `private, no-store`, actual `max-age=0, private, must-revalidate`. | Included in32/32 affected PostgreSQL journeys,34.3s, exit0. |
| Ordinary admitted names | Same runner with target `rooms_roster_test.exs:78`:0/1 passed,8 excluded. Missing `#room-roster li` containing `Arepita · Tú`. | Included in the same32/32 run. |
| Preserved legacy discovery | Expanded roster target:10/13 passed, including intended legacy-account failure `{:error, :ineligible}` before admission. | Fixed the new reader's too-early name gate; all13 roster tests pass in the32/32 combined run. The two other failures in that intermediate run were test restoration using an unchanged stale Ecto struct; the test now reloads persisted state before restoring capacity. |

Combined GREEN command: `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_i99 bin/mix-local test test/juegamuchachon_web/rooms_roster_test.exs test/juegamuchachon_web/rooms_readiness_concurrency_test.exs test/juegamuchachon_web/rooms_readiness_live_test.exs test/juegamuchachon_web/rooms_handoff_test.exs test/juegamuchachon_web/game_integration_journey_test.exs`. An intermediate30/32 run exposed two old harness assumptions: the pre-POST preview now has no inherited roster/ready action (its zero-lease/financial assertions remain); the readiness-revocation case now confirms the mount invalidation before revoking to avoid racing an already-correct redirect. Neither changes admission ownership or financial assertions.

These PostgreSQL journeys cover allowlisted complete rows, aggregate/foreign/session denial, expiry without read effects, stale admission isolation, multitab exact release, due-start read versus legitimate reconciliation, once-only start/rejoin, coherent read races, and initial/retained failure recovery. The existing HTTP→LiveView→game Channel journey also checks that the admitted names become the fixed starting roster. The final same affected command passed **32/32 in41.7s**.

| Guarantee | Existing executable seam | Actual outcome |
| --- | --- | --- |
| Aggregate discovery versus admitted names; own marker, allowlisted/coherent rows, foreign/revoked/expired/old-scope denial | `RoomsRosterTest`, HTTP/LiveView + actual session/database reads |13/13 in the affected/full suites. |
| Read-only consultation; exact release/commit, pending-first-connection retention, multitab and unchanged start/deadline/rejoin policy | Roster tests plus readiness/live/handoff and existing room suites |32/32 affected; included in808/808 full. |
| Coherent read races with release/admission/start and exact wallets/ledger | `RoomsReadinessConcurrencyTest`, separate real PostgreSQL backends/barriers |11/11 concurrency cases in affected/full suites. |
| Named waiting population becomes the frozen competitive roster before actual Channel input/outcome/settlement | `GameIntegrationJourneyTest` |Pass in affected/full suites. |
| Visible names, independent Listo, preadmission privacy, old-data labeling, keeper-tab recovery and once-only balance90chapitas | Guarded ordinary Chrome room routes/sockets |Full room browser2/2; final serialized named replay1/1. |

Full browser command: `ERL_FLAGS='+S 4:4' E2E_DATABASE=juegamuchachon_e2e_spec97_i99 E2E_PORT=4499 E2E_INTERNAL_FIXTURE=1 npm run test:e2e -- test/e2e/rooms.spec.ts --project=chromium --output=/tmp/jm-spec97-99-browser-final`: **2/2 passed,2.7m** (legacy sockets1.2m; named flow38.4s). Final serialized replay adds both started rows intersecting the viewport: same command with `--grep 'admitted names' --output=/tmp/jm-spec97-99-browser-serialized`: **1/1 passed,37.6s test/1.3m command**. It changes no lease or ownership guard. One extra replay overlapping full coverage failed at reconnect with0 rows (`/tmp/jm-spec97-99-browser-viewport`,1.7m); the cause was not established. Preserve that failed mixed-load observation separately from the passing serialized/browser results; no overload guarantee is claimed. Playwright stopped its owned4499 server after each run.

Curated waiting/started crops contain only public synthetic usernames/states. Both original public-name pixel regions match their waiting counterparts; the earlier tool-preview concern about missing text was not an application/capture defect. No session-bearing page/trace/screenshot was exported. Final crop hashes and integration reconciliation follow below.

Full backend command: `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_i99 bin/mix-local test --cover --seed 232443`: **808/808 passed,547.0s, exit0;90.80% total line coverage**, unchanged80% project gate. Changed modules: Snapshot93.75%, Rooms94.10%, RoomsLive94.95%, RoomsAccess100%. The expected isolated persistence-failure/connection-fault logs were exercised tests, not failures. Source remained unchanged during this full run. Raw log: `/tmp/jm-spec97-99-full-cover.log`; HTML coverage is local/ignored.

Coverage gaps are explicit: Snapshot's missing/disabled room paths, revocation occurring specifically between its precheck and locked recheck, and its low-level Postgrex/DBConnection exception rescue are not hit by the full run. Persisted incomplete-state initial/retained failures and transport failure/recovery are exercised; they do not certify a real database outage. RoomsLive's residual gaps are heartbeat/reconnect failure alternatives, readiness rate rejection and unsupported/fallback rendering branches. BEAM line coverage is measured; branch/function percentages are not derived. No authored application JS/TS module changed, so no new client-code coverage percentage is invented for server-rendered HEEx/stock LiveView commands.

Worker security review found no leaked field/credential or changed permission/money boundary: fresh token/account checks and User-before-Token locking, exact public row allowlists, escaped names, denied foreign/obsolete scopes, read-only financial effects and private/no-store HTTP remain covered/reviewed. No new dependency, schema, raw SQL/input logging, credential or mail/provider action was added. Coordinator independent review remains a separate next step.

Final `ERL_FLAGS='+S 4:4' MIX_ENV=test MIX_TEST_PARTITION=spec97_i99 bin/mix-local compile --warnings-as-errors`, touched `MIX_ENV=test ... format --check-formatted` (including the example replay), `node --check test/e2e/rooms.spec.ts`, `git diff --check` and local receipt-link validation all passed, exit0. The browser launcher also completed the existing application assets build. No separate standalone TypeScript typecheck/lint script is configured for this test-only TS change.

Curated unchanged-byte artifacts from the final serialized browser/export:

| Artifact | SHA256 |
| --- | --- |
| [Waiting names/connection/Listo](evidence/99/waiting-roster.png) | `dd3d293791c563fcdbd00f5de8d200b5a0b7e0d8f54c6f97b31e2f6cf4a5971a` |
| [Frozen started names](evidence/99/started-roster.png) | `e54b2b98579e85fff60cef6263f618682b65c98fdb1c08e351f2dd2d97662545` |
| [Persisted public projection examples](evidence/99/roster-examples.json) | `42261d26628b0b366356f74283817e0a1229dd7cc3f6c80b583964cae8f8574f` |

## Integration handoff

Feature commit: `8cdb3e3`. Merged latest integration `e34b72ed74a752c21c61759f8416a2b1ad38ce16` without conflicts, preserving immutable baseline `e3fbde0dcb579cf3cadfff2155c006240542526c`. This brings ticket98 benchmark helpers/docs and coordinator record updates. `git diff --exit-code 8cdb3e3 -- lib config mix.exs mix.lock 'test/**/*.exs'` confirms the final application, ExUnit and dependency source is identical to the808-pass covered source.

Postmerge affected checks passed on the same assembled code: **32/32 PostgreSQL journeys,33.8s, exit0**, using the combined command above; **12/12 inherited baseline Node cases,4.945s, exit0**, using `node --test test/benchmark/culebreo_growth.test.mjs test/benchmark/culebreo_local.test.mjs test/benchmark/culebreo_local_guard.test.mjs test/benchmark/culebreo_local_observer.test.mjs`. Those checks initially used integration63f4603; the final tip advances only `docs/work/spec-97.md`, and direct Git comparison confirms all tested benchmark/application/ExUnit sources are identical. No redundant full-suite or browser run is inferred for that record-only advancement. The inherited Node module-type/TypeScript-loader warnings remain existing harness warnings.

Final merge static checks passed: application compile with warnings as errors, project format validation plus explicit replay-script format validation, Node TS syntax, cached/uncached whitespace, artifact hashes and local receipt links. Worker implementation and required local verification are complete. Coordinator independent review/integration is the next step; this worker did not edit the shared execution record or tracker.

Physical-device and combined frontend/backend staging acceptance remain pending under the selected staging hold. No local/emulated result substitutes for them.
