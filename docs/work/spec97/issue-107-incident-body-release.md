# Ticket107 accepted-response body release holdout

Disposition: **second confirmed component defect fixed locally; historical cause and native qualification remain unproved**. This follows the [navigation correction](issue-107-incident-navigation.md), preserves its `a16ff4d` commit, and uses the same [approved amendment](../../plans/fast-verification-discussion.md)/[ADR0013](../../adr/0013-bounded-game-incidents-independent-of-gameplay.md) scope. Original review baseline remains `e3fbde0dcb579cf3cadfff2155c006240542526c`. Worker integration `3b8c889` remains current; handoff merge reports already up to date. No native match, PostgreSQL journey, release or deployment ran.

## Independent hypothesis and actual RED

The coordinator identified archived report durations compatible with a deadline and four prior 202 responses with unfinished bodies. These observations suggested a holdout, not an established historical cause. Before further production edits, the actual reporter was exercised through the existing short loopback HTTPS/Chromium/sanitizer scaffold. Eight distinct allowed phases were queued under existing limits. Every received POST immediately received 202 headers, while the fixture deliberately kept its response body open. Fixed fake context/CSRF/connection values were the only fixture identities.

The unchanged `a16ff4d` reporter released logical `active` at headers without consuming/canceling the body. Actual RED: only six POSTs reached the server; the seventh fetch failed without headers after approximately 1998 ms (request-start 381 ms, failure 2379 ms), and the eighth did not reach the server. Existing strict diagnostics recorded one unexpected POST/fetch `incident_report`, exact `net::ERR_ABORTED`, canceled:true, status:null/source unavailable. This proves the new component counterexample, not the origin of any archived abort.

## Minimal correction

The response handler now awaits `response.body?.cancel()` for both OK and non-OK responses before existing `finally` cleanup/drain. This discards unused response bytes and holds logical `active` until release settles; [ReadableStream.cancel documentation](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStream/cancel) documents its cancellation promise. The existing 2000 ms timer remains live during cancellation. Existing catch behavior silently closes the queue if cancellation rejects. The previous disposal/keepalive fix remains intact. No retry, body decoding, new field, deadline extension or classification change was added.

The final browser assertion also waits for all eight server response streams to close and performs a same-origin roundtrip before freezing the observer. It retains every raw cancellation. Acknowledgement and stream release do not prove durable storage or later delivery. Arbitrary injected cancellation promises cannot be forced to settle after abort; the guarantee is bounded transport and a closed queue, not arbitrary-promise settlement. After page destruction, JavaScript timer execution remains unguaranteed.

## Actual ECC evidence

Commands ran from the same worker checkout, Node 24.16.0/Playwright 1.64.1/Chromium 156.0.8078.4, on the same local host described in the navigation receipt. Browser commands use `env -u DISPLAY -u WAYLAND_DISPLAY`; no renderer or slowdown cause was measured.

| Actual command / scope | Actual result |
| --- | --- |
| `node --test --test-concurrency=1 --test-name-pattern='releases accepted response bodies' test/benchmark/browser_failure_browser.test.mjs`, before production edit | **RED 1/1**, component 4.157858 s/runner 5.939388 s; six received, one unexpected headerless deadline failure. |
| `node --test assets/js/game_diagnostics.test.ts`, new controlled cancellation cases before edit | **RED 8/11 PASS**, three intended failures: no cancellation for OK/non-OK and missing cancellation-failure handling. |
| `node --experimental-test-coverage --test-coverage-include=assets/js/game_diagnostics.ts --test --test-concurrency=1 assets/js/game_diagnostics.test.ts test/benchmark/browser_failure_browser.test.mjs test/benchmark/browser_failure_diagnostics.test.mjs test/benchmark/browser_failure_workload.test.mjs`, after correction | **GREEN 27/27**, 12.952408 s. New browser case 1.473546 s; existing navigation case 1.896126 s, response-finished:true and zero raw errors. Strict 200/202 and missing-eligibility controls remain passing. |
| Final unit verification adding body-release/deadline/disposal combinations: `node --experimental-test-coverage --test-coverage-include=assets/js/game_diagnostics.ts --test assets/js/game_diagnostics.test.ts` | **13/13 PASS**, 0.563763 s; actual reporter **100% lines/89.23% branches/100% functions**. Pending cancellation blocks a second request; rejection is silent; OK/non-OK release and all four before/after headers/disposal deadline combinations pass. |
| Same standalone browser command after strengthening all-stream-release observation | **1/1 PASS**, component 2.991058 s/runner 5.047941 s; **8 received/8 released, 8 raw cancellations, all 8 expected under their own prior 202, zero unexpected errors**. No unavailable status becomes PASS. |
| Existing esbuild reporter command from the navigation receipt; `git diff --check` | PASS, build 48 ms; diff check clean. No standalone type/lint or whole-application coverage claim. |

There were no tooling repairs in this follow-up. Reading, implementation and review time are not fully attributed; these timings do not prove a total-resolution speedup. Independent read-only security/correctness guidance checked cancellation rejection, deadline/disposal races, one-active semantics and unchanged privacy. Final coordinator review remains required.

Frozen native packets, earlier failures and acceptance thresholds remain unchanged. The small correction is ready for independent integration review; #107/#109 and any prospective native acceptance remain outstanding. Next: coordinator reviews both reporter commits and selects further required evidence explicitly, without an automatic full-match rerun.
