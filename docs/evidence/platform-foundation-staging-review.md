# Platform foundation staging review

All twenty child tickets of specification #1 are implemented and accepted within the agreed scope, including the exact-artifact staging workload, assembled workflow and full isolated restore. External staging email delivery is deferred by the user's explicit amendment. Production approval has not been granted, and production is not deployed.

The [execution record](../plans/platform-architecture-discussion.md#execution-record) preserves the dependency graph, authorization and immutable review base `3f3ad7b532522ff11800c28d48037d950c4ed8f6`. Finished work is published on `spec/1-platform-foundation` in [PR #22](https://github.com/loldlm1/juegamuchachon/pull/22). The [acceptance ledger](platform-foundation.md#acceptance-ledger) records each ticket's checks. Parent and child issues have evidence updates and remain open for PR review/merge; the [publication receipt](platform-foundation-publication.json) records those updates.

## Application artifact

| Identity | Tested value |
| --- | --- |
| Staging origin | `https://juegamuchachon-staging.duckdns.org` |
| Image source revision | `22ad261a26278c2bc9e6b61342f44bb70c55a4b6` |
| Loaded OCI image ID | `sha256:e7c8a4856ca3a6e1cf41b33a12d5726a9dc0f8e16ee6d6a802a1d458e28a5e09` |
| OCI configuration digest | `sha256:b73a5579674956a07d416c3d22c0afb57f514806426698686b93a541104dced6` |
| Compressed archive SHA256 | `0d4e379752419a8fb98b0355f5b77ff712574faf3351c83f7121f2279a670f8b` |
| Schema fingerprint | `d6e365b1572b7f70515bc05023b2f3b0754304752331040ad2bf97ec7519eefd` (16 migrations) |
| Executable application floor | `1849c2d5c05f9e1fa82e2974ec02a5aea7127bd3`; subsequent changes affect operations, tests and documentation |

Deployment tools and proxy configuration are separately versioned outside the app image. Actual T17 acceptance binds release operator SHA256 `bc3e25f3fe90e01cc7410d75bf49473306f45249eb5fa5c421be135187e7d084` and gateway configuration SHA256 `9c619756df450938f3513fd4a56d863858b6429cc412fea181172a29f1a9518b`. Runtime keys, database credentials, staging access and certificates are private and are not included in this packet.

## Scope delivered

The foundation provides a Spanish catalog with one unavailable public game card, confirmed accounts with versioned terms and an adult declaration, free simulation balances, atomic room reservations, finite authoritative fixture play, reconnect, once-only settlement/refund, simulated payment reconciliation, browser-local practice, and owner administration with Authenticator MFA and recovery. Server authorization rejects the internal fixture in production for every role.

Balances are non-purchasable and nonredeemable test units. Real money, external payment providers, the actual game and its prize design, retro-game distribution/licensing, queues, spectators, documentary identity checks and dedicated administrator history remain outside this release. External staging email delivery was explicitly deferred by the user; isolated confirmation/recovery tests remain included.

## Verification

| Boundary | Actual evidence |
| --- | --- |
| Local application | 396/396 tests; 85.14% coverage against the unchanged 80% overall gate; compile warnings-as-errors and formatting pass |
| Local operations and acceptance tools | 68/68 operations, 38/38 native JavaScript and 25/25 Python harness checks; corrected 45-case release/compatibility coverage is 88% |
| Dependency checks | Hex reports no advisory/retired dependency; npm audit reports zero vulnerabilities in 70 dependencies |
| Staging HTTPS/isolation | Trusted public TLS, protected staging, secure host-only sessions, exact proxy trust, forged-header quotas and gateway error-log privacy pass |
| Release/drain/rollback | Actual A2→B→A2→B, canonical 90-second drain, newest account/MFA/payment data, original-identity replay, bounded image retention and scoped cleanup pass; [durable release receipt](platform-foundation-staging-release.json) |
| Final fixture workload | Accepted on exact B:40 sampled24+26 overlaps over82.394s, full host capture, two normal settlements and scoped cleanup; [numeric receipt](platform-foundation-staging-workload.json) and [compressed host capture](platform-foundation-staging-workload-host.jsonl.gz) |
| Assembled workflow and final artifact restore | Accepted across the preserved workflow and guarded continuation: accounts/MFA/recovery, room policy, original-session VM-crash recovery, payments, full pinned-B restore, source isolation and cleanup; [durable workflow receipt](platform-foundation-staging-workflow.json) |

Focused source, real PostgreSQL contention, browser and failure tests remain in the [detailed evidence](platform-foundation.md). Coverage percentages for the application and native operation/harness tools are recorded separately; an actual staging drill does not silently raise measured source coverage. Tool coverage gaps remain explicit, including the browser/SSH harness; the application meets its 80% overall gate.

The original T20 process retains its diagnosed premature GET-logout/console-error failure. Normal MFA and logout probes, a Chromium regression, pinned checkpoint hashes and a separate successful continuation complete the acceptance evidence; the original report was not relabeled successful. The app image and schema did not change. Host/container checks prove no app/DB publication or host listener; external TCP handshakes, including an unused control port, were inconclusive and do not establish external port closure.

## Operating assumptions and decision

The initial operator budget remains two rooms of up to twelve participants. The staging app, database and gateway use CPU/memory caps of 1 CPU/512 MiB, 0.5 CPU/384 MiB and 0.25 CPU/96 MiB respectively. The fixture uses a 100 ms tick, 200 ms snapshot interval, offered 5 Hz inputs, finite 90-second games and a 5-second inactivity policy. Those settings do not establish FPS, future real-game capacity or capacity for fifty simultaneous competitors.

Actual T19 evidence includes 40 sampled populations of 24 competitors plus 26 lobby connections over 82.394 seconds, with 3.130 input acknowledgements per player per second. App CPU averaged 35.37% of its one-CPU quota and sampled memory peaked at 170.16 MiB in the reviewed inner interval. These observations retain the current budget; they do not authorize higher capacity. Population observation spans, coalescing, WAN latency and incomplete generator-host monitoring are documented in the receipt.

Staging is normally stopped. Source app/database must be stopped while the isolated full restore uses this small host's budget. Backups retain one checked compressed database snapshot on the same VPS, with a bounded candidate and atomic replacement. Failures before replacement preserve the prior copy; a failure after rename reports durability uncertainty and may leave the new validated copy in place. This cannot recover complete host/storage loss or an older state overwritten by a later bad snapshot. Production's daily backup job remains dormant.

The owner's approval of this exact tested staging version and applicable promotion authorization are required before production. This packet grants neither. A subsequent user request authorizes publication of the integration branch, its PR and parent/child issue updates. Main merge, registry publication and production activation remain separate actions.

Final staging state: both modes closed, app/database stopped with exit code zero, gateway healthy, clone containers/storage removed, all six T20 accounts removed and original two users preserved. The retained private 57,563-byte backup is the exact restored B drill point, including the scoped dummy MFA/session/pending rows; later source cleanup is not in that snapshot. Its last attempted replacement intentionally failed with the DB stopped, while its last-success copy was preserved and restored successfully. Production's daily backup job remains dormant.
