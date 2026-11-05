# Ticket #69 — results and rankings evidence

Status: implementing and verifying the isolated local design bundle. The coordinator owns independent integration, shared GitHub and full-specification acceptance. No main merge, issue closure, release or deployment is claimed.

Scope: [approved ticket](../../tickets/visual-identity-package/05-results-and-rankings.md), [specification](../../specs/visual-identity-package.md) and [execution record](../spec-64.md). Worker `worker/spec64-69-results`, worktree `tmp/agent-worktrees/spec64-69-results`, starting integration `64b53be`. Original review baseline remains immutable `main@5dd1a6a0cfeb3efeb1784bfbbf9417a3796f0d00`. The owner explicitly selected implement-spec; routine task commits/local merges are authorized, extra ECC checkpoint commits were not opted in. Root alone updates shared GitHub.

## Implementation and source meaning

[results.html](../../../design/identity/results.html), [ranking.html](../../../design/identity/ranking.html), [results.css](../../../design/identity/results.css) and [results.js](../../../design/identity/results.js) reuse the accepted identity, font, mascot and marks unchanged. No new graphic/variant or export is needed. The catalog Ranking action reaches the actual local master, retaining account/practice/room behavior. Canonical guide/copy/state/README/asset records have labeled #69 extensions. Stable competition end destination is `results.html?state=pending`; settled/review/refund examples are independent states. No application, backend, dependency, CI, account, balance or financial rule changes are included.

Source review: `lib/juegamuchachon/games/snake_adaptive_profile.ex` allocation/distribution, `snake_steering_profile.ex` unchanged financial delegates, `settlements.ex` once-only receipt and own-result authorization, `recovery.ex` full interruption refund, `rankings.ex`, `Money`, `match_result_live.ex`, `ranking_live.ex`, glossary and ADR0005/0008/0010/0011. The static fixture is not real authentication or permission. Unverified signed-in users may browse/practice, while competition/financial access follows ADR0008. A failed display query does not prove a failed financial operation.

Results distinguish exact entrada, premio, beneficio neto and refund. Positive/zero/loss have symbols, signed figures and words. Partial recovery is not profit or an interruption refund. Pending/review show unconfirmed amounts; consultation retains pending and cannot fake settlement. Full interruption refund has entry restored, prize not applicable, neutral zero net and no commission. Source `Recovery` records prize0/net0/refund=entry; the display says no prize rather than implying an award. A valid saved outcome is preserved for once-only settlement instead of also refunding; unfinished interrupted partial matches do not resume.

Ranking shows ten top rows, tied places1,2,2,4, and the synthetic viewer at12 outside the top ten. It uses settled accumulated net, excluding recargas/retiros/practice and refunded gains, never balance/gross awards. The daily fixed fixture is05/11/2026, weekly02/11/2026–08/11/2026; America/Caracas, Monday start, match finished-at period after settlement. The own position becomes an explicit no-settled-matches explanation for an empty period. Data loading/error/unavailable/empty/partial/recovered states are separate from financial outcomes. Long prose explains existing meaning without inventing terms or repeated consent.

## Arithmetic proof

Actual standalone source evaluation, without Phoenix or PostgreSQL:

```sh
elixir -r lib/juegamuchachon/games/snake_adaptive_profile.ex -e 'alias Juegamuchachon.Games.SnakeAdaptiveProfile, as: P; IO.inspect(P.quote(%{entry_minor: 10000, fee_basis_points: 0, max_players: 2}), label: "allowed_zero_fee_offer"); for {fee,n} <- [{1500,4},{0,2}], do: IO.inspect({fee,n,P.schedule(%{"entry_minor" => 10000,"fee_basis_points" => fee,"precision_minor" => 100},n)})'
```

Actual outputs: zero-fee quote `{:ok,...entry_minor10000,fee_basis_points0,max_players2}`; four-person15% `[12200,9800,7500,4500]` minor units; two-person0% `[14100,5900]`. The focused load emits expected warnings for uninvoked profile methods whose modules were not loaded. It exits0 and is a direct source evaluation, not an application test.

- Four entradas100 = bote400; commission60, prize pool340; prizes122/98/75/45 sum340; net22/−2/−25/−55.
- Second/third tie pools98+75=173 and divides into86.50 each; places1,2,2,4; tied net−13.50. Commission remains60 once.
- Independent valid zero-fee two-person tie shares both occupied awards141+59=200; each receives100, net0. This is explicitly a different preserved offer, not an impossible zero outcome under the15% four-person schedule.
- Refund restores each100 in full (400 total), no prize or commission, net0; it is not counted as a gain.

Long figures also use actual allowed source evaluation:

```sh
elixir -r lib/juegamuchachon/games/snake_adaptive_profile.ex -e 'alias Juegamuchachon.Games.SnakeAdaptiveProfile, as: P; IO.inspect(P.quote(%{entry_minor: 750000000000, fee_basis_points: 1500, max_players: 4}), label: "long_offer"); IO.inspect(P.schedule(%{"entry_minor"=>750000000000,"fee_basis_points"=>1500,"precision_minor"=>100},4), label: "long_schedule")'
```

`quote` returnsok; schedule is `[915000000000,734567901200,562932098800,337500000000]` minor units. Entrada7,500,000,000 chapitas; bote30,000,000,000; commission4,500,000,000; pool25,500,000,000. These are exact awards, not proportional scaling of the small rounded schedule. Long second/third tie shares12,975,000,000 into6,487,500,000 each. All fixture arithmetic/display uses BigInt integer hundredths, avoiding floating point and preserving the source's arbitrary-integer ranking totals. Ranking period totals can include multiple settled matches; for example220 =10 positive22 results. The remaining source-valid net amounts are repeats of−2/−25/−55 or the zero-fee tie; weekly totals can include additional valid results.

## TDD and local verification

`ecc:tdd-workflow` is the sole cycle, explicitly replacing implement-spec's delegated Matt TDD. Focused installed ECC e2e/accessibility/security/verification guidance is applied. Actual detector resolves npm from manifest/lock; existing locked Playwright1.64.1 and Chromium are reused via an ignored node_modules symlink, with no installation.

Intended RED, actually executed:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4195 npm run test:e2e -- test/e2e/identity_results.spec.ts --project=chromium -g 'catalog Ranking' --timeout=15000 --output=tmp/spec64-69-red
```

1 failed: valid catalog loaded, existing Ranking clicked, expected `Ranking de ganancias` heading absent because the old action showed its placeholder dialog. Test6.7s, invocation15.1588s. This is missing navigation behavior, not a broken server/dependency setup. The finite detached launcher stopped only its own Python4195 child afterward. Extra RED/GREEN checkpoint commits were not requested; this evidence is preserved in the ordinary scoped delivery commit.

The suite requires both `IDENTITY_REVIEW=1` and `BASE_URL`; without the flag it skips, and enabled without BASE_URL throws before application startup. It exercises receipt arithmetic/meaning, tie/zero, pending/review/refund, each data state and recovery, daily/weekly/own/empty ranking, five long-content layouts, keyboard/focus/touch, contrast, local-only GET behavior and measured V8 coverage. Browser assertions and screenshot observations are recorded separately below.

First complete GREEN after correcting semantic select locators and the catalog detail-view wait:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4195 IDENTITY_RESULTS_EVIDENCE_DIR=design/identity/evidence/results IDENTITY_EVIDENCE_DIR=tmp/spec64-69-catalog-regression npm run test:e2e -- test/e2e/identity_results.spec.ts test/e2e/identity_catalog.spec.ts --project=chromium --timeout=30000 --output=tmp/spec64-69-green2
```

24 passed, zero failed/skipped;125.6522s elapsed, start2026-11-05T16:05:20.716488Z. An earlier stopped broad attempt had11 passing cases and harness timeouts from exact nested-label selection and a preexisting catalog hashchange race; it is not feature RED or complete evidence. Semantic combobox roles fixed the new select selectors. The catalog coverage wait now explicitly requires the detail h1, rather than also accepting the existing catalog h3.

The initial coverage output47/57 ranges82.46%,14/17 functions82.35% represented the final ranking compilation only: same-URL navigation replaced the earlier receipt record. It is not claimed as combined shared-script coverage. The final measurement uses separate receipt/ranking sessions and unions identical source offsets, retaining both raw records.

Actual320px screenshot inspection then found a split final decimal digit in the long summary. A new focused RED ran `identity_results.spec.ts -g 'at 320x812' --timeout=30000 --output=tmp/spec64-69-readability-red`:1 failed,8.0779s invocation; measured2.01058 text lines versus required<1.1. The large figure size and narrow standings were refined without changing financial amounts. Final affected GREEN and integration reconciliation remain in progress.

## Limits and next action

The specimen is a local design demonstration, not a working game/financial client. Chromium layouts do not establish Opera or physical-device behavior, live financial authorization/settlement, server timing or whole-package acceptance. Account/chapita utilities belong to later selected tickets; bounded explanations preserve access meaning without dead links. No terms policy or new mechanics is introduced. Next action: finish focused verification, merge latest integration, inspect rendered evidence and return the scoped delivery for independent review.
