# Gusanía free-practice looping observations

Recorded 2026-11-06 for the ongoing [backend alignment discussion](../plans/backend-alignment-discussion.md). The owner requested REA observation of [Gusanía](https://juegagusania.com/), a free practice match and an attempted ouroboros maneuver, plus useful gameplay evidence. This supplements the [earlier reference study](culebreo-gusania.md); it selects no Culebreo mechanic or implementation.

## Result

**A grown guest snake formed a tight overlapping coil and continued playing.** During a valid 24.409-second observed window, it completed an initial transition followed by about 8.91 uninterrupted clockwise turns. At 12:25:50.874 UTC its received head position was within 0.1 world unit of a distant segment of its own body; 122 further own-participant snapshots followed over more than eight seconds. No self-avoidance reversal was demonstrated in the sustained clockwise portion.

This establishes an observed successful own-body overlap, not universal immunity, exact collision shapes, a self-avoidance algorithm or access to the reference's server implementation. It is consistent with retaining Culebreo's already accepted harmless own-body crossing.

The [actual screenshot](evidence/gusania-looping-20261106/grown-clockwise-coil.png) shows the yellow guest snake coiled around and overlapping itself. [Portable observation data](evidence/gusania-looping-20261106/observations.json) contains the relevant own-participant frames, input messages, derived measurements, screenshot hash, raw-source hashes and REA evidence index. These are research artifacts, not product artwork or a copied game implementation.

## Method and evidence ownership

- Ordinary public guest **Práctica gratis**, temporary alias `EstudioLoop`, no account or paid match. Eight sequential guest lives were entered across the exploration. No direct gameplay endpoint calls or injected simulation state were used.
- Browser: Chromium 149.0.7827.55 on this Linux host, 1440×900, Spanish Venezuelan locale, Caracas timezone, normal motion and blocked service workers. It is a headless desktop observation, not physical touch or human ergonomic acceptance.
- REA performed a controlled landing scenario, target discovery, passive page/source observations and screenshot captures. Existing Playwright supplied ordinary clicks, pointer movement and held-key attempts because the selected REA action interface does not support a continuous pointer trajectory.
- A separate Playwright observer recorded received own-participant scene values and actual client input messages. **Those raw values are not REA payload evidence:** passive REA explicitly omits raw WebSocket bodies and cannot recover traffic predating attachment. Its captures report origin filtering and attach-limited sections, without truncation within their selected budgets.
- Growth used ordinary pointer aiming toward observed food. The final helper corrected a local observation-cache error: it clears food observations on each new guest admission, matching the public client's new-life behavior. Earlier growth attempts are retained as attempts, not controlled comparisons or evidence of a reference defect.
- The successful turn controller pointed approximately 90° clockwise from the latest received heading, repeatedly using ordinary mouse movement. It did not set server heading, body, score or collision state. Its logged default `omega:2` is unused in this mode. Periodic screenshots block this controller and receipt buffering confounds timing; it is not a clean latency/FPS benchmark.
- The owned browsers closed normally. REA exported 16 evidence records to `/tmp/jm-backend-alignment-gusania-20261106-full.json` and its session was closed. Temporary raw paths are not durable evidence; the curated traces and actual screenshot above are retained in the repository.

Selected REA identities:

| Evidence | Meaning and limit |
| --- | --- |
| `ev_f51386094ff6cf8e307eca358dcb1812179278cfc90499044e2caec00e3428b6` | Fresh landing scenario, public DOM/client code, ordinary live scene traffic; owned browser terminated. |
| `ev_73ba1e91bc803a34c15df1758d1f8b7aae60ac02d51c6b5fbf286ae3ec305efb` | Public page/source observation, 12:20:39–55 UTC; source architecture evidence, not an observed hidden backend. |
| `ev_2eeb01f61793852df9f0dc4f1ed2f7ec276f335bdbd50b52b58593aee469eb87` | Page observation 12:25:43–12:26:03 UTC, overlapping the valid grown-coil window; passive traffic limitations apply. |
| `ev_5c690bf4d6afb3184e6c15c2b73594d3e243798c62922ade079c9668b6d97df0` | Screenshot at 12:26:12 UTC **after boundary death**; it is not the successful coil screenshot. |

## What the attempts distinguish

| Sample | Actual observation | Interpretation |
| --- | --- | --- |
| Initial slow rotating aim | About 20 seconds of circular steering, body only seven points | Turning in a circle is not yet a head-to-own-tail test when the body is shorter than the circumference. |
| Fast rotating aim, nominal 6 radians/second | 210 own snapshots over 13.972 seconds; 147 positive versus 41 negative heading steps, then named-opponent death | Rapidly rotating the desired angle can repeatedly switch actual shortest-angle pursuit. This is an automation/input experiment, not proof of a faulty reference control. |
| Sustained lead with a small snake | 396 snapshots / 26.302 seconds; body seven to eight points, about 11.72 net turns | Sustained directional turning works, but the short body still supplies no distant self-contact test. |
| Sustained lead after growth | 367 snapshots / 24.409 seconds; body 33 to 45 points, measured polyline length roughly 579 to 973 world units; displayed length 324 at controller completion | The grown body is long enough for repeated overlapping coils; its head crosses distant own trail and play continues. |
| Later reverse/boost commands | Sent after the same guest's 12:26:05.363 UTC boundary death; stale own state remained in the helper | **Exclude:** no live counterclockwise-coil or boosted-coil result was obtained. |

The strongest overlap uses head `(2266,238)` and older segment `(2268,236)→(2252,251)`, segment index 30, roughly 663 units along the body behind the head. Independent point-to-segment recomputation gives distance `0.091192` world unit. This is well beyond the neck; the reported protection flag is zero. No server collider shape or threshold is inferred from that geometric distance.

The main grown-snake clockwise stretch has no meaningful negative heading steps after 12:25:35.034 UTC. Its effective one-second trajectory radius has median approximately 68 world units, compared with 57 for the small-snake sustained sample. These are noisy trajectory estimates in reference-specific units, not constants to copy into Culebreo or a definitive size formula.

Earlier lives ended through named-opponent contact or the arena boundary. The successful snake eventually died at the boundary after the controller stopped updating its turning target and it continued along the last requested direction. That death does not invalidate the earlier live overlap, and the later commands cannot extend its acceptance window.

## Additional source observations with useful implications

The public client observed in the fresh DOM retains position samples, draws between bracketing samples at a delayed render time, adapts that delay within a bounded range, and separately eases camera position and zoom toward the interpolated subject. It sends current aim/held-boost input from a 50 ms timer. Those are **client-code observations**; comments and timer constants do not measure actual server tick rate, network latency or rendering throughput.

These supply candidates for Culebreo investigation:

1. Keep a continuous steering intent coherent with the authoritative heading, including sustained keyboard/touch turns. Culebreo already bounds keyboard heading lead; reproduce any remaining failure before replacing that support.
2. Evaluate size-aware turning and body length together. A short snake cannot close a ring at every turn radius; a long snake should have explicitly selected looping behavior. Keep harmless own-body crossing separate from opponent collisions.
3. Compare input response, heading/point interpolation, body following and camera damping as separate causes of perceived roughness. Additional visual smoothing can add delay; choose from actual before/after evidence rather than importing reference constants.
4. Test world geometry against drawing anchors. The reference's visible overlap does not establish opponent contact rules, and Culebreo already has continuous swept contacts; revise those only for a demonstrated problem and an approved rule change.
5. Make collision cause, protected return and boost availability understandable using authoritative Culebreo state. Reference death/cash-out/economics are different product rules and remain outside the selected simulation-only catch-up.

## Culebreo direction after owner review

In [discussion Q9](../plans/backend-alignment-discussion.md#second-round-owner-answers), the owner accepted deliberate, sustained own-body coiling as a gameplay acceptance scenario and permitted measured revision of the current size-aware turn curve. Preserve harmless own-body contact, server authority, finite matches, platform-owned settlement and selected payout rules. No numerical formula, opponent-contact-radius change or hidden reference algorithm is selected by this research. The owner's later cheaper-boost request is a separate balance branch in that discussion.

Later Culebreo acceptance should cover clockwise/counterclockwise turns, short/medium/long bodies, pointer/keyboard/touch, boost on/off, arena-edge and opponent approaches, practice/competitive parity, input release and reconnect. The present desktop reference observation does not prove those combinations. Physical-device, Opera, full-game performance and combined staging acceptance remain separate evidence requirements to resolve in the discussion.
