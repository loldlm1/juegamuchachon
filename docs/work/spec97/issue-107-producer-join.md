# #107 bounded producer join — fixture checkpoint

Offline diagnostic support only. No actual capture, native/browser replay, 300-second gameplay run, historical-cause finding, product optimization or quality acceptance occurred. The existing resource failures, unknown interrupted input and all original caps remain binding. Root owns shared records/GitHub, review, integration and any future run selection.

Worker `worker/spec97-issue107-producer-join` starts at frozen diagnostic base `4586e36a4ef6852eae0d994443669f18c11010bf`, retaining immutable review baseline `e3fbde0dcb579cf3cadfff2155c006240542526c`. Latest coordinator documents from `b58baa13fa733bc828b2180713f93ce7a1a7ddc1` are merged; application paths remain identical to frozen4586. Only the analyzer, its tests and this receipt are worker-owned. No dependencies, hooks, game clocks, settings or financial commands were added.

Reviewed source plan v2 SHA256 `10a3f3437f95e2e359371b50d3385c393f3cc583e74f8b2efdaaede9722568c2` and independent review `9ee6ad8933dd47005075218fe33f003cbd6060a21e585f0ad3a219f3a1c16192` select the mechanism, not a timed capture. Native/browser capture remains owned by the separate producer-capture worker. Only Python stdlib fixture tests/trace coverage ran under root's explicit non-timing lease; that lease is now idle.

## Source contract

`analyze(native_path, main_path, peer_path, context_path_or_bytes, expected_source)` returns a bounded JSON-compatible dictionary. The CLI takes those same five positional arguments and prints that result. Structural capture validity, validity of **provided** run evidence and per-role joined components are separate fields. `attributed` means component joins, never a proved causal diagnosis or quality PASS. Both roles must join for the top-level attribution to be attributed; no crossing remains inconclusive and does not select a later maximum or authorize another run.

Each capture has an exact4096-byte UTF-8 JSON header padded with spaces, followed by24-byte little-endian unsigned QQQ rows. Native capacity20480, browser8192 each; total final capture cap897024 bytes, context cap16384 and total read cap1MiB. File size/type and per-role byte limits precede decoding. The parser refuses symlink/non-regular files, duplicate JSON keys, extra keys, malformed types/counts, invalid roles/ordinals/kinds/units and incompatible source/base/binding. It reads the whole bounded committed prefix without filtering oversized data. Complete headers require attempted=stored and zero overflow/missing/errors/saturation, with unfinished=false. Incomplete counters are not forced into an invented additive identity.

Common header keys are `schema,role,source,base,binding,capacity,row_bytes,header_bytes,attempted,stored,overflow,missing,errors,saturation,complete,unfinished`. Optional role-specific allowlists accept `backing_bytes,quantum_us,tick_quantum_us` for all roles and `control_backing_bytes,data_payload_bytes,control_payload_bytes` for native only. Fixed payloads/quantums are validated; actual native atomics allocation may exceed payload size. W0 encodes elapsed/ordinal/flags/slot/kind; required native1–3/browser8 timing is distinct from optional untimed native4–7 sentinel fields. SEND.W2 is a mailbox count.

The final root-selected context is exactly:

```text
{schema:"jm-producer-context-v1",source:<40 lowercase hex>,
 base:"4586e36a4ef6852eae0d994443669f18c11010bf",binding:<64 lowercase hex>,
 run:{duration_ms:<number>,saved_elapsed_ms:<number>,actual_gameplay_ms:<number>,
      native_clock:<boolean>,completed:<boolean>},
 roles:{main:<runtime snapshot_age_window>,peer:<runtime snapshot_age_window>}}
```

The role reports include the actual local-scenes wrapper's `diagnostic_errors`; it is required and must be0 for a join. Missing/false natural-run evidence stays unavailable. The selected profile requires `duration_ms` and `saved_elapsed_ms` both exactly300000; only `actual_gameplay_ms` may exceed300000. Native_clock/completed must be true. A future assembler must derive these fields from existing collection/readback evidence, including the saved `finances.outcome.elapsed_ms`; neither fixtures nor capture headers prove that actual gameplay occurred. No assembler or fabricated real-run context was added here.

Historical correction: the original checkpoint incorrectly accepted all three durations>=300000 and this receipt repeated that drift. Independent review of3707113 identified it; the [producer review fixes](issue-107-producer-review-fixes.md) retain the actual counterexample RED/GREEN. The context API/schema is unchanged, and supplied evidence validation still cannot prove actual gameplay.

The analyzer uses the existing FIRST strict age>222ms window's nine-column rows and validates prefix/count/draw ordering, exact age split and bracketing deltas. Unique recipient/kind/elapsed and local accepted ordinals join each crossing snapshot and its next accepted snapshot. Missing/old/duplicate/reordered/unknown/error rows, late collection, incomplete suffixes and untimed reply origins remain inconclusive. A trusted terminal suffix requires explicit terminal16 with no error/unknown/duplicate flags; browser old2 may accompany a known terminal observation. Native marker names alone do not prove terminality.

Native tick/send intervals, SEND→DELIVERY queue time, handler work, mailbox counts, browser entry/probe intervals and entry→probe work remain separate. Browser and native origins are never compared/subtracted; even shifted browser fixture origins leave identical components. The post-Channel gap remains combined transport/dispatch and is never called network-only latency. Quantization is explicit: native/browser1µs, tick1000µs. Public results contain only bounded numbers, booleans, fixed keys/reason enums and at most two fixed-size role reports; no arbitrary headers, paths, IDs, payloads, URLs or exception text are echoed.

## Actual ECC evidence

Runner: existing Python3.12.11 stdlib `unittest`; no package/framework added. ECC TDD is the sole cycle, replacing delegated Matt TDD; additional checkpoint commits were not selected.

| Executed check | Actual result |
| --- | --- |
| Initial `python3 -m unittest discover -s test/benchmark -p producer_join_test.py -v` RED | Intended new-module compile/import failure: `producer_join.py` did not exist. This is missing diagnostic implementation, not an unrelated runner/dependency failure or product-bug claim. |
| Initial same-target GREEN |19/19 PASS,0.269s. Same255400µs browser age distinguishes native tick/send250000 vs50000µs and queue200 vs200200µs; handler100µs and mailbox counts3/5 remain distinct. |
| Conservative RED → GREEN |23-case RED retained2 failures and1 error: late capture could join; terminal16+unknown/error could supply a suffix; a500-digit JSON integer escaped validation. Corrected all three;23/23 PASS,3.217s. |
| Final window-order RED → GREEN |25-case RED retained1 failure for reordered context draws. Add ordering/snapshot consistency; final exact discovery command25/25 PASS,3.324s. |
| Final stdlib trace coverage |Same25 cases PASS,56.803s. Python `trace` executable-line denominator311, covered310=99.68%; independent AST statement-line audit241/242=99.59%. Only uncovered line380 invokes `sys.exit(main())`; tests exercise `main()` directly. No branch/whole-client/backend coverage is claimed. |
| Syntax and direct review |`python3 -m py_compile deployment/benchmark/producer_join.py test/benchmark/producer_join_test.py` PASS; `git diff --check` PASS. No standalone Python type/lint tool is configured/selected. Bounded-read, fixed-output/privacy and changed-file review completed. |

The25 tests cover complete/incomplete/corrupt headers/rows and arithmetic; role/source/base/binding; duplicate keys and padded headers; exact maximum row populations and hard overflow; first/later/no crossing; silence versus queued delivery; duplicate/old/reordered/unknown data; delayed collection; terminal and untimed reply semantics; provided natural-run evidence; malicious/missing/oversized context; separate clock origins; safe CLI/output and file refusal. Private fixtures establish mechanisms only. They do not exercise real capture export, native authorization, shutdown, browser callbacks, timing overhead or game quality; those remain capture-worker/review/future selected-run obligations.

Private0700 evidence directory `producer-join-20261107/` under the existing spec97 issue107 state root contains0600 RED/GREEN logs and `coverage.py`/`coverage-final.log`; umask077 preceded writes. Coverage executes the same discovery suite under `trace.Trace(count=True,trace=False)` and measures all positive executable source lines from stdlib trace, with an AST audit excluding docstrings. Native/browser/PG/Node/Chrome runtimes and external actions were not invoked by this worker.

Analyzer SHA256 `ec5ce9a36be1d308c029aec1e1f8ce23ea3eddd82064917c7a6680e1f398f827`; test SHA256 `1d0ef4a018c248109a4157cca0c425e8efeaa5c8accd9f21d3649df9a2155059`. Next: root-arranged independent review, then parent-controlled integration on the isolated diagnostic branch. No timed native300s capture is selected by this checkpoint.
