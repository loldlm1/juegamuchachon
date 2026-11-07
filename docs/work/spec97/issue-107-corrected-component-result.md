# Ticket 107: corrected component result

**Component integrity passes; game quality remains failed.** The one selected corrected attempt at `13722e3b665ed90b1494cbba608ea4d3211bdcf4` completed all eight blocks in31.997938seconds. Independent offline audit reconciled all320 phase histograms,68 source bindings, ACK/milestone ordering, privacy and cleanup. Product source remains exactly `4586e36a4ef6852eae0d994443669f18c11010bf`. The [resource comparison](issue-107-display-resource-pair.md) and every earlier failure remain binding.

The protocol was A/B/D/C/C/D/B/A, two fresh same-condition pages per block,60warm+120measured draws per page, native Chrome156 at1280×1000/DPR1. Captured2880 callbacks/draws comprise960warm+1920measured;79 unmeasured tails give2959 actual. All16 contexts and the browser closed, command exited0, and the owned Node PID was confirmed absent. No other heavy work overlapped. The native-frame timestamp and callback clocks were unchanged.

There were zero invalid, missing, duplicate, overflow, incomplete, hidden, page-error or unexpected-request observations. All eight signed negative offsets were retained:3warm/5measured. Warm phase0/1/8 populations are944 each; other warm phases are960. Every measured phase contains1920 observations. All36warm/34measured gaps above30.044ms remain included. The independent audit used4613 reconciliation checks and211 numerical identity checks; these are offline artifact checks, not additional implementation tests.

| Condition | Measured draws | Mean clear interval, ms | Per-page mean range, ms | Mean callback span, ms |
| --- | ---: | ---: | ---: | ---: |
| A: bare/static |480 |16.918750 |16.782500–17.235000 |0.788750 |
| B: bare/moving |480 |16.770625 |16.665833–16.807500 |0.760833 |
| C: full/static |480 |19.565833 |19.071667–20.322500 |1.008958 |
| D: full/moving |480 |18.948542 |18.756667–19.125833 |0.972708 |

These are descriptive means from one fresh-context component experiment. The unchanged actual mount/render, immutable display profile, frozen markup/styles and notice initializer were included. Remaining application bootstrap, server/runtime, actual input/controllers, transport and financial paths were excluded. Synthetic119/21 body points and40 food do not establish actual119/528 gameplay qualification. This attempt performed no new pixel readbacks; the prior source-bound pixel preflight is retained without being relabelled as a new proof.

The separate global measured clear maximum is41.400ms at block4/page0. A retained first-gap example there is30.600ms: prior callback0.600 + outside-callback29.100 + preclear delta0.900. Its native interval is16.600ms. This context does not contain the callback of the global maximum. Phase5 includes native/probe restores, and outside-callback time includes other JavaScript/scheduling. These observations assign no CSS/notices/GPU cause and do not explain the actual-game30.968930ms cadence or281.2ms peer age. No calibration, positive filtering, clock-origin subtraction, capacity claim or quality acceptance follows.

Private evidence is under `/home/loldlm/.local/state/juegamuchachon/spec97-issue107/frame-integrity-abort-20261107`, directory0700/files0600. Full raw files remain private; the coordinator independently verified sizes, hashes and owned-process closure after command exit.

| Evidence | Bytes | SHA256 |
| --- | ---: | --- |
| Frozen runner |27279 |`5b604c4520b1a3333e26dd22461d35510d76f5a94fb3969d258c310316c5b9b2` |
| Completed run-01.json |456972 |`8230f444ad69fbddeee32daa334ef5386221941548b997252b0bc2236271fce1` |
| Declaration |8928 |`6b7e105808d2a082f465d6417896278b0d5f0c135629cd097928b3a0533054b3` |
| Actual command log |1186 |`571d5ed6d372a7a471985a5b27710f89d8b4bfa6d0b0e38dc2f6338e1365a07e` |
| Independent audit |4337 |`7f7bc6363a171890fe57c0a024f178236b9ee3fc9fc3ebad00895a07a436c16a` |
| Independent summary |11744 |`797cb89e86141bfcf1ed2075ba912c6cf83f60132ec4649e699a683f06d5314c` |

Next is separately reviewed preparation of the native/browser producer trace from isolated `25d8d74cb175f853b027e82f30f768f04a8751b2`. Builds and ordinary owned cohort/empty-offer preparation are selected; no actual300s server/capture/admission is selected yet. That instrumentation cannot supply exact-original or quality acceptance. The unanswered response-definition proposal and old strict gate remain binding.107 stays unaccepted,109 waits and PR110 remains draft. No release, main merge, staging deployment or physical acceptance occurred.
