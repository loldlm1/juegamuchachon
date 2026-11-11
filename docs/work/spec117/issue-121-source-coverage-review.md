# T04/#121 independent offline source-coverage audit

**App verdict: qualified manual independent source-line evidence, 87/96 (90.62%), current source.** The positive execution proof covers all source-owned initialization spans; it is not inferred merely from a partial non-100 converter result. Functions and branches both have zero denominators and remain **N/A**. The existing reporting helper remains conservatively excluded for app.js; this audit does not claim a helper PASS, full T04 acceptance, or T05 unlock.

No repository/Git/GitHub edits, build, browser capture, installation, test run, application-code execution, source transformation, converter repair, or cross-seam counter union occurred. Only this private output directory was written. The retained standard objects/extraction remain unchanged.

## Exact positive execution and source ownership

Retained actual authoritative Phoenix capture entry1, scriptId920, contains two positive anonymous V8 ranges: script function0 `[0,7243505)` count1 and enclosing initialization function1 `[1,2030788)` count1. Both contain **all178 app-owned source-map segments**. Direct generated-boundary inspection confirms function1 is an immediately invoked arrow function. The only nested functions intersecting app segments are callbacks1684–1689 listed below; initialization is in the positive enclosing body, not hidden in an uncalled module wrapper.

All offsets below are generated JavaScript UTF-16 offsets, start-inclusive/end-exclusive. Mapping endpoints exclude newline bytes. The exact178 segment records and original columns are in `app-source-proof.json`.

| Generated offset bounds | Generated line:column bounds | Current original line bounds | Mappings |
| --- | --- | --- | --- |
| `1706969`–`1706986` | 45099:0–45099:17 | 23–23 | 1 |
| `1989081`–`1989129` | 53238:0–53238:48 | 26–26 | 2 |
| `2029326`–`2030786` | 54169:0–54205:3 | 34–96 | 175 |

The app owns these three separated generated spans, including its import initialization and final application body. The enclosing IIFE covers each entire span. The separately recorded app callbacks provide additional positive/zero evidence:

| V8 function index | Generated offset bounds | Current source line bounds | Count |
| --- | --- | --- | --- |
| 1684 | `2029872`–`2029914` | 51–51 | 1 |
| 1685 | `2029968`–`2030007` | 52–52 | 1 |
| 1686 | `2030138`–`2030780` | 70–95 | 1 |
| 1687 | `2030261`–`2030285` | 80–80 | 0 |
| 1688 | `2030327`–`2030349` | 81–81 | 0 |
| 1689 | `2030391`–`2030728` | 82–92 | 0 |

The positive live-reload callback spans source70–95 and is registered near the end of application initialization; page-loading callbacks51/52 also ran. The zero nested callbacks80/81 and82–92 are retained. Standard conversion records **missed whole source lines83–91**. Callback boundary lines80–82/92 remain covered under the converter's whole-line rule, not evidence that those uncalled callback bodies ran.

At converter-implementation level, original lines begin with count1; a broad cross-source IIFE range does not itself remap to a single app module. The independent exact range/source-map intersection above corroborates the initialization span that the helper cannot recognize. Thus this is explicitly **manual corroboration of the standard line convention**, not a silently relaxed helper filter or newly instrumented statement coverage. The96-line denominator includes import/comment/blank/partial-function lines. Function-only V8 granularity (`isBlockCoverage:false`) supplies no conditional-path guarantee.

## Identity and retained metrics

| Current candidate source | SHA256 | Captured-source identity |
| --- | --- | --- |
| assets/js/app.js | `32eb010195bef701902141b53bd6a367f6fabb5758e146fa517e185067abe18f` | Exact current match |
| assets/js/game.js | `1d6619a1dd736b7a78e2cfe3d3d69e09196ef890f937c939a84fe753e28bfb12` | Exact current match |
| assets/js/rebulu/competitive.ts | `79b378cd174d362ff25ce5a147c090dd951fd6a8fa841133b7871bdfb010b146` | STALE capture; current source differs |
| assets/js/rebulu/scene.ts | `8c89785629cc92a048f071c9ca86239d564e36ecb6e5b59698a663bff8d13c6f` | Exact current match |

Captured competitive.ts SHA256 is `345b8e0bd2cf3cb365bf00f95e6e998502925879dff5b45b685d93cc7aa15b33`; terminal-label fixes make its browser capture stale. The main worker owns fresh current competitive Node measurement and the existing actual-ESM game lifecycle run; neither was repeated or inferred here. Unchanged scene.ts retains its separately accepted isolated native-scene166/166 source-line evidence. Actual authoritative journey scene rows do not replace that independent seam.

| Retained actual Phoenix entry/source | Standard source lines | Named functions | Branches | Valid use |
| --- | --- | --- | --- | --- |
| entry1 / app.js |87/96 (90.62%)|N/A (0 denominator)|N/A (0 denominator)|Qualified manual independent current-source line-only evidence above|
| entry0 / app.js |96/96 (100%)|N/A|N/A|INVALID: no V8 range intersects any app-owned mapped span|
| entry0 / game.js |125/125 (100%)|N/A|1/2 (50%)|INVALID module line result: callback-only/default coverage|
| entry1 / game.js |51/125 (40.8%)|2/13 (15.38%)|N/A|Real current-source no-game-root path; below80% source lines|

**Negative game control retained:** entry0 owns only anonymous pagehide function200 range0 `[2024886,2024954)` count1 and optional range1 `[2024950,2024954)` count0, both mapped solely to current game.js line124. The remaining125-line converter100% is unproved default1, despite a nonempty branch map. It must never enter a union or source-line gate. This control demonstrates why a nonempty metric or a few positive callbacks alone are insufficient; app entry1 has the additional positive whole-initialization proof.

No function or branch denominators are combined between browser and Node; no entries or builds are unioned. A positive line result never becomes full branch/function, whole-application, native-performance, deployment, or final acceptance evidence.

## Commands and artifacts

Offline extraction was already retained as `extract.mjs`, `extraction-summary.log`, `source-coverage-evidence.json`, and `standard-istanbul-objects.json`. This continuation did not rerun conversion. Direct source/hash/structure inspection used Python3 standard-library reads plus the existing pinned converter implementation. The final exact mapping analysis command was:

```sh
node /home/loldlm/.local/state/juegamuchachon/spec117/issue121/source-coverage-review/app-source-proof.mjs
```

It used the already installed `@jridgewell/trace-mapping` to decode mappings, left every original V8 counter untouched, independently counted retained app line records87/96, verified all source/capture/map identities, and wrote `app-source-proof.json`. All11 explicit data-integrity/range checks were true. Existing standard tools remain v8-to-istanbul9.3.0 / istanbul-lib-coverage3.2.2; none were installed or changed. No RED/GREEN result is claimed for this read-only audit.

| Evidence | SHA256 |
| --- | --- |
| captureSha256 | `86348a3677a25f142f984b44a20dc8f8df3930550b529e52814e8204602cfa76` |
| extractionSha256 | `4be7d86c4d1fb1a2f5dba461d09834fa6c4b92fda5b355986254fdb337d95fb2` |
| standardObjectsSha256 | `3825bae8af7a92edc4d33e8eca8baab01a977e58faedb6b5ccf745977aa5524d` |
| bundleSha256 | `31ceb043dacfe0c1d2baf5cda6aa0fee34c3b24aea46b58b2cf0e25574aacafb` |
| rawDecodedMapSha256 | `1bd1a2ba246b63e4c1f1fac50f70c446eb1ed4fce3189078656b2786920d8925` |
| normalizedParsedMapSha256 | `a88ee9e14678e94b27a09b25ec7047a7dc80a995d3ca6d737d7d4592f585fac9` |
| appSourceSha256 | `32eb010195bef701902141b53bd6a367f6fabb5758e146fa517e185067abe18f` |
| Analysis script | `0dae86d02e63afd0186d37abd98639436378440980f2b490916a94ef5d639de6` |
| Exact source proof JSON | `654829d2adaa46e6eb5af0c58955341a85ad6319a7b578cf7c8683e159821ee4` |

Remaining evidence belongs to the main worker: current game/competitive Node seams and final combined code/coverage/acceptance gates. This audit closes only the specific app source-proof question; it does not authorize downstream work or acceptance.
