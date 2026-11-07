# #109 — integrated backend and contributor handoff

Scope follows the [current owner amendment](../../plans/backend-only-phaser-amendment.md): retain implemented backend mechanics/contracts and finish the future-client handoff. The owner retired legacy step/envelope qualification and Q9 comparative-speed proof rather than transferring either as required follow-up. Historical failures remain attributed history, not PASS. The retained mechanical baseline is 500 ms/point, ordinary90/boost150 and `coil-radius-v1`, without an optimal-fairness claim. [Next discussions](next-discussions.md) separates Phaser, design binding, framework-specific diagnostics and later combined acceptance.

## Source and behavior

Worker `worker/spec97-final-handoff` began at `e70c340e07ac3aaa287d2ed17a9b4634ec3b163b` and incorporated coordinator documentation tip `b02e642` before handoff. Immutable original review baseline remains `e3fbde0dcb579cf3cadfff2155c006240542526c`. Only the selection journey test and handoff/disposition/this receipt change; application, configuration, assets, dependencies, migrations and launchers remain byte-identical to the full-backend-covered source.

`SnakeSelectionJourneyTest` now connects ordinary discovery, independently authorized admission/repeated original operation, named waiting roster/start and saved0.5.2 conditions to actual Channel input, earned mass/Impulso, the finite durable outcome and once-only settlement. It mounts the pending result before settlement, validates public participant prize/net against the saved receipt and actual ledger credit, pages all own movements through the UI, retains the older page during independently fresh pending-withdrawal reads and checks exact current funds. Weekly/daily/Historico reads include that genuine result, full eligible population and the requesting account's exact signed net. Foreign continuation/result requests fail closed; result/wallet/ranking consultation and repeated settlement preserve all wallet/operation/ledger facts. No winner, financial outcome or ledger row is inserted directly. Fifty ordinary one-chapita service commands establish older history beside ordinary HTTP funding/admission commands.

The test uses the existing controlled monotonic clock, aligned wall-clock cutoff and seeded earned-food seam. This proves persisted behavior and finality, not native duration, capacity, fairness, rendering or physical acceptance.

## Actual verification

Execution: local PostgreSQL127.0.0.1:55476, isolated `juegamuchachon_test_spec97_handoff`, `ERL_FLAGS='+S 4:4'`, Elixir1.20.5/OTP28, Node24.16.0 and installed locked npm dependencies. `bin/mix-local` consumes private local credentials without printing them. No browser/game renderer, external service or staging identity was used.

The ECC test-first cycle characterized existing behavior: **the new complete journey passed its first execution** (1passed/6 intentional name-filter exclusions,10.1s,seed109109). There was no intended RED or production fix; manufacturing a failure would misstate evidence. The cold worker compiled160application files and built its local private practice-worker asset. A subsequent assertion-only refinement adds exhaustive own-page IDs and the exact available-balance comparison; its final seven-case rerun is recorded below.

All PG commands used the explicit environment above and `--seed 109109 --max-cases 1`. Private0600logs retain actual output:

| Check | Actual result and source attribution |
| --- | --- |
| `bin/mix-local test test/juegamuchachon_web/snake_selection_journey_test.exs --name-pattern 'current Culebreo handoff'` | 1passed,6intentional exclusions,10.1s; first test revision, no production changes. |
| Handoff game command: selection + finite-stop + finite-close-wire files | 12/12PASS,32.2s; initial journey revision before the two additional wallet assertions. Other selected files remain unchanged. |
| Handoff reader command: roster + weekly-ranking + wallet-activity + participant-standings files | 46/46PASS,100.1s. Includes persisted failure/recovery/privacy and signed-net/cutoff/financial examples; these are functional query specimens, not capacity proof. |
| Handoff pure command: transport, practice protocol/worker and steering/coiling/feedback parity files | 30/30PASS,6.972s. Pure mechanics/transport only; no renderer. |
| Final selection file, `--warnings-as-errors` | 7/7PASS,24.5s; final test including exhaustive own-page IDs and exact available balance, no exclusions beyond absent legacy tags. |
| Direct document/source validation | 170stories exactly once, all30capabilities; all11canonical design families individually map their state groups to current behavior or retained presentation examples. Three preserved roster examples have coherent counts/own marker and allowlisted rows; no credential/private-operation fields appear. 255local link/anchor targets PASS; unchanged production/dependency/launcher/migration diff, global format and diff checks PASS. |

Full895/895 backend tests and91.54%line coverage belong to the earlier passing-only [backend boundary receipt](issue-107-backend-only-tests.md), whose production sources are unchanged. This tests/docs-only addition does not invent a consolidated896-case run or new overall coverage total. No new production coverage gap is introduced; the three explicit frozen `legacy_canvas` pixel exclusions remain separately available. The original historical client coverage remains attributed to its original source.

## Contributor usability and limits

[Backend handoff](backend-handoff.md) gives actual actor/authorization, fields/units, events/freshness/recovery, saved-version compatibility and executable targets. Its eleven-family table reconciles the individual canonical design-state groups in `design/identity/INTEGRATION.md`; layout/async/art/input examples remain presentation where the actual backend has no corresponding API or lifecycle. [Disposition](backend-disposition.md) exhaustively retains all170stories/30capabilities and owner-retired versus delivered/deferred meanings. The public roster JSON remains the original actual sandbox export, validated without rerunning its writer against an arbitrary database; its replay retains the exact original owned-partition guard.

The coordinator owns independent final review, local acceptance, original issue closure and the separately authorized squash merge. Future Phaser implementation, full visual integration, combined frontend/backend staging and physical devices remain later work. No deployment, SMTP/provider activation, external release or credential operation follows from this handoff.

Private output SHA256 identities (logs remain outside Git):

| Run | SHA256 |
| --- | --- |
| Initial integrated case | `e7c77a9df80d0bf118087f56f2d2ee9a83b66494fad80847f0ca7692ec9ddd32` |
| Game/lifecycle replay | `a046b0223b27c3357958bead815fb95f29177d02e8acf86825ad7a4abcedbfeb` |
| Reader replay | `873599ce9c704f8c45a091306e8fdaeaa74a1a6ed6a74ca93db521f440fe3fe9` |
| Pure replay | `2f7ec5be29d284ad25bfc1e9616ee520ca856388a9117490d0c97c2ef692e142` |
| Final selection file | `7f8eb2cb6fefb1dcf3be0da1a8962d657136463da0dcfa2d87592e21682fe8c8` |

Validated preserved roster example SHA256: `42261d26628b0b366356f74283817e0a1229dd7cc3f6c80b583964cae8f8574f`.
