# Ticket 107: frame diagnostic integrity correction

**Source correction and focused native preflight PASS; no replacement timed experiment was selected or run.** This repairs diagnostic accounting only. The retained eight-block run remains an integrity FAIL, all quality caps/failures remain binding,107 is unaccepted,109 waits, PR110 stays draft and the response-definition proposal remains pending.

The isolated `worker/spec97-issue107-frame-phases-integrity` starts at component worker `2caeb073ef7c40868799a7ab2929f5dbacb8c3e7`; original review baseline remains `e3fbde0dcb579cf3cadfff2155c006240542526c`. Root owns shared execution/GitHub/PR and further selection. Only the diagnostic helper, its focused tests and this receipt change. Application `lib/assets/config/priv`, Mix/npm manifests and locks remain exactly frozen `4586e36a4ef6852eae0d994443669f18c11010bf`. Current root documentation tip `94d0e72` is reconciled before handoff. Old worker/private artifacts are unchanged.

## Corrected contracts

Phase9 is a finite **signed offset**, entry `performance.now()` minus the unchanged native rAF timestamp, rather than a duration. Both warm/measured groups retain every finite offset with count/sum/min/max/negative count and46 signed bins. Other phases retain23 nonnegative duration bins and same-clock monotonic checks. Nonfinite clocks remain invalid. No clamping, tolerance, subtraction, old-value recovery or cause inference occurs. Each page/block independently retains at most7 first negative origins `[block,page,callback,draw,native,entry,offset]` and at most7 first-gap context rows; the numeric artifact cap stays1MiB.

The fixed two-page root coordinator records ordinal milestones: both preparations before release; mounted and first native callback per page; observer advancement to at least2 snapshots; shared join and page ACKs; first measured callback61; target180; then cleanup. A missing join at61 fails permanently without extending the fixed60warm+120measured draws. At180 phases and observer snapshots freeze, while the actual native product rAF and100ms synthetic updates continue until both pages report target. Tail callback/draw/background counts stay separate. A512 total callback cap and90s preflight deadline bound failure paths. Stopped queued callbacks pass through without mutating frozen diagnostics. No wait is inserted into a product callback, and unrelated page clock origins are never compared.

**P3 correction to the original receipt:** phase8 also has944 warm observations. The exact historical warm phase0–9 counts are `[944,944,960,960,960,960,960,960,944,956]`; measured phase0–8 are1920 each and phase9 is1915. The nine omitted old signed values cannot be recovered. This clarifies the old wording without changing the old artifact or verdict.

## TDD and focused verification

ECC `tdd-workflow` alone replaces delegated Matt TDD; no extra checkpoint commits were selected. Actual `node --test test/benchmark/culebreo_frame_phases.test.mjs` cycles:

| Behavior | Intended RED | GREEN |
| --- | --- | --- |
| Signed phase9 values/origins |7/9, including24 invalid increments for12 finite negatives and a false mixed-sign completion |9/9 |
| Queued cleanup and frozen capture |9/11, queued callback changed counts and freeze API absent |11/11 |
| Explicit root overlap barrier |11/14, required coordinator API absent |14/14, including old Promise.all-only, delayed peer, missing ACK, early stop, overflow and deadline controls |
| Native first timestamp forwarding |13/14, completion timestamp undefined instead of7.125 |14/14 |

Final coverage command: `node --test --experimental-test-coverage --test-coverage-include='deployment/benchmark/culebreo-frame-phases.mjs' test/benchmark/culebreo_frame_phases.test.mjs test/benchmark/culebreo_browser_environment.test.mjs test/benchmark/snake_draw_cost.test.mjs test/benchmark/snake_source.test.mjs test/benchmark/culebreo_age_window.test.mjs` → **38/38 PASS; helper100%lines/97.57%branches/100%functions**. The same unchanged24 observer/environment checks remain passing; old31-case selection grows by7 cases. Private runner source coverage is unmeasured; its native execution evidence is separate. An initial combined check failed because the fresh worktree lacked its existing workspace `node_modules` link; restoring that untracked link fixed setup. This was not behavioral RED. No148client/73PG repeat is claimed.

Pinned esbuild0.25.4 bundles the unchanged mount/notices and corrected helper successfully. Node24.16.0, existing npm11.13.0 policy and Playwright1.64.1 are reused; no dependency/framework/hook changes. Both tracked JavaScript syntax checks, private runner syntax check, `git diff --check`, empty application diff and focused credential/storage/network/console source scan PASS. Existing module-type/strip-TypeScript warnings remain informational. There is no standalone configured TypeScript/lint gate for these `.mjs` files. Independent source/preflight review remains root's next gate.

## Native preflight, separate from experiments

The single `run.mjs --check` invocation exits0:5pairs,10owned contexts all closed, browser closed, no unexpected requests or page errors. The runner rejects any invocation other than `--check`. It reuses the exact retained actual `SnakeDisplayProfile`/`GameHTML.show`/immersive Layout render artifact and frozen compiled CSS, not a newly invented contract. Actual unchanged mount/notices execute through the same composed observers and ordinary EventTarget WebSocket→synthetic Socket path: costsfalse, agetrue, deathtrue, visiblefalse. The remaining app bootstrap/server/producer/network/financial paths remain excluded.

Native Chrome156.0.8078.4 is headless1280×1000/DPR1,es-VE with owned-child display isolation and no new flags or clocks. Every positive page proves119/21 bodypoints,40naturalfood,100ms elapsed updates, native timestamp/clock provenance, own-frame/elapsed fidelity, visible draws and cleanup. Moving pages preserve the same rotations/translations without boost/protection.

| Pair | Fixed diagnostic draws/page | Overlap result | Unmeasured tail draws/pages |
| --- | --- | --- | --- |
| Bare/full pose0 |60warm+12 |PASS; join10, ACK11/12, measured13/14, targets15/16, stops17/18 |3/10 |
| Bare/full pose0.7 |60warm+12 |PASS; same ordered join/ACK/measured/target/stop ordinals |4/10 |
| Bare/full moving |60warm+120 |PASS; same ordered milestones; all10 measured phase counts120/page |11/5 |
| Deliberately delayed peer mount until first page callback61 |60warm+120 |Expected FAIL; first measured join0 stays failed; later join10 does not repair it |66/4 |
| Deliberately stopped first page at61 before peer target |First page60warm+1; peer60warm+120 |Expected FAIL; early-stop errors2, first page never reaches target |0/5 |

All three positive pairs have zero barrier errors; both negative pairs have zero deadline errors and retained specific boundary/stop failures. Frozen counts total1249callbacks/draws,600warm+649measured across all controls, including deliberately incomplete early-stop output; actual total1367draws includes118 separately exported tail/background draws. No page exceeds246callbacks. Five finite negative offsets across all controls are retained with exact signed aggregates/origins; no negative value is an invalid-clock increment. All bins reconcile and context limits hold. Numeric-pair leaf/privacy audit PASS.

Four pixel hashes are computed after native rendering stops, outside diagnostic counts. Bare/full equality is exact at each pose:0=`ac7b445564023d9edd67570e88378065aac8c5bfb79a9894834f9a682377b0b1`;0.7=`21078a6eb1616a3c064f3bea2ec18475a6b117b62f24ddbe4e9296c7c2d50022`; poses differ. No RGBA/screenshots, payloads, actor/socket identifiers, URLs, arbitrary strings or raw traces are exported in numeric reports.

## Immutable artifact pointers and limits

Private `/home/loldlm/.local/state/juegamuchachon/spec97-issue107/frame-phases-integrity-20261107` is0700; files are0600, created with outer-shell umask077 before redirection. Source hashes and fixed environment metadata remain separate from numeric observations.

| File | Bytes | SHA256 |
| --- | ---: | --- |
| preflight-01.json |284693 |`f5946c48dfc9abb28fbba26695194c8e27834be45b5bd314f480133122429166` |
| preflight-01.log |852 |`c0ddff2cc1c1414dc9c7aa19537900051912198b61349ad55bb06e15852ea951` |
| run.mjs |18285 |`5810bc6491db221ce4005fcd856094f4dd81d7622baed0519c3dcc944500f4a4` |
| immersive.html |13477 |`10cb759acdffb4936925c740cec211332eb22c8f94d575870fa34151ce746fc6` |
| render-source.exs |623 |`c4685ff4793cdd24ee40ff1fb1cc58b8a2f848090b1bb9c94eed4d9528ddd708` |

Tracked helper SHA256=`0207a119f8b8350ad8e8601d80c357ce8590c01416e4a9445f0ea36d8744c1ab`; focused test=`fdc6a8b17937956395b8bd1993ed7b83f16b50c9fc917b632cc627d17d6d6f50`. Component bundle=`2e90233fd1389f0d9edbd86ac65e196f3d11baecd3cfbcfb8ee5aa246d58c7c9`; composed observers=`3abbc7d190845c99baa5adf776734da84b5b16dbc3d7893d12a968c149c7dcb1`; CSS=`ac40b8f7487481fb20b2ad2fc669ffe9b4ce7e3178048176df77e7eb7006e932`. All product/observer source bindings are retained in metadata.

This establishes bounded component integrity, not quality, historical cause, capacity, staging/physical acceptance or a product improvement. ALL-heavy lease explicitly released to root at2026-11-07 06:54:40UTC after all owned browser/Node checks stopped. No server/PG/cohort/credential/provider/deployment, push or GitHub action occurred. Next action: independent source/artifact review, then root separately selects whether to authorize any corrected eight-block experiment; none is authorized here.
