# Platform architecture discussion

Status: all 20 children (#2–#21) are implemented and accepted within the authorized staging scope of [specification #1](https://github.com/loldlm1/juegamuchachon/issues/1). [PR #22](https://github.com/loldlm1/juegamuchachon/pull/22) is open, and the parent/all children have acceptance-evidence updates. Approved bodies and all 31 native blocking edges remain unchanged. Operational acceptance remains staging-only.
Last updated: 2026-11-01.

## Authorization and phase

The architecture, specification and 20-ticket breakdown were approved and published. Implementation used ECC TDD, isolated worker worktrees, completed-slice commits and combined security/verification review; the approved planning handoff was committed before worker creation. The subsequent user request explicitly authorizes pushing the integration branch, opening its PR and updating parent issue #1 and all twenty children. Main merge is not requested. Production remains deferred until approval of a specific staging version and applicable promotion authorization.

## Execution record

- Base branch: `main`.
- Recorded base commit (preserve on resume): `3f3ad7b532522ff11800c28d48037d950c4ed8f6`.
- Integration branch: `spec/1-platform-foundation`.
- Approved scope and acceptance: [specification](../specs/platform-foundation.md), [ticket index and execution graph](../tickets/platform-foundation/README.md), and [published manifest](../tickets/platform-foundation/manifest.json).
- Acceptance evidence: [platform foundation evidence](../evidence/platform-foundation.md). Ticket readiness uses integrated, passing prerequisite evidence, even while GitHub issues remain open.
- Current phase: complete for all selected tickets T01–T20. ExactB22ad/e7c8 passes T17 drain/rollback/data/proxy, T19 actual24+26 finite-fixture workload and T20 assembled checks/full isolated restore. Durable receipts and the final owner review packet are linked in the evidence. The failed original T20 process remains separate from its successful guarded continuation. Frozen app1849c2d retains396/396 at85.14%; operations68/68, native JavaScript38/38, Python25/25 and release/compatibility45/45 at88% pass. All finished changes are committed on the integration branch. No authorized-scope blocker remains; production remains undeployed.
- Execution scope amendment: the user deferred external staging email delivery/provider/inbox acceptance on 2026-11-01. Preserve confirmation/recovery and isolated automated mail tests; do not require SMTP credentials or claim external delivery acceptance. This overrides T16's external-email criterion for this run without rewriting the published specification.
- Delivery: [staging review packet](../evidence/platform-foundation-staging-review.md), [acceptance ledger](../evidence/platform-foundation.md), [release receipt](../evidence/platform-foundation-staging-release.json), [workload receipt](../evidence/platform-foundation-staging-workload.json) and [workflow/restore receipt](../evidence/platform-foundation-staging-workflow.json). App/DB remain normally stopped with gateway healthy; original users/services and tested backup B are preserved. Push, PR creation and parent/child issue updates are now authorized; main merge and production promotion remain separate decisions. External SMTP, the actual game/prize design, cash/providers, retro rights and higher-capacity validation remain deferred as recorded.
- Publication phase: branch published and [PR #22](https://github.com/loldlm1/juegamuchachon/pull/22) opened against main. Parent #1 and all twenty children have ticket-specific acceptance comments and PR links; obsolete agent-ready labels are removed. All21 approved body hashes,20 child links and31 native blocking edges are verified unchanged. Issues remain open for review and are linked to close when the PR merges. The [publication receipt](../evidence/platform-foundation-publication.json) records every comment URL/hash and verification result. Main merge and production approval remain pending.

## Requirements stated by the user

- Serve Venezuelan users with a fully Spanish product and bolívares (Bs) as the only initial currency.
- Build a catalog capable of offering multiple games in the future; initially show one custom-game catalog card. The actual game will be designed later.
- Prefer Elixir/Phoenix, using current stable security patches and an architecture suitable for concurrent realtime HTML5 games. The user is open to alternatives and recommendations.
- Provide accounts, authenticated play, rechargeable balances and withdrawals with backend checks before an external payout is initiated.
- Allow paid participation at a fixed amount in rooms with other players, plus solo practice against bots.
- Allow a game to have multiple concurrent rooms, with capacity management.
- For the initial single-game release, use two competitive rooms by default, with 2–12 players per room: at most 24 simultaneous competitors. The room-count setting must be editable by admins for future expansion rather than hardcoded into the game; higher settings require capacity validation. The initial load-test target is 50 connected users: 24 playing and 26 in the lobby.
- Let admins disable paid play or practice independently. Ordinary disablement should stop admission and allow current play to finish before the mode becomes fully disabled.
- Discuss global and game-specific rules, fairness, house commission and how less-played games could be encouraged.
- Treat 15% once on the total entry pool as a provisional simulation baseline, with 5–20% mentioned as a possible future range. Final commission and prize-distribution rules remain subject to the first game's design; do not promise that all or most participants will profit in every match.
- Assess future N64/PS1 support and intellectual-property constraints; no rights to commercial game titles, ROMs, firmware, music or artwork have been established.

## Round-one answers and accepted decisions

- Q1 accepted: browser-rendered HTML5 games and live state over WebSockets. The user supplied SSH access to the proposed low-budget VPS for read-only inspection. See ADR-0001.
- Q2 accepted: finite matches with participation locked at the start and settlement after the match. See ADR-0002.
- Q3 modified: the user prefers terms acceptance and an adult declaration at registration, without document-based KYC. This does not verify identity, age or payment-account ownership. Cash-play eligibility and any applicable verification requirements remain unresolved; do not record the user as having accepted identity verification.
- Q4 accepted: the platform must never put its own bots into real-money matches. Practice bots are allowed. Preventing third-party automation is a separate risk-control problem; do not promise that every external participant can be proven human.
- Q5 accepted in direction: build a mock payment service and financial backend before selecting a real provider. The user initially expressed a desire to accept money without legal requirements until growth. The first-release ambiguity was resolved by Q6's explicit acceptance of simulation-only balances; no exemption or authorization for a future real-money release has been established.

## Round-two answers and accepted decisions

- Q6 accepted: strictly simulation-only first release, with free, non-purchasable and nonredeemable balances, no real deposits (including manual transfers), no cash-equivalent prizes or payouts, and no later conversion into real Bs. Staging should be tested before production; the initial production environment remains simulation-only too. See ADR-0003.
- Q7 accepted for this scope: confirmed email, versioned terms acceptance and an explicit 18+ declaration, without collecting identity documents. Declarations and future verified attributes remain distinct. This is not a determination of legal sufficiency for a future cash launch.
- Q8 accepted: Phoenix, PostgreSQL and background jobs share the initial VPS, with acceptance of whole-host downtime risk. Its original off-VPS backup clause is explicitly superseded by Q26's same-VPS-only decision. The user also wants limited staging on this host, efficient Docker deployment and bounded rollback-image retention. No server software, container layout, resource budgets or backup job has been implemented.
- Q9 originally accepted a 50-player validation target; the subsequent two-room constraint is reconciled by Q11's accepted 50-connected-user workload with at most 24 competing. Do not claim 50 active competitors or a measured capacity.
- Q10 provisionally accepted: use 15% once on the total entry pool of a successfully completed finite match, leaving 85% for prizes, and refund platform-voided matches. Exact prize distribution and the final game economics are deliberately deferred. The user wants broad player profitability; retain that as an open game-design goal rather than a guaranteed outcome. Temporary payment timeouts and already-settled matches still need distinct reconciliation semantics.

## Round-three answers and accepted decisions

- Q11 accepted: two competitive rooms initially, up to 12 players each, with 50 connected users tested as 24 playing plus 26 in the lobby. The user explicitly requires the room-count setting to be editable by admins for future growth. An increased setting is not evidence that the VPS supports the new load; validate higher capacity before enabling it.
- Q12 accepted: browser-local solo practice, no wallet effects and no competitive-room use. The user's intent is to keep practice simulation and ordinary practice failures from affecting server-hosted gameplay. See ADR-0004. Do not interpret this as literally zero page/authentication/asset traffic or an absolute guarantee against browser/device resource failures.
- Q13 accepted: staging is normally stopped, and high-load tests use a maintenance window. If production is later approved and deployed, stop its admissions and let existing matches finish first; initial staging acceptance does not require it to exist. This is the temporary efficient arrangement until staging and production can move to separate VPSs. Exact container/resource/retention settings remain implementation recommendations to validate.
- Q14 accepted: manual room joining initially, full rooms shown as full and extra users remaining in the lobby. Automatic queues and live spectating are explicitly deferred future features.
- Q15 accepted: reserve the entry on joining a waiting room; allow one waiting/running competitive participation per account; release the reservation when leaving before start or when the room is cancelled; commit the entry only when the match begins. Before-start network disconnects and room-start timing are addressed in round four.

## Round-four answers and accepted decisions

- Q16 accepted: changes to entry amounts, fees and game rules apply only to newly created rooms, preserving the conditions shown before a waiting player's reservation. On capacity reductions or mode disablement, cancel excess waiting rooms and release their reservations while running matches finish. Q16's earlier administrative-audit clause is superseded by the explicit Q20 rejection below.
- Q17 modified: use a 180-second countdown, each participant can mark ready, start early if all participants are ready or the room is full, and start at countdown expiry even if some are not ready. Q22 subsequently accepts the minimum-two/reset and arrival rules below; do not retain 30 seconds as the default.
- Q18 accepted: before-start disconnects release the seat/reservation. During play, the match continues and the same account may reconnect to its seat, without a room-wide pause, a bot replacement or a new participant. Each game must provide a bounded inactivity/reconnect policy and finite ending; a disconnect does not automatically refund a started entry.
- Q19 accepted core intent: a platform-caused interrupted match receives a full entry refund with no commission. Q23 subsequently confirms preserving a valid saved final result and settling it once after a later crash. Never implement both prizes and a full entry refund for the same settlement decision. Complete storage loss remains a distinct backup/recovery case.
- Q20 modified: one admin initially, with an explicit admin role and "Google auth MFA". Q24 subsequently accepts simple Google Authenticator-compatible codes, without requiring Google federated sign-in. The user explicitly rejects admin audit history for now: no dedicated admin-change history, actor/old/new/reason trail, audit UI or equivalent feature under another name. Ordinary user registration stays as agreed.
- Q21 initially asked for a free off-VPS backup destination. The user subsequently simplified retention to one daily production copy under Q25 and explicitly chose the same VPS under Q26. Seven-day retention was not accepted and must not be implemented. The earlier 24-hour/four-hour recovery objectives were not established; no recovery promise after complete host/storage loss is possible from this local-only copy. Do not introduce a storage-provider prerequisite or create accounts.

## Round-five answers and accepted decisions

- Q22 accepted: the 180-second timer begins with at least two connected participants; with that minimum satisfied, all-ready or full-room events start immediately, and deadline expiry starts even with unready participants. New arrivals start unready and do not extend the clock; dropping below two resets it. Joining authorizes entry commitment under these disclosed rules; ready accelerates the start and is not the payment-consent boundary.
- Q23 accepted: preserve a valid saved final outcome and settle it once after a later application failure; refund interrupted matches without a valid saved final result, with no commission. Already-settled entries must not also be refunded. See ADR-0005.
- Q24 accepted with a simplicity/security condition: use the normal app account plus Authenticator-compatible codes for administrator access, without adding Google federated login. Recommend explicitly promoting the owner's verified account through an operator-only setup action and completing MFA before admin access; do not seed a password/secret or auto-promote the first public registrant. Security still requires implementation and verification of ordinary enrollment, role checks, rate limiting and recovery.
- Q25 changed retention: the user wants one retained production database backup refreshed daily, avoiding a history of copies on the small VPS. Q26 subsequently chooses local-only storage. Preserve the last successful copy until a checked replacement exists. One retained snapshot cannot recover an older state after unnoticed bad data replaces it.

## Final clarification and draft review

- Q26 accepted local-only storage: keep one retained production database backup inside the same VPS, refreshed daily, without cloud storage, another device, off-site recovery material or a retained daily history as initial-release prerequisites. Prepare/check a temporary candidate and replace the retained file on the same filesystem only after success; on failure preserve the previous copy. Temporary overlap is not retained history. Losing the VPS/storage loses the backup as well. See ADR-0006.

There are no remaining product clarification questions from the interview. The user approved the [architecture](../architecture/platform.md) and explicitly selected `to-spec`; that authorizes the configured issue publication after test-boundary confirmation. Keep game-specific decisions intentionally deferred, and do not automatically chain ticket decomposition or implementation.

## Specification handoff

- Approval source: the user said the draft was clean and ready to proceed, then explicitly invoked `mattpocock-skills:to-spec` and supplied its instructions.
- Specification: [local platform foundation](../specs/platform-foundation.md), published as [Build the simulation-only gaming platform foundation — issue #1](https://github.com/loldlm1/juegamuchachon/issues/1). It follows the seven-section skill template with 77 numbered user stories and no specific implementation file paths or code snippets. The added story makes staging-release approval before production explicit.
- Scope remains platform foundation, not the separately deferred first Juego or production payout policy. Deterministic internal adapters/fixtures exercise the platform contracts without becoming public gameplay or production winner overrides.
- Confirmed primary test boundary: authenticated HTTP/LiveView/Channel workflows backed by real PostgreSQL, with deterministic authoritative game/payment adapters and a controllable clock. Focused browser checks are confirmed. Operational checks cover staging deployment/local restore only until a staging release is user-approved and promotion is authorized.
- Confirmation source: the user explicitly answered yes to primary and browser boundaries, and yes to operations only on staging, deferring production until an approved staging version. No further confirmation is required for issue publication.
- Two independent read-only reviews checked initial scope/test-boundary fidelity, and a focused final review checked the staging gate. Findings were fixed: registration-time terms/18+ declarations, waiting-room-only readiness reset, no production test hooks for any role, payment-specific isolation and conditional production draining only after production exists.
- Final validation passed: seven required sections, 77 consecutive stories, 40,213 characters, no implementation paths/code fences, and whitespace/relative-link checks across 14 Markdown documents. No application tests have run because no application exists.
- Publication completed through the authenticated GitHub CLI after repository/label verification. Read-back confirmed issue #1 is open, has `ready-for-agent`, and its body matches the final local specification after line-ending normalization. The GitHub plugin remained unavailable in this session, so the working CLI fallback was used.

## Ticket decomposition handoff

- Approval source for this phase: after invoking `mattpocock-skills:to-tickets`, the user said the tickets and graph were approved and explicitly asked to create them. The skill's required breakdown approval is received; do not ask again for routine publication steps.
- Source [issue #1](https://github.com/loldlm1/juegamuchachon/issues/1) was fetched in full with comments. Its body matches the local 77-story specification; there are no comments or existing child issues to reconcile.
- Published [20-ticket index](../tickets/platform-foundation/README.md), approved source bodies and a [verified dependency/coverage manifest](../tickets/platform-foundation/manifest.json) map T01–T20 to canonical issues #2–#21. The local bodies preserve the approved draft Blocked by text; published bodies omit it in favor of native relationships. This is not a new local issue-tracker convention.
- No application exists to prefactor. T01 bootstraps the runnable Spanish/PostgreSQL catalog journey; later tickets each deliver a complete player/admin/operator behavior with its own focused tests. No horizontal schema/API/UI queues or blanket end-of-project testing ticket are proposed.
- Independent reviews checked every body and all 77 story mappings. Applied findings: T14 depends on running-match start behavior to prove unchanged running settings; T18 depends on the wallet schema for financial restore assertions; backup replacement failures, conditional bind mounts, TLS renewal, current resource checks, server tick/update timing and account-input limits are explicit.
- Validation passed: 20 tickets, 31 direct blocking edges, acyclic graph, no redundant direct edges, all 77 stories covered, every branch reaches T20, and initial frontier T01 only. All bodies match the issue template and contain no implementation paths/code snippets; the largest is 2,261 characters. Whitespace/relative-link checks passed across 35 Markdown documents.
- Publication used the installed CLI's native parent/blocking flags in dependency order, with a per-issue manifest journal and request reconciliation. All 20 child issues are open and labelled `ready-for-agent`; all 31 native blocker edges are present.
- Independent read-only verification confirmed exact approved body/title content, labels/state, native parent/blocker relationships, URLs/database IDs and recorded body hashes, with no duplicates or omissions. Parent #1 body/title/labels/state/comments exactly match the pre-publication snapshot; only native child relationships were added, with no summary comment or parent edit/closure.
- Initial frontier: [T01 / #2 — Spanish catalog](https://github.com/loldlm1/juegamuchachon/issues/2) only. All other children have open blockers. The manifest is marked published-and-verified.
- Implementation remains a separate later phase, using the global Matt/ECC routing. Staging is the only initial deployment/operational target, and production promotion still requires approval of the tested staging version and applicable authorization.

## Administration scope

The initial product has ordinary users and one admin role, with the owner as the only initial administrator. User-controlled fields cannot assign the admin role. The accepted MFA approach is the normal account plus Authenticator-compatible codes; no authentication library or external identity-provider integration has been selected.

Recommend explicitly promoting the owner's already verified account through an operator-only setup action, then completing MFA enrollment before admin access. Seed nonsecret role/configuration defaults if useful, but never an admin password or MFA secret, and never infer ownership from being the first public registrant. [Google documents Authenticator codes for supporting apps, including use without a Google Account](https://support.google.com/accounts/answer/1066447?hl=en); choosing Google federated sign-in would be a separate design.

Admin audit history is excluded at the user's explicit request. Keep the already accepted financial transactions, reservations/refunds, saved match outcomes, room-specific quoted rules and versioned terms acceptance because they are product state required to honor balances and consent, not an administrative change trail. Do not attach an actor/old/new/reason admin history under a different label. Ordinary operational error handling and health metrics are separate engineering concerns.

## Practice isolation boundary

The accepted boundary excludes practice simulation, bots, competitive room processes, game-channel subscriptions, entry reservations, settlement and authoritative results from the VPS. Normal page loads, authentication, static assets and any connected application shell still consume ordinary infrastructure resources. An already downloaded local practice session also cannot reliably be terminated remotely by disabling the game on the server.

For the first game, prefer a small practice integration contract with start, input, bounded view-state/completion/error messages, reset and dispose. Put CPU-heavy practice logic/bots in a dedicated worker where supported by the game, contain ordinary errors, terminate/reset unresponsive work and clean up on exit. A worker or a sandboxed document does not provide a universal hard CPU/memory quota or immunity from browser/device failure. Separate-origin/sandbox document boundaries should be evaluated when the actual game's needs are known; do not build an arbitrary third-party plugin framework for the first custom game.

Practice output is untrusted and never changes balances, competitive rankings, rooms or match results. Any integration messaging must validate message shape, size and instance identity, plus origin/source when crossing document origins.

Primary references: [WHATWG workers](https://html.spec.whatwg.org/multipage/workers.html#introduction), [worker termination](https://html.spec.whatwg.org/multipage/workers.html#terminate-a-worker), [WHATWG agent/process boundaries](https://html.spec.whatwg.org/multipage/webappapis.html#agents-and-agent-clusters), [Chromium process model](https://chromium.googlesource.com/chromium/src/+/main/docs/process_model_and_site_isolation.md).

## Economics boundary and deferred game design

Keep commission and prize distribution as distinct policies associated with published match rules. Any simulated prize calculation must conserve the pool, count the fee once and avoid treating a prize as profit. Do not select a winner-takes-all or ranked payout table before the first game is designed.

For illustration only, 12 entries of 100 test units create a pool of 1,200. A 15% fee leaves 1,020. Giving seven participants 140 each and five participants 8 each uses exactly 1,020: seven gain 40 each, five lose 92 each, and aggregate player net loss is the 180-unit fee. This is arithmetic, not a proposed payout table. With two participants and a positive fee, both cannot profit from the same pool; a guarantee that a strict majority profits in every 2–12-player match is therefore incompatible with that model without an external subsidy.

Whether broad profitability means a design aim, a per-match property for selected games, or a longer-term outcome remains deferred. Do not advertise guaranteed earnings.

## Proposed deployment approach

Shared-VPS operation, normally stopped staging, maintenance-window stress tests and one same-VPS daily backup are accepted. The technical arrangement below remains recommendations informed by that constraint, not deployed infrastructure:

- Build one immutable multi-stage Phoenix release image outside the VPS, then promote the same tested image digest from staging to production using runtime configuration. A shared image does not mean a shared application container.
- Run separate production/staging application containers with distinct hostnames, credentials, session/signing secrets and data. Keep Erlang nodes unclustered across environments.
- Consider one shared PostgreSQL server with separate databases and restricted non-superuser roles for each environment. This saves memory but does not isolate database CPU, I/O or failures.
- Use explicit per-service CPU/memory limits, small database pools and bounded rotating container logs. Numerical budgets must be measured with the actual release; a limit does not reserve hardware performance.
- Retain the current production release and two previous known-good rollback images locally, with a temporary candidate during deployment. Track exact image identities deliberately. Logs, stopped containers, build cache, database data/WAL and backups also need retention limits; image count alone does not bound disk consumption. Never treat database volumes as disposable image cache.
- Test database restoration separately and prefer migrations compatible with the preceding app release. Rolling back an image does not roll back the schema or restore data.
- The accepted backup policy is one private compressed production database dump on the same VPS, refreshed daily, in a persistent host directory outside the PostgreSQL data directory and its database-container volume, application image/container writable layer and public web paths. Bind-mount that directory separately if the backup job is containerized. Generate/check a bounded temporary candidate before same-filesystem atomic replacement, retain the previous file on failure and test restoration separately. Do not make cloud storage or off-VPS recovery material an initial-release prerequisite. The [off-site research](../research/free-offsite-backups.md) is archived for a possible future change; no backup job has been configured.
- For a normal deployment, stop admissions and let finite matches complete before stopping the application. Socket draining and Docker's stop grace are transport/process shutdown mechanisms, not a promise that matches survive a restart. Allow a brief deployment maintenance window rather than promising zero downtime on the initial host.
- Run load generation off the VPS. A high-load staging capacity run should receive production-equivalent resource limits; if production is later approved and deployed, pause/stop its play first. Initial staging acceptance must not activate production. A heavily capped smoke-test container is not representative of production capacity.

Primary documentation: [Phoenix releases](https://phoenix.hexdocs.pm/releases.html), [Compose service resource/shutdown settings](https://docs.docker.com/reference/compose-file/services/), [Compose project separation](https://docs.docker.com/compose/how-tos/project-name/), [Docker rotating local logs](https://docs.docker.com/engine/logging/drivers/local/), [Docker pruning behavior](https://docs.docker.com/engine/manage-resources/pruning), [PostgreSQL privileges](https://www.postgresql.org/docs/current/ddl-priv.html), [Ecto migrations](https://ecto-sql.hexdocs.pm/Ecto.Migration.html).

## Hostnames and read-only DNS evidence

The user's screenshot supplies `juegamuchachon.duckdns.org` for initial production and `juegamuchachon-staging.duckdns.org` for staging. At 2026-11-01 15:10 UTC, Google and Cloudflare DNS-over-HTTPS queries returned A=`82.39.186.45` for both names and no AAAA answer. Both environments therefore target the existing VPS; no DNS setting was changed by the agent.

Recommend one HTTPS reverse proxy routing by exact hostname to separate application containers. Caddy is a candidate with automatic certificate renewal. HTTP-01 validation for these explicit hostnames does not require a wildcard certificate or DuckDNS API token, but reachable validation ports and working authoritative DNS are prerequisites. Certificates were not requested and port/firewall readiness was not verified.

CAA lookup responses differed during inspection: Cloudflare returned an empty successful response for both names while Google returned SERVFAIL. This is a preflight item to recheck before certificate issuance, not proof of an outage or an instruction to replace the free domains. [Caddy HTTPS](https://caddyserver.com/docs/automatic-https), [Let's Encrypt challenge types](https://letsencrypt.org/docs/challenge-types/), [CAA troubleshooting](https://letsencrypt.org/docs/caa/).

The current Public Suffix List includes `duckdns.org`; do not rely on sharing cookies across these two hostnames. Keep host-only secure session cookies, environment-specific secrets/data and exact socket-origin allowlists. Protect staging separately from indexing rules. [Public Suffix List](https://publicsuffix.org/list/public_suffix_list.dat), [Phoenix socket configuration](https://phoenix.hexdocs.pm/Phoenix.Endpoint.html#socket/3-common-configuration).

## VPS inspection and capacity evidence

The user authorized read-only inspection of their proposed VPS. SSH succeeded using the existing local SSH configuration and known-host verification. No server configuration or installed software was changed, and no load or stress test was run.

Observed on 2026-11-01:

| Item | Observation |
| --- | --- |
| OS | Ubuntu 24.04.5 LTS, x86_64, kernel 6.8.0-51-generic |
| CPU | 3 exposed vCPUs; KVM presents an Intel Xeon E5-2690 v4 @ 2.60 GHz. Dedicated host CPU capacity is not established. |
| Memory | 3.8 GiB total; about 986 MiB used and 2.8 GiB available at inspection |
| Swap | 1 GiB, unused in the sample |
| Root filesystem | ext4, about 38 GiB total and 34 GiB available; sustained storage performance is not measured |
| Existing workload | A graphical desktop and remote-access services are running. Their resource usage can change. |
| CPU sample | A few seconds of `vmstat` showed approximately 95–98% idle and no sampled CPU steal; this is not sustained-load evidence. |
| Runtime availability | `elixir`, `erl`, `psql` and `docker` were not found on the inspected command PATH. |
| Network sample | Five ICMP probes from this workspace averaged 151.560 ms RTT with no loss in that five-packet sample. This is not a measurement from all Venezuelan players or of gameplay latency. |

The provider's actual uplink cap, transfer allowance, physical hosting region, sustained CPU allocation and storage latency remain unverified. A virtual NIC's reported link speed or IP geolocation would not establish those facts.

No game, application or database is running for this project, so no concurrent-player maximum has been verified. The earlier 50-active-player proposal is superseded by the accepted 24-active/50-connected workload. Simulation rate, snapshot rate and payload size must still be specified and measured. Practice is browser-local; browser rendering FPS and practice performance are independent of server player capacity.

Keep connected sockets and active competitive participants as separate workload counts. The accepted browser-local practice design has no server-controlled practice bots; measure its CPU/memory cost on target player devices and verify that it creates no competitive or financial activity. Spectators are deferred.

The later server capacity test should run its load generator off the VPS and exercise 24 active competitors plus 26 lobby users, including simultaneous match endings, settlement, reconnects and background work. Measure tick duration and scheduling delay, message queue growth, memory, CPU/steal, outbound traffic and database latency, then set admission limits with headroom. Check browser-local practice independently. Do not infer game capacity from idle-connection benchmarks.

## Research evidence

### Runtime and realtime

Verified on 2026-11-01: the current stable candidates are [Elixir 1.20.5](https://github.com/elixir-lang/elixir/releases/tag/v1.20.5), [Erlang/OTP 29.1.2](https://www.erlang.org/patches/OTP-29.1.2), and [Phoenix 1.8.16](https://github.com/phoenixframework/phoenix/releases/tag/v1.8.16). These are candidate versions, not a tested application dependency set. Recheck security releases when implementation begins. [Elixir compatibility](https://elixir.hexdocs.pm/compatibility-and-deprecations.html) and [Phoenix's tagged CI](https://github.com/phoenixframework/phoenix/blob/v1.8.16/.github/workflows/ci.yml) support compatibility of these major/minor lines.

[Phoenix Channels](https://phoenix.hexdocs.pm/channels.html) provide realtime messaging, with a channel process per client/topic rather than an authoritative process per room. Broadcast delivery does not provide durable financial events or replay. [Presence](https://phoenix.hexdocs.pm/Phoenix.Presence.html) is appropriate for online indicators, not authoritative seats or funds. [GenServer](https://elixir.hexdocs.pm/GenServer.html) and [DynamicSupervisor](https://elixir.hexdocs.pm/DynamicSupervisor.html) are candidates for session ownership and supervision; persistence, recovery and cross-node ownership require application design.

Browser FPS, simulation frequency, network round-trip time and end-to-end input latency are separate measurements. The user requests 2–12 players per room and an admin-editable room count starting at two, but no measured server capacity, tick rate, hosting region or latency guarantee has been established.

### Reference product

Read the public [Gusanía rules](https://juegagusania.com/reglas), including the anonymous rules configuration loaded by that page. Its rules describe money transfers on elimination, delayed departure from play, identity verification, human-only paid participation, bank-confirmed deposits, and bank withdrawals. These are observations about the reference product, not evidence that this platform may lawfully copy its business model or rules. Its published per-elimination commission model is different from a single end-of-match prize pool.

The public configuration observed on 2026-11-01 specifies a fixed Bs 500 entry, 15% commission on elimination transfers, a two-player starting minimum, 18:00–23:30 Venezuela-time availability, 3% bank-withdrawal commission and Bs 200 minimum bank withdrawal. These are reference-site observations, not proposed settings for this platform. The rules distinguish leaving play after a three-second delay from requesting a bank withdrawal; the platform needs separate terms and policies for those actions.

### Venezuela, payments and intellectual property

The CNC publishes an [online casino/bingo authorization register](https://www.cnc.gob.ve/casinos-y-bingos-online-con-autorizaciones/). That establishes an authorization regime exists; it does not classify this proposed multiplayer product or establish the exact applicable permit conditions. A Venezuelan legal assessment must consider the actual gameplay, chance, entry fees, pooled funds, prizes and commission.

Legal classification and payment-provider acceptance are separate prerequisites. For example, [PayPal's Venezuela policy](https://www.paypal.com/ve/legalhub/paypal/acceptableuse-full) requires prior approval for paid-entry prize games, including skill games; [Stripe's restrictions](https://stripe.com/legal/restricted-businesses) include monetary-prize video/mobile skill tournaments. No Venezuelan bank/provider acceptance for this exact collection, custody and payout model has been established.

Terms acceptance records consent and an adult checkbox records a declaration. Neither establishes the person's actual age, identity or ownership of a payout account. [NIST's identity-proofing overview](https://pages.nist.gov/800-63-4/sp800-63a/proofing/) distinguishes validated identity evidence from verifying that the applicant owns that identity; it is technical guidance, not Venezuelan law. No blanket requirement for a particular KYC product has been established for this project, and no exemption based on small scale or describing payments as a pot has been established either.

The [Venezuelan Copyright Law](https://www.wipo.int/wipolex/es/legislation/details/3989) distinguishes ownership of physical media from copyright and regulates reproduction, distribution and public communication. Emulation, an old release date or ownership of a cartridge/disc does not establish commercial platform distribution rights. Treat original games and separately licensed retro titles as different rights assessments, including assets and firmware.

## Architecture candidates, not decisions

- A modular Phoenix application and PostgreSQL, with explicit boundaries for identity, catalog, room admission, game execution, financial records, payment integration and administration. Dedicated admin audit history is excluded from the initial scope.
- LiveView for the surrounding product UI and a browser rendering engine for gameplay, with server-validated actions and server-decided outcomes.
- Independently supervised game sessions, supported by durable state/recovery and room ownership controls as required by the chosen game model.
- A durable balanced money ledger, atomic reservations, deduplicated operations and controlled asynchronous payment work. Game processes and browsers do not directly determine withdrawable balances.
- Versioned game/economic rules frozen for admitted play; scheduled availability changes and separate emergency handling.
- A payment adapter boundary with a mock that can exercise delayed, failed, duplicate and indeterminate outcomes. A mock must not give test balances a path into real funds or allow later conversion. Correct mock behavior alone does not prove a future provider integration is secure.
- Enforce platform-bot exclusion in server authorization and match admission. For third-party automation, use verified email, bounded inputs, per-account/session rate limits, a single active participation per account, risk-based challenges, game event evidence and human review. These controls reduce abuse but do not prove a participant is human or that one person has only one account. [OWASP bot-management guidance](https://cheatsheetseries.owasp.org/cheatsheets/Bot_Management_and_Anti-Automation_Cheat_Sheet.html)

## Historical planning handoff

The `to-tickets` phase produced the glossary, six accepted ADRs, approved architecture/specification and20 published/verified child tickets before implementation began. The execution record at the top of this document supersedes that planning-only phase. Game mechanics/prizes, real-money activation and production deployment remain deferred.
