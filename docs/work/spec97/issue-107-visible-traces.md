# Ticket 107 matched visible-response traces

These prospective diagnostics preserve the [fixed limits](issue-98.md), strict paid-pixel qualification and all earlier failures in the [candidate comparison](issue-107-candidate-comparison.md). They do not establish ticket acceptance or retrospectively explain the first 1823.300ms candidate response. Current execution stays in the single [record](../spec-97.md).

The reviewed [helper freeze](issue-107-candidate-comparison.md) uses original `818bf4a0a9770000a62412d9a86cc8e4d8fdd487` with exact e3 product and candidate `eafbe1905b4f074cd4a192406a2c4468c4f97729` with exact d6 product. Eleven common helpers match; product parsers and explicit selections retain their separate provenance. Both runs enable the same bounded trace with unchanged N12 inputs and separate Práctica.

| Completed packet | Wall / saved duration | Private report bytes / SHA256 |
| --- | --- | --- |
| Original N12 trace 01 | 307.262s / 300000ms | 782526 / `254ded6a8e4e165d5af94b7afbb66199b47816b51b4699754ed27b63895698dc` |
| Candidate N12 trace 01 | 316.848s / 300000ms | 766391 / `03778cab80fd9833892d65eb8798c32fa9bbff77fccdf3b3b3919a7aa4f9dd93` |

## Original: all applicable fixed checks pass

Independent audit verifies 25 interval histograms, 10 counter differences, 16 listed helper hashes, exact original product and all 39 checks: 32 timing/resource/sample comparisons plus seven zero-error checks. The two strict samples have mean 532.5499999998137ms and maximum 791.5999999996275ms, below 808.450ms and 884ms respectively. Root independently reconstructs the runtime arithmetic and both strict rows across all 12 retained roles.

| Attempt | Send | Matching ACK | First newer boost | First classified halo | First net-below state | Strict completion |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 15.7ms | 50.7ms | 267.9ms | 273.5ms | 267.9ms | 273.5ms |
| 2 | 91.4ms | 234.7ms | 452.5ms | 475.2ms | 781.8ms | 791.6ms |

Offsets use the original event clock; displayed values alone are shortened. Attempt 2 has score delta 0 at the earlier boost state and classified halo, then −1 at the first net-below state. Its classified-halo→strict gap is 316.4ms. This demonstrates different observed stages in a fresh original attempt. The earlier stroke classification is not first pixel-proved visibility; neither prepaid credit nor food is identified as its cause. Both generic control associations retain the same timestamp and boost flag, so this packet supplies no event-overwrite evidence. There are no dropped, unknown or partial attempts in this actual packet; the extractor retains partial attempts when present.

Input accounting is 16149 sent = 16134 ACK + eight explicit `finished` replies + seven interruptions; late ACKs, timeouts, pending and unresolved inputs are zero. Runtime rejection count eight remains a separate boundary. Overruns 382/4119 and skips 49/27084 pass the fixed fractions. All nine raw incident cancellations meet the narrow prior-202 predicate. Separate real 60.402s Práctica, wallet and complete 48-operation isolation checks pass. Private independent audit: 9857 bytes, SHA256 `0d63064a406a498318f363a43430e76cc5be11b452ce7da609012eee59b085f7`.

## Candidate: required failures retained

The completed worker result has **one qualified strict sample, below the required minimum two**, and **one unexpected aborted request**. Independent audit confirms 38 of 39 fixed scalar comparisons pass; the strict sample-count check fails, and the separate unexpected-request check also fails. All 18 listed helper hashes match eaf, with empty product diff against d6. Root independently verifies all 25 runtime histogram intervals, 10 counter differences and retained financial/error aggregates. Its sole strict sample measures 496.7000000011176ms; this cannot establish a passing response population.

The one trace records send 81.3ms, ACK 304.2ms, first newer boost and net-below state 479.2ms (score delta −1), then classified halo and strict completion 496.7ms. This fresh attempt supplies no earlier-halo waiting interval and cannot identify the historical outlier's cause. No trace record is dropped or unresolved.

Input accounting is 13050 sent = 13035 ACK + eight rejections + seven interruptions. Three rejections explicitly say `finished`; five explicitly say `unavailable` and are not reclassified as terminal races. Timeouts, native errors, pending and unresolved inputs are zero. Runtime rejected inputs three is a distinct boundary. Overruns 929/3327 and skips 529/25837 remain within the fixed ceilings; all other reported timing/resource scalar rows pass.

All five raw failed requests remain counted. Four later incident cancellations have observed prior 202 responses. The unexpected main-page incident POST/fetch starts at driver clock 47.653s and aborts at 50.446s, with no prior status available and an unfinished body. It cannot satisfy the existing prior-202 predicate or prove incident persistence. Its internal cause and the five unavailable replies require investigation. Within each role’s own clock, the five replies precede first public terminal observation by 6.0, 61.5, 59.7, 68.8 and 62.5ms; these clocks cannot be aligned with the request’s driver clock. The source maps any caught GenServer call exit to `unavailable`, so a normal finite stop is possible but not proved. Private audit: 11893 bytes, SHA256 `2ab4054f22ca91c67f31ab5fac2445e02ad42d69ee4a3d2dc118e9b80bd18539`.

Both completed runs preserve exact 120000 gross / 18000 house / 102000 pool minor, 12 settlements and zero pot/holds/incoming. Candidate Práctica/isolation pass as reported. Owned server stop and 12-account cleanup are worker receipts. No physical or combined-target acceptance follows.

## Next diagnostic

The next bounded step uses an isolated, temporary server diagnostic source and a representative real-PostgreSQL Channel fixture. Native elapsed phases distinguish fresh authorization, contract validation and push/fallback; same-process query measurements retain numeric fields only. This source is separate from quality runs and final integration. Existing histogram/counter objects, checks, authority and numerical limits remain unchanged; no new dependency or permanent configuration knob is selected. After a separately retained fixture-capacity setup failure, the actual selected 0.5 match/admission/socket/state delivery and legacy measurements pass before the intended missing-diagnostic assertion fails: 0/1, 1.9s, seed563546. The first implementation passes 1/1, 1.6s, seed185064; scoped-query/isolation/cleanup coverage and actual phase attribution remain in progress. Instrumentation stays on the temporary diagnostic branch. Measured attribution and affected regression coverage precede any optimization or required quality rerun. [Published progress](https://github.com/loldlm1/juegamuchachon/issues/107#issuecomment-6699585465) records the paired outcomes.
