# T05 independent review: cancelled piece reuse

Reviewed source candidate `d6cf3a6f159862e22d3079bacf216ace0a218884`, platform receipt task `0cf69be540c59c0a5b52ee2aad73dd60a7370877`. A fresh native project Pixi-engineer review was deliberately selected by the orchestrator with the current model and explicit `xhigh`; this is selected technical expertise, not relocation of compulsory role machinery.

**Required P2:** `Match3Piece.animatePop()` awaits a cancellable tween, then sets `visible=false` whenever the piece is not destroyed. Restart cancels the tween and redraws the same piece before that continuation runs. The old pop can consequently hide a piece in the new round. Related swap/fall post-await `unlock()` continuations need the same cancellation/reuse protection.

An actual owned browser reproduction on the exact candidate observed `afterDraw:true` followed by `afterCancelledAnimation:false`. The expected visible piece assertion failed, establishing the missing behavior. Private operator probe: `/home/admin/.local/state/juegamuchachon/spec-148/t05-pop-review.mjs`; browser/preview closed, port4035 free. This is a source/lifecycle defect, not a gameplay-rule or device-performance claim.

No source/platform integration occurred. A fresh ECC worker will add a cancel-during-pop → redraw regression, guard stale component continuations by generation/ownership, verify GREEN and rerun affected lifecycle/source checks. Review found no other required source finding: scene/session/audio/startup ownership, retained rules, resource/lock/Bolas equivalence and source boundaries were acceptable. Re-review is required before T05 unlocks T06.
