# T06/#123 independent integration review

Reviewed 2026-11-10 against all nine [ticket criteria](../../tickets/pixi-puzzle-game-adaptations/06-rebulu-live-standings.md), the [approved specification](../../specs/pixi-puzzle-game-adaptations.md), project instructions and the installed recovery/execute contract. Immutable review baseline remains `fd99041df35790d87107f0240b1e9cd1f1a6a899`. Integration and its remote were clean at `4255f9feaff67f9d14668c713b1ab5bd38fd2ba1`; PR129 was OPEN/DRAFT, head integration/base main. Exact clean, pushed candidate `48cc103b2dfd6d13a5433c137cc57859be9018e2` contains that integration tip.

**Disposition: blocked; no candidate merge or T06 acceptance.** An independent disjoint server/security reviewer found one P2 cache-clearing defect on the platform's real session-disconnect path. The merger independently inspected that path and agrees. This is previously issued data retained in the game page, not a fresh unauthorized server disclosure. A fresh fix worker must resolve it before integration and acceptance. Shared execution record, publication manifest and GitHub state remain the coordinator's responsibility.

## P2 — actual logout/reset can retain standings indefinitely

Candidate `assets/js/rebulu/competitive.ts:120–123` preserves rows and the own summary on channel error/close, treating both as reconnectable transport loss. Its callbacks at line175 do not distinguish the existing session revocation path. The new `access: denied` event correctly clears known Channel-level denials, but real logout or credential reset can bypass it:

1. `UserAuth.log_out_user/1` calls `Games.disconnect_token/1` before deleting the session token (`user_auth.ex:63–64`). Credential reset/session revocation also invokes `disconnect_sessions/1` (`user_auth.ex:236`).
2. `Games.disconnect_session/1` broadcasts `disconnect` on the GameSocket's session topic (`games.ex:209–210`). Phoenix's socket-level `disconnect` handler immediately stops the entire transport (`deps/phoenix/lib/phoenix/socket.ex:571–572`), bypassing GameChannel's periodic authorization and `deny_standings/1` event.
3. Phoenix's client routes transport closure through channel error. The competitive client retains the complete table and own summary as “Reconectando.” A revoked token fails `GameSocket.connect/3` before the channel can rejoin (`game_socket.ex:21–24`), so no channel join error arrives to invoke `deny()`.

Reproduction: open authorized standings, log out in another tab or revoke through credential reset, then leave the game tab open. Its previously received rival rows and own financial summary can remain indefinitely. A bounded callback harness against the current production `mountCompetitive` module reproduced `status: connecting`, two retained rows, visible own summary and the reconnecting caption after transport error. This harness plus inspected actual Phoenix logout/socket semantics establishes the missing clear path; it is not a full browser logout execution.

Private proof directory: `/home/loldlm/.local/state/juegamuchachon/spec117/issue123-merge/` (0700). Files `server-security-revocation-retention-proof.sh`, `server-security-revocation-retention-result.json` and `server-security-revocation-retention-review.md` (0600) retain the executed command, observed result and static Phoenix trace. Phoenix's bundled client `Socket.onConnClose` calls `triggerChanError`, while channel rejoin waits for a connected/open socket; failed socket authentication cannot produce a Channel join-error callback.

Required regression coverage must exercise the actual session-disconnect route and failed socket reauthentication without assuming a Channel join-error callback. It must clear rows/summary, reject late resurrection, and preserve coherent same-room recovery for ordinary temporary network failure. Merely injecting another `access` event does not cover this defect. Use the established ECC-only RED/GREEN cycle; no expanded gameplay or performance campaign is needed.

## Other acceptance review

ECC security-review/verification-loop support and the project identity skill were used. No excluded ECC frontend/design/framework/motion/accessibility skill or new visual direction/generation was used. The disjoint reviewer otherwise found no substantive server/security defect.

| AC | Independent observations at candidate |
| --- | --- |
|1|All frozen participants are projected through the exact public row allowlist: username, score, rank, prize_minor, net_minor and own. Complete rows and one own marker are rendered from authoritative data.|
|2|`RebuluProfile.ranked` preserves highest-first ordering, shared occupied-position ranks and saved-ID tie order. Independent pure expectations include all-zero and partial ties.|
|3|The pure projector uses saved contract/count/entry, once-per-pot integer fee and `Contracts.distribution`; independent2–6 schedules, fractional fee, residual cents, unchanged outside awards and actual projection-versus-settlement assertions are present.|
|4|Distinct Premio provisional/Neto provisional, saved entry and non-crediting wording are present. Real no-wallet/no-ledger/no-ranking assertions and hot-query guards inspect the projection rather than deferring its checks.|
|5|One common cached score projection and global revision accompany the bounded250ms snapshots. Client tests reject partial fields, older equal-own-sequence ACKs/resyncs and late callbacks. Transport-loss retention is coherent, but must be distinguished from the real revocation path above.|
|6|**FAIL:** running, queued, saved, post-label-query, terminal, foreign/cross-room/expired and Channel-level denied routes are covered; actual socket-level revocation can retain the last disclosure indefinitely.|
|7|Both Session terminal and Runtime saved Rebulú responses exclude raw outcomes/receipts/IDs and private generation. Valid durable evidence alone confirms terminal clock/projection; corrupt evidence fails closed. Existing own-board/sequence/causal frames and legacy protocol accounting remain intact.|
|8|Inherited real backend/native journeys establish score movement and actual settlement agreement. Final native evidence is bounded and explicitly separates incoming presentation fixtures. Required actual session-disconnect/cache-clear coverage is missing as described above.|
|9|Substantial intended RED/GREEN and source-qualified verification are retained in the [worker receipt](issue-123.md). They do not turn the uncovered AC6 path into acceptance. No postmerge acceptance run was performed because no merge occurred.|

## Evidence integrity and limits

Independently checked the two successful worker164-file before/after source manifests: each pair is identical. The reviewed34-case manifest matches all current164 candidate files. The initial51-case manifest differs only in later formatted GameHTML/Layouts and the expanded journey test; qualifications select the later successful export for those affected modules. All six qualified current source SHA256 values and covered/uncovered line arithmetic match `coverage-qualified.json`; successful logs report51/51 and34/34 with nine ordinary line-selection exclusions. Both raw coverdata exports remain available. No new cover import, coverage union or whole-application measurement was performed in this review; failed32/33 evidence is excluded.

| Current affected executable module | Inherited qualified source lines |
| --- | --- |
|Rebulú Standings|29/30 ·96.67%|
|GameRuntime|79/93 ·84.95%|
|GameRuntime.Session|184/218 ·84.40%|
|GameChannel|84/101 ·83.17%|
|GameHTML|33/37 ·89.19%|
|Layouts|23/26 ·88.46%|

The current Node V8 selection is16/16: competitive173/187 source lines92.51% (86.08% branches/85.42% functions), standings77/77 source lines100% (100% branches/functions), with matching source hashes. These are separate measurements, not cross-layer coverage. Defensive/unavailability/legacy/template/lazy-import gaps remain as listed in the worker receipt.

Independently checked all seven current native source hashes and all five final artifact hashes against `browser-display-final/source-and-artifact-manifest.json`. Final actual browser log reports1/1 PASS in2.8minutes. Evidence records one actual six-participant game, ONE Pixi scene, one legal action and actual124,00 prize/+24,00 net agreement. Actual390px zero-tie output is separate from incoming browser-only last/fractional-tie/first/stale/reconnect/denied fixtures. Four captures retain six rows, measured table semantics, no page overflow, equal caption/table widths and minimum selected-text contrast8.5899/14.0681. The independent actual director's retained report/observed native launch receipt closes the focused narrow-caption finding; current CSS SHA256 is `211e2dcaf88e91908080e2da0686f2f25bf418aee8476367aa2174999749aa76`.

The failed sixth-ready setup and partial120s synthetic-remount attempt remain failures/partial evidence, not current PASS or a proved slowdown cause. No native rerun, sustained24-participant workload, physical-device, actual return/recovery, later design binding, owner acceptance, release or deployment claim is made. Existing worker compile/assets/strict-type/scoped-format/security results are inherited; fresh affected acceptance/build/source equality remains required after the corrected candidate is actually merged. No owner/staging/amigo identity or credential was used.

Next action: coordinator dispatches a fresh scoped fix worker for the real revocation/cache-clear path, then requests independent review of the corrected source-bound candidate. T07 remains dependent.
