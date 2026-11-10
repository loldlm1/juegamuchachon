# T06/#123 corrected candidate — independent integration review

Reviewed 2026-11-10 against all nine [ticket criteria](../../tickets/pixi-puzzle-game-adaptations/06-rebulu-live-standings.md), the [approved specification](../../specs/pixi-puzzle-game-adaptations.md), actual project instructions and installed recovery/execute contract. Original review baseline remains `fd99041df35790d87107f0240b1e9cd1f1a6a899`. Root integration and its remote were clean at `7cdd4fede88a94dd887ec9840ef3d5d2a18cdb8c`; PR129 was OPEN/DRAFT, integration head/base main. Exact clean, pushed corrected candidate `95b77612d5f765d80f17a949df38a143a984bbc4` contains that tip and original unmerged candidate `48cc103b2dfd6d13a5433c137cc57859be9018e2`.

**Disposition: independent scoped review and postmerge checks PASS; no blocking finding.** Corrected candidate integrated by no-fast-forward merge `c5d711d7cb2aefa9c853c75a1212edee255af515`. The complete merged tree equals the exact candidate before this review receipt. The coordinator owns shared execution/manifest/GitHub updates, final T06 acceptance and the T07 frontier decision. This review does not mark the whole specification/PR ready for QA or authorize main merge, release or deployment.

## Correction of the original P2

The [initial blocked review](issue-123-integration-review.md) remains accurate historical evidence: actual logout/reset can close the entire Socket before Channel denial, and a rejected handshake cannot invoke a Channel join-error callback. The corrected default transport observes Socket error/close and asks `GET /partidas/:id/acceso?user=<original-view-user>` for an empty authorization decision. Current cookie authentication, the original user's exact identity and existing frozen-match authorization must all pass. Supplied identifiers grant no authority. Empty204/404 responses use `Cache-Control: private, no-store`; malformed/extra inputs fail closed. A replacement cookie for another participant of the same room cannot preserve the prior user's own summary.

Probes occur only following transport failures, including refused handshakes: one request in flight, at least1s between starts and5s abort. There is no recurring watcher or finance/ranking work. An initial204 racing ahead of logout token deletion changes no presentation; a later rejected handshake checks again. Unknown outages keep the last complete table honestly stale. Only a fresh joined authoritative snapshot restores play. Denial clears rows/own summary and invalidates late ACK, push and resync callbacks; successful probes never render. Join, disposal, denial and terminal transition abort/invalidate obsolete probes; changed mount user/match rejects their results.

The settled terminal boundary is preserved: an intentionally disconnected completed view gains no perpetual session watcher, and already delivered bytes cannot be recalled. A learned denial on the current mount still clears terminal rows. Fresh, queued and saved terminal disclosure retains current authorization. An independent disjoint read-only security/transport reviewer inspected the correction and regression cases and found no blocking defect; no source edits or wider session-watcher requirement were introduced.

## All nine acceptance criteria

The original review's qualified rules/source mapping and observations are reused; no repeated rules/RNG/room audit or new visual direction was needed. ECC security-review/verification-loop and the project identity skill apply. No excluded ECC frontend/design/framework/motion/accessibility skill was used.

| AC | Current independent assessment |
| --- | --- |
|1|PASS. All frozen public labels, authoritative points, highest-first ranks, distinct prize/net and one own marker are projected through the exact six-field row allowlist. Real participant action moves both recipients' rows.|
|2|PASS. Shared occupied-position ranks and saved-ID tie order are retained; independent all-zero/partial-tie examples exercise stable ordering.|
|3|PASS. Pure saved-contract projection reuses the settlement distribution: actual count/entry, once-per-pot fee, adaptive schedule, exact precision and residual cents. Independent2–6 expectations include positive/negative nets and unchanged outside awards; the real unchanged-score result agrees with persisted settlement.|
|4|PASS. Premio provisional and Neto provisional remain distinct, with saved entry/non-crediting explanation. Actual wallet/operation/ledger/participation and ranking negatives remain; hot projections load no names/finance/ranking data repeatedly and write none.|
|5|PASS. One common cached score projection and global revision accompany bounded250ms snapshots. Current Node checks reject older equal-own-sequence/time ACK/resync, partial data and late callbacks. Ordinary Socket failure retains honest stale rows; access success alone cannot restore them.|
|6|PASS. The original real Socket-level revocation gap is corrected and actually exercised. Running/queued/saved/post-label-query/terminal, foreign/cross-room/expired/revoked and replacement-account boundaries remain enforced. No remembered match/page visit grants participation.|
|7|PASS. Shared rows expose only username, score, rank, prize_minor, net_minor and own. Both live and saved Rebulú terminal shapes remove raw outcome/receipt/internal IDs; corrupt evidence cannot confirm money. Own board/sequence/visible preview/causal frames and legacy protocol accounting remain. Exact recipient-byte telemetry is covered.|
|8|PASS within selected local scope. Fresh real journeys cover score movement, settlement agreement and negative controls. Prior short native output/director evidence remains qualified as below; the correction adds actual logout/refused-handshake/ordinary-reconnect proof using two participants and one Pixi scene.|
|9|PASS. Actual intended RED/GREEN, current module coverage, focused security, build/type/format and postmerge evidence are retained with explicit source and environment qualifications. No sustained-capacity or deployment claim.|

## Fresh postmerge checks

Private evidence is `/home/loldlm/.local/state/juegamuchachon/spec117/issue123-revocation-merge/` (0700 directory,0600 files). `postmerge-checks.sh` retains the exact selection; authenticated PostgreSQL output stays private. Existing Docker PostgreSQL at127.0.0.1:55476, trusted `bin/mix-local`, owned partition `_spec117_m123rev`, Erlang `+S 4:4`, seed123117 and the shared verification lock were used. Actual local test-driver metadata records Linux/AMD A8-3850/four available CPUs/Node24.16.0; incomplete cgroup ancestry and other-role limits remain unknown, not performance evidence.

- **20/20 server cases PASS**,17 ordinary line exclusions,42.2s: all three pure standings cases;13 actual Rebulú journey cases for the access endpoint, action/settlement, revocation/queued reads/subscription, no hot financial work, exact bytes, terminal denial/saved privacy/post-label-query reauthorization and corrupt evidence; four existing transport cases for cookie/invalid-session authentication, actual logout disconnection and terminal resources.
- **19/19 Node cases PASS**,2.234s. Fresh V8 source-line coverage remains competitive189/209=90.43% (88.52% branches/85.45% functions), standings77/77=100%. The existing module-type warning is non-failing; no package configuration was changed for it.
- Test/development compilation with warnings-as-errors, scoped12-file formatter and diff checks: **PASS**. Existing successful candidate assets/strict production/E2E TypeScript5.9.3 checks are inherited on identical maintained sources; no install or dependency change.
- The180-file before/after manifests are equal and equal the successful corrected-candidate final manifest. The whole-tree candidate/merge diff is empty before adding this receipt. Focused unsafe-HTML/browser-storage/client-random-authority scan has no finding; source authorization/financial review and the disjoint reviewer have no blocker.

## Qualified coverage and native evidence

Independently compared all ten current source SHA256 values with corrected `coverage-qualified.json`, checked covered/uncovered arithmetic and the two new modules' successful raw analysis. All are current; no failed/stale export, default100, branch/function substitution, exemption or cross-layer/source-line union qualifies a module.

| Current affected executable module | Qualified source lines | Qualification |
| --- | --- | --- |
|Rebulú Standings|29/30 ·96.67%|Original successful export, unchanged source|
|GameRuntime|79/93 ·84.95%|Original successful export, unchanged source|
|GameRuntime.Session|184/218 ·84.40%|Original successful export, unchanged source|
|GameChannel|84/101 ·83.17%|Original reviewed successful export, unchanged source|
|GameHTML|33/37 ·89.19%|Original reviewed successful export, unchanged source|
|Layouts|23/26 ·88.46%|Original reviewed successful export, unchanged source|
|GameController|24/25 ·96.00%|Corrected successful53-case raw export|
|Router|48/60 ·80.00%|Corrected successful53-case real HTTP dispatch/pipeline coverage|
|competitive.ts|189/209 ·90.43%|Fresh postmerge19-case Node V8 measurement|
|standings.ts|77/77 ·100%|Fresh postmerge19-case Node V8 measurement|

Corrected worker's final **53/53 PASS**,93 ordinary exclusions,49.9s is independently identifiable in its private log. Its180-file before/after manifests are equal/current. The failed52/53 export is excluded; the exact queued-terminal payload/order assertion now has an explicit2000ms bound instead of the flaky default100ms. Client intended RED10 pass/2 fail and actual missing-endpoint RED0/1 precede the final GREEN; earlier native harness failures remain harness failures. Full original/fix RED/GREEN and raw-export provenance are in the [candidate receipt](issue-123.md), [correction receipt](issue-123-revocation.md) and their private evidence directories.

BEAM gaps remain defensive/unavailability/legacy/template paths, including GameController's unavailable legacy-contract branch and Router's unused API/unselected existing routes. Competitive uncovered lines15–26,35–39,207–209 concern lazy/default transport, defensive nested frames and startup registration. Native execution exercises default transport/probe separately, without unioning browser coverage into Node. No whole-application coverage claim.

The corrected native **1/1 PASS,1.4minutes** records two real eligible participants, one Pixi scene, actual temporary1000 close/recovery, actual logout302, actual Socket1000 closure and refused handshake1006/error. Real empty no-store204 then404 clear rows and hide the own summary: exactly two probes, three socket attempts and one error. No injected denial or Channel join-error supplies that result. Independently checked all seven maintained production/Playwright hashes and both artifact hashes; personally inspected the matching denied screenshot. The native180-file freeze is equal before/after and differs from current only in the two declared later backend/Node test files. Its generated bundle fingerprint is run-specific and is not compared with subsequently rebuilt ignored output.

Original native1/1 evidence remains attributed to candidate48cc103: six actual participants, one scene/action, actual124,00/+24,00 projection/result agreement and explicitly separate incoming display fixtures. Current CSS, standings renderer, templates and original Playwright case retain matching hashes. The correction changes competitive transport and extends the shared fixture; their current bytes are instead qualified by the corrected native proof. The existing actual director's focused visual PASS and observed role/current-model/`xhigh` launch receipt remain valid for the unchanged directed output, including the narrow-caption correction. No native/four-viewport/full-game rerun was needed.

The old120s synthetic-remount timeout is not a current PASS or a proved slowdown cause; actual return/recovery belongs to T07. No owner/staging/amigo identity was used. No physical-device, native three-minute scheduling, sustained/expanded capacity, owner acceptance, later artwork/binding, release or deployment claim is made. Next action: coordinator records current T06 acceptance and decides the dependent T07 launch under the existing scope.
