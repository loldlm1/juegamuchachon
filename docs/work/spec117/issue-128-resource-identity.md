# T11 response identity corrections

This resolves the two P2 capture findings against `9c0e83d`, continuing the [consolidation receipt](issue-128-inspection-consolidation.md). Only its capture implementation is superseded; that receipt and the earlier attempted runs remain historical evidence. T11 remains unaccepted, with [spec-117](../spec-117.md) owned by root.

The test-only `resource_capture.mjs` snapshots the safe document record into a Request-keyed WeakMap when the request starts. Each response carries that immutable snapshot through body completion. A missing request/document observation stays explicitly unknown; a later navigation never supplies an inferred document.

Every eligible successful JS/CSS response starts its own immediate body retention, including responses with identical URL, status, MIME and validators. Final processing hashes each actual body, retains every response observation and deduplicates stored bytes by SHA-256. URL/cache metadata never establishes byte equality. A 304, empty, unavailable, incomplete or wrong-MIME body remains an explicit non-byte binding, with no inferred cached-body relationship. HTML/error bodies and private error details are excluded. Resource bytes, document associations and inline-map/current-source comparisons remain served-resource/source binding, with no V8 execution, coverage or cache-hit claim.

The four fixture calls, owned T11 seed/T10 guard, three final immutable facts, financial chronology, actual game journeys/native projection, keyboard/login helpers and original deadlines/cleanup are unchanged. Direct comparison confirmed the fixture/action and complete Exit-through-final-financial-proof blocks plus cleanup are byte-identical to `9c0e83d`. Application/dependency files and the previously approved fixture helpers are unchanged. Root `9cd9113` remains an ancestor.

ECC RED/GREEN used the extracted collector behavior: four regression tests executed and failed assertions for one body read instead of two, wrong late-response document, fabricated known document, and 304/empty classification. The fixed helper passed all six focused Node tests, also covering equal-byte storage deduplication, unavailable/synchronous body failure, MIME/status exclusion and unfinished bodies. The source-listed coverage report measured `resource_capture.mjs` at **100% lines, branches and functions**. This is test-helper coverage under synthetic Node boundary inputs; no new production or native coverage was measured. An initial coverage filter selected no files and is excluded from coverage evidence.

Validation: six tests passed; combined Playwright collection found one case; both helper/test syntax checks, direct preservation checks, receipt links and `git diff --check` passed. No browser, database, Phoenix server or MCP operation was run in this correction. No fetch, cache resolver, endpoint, profiler, CDP session, dependency or timeout was added. Strict TypeScript remains unavailable. The collector still requires actual browser evidence, including the recorded possibility of non-byte/unknown associations and unarchived capture after an earlier functional failure.

Private evidence remains in `issue128/inspection-consolidation/`: `resource-red.log`, `resource-green.log`, `resource-coverage-measured.log`, `resource-collection.log` and `resource-direct.json`.

| Source | SHA-256 |
| --- | --- |
| `test/e2e/combined_games.spec.ts` | `4657f30ac7778384ccc5c3c91bd6bd0325790d58f5b1b3479db5bfc750d6aa4b` |
| `test/e2e/support/resource_capture.mjs` | `c973a0b512ec1221bd3185b4fab866669cc26c544799e6c3630c817467e28835` |
| `test/e2e/support/resource_capture.test.mjs` | `9911b6b423a4705b5e752e278abce1e531e785e64df4f10e899386fc8eca6256` |
| unchanged `bolas_fixture.exs` | `a3dec9ce96a62245ce95a85e8d57926ade116895da61bd5cd28f6508bfc785ba` |

No clock, browser/profile, server or database artifact was created or altered in this correction. Next action: root independently checks resolution of both findings before deciding any separate combined run. No final merge, issue closure, release, hosted preview or deployment is implied.
