## Problem Statement

Venezuelan players need a Spanish-language platform where they can discover Juegos, join fair competitive Salas, understand the Entrada and start conditions before participating, and trust that their participation and balances remain consistent through retries, disconnects and application failures. The owner needs to operate an extensible platform on an existing low-budget VPS, control capacity and availability, and validate the complete platform before considering real money.

The repository currently contains documentation and approved architectural decisions only. It has no Phoenix application, game, database schema, test suite or deployment. The immediate problem is to build and verify the platform foundation without inventing the separately deferred first game's mechanics or prize table, introducing live payments, or treating unmeasured infrastructure capacity as established.

## Solution

Build a modular Elixir/Phoenix application backed by PostgreSQL, with a Spanish interface and bolívar-denominated **Saldo de prueba** only. Both staging and the initial public production release use free, non-purchasable and nonredeemable balances, no real deposits or withdrawals, no prizes of economic value and no later conversion into real money.

Provide confirmed-email accounts, terms and adult declarations, a catalog with one custom-Juego card, configurable human-only competitive Salas, a server-authoritative Partida lifecycle, durable Entrada reservations and settlement, a replaceable simulated-payment adapter, browser-local Práctica integration, and a small administrator interface protected by role checks and Authenticator-compatible MFA.

Implement and validate the foundation on staging first, using immutable release images and the staging DuckDNS hostname on the existing VPS. Prepare environment-separated production configuration, but defer production deployment and production-side operational checks until the user approves the specific tested staging version and authorizes promotion. Design one private local production database backup, safely replaced daily, and verify its mechanics against staging or an isolated test database before production activation. The first Juego and its prize distribution remain separate design work: an unpublished integration must appear unavailable rather than pretending a playable game exists. Verify the foundation through controlled internal game fixtures and public-facing platform workflows.

## User Stories

1. As a player, I want the interface and all account, Sala, balance, error and maintenance messages in Spanish, so that I can understand the platform without another language.
2. As a player, I want amounts displayed consistently in bolívares and clearly identified as Saldo de prueba, so that I understand the units and their lack of monetary value.
3. As a player, I want a clear explanation that test balances cannot be purchased, redeemed, withdrawn as cash or converted later, so that I do not mistake simulation for real-money play.
4. As a player, I want to create an account with an email address, so that I can maintain my own participation and test balance.
5. As a player, I want to confirm my email before competitive participation, so that my account has a confirmed contact address.
6. As a player, I want registration to require acceptance of the current terms version and an explicit declaration that I am 18 or older, so that the platform records my declarations without claiming it verified my identity.
7. As a player, I want secure sign-in, sign-out and account-access recovery, so that I can use my account without exposing another player's data.
8. As a player, I want account actions and financial views restricted to their owner, so that another account cannot inspect or change my balance or participation.
9. As a player, I want to browse the initial custom Juego card in a catalog capable of representing future categories and Juegos, so that the platform can expand without a different account or wallet.
10. As a player, I want an unavailable or unpublished Juego to be labelled accurately, so that I am not invited into gameplay that has not been implemented or enabled.
11. As a player, I want competitive and Práctica availability shown independently, so that I know which supported mode I can currently use.
12. As a player, I want Práctica to launch only when the Juego has a compatible local integration, so that I can train without entering a competitive Sala.
13. As a player, I want Práctica bots and simulation to run on my device without wallet rewards or competitive activity, so that training does not consume competitive server-room capacity.
14. As a player, I want to stop or reset an ordinary Práctica error without losing my account session, so that a failed practice run is recoverable.
15. As a player, I want to see available Salas, occupancy, player limits and current phase, so that I can choose where to participate manually.
16. As a player, I want full or unavailable Salas to reject additional admission clearly, so that displayed capacity corresponds to actual admission rules.
17. As a player, I want to remain in the lobby when I cannot join, so that I can wait and choose another available Sala without an automatic queue or spectator mode.
18. As a player, I want to see the fixed Entrada, commission conditions and automatic-start rules before joining, so that I authorize the eventual commitment knowingly.
19. As a player, I want joining a waiting Sala to reserve my Entrada and seat together, so that neither is held without the other.
20. As a player, I want admission to reject insufficient available balance, so that I cannot commit the same funds to incompatible operations.
21. As a player, I want at most one waiting or running Participación competitiva per account, so that duplicate requests or browser tabs do not create multiple competitive entries.
22. As a player, I want my available and reserved balances shown separately, so that I understand what I can still use.
23. As a player, I want to mark myself Listo in a waiting Sala, so that the match can start sooner when everybody is prepared.
24. As a player, I want a 180-second countdown to begin once at least two participants are connected, so that the Sala has a clear waiting limit.
25. As a player, I want later arrivals to begin unready without extending that countdown, so that new joins cannot indefinitely postpone the start.
26. As a player, I want the countdown to reset if fewer than two participants remain, so that a competitive Partida never starts with one person alone.
27. As a player, I want the Sala to start immediately when at least two participants are all Listo, so that prepared participants need not wait for the timer.
28. As a player, I want a full Sala to start immediately, so that reaching capacity ends the waiting phase.
29. As a player, I want the match to start at countdown expiry with at least two participants even if some are unready, so that readiness is an acceleration signal rather than a requirement to start.
30. As a player, I want leaving or disconnecting before the match starts to release my seat and Reserva de entrada, so that waiting does not become an unintended committed entry.
31. As a player, I want the starting roster and all Entradas committed once, so that simultaneous ready, timer, join and leave actions cannot double-charge or partially start a match.
32. As a player, I want a started Partida to reject new participants and replacements, so that its roster and economic conditions remain stable.
33. As a player, I want to reconnect to my own seat during play, so that a connection loss does not silently create a new participation.
34. As a player, I want disconnects to follow the published Juego inactivity policy without pausing all opponents or substituting a bot, so that gameplay remains consistent for everyone.
35. As a player, I want competitive actions and results validated by the server, so that a forged browser message cannot select a winner or award a balance.
36. As a player, I want no platform-operated bots in competitive Salas, so that training bots do not compete for player entries.
37. As a player, I want a completed Partida's final outcome saved before settlement, so that its result survives an application restart.
38. As a player, I want a saved valid outcome settled once after recovery, so that a display or processing interruption does not erase the result or pay it twice.
39. As a player, I want a full Devolución de entrada with no house commission when a platform failure interrupts a Partida without a saved valid final outcome, so that the platform does not retain my entry for an uncompleted result.
40. As a player, I want a match to receive either its valid settlement or its void/refund outcome, so that recovery cannot apply contradictory financial effects.
41. As a player, I want the displayed Premio and Beneficio neto de una partida distinguished, so that receiving a prize is not presented as guaranteed profit.
42. As a player, I want the provisional commission counted once against the Bote, so that fees and prizes conserve the quoted pool.
43. As a player, I want to inspect my balance movements, so that reservations, commitments, simulated payments, prizes and refunds are understandable.
44. As a player, I want a clearly labelled free simulated recharge flow, so that I can exercise the platform without transferring actual money.
45. As a player, I want to exercise a clearly labelled simulated withdrawal flow, so that the financial workflow can be tested without a cash payout.
46. As a player, I want a simulated withdrawal to reserve available funds before processing, so that a concurrent entry or withdrawal cannot spend them again.
47. As a player, I want a confirmed simulated-payment failure to release its reservation, so that a failed operation does not leave funds permanently unavailable.
48. As a player, I want a timed-out simulated payment to remain pending reconciliation until its outcome is known, so that uncertainty does not cause duplicate effects or premature balance release.
49. As a player, I want retried or duplicated financial requests to return a consistent outcome, so that network retries cannot duplicate credit or debit.
50. As an owner, I want my verified account explicitly assigned the admin role, so that public registration cannot claim administration or promote the first registrant automatically.
51. As an administrator, I want Authenticator-compatible one-time codes after normal login, so that the administration interface has a second factor without requiring Google federated sign-in.
52. As an administrator, I want secure MFA enrollment and recovery codes, so that I can recover access without seeded secrets or bypassing the second factor through ordinary account recovery.
53. As an administrator, I want to edit the room-count setting starting from two, so that future measured growth does not require hardcoding new limits into the Juego.
54. As an administrator, I want capacity increases treated as configuration changes requiring operational validation, so that an editable number is not mistaken for proven VPS capacity.
55. As an administrator, I want competitive and Práctica availability controlled independently, so that I can stop new use of an affected mode.
56. As an administrator, I want changed entry amounts, fees and game rules applied to newly created Salas, so that waiting and active players retain the conditions shown when they joined.
57. As an administrator, I want capacity reductions or mode disablement to cancel affected waiting Salas and release reservations while running Partidas finish, so that ordinary maintenance does not eject current competitors.
58. As an administrator, I want a simple initial control panel without dedicated admin audit history, so that the initial scope stays small while financial and consent records remain correct.
59. As an operator, I want staging reached through its DuckDNS hostname over HTTPS and production configured for its separate hostname after approved promotion, so that the two environments are identifiable without prematurely deploying production.
60. As an operator, I want separate application instances, database access, secrets, sessions and socket-origin configuration for each environment, so that staging does not operate on production state.
61. As an operator, I want to build one immutable release image outside the VPS and promote the user-approved staging artifact when authorized, so that deployment does not require expensive builds on the host or silently select another version.
62. As an operator, I want only the current and two previous known-good release images retained, with bounded temporary deployment artifacts and logs, so that release management respects the small disk.
63. As an operator, I want staging stopped when unused and high-load tests scheduled in a test window, draining production first only if it has later been approved and deployed, so that initial testing does not require production to exist.
64. As an operator, I want ordinary deployments to drain active play before application shutdown, so that a process shutdown grace is not relied on to preserve a running match.
65. As an operator, I want rollback checked against database compatibility, so that selecting an earlier image does not incorrectly imply schema or data rollback.
66. As an operator, I want one private compressed production database backup on the same VPS refreshed daily once production is approved and deployed, so that I can recover surviving data without a cloud account or external storage prerequisite.
67. As an operator, I want the previous successful backup preserved until a temporary replacement passes checks, so that a failed job does not destroy the only retained copy.
68. As an operator, I want backup files outside the database-container volume and public application paths, so that container cleanup or web access does not treat them as disposable or public files.
69. As an operator, I want staging-only backup failure checks, last-success information and a full isolated restoration drill before production approval, so that a scheduled job is not mistaken for demonstrated recovery or a reason to touch production data.
70. As an operator, I want the single-copy policy's host-loss and historical-recovery limitations documented, so that it is not presented as high availability or a guaranteed recovery SLA.
71. As a game integrator, I want a bounded contract for inputs, authoritative state, terminal outcomes and local Práctica, so that future Juegos reuse the platform without editing wallet balances directly.
72. As a game integrator, I want publication blocked until the Juego supplies its required finite ending, inactivity rules and valid payout policy, so that the platform does not expose incomplete competitive behavior.
73. As a maintainer, I want a deterministic internal integration harness, so that admission, readiness, recovery and settlement can be verified before the separately designed first Juego exists.
74. As a maintainer, I want race, retry and failure tests through supported platform workflows, so that correctness does not depend on implementation-specific process layouts.
75. As an operator, I want a reproducible 24-active-plus-26-lobby load scenario driven from another machine, so that the agreed workload can be measured without consuming the VPS as its own load generator.
76. As an owner, I want platform/harness measurements distinguished from eventual real-game capacity, so that neither connection counts nor simulated fixtures become unsupported performance claims.
77. As an owner, I want to review and approve an identifiable staging release and its verification evidence before production promotion, so that production deployment is a separate controlled decision rather than an automatic consequence of passing tests.

## Implementation Decisions

### Scope, vocabulary and platform shape

- Honor ADR-0001 through ADR-0006: browser rendering, finite Partidas, strictly nonredeemable simulation balances, browser-local Práctica, saved-outcome recovery with unfinished-match refunds, and one daily local backup. Use the glossary's distinctions between Juego, Sala, Partida, Entrada, Bote, Premio, Reserva de entrada and Beneficio neto de una partida.
- Keep one modular Phoenix application and PostgreSQL on the existing VPS. Separate Accounts, Catalog, Admission, Game Execution, Balances/Settlement, Payment Simulation and Administration by responsibility; do not introduce a fleet of services or a generic arbitrary-code game plugin system.
- Use supported stable Elixir/Phoenix/Erlang releases with current security patches and verified dependency compatibility when scaffolding. The architecture's recorded candidate versions are research evidence, not a requirement to deploy an outdated patch or a claim that this application has already tested them. Select a supported PostgreSQL version compatible with the eventual application dependencies.
- Use LiveView for surrounding product workflows, Channels for authenticated gameplay transport and independently supervised authoritative game sessions. A connected channel is not the room owner; Presence is not authoritative for seats, funds or outcomes. Keep the simulation tick path independent of ordinary database writes except at required durable boundaries.
- The initial catalog exposes one custom-Juego card. Until the separately designed integration is complete and published, show its true unavailable state and reject gameplay admission. Represent future categories and game/mode configuration without supplying commercial retro games or claiming distribution rights.
- A deterministic internal game adapter and explicit payout fixtures may exercise the foundation in isolated automated/staging tests through the normal authoritative contracts. They are test support, not the public first Juego, a selected production prize policy or a winner/award override. Test fixtures and hooks must be unavailable in production for every role, including administrators; do not add a public or admin operation that selects outcomes or awards balances.

### Accounts, administration and trust boundaries

- Registration must require versioned terms acceptance and an explicit 18+ declaration. Require an authenticated, email-confirmed account for platform-launched play and competitive workflows. These are declarations and contact confirmation, not verified age, identity or payout-beneficiary ownership. Do not collect identity documents for this release.
- Enforce ownership and authorization on backend HTTP, LiveView and Channel actions. Reject malformed, oversized, unauthorized, duplicate and out-of-phase commands without trusting client-selected identities, balances, winners or participation state. Use bounded commands and appropriate input/session limits.
- Provide ordinary user accounts and one admin role, with the owner the only initial administrator. Promote a verified account through an explicit operator-only setup action; never seed passwords or MFA secrets, accept public role fields, or promote the first registrant automatically.
- Use ordinary app login plus Authenticator-compatible one-time codes for administration. Protect enrollment, verification, role checks and recovery, including rate limiting and recovery-code handling. Do not add Google federated sign-in as a dependency or treat ordinary account recovery as an admin-MFA bypass.
- Exclude dedicated administrative change history, actor/old/new/reason audit trails and an audit UI. Preserve financial movements, quoted room settings, saved match outcomes and terms acceptance for their functional purposes; do not add an administrative trail under another label. Operational health/error information remains separate from the excluded feature.
- Never admit platform practice bots to competitive Salas. Reduce third-party automation through backend authority and bounded account/session behavior without claiming that one account proves one person or that every external participant is guaranteed human.

### Catalog, capacity and quoted room configuration

- Configure two competitive Salas initially, each with a supported range of 2–12 participants. Make room count admin-editable, with backend validation and operational capacity checks before increases. Do not hardcode a two-room game engine or treat a greater configured limit as measured capacity.
- Admission is manual. Full/unavailable Salas reject new participation; excess visitors remain in the lobby. No initial automatic queue, spectator mode or replacement-player admission is required.
- Snapshot the entry amount, fee conditions, game/rule version and automatic-start policy offered for a Sala before taking any player's reservation. Later changes affect newly created Salas only, not existing waiting offers or running matches.
- Competitive and Práctica availability are independent. Reducing capacity or disabling a competitive mode rejects new affected admissions, cancels excess waiting Salas with reservation releases and lets running Partidas complete under their quoted settings. Disabling Práctica stops new platform launches; already downloaded local execution cannot be reliably revoked.

### Authoritative admission, readiness and lifecycle

- Joining a waiting Sala reserves both seat and Entrada through one consistent backend outcome. Enforce sufficient available balance, room capacity and one waiting/running Participación competitiva per account under concurrent requests, including multiple browser tabs and financial operations.
- Each new admission or re-admission to a waiting Sala begins unready. A running-match reconnect preserves the existing participation and is not a fresh admission/readiness transition. Start the 180-second countdown when at least two participants are connected. Further waiting-room joins do not extend the deadline; dropping below two resets it.
- Every start trigger requires at least two participants. Start immediately if all are Listo or the Sala is full; otherwise start at expiry even with unready participants. The displayed Join conditions authorize eventual commitment under these triggers; marking Listo is not a separate financial-consent requirement.
- Starting atomically freezes the roster and commits each Entrada once. Race resolution must prevent duplicate commitments, admission after the transition, capacity overflow, partial starts or a leaving account being inconsistently charged. Exact locking and event mechanics are implementation choices subject to these observable guarantees.
- Before-start departure, disconnect or cancellation releases the reservation and seat. During play, the Partida continues; only the same account may reconnect to its existing participation. Do not pause every opponent, add a bot/replacement or refund a committed Entrada merely because its participant disconnected.
- The eventual game contract must provide bounded input/state processing, an authoritative terminal outcome, finite completion and an explicit inactivity/reconnect policy. Define those gameplay-specific consequences when the first Juego is designed rather than inventing them in the foundation.
- Persist a valid final outcome durably before applying its settlement. With recoverable database state, a saved outcome completes settlement once after an application failure; unfinished Partidas without such an outcome are voided, with full Devolución de entrada and no commission. Do not resume partly played matches initially or combine normal prize settlement with a refund for the same outcome.

### Exact balances and simulated payments

- Both environments operate exclusively on free Saldo de prueba. Exclude actual bank transfers, manual cash deposits, real payouts, cash-equivalent prizes and later conversion of existing test balances. Clearly label every recharge/withdrawal simulation.
- Model exact amounts with a single defined precision and deterministic rounding/conservation rules. Distinguish available funds, reservations and committed entries; maintain durable balanced movements and operation identifiers. Database-backed constraints/transactions must protect correctness beyond any in-memory process.
- The provisional simulation baseline takes 15% once from the Bote of a successfully completed Partida and leaves 85% for the Juego's prize distribution. Final economics and the actual distribution remain deferred. Use explicit non-production payout fixtures for integration tests; do not silently choose winner-takes-all or promise participant profitability.
- Deduplicate admission, commitment, recharge, withdrawal, settlement and refund effects. Multiple retries of one operation must converge on one state; genuinely different concurrent operations cannot spend the same available funds.
- Simulated withdrawals reserve available funds before asynchronous processing. Confirmed failure releases the hold; timeout or uncertain completion remains pending reconciliation. Retry/reconcile using the same operation identity rather than sending a potentially duplicated effect under a fresh identity.
- Put provider-specific behavior behind a constrained payment interface. The mock must exercise success, delayed success, failure, duplicates, timeout, late completion and reconciliation without contacting a real payment service. Account recovery, room failure and provider uncertainty must not become blanket balance-credit paths.
- Only trusted game execution supplies terminal outcomes. Validate them against the frozen roster and quoted rule/payout contract before balance effects. Práctica and browser-supplied score/winner claims cannot mutate competitive results, rankings or balances.

### Browser-local Práctica

- Provide an integration contract for local start, input, bounded view state/completion/error, reset and cleanup. The first Juego supplies its actual browser practice mode later; foundation verification may use an internal fixture without presenting it as a public game.
- Keep bots and practice simulation on the player's device with no server simulation, competitive room process/game subscription, Entrada reservation or settlement. Normal page/authentication/asset traffic and any surrounding application connection still consume ordinary infrastructure resources.
- Contain ordinary errors and clean up work on exit/reset, using a worker or suitable isolation when supported by the actual integration. Validate any cross-document messages. Do not promise portable hard browser CPU/memory quotas, immunity from all device failures or remote revocation of downloaded code.

### VPS, environments, releases and recovery

- Use the existing VPS; its observed baseline is three exposed virtual CPUs, 3.8 GiB RAM and approximately 34 GiB free disk at inspection. These are historical observations, not reserved resources or a demonstrated player maximum. No hosting upgrade or paid external storage is a prerequisite for this release.
- Staging uses juegamuchachon-staging.duckdns.org; the future approved production release uses juegamuchachon.duckdns.org. Deploy and perform initial operational acceptance only on staging. Prepare environment-separated production configuration, but do not activate production applications, routing, jobs, migrations, data changes or operational drills before approval of the specific staging release and authorization to promote it. Passing tests or applying `ready-for-agent` is not production approval.
- Keep application instances, database access, session secrets/cookies, backup destinations and socket-origin allowlists distinct by environment. One shared PostgreSQL server with restricted separate databases/roles is acceptable within the shared-host constraint. Before production exists, prove separation with configuration/integration checks and isolated test instances rather than provisioning live production merely to test isolation.
- Use an appropriate HTTPS reverse proxy, with Caddy a documented candidate rather than an already configured service. Recheck DNS/CAA and reachable validation ports and verify actual certificate issuance/renewal at deployment. Do not infer HTTPS readiness from the earlier successful A-record lookup or require replacement domains merely because an earlier resolver returned a CAA error.
- Build a small immutable release image outside the VPS, identify the tested staging image digest and provide its verification evidence for user review. Promote that same artifact into production only when the user's approval and authorization apply to it. Retain the current deployed release and up to two previous known-good release images as they become available, with bounded temporary candidates, container logs and build cache. Preserve database, certificate and backup storage during cleanup.
- Keep staging stopped when unused. Run high-load tests from another machine during a maintenance/test window; while production is deferred, no production service needs to be started or exercised. Once production is later approved, close its admissions and let running Partidas finish before shared-host stress tests. Give staging the intended production-equivalent limits during tests; container caps do not remove shared CPU, memory or disk contention.
- Drain running play before normal application shutdown and accept a brief maintenance interruption. Use adequate process shutdown grace after draining. Prefer database changes compatible with the preceding application release; image rollback does not imply schema/data rollback.
- Design one consistent compressed production database backup daily on the same VPS, activated only with approved production deployment. Validate the same mechanics initially using staging or an isolated fixture database and a separate staging backup destination; do not read, replace or restore production data/backups for preapproval testing. Keep each retained file in a private persistent host directory outside its database-container volume/data directory, application image/writable layer and public web paths; mount that directory separately if the backup job is containerized.
- Create/check a bounded temporary candidate on the same backup filesystem before atomically replacing the retained file. Preserve the previous successful copy on failure, prevent overlapping jobs, surface failures/last success and allow temporary old-plus-candidate space without retaining daily history. Perform a full isolated restore, including required database roles/extensions and application compatibility.
- The local-only copy shares host/storage failure risk and has no older restore point after replacement. Do not impose a cloud account, off-site key/device, seven-copy policy, guaranteed 24-hour loss bound, four-hour restoration SLA or recovery promise for total VPS/storage loss.

## Testing Decisions

### Confirmed test boundaries

- **Primary boundary: authenticated public platform workflows.** Drive the HTTP/LiveView/Channel entry points as ordinary player/admin accounts, backed by real PostgreSQL. Exercise account eligibility, published room offers, joins/readiness, reconnects, final balance/result views and simulated-payment status. A controlled authoritative game adapter, payment adapter and controllable clock supply reproducible inputs behind the normal contracts; do not build a test around a GenServer's internal state layout.
- **Browser boundary where behavior genuinely lives in the browser.** Cover representative account/admin-MFA journeys, lobby/readiness rendering, Spanish amount/message presentation and a local Práctica fixture's start/reset/error/cleanup. Assert that practice creates no competitive or financial effects, while allowing expected page/authentication/asset traffic.
- **Operator boundary for external behavior, staging only initially.** Verify staging HTTPS, configuration/environment separation, maintenance draining, image/database compatibility, bounded storage and full local-backup restoration using staging or isolated test data. Defer production deployment and production-side checks until a specific staging release is user-approved and promotion is authorized. These checks cannot be proved by pretending a process-level unit test is a deployment or successful restore.

The user confirmed the primary and browser boundaries and confirmed operational checks with the staging-only restriction above. The repository has no existing application or test prior art to reuse; these are agreed future boundaries, not discovered APIs or tests already executed. Keep most coverage at the primary public workflow boundary, using smaller focused tests only when they provide meaningful edge-case or invariant evidence.

### Observable verification requirements

- Test externally observable behavior and durable invariants, including negative/unauthorized paths. Avoid tests that merely duplicate implementation logic, rely on process names/message ordering or count internal functions.
- Exercise concurrent joins, withdrawals and starts against PostgreSQL: capacity cannot be exceeded, one account cannot acquire multiple competitive participations, insufficient funds cannot be reserved, balances cannot be double-spent and repeated requests cannot multiply effects.
- Cover every readiness transition: minimum two, initial 180-second timer, all-ready/full/expiry triggers, unready starts on expiry, late arrivals without extension, reset below two, leave/disconnect and join/start/leave races. Use a controllable clock rather than slow wall-clock sleeps.
- Inject application failures before final-outcome persistence, after persistence and around settlement. Assert either full refund/no fee or exactly-once valid settlement, never both; exercise repeated recovery and previously settled outcomes.
- Cover mocked payment success, definitive failure, pending/timeout, duplicate and late completion, identity-preserving retries and reconciliation, including concurrent operations on the same available balance.
- Verify owner-only views/actions, registration-time terms/18+ declarations, confirmed-email play gates, public role-field rejection, admin role plus MFA requirements, enrollment/recovery, rate limiting and environment isolation. Confirm no real payment service is contacted and test fixtures/hooks are unavailable in production for every role. Assert there is no public/admin winner or award override; controlled outcomes must come through the authoritative adapter contract. Automated tests use isolated mail delivery rather than contacting actual player inboxes; later operational checks may verify the selected real mail/TLS services.
- Verify future-room-only configuration changes, quoted waiting-room conditions, capacity reductions, mode disablement, reservation release and running-match draining. Dedicated admin audit history must remain absent while required financial/consent state is preserved.
- Use explicit internal game/practice/payout fixtures to demonstrate the integration contracts. Do not implement the real game's mechanics or production payout policy to make these tests pass.
- In staging or an isolated test database only, validate that backup generation/check/replacement failure paths preserve the prior valid file, temporary overlap is bounded, paths/permissions are private and separate from the database volume, and restoration succeeds into an isolated database. Do not use or modify production data/backups to satisfy initial acceptance. A listing/checksum alone is insufficient recovery evidence.
- Provide a reproducible off-host workload of 24 competing fixture clients plus 26 lobby clients. Measure server update/tick processing where applicable, queue growth, CPU/steal, memory, network and PostgreSQL latency, including reconnects and simultaneous endings. Record fixture parameters and results. A transport/internal-adapter baseline is not acceptance evidence for the later real game's capacity; rerun with that representative game before claiming it supports this workload.
- Use the actual chosen toolchain for build/type/lint checks and meaningful automated coverage, applying the project's 80%+ target where coverage is supported and reporting measured gaps honestly. Security and deployment results must describe what was actually checked; no application checks have run at specification time.

## Out of Scope

- Real deposits, manual bank-transfer acceptance, real withdrawals, redeemable/cash-equivalent prizes and conversion of existing test balances into actual money.
- Real payment-provider onboarding/integration, cash-launch activation, identity-document collection/KYC and resolving future real-money licensing or regulatory eligibility.
- The actual first Juego's mechanics, playable production integration, inactivity consequences, final fee decision and prize distribution. An internal contract fixture is not permission to invent these product decisions.
- Commercial N64/PS1 ROMs, firmware, artwork/music or other unlicensed game content; no retro-title rights are established by this specification.
- Additional public Juegos, enabling more competitive rooms without capacity validation, automatic queues, live spectators, persistent-world cash-out gameplay and resumption of partially played matches.
- Platform-operated bots in competitive matches, client practice rewards, guaranteed identification of every external bot, guaranteed player earnings, or a claim that one account proves one person.
- Google federated sign-in as an MFA prerequisite, automatic first-user administration, seeded passwords/MFA secrets and dedicated administrative audit history under any label.
- Microservice decomposition, arbitrary third-party executable plugins, cloud video streaming, mandatory external storage, off-site backup accounts/devices, retained daily backup history, high availability or zero-downtime promises.
- Production deployment, activation, live production migrations/data changes, production backup jobs and production-side operational testing before the user approves a specific staging release and authorizes its promotion. Production configuration and an eventual production backup design are preparation, not permission to activate them.
- A claimed 50-active-player capacity, verified real-game capacity before the game exists, unconditional host-loss recovery, a guaranteed recovery SLA, or treating image rollback as data rollback.
- Committing/pushing application changes, provisioning services, changing DNS or deploying solely because the specification is published; those actions require their applicable user authorization.

## Further Notes

- The owner approved the architecture, explicitly invoked `mattpocock-skills:to-spec` and confirmed the test boundaries, restricting initial operational acceptance to staging and deferring production until an approved staging version. Preserve these decisions without restarting the requirements interview.
- Publish this specification to the configured GitHub issue tracker with `ready-for-agent`. Ticket decomposition and implementation are separate, explicitly selected next phases; do not automatically invoke another user-invoked entry skill. The issue label is not approval to deploy production.
- Apply the existing global routing: Matt's skills for discussion/specification/planning, ECC for implementation, debugging, testing, review, security and verification, with explicit user skill requests taking precedence and one implementation/TDD workflow at a time.
- Operational prerequisites such as actual mail delivery, image registry/CI access, DNS/TLS validation and deployment secrets must be resolved concretely during the relevant implementation/deployment tasks, without silently selecting a paid service or reopening the approved product scope.
- The backup is intentionally local-only under the budget constraint. The architecture's previous off-site research is historical and must not become an implementation blocker. This specification does not establish compliance or security readiness for a future cash release.
