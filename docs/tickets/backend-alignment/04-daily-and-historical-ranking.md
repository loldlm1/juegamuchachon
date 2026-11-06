## Parent

[Specification #97 — Complete backend support for design 0.2.0 and refine Culebreo gameplay](https://github.com/loldlm1/juegamuchachon/issues/97). Primary stories: 32–35, 52–53.

## What to build

A player can switch the coherent Culebreo ranking between weekly, daily and all-available Histórico, understand its actual available-history range, and refresh an earlier period after a later settlement or valid correction. Each selection includes the same truthful leaders, full counts and own-summary semantics already delivered by T03.

Extend the working reader and minimal interface; do not introduce a second ranking engine, arbitrary date-picker product or a new eligibility policy. If a small daily improvement naturally lands with T03, reuse it and keep this ticket focused on the remaining period/history behavior.

## Acceptance criteria

- [ ] Daily uses Caracas midnight, weekly retains Monday bounds, and Histórico covers actual available qualifying history with a disclosed genuine lower bound, not a fabricated complete lifetime.
- [ ] Each selection reuses T03's signed-sum/positive-filter, historical eligibility, simulation cohort, full X/Y, own-summary privacy and coherent read metadata.
- [ ] Eligible results are attributed to Partida finish time; later settlement or valid correction can revise the relevant older period without moving play into the settlement date.
- [ ] Period selection, explicit refresh and retry update the actual view coherently; obsolete asynchronous responses cannot overwrite the current selection, including repeated scope changes.
- [ ] Empty/no-positive/own-zero-or-loss, unknown/unavailable, stale and recovered states remain distinct. No automatic polling or financial mutation is introduced.
- [ ] Persisted journeys cover Caracas midnight/Monday, qualifying releases, earliest available history, delayed settlement, corrections and concurrent reads. A Chrome selector/refresh journey demonstrates these views with actual data.
- [ ] Measure representative weekly versus full-history query cost and disclose dataset/index assumptions; add only evidence-justified optimization. Update the working frontend contract, examples and actual RED/GREEN/coverage record.
- [ ] Historical fixtures and old acceptance retain attribution; local checks do not claim physical or combined staging acceptance.

## Blocked by

- T03 — Deliver the coherent weekly Culebreo ranking.
