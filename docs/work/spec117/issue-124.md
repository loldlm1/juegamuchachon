# T07 / #124 — Rebulú recovery and settled rankings

Implementation on `worker/spec117-issue124`, based on accepted T06 `6445c0a9ff093215ae4ca588feae3fd91dc7b287`, then fast-forwarded to current integration `688aaab0124690aeb0e019b92f51c51355e8d8f9`. Original immutable review baseline remains `fd99041df35790d87107f0240b1e9cd1f1a6a899`. Selected scope is the [nine-criterion ticket](../../tickets/pixi-puzzle-game-adaptations/07-rebulu-recovery-rankings.md); [specification](../../specs/pixi-puzzle-game-adaptations.md), [ranking map](ranking-scope-map.md) and [recovery/clock map](recovery-ui-map.md) remain authoritative. The coordinator owns shared status and PR129; this receipt does not close an issue or unlock T08 by itself.

## Behavior and boundaries

- The real HTTP/LiveView/Channel journey starts two actual Rebulú participants, accepts a legal own-board action, drops every room/game connection, advances controlled server time and returns through the same room's normal game link. It compares the complete own board (including its stored powers), points, sequence, standings/own marker, immutable participation/seat/commitment and original runtime start. No new Entrada or restart occurs.
- A durable result survives runtime loss and recovery, remains points-only with unknown prize/net while pending, then settles once. The independently expected duel is a 200-chapita Bote, 30-chapita commission, 120/50 prizes and +20/−50 net; repeated save/recovery/settlement/result refresh cannot credit twice. A separate actual no-result interruption returns each complete 100 Entrada, no commission or award, and contributes nothing to Rebulú rankings.
- `/ranking` and the existing two/three-argument API retain Culebreo defaults. The explicit allowlist accepts only `snake-primitive` and `rebulu`; selected game flows through the parameterized single PostgreSQL statement, saved-contract/outcome eligibility, receipt validation, output, titles, selectors and period/history links. No atom creation, future-game placeholder, per-player wallet query or new financial mutation is introduced.
- Public leaders still follow the complete signed sum, positive-only filtering, ties and ten-row limit. Authenticated private own zero/loss/outside-ten data uses the same complete selection. Cache identity now includes game, period, canonical day and owner; changed-game/changed-owner failures clear the prior complete bundle. A failed same-scope read remains labeled stale and can recover. Unknown games require explicit game selection and cannot silently switch through period links.
- Supported saved public-game result views remain readable when new play is disabled. `RoomsAccess` permits only a canonical UUID result GET through the disabled execution gate; ordinary authentication/confirmation and session/participant locks still follow. `Standings` permits supported saved public-game history while retaining saved contract/outcome/full receipt/movement validation and private-fixture gating. An interrupted supported match without an outcome uses read-only commit/pot validation and shows unknown points/money while play is disabled. Foreign/missing sessions, an unsupported contract and a failed committed entry are denied; corrupt saved outcomes/receipts cannot certify money. Room/game entry and financial write gates are unchanged.
- Existing result and ranking table/link/button treatment is reused under the repository identity skill and canonical ranking/result state families. No new visual direction, artwork, dependency, generator, framework, MCP trial or deployment was selected.

## Candidate criterion evidence

| Criterion | Focused evidence |
| --- | --- |
|1: same-match restore | Actual all-connections-gone backend return and normal native room navigation compare board/powers, points, sequence, standings, seat/commit fingerprint and advancing time |
|2: entry/clock/privacy | Started participation/financial facts remain unchanged; complete existing actual authorization/queued/terminal tests remain active and passing |
|3: results/recovery | Actual pending→durable recovery→once-only settlement; real runtime interruption→unknown disabled history→full refund; duplicate save/read/recovery/settlement and corrupt evidence controls |
|4: periods/game scope | Rebulú-specific daily/weekly/history, Caracas midnight/Monday boundaries, saved finish attribution, delayed settlement and game-preserving previous/next links |
|5: signed/private own | Independent positive+loss aggregation, zero/loss/outside-ten own summaries and authenticated/public distinctions |
|6: exclusions | Real positive live projection contributes no accumulated ranking before finish; pending/refunded/unsupported/corrupt/fixture-game rows and balances do not enter totals; Culebreo default remains separate |
|7: persisted boundaries | Real server action/restore/result/refund/ranking journeys plus selected exact-money, retry, queued authorization and historical compatibility controls |
|8: native journey | One actual two-account normal return/reconnect/result/ranking case, two sequential scenes, controlled time and inspected Spanish screenshots |
|9: checks/handoff | Current five-module coverage, 59 backend/19 Node, builds/types/format and qualified native evidence below; fresh coordinator integration/acceptance remains required before T08 |

## TDD evidence

ECC `tdd-workflow` was the sole implementation cycle, explicitly replacing delegated Matt TDD. No RED/GREEN checkpoint commits were selected.

| Check | Actual RED | GREEN |
| --- | --- | --- |
| Backend explicit game scope | New executed allowlist test failed with missing `Rankings.game/1` after successful compilation | Five backend cases passed across the combined run and focused exclusion rerun; final combined selection below is authoritative |
| Actual recovery/result link and UI scope | Executed recovery test reached the settled result but lacked its Rebulú ranking link; UI returned Snake/title under Rebulú selection | Actual return→durable recovery→ranking and both UI tests passed |
| Disabled saved history | Actual settled Rebulú `Standings.read` returned `{:error, :not_found}` after disabling current play | Saved owner result GET/live refresh succeeds; room/game/join and malformed-result gates remain 404 |
| Unknown-game period fallback | Executed invalid-game UI still exposed its daily control | Focused invalid-game case passes after hiding period controls until an explicit valid game is selected |

Setup corrections are separate from intended RED: a controlled clock advance needed the existing explicit runtime tick before join; verified-route dates required ISO strings and nil days needed omission; negative financial fixtures needed whole-second storage timestamps, corruption after valid admission/funding and a phase-consistent synthetic refunded status. No failed export supplies coverage. The helper's synthetic no-result exclusion row is not the actual refund proof; the real recovery journey supplies that evidence.

## Verification

Final successful selection: **59/59 backend PASS**, four ordinary line-selection exclusions, 117.0 seconds. It includes the complete actual Rebulú journey, five independent ranking cases, two cache/selector cases, twelve selected historical ranking cases, existing settlement, participant standings, three recovery cases and canonical result identity. The existing 180-second query-cost campaign was not selected. Exact command and private logs are in `final-checks.sh` and `backend-final-coverage.log` in the evidence directory.

**19/19 Node PASS** for unchanged competitive/standings clients; test/dev compile with warnings as errors, assets build, strict locked TypeScript 5.9.3 browser-case check, Bash syntax, final twelve-source format and diff checks PASS. Dependencies and lockfiles are unchanged. The additive saved-result `game_key` projection is covered by the existing participant result schema assertion.

Successful backend manifests contain 189 identical before/after source hashes. Raw BEAM `:cover` source-line exports are qualified against their frozen source SHA-256, grouped by actual source line and excluding line 0. No failed export, stale module, default 100 row, branch/function denominator or cross-layer union contributes:

| Affected executable module | Covered / actual lines | Coverage |
| --- | --- | --- |
| `Rankings` |137/137 |100.00% |
| `Settlements.Standings` |157/159 |98.74% |
| `RankingLive` |96/97 |98.97% |
| `MatchResultLive` |71/74 |95.95% |
| `RoomsAccess` |7/7 |100.00% |

All five current production source hashes still match `coverage-qualified.json`. Explicit gaps: disabled-running history fallback and an invalid operation fallback in `Standings`; the incomplete-public-username ranking link; unrelated result messages, the result-refresh rate-limit branch and zero-net wording. No whole-application coverage claim.

**Actual native PASS 1/1** through the existing locked Playwright 1.64.1 runner on Chromium 156/ANGLE SwiftShader, 1280×720 default desktop emulation with reduced motion. The runner reports 2.4 minutes including trusted CLI setup/read-only proof subprocesses; no three-minute native wait was used. It uses two actual accounts, one native legal action and exactly two sequential Pixi mounts. Real transport close shows reconnecting/retained standings and recovers; normal `Salir a mi sala`→same room `#open-game` returns the same match, complete board/points/sequence/standings and frozen participant/commit fingerprint. Only the second account's HTML room is mounted alongside it. Returning elapsed time is 77,420 ms. The actual finite result is 120 prize/+20 net and produces the selected Rebulú daily/historical/refreshed ranking, with two committed entries and one own settlement operation.

Persisted native chronology is independently asserted: runtime start 15:31:07Z +180 seconds=finish 15:34:07Z≤saved/settled 15:35:14Z≤cutoff 15:35:28Z≤actual PostgreSQL read 15:35:28.992245Z, all on 10 Nov 2026. Domain time is controlled historical time; database read time remains real. Current result/ranking screenshots were personally inspected: readable Spanish states, the own marker, continuing phase/clock, explicit provisional money versus accumulated settled net, normal links and no horizontal document overflow.

The native 188-source manifests are identical before/after execution and `native-artifact-manifest.json` binds the actual screenshots/proof/built JS/CSS. A final formatter correction afterward adds exactly one empty line to `test/e2e/support/rebulu_harness.ex`; its nonempty lines and behavior are unchanged. `native-clock-before-format.ex` and `native-clock-format.patch` preserve that qualification. The other 187 native source hashes match current bytes, and every production/TypeScript/native-case source still matches; no fresh native execution of the one-empty-line formatting revision is claimed. The later final format check passes. This formatting-only test-harness difference does not supply or alter a production coverage row.

The first native attempt failed during account seeding before any scene: the paired clock's millisecond precision did not fit an existing second-precision `utc_datetime` field. Truncating the test-only UTC clock to seconds corrected that setup mismatch. It is not a product RED or native acceptance result.

The initial frozen selection was 48/49: an old pending-result text assertion failed, and its truncated diagnostic did not preserve the finality state. That failed export is excluded. A named isolated exact pending test passes; a bounded explicit worker wake/barrier on the same actual saved result demonstrates legitimate automatic settlement before a subsequent read. The source-backed ordering is Session stop→Manager notification→recovery worker. This demonstrates the scheduling hazard but does not establish the original truncated failure's exact cause. Three recovery-window tests now hold the existing worker, restore it reliably on failure/exit, preserve exact pending/unknown-money assertions and separately release it to prove real automatic recovery plus idempotent retries. The final 59/59 run is the accepted worker evidence.

Fixture provenance: additional sum/period examples use real owned admission, frozen contracts/server instances, validated server saves and actual settlement, with supplied terminal scores explicitly marked as test fixtures. They do not establish authoritative new-game play. Actual server-board/action/recovery journeys and the native case establish that separately. The private integration fixture game, pending/refunded/untrusted rows and client/provisional/available-balance inputs remain excluded under the existing eligibility policy.

Diagnostic handling is separate from product RED and scheduling evidence: one triage extraction accidentally emitted sandbox-only failure HTML. No owner/operator/staging credential was involved. A read-only numeric check after sandbox rollback found **0 exposed test identity rows and 0 remaining owned test sessions**. No HTML or token values are retained in this receipt; subsequent diagnostics use strict parsed state/count/file-line allowlists. All PG log files are 0600 under the private 0700 evidence directory.

Private evidence lives at `/home/loldlm/.local/state/juegamuchachon/spec117/issue124/` with private logs/artifacts. The existing verification lock serializes substantial jobs; PostgreSQL is the existing `juegamuchachon-local-db` at 127.0.0.1:55476, test partition `_spec117_i124`, native database `juegamuchachon_e2e_spec117_i124` and port 4125. Trusted launchers privately read the ignored development environment; no credential values or operator identities enter this receipt.

The native harness's paired clocks are T07-only and explicitly selected in both server and fixture subprocess. Runtime monotonic time uses the existing bounded offset file; domain UTC uses real-now plus that offset minus 180 seconds. The controlled finite finish therefore returns near actual PostgreSQL UTC. Production duration and chronology eligibility are unchanged. This proves controlled historical play and recovery, not three real minutes of native capacity. Existing T06 harnesses retain their original domain-clock behavior.

Remaining gates: fresh independent coordinator integration/acceptance is required before T08. The original full specification, later standalone design/artwork package, reviewed-design binding, physical-device/sustained-capacity acceptance and every deployment remain pending outside this ticket's local functional claim.
