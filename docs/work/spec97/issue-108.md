# Ticket 108 — current access, operations and frontend contract

Scope: [approved ticket108](../../tickets/backend-alignment/published-bodies/11-current-product-access-and-operations.md), [spec97](../../specs/backend-alignment-and-culebreo-tuning.md), stories1–2,4–10,137–142. Original review baseline remains `e3fbde0dcb579cf3cadfff2155c006240542526c`; this worker starts from accepted integration `24baee046fa823f8edb792b60ab80075a2d90bce`. The [shared execution record](../spec-97.md) owns integration/PR and final acceptance. This is a working application contract, distinct from the historical synthetic [design account](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/account-integration.md), [catalog](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/INTEGRATION.md) and [future concept](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/future-concepts-integration.md) specimens.

## Disposition and artifact

Existing accounts, consent, proof, recovery, admission, same-account rejoin, per-game operations, independent administrators/MFA and diagnostics are reused. The only selected production edits are current Spanish display names/legacy alias and a truthful closed-competition message. Stable game key `snake-primitive`, catalog slug `serpientes-preview`, legacy routes, immutable releases/rules and saved financial records retain their meanings. Full artwork/catalog preview integration and administrator redesign remain later work; the animated preview needs no backend feed.

At the worker base, platform `mix.exs` is0.1.0, accepted game0.4.0 and design0.2.0. Initial174-case/normal-browser evidence below belongs to that0.4.0 source plus108's display changes. The worker then merged independently accepted [106feedback](merge-106.md) / game0.5.0 at `99028973e71c300b52102cea6e09e0087f06ced3`, preserving its profiles/physics/client/feedback, and latest publication `8f95ed1` in source merge `d0cdf935cb483fc239aac251d127a9946b586691`. Current-game verification below is separately attributed to0.5.0; final measured curve/cost and combined platform0.2.0 preparation belong107/109. Version labels are independent. No new schema, dependency, API product, authentication exception, mail provider or financial subsystem is introduced.

## Discovery, permissions and rejoin

Sources: [Catalog](../../../lib/juegamuchachon/catalog.ex), [PageController](../../../lib/juegamuchachon_web/controllers/page_controller.ex), [home template](../../../lib/juegamuchachon_web/controllers/page_html/home.html.heex), [router](../../../lib/juegamuchachon_web/router.ex), [Rooms](../../../lib/juegamuchachon/rooms.ex), [UserAuth](../../../lib/juegamuchachon_web/user_auth.ex), [User](../../../lib/juegamuchachon/accounts/user.ex). These are server-rendered/LiveView contracts, not a JSON discovery API.

| Actor / request | Authorized meaning and presentation | Denial / recovery |
| --- | --- | --- |
| Anyone, `GET /` | Public persisted catalog plus explicitly enabled virtual integrations; Culebreo is the game formerly named Serpientes. `slug`, `title`, `category`, virtual `game_release` describe discovery, never admission authority. | Unsupported/custom/future games stay unavailable; a catalog record or artwork cannot install a runtime. Corredera/Pinta remain static concept information in the design bundle, with no invented playable records or backend release. |
| Signed out, either enabled-mode launch | `POST /juegos/serpientes-preview/{practica,competicion}` uses normal CSRF; an available mode redirects to ordinary login. | Unavailable mode returns403 before admission. No account, wallet, reservation or mail is created by discovery. |
| Signed-in unverified player | Can inspect catalog and use enabled `GET /practica/serpientes` plus its authenticated worker. No wallet, room, settlement or ranking effects. | Competition launch and financial routes require proof; settings has its own eligibility/recent-access gates. A synthetic unverified settings fixture grants no exception. |
| Eligible player | `User.eligible?` requires allowed email proof + actual saved terms consent; competition additionally checks complete unique public username. Launch navigates to `/salas`; reservation separately rechecks current quote, capacity, balance, one-participation rule and runtime compatibility. | Missing proof is forbidden, missing onboarding/name uses existing completion routes. Login does not create proof. A newer terms version does not invalidate previously saved acceptance. |
| Existing waiting/running participant, `GET /` | `Rooms.current_participation(current_scope)` is account-derived and read-only. Its `room_id` supplies “Volver a mi sala”; a running room supplies its existing match link. | Disabled new admission does not erase an already running match. The same saved participation/Entrada is reused; rejoin cannot create another charge or extend the finite clock. A cancelled waiting offer or last waiting connection departure releases its hold under existing policy; another live same-account tab can retain that reservation. |

Availability is **independent per mode**: `Catalog.available?(game, :practice)` requires the integration capability and master/per-game practice switches; competition additionally requires its master/per-game switches and executable runtime. Disabled buttons describe new access only. Server launch/admission rechecks are authoritative; do not cache a button as permission or temporarily promise that a closed game will reopen.

The current page supplies actual data at its request; room snapshots and updates use the existing coherent saved offer/membership boundary ([99 receipt](issue-99.md)). There is no new catalog polling, feed or client-owned participation state. After a session change, fetch through the new server identity. A failed page request is unavailable data, never proof of an empty catalog or released reservation. Room `refresh_roster` retries only the read, retains last-confirmed labeling when appropriate, and cannot reserve, charge or settle.

## Account fields, events and state contract

Sources: [registration](../../../lib/juegamuchachon_web/live/user_live/registration.ex), [Accounts](../../../lib/juegamuchachon/accounts.ex), [tokens](../../../lib/juegamuchachon/accounts/user_token.ex), [verification controller](../../../lib/juegamuchachon_web/controllers/email_verification_controller.ex), [reset controller](../../../lib/juegamuchachon_web/controllers/password_reset_controller.ex), [settings](../../../lib/juegamuchachon_web/live/user_live/settings.ex), [ADR0008](../../adr/0008-registration-verification-and-consent.md).

| Surface / event | Fields and units | Result, state and safe retry |
| --- | --- | --- |
| `/users/register`, LiveView `validate` / `save` | `user[username,email,password,accept_terms,terms_version]`; one initially unchecked acceptance. Current offered terms `2026-11-02`; server saves actual `terms_version` and UTC `terms_accepted_at` once. Public name3–20 ASCII letters/digits/underscore, unique; email≤160 graphemes; password12–72 characters and≤72 UTF-8 bytes, no NUL. | Validation creates no account/mail. Successful registration uses player role only, preserves actual consent and sends only its deliberate verification message; redirects to login without proof or session. Do not repeat terms at rooms, recargas or retiros, or fabricate acceptance of newer terms. |
| `/users/log-in`, password form POST | `user[identifier,password]` (username or email); private normal session, remembered access and existing bounded attempts. | Spanish invalid-access feedback; no mail. Login renews the session and uses only existing server-held return-to behavior. Retired passwordless login URLs remain404. Never infer a session from a verification link. |
| `/users/onboarding`, POST; `/users/username`, POST | Existing authenticated `user[accept_terms,terms_version]` / `user[username]` completion, respectively. | Fill only actually missing account declarations/name. Existing saved consent remains valid. Public name is not private email or internal account ID; these are not a general profile/role editor. |
| `GET/POST /users/verification` | Anonymous deliberate resend uses `user[identifier]`; signed-in resend uses own account. | Public response always begins “Si…” and does not disclose existence/eligibility/delivery. Authenticated own-account guidance distinguishes already verified, confirmed send and uncertain send. A failed resend preserves earlier valid links and verified status. |
| `GET /users/verify-email/:token`, `POST /users/verify-email` | POST `token`; hash stored under `verify_email`, bound to account/address and allowed delivery provenance, valid strictly newer than7-day cutoff and not future-dated. Password accounts confirm in their own fresh normal login; legacy passwordless branch does not create a login. | GET/prefetch is harmless. POST consumes proof once; used/expired/wrong-purpose/changed-address/foreign-context requests fail safely. Reauthentication feedback preserves unconsumed authority; confirming grants neither password reset nor MFA authority. |
| `POST /users/forgot-password`; reset GET and POST | Request `user[identifier]`; submit `token`, `user[password,password_confirmation]`. Dedicated `reset_password` hash, account/address/provenance bound, strict15-minute lifetime. | Generic public response; GET is harmless. Invalid password preserves authority. Successful once-only reset revokes old sessions/email credentials, preserves MFA/proof/balance/history, clears browser session and requires ordinary login. Foreign signed-in identity is refused. |
| `/users/settings`, LiveView mount | Eligible account + authentication strictly within10minutes; private/no-store. | Stale access redirects to ordinary login; ineligible completion path remains enforced. Do not weaken admission to make synthetic examples reachable. |
| Settings `validate_email` / `update_email` / `confirm_email` | `user[email]`; later `user[token]` under purpose `change:<old-email>`, strict7days and bound to same account/current address. Separate mutation checks use20minutes. | Validation sends no mail; deliberate successful request sends bounded new-address proof. GET confirmation route does not change email; explicit confirmation updates proof/address. Failure preserves current address; stale/foreign/revoked session cannot mutate. |
| Settings `validate_password` / `update_password` then ordinary HTTP submit | `user[password,password_confirmation]`; fresh20-minute mutation authorization, existing session/token rotation. | Own password change does not invent mailbox proof, remove MFA or preserve revoked access. Reauthenticate when required. |

UTC timestamps and exact accepted version are persisted facts, not a browser date or consent inferred from a screenshot. Proof state uses `email_verified_at`, `email_verified_address`, `email_verification_source` with the actual server predicate; historical `confirmed_at` alone is insufficient. Test/fake proof is restricted to owned fixtures and denied in production; it is not real inbox receipt. Sessions are database-backed,14-day validity with existing7-day rotation and revocation; private credentials stay out of DOM, logs and contributor examples. Normal CSRF and private/no-store headers remain enforced for sensitive pages/actions.

## Deliberate mail, generic feedback and budgets

Sources: [AccountDelivery](../../../lib/juegamuchachon/mail/account_delivery.ex), [AccountMailRequest](../../../lib/juegamuchachon_web/account_mail_request.ex), [account guards](../../../lib/juegamuchachon_web/account_guards.ex). Delivery attempts are admitted durably before token creation/transport, shared across account purposes: at least60seconds between recipient attempts, at most5 per rolling hour, expired boundary released exactly; failed/uncertain sends consume attempts. The existing real-staging SMTP policy additionally caps100 per UTC calendar day. At most10,000 recipient digests are retained, plaintext email/token are not stored in budget rows, and full state fails closed. No background retry worker or reminder is added.

Anonymous unknown/ineligible/capped/failed/successful requests retain generic guidance and the same bounded SMTP response window (maximum10seconds when that adapter is selected); authenticated self-service can give own-account recovery guidance. Do not surface transport diagnostics or account existence publicly. Gameplay, page reads, ordinary password login, refresh, validation, standings and diagnostic recording send **no account mail**. Local tests below use Swoosh.Test/local mailbox or existing isolated loopback transport; no real SMTP window, mailbox receipt or target acceptance is claimed. Historical received SMTP evidence stays attached to its original artifact, including its unproven email-change receipt limitation.

## Existing operations and exact state meanings

Sources: [Admin](../../../lib/juegamuchachon/admin.ex), [AdminAuth](../../../lib/juegamuchachon_web/admin_auth.ex), [RoomSettings](../../../lib/juegamuchachon/admin/room_settings.ex), [controller](../../../lib/juegamuchachon_web/controllers/admin_room_settings_controller.ex), [inspection](../../../lib/juegamuchachon/admin/inspection.ex), [movements](../../../lib/juegamuchachon/admin/movements.ex), [ADR0009](../../adr/0009-isolate-game-settings-and-statistics.md), [ADR0012](../../adr/0012-independent-administrators-and-staging-agent.md).

| Surface / fields | Permission and event contract | State / error / recovery |
| --- | --- | --- |
| `/admin` and `/admin/mfa/{enroll,challenge,recovery}` | Explicitly promoted independent administrator, own password/session and normal MFA; role/proof/session rechecked in database. Multiple administrators coexist. MFA proof lasts14days without extension by reads; enrollment/restricted recovery grants last5minutes. | Anonymous→login; ordinary player403; MFA-pending→normal enrollment/challenge; expired/revoked/recovery-required authority is denied. Provisioning/owner reset/role manager are not UI actions in this handoff. |
| `GET /admin/salas/configuracion?game=snake-primitive` | Fixed supported game key selects its conditions/stats; no arbitrary integration publication. `internal-integration` remains the separate test fixture. | Invalid key422; current admin session/MFA is rechecked for reads and writes. Selected-game flags cannot enable production fixtures or install a game. |
| POST same configuration, `settings[...]`, `game` | Exact field set: `max_active_rooms,min_players,max_players,entry_amount,fee_percent,fee_version,rules_version,duration_seconds` for Culebreo. `min_players=2`, max2–12, duration30–300seconds; positive whole chapitas become integer hundredths, percentage0–100 with≤2decimals becomes basis points. Capacity obeys operator's validated aggregate limit; fee/rules are fixed compatible allowlists, with feasible payout checks. | Field errors422 preserve useful input. Bad shape/oversize/extra controls422; writes bounded100/IP and30/admin per minute. Successful update affects new offers; accepted waiting/running offers retain saved release/rules/entry/fee/duration. Policy closure/capacity changes can cancel waiting offers and release holds; running matches drain normally. |
| POST `/admin/salas/disponibilidad`, `modes[competition_enabled,practice_enabled]`; POST `/admin/salas/mantenimiento`, `admission[...]` | Exactly two literal `true`/`false` mode fields. First acts on selected game; second is master platform gate. Per-game settings remain independent when reopening the master gate. | Closing Práctica denies new pages/worker downloads, does not touch competitive funds. Closing competition cancels affected waiting offers normally; running matches finish under saved conditions. No arbitrary outcome/balance override. |
| Per-game statistics | `rooms,participations,results,settled,voided` are counts; `committed_minor,fee_minor,prize_minor,refund_minor` are integer hundredths from that game's actual saved records. | Counted accounts are not unique real people. Committed entries, house fee, prize pool and refunds differ; read/refresh cannot settle a pending result, award money or rewrite history. |
| `/admin/usuarios`, own admin search `q,after` | Search public username/private email/exact ID, bounded160graphemes/640bytes, literal SQL wildcards;20rows ordered by account ID with validated continuation. | Empty means no matching rows, not service failure. Player/foreign/revoked/MFA-pending sessions cannot inspect accounts. No bulk export or credential fields. |
| `/admin/usuarios/:id`, movement filters `kind,status,before`; linked operation/result sources | Actual available/reserved hundredths and explicit `wallet?`;20stable newest-first movement rows, validated kind/status and continuation; authorized per-account source checks. Detail exposes actual consent/proof provenance, no passwords/tokens/MFA secret. | Missing wallet displays “Sin saldo creado” without creating it. Pending≠completed, committed entry≠reservation, prize≠net, interrupted refund≠prize. Foreign/malformed source404; reads and retries are side-effect free. |

Simulation labels stay beside financial actions and amounts. Chapitas are fictitious, free and nonredeemable; `minor/100` is the exact chapita amount and the displayed Bs reference transfers no real money. A simulated withdrawal completion is not a confirmed real-Bs payment. No audit/change history, winner override, balance edit, real payments, paid-withdrawal feed, KYC workflow or conversion of test funds is selected.

## Bounded diagnostics contract

Sources: [Diagnostics](../../../lib/juegamuchachon/diagnostics.ex), [Envelope](../../../lib/juegamuchachon/diagnostics/envelope.ex), [Journal](../../../lib/juegamuchachon/diagnostics/journal.ex), [Store](../../../lib/juegamuchachon/diagnostics/store.ex), [Control](../../../lib/juegamuchachon/diagnostics/control.ex), [HTTP ingestion](../../../lib/juegamuchachon_web/controllers/game_diagnostic_controller.ex), [ADR0013](../../adr/0013-bounded-game-incidents-independent-of-gameplay.md).

`POST /juegos/incidencias` retains ordinary CSRF, authenticated same-origin session and a short purpose-specific server-signed `context` (≤2048bytes, one-hour maximum age), bound to user and actual saved match or authorized local practice. Match game/release/rules come from saved server conditions; browser cannot select foreign matches or relabel its observation as authority. The capability, CSRF/session, user IDs and email are never journal fields.

Allowed request fields are `context,phase,connection_id,duration_ms` and optional `socket_id`; IDs are bounded20–64 URL-safe characters, elapsed integer milliseconds0–3,600,000. Browser phases are a fixed allowlist (mount/missing_mount, join_start, reply_received, valid_state, first_draw, invalid_state, render_failed, worker_failed/timeout, disconnected/recovery, join_timeout/rejected). HTTP body≤4096bytes, global100/second, account30/minute. Unknown fields/raw messages are rejected400, unauthenticated401, origin/CSRF403, foreign/revoked context404, oversized413, unsupported media415, capped429. Accepted ingestion returns202 even when recording is unavailable; acceptance never certifies a draw, settlement or retained report.

Journal schema `game-incident-v1` carries bounded `event_id,observed_at_ms,time_basis,environment,deployment_release,source,trust,causality,component,phase,reason` plus allowlisted game/release/mode/run/match/rules/connection/socket context and bounded `duration_ms,queue_ms,count`. `source=browser` has `trust=client_observation` and `time_basis=server_ingest_with_client_elapsed`; server observations use `server_observed`. Both are `observation_only`; `reply_queued` does not prove browser receipt, and `first_draw` is an observation, not GPU completion or financial finality.

Producers never do filesystem IO or wait for the journal. Limits remain250events/second,256pending,2048encoded bytes/event; private current-user0700directory/0600files; up to7days and50,000,000bytes total, oldest evicted first, at most512segments with128,000byte segment target. Export/read is bounded1–1000events and1–1,000,000bytes (defaults200/65,536), optionally scoped by safe run/match ID. Corrupt, oversized, symlink or foreign-permission storage fails closed. Private no-start `Journal.read/1` reads without starting a writer or pruning data. Typed `Control.request_trace/3` uses one private file slot, not code evaluation; trace≤30,000ms/120events, shared10events/second,4control requests/minute and no extension of an active/replayed window. Queue/storage/reporting failures drop observations while authentication, inputs, game clock and exactly-once settlement continue.

No public diagnostic list, dashboard, raw socket payload, replay, credentials, unnecessary personal identifiers or Sentry delivery is added. Diagnostics are not financial records or an administrator change trail.

## Reproducible persisted/browser examples and support map

Run only on the owned local databases through the existing launchers, not on staging or an operator identity. Unique fixture accounts and temporary admin enrollment are generated by existing tests; no credential/token/MFA value belongs in this document. Each row identifies executable public behavior and concrete values; dynamic IDs/times come from that run's persisted state.

| Approved stories / example | Executable target and observable/persisted contract |
| --- | --- |
|1–2,4–8,138–139 — discovery, modes, Culebreo alias | `snake_availability_rendering_test.exs` and `snake_practice_journey_test.exs`: signed-out/unverified/eligible catalog; independent closed-mode buttons/guidance; same legacy launch paths, private worker; no durable practice effects. `staging_catalog_test.exs` preserves unavailable arbitrary games, no financial reads-as-writes and rejoin through closed modes. Browser `catalog.spec.ts` + `email-verification.spec.ts` use actual Culebreo page/worker. |
|5,7,10,140 — saved quote, operating controls, rejoin | Browser `per_game_settings.spec.ts`: actual admin password/MFA, configure6players/25chapitas/20%/60seconds, reserve25 then return from catalog in the same account’s second tab to the same waiting room while the original connection retains the hold; later offers200/15%/30seconds do not rewrite the25/20%/60second offer. Independent fixture remains10/15%. Closure releases waiting25; running two-player25entry continues/rejoins through closed master gates and settles7.50house fee under its saved30second conditions. `admin_room_settings_test.exs` / `admin_mode_draining_test.exs` cover forbidden/invalid/stale authorization and preserved draining. |
|9,137,139 — account/consent/proof/reset | `account_journey_test.exs`, `terms_journey_test.exs`, `email_verification_journey_test.exs`, `password_reset_journey_test.exs`, `user_auth_test.exs`, `accounts_test.exs`: actual save/GET/POST/LiveView boundaries,7day/15minute/10minute/20minute edges, purpose/address/session binding and revocation. Browser account current-session/own-settings journey, plus unverified Culebreo practice→explicit verification→balance0 in `email-verification.spec.ts`. |
|137 — deliberate bounded mail | `bounded_account_mail_test.exs`, `mail_delivery_failure_test.exs`, `account_mail_persistence_test.exs`: duplicate suppression, exact rolling/day limits, generic feedback and preservation on failure. Local-only adapters/loopback, not inbox or new SMTP acceptance. Browser verification keeps the original mailbox proof unchanged through login/navigation/practice. |
|10,140 — independent admins and private inspection | `admin_mfa_test.exs`, `admin_inspection_test.exs`, `admin_movements_test.exs` and ordinary existing multi-admin/recovery cases. Browser `admin_inspection.spec.ts`: private search/missing wallet, real player12chapita recharge then2.34simulated withdrawal→9.66available, related original request/completion and exact-2.34reserved effect; ordinary player denied both account and source pages. |
|141–142 — report bounds, redaction and failure isolation | `game_diagnostics_test.exs`: real HTTP/CSRF/socket auth, malformed/foreign/budget denial; unwritable journal still permits authoritative input, durable result and repeat settlement without duplicate award. `diagnostics/{envelope,journal,control}_test.exs` covers bounded schema/storage/queue/export/retention, private typed commands and corrupt/unwritable failures. Browser `game_diagnostics.spec.ts` drives actual local worker and two-player competition through normal CSRF, compares safe journal auth/subscribe/reply stages and≤10browser observations; no raw traffic retained. |

Commands, actual outcomes and measured coverage are recorded below and in the [portable receipt](issue-108-observations.json). Existing design fixtures are presentation references, not backend/session/financial evidence. Current historical ranking identity evidence belongs100/101, reconciled with final combined contracts in109; this slice does not reimplement rankings or repeat their acceptance.

## TDD, verification and limits

The worker used only dependency caches/symlinks from the original checkout, excluding its application build; `.env.dev` is the existing private development source and was not printed. Owned partition is `MIX_TEST_PARTITION=spec97_i108`, with `ERL_FLAGS='+S 4:4' bin/mix-local`. Raw evidence stays under0700 `/tmp/jm-spec97-108-private` with0600logs, never in Git.

The first focused run was **3/4,5.4s** with an unavailable Floki helper in the newly prepared test. That was a test setup mistake, not intended RED; the existing project parser is LazyHTML, reused without a dependency. Before production edits, the same focused target then reached intended **RED3/4,4.7s,seed226846**: the public Culebreo heading actually read `Serpientes`. Exact command: `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_i108 bin/mix-local test test/juegamuchachon_web/snake_availability_rendering_test.exs`. Only then were current display names, the explicit old-name alias and existing-gate feedback changed. The same focused target reached **GREEN4/4,4.6s,seed625800**. The formatter then adjusted the HEEx indentation affected by the shorter title and the new test; global `format --check-formatted` passed. There is no behavioral refactor or additional checkpoint commit.

Preserved-support cases are existing meaningful tests, without manufactured defects or prose assertions. Direct Python Markdown-reference validation passed for all3changed documents with0missing local targets; `git diff --check` passed.

The selected persisted suite passed **174/174,68.5s,seed107867** on the0.4.0 application plus108's display changes, inherited integration `0eba5aabc9dc121750a1de8592320d36a212d554`:

```bash
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_i108 bin/mix-local test \
  --cover --export-coverage issue108-passing \
  test/juegamuchachon_web/snake_availability_rendering_test.exs \
  test/juegamuchachon_web/snake_practice_journey_test.exs \
  test/juegamuchachon_web/staging_catalog_test.exs \
  test/juegamuchachon_web/account_journey_test.exs \
  test/juegamuchachon_web/terms_journey_test.exs \
  test/juegamuchachon_web/email_verification_journey_test.exs \
  test/juegamuchachon_web/password_reset_journey_test.exs \
  test/juegamuchachon_web/bounded_account_mail_test.exs \
  test/juegamuchachon_web/mail_delivery_failure_test.exs \
  test/juegamuchachon_web/account_mail_persistence_test.exs \
  test/juegamuchachon_web/live/user_live/settings_test.exs \
  test/juegamuchachon_web/admin_room_settings_test.exs \
  test/juegamuchachon_web/per_game_settings_test.exs \
  test/juegamuchachon_web/admin_mode_draining_test.exs \
  test/juegamuchachon_web/admin_inspection_test.exs \
  test/juegamuchachon_web/admin_movements_test.exs \
  test/juegamuchachon_web/game_diagnostics_test.exs \
  test/juegamuchachon/diagnostics/envelope_test.exs \
  test/juegamuchachon/diagnostics/journal_test.exs \
  test/juegamuchachon/diagnostics/control_test.exs
```

After inspecting the initially unexecuted Culebreo launch branches, the same selected catalog test gained direct signed-out, unverified, eligible and missing-name launch assertions, reusing existing fixtures without production policy changes. Its final focused `--cover --export-coverage issue108-current-launch` rerun passed **4/4,4.6s,seed229308**. This is a replay of the same four tests, not four additional distinct tests. Three existing precise selections passed separately through the same runner/partition: `user_auth_test.exs:296` **2passed/26excluded,1.9s,seed595157** (settings admission); `accounts_test.exs:90` **1passed/32excluded,1.4s,seed911978** (20-minute mutation predicate); `admin_mfa_test.exs:33` **1passed/11excluded,1.6s,seed128959** (explicit promotion of independent administrators). These intentional location exclusions are not disabled tests. The recency cases exercise fresh/stale access; the exact strict predicates remain source-bound, while the selected proof/reset journeys exercise their expiry boundaries.

Passing-only coverage imports `issue108-passing.coverdata` and `issue108-current-launch.coverdata`, deduplicates executable source lines, omits generated line0 and treats any positive call as covered. No failed export is imported and no threshold is weakened. The separate tiny selections are not included in this coverage calculation.

| Module | Covered / executable source lines | Coverage |
| --- | --- | --- |
| Catalog |17/17|100%|
| PageController |42/46|91.30%|
| UserAuth |66/90|73.33%|
| Accounts |128/160|80%|
| UserToken |40/43|93.02%|
| AccountDelivery |28/28|100%|
| UserLive.Settings |68/72|94.44%|
| Admin.RoomSettings |64/74|86.49%|
| Admin.Inspection |42/43|97.67%|
| Admin.Movements |85/86|98.84%|
| Diagnostics |30/34|88.24%|
| Diagnostics.Envelope |59/60|98.33%|
| Diagnostics.Journal |92/99|92.93%|
| Diagnostics.Store |107/115|93.04%|
| Diagnostics.Control |144/160|90%|
| GameDiagnosticController |37/40|92.50%|

The receipt gives exact pre106source hashes/uncovered lines and private log/export attribution. UserAuth's partial coverage includes unrelated remembered-session/rotation/error branches; PageController retains missing-onboarding/fallback branches. These are focused source-line metrics, not overall, branch or function coverage. They are not unioned with coverage from changed0.5.0modules; the combined application/full-suite gate remains109.

Test/dev `compile --warnings-as-errors` passed with0compiler warnings, `assets.build` passed, and global format passed after the described indentation correction. Changed five TypeScript files passed `node --check` under Node24.16.0; existing launchers passed `bash -n`. Root scripts provide Playwright/esbuild checks; `assets/tsconfig.json` supplies editor paths, with no installed TypeScript or separate type/lint command. The owned `juegamuchachon_e2e_spec97_i108` database was created/migrated/seeded and dev/assets prewarmed for4508.

The first approved Chrome window ran only two **normal-harness** journeys against application source `321615c` (platform0.1.0/game-source0.4.0; game integrations disabled, both `E2E_SNAKE_PREVIEW=0` and `E2E_INTERNAL_FIXTURE=0`). Actual result: **2/2passed,1.9m command**. `account.spec.ts` / “separate confirmed players see their own settings and recover a lost connection” passed25.8s; `admin_inspection.spec.ts` / “the MFA administrator searches a private account and follows its read-only movement sources” passed35.8s. These are real localhost Chrome/account/MFA/financial-read journeys with local fake mailbox delivery and generated test identities, not target/inbox acceptance. Stock dev server readiness took about one minute; no test failed or timeout was changed.

```bash
E2E_DATABASE=juegamuchachon_e2e_spec97_i108 E2E_PORT=4508 \
E2E_OWNER_EMAIL=browser-spec97-i108@example.test \
ERL_FLAGS='+S 4:4' E2E_SNAKE_PREVIEW=0 E2E_INTERNAL_FIXTURE=0 \
GAME_INCIDENT_DIR=/tmp/jm-spec97-108-private/incidents-normal \
GAME_INCIDENT_CONTROL_DIR=/tmp/jm-spec97-108-private/control-normal \
npm run test:e2e -- test/e2e/admin_inspection.spec.ts test/e2e/account.spec.ts \
  --grep 'the MFA administrator searches|separate confirmed players' \
  --output=/tmp/jm-spec97-108-private/browser-normal
```

The command explicitly unset `BASE_URL`/the old snake clock before launch, used0700/0600private output and the existing suppression of token/MFA DOM artifacts, and left no server/browser running. An explicit `/proc` cwd scan found0owned beam/node/inotify/chrome processes;4508 had no listener. The receipt retains named results, source and private log hashes.

## Accepted0.5.0 reconciliation and current-game checks

Accepted106was merged at `0a2fcfd`; only Catalog/GameSettings/GameComponents had conflicts. Their incoming0.5.0implementation was retained and current display strings changed to Culebreo, including the new admin feedback-rule label. The game/profile/clientCSS/JS/migration/dependency files remain identical to accepted106/current integration. Current browser expectations now require exact0.5.0, `snake-configured-feedback-v1`, saved `snake-configured-feedback-rules-v1`, and the actual submitted-draws/RTT/Local labels; historical profile checks remain preserved. The settings driver reuses the existing native `steerButton` helper and checks its exact owned DB before any mutation.

Focused postmerge smoke passed **17/17,11.2s,seed147086**:

```bash
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_i108 bin/mix-local test \
  --cover --export-coverage issue108-after106 \
  test/juegamuchachon_web/snake_availability_rendering_test.exs \
  test/juegamuchachon_web/snake_practice_journey_test.exs \
  test/juegamuchachon_web/per_game_settings_test.exs
```

This export is analyzed alone: current Catalog16/17(**94.12%**), GameSettings28/32(**87.50%**), PageController21/46(**45.65%**, this current-game-only subset omits most fixture/fallback branches). It is separate from the broader pre106metrics above. Postmerge test/dev warning-error compiles had0warnings; global format, assets build, five changed TS syntax/diff checks passed. The owned browser DB migrated030000 successfully. The later8f95ed1receipt/shared-record merge was documentation-only; no runtime/source repeat was needed for it.

The actual **four-case current-game Chrome attempt was3/4passed,3.2m**, retained without relabeling: catalog2.1s, unverified practice→explicit proof/no-extra-mail11.2s, and per-game controls/waiting and running rejoin/saved exact settlement1.4m passed. Diagnostics failed50.0s **only at its final existing no-start journal read**, which returned `{:error, :storage_unavailable}`. All preceding0.5.0/adapter/normal-CSRF202/draws-per-second/RTT/phase/count checks passed. The configured private incident subdirectory did not exist: the local test setup omitted required0700namespace provisioning. The reporter safely dropped observations while gameplay and the other three journeys continued; this is an observed setup failure, not an intended product RED or production defect.

A no-start probe confirmed configured directory equals selected directory, that it was absent, and that the reader started no journal. The operator provisioned only `/tmp/jm-spec97-108-private/incidents-snake` with0700, and restored only the exact owned108database's master flags after the preceding per-game case intentionally closed them. No application/test source, timeout, financial/CSRF/privacy/phase assertion or storage guard changed between attempts; no writer was added to the reader.

The **unchanged diagnostics-only replay passed1/1,52.7s,1.5m command**. Its real journal retained1segment0600 with20bounded safe observations (11server/9browser), game0.5.0plus pending socket context, required auth/subscribe/reply/valid-state/first-draw stages and0forbidden user/email/password/token/context/traffic/payload fields. These results remain separate from the initial3/4attempt; no consolidated4/4result is invented.

```bash
# Preprovision the selected incident namespace with current-user0700permissions.
# Use the same private parent and exact owned database/port as the normal run.
E2E_DATABASE=juegamuchachon_e2e_spec97_i108 E2E_PORT=4508 \
E2E_OWNER_EMAIL=browser-spec97-i108@example.test MAIL_DELIVERY_MODE=fake \
ERL_FLAGS='+S 4:4' E2E_SNAKE_PREVIEW=1 E2E_INTERNAL_FIXTURE=0 \
E2E_SETTLEMENT_WORKER=1 E2E_RECOVERY=1 \
GAME_INCIDENT_DIR=/tmp/jm-spec97-108-private/incidents-snake \
GAME_INCIDENT_CONTROL_DIR=/tmp/jm-spec97-108-private/control-snake \
npm run test:e2e -- test/e2e/catalog.spec.ts test/e2e/email-verification.spec.ts \
  test/e2e/per_game_settings.spec.ts test/e2e/game_diagnostics.spec.ts \
  --output=/tmp/jm-spec97-108-private/browser-snake
```

The narrow replay used exactly the same environment and `test/e2e/game_diagnostics.spec.ts --grep 'real browser reports bounded practice and competitive'`, with a separate private output/log path. Raw failed and passing evidence remain0700/0600outside Git; the portable receipt includes safe observations, source and log/export hashes. Both attempts left0owned beam/node/inotify/chrome processes and no4508listener. The worker's local slice is complete; independent108integration and107/109/final combined gates remain.

Scoped security review found only display strings and an existing availability predicate added to production; authentication, token purposes, schema, input/role/money rules, dependencies, locked profiles and private diagnostic allowlists are unchanged. The browser harness adds only the exact owned108database to existing explicit allowlists, retains private artifact suppression/redaction and uses generated test administrators in the owned database. No real owner/credential action or external delivery occurred.

Overall application/full-suite≥80% coverage, final Standards/Spec review, compatibility matrix and complete acceptance ledger remain109/final integration gates. Local Chrome/emulated/persisted checks establish only the identified local artifact. Historical realN12/300second/SMTP/Opera results keep their original scope and limitations. Physical devices, combined frontend/backend staging, production, provider/SMTP activation, owner/MFA resets, existing human-QA cohort cleanup, release and final main merge are not performed or authorized here. Preserve queues/spectators/new games/cosmetics/native apps/Sentry/automatic deployment and the remaining named inventory deferrals/exclusions.
