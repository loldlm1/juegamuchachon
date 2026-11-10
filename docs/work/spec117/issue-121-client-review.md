# T04 competitive Rebulú client — independent security/lifecycle review

2026-11-09. Read-only candidate: `/home/loldlm/.local/share/codex-worktrees/juegamuchachon/spec117/issue121`. Parent-provided integration tip `b5b3937`; immutable review baseline `fd99041df35790d87107f0240b1e9cd1f1a6a899`. No Git/GitHub commands, repository edits, dependency installation, credentials, browser or full server review. Main retains all edit ownership.

Read root AGENTS, installed `workflow/execute.md`, T04/#121, relevant spec117 authority/lifecycle criteria, project identity skill and retained art direction. Applied ECC security-review; selected the existing project verification seam for a short client callback-order probe. Reused approved native scene; zero raster or new visual direction; no excluded ECC frontend/design/motion skill.

## Findings on reviewed competitive.ts bytes

1. **P2 — ACK completion overwrites a newer server clock/phase and can leave an older board drawn.** `assets/js/rebulu/competitive.ts:53–60,79–88`. Live snapshots received during animation update `own`, sequence and HUD; completion unconditionally renders the older ACK snapshot. Same-sequence snapshots have no elapsed freshness guard. One flock-serialized Node probe reproduced elapsed `60500 -> 59900` and phase `2 -> 1`. With a newer own-tab action sequence, the old ACK is dropped but the older animation board remains until another broadcast. Smallest regression: hold `view.animate`, receive ACK seq1/elapsed59900/phase1, then live seq1/elapsed60500/phase2, release animation, assert newest HUD/board; add seq2-to-seq3 own-tab variant. Preserve the newest validated own projection and draw it on completion; reject older same-sequence elapsed state. This is display/input freshness, not a demonstrated server score/deadline bypass.

2. **P2 — Accepted animation frames bypass shape and nested work bounds.** `assets/js/rebulu/competitive.ts:81–85`; consumer `assets/js/rebulu/scene.ts:126–146`, especially sprite creation at 142. Only `frames.length <= 194` is checked before casting untrusted transport data to `Frame[]`. The probe confirmed a valid ACK snapshot forwards a malformed 1x1/type 999 frame containing 100000 spawned entries directly into `animate`. Source inspection shows the actual scene creates one sprite per spawned item before restoring the authoritative snapshot. Catching animation exceptions cannot bound this earlier work. Smallest regression: valid ACK snapshot plus one frame with invalid grid/type/position or a spawned/moves/popped list above 63 must never reach `animate`; retain a valid source frame control. Validate every frame before animation: supported kinds, 9x7 grids with legitimate transient empty cells, safe scores/combo/phase, bounded cell lists and in-board coordinates. On invalid frames, safely refresh/draw the independently validated authoritative snapshot. This is a missing defensive wire boundary; no malicious server or native resource exhaustion was run.

3. **P2 — A pre-disconnect resync reply revives running input before a fresh join.** `assets/js/rebulu/competitive.ts:53–60,70–75,77`. `disconnected` increments the epoch, but the snapshot callback is bare `render`; it is not tied to that epoch or a joined connection. The probe reproduced: request resync after an action error, trigger `onError`, deliver the old snapshot reply, observe `connecting -> running`, then a new input push before any reconnect join. The installed Phoenix `deps/phoenix/assets/js/phoenix/channel.js:174–184` buffers pushes while not joined and sends its buffer on join at 39–43, so re-enabling this path permits queued stale actions. Smallest regression: this event order must preserve disabled/reconnecting and issue no new input; fresh successful join is the recovery control. Invalidate snapshot callbacks on connection changes and gate input on current joined/fresh authority. Full native reconnect ordering remains the main worker's browser responsibility.

## Positive controls and inspected boundaries

- Running state requires own-user-only sequences, exact 9x7 board and piece range, safe nonnegative score, bounded elapsed and duration 180000. Browser supplies only sequence plus source action; no score/clock/payout/refund command, private seed, future generator or rival board use was found.
- One outstanding action is enforced while the current command/animation is busy, with no local simulation or local time advancement. The scene gets a no-op tick callback.
- Terminal-during-animation is protected statically: terminal render sets `terminal=true`, increments epoch and cancels; continuation at 87 returns, and render at 54 refuses running state. Thus the stale-ACK path above cannot resurrect terminal UI. This negative control was source-inspected, not executed in a second probe.
- Cleanup increments epoch, removes listeners, destroys the owned scene, leaves/disconnects; late asynchronous scene creation is destroyed before transport creation. Existing scene cancellation resolves pending tweens; destruction removes tick callback/stops/destroys the Pixi app. Page exit does not select any financial outcome.
- DOM status/HUD/cell data use `textContent`; no transport data enters HTML. Competitive template exposes no practice restart; app starts the new dispatcher and generic `game.js:7` explicitly yields this adapter to it.
- Disconnect status honestly says the clock continues and input closes. No independent stale-stream watchdog exists; its operational necessity was not separately tested or added as a fourth finding.

## Actual verification and limits

Exactly one tiny Node process ran under `/home/loldlm/.local/state/juegamuchachon/spec117/verification.lock`, importing actual competitive.ts and using a minimal DOM/transport/view harness. Exit0 reproduced all three counterexamples. No full existing suite rerun, coverage measurement or native-browser result is claimed here. Main-provided prior 7/7 typed and 29/29 backend results are context, not this review's execution evidence. Native Pixi input/ending/reconnect/disposal acceptance remains pending with main. This review is client-scoped and does not unlock T05 or replace the later fresh combined T04 review.

## SHA-256 at first inspection and final recheck

| File | First inspection | Final recheck |
| --- | --- | --- |
| assets/js/rebulu/competitive.ts | 1e0a684d9f49e6070bd98fdddba50d30633cbfacd206683dad6a63565f7ef6c1 | same |
| assets/js/rebulu/competitive.test.ts | 6a7a59d763e3f62d2e45099cd0225e11d3462f56c6fd897890156988bdf4a8f5 | eed40490d2adea59dd14bd734b1baa8310f32c01cad22cb32bf9ec603a115a01 |
| assets/js/app.js | 32eb010195bef701902141b53bd6a367f6fabb5758e146fa517e185067abe18f | same |
| assets/js/game.js | 1d6619a1dd736b7a78e2cfe3d3d69e09196ef890f937c939a84fe753e28bfb12 | same |
| assets/js/rebulu/session.ts | 3fc8f186b3d086149411930870a2511d794fb73d34a09d33525ad6fa64408371 | same |
| assets/js/rebulu/scene.ts | 8c89785629cc92a048f071c9ca86239d564e36ecb6e5b59698a663bff8d13c6f | same |
| lib/juegamuchachon/games/rebulu.ex | bb1b7f5ea70a27433240e03c5b281ec413608be2a7156c54433d386ff3066c68 | 3fa74f70737cdaad8d73bd1a7a970a0ea975ba7a25044497e941f86ddd88fb6b |
| lib/juegamuchachon/game_runtime/session.ex | ab2b5c8bc72c4f8214ef39e5dc6fcd9bd91cf1cf7a49a77bcee2235cb4bc7816 | 7d3988427564a4023696c0cab7962a2e9d1aba28af2a3343a84b195a71649f4a |
| lib/juegamuchachon_web/channels/game_channel.ex | 6c434ba2695cbb5e9abe861d84fe465d09035dd2323f742f4a4e2057c9712997 | same |

Concurrent changes were preserved. Re-read the added competitive freshness regression at 81–105; implementation competitive.ts remained unchanged, so findings stand at this recheck. Re-read relevant changed adapter/Session own-snapshot/accepted-reply definitions: wire still supplies elapsed/duration, own board/score/phase, own-only sequences, and accepted seq/frames/snapshot. Other concurrent backend changes are excluded. Hashes bind this report to the reviewed bytes, not to later main fixes. Next action: main implements focused fixes through ECC TDD, then performs its selected client/native checks and fresh combined T04 review.
