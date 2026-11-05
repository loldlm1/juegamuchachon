# Staging attachment investigation — issue61

Status: **unresolved; target acceptance failed**. The owner requested a dedicated
bug and continued investigation; root opened [issue61](https://github.com/loldlm1/juegamuchachon/issues/61)
under [spec46](https://github.com/loldlm1/juegamuchachon/issues/46), on the same
[draft PR60](https://github.com/loldlm1/juegamuchachon/pull/60). This independent
record normally merges root rollout evidence2fb1155 and changes no application,
configuration, acceptance threshold or target state. Original review baseline
remains `fca48744c6aab723843178d94300b40856eb6285`. Root alone owns canonical,
GitHub, staging, credentials and cleanup operations.

## Reproduction and separate financial outcome

Fresh run `f4f30889-cf0b-43fe-93b1-b57d4935e0ea` used actual source
`902b5e03727bb0234175dc70b6aa96349161af81`, image
`sha256:4f0be6277e4f906f8188ffb09d0eb371fd75911b2ff710995d12f311ad0c7705`,
config `sha256:2eea6ff7eb6d6169a9858ef436b7f17a44e4da28a527f5f967f70c0f97d87f89`,
schema29 `95e0515fb8dd28959b7247a907623cdbec59c68051fd896893f8f92837a5107e`.
The unchanged target command exited1 after472.711s. The measurement marker was
2026-11-05T01:29:44.690Z; the first frozen failure was client0
`rendered_status`, at5794ms on the diagnostic clock. Both rendered pages remained
`connecting`. Their complete/mounted DOMs contained the script, canvas, controls,
saved match/user predicates and valid12-name rosters. Each frozen18-event trace
showed document/assets loading and one socket creation, with no sent/received
Phoenix frames. Socket creation does not prove a completed WebSocket handshake.
Native clients2–11 remained at `health_navigation`1799–2007ms on that clock.
The diagnostic listeners froze before subsequent DOM reads and context cleanup;
later observations must not be relabelled as first-failure evidence.

The normal match independently reached300000ms and settled once:12 commits,
12 settlements,120000minor gross =102000 prizes +18000 house, each tied player
receiving8500minor (85 chapitas). Reserved/incoming/pot balances ended0.
The nominal360-second host capture contains180 two-second samples, spanning
358.025s between first and last records. This proves deadline/financial behavior
and capture continuity, not twelve active clients, rendered responses, or the
missing UI/ranking/replay acceptance journey. The early attachment report's
finish time is distinct from the outer capture/command completion.

Earlier7a/schema28 target failures retain their own identities in the existing
[target progress](staging-target-progress.json); neither they nor the older990/f9
and7a local proofs become evidence for this new run. Independently accepted
[actual local902 preservation/admission](merge-stabilization-actual-release.md)
remains a separate passing gate.

## What the causal evidence supports

- **Server/runtime:** the private read-only released-UID/no-start incident read
  found8 retained matching records and0 linked sockets: runtime start, two served
  pages, two browser mounts, two browser join starts and one later browser
  timeout. No server `auth_start` was retained. This is a correlation/coverage
  gap, not proof that authentication was never reached: bounded reporting can
  omit records, and an earlier guarded callback/fallback could reject before
  the instrumented clause. No such path has yet been demonstrated as the cause.
  Runtime metrics recorded5788 scheduled updates,0 accepted/rejected inputs,
 0 snapshot recipients/sends and0 session-subscribe/channel-delivery samples.
- **Sampled resources:** during the first15s, seven two-second host samples had
  maximum25.25% host CPU busy; app interval CPU peaked30.49% of one core and its
  throttled-time delta was23.471ms. No sampled OOM kill occurred. Over the full
  capture, host busy peaked36.30%, the runtime queue maximum was0 and scheduled
  lateness peaked11ms. These samples do not establish CPU saturation and cannot
  exclude short bursts, application waits or generator-side stalls. Generator
  event-loop p95/max were22.59/304.35ms; descendant RSS sums count shared pages
  repeatedly and are not a peak-memory measurement. Unequal OS identities do not
  prove physically separate hardware.
- **Supplemental TCP:** the pinned numeric-only observer succeeded, ready at
  nominal wall-clock marker+2395ms and sampled60 times through+31895ms
  (498–502ms intervals). The report estimates server-minus-driver clock offset
  at−970ms with1096ms uncertainty; these projected boundaries are not exact
  cross-machine timing. It misses the opening interval and is not a per-player
  trace. App sampled
  SendQ/RecvQ stayed0; connections fell13→9→2 by+3395ms, then ACK totals stayed
  flat. App retransmission fields were unavailable, not measured zero. Gateway
  RecvQ stayed0; from+3895ms, SendQ persisted at1472B and eventually1682B, ACK
  total stayed1244482, and available retransmission totals rose1→34 across1→6
  sockets. This supports persistent unacknowledged/retried gateway outbound
  bytes in the observed window. It cannot identify the renderer/cohort or locate
  the cause in the network, peer, proxy or generator. Frozen low RTT/delivery-rate
  estimates are not evidence of current throughput or available bandwidth.
- **Isolated reachability control:** the corrected one-context nonjoining probe
  received HTTP101 and WebSocket open in503ms. Browser health/asset bodies
  completed in182/343ms; independent curl totals were1.016/1.491s. It sent no
  `phx_join` or gameplay input. This rules out a universal inability to reach
  those endpoints at that later instant; it does not reproduce the concurrent
  twelve-context path. Root reports that the first ad-hoc probe's version-query
  predicate error was a setup failure, corrected without an application change
  and preserved separately; it is not a product RED or a diagnosed fix.

Bandwidth, faster hardware and longer timeouts remain unproven remedies. The
next controlled comparison isolates the twelve-context HTTP/asset/raw-WebSocket
path without competitive admission or financial mutation. Root must review that
probe before execution, correlate its typed stages with the retained evidence,
then reproduce any demonstrated defect with focused ECC RED/GREEN. A corrected
probe alone cannot replace the unchanged N12/5s attachment,300s game,360s capture,
desktop/mobile causal response, exact readbacks and scoped cleanup gates.

## Evidence provenance and current frontier

The reviewer inspected only the explicitly allowlisted receipts under root's
private `staging-deploy-20261104/stabilization-902b5e0` directory. Raw diagnostic
messages/stacks, frame content, actor identities, ownership, profiles, environment
and credentials are not reproduced. These SHA256 values identify the inspected
bytes; the files remain private:

| Receipt | SHA256 |
| --- | --- |
| target-snake-baseline.json | `f4185e06419be375993870052b6d3c6e2a50da3277ee7cc6f572574fcb9a00f3` |
| target-snake-baseline.json.failure.json | `08b1f4075b8fff913509b1aa54d9b7a7762ad6343b448d60b9eddb576ce7916a` |
| target-snake-baseline.json.host.jsonl | `05ae111f84dc41f3916b8557708ce54534f5cf6773344bf7e6b3bdc18dfc2536` |
| baseline-command.json | `425bf7b6a8e09eed21a213bb1af544fcb9ee06330d16109b691ccd91ad5873e4` |
| incident-read-attachment.json | `a8f0ace9a09b28a7ae227eb8dcd6473b37ec0c468abbdd1ead02599e084785cd` |
| failed-baseline-invariants.json | `282d2c4807adcc507a629e6a24a5467579979b788afd455d0297173537c42a5d` |
| attach-tcp.json | `611718d5038f3b16124a521bdf386cbcfd00e2a306f5b03da36c68285087ddcc` |
| handshake-probe-2.json | `9137342014cb212b922f96b2220d9f529eebb8ce7f47c4372bfc56e79d4e3efd` |
| generator-target-identity.json | `af58d796805e6c0e8e649a5ae903bedd892edc668c3d98f4a9e3db38f7fdefb8` |

Direct receipt/hash/arithmetic and document-link/whitespace validation apply to
this evidence-only change; no broad suite or new implementation is warranted.
At this handoff root reports gameplay gates closed, known_good still false and
collector-setting restoration/scoped measured-cohort cleanup pending the cheap
controlled probe. Retained friends and the persistent agent remain protected.
Issue61/spec46 stay open and PR60 stays draft. Root records subsequent probe,
restoration and cleanup evidence in the canonical execution record. This review
performed no target, credential or GitHub operation; no main merge, production,
cash or SMTP authorization is implied.

## Independent twelve-context control review

After normally merging rootdc23617, the reviewer inspected only
`handshake-probe-12.json`, its command receipt and the already reviewed private
helper source. The controlled probe **passed** with exit0 in70.585s, including
ordinary sequential login/setup and cleanup. Its measured phase froze at19012ms
and completed its bounded reads at19067ms, below20000ms; the whole command had an
independent240-second outer timeout. Source before/after remains actual902b.

All12 contexts reached `controls_started`: two renderer contexts navigated terms,
and ten native contexts followed wallet→CSRF→health navigation before opening
raw game WebSockets. Every game socket received HTTP101 by3738ms on the common
phase clock; page-local open durations were496–1707ms. The sockets then closed
as designed. Renderer health/asset controls returned200; asset bodies completed
in331/344ms. Each document retained60 timer observations, with maximum observed
gap356ms. All296 recorded events fit the existing caps, with0 dropped records.

The independent receipt checks verified all12 indexes/roles, HTTP101/open
outcomes, timing bounds, unchanged source, helper hash and strict exported event
keys/path classes. No raw URL, credential/actor field, headers, cookies or payload
appears in the export. The reviewed helper sends no game `phx_join`, application
payload or competitive input, and closes on open; ordinary platform LiveView/session activity during
normal login/wallet navigation is explicitly separate. The source does not call
admission, funding, settlement or other financial mutation operations. These two
control receipts are not a before/after financial snapshot or cleanup proof.

| Additional inspected evidence | SHA256 |
| --- | --- |
| handshake-probe-12.json | `b1910902ebe49a3d68b6362bf153518b91437ec0f1d81e57f0f516ac80664609` |
| handshake-probe-12.command.json | `6a0cffc54f2ea8a997f322d9e09bbb2f7ea4ab52356f5f1274366b58547d84f8` |
| Reviewed private helper | `71ec5b8496685763bb8528a41cff2fe33645bedf41f521e9be7e9f54d6913036` |

This strengthens the later-window evidence that the unchanged target and
generator can complete concurrent generic HTTP/raw-WebSocket paths. It does not
test match-page initialization, authenticated game-channel join/reply,
subscription, first state/draw, competitive input or any N12 acceptance gate.
It does not exclude an intermittent transport problem or establish a causal fix;
the earlier failed run and its TCP evidence remain valid observations.

The next scoped implementation is a minimal private/off-image HTTP/handshake
observer for the actual N12 path under issue61, preserving application/runtime,
artifact identities and every gate. No application correction has been selected.
Root is performing normal invariants, owned-cohort cleanup and collector-off
restoration with gameplay gates closed; their completion needs separate root
receipts. The reviewer made no target, canonical or GitHub changes. Issue61 and
target acceptance remain open; the original baseline and merge restrictions
remain unchanged.
