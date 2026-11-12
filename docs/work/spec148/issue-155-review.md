# T07 independent review: full-field viewport fit

Reviewed games candidate `9c9d5f269c7f60551a3c2b02caefdfe05c4fb8af` and platform receipt `189fce18fe572d4cfc5fcfd1b2bff659812ab08d`. Independent source correctness/lifecycle/resource checks found no other required finding, but integration is **held** for the responsive defect below.

**Required P2:** `bubbo-bubbo/src/bolas/practice.css:34–40` bounds width only; `scene.ts:26–27/101` retains the tall field aspect. At the selected1280×900 browser viewport, the actual canvas is428×955px, initially y297.609/bottom1252.609. Aligning its top leaves bottom954.609; aligning its bottom leaves top−55.391 and hides top targets. No scroll position displays the entire aim field and cannon together. The existing horizontal-overflow check passes and misses this usability failure.

Root's actual wide-screenshot inspection raised the concern; the fresh independent reviewer reproduced it with the committed candidate in an owned browser. Private measurement/screenshot: operator `spec-148/t07-review-sizing.json` and `t07-review-wide-viewport.png`. Browser/server closed and4036 free. No merges or tracked implementation changes occurred; canonical source remains `eda76be6ee64eccee40a40bc2678a110007abda0`.

The correction must constrain the rendered field by available width **and** viewport height, preserving aspect, source coordinates and pointer mapping. A fresh ECC worker must establish intended RED, then prove full-field visibility in the wide and short viewports, actual pointer/held-redraw behavior, narrow/resize behavior and cleanup. This is responsive engineering, with no new artwork, mechanics or visual direction.

Other independent checks passed: source32/32 Node,98.17% lines/94.46% branches/97.85% functions; actual source browser1/1,95.84% selected transformed-module coverage;88 output inventory files,44 manifest alternatives, all120 original resources/locks/notices/READMEs and independent mechanics/fixture equivalence. These results do not waive the new viewport regression. T08 remains gated on corrected, independently re-reviewed T07 integration. Rebulú restart-audio correction is a separate active worker/follow-up.
