# Proposed response-definition clarification for ticket 107

**Pending owner decision.** The existing net-score-decline AND changed-pixels response gate remains binding. This proposal changes no current result, threshold or other quality requirement. [Completed post-fix comparisons](issue-107-postfix-comparison.md) remain failed.

## Concrete contradiction

The existing gate waits for earned-mass score to fall below the input baseline and for changed Impulso halo pixels. Real PostgreSQL HTTP/LiveView/Channel journeys under saved game 0.2.0 and 0.5.0 earn four points, prepay one point, release and repress while paid credit remains. Actual runtime acceleration travels 7.5 world units in 50ms, with authoritative boosting true, no food/death/protection transition and score still three. Actual Chromium rendering produces **13 changed halo-color pixels in each version**, with matching accepted input and a newer authoritative state. The unchanged gate records zero responses and one pending attempt.

The intended semantic test fails 0/2 in 7.1s, seed155681, only after those runtime/pixel preconditions pass. It uses a controlled food initializer and accelerated game clock; 50ms is simulation time. Earlier food-order and no-draw fixture failures are setup failures, not RED. A passing characterization preserves the observed pair of 13 changed pixels and zero strict samples; it is no metric correction. Controlled snapshot/ACK replay into the real renderer is functional evidence, not a measured network latency or quality run.

Both rule versions consume retained paid credit or charge earned mass before motion; food is added afterward. Release retains credit, as the approved specification requires. Thus new net depletion is a later resource endpoint and is not necessary for paid acceleration to be visible. Earlier classified strokes in failed N12 runs still have no pixel proof, so this counterexample neither explains their entire delays nor reclassifies them.

Private runtime/pixel evidence SHA256: saved0.2 `d05e46b82a37d76d29a297ec7b0e9fe02b14662c9ecdcafda37d484e2dd4a5be`; saved0.5 `76b04a2471d0b69f6550841ac1b7912c20304554f2f6b86f0f8b7e376959288c`.

## Proposed checklist

If explicitly approved by the owner:

- [ ] Define response as the first observed **pixel-proved authoritative paid Impulso** associated with the accepted command, including retained credit; keep the existing baseline, own-player, newer-state, visibility, death/protection and lifecycle guards. A classified draw call alone is insufficient. This proves observed Canvas content, not physical display latency or globally earliest pixels.
- [ ] Keep maximum **884ms**, mean **808.450ms** and minimum **two qualified samples**. Keep every other fixed cap, error/finance requirement and workload/input policy unchanged. No threshold relaxation or selective sample removal.
- [ ] Retain the old net-decline composite metric and every failed packet as separately reported evidence. Do not retrospectively convert historical failures to passes.
- [ ] Bound supplemental first-eligible pixel proof to one additional sixteen-point read operation per armed attempt, at most 64 operations. Reuse the original read when eligible; no later-frame retry after first proof fails. Count actual reads, failures and cost. Before matching ACK, proof is provisional; rejection, interruption, expiry, partial or dropped traces stay explicit.
- [ ] Use ECC RED/GREEN for paid retained credit, food-offset depletion, covered strokes, proof-before-ACK, rejection/cancellation, read bounds and unchanged old output under a fake clock. Freeze reviewed helpers and collect fresh matched exact-original/candidate evidence with symmetric instrumentation and disclosed overhead before acceptance. New evidence must meet all remaining gates; no zero-overhead assumption.

If the owner retains the existing definition, its net-decline composite gate remains required and no new first-pixel result replaces it. Camera and resource work continue independently under either choice. The clarification is needed because approved ticket 107 forbids waiving recorded failures and ticket 98 requires equally qualified samples; routine implementation authority does not settle this acceptance-definition choice.
