# Issue63: independent game transport source acceptance

Accepted for Root's immutable build and subsequent actual-artifact verification. Parent46/61/63, draft PR60 and original review baseline `fca48744c6aab723843178d94300b40856eb6285` remain unchanged. Separate review branch `worker/spec63-merge-game-transport` starts at Root `4c88b264042c3a8f1dfc092a0ded51b863ceb7fa` and normally integrates authored game head `9284e378f52cf4e6a61e675c37773045e4bae7ca`, then docs-only correction `1c965653adde8a095fcb28f4c6d2c09cbdf7f879`. The policy authoring branch remains untouched by this review. Root owns canonical evidence, GitHub, credentials, build and target. No target/SSH/deployment, full793 suite, release build or broad five-case repeat was performed by this reviewer.

Before this record commit, the review normally integrates Root's frozen build source `85c0b72b288f631cc3cdedc0a6cfd52f328e42da`. Its application/test bytes are identical to the independently tested source hashes below; the additional accepted policy/docs do not change those inputs. Root builds that frozen revision separately and will merge this documentation after the build.

Frozen source checked before and after the independent runs:

| File | SHA256 |
| --- | --- |
| `lib/juegamuchachon_web/endpoint.ex` | `1c95294f87b2364faff31a3c73503d53d740e9779356373c067a21afe9281cdc` |
| Unchanged `lib/juegamuchachon_web/channels/game_socket.ex` | `d5e708a1271b1165f988b3e1dfc008eab541206a35aa5845dde1d5d2d025ecd2` |
| `test/e2e/game.spec.ts` | `3d58cea3a9854e3b20b588acc8b7efdf0135eb267499a2cc4355c6426892b815` |

Production changes only the `/game` websocket declaration by adding the installed `compress: true` option. `/live`, the4096 wire-frame bound, GameSocket's4096 inflated/reassembled-message guard before Phoenix JSON/channel dispatch, session/CSRF/exact origin authentication, one-channel bound, dependency/options, game assets/contracts/rules/game0.2.0 and all29 migration bytes remain unchanged. Installed Bandit source inflates/reassembles before calling GameSocket; its existing ratio/fragment bounds remain active. The dispatch guard is not a4KiB inflater-allocation guarantee. Compression adds per-connection CPU/memory work; existing resource caps and target acceptance are preserved.

Wire-test review: the raw helper is limited to owned loopback HTTP, five seconds,128KiB receive and64KiB frame/inflate buffers. It keeps cookies/CSRF/headers and bounded decoded states in memory; returned assertions do not disclose credentials or raw headers. Traces/screenshots/video are disabled. Only the test peer requests no-context parameters; production adds no context knobs. Simultaneous same-identity compressed/plain subscriptions compare exact JSON states at shared authoritative elapsed timestamps. The entropy fixture is decoded>4096, compressed<4096 and ratio<25, so single and fragmented close1009/zero text results specifically exercise the existing post-inflation guard, not merely the wire or ratio ceiling. Normal peers without negotiation remain supported.

Primary-attributed TDD: successful authenticated handshake without compression produced the intended `negotiated=false` versus expectedtrue RED in17.1seconds before the one-line fix. The primary reports all five browser cases GREEN in2.8minutes, native27GREEN18.1seconds and format/diff PASS. Its initial dependency mismatch was a separate setup failure. Those results were retained only in its tool transcript, not separate raw stdout. This evidence limitation prompted Root-authorized independent focused repetition; no independent RED or five-case replay is invented.

Fresh independent checks at frozen `1c96565`, using the approved matching Ecto3.14.3 cache and private local test environment without displaying values:

- `node node_modules/@playwright/test/cli.js test test/e2e/game.spec.ts --grep 'game transport negotiates|compressed and plain authenticated|fragmented gameplay'`, own database `juegamuchachon_e2e_spec63_transport_review`, loopback4021, `+S2:2 +A4`: **3/3 PASS**, exit0,126.982seconds. This covers negotiation/plain peer, exact decoded parity, old fragmentation and compressed single/fragmented oversize guards.
- `bin/mix-local test test/juegamuchachon_web/game_transport_test.exs test/juegamuchachon_web/game_integration_journey_test.exs test/juegamuchachon_web/game_diagnostics_test.exs --max-cases 4 --seed 63163 --no-color`, own partition `spec63_transport_review`, `+S4:4 +A4`: **27/27 PASS**,17.7seconds tests/42.834seconds wall, exit0.
- Normal drops of both owned review databases exit0; the owned server/browser/test jobs ended. Temporary module symlink and copied private environment were removed. Source scope/byte identity, migration identity and `git diff --check` PASS. No whole-suite coverage was remeasured; earlier a3's793/90.76% remains inherited evidence, not candidate coverage.

Private reproducible evidence: `/home/loldlm/.codex/tmp/juegamuchachon-spec46/issue63-game-independent/`, files0600/directory0700. Receipts bind commands, source hashes, head, environment scope, start/end, elapsed, exit and exact raw-log hash:

| File | SHA256 |
| --- | --- |
| `wire.log` | `1f3f617e3285636763e7d78c3b560c8584db32340e5bbaaf826f23db7b96401b` |
| `wire-receipt.json` | `0f331438a1711772b6b1da510e4cc9ba40d1d39c09e42807409123c04ad59d2b` |
| `native.log` | `aed4dcbce97f6d6b069102b33c2fc582ea4746d00f3d74c22026d2281889e035` |
| `native-receipt.json` | `e89734f2402d67fb6dd577d7c9d57cdf1bc2b56b0efeddcf8415b436f64ab058` |
| `cleanup-receipt.json` | `1c63b67962489805db6d76231597eb3545df7dd105620afde805cbda68872e3c` |

Measurement limits: the independent wire parity test uses the internal integration game. Separately verified primary metadata SHA `941a71b5189d7065144598c0cf1927b2b4ea8b54517e8498470d794804390f25` describes a locally generated initial12-player Snake0.2.0 frame:20926raw bytes,4268default-level fresh-context deflate bytes (20.40%), approximately0.948ms per frame in local Python/zlib. These are generated initial-state estimates, not captured target frames, target CPU, sustained delivery or capacity evidence. No raw generated payload was saved. Actual queued data motivated a pressure-reduction mitigation; neither compression configuration nor an initiating network cause is proved.

No source/security blocker remains. The old failed f1dd/bc/3097 runs retain their outcomes. No original attachment/response/sustained game/capture/financial/UI/replay/zero-unexpected-error gate is relaxed. Next required evidence is Root's newly built immutable artifact, exact a3/schema29 preservation/admission proof and fresh target acceptance; source acceptance alone does not establish readiness or authorize a final merge/release confirmation.
